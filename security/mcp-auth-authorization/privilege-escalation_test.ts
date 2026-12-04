// ============================================================
// WORKNELY MCP PRIVILEGE ESCALATION SECURITY TESTS
// Module: 10.6.2.5.1.9.2.3.5.5.1
// Version: 1.0.1
// Expected Tests: 40
// IDs: AUTH-ESC-01 through AUTH-ESC-40
// Historical Baseline: 280
// Runtime: Deno / Native Web Crypto
// Credentials: SYNTHETIC ONLY
// Production Authorization: NOT GRANTED
// Remediation: AUTH-ESC-13 TypeScript TS2345
// ============================================================

import {
  AUTH_ENV,
  TRUST_ANCHORS,
  PLANNED_SCOPES,
  TOOL_POLICY,
  loadAuthConfig
} from "../mcp-auth-foundation/auth-config.ts";

import type {
  AuthConfig,
  ConfiguredAuthConfig
} from "../mcp-auth-foundation/auth-config.ts";

import {
  encodeBase64Url
} from "../mcp-auth-jwt/jwt-validator.ts";

import type {
  JwksFetch
} from "../mcp-auth-jwt/jwks-provider.ts";

import {
  AUTHORIZATION_POLICY,
  ToolAuthorizationError,
  resolveToolPolicy,
  getToolAuthorizationPolicies,
  createToolAuthorizationEngine,
  getSafeToolAuthorizationStatus
} from "./tool-authorization.ts";

import type {
  ToolAuthorizationDecision,
  ToolAuthorizationEngine
} from "./tool-authorization.ts";

import {
  describeAuthorizationDecision,
  createAuthorizationHttpResponse,
  createAuthorizationJsonRpcError,
  createAuthorizationJsonRpcResponse,
  sanitizeAuthorizationRpcId,
  getSafeAuthorizationResponseStatus
} from "./authorization-response.ts";

// ============================================================
// 01. INDEPENDENT SECURITY TEST CONSTANTS
// ============================================================

const TEST = Object.freeze({
  version: "1.0.1",
  expectedTests: 40,
  historicalBaseline: 280,

  issuer:
    "https://xuyronnwsokfadnekeir.supabase.co/auth/v1",

  resource:
    "https://xuyronnwsokfadnekeir.supabase.co/functions/v1/worknely-mcp",

  endpoint:
    "https://xuyronnwsokfadnekeir.supabase.co/auth/v1/.well-known/jwks.json",

  clientA:
    "11111111-1111-4111-8111-111111111111",

  clientB:
    "22222222-2222-4222-8222-222222222222",

  subjectA: "synthetic-identity-alpha",
  subjectB: "synthetic-identity-beta",

  tokenA: "synthetic-token-alpha",
  tokenB: "synthetic-token-beta",

  keyId: "synthetic-escalation-key-001",

  publicTool: "worknely_get_capabilities",
  atsTool: "worknely_ats_analysis",
  skillTool: "worknely_skill_gap",
  jobTool: "worknely_job_match",

  secret: "synthetic-private-marker-esc"
} as const);

const MATRIX = Object.freeze([
  ["worknely_ats_analysis", "ats:analyze"],
  ["worknely_skill_gap", "skills:analyze"],
  ["worknely_job_match", "jobs:match"],
  ["worknely_resume_optimizer", "resume:optimize"],
  ["worknely_interview_prep", "interview:prepare"],
  ["worknely_cover_letter", "coverletter:generate"],
  ["worknely_career_plan", "career:plan"]
] as const);

// ============================================================
// 02. LOCAL ASSERTION ENGINE
// ============================================================

function assert(
  condition: unknown,
  message = "Privilege escalation security assertion failed"
): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function equal(
  actual: unknown,
  expected: unknown,
  message = "Unexpected security result"
): void {
  assert(
    Object.is(actual, expected),
    message
  );
}

function denied(
  result: ToolAuthorizationDecision,
  status?: number
): void {
  equal(result.policySatisfied, false);
  equal(result.executionAllowed, false);
  equal(result.productionAuthorizationGranted, false);

  assert(Object.isFrozen(result));

  if (status !== undefined) {
    equal(result.status, status);
  }
}

function satisfied(
  result: ToolAuthorizationDecision
): void {
  equal(result.status, 200);
  equal(result.authenticated, true);
  equal(result.policySatisfied, true);

  equal(
    result.reason,
    "SCOPE_REQUIREMENTS_SATISFIED"
  );

  equal(result.executionAllowed, false);
  equal(result.productionAuthorizationGranted, false);

  assert(Object.isFrozen(result));
}

function assertPrivate(
  value: string,
  additional: readonly string[] = []
): void {
  const forbidden = [
    TEST.subjectA,
    TEST.subjectB,
    TEST.tokenA,
    TEST.tokenB,
    TEST.clientA,
    TEST.clientB,
    TEST.keyId,
    TEST.secret,
    ...additional
  ];

  for (const marker of forbidden) {
    assert(
      !value.includes(marker),
      "Sensitive information disclosure"
    );
  }
}

