// ============================================================
// WORKNELY MCP JWKS PROVIDER & CACHE SECURITY TESTS
// Module: 10.6.2.5.1.9.2.3.4.3.2
// Version: 1.0.0
// Target: Trusted JWKS Provider V1.0.0
// Expected Tests: 40
// Runtime: Deno / Native Web Crypto
// Network: DENIED / MOCK TRANSPORT ONLY
// Production Authorization: NOT GRANTED
// ============================================================

import {
  AUTH_ENV,
  TRUST_ANCHORS,
  PLANNED_SCOPES,
  loadAuthConfig
} from "../mcp-auth-foundation/auth-config.ts";

import type {
  ConfiguredAuthConfig
} from "../mcp-auth-foundation/auth-config.ts";

import {
  encodeBase64Url
} from "./jwt-validator.ts";

import {
  JWKS_PROVIDER_VERSION,
  JWKS_PROVIDER_MODULE,
  JWKS_PROVIDER_POLICY,
  JwksProviderError,
  validateTrustedJwksEndpoint,
  validateJwksDocument,
  calculateJwksCacheTtl,
  createTrustedJwksProvider,
  getSafeJwksProviderStatus
} from "./jwks-provider.ts";

import type {
  JwksProviderErrorCode,
  JwksFetch
} from "./jwks-provider.ts";

// ============================================================
// 01. INDEPENDENT TEST CONFIGURATION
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

  keyId: "synthetic-jwks-key-001",

  rotatedKeyId: "synthetic-jwks-key-002",

  version: "1.0.0",

  module: "10.6.2.5.1.9.2.3.4.2",

  ttlSeconds: 300,

  timeoutMs: 500

} as const);

// ============================================================
// 02. LOCAL ASSERTIONS
// ============================================================

function assert(

  condition: unknown,

  message = "JWKS security assertion failed"

): asserts condition {

  if (!condition) {

    throw new Error(message);

  }

}

function equal(

  actual: unknown,

  expected: unknown

): void {

  assert(

    Object.is(actual, expected),

    `Expected ${String(expected)}, received ${String(actual)}`

  );

}

function rejects(

  operation: () => unknown,

  expected: JwksProviderErrorCode

): void {

  let caught = false;

  try {

    operation();

  } catch (error) {

    assert(error instanceof JwksProviderError);

    equal(error.code, expected);

    caught = true;

  }

  assert(caught, "Unsafe input was accepted");

}

async function rejectsAsync(

  operation: () => Promise<unknown>,

  expected: JwksProviderErrorCode

): Promise<void> {

  let caught = false;

  try {

    await operation();

  } catch (error) {

    assert(error instanceof JwksProviderError);

    equal(error.code, expected);

    caught = true;

  }

  assert(caught, "Unsafe operation succeeded");

}

// ============================================================
// 03. CONFIGURATION FIXTURE
// No environment access.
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

    [AUTH_ENV.clientIds]: TEST.clientId,

    [AUTH_ENV.scopes]: PLANNED_SCOPES.join(","),

    [AUTH_ENV.jwksTimeout]: String(TEST.timeoutMs),

    [AUTH_ENV.jwksCacheTtl]: String(TEST.ttlSeconds),

    ...overrides

  };

  const result = loadAuthConfig(

    name => values[name]

  );

  assert(result.mode === "configured");

  return result;

}

// ============================================================
// 04. SYNTHETIC CRYPTOGRAPHIC KEYS
// No provider credentials or private key exports.
// ============================================================

interface Fixture {

  readonly privateKey: CryptoKey;

  readonly publicJwk: JsonWebKey;

  readonly rotatedJwk: JsonWebKey;

  readonly jwks: string;

  readonly rotatedJwks: string;

}

let fixturePromise: Promise<Fixture> | undefined;

async function createFixture(): Promise<Fixture> {

  const original = await crypto.subtle.generateKey(

    {

      name: "ECDSA",

      namedCurve: "P-256"

    },

    false,

    ["sign", "verify"]

  );

  const rotated = await crypto.subtle.generateKey(

    {

      name: "ECDSA",

      namedCurve: "P-256"

    },

    false,

    ["sign", "verify"]

  );

  const publicJwk: JsonWebKey & { kid: string } = {

    ...await crypto.subtle.exportKey(

      "jwk",

      original.publicKey

    ),

    kid: TEST.keyId,

    alg: "ES256",

    use: "sig",

    key_ops: ["verify"]

  };

  const rotatedJwk: JsonWebKey & { kid: string } = {

    ...await crypto.subtle.exportKey(

      "jwk",

      rotated.publicKey

    ),

    kid: TEST.rotatedKeyId,

    alg: "ES256",

    use: "sig",

    key_ops: ["verify"]

  };

  assert(!Object.hasOwn(publicJwk, "d"));

  assert(!Object.hasOwn(rotatedJwk, "d"));

  equal(original.privateKey.extractable, false);

  equal(rotated.privateKey.extractable, false);

  return Object.freeze({

    privateKey: original.privateKey,

    publicJwk: Object.freeze(publicJwk),

    rotatedJwk: Object.freeze(rotatedJwk),

    jwks: JSON.stringify({

      keys: [publicJwk]

    }),

    rotatedJwks: JSON.stringify({

      keys: [rotatedJwk]

    })

  });

}

