// ============================================================
// WORKNELY MCP TOOL AUTHORIZATION SECURITY TESTS
// Module: 10.6.2.5.1.9.2.3.5.3
// Version: 1.0.1
// Remediation: Sensitive Data Assertion Precision
// Expected Tests: 40
// Test IDs: AUTH-TOOL-01 through AUTH-TOOL-40
// Historical Baseline: 280
// Runtime: Deno / Native Web Crypto
// Credentials: SYNTHETIC ONLY
// Network: DENIED / MOCK JWKS TRANSPORT
// Production Authorization: NOT GRANTED
// ============================================================

import {
  AUTH_ENV,
  TRUST_ANCHORS,
  PLANNED_SCOPES,
  loadAuthConfig
} from "../mcp-auth-foundation/auth-config.ts";

import type {
  AuthConfig,
  ConfiguredAuthConfig,
  WorknelyScope
} from "../mcp-auth-foundation/auth-config.ts";

import {
  PROTECTED_RESOURCE_METADATA_URI
} from "../mcp-auth-metadata/auth-metadata.ts";

import {
  encodeBase64Url
} from "../mcp-auth-jwt/jwt-validator.ts";

import type {
  JwksFetch
} from "../mcp-auth-jwt/jwks-provider.ts";

import {
  TOOL_AUTHORIZATION_VERSION,
  TOOL_AUTHORIZATION_MODULE,
  AUTHORIZATION_POLICY,
  ToolAuthorizationError,
  resolveToolPolicy,
  getToolAuthorizationPolicies,
  createToolAuthorizationEngine,
  getSafeToolAuthorizationStatus
} from "./tool-authorization.ts";

import type {
  ToolAuthorizationEngine,
  ToolAuthorizationDecision,
  AuthorizationReason
} from "./tool-authorization.ts";

import {
  AUTHORIZATION_RESPONSE_VERSION,
  AUTHORIZATION_RESPONSE_MODULE,
  AUTHORIZATION_RESPONSE_POLICY,
  AUTHORIZATION_RPC_CODES,
  describeAuthorizationDecision,
  createAuthorizationHttpResponse,
  sanitizeAuthorizationRpcId,
  createAuthorizationJsonRpcError,
  createAuthorizationJsonRpcResponse,
  createUnavailableHttpResponse,
  getSafeAuthorizationResponseStatus
} from "./authorization-response.ts";

// ============================================================
// 01. INDEPENDENT SYNTHETIC TEST CONFIGURATION
// ============================================================

const TEST = Object.freeze({
  issuer:
    "https://xuyronnwsokfadnekeir.supabase.co/auth/v1",

  resource:
    "https://xuyronnwsokfadnekeir.supabase.co/functions/v1/worknely-mcp",

  endpoint:
    "https://xuyronnwsokfadnekeir.supabase.co/auth/v1/.well-known/jwks.json",

  clientId:
    "11111111-1111-4111-8111-111111111111",

  foreignClientId:
    "22222222-2222-4222-8222-222222222222",

  subject:
    "synthetic-authorization-user",

  tokenId:
    "synthetic-authorization-token",

  keyId:
    "synthetic-authorization-key-001",

  publicTool:
    "worknely_get_capabilities",

  atsTool:
    "worknely_ats_analysis",

  version:
    "1.0.1",

  expectedTests:
    40
} as const);

// ============================================================
// 02. INDEPENDENT EXPECTED TOOL MATRIX
// ============================================================

const EXPECTED_TOOLS = Object.freeze([
  Object.freeze({
    tool: "worknely_ats_analysis",
    scope: "ats:analyze"
  }),

  Object.freeze({
    tool: "worknely_skill_gap",
    scope: "skills:analyze"
  }),

  Object.freeze({
    tool: "worknely_job_match",
    scope: "jobs:match"
  }),

  Object.freeze({
    tool: "worknely_resume_optimizer",
    scope: "resume:optimize"
  }),

  Object.freeze({
    tool: "worknely_interview_prep",
    scope: "interview:prepare"
  }),

  Object.freeze({
    tool: "worknely_cover_letter",
    scope: "coverletter:generate"
  }),

  Object.freeze({
    tool: "worknely_career_plan",
    scope: "career:plan"
  })
] as const);

// ============================================================
// 03. LOCAL ASSERTIONS
// ============================================================

function assert(
  condition: unknown,
  message = "Authorization security assertion failed"
): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function equal(
  actual: unknown,
  expected: unknown,
  message = "Unexpected authorization result"
): void {
  assert(
    Object.is(actual, expected),
    message
  );
}

function includes(
  value: string,
  expected: string,
  message = "Expected security marker missing"
): void {
  assert(
    value.includes(expected),
    message
  );
}

function excludes(
  value: string,
  forbidden: string,
  message = "Forbidden security marker detected"
): void {
  assert(
    !value.includes(forbidden),
    message
  );
}

function assertNoExecution(
  decision: ToolAuthorizationDecision
): void {
  equal(
    decision.executionAllowed,
    false,
    "Unexpected execution authorization"
  );

  equal(
    decision.productionAuthorizationGranted,
    false,
    "Unexpected production authorization"
  );

  assert(
    Object.isFrozen(decision),
    "Authorization decision must be immutable"
  );
}

function assertDecision(
  decision: ToolAuthorizationDecision,
  expectedReason: AuthorizationReason,
  expectedStatus: ToolAuthorizationDecision["status"],
  expectedAuthenticated: boolean,
  expectedSatisfied: boolean
): void {
  equal(
    decision.reason,
    expectedReason,
    `Expected decision reason: ${expectedReason}`
  );

  equal(
    decision.status,
    expectedStatus,
    `Expected decision status: ${expectedStatus}`
  );

  equal(
    decision.authenticated,
    expectedAuthenticated
  );

  equal(
    decision.policySatisfied,
    expectedSatisfied
  );

  assertNoExecution(decision);
}

// ============================================================
// 04. CONFIGURATION FIXTURE
// ============================================================

function configuredAuth(
  overrides: Record<string, string> = {}
): ConfiguredAuthConfig {
  const values: Record<string, string> = {
    [AUTH_ENV.mode]: "configured",
    [AUTH_ENV.issuer]: TEST.issuer,
    [AUTH_ENV.resource]: TEST.resource,
    [AUTH_ENV.audience]: TEST.resource,
    [AUTH_ENV.algorithm]: "ES256",
    [AUTH_ENV.clientIds]: TEST.clientId,
    [AUTH_ENV.scopes]: PLANNED_SCOPES.join(","),
    [AUTH_ENV.clockTolerance]: "30",
    [AUTH_ENV.maxTokenBytes]: "8192",
    [AUTH_ENV.maxTokenLifetime]: "3600",
    [AUTH_ENV.jwksTimeout]: "3000",
    [AUTH_ENV.jwksCacheTtl]: "300",
    ...overrides
  };

  const configuration = loadAuthConfig(
    name => Object.hasOwn(values, name)
      ? values[name]
      : undefined
  );

  assert(
    configuration.mode === "configured"
  );

  return configuration;
}