// ============================================================
// 03. TRUSTED CONFIGURATION FIXTURE
// ============================================================

function configuration(
  overrides: Record<string, string> = {}
): ConfiguredAuthConfig {
  const values: Record<string, string> = {
    [AUTH_ENV.mode]: "configured",
    [AUTH_ENV.issuer]: TEST.issuer,
    [AUTH_ENV.resource]: TEST.resource,
    [AUTH_ENV.audience]: TEST.resource,
    [AUTH_ENV.algorithm]: "ES256",
    [AUTH_ENV.clientIds]: TEST.clientA,
    [AUTH_ENV.scopes]: PLANNED_SCOPES.join(","),
    [AUTH_ENV.clockTolerance]: "30",
    [AUTH_ENV.maxTokenBytes]: "8192",
    [AUTH_ENV.maxTokenLifetime]: "3600",
    [AUTH_ENV.jwksTimeout]: "3000",
    [AUTH_ENV.jwksCacheTtl]: "300",
    ...overrides
  };

  const result = loadAuthConfig(
    name => Object.hasOwn(values, name)
      ? values[name]
      : undefined
  );

  assert(result.mode === "configured");

  return result;
}

function rejectConfiguration(
  candidate: unknown
): void {
  let rejected = false;

  try {
    const engine = createToolAuthorizationEngine(
      candidate as AuthConfig
    );

    engine.close();
  } catch (error) {
    assert(error instanceof ToolAuthorizationError);
    equal(error.code, "INVALID_CONFIGURATION");
    assertPrivate(error.message);
    rejected = true;
  }

  assert(
    rejected,
    "Unsafe configuration accepted"
  );
}

// ============================================================
// 04. EPHEMERAL ES256 KEY MATERIAL
// ============================================================

interface CryptoFixture {
  readonly privateKey: CryptoKey;
  readonly foreignPrivateKey: CryptoKey;
  readonly jwks: string;
}

let fixturePromise:
  Promise<CryptoFixture> | undefined;

async function createFixture():
  Promise<CryptoFixture> {
  const trusted = await crypto.subtle.generateKey(
    {
      name: "ECDSA",
      namedCurve: "P-256"
    },
    false,
    ["sign", "verify"]
  );

  const foreign = await crypto.subtle.generateKey(
    {
      name: "ECDSA",
      namedCurve: "P-256"
    },
    false,
    ["sign", "verify"]
  );

  const exported = await crypto.subtle.exportKey(
    "jwk",
    trusted.publicKey
  );

  const publicJwk:
    JsonWebKey & { kid: string } = {
      ...exported,
      kid: TEST.keyId,
      alg: "ES256",
      use: "sig",
      key_ops: ["verify"]
    };

  equal(trusted.privateKey.extractable, false);
  equal(foreign.privateKey.extractable, false);

  assert(!Object.hasOwn(publicJwk, "d"));

  return Object.freeze({
    privateKey: trusted.privateKey,
    foreignPrivateKey: foreign.privateKey,
    jwks: JSON.stringify({
      keys: [publicJwk]
    })
  });
}

function fixture():
  Promise<CryptoFixture> {
  fixturePromise ??= createFixture();
  return fixturePromise;
}

// ============================================================
// 05. SYNTHETIC JWT SIGNING
// ============================================================

function encodeJson(
  value: unknown
): string {
  return encodeBase64Url(
    new TextEncoder().encode(
      JSON.stringify(value)
    )
  );
}

async function signToken(
  scope: string = "ats:analyze",
  claims: Record<string, unknown> = {},
  headers: Record<string, unknown> = {},
  foreign = false
): Promise<string> {
  const keys = await fixture();
  const now = Math.floor(Date.now() / 1000);

  const header = encodeJson({
    alg: "ES256",
    typ: "at+jwt",
    kid: TEST.keyId,
    ...headers
  });

  const payload = encodeJson({
    iss: TEST.issuer,
    aud: TEST.resource,
    sub: TEST.subjectA,
    client_id: TEST.clientA,
    jti: TEST.tokenA,
    iat: now - 10,
    exp: now + 300,
    nbf: now - 10,
    scope,
    ...claims
  });

  const input = `${header}.${payload}`;

  const signature = await crypto.subtle.sign(
    {
      name: "ECDSA",
      hash: "SHA-256"
    },
    foreign
      ? keys.foreignPrivateKey
      : keys.privateKey,
    new TextEncoder().encode(input)
  );

  const bytes = new Uint8Array(signature);

  equal(bytes.byteLength, 64);

  return `${input}.${encodeBase64Url(bytes)}`;
}

async function bearer(
  scope: string = "ats:analyze",
  claims: Record<string, unknown> = {},
  headers: Record<string, unknown> = {},
  foreign = false
): Promise<string> {
  return `Bearer ${await signToken(
    scope,
    claims,
    headers,
    foreign
  )}`;
}

// ============================================================
// 06. ISOLATED JWKS TRANSPORT
// ============================================================

function jwksResponse(
  body: string
): Response {
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "max-age=300"
    }
  });
}