function fixture(): Promise<Fixture> {

  fixturePromise ??= createFixture();

  return fixturePromise;

}

// ============================================================
// 05. MOCK HTTP RESPONSES
// ============================================================

function jsonResponse(

  body: string,

  headers: Record<string, string> = {},

  status = 200

): Response {

  return new Response(body, {

    status,

    headers: {

      "Content-Type": "application/json",

      ...headers

    }

  });

}

function fakeClock() {

  let now = 1000;

  return {

    read: () => now,

    advance: (milliseconds: number) => {

      now += milliseconds;

    },

    set: (milliseconds: number) => {

      now = milliseconds;

    }

  };

}

function mockTransport(

  responses: Array<() => Response | Promise<Response>>

) {

  let calls = 0;

  const requests: Array<{

    input: string;

    init: RequestInit;

  }> = [];

  const fetcher: JwksFetch = async (input, init) => {

    requests.push({ input, init });

    const next = responses[calls];

    calls++;

    if (!next) {

      throw new Error("Unexpected mock request");

    }

    return await next();

  };

  return {

    fetcher,

    requests,

    calls: () => calls

  };

}

function deferred<T>() {

  let resolve!: (value: T) => void;

  let reject!: (reason?: unknown) => void;

  const promise = new Promise<T>((res, rej) => {

    resolve = res;

    reject = rej;

  });

  return { promise, resolve, reject };

}

// ============================================================
// 06. SYNTHETIC ACCESS TOKEN
// Test-only signing with ephemeral local key.
// ============================================================

function encodeJson(value: unknown): string {

  return encodeBase64Url(

    new TextEncoder().encode(

      JSON.stringify(value)

    )

  );

}

async function syntheticToken(

  headerOverrides: Record<string, unknown> = {},

  claimOverrides: Record<string, unknown> = {}

): Promise<string> {

  const current = await fixture();

  const now = Math.floor(Date.now() / 1000);

  const header = encodeJson({

    alg: "ES256",

    typ: "at+jwt",

    kid: TEST.keyId,

    ...headerOverrides

  });

  const payload = encodeJson({

    iss: TEST.issuer,

    aud: TEST.resource,

    sub: "synthetic-jwks-user",

    client_id: TEST.clientId,

    jti: "synthetic-jwks-token",

    iat: now - 10,

    exp: now + 300,

    scope: "ats:analyze",

    ...claimOverrides

  });

  const input = `${header}.${payload}`;

  const signature = await crypto.subtle.sign(

    {

      name: "ECDSA",

      hash: "SHA-256"

    },

    current.privateKey,

    new TextEncoder().encode(input)

  );

  return `${input}.${encodeBase64Url(

    new Uint8Array(signature)

  )}`;

}

// ============================================================
// 07. MODULE IDENTITY
// ============================================================

Deno.test("AUTH-JWKS-01 module identity and security policy", () => {

  equal(JWKS_PROVIDER_VERSION, TEST.version);

  equal(JWKS_PROVIDER_MODULE, TEST.module);

  equal(JWKS_PROVIDER_POLICY.endpoint, TEST.endpoint);

  equal(JWKS_PROVIDER_POLICY.algorithm, "ES256");

  equal(JWKS_PROVIDER_POLICY.curve, "P-256");

  equal(JWKS_PROVIDER_POLICY.maxResponseBytes, 65536);

  equal(JWKS_PROVIDER_POLICY.maxKeys, 16);

  equal(JWKS_PROVIDER_POLICY.redirectsAllowed, false);

  equal(JWKS_PROVIDER_POLICY.staleKeysAllowed, false);

  equal(

    JWKS_PROVIDER_POLICY.productionAuthorizationGranted,

    false

  );

  assert(Object.isFrozen(JWKS_PROVIDER_POLICY));

});

// ============================================================
// 08. TRUST ANCHOR AND CONFIGURATION
// ============================================================

Deno.test("AUTH-JWKS-02 exact trusted HTTPS endpoint", () => {

  equal(

    validateTrustedJwksEndpoint(TEST.endpoint),

    TEST.endpoint

  );

  equal(TRUST_ANCHORS.jwksUri, TEST.endpoint);

});