function disabledAuth(): AuthConfig {
  return loadAuthConfig(
    () => undefined
  );
}

// ============================================================
// 05. EPHEMERAL CRYPTOGRAPHIC FIXTURE
// ============================================================

interface CryptoFixture {
  readonly privateKey: CryptoKey;
  readonly foreignPrivateKey: CryptoKey;
  readonly publicJwk: JsonWebKey & { kid: string };
  readonly jwks: string;
}

let fixturePromise:
  Promise<CryptoFixture> | undefined;

async function createFixture():
  Promise<CryptoFixture> {
  const trusted =
    await crypto.subtle.generateKey(
      {
        name: "ECDSA",
        namedCurve: "P-256"
      },
      false,
      ["sign", "verify"]
    );

  const foreign =
    await crypto.subtle.generateKey(
      {
        name: "ECDSA",
        namedCurve: "P-256"
      },
      false,
      ["sign", "verify"]
    );

  const exportedPublicKey =
    await crypto.subtle.exportKey(
      "jwk",
      trusted.publicKey
    );

  const publicJwk:
    JsonWebKey & { kid: string } = {
      ...exportedPublicKey,
      kid: TEST.keyId,
      alg: "ES256",
      use: "sig",
      key_ops: ["verify"]
    };

  assert(
    !Object.hasOwn(publicJwk, "d"),
    "Private key material detected"
  );

  equal(
    trusted.privateKey.extractable,
    false
  );

  equal(
    foreign.privateKey.extractable,
    false
  );

  return Object.freeze({
    privateKey: trusted.privateKey,
    foreignPrivateKey: foreign.privateKey,
    publicJwk: Object.freeze(publicJwk),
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
// 06. SYNTHETIC ACCESS TOKEN SIGNING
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

async function syntheticToken(
  scope: string = "ats:analyze",
  claimOverrides: Record<string, unknown> = {},
  headerOverrides: Record<string, unknown> = {},
  useForeignKey = false
): Promise<string> {
  const current = await fixture();

  const now = Math.floor(
    Date.now() / 1000
  );

  const header = encodeJson({
    alg: "ES256",
    typ: "at+jwt",
    kid: TEST.keyId,
    ...headerOverrides
  });

  const payload = encodeJson({
    iss: TEST.issuer,
    aud: TEST.resource,
    sub: TEST.subject,
    client_id: TEST.clientId,
    jti: TEST.tokenId,
    iat: now - 10,
    exp: now + 300,
    nbf: now - 10,
    scope,
    ...claimOverrides
  });

  const signingInput =
    `${header}.${payload}`;

  const signature =
    await crypto.subtle.sign(
      {
        name: "ECDSA",
        hash: "SHA-256"
      },
      useForeignKey
        ? current.foreignPrivateKey
        : current.privateKey,
      new TextEncoder().encode(
        signingInput
      )
    );

  const bytes = new Uint8Array(
    signature
  );

  equal(
    bytes.length,
    64,
    "Unexpected ES256 signature length"
  );

  return (
    `${signingInput}.${encodeBase64Url(bytes)}`
  );
}

async function bearer(
  scope: string = "ats:analyze",
  claimOverrides: Record<string, unknown> = {},
  headerOverrides: Record<string, unknown> = {},
  useForeignKey = false
): Promise<string> {
  return `Bearer ${await syntheticToken(
    scope,
    claimOverrides,
    headerOverrides,
    useForeignKey
  )}`;
}

// ============================================================
// 07. MOCK JWKS TRANSPORT
// ============================================================

interface MockRequest {
  readonly input: string;
  readonly init: RequestInit;
}

function mockTransport(
  responseFactory: () =>
    Response | Promise<Response>
) {
  const requests: MockRequest[] = [];

  const fetcher: JwksFetch = async (
    input,
    init
  ) => {
    requests.push({
      input,
      init
    });

    equal(
      input,
      TEST.endpoint,
      "Unexpected JWKS destination"
    );

    equal(init.method, "GET");
    equal(init.redirect, "error");
    equal(init.credentials, "omit");

    const headers = new Headers(
      init.headers
    );

    equal(
      headers.has("Authorization"),
      false,
      "Token passthrough detected"
    );

    equal(
      headers.has("Cookie"),
      false,
      "Cookie forwarding detected"
    );

    return await responseFactory();
  };

  return {
    fetcher,
    requests,
    calls: () => requests.length
  };
}

function jwksResponse(
  body: string
): Response {
  return new Response(
    body,
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "max-age=300"
      }
    }
  );
}

// ============================================================
// 08. ISOLATED ENGINE HARNESS
// ============================================================

async function harness(
  configuration: AuthConfig = configuredAuth(),
  responseFactory?:
    () => Response | Promise<Response>
) {
  const current = await fixture();

  const transport = mockTransport(
    responseFactory ??
      (() => jwksResponse(current.jwks))
  );

  const engine =
    createToolAuthorizationEngine(
      configuration,
      {
        fetcher: transport.fetcher,
        clock: () => 1000
      }
    );

  return {
    engine,
    transport,
    close: () => engine.close()
  };
}

async function withEngine<T>(
  operation: (
    engine: ToolAuthorizationEngine,
    transport: ReturnType<typeof mockTransport>
  ) => Promise<T>,
  configuration: AuthConfig = configuredAuth(),
  responseFactory?:
    () => Response | Promise<Response>
): Promise<T> {
  const current = await harness(
    configuration,
    responseFactory
  );

  try {
    return await operation(
      current.engine,
      current.transport
    );
  } finally {
    current.close();
  }
}

// ============================================================
// 09. RESPONSE SECURITY HELPERS
// ============================================================

function assertSecurityHeaders(
  response: Response
): void {
  equal(
    response.headers.get("Cache-Control"),
    "no-store"
  );

  equal(
    response.headers.get("Pragma"),
    "no-cache"
  );

  equal(
    response.headers.get("X-Content-Type-Options"),
    "nosniff"
  );

  equal(
    response.headers.get("Referrer-Policy"),
    "no-referrer"
  );

  equal(
    response.headers.get("X-Frame-Options"),
    "DENY"
  );

  includes(
    response.headers.get(
      "Content-Security-Policy"
    ) ?? "",
    "default-src 'none'"
  );

  includes(
    response.headers.get("Content-Type") ?? "",
    "application/json"
  );

  for (const header of [
    "Set-Cookie",
    "Location",
    "Access-Control-Allow-Origin",
    "Authorization"
  ]) {
    equal(
      response.headers.has(header),
      false
    );
  }
}

function assertChallenge(
  response: Response,
  expectedScope: WorknelyScope,
  expectedError?: string
): void {
  const challenge =
    response.headers.get("WWW-Authenticate");

  assert(
    challenge !== null,
    "Missing OAuth challenge"
  );

  assert(
    challenge.startsWith("Bearer ")
  );

  includes(
    challenge,
    `resource_metadata="${PROTECTED_RESOURCE_METADATA_URI}"`
  );

  includes(
    challenge,
    `scope="${expectedScope}"`
  );

  if (expectedError === undefined) {
    excludes(
      challenge,
      'error="'
    );
  } else {
    includes(
      challenge,
      `error="${expectedError}"`
    );
  }

  assert(
    !/[\r\n\u0000]/.test(challenge)
  );

  assert(
    challenge.length <=
      AUTHORIZATION_RESPONSE_POLICY.maxChallengeLength
  );
}

async function assertHttpError(
  response: Response,
  expectedStatus: number,
  expectedError: string
): Promise<void> {
  equal(
    response.status,
    expectedStatus
  );

  assertSecurityHeaders(response);

  const text = await response.text();

  assert(
    new TextEncoder().encode(text).byteLength <=
      AUTHORIZATION_RESPONSE_POLICY.maxResponseBytes
  );

  const body = JSON.parse(text);

  equal(
    body.error,
    expectedError
  );

  assert(
    typeof body.message === "string"
  );

  equal(
    Object.keys(body).sort().join(","),
    "error,message"
  );
}

// ============================================================
// 09.1. SENSITIVE DATA ASSERTION PRECISION V1.0.1
//
// Preserve all original credential and identity checks.
//
// The exact boolean policy declaration
// stackTraceDisclosureAllowed: false
// is not an exposed stack trace.
//
// The exception is restricted to an explicitly approved
// status inspection. HTTP and JSON-RPC responses retain
// the original unconditional stackTrace prohibition.
// ============================================================

function assertNoSensitiveData(
  serialized: string,
  credential?: string,
  allowDisabledStackTracePolicy = false
): void {
  const forbidden = [
    TEST.subject,
    TEST.tokenId,
    TEST.clientId,
    TEST.foreignClientId,
    TEST.keyId,
    "privateKey",
    "signatureVerified",
    "claimsVerified",
    "foreignPrivateKey"
  ];

  for (const value of forbidden) {
    excludes(
      serialized,
      value,
      "Sensitive information exposed"
    );
  }

  let inspected = serialized;

  if (allowDisabledStackTracePolicy) {
    const parsed: unknown =
      JSON.parse(serialized);

    assert(
      typeof parsed === "object" &&
        parsed !== null &&
        !Array.isArray(parsed),
      "Invalid security status structure"
    );

    const status =
      parsed as Record<string, unknown>;

    assert(
      Object.hasOwn(
        status,
        "stackTraceDisclosureAllowed"
      ),
      "Missing stack trace disclosure policy"
    );

    equal(
      status.stackTraceDisclosureAllowed,
      false,
      "Stack trace disclosure must remain disabled"
    );

    const exactPolicy =
      '"stackTraceDisclosureAllowed":false';

    const firstOccurrence =
      serialized.indexOf(exactPolicy);

    assert(
      firstOccurrence !== -1,
      "Expected exact disabled stack trace policy"
    );

    equal(
      serialized.lastIndexOf(exactPolicy),
      firstOccurrence,
      "Duplicate stack trace disclosure policy"
    );

    // Remove only the single verified policy declaration.
    // Every other stackTrace occurrence remains forbidden.

    inspected =
      serialized.slice(0, firstOccurrence) +
      serialized.slice(
        firstOccurrence + exactPolicy.length
      );
  }

  excludes(
    inspected,
    "stackTrace",
    "Stack trace information exposed"
  );

  if (credential !== undefined) {
    excludes(
      serialized,
      credential,
      "Credential exposed"
    );

    excludes(
      serialized,
      credential.replace(/^Bearer /, ""),
      "Raw token exposed"
    );
  }
}

// ============================================================
// 09.2. ASSERTION NEGATIVE CONTROL
//
// Used within AUTH-TOOL-40.
// Does not introduce additional Deno test identifiers.
// ============================================================

function assertSensitiveDataRejected(
  serialized: string,
  credential?: string,
  allowDisabledStackTracePolicy = false
): void {
  let rejected = false;

  try {
    assertNoSensitiveData(
      serialized,
      credential,
      allowDisabledStackTracePolicy
    );
  } catch {
    rejected = true;
  }

  assert(
    rejected,
    "Sensitive data assertion accepted unsafe content"
  );
}

// ============================================================
// 10. GRANULAR AUTHORIZATION HELPER
// ============================================================

async function verifyGranularScope(
  tool: string,
  scope: WorknelyScope
): Promise<void> {
  await withEngine(
    async (engine, transport) => {
      const credential =
        await bearer(scope);

      let satisfied = 0;

      for (const candidate of EXPECTED_TOOLS) {
        const decision =
          await engine.evaluate(
            candidate.tool,
            credential
          );

        equal(
          decision.requiredScope,
          candidate.scope
        );

        if (candidate.tool === tool) {
          assertDecision(
            decision,
            "SCOPE_REQUIREMENTS_SATISFIED",
            200,
            true,
            true
          );

          satisfied++;
        } else {
          assertDecision(
            decision,
            "INSUFFICIENT_SCOPE",
            403,
            true,
            false
          );
        }
      }

      equal(
        satisfied,
        1,
        "Single scope granted multiple tool policies"
      );

      equal(
        transport.calls(),
        1,
        "Unexpected JWKS cache behavior"
      );
    }
  );
}

// ============================================================
// 11. MODULE IDENTITY AND POLICY INVENTORY
// ============================================================

Deno.test("AUTH-TOOL-01 module identity and immutable security policy", () => {
  equal(
    TOOL_AUTHORIZATION_VERSION,
    "1.0.0"
  );

  equal(
    TOOL_AUTHORIZATION_MODULE,
    "10.6.2.5.1.9.2.3.5.1"
  );

  equal(
    AUTHORIZATION_RESPONSE_VERSION,
    "1.0.0"
  );

  equal(
    AUTHORIZATION_RESPONSE_MODULE,
    "10.6.2.5.1.9.2.3.5.2"
  );

  equal(
    AUTHORIZATION_POLICY.protocolVersion,
    "2025-11-25"
  );

  equal(
    AUTHORIZATION_POLICY.issuer,
    TEST.issuer
  );

  equal(
    AUTHORIZATION_POLICY.audience,
    TEST.resource
  );

  equal(
    TRUST_ANCHORS.jwksUri,
    TEST.endpoint
  );

  assert(
    Object.isFrozen(AUTHORIZATION_POLICY)
  );

  assert(
    Object.isFrozen(
      AUTHORIZATION_RESPONSE_POLICY
    )
  );

  equal(
    AUTHORIZATION_POLICY.denyByDefault,
    true
  );

  equal(
    AUTHORIZATION_POLICY.wildcardScopesAllowed,
    false
  );

  equal(
    AUTHORIZATION_POLICY.productionAuthorizationGranted,
    false
  );
});

Deno.test("AUTH-TOOL-02 exact immutable tool policy inventory", () => {
  const policies =
    getToolAuthorizationPolicies();

  equal(policies.length, 8);

  assert(
    Object.isFrozen(policies)
  );

  const publicPolicies = policies.filter(
    policy => policy.access === "public"
  );

  const protectedPolicies = policies.filter(
    policy => policy.access === "protected"
  );

  equal(publicPolicies.length, 1);
  equal(protectedPolicies.length, 7);

  equal(
    publicPolicies[0].tool,
    TEST.publicTool
  );

  equal(
    publicPolicies[0].requiredScope,
    null
  );

  for (const expected of EXPECTED_TOOLS) {
    const policy = resolveToolPolicy(
      expected.tool
    );

    assert(policy !== null);

    equal(policy.access, "protected");

    equal(
      policy.requiredScope,
      expected.scope
    );

    assert(
      Object.isFrozen(policy)
    );
  }

  equal(
    new Set(
      protectedPolicies.map(
        policy => policy.requiredScope
      )
    ).size,
    7
  );
});

Deno.test("AUTH-TOOL-03 reject unknown malformed and inherited tool names", async () => {
  const invalidNames: unknown[] = [
    undefined,
    null,
    123,
    true,
    {},
    [],
    "",
    "unknown_tool",
    "__proto__",
    "constructor",
    "toString",
    "hasOwnProperty",
    "WORKNELY_ATS_ANALYSIS",
    "worknely_ats_analysis ",
    " worknely_ats_analysis",
    "worknely_ats_analysis\n",
    "worknely_ats_analysis\u0000",
    "worknely_ats_analysis/extra",
    "worknely_ats_analysis%20",
    "a".repeat(129)
  ];

  await withEngine(
    async (engine, transport) => {
      for (const name of invalidNames) {
        equal(
          resolveToolPolicy(name),
          null
        );

        const decision =
          await engine.evaluate(name);

        assertDecision(
          decision,
          "UNKNOWN_TOOL",
          404,
          false,
          false
        );

        equal(decision.tool, null);
      }

      equal(transport.calls(), 0);
    }
  );
});

Deno.test("AUTH-TOOL-04 public capability policy does not authenticate or execute", async () => {
  await withEngine(
    async (engine, transport) => {
      for (const credential of [
        undefined,
        "invalid credential",
        await bearer()
      ]) {
        const decision =
          await engine.evaluate(
            TEST.publicTool,
            credential
          );

        assertDecision(
          decision,
          "PUBLIC_TOOL",
          200,
          false,
          true
        );

        equal(
          decision.requiredScope,
          null
        );
      }

      equal(transport.calls(), 0);
    }
  );
});

Deno.test("AUTH-TOOL-05 disabled authentication denies all protected tools", async () => {
  await withEngine(
    async (engine, transport) => {
      const credential = await bearer();

      for (const tool of EXPECTED_TOOLS) {
        const decision =
          await engine.evaluate(
            tool.tool,
            credential
          );

        assertDecision(
          decision,
          "AUTHENTICATION_DISABLED",
          503,
          false,
          false
        );
      }

      const publicDecision =
        await engine.evaluate(
          TEST.publicTool
        );

      assertDecision(
        publicDecision,
        "PUBLIC_TOOL",
        200,
        false,
        true
      );

      equal(transport.calls(), 0);
    },
    disabledAuth()
  );
});

// ============================================================
// 12. SEVEN GRANULAR TOOL AUTHORIZATION TESTS
// ============================================================

Deno.test("AUTH-TOOL-06 ATS analysis requires only its exact scope", async () => {
  await verifyGranularScope(
    "worknely_ats_analysis",
    "ats:analyze"
  );
});

Deno.test("AUTH-TOOL-07 skill gap analysis requires only its exact scope", async () => {
  await verifyGranularScope(
    "worknely_skill_gap",
    "skills:analyze"
  );
});

Deno.test("AUTH-TOOL-08 job matching requires only its exact scope", async () => {
  await verifyGranularScope(
    "worknely_job_match",
    "jobs:match"
  );
});

Deno.test("AUTH-TOOL-09 resume optimizer requires only its exact scope", async () => {
  await verifyGranularScope(
    "worknely_resume_optimizer",
    "resume:optimize"
  );
});

Deno.test("AUTH-TOOL-10 interview preparation requires only its exact scope", async () => {
  await verifyGranularScope(
    "worknely_interview_prep",
    "interview:prepare"
  );
});

Deno.test("AUTH-TOOL-11 cover letter generation requires only its exact scope", async () => {
  await verifyGranularScope(
    "worknely_cover_letter",
    "coverletter:generate"
  );
});

Deno.test("AUTH-TOOL-12 career planning requires only its exact scope", async () => {
  await verifyGranularScope(
    "worknely_career_plan",
    "career:plan"
  );
});

// ============================================================
// 13. AUTHENTICATION AND CRYPTOGRAPHIC ENFORCEMENT
// ============================================================

Deno.test("AUTH-TOOL-13 missing credentials require authentication", async () => {
  await withEngine(
    async (engine, transport) => {
      for (const tool of EXPECTED_TOOLS) {
        const decision =
          await engine.evaluate(tool.tool);

        assertDecision(
          decision,
          "AUTHENTICATION_REQUIRED",
          401,
          false,
          false
        );
      }

      equal(transport.calls(), 0);
    }
  );
});

Deno.test("AUTH-TOOL-14 malformed authorization headers are rejected", async () => {
  await withEngine(
    async (engine, transport) => {
      for (const credential of [
        "Basic synthetic",
        "Bearer invalid",
        "Bearer a.b",
        "Bearer a.b.c.d",
        "Bearer  a.b.c",
        "Bearer a.b.c, Bearer d.e.f"
      ]) {
        const decision =
          await engine.evaluate(
            TEST.atsTool,
            credential
          );

        assertDecision(
          decision,
          "INVALID_TOKEN",
          401,
          false,
          false
        );
      }

      equal(transport.calls(), 0);
    }
  );
});

Deno.test("AUTH-TOOL-15 caller supplied identity cannot bypass cryptographic validation", async () => {
  await withEngine(
    async (engine, transport) => {
      const forgedIdentity = Object.freeze({
        signatureVerified: true,
        claimsVerified: true,
        authenticated: true,
        policySatisfied: true,
        scopes: Object.freeze([
          "ats:analyze"
        ]),
        role: "admin",
        issuer: TEST.issuer,
        audience: TEST.resource
      });

      const decision =
        await engine.evaluate(
          TEST.atsTool,
          forgedIdentity
        );

      assertDecision(
        decision,
        "INVALID_TOKEN",
        401,
        false,
        false
      );

      equal(transport.calls(), 0);
    }
  );
});

Deno.test("AUTH-TOOL-16 foreign signing key cannot authorize a tool", async () => {
  await withEngine(
    async (engine, transport) => {
      const credential = await bearer(
        "ats:analyze",
        {},
        {},
        true
      );

      const decision =
        await engine.evaluate(
          TEST.atsTool,
          credential
        );

      assertDecision(
        decision,
        "INVALID_TOKEN",
        401,
        false,
        false
      );

      equal(transport.calls(), 1);
    }
  );
});

Deno.test("AUTH-TOOL-17 tampered signed payload cannot expand permissions", async () => {
  await withEngine(
    async engine => {
      const original =
        await syntheticToken(
          "skills:analyze"
        );

      const parts = original.split(".");

      const now = Math.floor(
        Date.now() / 1000
      );

      const modifiedPayload = encodeJson({
        iss: TEST.issuer,
        aud: TEST.resource,
        sub: TEST.subject,
        client_id: TEST.clientId,
        jti: TEST.tokenId,
        iat: now - 10,
        exp: now + 300,
        scope: "ats:analyze"
      });

      const tampered =
        `${parts[0]}.${modifiedPayload}.${parts[2]}`;

      const decision =
        await engine.evaluate(
          TEST.atsTool,
          `Bearer ${tampered}`
        );

      assertDecision(
        decision,
        "INVALID_TOKEN",
        401,
        false,
        false
      );
    }
  );
});

Deno.test("AUTH-TOOL-18 expired signed access token is rejected", async () => {
  await withEngine(
    async engine => {
      const now = Math.floor(
        Date.now() / 1000
      );

      const credential = await bearer(
        "ats:analyze",
        {
          iat: now - 600,
          nbf: now - 600,
          exp: now - 120
        }
      );

      const decision =
        await engine.evaluate(
          TEST.atsTool,
          credential
        );

      assertDecision(
        decision,
        "INVALID_TOKEN",
        401,
        false,
        false
      );
    }
  );
});

Deno.test("AUTH-TOOL-19 token issued for another audience is rejected", async () => {
  await withEngine(
    async engine => {
      for (const audience of [
        "https://foreign.example/resource",
        "authenticated",
        [
          TEST.resource,
          "https://foreign.example/resource"
        ]
      ]) {
        const credential = await bearer(
          "ats:analyze",
          {
            aud: audience
          }
        );

        const decision =
          await engine.evaluate(
            TEST.atsTool,
            credential
          );

        assertDecision(
          decision,
          "INVALID_TOKEN",
          401,
          false,
          false
        );
      }
    }
  );
});

Deno.test("AUTH-TOOL-20 token issued by an untrusted issuer is rejected", async () => {
  await withEngine(
    async engine => {
      const credential = await bearer(
        "ats:analyze",
        {
          iss: "https://foreign.example/auth"
        }
      );

      const decision =
        await engine.evaluate(
          TEST.atsTool,
          credential
        );

      assertDecision(
        decision,
        "INVALID_TOKEN",
        401,
        false,
        false
      );
    }
  );
});

Deno.test("AUTH-TOOL-21 unapproved OAuth client cannot authorize tools", async () => {
  await withEngine(
    async engine => {
      const credential = await bearer(
        "ats:analyze",
        {
          client_id: TEST.foreignClientId
        }
      );

      const decision =
        await engine.evaluate(
          TEST.atsTool,
          credential
        );

      assertDecision(
        decision,
        "INVALID_TOKEN",
        401,
        false,
        false
      );
    }
  );
});

Deno.test("AUTH-TOOL-22 wildcard duplicate and unknown scopes are rejected", async () => {
  await withEngine(
    async engine => {
      for (const scope of [
        "*",
        "ats:*",
        "admin",
        "ATS:ANALYZE",
        "ats:analyze ats:analyze",
        "ats:analyze admin",
        "ats:analyze,skills:analyze",
        "ats:analyze  skills:analyze"
      ]) {
        const credential =
          await bearer(scope);

        const decision =
          await engine.evaluate(
            TEST.atsTool,
            credential
          );

        assertDecision(
          decision,
          "INVALID_TOKEN",
          401,
          false,
          false
        );
      }
    }
  );
});

Deno.test("AUTH-TOOL-23 server scope allowlist cannot be expanded by token claims", async () => {
  const configuration = configuredAuth({
    [AUTH_ENV.scopes]: "ats:analyze"
  });

  await withEngine(
    async (engine, transport) => {
      const credential =
        await bearer("skills:analyze");

      const disabledScopeDecision =
        await engine.evaluate(
          "worknely_skill_gap",
          credential
        );

      assertDecision(
        disabledScopeDecision,
        "SCOPE_NOT_CONFIGURED",
        403,
        false,
        false
      );

      equal(transport.calls(), 0);

      const expandedToken = await bearer(
        "ats:analyze skills:analyze"
      );

      const expandedDecision =
        await engine.evaluate(
          TEST.atsTool,
          expandedToken
        );

      assertDecision(
        expandedDecision,
        "INVALID_TOKEN",
        401,
        false,
        false
      );

      const allowedDecision =
        await engine.evaluate(
          TEST.atsTool,
          await bearer("ats:analyze")
        );

      assertDecision(
        allowedDecision,
        "SCOPE_REQUIREMENTS_SATISFIED",
        200,
        true,
        true
      );
    },
    configuration
  );
});

Deno.test("AUTH-TOOL-24 unavailable JWKS provider fails closed", async () => {
  await withEngine(
    async (engine, transport) => {
      const decision =
        await engine.evaluate(
          TEST.atsTool,
          await bearer()
        );

      assertDecision(
        decision,
        "AUTHORIZATION_UNAVAILABLE",
        503,
        false,
        false
      );

      equal(transport.calls(), 1);

      const response =
        createAuthorizationHttpResponse(
          decision
        );

      equal(
        response.headers.has(
          "WWW-Authenticate"
        ),
        false
      );

      await assertHttpError(
        response,
        503,
        "SERVICE_UNAVAILABLE"
      );
    },
    configuredAuth(),
    () => new Response(
      "synthetic upstream failure",
      {
        status: 503
      }
    )
  );
});

// ============================================================
// 14. HTTP AND OAUTH CHALLENGE SECURITY
// ============================================================

Deno.test("AUTH-TOOL-25 missing token returns HTTP 401 and minimal scope challenge", async () => {
  await withEngine(
    async engine => {
      const decision =
        await engine.evaluate(
          TEST.atsTool
        );

      const response =
        createAuthorizationHttpResponse(
          decision
        );

      assertChallenge(
        response,
        "ats:analyze"
      );

      await assertHttpError(
        response,
        401,
        "AUTHENTICATION_REQUIRED"
      );
    }
  );
});

Deno.test("AUTH-TOOL-26 invalid token returns sanitized HTTP 401 challenge", async () => {
  await withEngine(
    async engine => {
      const decision =
        await engine.evaluate(
          TEST.atsTool,
          "Bearer invalid"
        );

      const response =
        createAuthorizationHttpResponse(
          decision
        );

      assertChallenge(
        response,
        "ats:analyze",
        "invalid_token"
      );

      await assertHttpError(
        response,
        401,
        "INVALID_TOKEN"
      );
    }
  );
});

Deno.test("AUTH-TOOL-27 insufficient scope returns HTTP 403 step-up challenge", async () => {
  await withEngine(
    async engine => {
      const credential =
        await bearer("ats:analyze");

      const decision =
        await engine.evaluate(
          "worknely_job_match",
          credential
        );

      const response =
        createAuthorizationHttpResponse(
          decision
        );

      assertChallenge(
        response,
        "jobs:match",
        "insufficient_scope"
      );

      const challenge =
        response.headers.get(
          "WWW-Authenticate"
        ) ?? "";

      excludes(
        challenge,
        "ats:analyze"
      );

      await assertHttpError(
        response,
        403,
        "INSUFFICIENT_SCOPE"
      );
    }
  );
});

Deno.test("AUTH-TOOL-28 every protected tool advertises only its required scope", async () => {
  await withEngine(
    async (engine, transport) => {
      for (const expected of EXPECTED_TOOLS) {
        const decision =
          await engine.evaluate(
            expected.tool
          );

        const response =
          createAuthorizationHttpResponse(
            decision
          );

        assertChallenge(
          response,
          expected.scope
        );

        const challenge =
          response.headers.get(
            "WWW-Authenticate"
          ) ?? "";

        for (const other of EXPECTED_TOOLS) {
          if (
            other.scope !== expected.scope
          ) {
            excludes(
              challenge,
              other.scope
            );
          }
        }

        await assertHttpError(
          response,
          401,
          "AUTHENTICATION_REQUIRED"
        );
      }

      equal(transport.calls(), 0);
    }
  );
});

Deno.test("AUTH-TOOL-29 unconfigured scope returns HTTP 403 without challenge", async () => {
  await withEngine(
    async engine => {
      const decision =
        await engine.evaluate(
          "worknely_skill_gap"
        );

      const response =
        createAuthorizationHttpResponse(
          decision
        );

      equal(
        response.headers.has(
          "WWW-Authenticate"
        ),
        false
      );

      await assertHttpError(
        response,
        403,
        "ACCESS_DENIED"
      );
    },
    configuredAuth({
      [AUTH_ENV.scopes]: "ats:analyze"
    })
  );
});

Deno.test("AUTH-TOOL-30 unknown tool returns sanitized HTTP 404", async () => {
  await withEngine(
    async engine => {
      const unknownTool =
        "synthetic_unknown_tool";

      const decision =
        await engine.evaluate(
          unknownTool
        );

      const response =
        createAuthorizationHttpResponse(
          decision
        );

      equal(response.status, 404);

      equal(
        response.headers.has(
          "WWW-Authenticate"
        ),
        false
      );

      const body = await response.text();

      excludes(
        body,
        unknownTool
      );

      equal(
        JSON.parse(body).error,
        "TOOL_NOT_FOUND"
      );

      assertSecurityHeaders(response);
    }
  );
});

Deno.test("AUTH-TOOL-31 disabled authentication returns HTTP 503 without OAuth challenge", async () => {
  await withEngine(
    async engine => {
      const decision =
        await engine.evaluate(
          TEST.atsTool
        );

      const response =
        createAuthorizationHttpResponse(
          decision
        );

      equal(
        response.headers.has(
          "WWW-Authenticate"
        ),
        false
      );

      await assertHttpError(
        response,
        503,
        "SERVICE_UNAVAILABLE"
      );
    },
    disabledAuth()
  );
});

Deno.test("AUTH-TOOL-32 satisfied policies never produce successful execution responses", async () => {
  await withEngine(
    async engine => {
      const publicDecision =
        await engine.evaluate(
          TEST.publicTool
        );

      const protectedDecision =
        await engine.evaluate(
          TEST.atsTool,
          await bearer()
        );

      for (const decision of [
        publicDecision,
        protectedDecision
      ]) {
        equal(
          decision.policySatisfied,
          true
        );

        assertNoExecution(decision);

        const response =
          createAuthorizationHttpResponse(
            decision
          );

        equal(
          response.headers.has(
            "WWW-Authenticate"
          ),
          false
        );

        await assertHttpError(
          response,
          503,
          "SERVICE_UNAVAILABLE"
        );
      }
    }
  );
});

// ============================================================
// 15. JSON-RPC AND INFORMATION DISCLOSURE
// ============================================================

Deno.test("AUTH-TOOL-33 JSON-RPC authentication error preserves validated request ID", async () => {
  await withEngine(
    async engine => {
      const decision =
        await engine.evaluate(
          TEST.atsTool
        );

      const error =
        createAuthorizationJsonRpcError(
          decision,
          17
        );

      equal(error.jsonrpc, "2.0");
      equal(error.id, 17);
      equal(error.error.code, -32001);

      equal(
        error.error.data.error,
        "AUTHENTICATION_REQUIRED"
      );

      equal(
        error.error.code,
        AUTHORIZATION_RPC_CODES.authenticationRequired
      );

      assert(
        Object.isFrozen(error)
      );

      assert(
        Object.isFrozen(error.error)
      );

      assert(
        Object.isFrozen(error.error.data)
      );

      assert(
        !Object.hasOwn(error, "result")
      );
    }
  );
});

Deno.test("AUTH-TOOL-34 JSON-RPC insufficient scope preserves HTTP 403 and challenge", async () => {
  await withEngine(
    async engine => {
      const decision =
        await engine.evaluate(
          "worknely_career_plan",
          await bearer("ats:analyze")
        );

      const response =
        createAuthorizationJsonRpcResponse(
          decision,
          "request-34"
        );

      equal(response.status, 403);

      assertSecurityHeaders(response);

      assertChallenge(
        response,
        "career:plan",
        "insufficient_scope"
      );

      const body = await response.json();

      equal(body.jsonrpc, "2.0");
      equal(body.id, "request-34");
      equal(body.error.code, -32003);

      equal(
        body.error.data.error,
        "INSUFFICIENT_SCOPE"
      );

      assert(
        !Object.hasOwn(body, "result")
      );
    }
  );
});

Deno.test("AUTH-TOOL-35 JSON-RPC request IDs are bounded and sanitized", () => {
  for (const value of [
    "request-35",
    "",
    "a".repeat(256),
    0,
    42,
    -42,
    Number.MAX_SAFE_INTEGER
  ]) {
    equal(
      sanitizeAuthorizationRpcId(value),
      value
    );
  }

  for (const value of [
    undefined,
    null,
    {},
    [],
    true,
    Symbol("synthetic"),
    1n,
    NaN,
    Infinity,
    -Infinity,
    1.5,
    Number.MAX_SAFE_INTEGER + 1,
    "a".repeat(257),
    "request\r\ninjection",
    "request\u0000",
    "request\u007F"
  ]) {
    equal(
      sanitizeAuthorizationRpcId(value),
      null
    );
  }
});

Deno.test("AUTH-TOOL-36 malformed authorization decisions fail closed", async () => {
  await withEngine(
    async engine => {
      const validDecision =
        await engine.evaluate(
          TEST.atsTool
        );

      const invalidDecisions: unknown[] = [
        undefined,
        null,
        "invalid",
        123,
        [],
        {},
        { ...validDecision },

        Object.freeze({
          ...validDecision,
          executionAllowed: true
        }),

        Object.freeze({
          ...validDecision,
          productionAuthorizationGranted: true
        }),

        Object.freeze({
          ...validDecision,
          requiredScope: "admin"
        }),

        Object.freeze({
          ...validDecision,
          status: 200
        }),

        Object.freeze({
          ...validDecision,
          policySatisfied: true
        }),

        Object.freeze({
          ...validDecision,
          authenticated: true
        }),

        Object.freeze({
          ...validDecision,
          token: "synthetic-secret"
        })
      ];

      for (const input of invalidDecisions) {
        const descriptor =
          describeAuthorizationDecision(
            input
          );

        equal(descriptor.status, 503);

        equal(
          descriptor.error,
          "SERVICE_UNAVAILABLE"
        );

        equal(descriptor.challenge, null);

        const response =
          createAuthorizationHttpResponse(
            input
          );

        await assertHttpError(
          response,
          503,
          "SERVICE_UNAVAILABLE"
        );
      }
    }
  );
});

Deno.test("AUTH-TOOL-37 authorization responses never disclose synthetic credentials or identity claims", async () => {
  await withEngine(
    async engine => {
      const credential =
        await bearer("ats:analyze");

      const decision =
        await engine.evaluate(
          "worknely_skill_gap",
          credential
        );

      assertDecision(
        decision,
        "INSUFFICIENT_SCOPE",
        403,
        true,
        false
      );

      assertNoSensitiveData(
        JSON.stringify(decision),
        credential
      );

      const descriptor =
        describeAuthorizationDecision(
          decision
        );

      assertNoSensitiveData(
        JSON.stringify(descriptor),
        credential
      );

      const response =
        createAuthorizationHttpResponse(
          decision
        );

      assertNoSensitiveData(
        await response.text(),
        credential
      );

      assertNoSensitiveData(
        JSON.stringify(
          Array.from(
            response.headers.entries()
          )
        ),
        credential
      );

      const rpcResponse =
        createAuthorizationJsonRpcResponse(
          decision,
          "safe-request-37"
        );

      assertNoSensitiveData(
        await rpcResponse.text(),
        credential
      );
    }
  );
});

Deno.test("AUTH-TOOL-38 internal provider errors and unsafe configuration details remain private", async () => {
  const internalSecret =
    "synthetic-internal-provider-secret";

  await withEngine(
    async engine => {
      const decision =
        await engine.evaluate(
          TEST.atsTool,
          await bearer()
        );

      assertDecision(
        decision,
        "AUTHORIZATION_UNAVAILABLE",
        503,
        false,
        false
      );

      const response =
        createAuthorizationHttpResponse(
          decision
        );

      const body = await response.text();

      excludes(
        body,
        internalSecret
      );

      excludes(
        body,
        "JWKS_PROVIDER_UNAVAILABLE"
      );

      equal(
        JSON.parse(body).error,
        "SERVICE_UNAVAILABLE"
      );
    },
    configuredAuth(),
    () => {
      throw new Error(internalSecret);
    }
  );

  const invalidConfiguration = {
    ...configuredAuth(),
    issuer: `https://${internalSecret}.example`
  } as unknown as AuthConfig;

  let rejected = false;

  try {
    const engine =
      createToolAuthorizationEngine(
        invalidConfiguration
      );

    engine.close();
  } catch (error) {
    assert(
      error instanceof ToolAuthorizationError
    );

    equal(
      error.code,
      "INVALID_CONFIGURATION"
    );

    excludes(
      error.message,
      internalSecret
    );

    rejected = true;
  }

  assert(
    rejected,
    "Unsafe configuration accepted"
  );

  const fallback =
    createUnavailableHttpResponse();

  await assertHttpError(
    fallback,
    503,
    "SERVICE_UNAVAILABLE"
  );
});

// ============================================================
// 16. LIFECYCLE AND PRODUCTION RESTRICTIONS
// ============================================================

Deno.test("AUTH-TOOL-39 closed engine rejects all subsequent evaluations", async () => {
  const current = await harness();

  try {
    const credential =
      await bearer("ats:analyze");

    const initial =
      await current.engine.evaluate(
        TEST.atsTool,
        credential
      );

    assertDecision(
      initial,
      "SCOPE_REQUIREMENTS_SATISFIED",
      200,
      true,
      true
    );

    const previousCalls =
      current.transport.calls();

    current.engine.close();
    current.engine.close();

    for (const tool of [
      TEST.publicTool,
      TEST.atsTool,
      "unknown_tool"
    ]) {
      const decision =
        await current.engine.evaluate(
          tool,
          credential
        );

      assertDecision(
        decision,
        "ENGINE_CLOSED",
        503,
        false,
        false
      );

      const response =
        createAuthorizationHttpResponse(
          decision
        );

      await assertHttpError(
        response,
        503,
        "SERVICE_UNAVAILABLE"
      );
    }

    equal(
      current.transport.calls(),
      previousCalls
    );

    equal(
      current.engine.getStatus().closed,
      true
    );
  } finally {
    current.close();
  }
});

Deno.test("AUTH-TOOL-40 complete scope satisfaction never enables production authorization", async () => {
  await withEngine(
    async engine => {
      const allScopes =
        EXPECTED_TOOLS.map(
          item => item.scope
        ).join(" ");

      const credential =
        await bearer(allScopes);

      for (const expected of EXPECTED_TOOLS) {
        const decision =
          await engine.evaluate(
            expected.tool,
            credential
          );

        assertDecision(
          decision,
          "SCOPE_REQUIREMENTS_SATISFIED",
          200,
          true,
          true
        );

        const response =
          createAuthorizationHttpResponse(
            decision
          );

        await assertHttpError(
          response,
          503,
          "SERVICE_UNAVAILABLE"
        );
      }

      const engineStatus =
        engine.getStatus();

      const moduleStatus =
        getSafeToolAuthorizationStatus();

      const responseStatus =
        getSafeAuthorizationResponseStatus();

      assert(
        Object.isFrozen(engineStatus)
      );

      assert(
        Object.isFrozen(moduleStatus)
      );

      assert(
        Object.isFrozen(responseStatus)
      );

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

        // V1.0.1:
        // Permit the exact disabled stack trace policy
        // only for the authorization response status.
        // All other status checks remain strict.

        assertNoSensitiveData(
          JSON.stringify(status),
          credential,
          status === responseStatus
        );
      }

      // ====================================================
      // AUTH-TOOL-40 REMEDIATION REGRESSION CONTROLS
      // ====================================================

      const safePolicy = JSON.stringify({
        stackTraceDisclosureAllowed: false
      });

      assertNoSensitiveData(
        safePolicy,
        credential,
        true
      );

      // The exception must not be enabled by default.

      assertSensitiveDataRejected(
        safePolicy,
        credential
      );

      // Actual stack trace content remains prohibited.

      assertSensitiveDataRejected(
        JSON.stringify({
          stackTraceDisclosureAllowed: false,
          stackTrace: "synthetic-stack-trace"
        }),
        credential,
        true
      );

      // A true policy flag must never be accepted.

      assertSensitiveDataRejected(
        JSON.stringify({
          stackTraceDisclosureAllowed: true
        }),
        credential,
        true
      );

      // String values must not substitute for boolean false.

      assertSensitiveDataRejected(
        JSON.stringify({
          stackTraceDisclosureAllowed: "false"
        }),
        credential,
        true
      );

      // Null must not substitute for boolean false.

      assertSensitiveDataRejected(
        JSON.stringify({
          stackTraceDisclosureAllowed: null
        }),
        credential,
        true
      );

      // Missing policy must fail closed.

      assertSensitiveDataRejected(
        JSON.stringify({
          status: "synthetic"
        }),
        credential,
        true
      );

      // A nested declaration must not bypass the root check.

      assertSensitiveDataRejected(
        JSON.stringify({
          nested: {
            stackTraceDisclosureAllowed: false
          }
        }),
        credential,
        true
      );

      // Duplicate declarations remain prohibited.

      assertSensitiveDataRejected(
        '{"stackTraceDisclosureAllowed":false,' +
        '"stackTraceDisclosureAllowed":false}',
        credential,
        true
      );

      // A second nested policy declaration is not exempt.

      assertSensitiveDataRejected(
        JSON.stringify({
          stackTraceDisclosureAllowed: false,
          nested: {
            stackTraceDisclosureAllowed: false
          }
        }),
        credential,
        true
      );

      // Sensitive markers remain prohibited even when
      // the legitimate policy declaration is present.

      for (const sensitive of [
        TEST.subject,
        TEST.tokenId,
        TEST.clientId,
        TEST.foreignClientId,
        TEST.keyId,
        "privateKey",
        "signatureVerified",
        "claimsVerified",
        "foreignPrivateKey",
        "stackTrace",
        credential,
        credential.replace(/^Bearer /, "")
      ]) {
        assertSensitiveDataRejected(
          JSON.stringify({
            stackTraceDisclosureAllowed: false,
            exposed: sensitive
          }),
          credential,
          true
        );
      }

      // ====================================================
      // ORIGINAL PRODUCTION RESTRICTIONS
      // ====================================================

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
        responseStatus.tokenIssuanceEnabled,
        false
      );

      equal(
        responseStatus.metadataRoutePublished,
        false
      );

      equal(
        responseStatus.notificationRoutingIntegrated,
        false
      );

      equal(
        AUTHORIZATION_POLICY.tokenPassthroughAllowed,
        false
      );
    }
  );
});