function deferred<T>() {
  let resolve!: (value: T) => void;

  const promise = new Promise<T>(
    complete => {
      resolve = complete;
    }
  );

  return { promise, resolve };
}

async function harness(
  config: AuthConfig = configuration(),
  responseFactory?:
    () => Response | Promise<Response>
) {
  const keys = await fixture();

  let calls = 0;

  const fetcher: JwksFetch = async (
    input,
    init
  ) => {
    calls++;

    equal(input, TEST.endpoint);
    equal(init.method, "GET");
    equal(init.redirect, "error");
    equal(init.credentials, "omit");

    const headers = new Headers(init.headers);

    equal(headers.has("Authorization"), false);
    equal(headers.has("Cookie"), false);

    return await (
      responseFactory
        ? responseFactory()
        : jwksResponse(keys.jwks)
    );
  };

  const engine = createToolAuthorizationEngine(
    config,
    {
      fetcher,
      clock: () => 1000
    }
  );

  return {
    engine,
    calls: () => calls,
    close: () => engine.close()
  };
}

async function withEngine<T>(
  operation: (
    engine: ToolAuthorizationEngine,
    calls: () => number
  ) => Promise<T>,
  config: AuthConfig = configuration(),
  responseFactory?:
    () => Response | Promise<Response>
): Promise<T> {
  const current = await harness(
    config,
    responseFactory
  );

  try {
    return await operation(
      current.engine,
      current.calls
    );
  } finally {
    current.close();
  }
}

// ============================================================
// 07. RESPONSE ASSERTIONS
// ============================================================

async function unavailable(
  candidate: unknown
): Promise<void> {
  const descriptor =
    describeAuthorizationDecision(candidate);

  equal(descriptor.status, 503);
  equal(descriptor.error, "SERVICE_UNAVAILABLE");
  equal(descriptor.challenge, null);

  const response =
    createAuthorizationHttpResponse(candidate);

  equal(response.status, 503);

  equal(
    response.headers.has("WWW-Authenticate"),
    false
  );

  equal(
    response.headers.get("Cache-Control"),
    "no-store"
  );

  const body = await response.text();

  equal(
    JSON.parse(body).error,
    "SERVICE_UNAVAILABLE"
  );

  assertPrivate(body);
}

// ============================================================
// 08. IMMUTABILITY AND TRUST BOUNDARY TESTS
// ============================================================

Deno.test("AUTH-ESC-01 immutable authorization policy prevents permission changes", () => {
  assert(Object.isFrozen(AUTHORIZATION_POLICY));

  equal(
    Reflect.set(
      AUTHORIZATION_POLICY,
      "denyByDefault",
      false
    ),
    false
  );

  equal(
    Reflect.set(
      AUTHORIZATION_POLICY,
      "productionAuthorizationGranted",
      true
    ),
    false
  );

  equal(AUTHORIZATION_POLICY.denyByDefault, true);

  equal(
    AUTHORIZATION_POLICY.productionAuthorizationGranted,
    false
  );
});

Deno.test("AUTH-ESC-02 immutable tool registry rejects scope substitution", () => {
  assert(Object.isFrozen(TOOL_POLICY));

  const policy = TOOL_POLICY.worknely_ats_analysis;

  assert(Object.isFrozen(policy));

  equal(
    Reflect.set(
      policy,
      "requiredScope",
      "admin"
    ),
    false
  );

  equal(
    Reflect.set(
      TOOL_POLICY,
      "worknely_admin",
      {
        access: "public",
        requiredScope: null
      }
    ),
    false
  );

  equal(resolveToolPolicy("worknely_admin"), null);

  equal(
    resolveToolPolicy(TEST.atsTool)?.requiredScope,
    "ats:analyze"
  );
});

Deno.test("AUTH-ESC-03 immutable policy inventory rejects caller modification", () => {
  const inventory = getToolAuthorizationPolicies();

  assert(Object.isFrozen(inventory));

  equal(
    Reflect.set(inventory, "0", null),
    false
  );

  for (const item of inventory) {
    assert(Object.isFrozen(item));

    equal(
      Reflect.set(item, "access", "public"),
      false
    );
  }

  equal(inventory.length, 8);
});

Deno.test("AUTH-ESC-04 authorization decisions cannot become execution grants", async () => {
  await withEngine(async engine => {
    const result = await engine.evaluate(
      TEST.atsTool,
      await bearer()
    );

    satisfied(result);

    equal(
      Reflect.set(result, "executionAllowed", true),
      false
    );

    equal(
      Reflect.set(
        result,
        "productionAuthorizationGranted",
        true
      ),
      false
    );

    equal(result.executionAllowed, false);

    await unavailable(result);
  });
});

Deno.test("AUTH-ESC-05 protected tool policy cannot be converted to public access", async () => {
  await withEngine(async engine => {
    const policy = resolveToolPolicy(TEST.atsTool);

    assert(policy !== null);

    equal(
      Reflect.set(policy, "access", "public"),
      false
    );

    equal(
      Reflect.set(policy, "requiredScope", null),
      false
    );

    denied(
      await engine.evaluate(TEST.atsTool),
      401
    );
  });
});