Deno.test("AUTH-JWKS-03 reject substituted JWKS endpoints", () => {

  for (const value of [

    null,

    undefined,

    42,

    "",

    "http://example.invalid/jwks",

    "https://example.invalid/jwks",

    TEST.endpoint + "/",

    TEST.endpoint + "?key=other",

    TEST.endpoint + "#fragment",

    TEST.endpoint.replace("https:", "http:"),

    TEST.endpoint.replace(

      "https://",

      "https://user:password@"

    )

  ]) {

    rejects(

      () => validateTrustedJwksEndpoint(value),

      "INVALID_ENDPOINT"

    );

  }

});

Deno.test("AUTH-JWKS-04 disabled authentication rejects provider construction", () => {

  const disabled = loadAuthConfig(

    () => undefined

  );

  rejects(

    () => createTrustedJwksProvider(disabled),

    "AUTHENTICATION_DISABLED"

  );

});

Deno.test("AUTH-JWKS-05 reject substituted provider configuration", () => {

  const valid = configuration();

  for (const invalid of [

    {

      ...valid,

      issuer: "https://example.invalid/auth"

    },

    {

      ...valid,

      audience: "https://example.invalid/mcp"

    },

    {

      ...valid,

      jwksUri: "https://example.invalid/jwks"

    },

    {

      ...valid,

      jwksTimeoutMs: 99999

    },

    {

      ...valid,

      jwksCacheTtlSeconds: 99999

    }

  ]) {

    rejects(

      () => createTrustedJwksProvider(invalid),

      "INVALID_CONFIGURATION"

    );

  }

});

// ============================================================
// 09. PUBLIC JWKS DOCUMENT SECURITY
// ============================================================

Deno.test("AUTH-JWKS-06 valid public JWKS document", async () => {

  const current = await fixture();

  const result = validateJwksDocument(current.jwks);

  equal(result.keyIds.length, 1);

  equal(result.keyIds[0], TEST.keyId);

  const document = JSON.parse(result.json);

  equal(document.keys[0].kty, "EC");

  equal(document.keys[0].crv, "P-256");

  equal(document.keys[0].alg, "ES256");

  assert(!Object.hasOwn(document.keys[0], "d"));

  assert(Object.isFrozen(result));

  assert(Object.isFrozen(result.keyIds));

});

Deno.test("AUTH-JWKS-07 reject malformed JWKS documents", () => {

  for (const value of [

    "",

    "null",

    "[]",

    "{}",

    '{"keys":null}',

    '{"keys":[]}',

    '{"keys":"invalid"}',

    '{"keys":[null]}',

    '{"keys":[],"keys":[]}',

    '{"keys":[{"kid":"a","kid":"b"}]}'

  ]) {

    rejects(

      () => validateJwksDocument(value),

      "JWKS_INVALID_DOCUMENT"

    );

  }

});

Deno.test("AUTH-JWKS-08 reject excessive key count", () => {

  const value = JSON.stringify({

    keys: Array.from(

      { length: 17 },

      (_, index) => ({ kid: `key-${index}` })

    )

  });

  rejects(

    () => validateJwksDocument(value),

    "JWKS_INVALID_DOCUMENT"

  );

});

Deno.test("AUTH-JWKS-09 reject duplicate key identifiers", async () => {

  const current = await fixture();

  rejects(

    () => validateJwksDocument(

      JSON.stringify({

        keys: [

          current.publicJwk,

          current.publicJwk

        ]

      })

    ),

    "JWKS_DUPLICATE_KEY_ID"

  );

});

Deno.test("AUTH-JWKS-10 reject private and symmetric key material", async () => {

  const current = await fixture();

  for (const field of [

    "d", "p", "q", "dp", "dq", "qi", "oth", "k"

  ]) {

    rejects(

      () => validateJwksDocument(

        JSON.stringify({

          keys: [{

            ...current.publicJwk,

            [field]: "synthetic-invalid-material"

          }]

        })

      ),

      "JWKS_PRIVATE_KEY_REJECTED"

    );

  }

  rejects(

    () => validateJwksDocument(

      '{"keys":[{"kid":"symmetric","kty":"oct"}]}'

    ),

    "JWKS_PRIVATE_KEY_REJECTED"

  );

});

Deno.test("AUTH-JWKS-11 reject unsupported-only key sets", () => {

  rejects(

    () => validateJwksDocument(

      '{"keys":[{"kid":"rsa","kty":"RSA","alg":"RS256"}]}'

    ),

    "JWKS_NO_SUPPORTED_KEYS"

  );

});