// ============================================================
// END - TOOL AUTHORIZATION SECURITY TESTS V1.0.1
//
// Expected inventory: 40 Deno tests.
//
// AUTH-TOOL-01 through AUTH-TOOL-40.
//
// Sensitive Data Assertion Precision Remediation:
//
// Exact disabled stack trace policy exception.
// Explicit boolean false enforcement.
// Status-specific exception only.
// Duplicate policy declaration rejection.
// Nested policy declaration rejection.
// Actual stack trace disclosure rejection.
// Original credential disclosure checks preserved.
// Original identity disclosure checks preserved.
// Original cryptographic disclosure checks preserved.
// Additional negative controls within AUTH-TOOL-40.
// No new Deno test identifiers.
// No skipped tests.
// No exclusive tests.
//
// Independent expected tool policy matrix.
// Seven individual scope authorization tests.
// Complete 7 x 7 cross-tool scope matrix.
// Ephemeral ES256 cryptographic signatures.
// Nonextractable private keys.
// Synthetic access tokens only.
// Mock JWKS transport only.
// No real network requests.
// No external test dependencies.
// No environment access.
// No database access.
// No Supabase configuration changes.
// No real token issuance.
// No protected tool execution.
// No production deployment.
//
// Historical baseline: 280 validated controls.
// Current suite target: 40 additional tests.
// Complete authorization module target: 80 new tests.
// Final cumulative target: 360 validated controls.
//
// Production Authorization: NOT GRANTED
// ============================================================