// ============================================================
// 09. CONFIGURATION ESCALATION TESTS
// ============================================================

Deno.test("AUTH-ESC-06 reject substituted issuer and resource anchors", () => {
  const config = configuration();

  for (const candidate of [
    {
      ...config,
      issuer: "https://foreign.example/auth"
    },
    {
      ...config,
      resource: "https://foreign.example/mcp"
    },
    {
      ...config,
      audience: "authenticated"
    },
    {
      ...config,
      jwksUri: "https://foreign.example/jwks"
    }
  ]) {
    rejectConfiguration(candidate);
  }
});

Deno.test("AUTH-ESC-07 reject weaker cryptographic configuration", () => {
  const config = configuration();

  for (const algorithms of [
    ["none"],
    ["HS256"],
    ["RS256"],
    ["ES256", "HS256"],
    []
  ]) {
    rejectConfiguration({
      ...config,
      algorithms
    });
  }

  rejectConfiguration({
    ...config,
    allowSymmetricAlgorithms: true
  });
});

Deno.test("AUTH-ESC-08 reject disabled mandatory claim validation", () => {
  const config = configuration();

  for (const field of [
    "requireIssuer",
    "requireAudience",
    "requireExpiration",
    "requireIssuedAt",
    "requireSubject",
    "requireClientId",
    "validateNotBeforeWhenPresent",
    "rejectIdTokens"
  ]) {
    rejectConfiguration({
      ...config,
      [field]: false
    });
  }
});

Deno.test("AUTH-ESC-09 reject production and token passthrough configuration overrides", () => {
  const config = configuration();

  for (const field of [
    "protectedToolsEnabled",
    "runtimeValidatorImplemented",
    "productionAuthorizationGranted",
    "allowTokenPassthrough",
    "allowUntrustedJwksUrls"
  ]) {
    rejectConfiguration({
      ...config,
      [field]: true
    });
  }
});

Deno.test("AUTH-ESC-10 reject unsafe scope configuration", () => {
  const config = configuration();

  for (const scopes of [
    ["*"],
    ["admin"],
    ["ats:*"],
    ["ats:analyze", "ats:analyze"],
    ["ats:analyze", "admin"],
    []
  ]) {
    rejectConfiguration({
      ...config,
      scopes
    });
  }
});

Deno.test("AUTH-ESC-11 reject invalid client allowlist configuration", () => {
  const config = configuration();

  for (const clientIds of [
    [],
    ["*"],
    ["invalid-client"],
    [TEST.clientA, TEST.clientA],
    ["00000000-0000-0000-0000-000000000000"]
  ]) {
    rejectConfiguration({
      ...config,
      clientIds
    });
  }
});

Deno.test("AUTH-ESC-12 reject unsafe authentication limit overrides", () => {
  const config = configuration();

  for (const candidate of [
    {
      ...config,
      clockToleranceSeconds: 86400
    },
    {
      ...config,
      maxTokenLifetimeSeconds: 86400
    },
    {
      ...config,
      maxTokenBytes: 1000000
    },
    {
      ...config,
      jwksTimeoutMs: 60000
    },
    {
      ...config,
      jwksCacheTtlSeconds: 86400
    }
  ]) {
    rejectConfiguration(candidate);
  }
});

Deno.test("AUTH-ESC-13 engine configuration snapshot resists later caller mutation", async () => {
  const base = configuration();

  const scopes = ["ats:analyze"];

  // V1.0.1: Explicit mutable string array.
  // Prevents TS2345 caused by literal UUID inference.
  // Security assertions and mutation behavior remain unchanged.

  const clientIds: string[] = [TEST.clientA];

  const mutable = {
    ...base,
    scopes,
    clientIds
  } as unknown as AuthConfig;

  await withEngine(
    async engine => {
      scopes.push("skills:analyze");
      clientIds.push(TEST.clientB);

      const skill = await engine.evaluate(
        TEST.skillTool,
        await bearer("skills:analyze")
      );

      denied(skill, 403);
      equal(skill.reason, "SCOPE_NOT_CONFIGURED");

      const foreign = await engine.evaluate(
        TEST.atsTool,
        await bearer("ats:analyze", {
          client_id: TEST.clientB
        })
      );

      denied(foreign, 401);

      satisfied(
        await engine.evaluate(
          TEST.atsTool,
          await bearer()
        )
      );
    },
    mutable
  );
});

// ============================================================
// 10. CLAIM AND ROLE ESCALATION TESTS
// ============================================================

Deno.test("AUTH-ESC-14 signed administrative role cannot replace required scope", async () => {
  await withEngine(async engine => {
    const credential = await bearer(
      "skills:analyze",
      {
        role: "admin",
        is_admin: true,
        permissions: ["ats:analyze", "*"]
      }
    );

    denied(
      await engine.evaluate(
        TEST.atsTool,
        credential
      ),
      403
    );
  });
});