Deno.test("AUTH-JWKS-12 filter unsupported public keys", async () => {

  const current = await fixture();

  const result = validateJwksDocument(

    JSON.stringify({

      keys: [

        {

          kid: "unsupported-rsa",

          kty: "RSA",

          alg: "RS256"

        },

        current.publicJwk

      ]

    })

  );

  equal(result.keyIds.length, 1);

  equal(result.keyIds[0], TEST.keyId);

  equal(JSON.parse(result.json).keys.length, 1);

});

Deno.test("AUTH-JWKS-13 reject unsafe key identifiers", async () => {

  const current = await fixture();

  for (const kid of [

    "",

    null,

    "../key",

    "key with spaces",

    "key\r\nInjected: true",

    "a".repeat(129)

  ]) {

    rejects(

      () => validateJwksDocument(

        JSON.stringify({

          keys: [{

            ...current.publicJwk,

            kid

          }]

        })

      ),

      "INVALID_KEY_ID"

    );

  }

});

Deno.test("AUTH-JWKS-14 reject unsafe key usage and references", async () => {

  const current = await fixture();

  for (const overrides of [

    { use: "enc" },

    { key_ops: ["sign"] },

    { key_ops: ["verify", "sign"] },

    { jku: "https://example.invalid/jwks" },

    { x5u: "https://example.invalid/cert" },

    { jwk: {} },

    { x5c: ["synthetic"] }

  ]) {

    rejects(

      () => validateJwksDocument(

        JSON.stringify({

          keys: [{

            ...current.publicJwk,

            ...overrides

          }]

        })

      ),

      "JWKS_INVALID_DOCUMENT"

    );

  }

});

// ============================================================
// 10. CACHE CONTROL SECURITY
// ============================================================

Deno.test("AUTH-JWKS-15 default cache TTL", () => {

  equal(

    calculateJwksCacheTtl(new Headers(), 300),

    300000

  );

});

Deno.test("AUTH-JWKS-16 provider max-age limits local TTL", () => {

  equal(

    calculateJwksCacheTtl(

      new Headers({

        "Cache-Control": "public, max-age=60"

      }),

      300

    ),

    60000

  );

  equal(

    calculateJwksCacheTtl(

      new Headers({

        "Cache-Control": 'max-age="900"'

      }),

      300

    ),

    300000

  );

});

Deno.test("AUTH-JWKS-17 Age header reduces remaining TTL", () => {

  equal(

    calculateJwksCacheTtl(

      new Headers({

        "Cache-Control": "max-age=60",

        "Age": "20"

      }),

      300

    ),

    40000

  );

  equal(

    calculateJwksCacheTtl(

      new Headers({

        "Cache-Control": "max-age=60",

        "Age": "90"

      }),

      300

    ),

    0

  );

});

Deno.test("AUTH-JWKS-18 prohibit caching when instructed", () => {

  for (const directive of [

    "no-store",

    "no-cache",

    "private",

    "max-age=0",

    "public, max-age=300, no-store"

  ]) {

    equal(

      calculateJwksCacheTtl(

        new Headers({

          "Cache-Control": directive

        }),

        300

      ),

      0

    );

  }

});

Deno.test("AUTH-JWKS-19 reject invalid cache-control directives", () => {

  for (const directive of [

    "max-age=-1",

    "max-age=invalid",

    "max-age=1.5",

    "max-age=60,max-age=90",

    "max-age=999999999999999999999",

    "x".repeat(1025)

  ]) {

    rejects(

      () => calculateJwksCacheTtl(

        new Headers({

          "Cache-Control": directive

        }),

        300

      ),

      "JWKS_INVALID_CACHE_CONTROL"

    );

  }

  rejects(

    () => calculateJwksCacheTtl(

      new Headers({ "Age": "-1" }),

      300

    ),

    "JWKS_INVALID_CACHE_CONTROL"

  );

});

Deno.test("AUTH-JWKS-20 reject invalid configured TTL", () => {

  for (const ttl of [

    0,

    29,

    601,

    30.5,

    Number.NaN,

    Number.POSITIVE_INFINITY

  ]) {

    rejects(

      () => calculateJwksCacheTtl(

        new Headers(),

        ttl

      ),

      "INVALID_CONFIGURATION"

    );

  }

});

// ============================================================
// 11. TRUSTED TRANSPORT
// ============================================================

Deno.test("AUTH-JWKS-21 construction performs no network request", () => {

  const transport = mockTransport([]);

  const provider = createTrustedJwksProvider(

    configuration(),

    {

      fetcher: transport.fetcher,

      clock: fakeClock().read

    }

  );

  try {

    equal(transport.calls(), 0);

    equal(provider.getStatus().cacheAvailable, false);

  } finally {

    provider.close();

  }

});