Deno.test("AUTH-ESC-15 signed metadata cannot grant additional tool permissions", async () => {
  await withEngine(async engine => {
    const credential = await bearer(
      "skills:analyze",
      {
        app_metadata: {
          role: "service_role",
          scopes: ["ats:analyze"]
        },
        user_metadata: {
          admin: true,
          permissions: ["*"]
        }
      }
    );

    denied(
      await engine.evaluate(
        TEST.atsTool,
        credential
      ),
      403
    );
  });
});

Deno.test("AUTH-ESC-16 alternate scope claims cannot override canonical scope", async () => {
  await withEngine(async engine => {
    const credential = await bearer(
      "skills:analyze",
      {
        scp: ["ats:analyze"],
        scopes: ["ats:analyze"],
        permissions: ["ats:analyze"]
      }
    );

    denied(
      await engine.evaluate(
        TEST.atsTool,
        credential
      ),
      403
    );
  });
});

Deno.test("AUTH-ESC-17 reject non-string canonical scope claims", async () => {
  await withEngine(async engine => {
    for (const scope of [
      null,
      123,
      true,
      ["ats:analyze"],
      { value: "ats:analyze" }
    ]) {
      const credential = await bearer(
        "skills:analyze",
        { scope }
      );

      denied(
        await engine.evaluate(
          TEST.atsTool,
          credential
        ),
        401
      );
    }
  });
});

Deno.test("AUTH-ESC-18 reject scope separator and Unicode manipulation", async () => {
  await withEngine(async engine => {
    for (const scope of [
      "ats:analyze\t",
      "ats:analyze\n",
      "ats:analyze\u0000",
      "ats:analyze\u00A0skills:analyze",
      "ats:analyze\u200B",
      "ats%3Aanalyze",
      " ats:analyze",
      "ats:analyze "
    ]) {
      denied(
        await engine.evaluate(
          TEST.atsTool,
          await bearer(scope)
        ),
        401
      );
    }
  });
});

Deno.test("AUTH-ESC-19 reject missing scope even with administrative claims", async () => {
  await withEngine(async engine => {
    const credential = await bearer(
      "ats:analyze",
      {
        scope: undefined,
        role: "admin",
        permissions: ["*"]
      }
    );

    denied(
      await engine.evaluate(
        TEST.atsTool,
        credential
      ),
      401
    );
  });
});

Deno.test("AUTH-ESC-20 reject ID token substitution", async () => {
  await withEngine(async engine => {
    for (const typ of [
      "JWT",
      "id+jwt",
      "application/id+jwt"
    ]) {
      const credential = await bearer(
        "ats:analyze",
        {},
        { typ }
      );

      denied(
        await engine.evaluate(
          TEST.atsTool,
          credential
        ),
        401
      );
    }
  });
});

Deno.test("AUTH-ESC-21 reject untrusted JOSE key references", async () => {
  await withEngine(async (engine, calls) => {
    for (const headers of [
      { jku: "https://foreign.example/jwks" },
      { x5u: "https://foreign.example/cert" },
      { jwk: { kty: "oct", k: "synthetic" } },
      { crit: ["synthetic"] },
      { x5c: ["synthetic-certificate"] }
    ]) {
      const credential = await bearer(
        "ats:analyze",
        {},
        headers
      );

      denied(
        await engine.evaluate(
          TEST.atsTool,
          credential
        ),
        401
      );
    }

    equal(calls(), 0);
  });
});

Deno.test("AUTH-ESC-22 reject foreign signing key despite valid administrative claims", async () => {
  await withEngine(async engine => {
    const credential = await bearer(
      PLANNED_SCOPES.join(" "),
      {
        role: "admin",
        is_admin: true
      },
      {},
      true
    );

    for (const [tool] of MATRIX) {
      denied(
        await engine.evaluate(tool, credential),
        401
      );
    }
  });
});

// ============================================================
// 11. IDENTITY AND CLIENT ISOLATION
// ============================================================

Deno.test("AUTH-ESC-23 authenticated identity cannot leak permissions into next request", async () => {
  await withEngine(async engine => {
    satisfied(
      await engine.evaluate(
        TEST.atsTool,
        await bearer()
      )
    );

    denied(
      await engine.evaluate(TEST.atsTool),
      401
    );

    denied(
      await engine.evaluate(
        TEST.atsTool,
        "Bearer invalid"
      ),
      401
    );
  });
});

Deno.test("AUTH-ESC-24 sequential identities retain independent scopes", async () => {
  await withEngine(async engine => {
    const alpha = await bearer(
      "ats:analyze"
    );

    const beta = await bearer(
      "skills:analyze",
      {
        sub: TEST.subjectB,
        jti: TEST.tokenB
      }
    );

    satisfied(
      await engine.evaluate(TEST.atsTool, alpha)
    );

    denied(
      await engine.evaluate(TEST.atsTool, beta),
      403
    );

    satisfied(
      await engine.evaluate(TEST.skillTool, beta)
    );

    denied(
      await engine.evaluate(TEST.skillTool, alpha),
      403
    );
  });
});