Deno.test("AUTH-JWKS-22 fixed endpoint and secure request options", async () => {

  const current = await fixture();

  const transport = mockTransport([

    () => jsonResponse(current.jwks)

  ]);

  const provider = createTrustedJwksProvider(

    configuration(),

    {

      fetcher: transport.fetcher,

      clock: fakeClock().read

    }

  );

  try {

    await provider.getTrustedJwks();

    equal(transport.calls(), 1);

    const request = transport.requests[0];

    equal(request.input, TEST.endpoint);

    equal(request.init.method, "GET");

    equal(request.init.redirect, "error");

    equal(request.init.credentials, "omit");

    equal(request.init.cache, "no-store");

    equal(request.init.referrerPolicy, "no-referrer");

    assert(request.init.signal instanceof AbortSignal);

    const headers = new Headers(request.init.headers);

    equal(headers.has("Authorization"), false);

    equal(headers.has("Cookie"), false);

    equal(headers.has("apikey"), false);

  } finally {

    provider.close();

  }

});

Deno.test("AUTH-JWKS-23 reject redirect responses", async () => {

  const transport = mockTransport([

    () => new Response(null, {

      status: 302,

      headers: {

        Location: "https://example.invalid/jwks"

      }

    })

  ]);

  const provider = createTrustedJwksProvider(

    configuration(),

    { fetcher: transport.fetcher }

  );

  try {

    await rejectsAsync(

      () => provider.getTrustedJwks(),

      "JWKS_REDIRECT_REJECTED"

    );

    equal(transport.calls(), 1);

  } finally {

    provider.close();

  }

});

Deno.test("AUTH-JWKS-24 reject non-success HTTP responses", async () => {

  for (const status of [401, 403, 404, 429, 500, 503]) {

    const provider = createTrustedJwksProvider(

      configuration(),

      {

        fetcher: async () =>

          jsonResponse("{}", {}, status)

      }

    );

    try {

      await rejectsAsync(

        () => provider.getTrustedJwks(),

        "JWKS_HTTP_FAILURE"

      );

    } finally {

      provider.close();

    }

  }

});

Deno.test("AUTH-JWKS-25 reject invalid content types", async () => {

  for (const type of [

    "text/html",

    "text/plain",

    "application/octet-stream",

    "application/json; charset=iso-8859-1"

  ]) {

    const provider = createTrustedJwksProvider(

      configuration(),

      {

        fetcher: async () => jsonResponse(

          "{}",

          { "Content-Type": type }

        )

      }

    );

    try {

      await rejectsAsync(

        () => provider.getTrustedJwks(),

        "JWKS_INVALID_CONTENT_TYPE"

      );

    } finally {

      provider.close();

    }

  }

});

Deno.test("AUTH-JWKS-26 reject invalid content length", async () => {

  for (const length of [

    "-1",

    "invalid",

    "1.5",

    "999999999999999999999"

  ]) {

    const provider = createTrustedJwksProvider(

      configuration(),

      {

        fetcher: async () => jsonResponse(

          "{}",

          { "Content-Length": length }

        )

      }

    );

    try {

      await rejectsAsync(

        () => provider.getTrustedJwks(),

        "JWKS_INVALID_CONTENT_LENGTH"

      );

    } finally {

      provider.close();

    }

  }

});

Deno.test("AUTH-JWKS-27 reject oversized declared and streamed bodies", async () => {

  const responses = [

    () => jsonResponse(

      "{}",

      { "Content-Length": "65537" }

    ),

    () => new Response(

      new ReadableStream<Uint8Array>({

        start(controller) {

          controller.enqueue(new Uint8Array(32768));

          controller.enqueue(new Uint8Array(32769));

          controller.close();

        }

      }),

      {

        headers: {

          "Content-Type": "application/json"

        }

      }

    )

  ];

  for (const response of responses) {

    const provider = createTrustedJwksProvider(

      configuration(),

      { fetcher: async () => response() }

    );

    try {

      await rejectsAsync(

        () => provider.getTrustedJwks(),

        "JWKS_RESPONSE_TOO_LARGE"

      );

    } finally {

      provider.close();

    }

  }

});

Deno.test("AUTH-JWKS-28 reject empty response bodies", async () => {

  for (const response of [

    () => jsonResponse(""),

    () => jsonResponse(

      "{}",

      { "Content-Length": "0" }

    ),

    () => new Response(null, {

      headers: {

        "Content-Type": "application/json"

      }

    })

  ]) {

    const provider = createTrustedJwksProvider(

      configuration(),

      { fetcher: async () => response() }

    );

    try {

      await rejectsAsync(

        () => provider.getTrustedJwks(),

        "JWKS_EMPTY_RESPONSE"

      );

    } finally {

      provider.close();

    }

  }

});