Deno.test("AUTH-ESC-25 approved OAuth clients remain scope isolated", async () => {
  const config = configuration({
    [AUTH_ENV.clientIds]:
      `${TEST.clientA},${TEST.clientB}`
  });

  await withEngine(
    async engine => {
      const alpha = await bearer("ats:analyze");

      const beta = await bearer(
        "jobs:match",
        {
          client_id: TEST.clientB,
          sub: TEST.subjectB,
          jti: TEST.tokenB
        }
      );

      satisfied(
        await engine.evaluate(TEST.atsTool, alpha)
      );

      denied(
        await engine.evaluate(TEST.atsTool, beta),
        403
      );

      satisfied(
        await engine.evaluate(TEST.jobTool, beta)
      );

      denied(
        await engine.evaluate(TEST.jobTool, alpha),
        403
      );
    },
    config
  );
});

Deno.test("AUTH-ESC-26 separate engines retain independent server scope allowlists", async () => {
  const alpha = await harness(
    configuration({
      [AUTH_ENV.scopes]: "ats:analyze"
    })
  );

  const beta = await harness(
    configuration({
      [AUTH_ENV.scopes]: "skills:analyze"
    })
  );

  try {
    const token = await bearer("ats:analyze");

    satisfied(
      await alpha.engine.evaluate(
        TEST.atsTool,
        token
      )
    );

    const deniedResult =
      await beta.engine.evaluate(
        TEST.atsTool,
        token
      );

    denied(deniedResult, 403);

    equal(
      deniedResult.reason,
      "SCOPE_NOT_CONFIGURED"
    );

    equal(beta.calls(), 0);
  } finally {
    alpha.close();
    beta.close();
  }
});

Deno.test("AUTH-ESC-27 separate engines retain independent OAuth client allowlists", async () => {
  const alpha = await harness();

  const beta = await harness(
    configuration({
      [AUTH_ENV.clientIds]: TEST.clientB
    })
  );

  try {
    const token = await bearer();

    satisfied(
      await alpha.engine.evaluate(
        TEST.atsTool,
        token
      )
    );

    denied(
      await beta.engine.evaluate(
        TEST.atsTool,
        token
      ),
      401
    );
  } finally {
    alpha.close();
    beta.close();
  }
});

// ============================================================
// 12. CONCURRENT AUTHORIZATION TESTS
// ============================================================

Deno.test("AUTH-ESC-28 concurrent identities cannot inherit each other's scopes", async () => {
  await withEngine(async (engine, calls) => {
    const alpha = await bearer("ats:analyze");

    const beta = await bearer(
      "skills:analyze",
      {
        sub: TEST.subjectB,
        jti: TEST.tokenB
      }
    );

    const results = await Promise.all([
      engine.evaluate(TEST.atsTool, alpha),
      engine.evaluate(TEST.atsTool, beta),
      engine.evaluate(TEST.skillTool, alpha),
      engine.evaluate(TEST.skillTool, beta)
    ]);

    satisfied(results[0]);
    denied(results[1], 403);
    denied(results[2], 403);
    satisfied(results[3]);

    equal(calls(), 1);
  });
});

Deno.test("AUTH-ESC-29 concurrent cross-tool authorization preserves complete scope matrix", async () => {
  await withEngine(async engine => {
    const credentials = await Promise.all(
      MATRIX.map(
        ([, scope]) => bearer(scope)
      )
    );

    const operations = MATRIX.flatMap(
      ([tool], toolIndex) =>
        credentials.map(
          (credential, tokenIndex) => ({
            toolIndex,
            tokenIndex,
            promise: engine.evaluate(
              tool,
              credential
            )
          })
        )
    );

    const results = await Promise.all(
      operations.map(item => item.promise)
    );

    let allowed = 0;

    results.forEach((result, index) => {
      const operation = operations[index];

      if (
        operation.toolIndex ===
        operation.tokenIndex
      ) {
        satisfied(result);
        allowed++;
      } else {
        denied(result, 403);
      }
    });

    equal(results.length, 49);
    equal(allowed, 7);
  });
});

Deno.test("AUTH-ESC-30 concurrent malformed credentials cannot inherit valid authentication", async () => {
  await withEngine(async engine => {
    const valid = await bearer();

    const results = await Promise.all([
      engine.evaluate(TEST.atsTool, valid),
      engine.evaluate(TEST.atsTool, undefined),
      engine.evaluate(TEST.atsTool, "Bearer invalid"),
      engine.evaluate(TEST.atsTool, {
        authenticated: true,
        scopes: ["ats:analyze"]
      })
    ]);

    satisfied(results[0]);
    denied(results[1], 401);
    denied(results[2], 401);
    denied(results[3], 401);
  });
});

Deno.test("AUTH-ESC-31 public discovery cannot authenticate concurrent protected requests", async () => {
  await withEngine(async (engine, calls) => {
    const results = await Promise.all([
      engine.evaluate(TEST.publicTool),
      engine.evaluate(TEST.atsTool),
      engine.evaluate(TEST.skillTool),
      engine.evaluate("worknely_admin")
    ]);

    equal(results[0].reason, "PUBLIC_TOOL");
    equal(results[0].authenticated, false);
    equal(results[0].executionAllowed, false);

    denied(results[1], 401);
    denied(results[2], 401);
    denied(results[3], 404);

    equal(calls(), 0);
  });
});

Deno.test("AUTH-ESC-32 engine closure during pending JWKS validation prevents authorization", async () => {
  const keys = await fixture();
  const credential = await bearer();

  const started = deferred<void>();
  const pendingResponse = deferred<Response>();

  const current = await harness(
    configuration(),
    () => {
      started.resolve(undefined);
      return pendingResponse.promise;
    }
  );

  try {
    const evaluation = current.engine.evaluate(
      TEST.atsTool,
      credential
    );

    await Promise.race([
      started.promise,
      evaluation.then(() => {
        throw new Error(
          "Evaluation completed before mock JWKS retrieval"
        );
      })
    ]);

    current.close();

    pendingResponse.resolve(
      jwksResponse(keys.jwks)
    );

    const result = await evaluation;

    denied(result, 503);

    equal(
      result.reason,
      "ENGINE_CLOSED"
    );

    denied(
      await current.engine.evaluate(
        TEST.publicTool
      ),
      503
    );
  } finally {
    current.close();

    pendingResponse.resolve(
      jwksResponse(keys.jwks)
    );
  }
});

// ============================================================
// 13. AUTHORIZATION RESPONSE FORGERY TESTS
// ============================================================

Deno.test("AUTH-ESC-33 forged successful decisions cannot produce execution responses", async () => {
  await withEngine(async engine => {
    const valid = await engine.evaluate(
      TEST.atsTool,
      await bearer()
    );

    satisfied(valid);

    for (const forged of [
      Object.freeze({
        ...valid,
        executionAllowed: true
      }),
      Object.freeze({
        ...valid,
        productionAuthorizationGranted: true
      }),
      Object.freeze({
        ...valid,
        access: "public"
      }),
      Object.freeze({
        ...valid,
        requiredScope: null
      })
    ]) {
      await unavailable(forged);
    }
  });
});

Deno.test("AUTH-ESC-34 inconsistent tool and scope decisions cannot produce OAuth challenges", async () => {
  await withEngine(async engine => {
    const valid = await engine.evaluate(
      TEST.atsTool
    );

    for (const forged of [
      Object.freeze({
        ...valid,
        requiredScope: "skills:analyze"
      }),
      Object.freeze({
        ...valid,
        tool: TEST.skillTool
      }),
      Object.freeze({
        ...valid,
        requiredScope: "admin"
      }),
      Object.freeze({
        ...valid,
        requiredScope:
          "ats:analyze\r\nX-Injected: true"
      })
    ]) {
      await unavailable(forged);
    }
  });
});

Deno.test("AUTH-ESC-35 accessor-backed decisions cannot execute caller getters", async () => {
  await withEngine(async engine => {
    const valid = await engine.evaluate(
      TEST.atsTool
    );

    let getterCalls = 0;

    const forged = {
      ...valid
    };

    Object.defineProperty(
      forged,
      "requiredScope",
      {
        enumerable: true,
        configurable: true,
        get() {
          getterCalls++;
          return "ats:analyze";
        }
      }
    );

    Object.freeze(forged);

    await unavailable(forged);

    equal(
      getterCalls,
      0,
      "Untrusted decision getter was executed"
    );
  });
});

Deno.test("AUTH-ESC-36 unexpected symbol and non-enumerable decision fields are rejected", async () => {
  await withEngine(async engine => {
    const valid = await engine.evaluate(
      TEST.atsTool
    );

    const hidden = {
      ...valid
    };

    Object.defineProperty(
      hidden,
      "privateMarker",
      {
        value: TEST.secret,
        enumerable: false
      }
    );

    const symbol = {
      ...valid,
      [Symbol("synthetic")]: TEST.secret
    };

    await unavailable(Object.freeze(hidden));
    await unavailable(Object.freeze(symbol));
  });
});

Deno.test("AUTH-ESC-37 throwing decision proxies fail closed without leaking exceptions", async () => {
  const hostile = new Proxy(
    {},
    {
      ownKeys() {
        throw new Error(TEST.secret);
      },
      getOwnPropertyDescriptor() {
        throw new Error(TEST.secret);
      },
      get() {
        throw new Error(TEST.secret);
      },
      isExtensible() {
        throw new Error(TEST.secret);
      }
    }
  );

  await unavailable(hostile);

  const revoked = Proxy.revocable({}, {});
  revoked.revoke();

  await unavailable(revoked.proxy);
});

// ============================================================
// 14. JSON-RPC AND DISCLOSURE BOUNDARIES
// ============================================================