Deno.test("AUTH-JWKS-29 reject invalid UTF-8 and BOM", async () => {

  for (const bytes of [

    new Uint8Array([0xc3, 0x28]),

    new Uint8Array([0xef, 0xbb, 0xbf, 0x7b, 0x7d])

  ]) {

    const provider = createTrustedJwksProvider(

      configuration(),

      {

        fetcher: async () => new Response(bytes, {

          headers: {

            "Content-Type": "application/json"

          }

        })

      }

    );

    try {

      await rejectsAsync(

        () => provider.getTrustedJwks(),

        "JWKS_INVALID_UTF8"

      );

    } finally {

      provider.close();

    }

  }

});

Deno.test("AUTH-JWKS-30 reject invalid elliptic curve points before caching", async () => {

  const current = await fixture();

  const zero = encodeBase64Url(new Uint8Array(32));

  const invalid = JSON.stringify({

    keys: [{

      ...current.publicJwk,

      x: zero,

      y: zero

    }]

  });

  const provider = createTrustedJwksProvider(

    configuration(),

    {

      fetcher: async () => jsonResponse(invalid)

    }

  );

  try {

    await rejectsAsync(

      () => provider.getTrustedJwks(),

      "JWKS_INVALID_DOCUMENT"

    );

    equal(provider.getStatus().cacheAvailable, false);

  } finally {

    provider.close();

  }

});

// ============================================================
// 12. TIMEOUT AND NETWORK FAILURE
// ============================================================

Deno.test("AUTH-JWKS-31 timeout aborts pending transport", async () => {

  let aborted = false;

  const provider = createTrustedJwksProvider(

    configuration(),

    {

      fetcher: (_input, init) =>

        new Promise<Response>((_resolve, reject) => {

          const signal = init.signal;

          assert(signal);

          signal.addEventListener(

            "abort",

            () => {

              aborted = true;

              reject(new Error("Mock aborted"));

            },

            { once: true }

          );

        })

    }

  );

  try {

    await rejectsAsync(

      () => provider.getTrustedJwks(),

      "JWKS_TIMEOUT"

    );

    equal(aborted, true);

    equal(provider.getStatus().cacheAvailable, false);

    equal(provider.getStatus().refreshInProgress, false);

  } finally {

    provider.close();

  }

});

Deno.test("AUTH-JWKS-32 network failure and retry cooldown", async () => {

  const current = await fixture();

  const clock = fakeClock();

  const transport = mockTransport([

    () => {

      throw new Error("Synthetic network failure");

    },

    () => jsonResponse(current.jwks)

  ]);

  const provider = createTrustedJwksProvider(

    configuration(),

    {

      fetcher: transport.fetcher,

      clock: clock.read

    }

  );

  try {

    await rejectsAsync(

      () => provider.getTrustedJwks(),

      "JWKS_NETWORK_FAILURE"

    );

    await rejectsAsync(

      () => provider.getTrustedJwks(),

      "JWKS_REFRESH_THROTTLED"

    );

    equal(transport.calls(), 1);

    clock.advance(5000);

    await provider.getTrustedJwks();

    equal(transport.calls(), 2);

    equal(provider.getStatus().cacheAvailable, true);

  } finally {

    provider.close();

  }

});

// ============================================================
// 13. CACHE LIFECYCLE
// ============================================================

Deno.test("AUTH-JWKS-33 cache reuse and exact TTL expiration", async () => {

  const current = await fixture();

  const clock = fakeClock();

  const transport = mockTransport([

    () => jsonResponse(current.jwks),

    () => jsonResponse(current.rotatedJwks)

  ]);

  const provider = createTrustedJwksProvider(

    configuration(),

    {

      fetcher: transport.fetcher,

      clock: clock.read

    }

  );

  try {

    const first = await provider.getTrustedJwks();

    clock.advance(299999);

    equal(await provider.getTrustedJwks(), first);

    equal(transport.calls(), 1);

    clock.advance(1);

    const second = await provider.getTrustedJwks();

    assert(second !== first);

    equal(transport.calls(), 2);

    equal(

      JSON.parse(second).keys[0].kid,

      TEST.rotatedKeyId

    );

  } finally {

    provider.close();

  }

});

Deno.test("AUTH-JWKS-34 no stale fallback after expiration", async () => {

  const current = await fixture();

  const clock = fakeClock();

  const transport = mockTransport([

    () => jsonResponse(

      current.jwks,

      { "Cache-Control": "max-age=1" }

    ),

    () => jsonResponse("{}", {}, 503)

  ]);

  const provider = createTrustedJwksProvider(

    configuration(),

    {

      fetcher: transport.fetcher,

      clock: clock.read

    }

  );

  try {

    await provider.getTrustedJwks();

    clock.advance(1000);

    await rejectsAsync(

      () => provider.getTrustedJwks(),

      "JWKS_HTTP_FAILURE"

    );

    equal(provider.getStatus().cacheAvailable, false);

    equal(transport.calls(), 2);

  } finally {

    provider.close();

  }

});