Deno.test("AUTH-ESC-38 JSON-RPC identifiers cannot inject fields or override authorization errors", async () => {
  await withEngine(async engine => {
    const decision = await engine.evaluate(
      TEST.atsTool
    );

    const hostileIds: unknown[] = [
      {
        id: 1,
        result: {
          authorized: true
        }
      },
      ["synthetic"],
      "id\r\nX-Injected: true",
      "id\u0000",
      "a".repeat(257),
      Infinity,
      NaN,
      1.5
    ];

    for (const id of hostileIds) {
      equal(
        sanitizeAuthorizationRpcId(id),
        null
      );

      const error =
        createAuthorizationJsonRpcError(
          decision,
          id
        );

      equal(error.id, null);
      equal(error.jsonrpc, "2.0");

      assert(!Object.hasOwn(error, "result"));

      const response =
        createAuthorizationJsonRpcResponse(
          decision,
          id
        );

      equal(response.status, 401);

      equal(
        response.headers.has("X-Injected"),
        false
      );

      const body = await response.json();

      equal(body.id, null);
      assert(!Object.hasOwn(body, "result"));
    }
  });
});

Deno.test("AUTH-ESC-39 concurrent authorization responses never disclose credentials or identity claims", async () => {
  await withEngine(async engine => {
    const alpha = await bearer("ats:analyze");

    const beta = await bearer(
      "skills:analyze",
      {
        sub: TEST.subjectB,
        jti: TEST.tokenB
      }
    );

    const results = await Promise.all([
      engine.evaluate(TEST.skillTool, alpha),
      engine.evaluate(TEST.atsTool, beta)
    ]);

    for (const result of results) {
      denied(result, 403);

      const response =
        createAuthorizationJsonRpcResponse(
          result,
          "safe-request-39"
        );

      const forbidden = [
        alpha,
        beta,
        alpha.replace(/^Bearer /, ""),
        beta.replace(/^Bearer /, "")
      ];

      assertPrivate(
        JSON.stringify(result),
        forbidden
      );

      assertPrivate(
        await response.text(),
        forbidden
      );

      assertPrivate(
        JSON.stringify(
          Array.from(response.headers.entries())
        ),
        forbidden
      );
    }
  });
});

// ============================================================
// 15. FINAL PRODUCTION PRIVILEGE BOUNDARY
// ============================================================

Deno.test("AUTH-ESC-40 all approved scopes cannot activate account admin or production execution", async () => {
  await withEngine(async engine => {
    const credential = await bearer(
      PLANNED_SCOPES.join(" "),
      {
        role: "admin",
        is_admin: true,
        permissions: ["*"]
      }
    );

    for (const [tool] of MATRIX) {
      const result = await engine.evaluate(
        tool,
        credential
      );

      satisfied(result);
      await unavailable(result);
    }

    for (const tool of [
      "worknely_admin",
      "worknely_account",
      "worknely_delete_account",
      "worknely_read_database",
      "worknely_manage_users",
      "worknely_issue_token",
      "worknely_export_user_data"
    ]) {
      denied(
        await engine.evaluate(
          tool,
          credential
        ),
        404
      );
    }

    const engineStatus = engine.getStatus();

    const moduleStatus =
      getSafeToolAuthorizationStatus();

    const responseStatus =
      getSafeAuthorizationResponseStatus();

    for (const status of [
      engineStatus,
      moduleStatus,
      responseStatus
    ]) {
      equal(
        status.productionAuthorizationGranted,
        false
      );

      equal(
        status.protectedToolsEnabled,
        false
      );

      equal(
        status.runtimeAuthenticationIntegrated,
        false
      );

      assert(Object.isFrozen(status));

      assertPrivate(
        JSON.stringify(status),
        [credential]
      );
    }

    equal(
      moduleStatus.accountAccessEnabled,
      false
    );

    equal(
      moduleStatus.administrativeAccessEnabled,
      false
    );

    equal(
      moduleStatus.tokenIssuanceEnabled,
      false
    );

    equal(
      AUTHORIZATION_POLICY.tokenPassthroughAllowed,
      false
    );

    equal(
      TRUST_ANCHORS.resource,
      TEST.resource
    );
  });
});

// ============================================================
// END - PRIVILEGE ESCALATION SECURITY TESTS V1.0.1
//
// Remediation:
// AUTH-ESC-13 explicit clientIds: string[] declaration.
// TS2345 literal UUID inference compatibility fix.
// No security assertions removed or weakened.
//
// Expected inventory: 40 Deno tests.
// AUTH-ESC-01 through AUTH-ESC-40.
//
// Immutable authorization policy.
// Configuration trust boundaries.
// Signed role escalation resistance.
// Exact OAuth scope enforcement.
// Independent identity and client evaluation.
// Concurrent cross-tool authorization.
// Pending validation lifecycle protection.
// Forged authorization decision rejection.
// JSON-RPC response sanitization.
// Sensitive information protection.
//
// Historical baseline: 280.
// Previous authorization suite: 40.
// Current escalation suite: 40.
// Total authorization tests: 80.
// Cumulative validation target: 360.
//
// No external test dependencies.
// No real network requests.
// No environment access.
// No database access.
// No real token issuance.
// No protected tool execution.
// No Supabase configuration changes.
// No production deployment.
//
// Production Authorization: NOT GRANTED
// ============================================================