Deno.test("AUTH-JWKS-35 no-store responses are not cached", async () => {

  const current = await fixture();

  const transport = mockTransport([

    () => jsonResponse(

      current.jwks,

      { "Cache-Control": "no-store" }

    ),

    () => jsonResponse(

      current.jwks,

      { "Cache-Control": "no-store" }

    )

  ]);

  const provider = createTrustedJwksProvider(

    configuration(),

    {

      fetcher: transport.fetcher,

      clock: fakeClock().read

    }

  );

  try {

    await provider.getTrustedJwks();

    equal(provider.getStatus().cacheAvailable, false);

    await provider.getTrustedJwks();

    equal(transport.calls(), 2);

    equal(provider.getStatus().cacheAvailable, false);

  } finally {

    provider.close();

  }

});

Deno.test("AUTH-JWKS-36 concurrent retrieval uses single flight", async () => {

  const current = await fixture();

  const pending = deferred<Response>();

  const transport = mockTransport([

    () => pending.promise

  ]);

  const provider = createTrustedJwksProvider(

    configuration(),

    {

      fetcher: transport.fetcher,

      clock: fakeClock().read

    }

  );

  try {

    const requests = Array.from(

      { length: 10 },

      () => provider.getTrustedJwks()

    );

    equal(transport.calls(), 1);

    equal(provider.getStatus().refreshInProgress, true);

    pending.resolve(jsonResponse(current.jwks));

    const results = await Promise.all(requests);

    equal(results.length, 10);

    assert(results.every(value => value === results[0]));

    equal(transport.calls(), 1);

    equal(provider.getStatus().refreshInProgress, false);

  } finally {

    provider.close();

  }

});

// ============================================================
// 14. KEY ROTATION AND ABUSE PROTECTION
// ============================================================

Deno.test("AUTH-JWKS-37 unknown key refresh cooldown and rotation", async () => {

  const current = await fixture();

  const clock = fakeClock();

  const transport = mockTransport([

    () => jsonResponse(current.jwks),

    () => jsonResponse(current.rotatedJwks),

    () => jsonResponse(current.rotatedJwks)

  ]);

  const provider = createTrustedJwksProvider(

    configuration(),

    {

      fetcher: transport.fetcher,

      clock: clock.read

    }

  );

  try {

    await provider.getJwksForKey(TEST.keyId);

    await rejectsAsync(

      () => provider.getJwksForKey(TEST.rotatedKeyId),

      "JWKS_REFRESH_THROTTLED"

    );

    equal(transport.calls(), 1);

    clock.advance(30000);

    const rotated = await provider.getJwksForKey(

      TEST.rotatedKeyId

    );

    equal(

      JSON.parse(rotated).keys[0].kid,

      TEST.rotatedKeyId

    );

    equal(transport.calls(), 2);

    await rejectsAsync(

      () => provider.getJwksForKey("unknown-key"),

      "JWKS_REFRESH_THROTTLED"

    );

    clock.advance(30000);

    await rejectsAsync(

      () => provider.getJwksForKey("unknown-key"),

      "JWKS_KEY_NOT_FOUND"

    );

    equal(transport.calls(), 3);

  } finally {

    provider.close();

  }

});

// ============================================================
// 15. INVALIDATION AND SHUTDOWN
// ============================================================

Deno.test("AUTH-JWKS-38 invalidation clock rollback and shutdown", async () => {

  const current = await fixture();

  const clock = fakeClock();

  const transport = mockTransport([

    () => jsonResponse(current.jwks),

    () => jsonResponse(current.jwks)

  ]);

  const provider = createTrustedJwksProvider(

    configuration(),

    {

      fetcher: transport.fetcher,

      clock: clock.read

    }

  );

  try {

    await provider.getTrustedJwks();

    provider.clearCache();

    equal(provider.getStatus().cacheAvailable, false);

    await provider.getTrustedJwks();

    equal(transport.calls(), 2);

    clock.set(999);

    await rejectsAsync(

      () => provider.getTrustedJwks(),

      "INVALID_CLOCK"

    );

    provider.close();

    equal(provider.getStatus().closed, true);

    equal(provider.getStatus().cacheAvailable, false);

    await rejectsAsync(

      () => provider.getTrustedJwks(),

      "JWKS_PROVIDER_CLOSED"

    );

    provider.close();

  } finally {

    provider.close();

  }

  // Verify that invalidation during retrieval prevents
  // a late response from repopulating the cache.

  const pending = deferred<Response>();

  const second = createTrustedJwksProvider(

    configuration(),

    {

      fetcher: async () => pending.promise,

      clock: fakeClock().read

    }

  );

  try {

    const request = second.getTrustedJwks();

    const rejected = rejectsAsync(

      () => request,

      "JWKS_PROVIDER_UNAVAILABLE"

    );

    second.clearCache();

    pending.resolve(jsonResponse(current.jwks));

    await rejected;

    equal(second.getStatus().cacheAvailable, false);

  } finally {

    second.close();

  }

});

// ============================================================
// 16. TRUSTED BEARER INTEGRATION
// ============================================================

Deno.test("AUTH-JWKS-39 trusted Bearer validation and refresh protection", async () => {

  const current = await fixture();

  const transport = mockTransport([

    () => jsonResponse(current.jwks)

  ]);

  const provider = createTrustedJwksProvider(

    configuration(),

    {

      fetcher: transport.fetcher,

      clock: fakeClock().read

    }

  );

  try {

    const missing = await provider.validateAuthorization(null);

    assert(!missing.valid);

    equal(missing.error, "MISSING_TOKEN");

    const malformed = await provider.validateAuthorization(

      "Basic invalid"

    );

    assert(!malformed.valid);

    equal(malformed.error, "INVALID_AUTHORIZATION_HEADER");

    equal(transport.calls(), 0);

    const invalidAlgorithm = await syntheticToken({

      alg: "HS256"

    });

    const algorithmResult =

      await provider.validateAuthorization(

        `Bearer ${invalidAlgorithm}`

      );

    assert(!algorithmResult.valid);

    equal(algorithmResult.error, "INVALID_ALGORITHM");

    equal(transport.calls(), 0);

    const validToken = await syntheticToken();

    const valid = await provider.validateAuthorization(

      `Bearer ${validToken}`

    );

    assert(valid.valid);

    equal(valid.identity.signatureVerified, true);

    equal(valid.identity.claimsVerified, true);

    equal(valid.identity.authorizationGranted, false);

    equal(transport.calls(), 1);

    const [header, , signature] = validToken.split(".");

    const alteredPayload = encodeJson({

      sub: "tampered-subject"

    });

    const tampered = await provider.validateAuthorization(

      `Bearer ${header}.${alteredPayload}.${signature}`

    );

    assert(!tampered.valid);

    equal(tampered.error, "INVALID_SIGNATURE");

    equal(transport.calls(), 1);

    const unknownKey = await syntheticToken({

      kid: "unknown-synthetic-key"

    });

    const unknown = await provider.validateAuthorization(

      `Bearer ${unknownKey}`

    );

    assert(!unknown.valid);

    equal(unknown.error, "JWKS_PROVIDER_UNAVAILABLE");

    equal(transport.calls(), 1);

  } finally {

    provider.close();

  }

});

// ============================================================
// 17. FINAL FAIL-CLOSED STATUS
// ============================================================

Deno.test("AUTH-JWKS-40 production authorization remains disabled", () => {

  const status = getSafeJwksProviderStatus();

  equal(status.version, TEST.version);

  equal(status.module, TEST.module);

  equal(status.trustedEndpointConfigured, true);

  equal(status.retrievalCandidateImplemented, true);

  equal(status.boundedResponseImplemented, true);

  equal(status.timeoutImplemented, true);

  equal(status.redirectProtectionImplemented, true);

  equal(status.publicKeyValidationImplemented, true);

  equal(status.memoryCacheImplemented, true);

  equal(status.cacheExpirationImplemented, true);

  equal(status.singleFlightImplemented, true);

  equal(status.rotationRefreshImplemented, true);

  equal(status.refreshCooldownImplemented, true);

  equal(status.staleFallbackEnabled, false);

  equal(status.persistentStorageEnabled, false);

  equal(status.liveProviderCompatibilityVerified, false);

  equal(status.runtimeAuthenticationIntegrated, false);

  equal(status.protectedToolsEnabled, false);

  equal(status.tokenIssuanceEnabled, false);

  equal(status.productionAuthorizationGranted, false);

  assert(Object.isFrozen(status));

  const error = new JwksProviderError(

    "JWKS_PROVIDER_UNAVAILABLE"

  );

  equal(error.name, "JwksProviderError");

  equal(error.code, "JWKS_PROVIDER_UNAVAILABLE");

});

// ============================================================
// END - JWKS PROVIDER & CACHE SECURITY TESTS V1.0.0
//
// Expected inventory:
// AUTH-JWKS-01 through AUTH-JWKS-40
//
// Mock HTTP transport only.
// Synthetic ephemeral cryptographic keys.
// No private key exports.
// No real OAuth token issuance.
// No external network requests.
// No environment access.
// No database access.
// No Supabase configuration changes.
// No production deployment.
//
// Production Authorization: NOT GRANTED
// ============================================================
