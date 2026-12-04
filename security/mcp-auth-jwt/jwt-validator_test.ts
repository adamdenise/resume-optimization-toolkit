// ============================================================
// WORKNELY MCP JWT CRYPTOGRAPHIC SECURITY TESTS
// Module: 10.6.2.5.1.9.2.3.4.3.1
// Version: 1.0.0
// Security Remediation: V1.0.2
// Target Engine: JWT Validator V1.0.0
// Expected Tests: 40
// Runtime: Deno / Native Web Crypto
// Test Credentials: SYNTHETIC ONLY
// Network: DENIED
// Production Authorization: NOT GRANTED
// ============================================================

import {
  TRUST_ANCHORS,
  AUTH_ENV,
  PLANNED_SCOPES,
  loadAuthConfig
} from "../mcp-auth-foundation/auth-config.ts";

import type {
  AuthConfig,
  ConfiguredAuthConfig
} from "../mcp-auth-foundation/auth-config.ts";

import {
  JWT_VALIDATOR_VERSION,
  JWT_VALIDATOR_MODULE,
  JWT_SECURITY_LIMITS,
  JwtValidationError,
  encodeBase64Url,
  decodeBase64Url,
  parseStrictJson,
  extractBearerToken,
  selectVerificationJwk,
  verifyJwt,
  validateJwt,
  validateBearerAuthorization,
  getSafeJwtValidatorStatus
} from "./jwt-validator.ts";

import type {
  JwtValidationErrorCode
} from "./jwt-validator.ts";

// ============================================================
// 01. INDEPENDENT SYNTHETIC TEST CONFIGURATION
// ============================================================

const TEST = Object.freeze({

  issuer:
    "https://xuyronnwsokfadnekeir.supabase.co/auth/v1",

  resource:
    "https://xuyronnwsokfadnekeir.supabase.co/functions/v1/worknely-mcp",

  clientId:
    "11111111-1111-4111-8111-111111111111",

  foreignClientId:
    "22222222-2222-4222-8222-222222222222",

  subject: "synthetic-worknely-user",

  tokenId: "synthetic-token-001",

  keyId: "synthetic-es256-key-001",

  now: 1800000000,

  clockTolerance: 30,

  maxLifetime: 3600,

  maxTokenBytes: 8192,

  engineVersion: "1.0.0",

  engineModule: "10.6.2.5.1.9.2.3.4"

} as const);

// ============================================================
// 02. LOCAL ASSERTIONS
// No external testing dependencies.
// ============================================================

function assert(
  condition: unknown,
  message = "JWT security assertion failed"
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
  expected: JwtValidationErrorCode
): void {

  let caught = false;

  try {

    operation();

  } catch (error) {

    assert(

      error instanceof JwtValidationError,

      "Unexpected JWT error type"

    );

    equal(error.code, expected);

    caught = true;

  }

  assert(

    caught,

    "Unsafe JWT input was accepted"

  );

}

// ============================================================
// 03. AUTHENTICATION CONFIGURATION FIXTURE
// No environment access.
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

    [AUTH_ENV.scopes]:
      PLANNED_SCOPES.join(","),

    [AUTH_ENV.clockTolerance]:
      String(TEST.clockTolerance),

    [AUTH_ENV.maxTokenBytes]:
      String(TEST.maxTokenBytes),

    [AUTH_ENV.maxTokenLifetime]:
      String(TEST.maxLifetime),

    [AUTH_ENV.jwksTimeout]: "3000",

    [AUTH_ENV.jwksCacheTtl]: "300",

    ...overrides

  };

  const configuration = loadAuthConfig(

    name => values[name]

  );

  assert(

    configuration.mode === "configured"

  );

  return configuration;

}

// ============================================================
// 04. SYNTHETIC CRYPTOGRAPHIC FIXTURE
// Generated locally in memory.
// Never exported private key material.
// ============================================================

interface CryptoFixture {

  readonly privateKey: CryptoKey;

  readonly publicJwk: JsonWebKey;

  readonly jwks: string;

}

let fixturePromise:
  Promise<CryptoFixture> | undefined;

async function createFixture():
  Promise<CryptoFixture> {

  const pair = await crypto.subtle.generateKey(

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

      pair.publicKey

    );

  const publicJwk: JsonWebKey & { kid: string } = {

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

    pair.privateKey.extractable,

    false

  );

  return Object.freeze({

    privateKey: pair.privateKey,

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
// 05. SYNTHETIC CLAIMS
// ============================================================

function claims(
  overrides: Record<string, unknown> = {}
): Record<string, unknown> {

  return {

    iss: TEST.issuer,

    aud: TEST.resource,

    sub: TEST.subject,

    client_id: TEST.clientId,

    jti: TEST.tokenId,

    iat: TEST.now - 60,

    exp: TEST.now + 600,

    nbf: TEST.now - 60,

    scope: "ats:analyze skills:analyze",

    ...overrides

  };

}

function header(
  overrides: Record<string, unknown> = {}
): Record<string, unknown> {

  return {

    alg: "ES256",

    typ: "at+jwt",

    kid: TEST.keyId,

    ...overrides

  };

}

function encodeJson(
  value: unknown
): string {

  return encodeBase64Url(

    new TextEncoder().encode(

      JSON.stringify(value)

    )

  );

}

// ============================================================
// 06. SYNTHETIC JWT SIGNING
// Test-only operation.
// No provider-issued tokens.
// ============================================================

async function signEncoded(
  encodedHeader: string,
  encodedPayload: string,
  privateKey?: CryptoKey
): Promise<string> {

  const current = await fixture();

  const signingInput =

    `${encodedHeader}.${encodedPayload}`;

  const signature = await crypto.subtle.sign(

    {

      name: "ECDSA",

      hash: "SHA-256"

    },

    privateKey ?? current.privateKey,

    new TextEncoder().encode(signingInput)

  );

  const bytes = new Uint8Array(signature);

  equal(bytes.length, 64);

  return (

    `${signingInput}.${encodeBase64Url(bytes)}`

  );

}

async function token(
  claimOverrides: Record<string, unknown> = {},
  headerOverrides: Record<string, unknown> = {}
): Promise<string> {

  return await signEncoded(

    encodeJson(header(headerOverrides)),

    encodeJson(claims(claimOverrides))

  );

}

// ============================================================
// 07. NEGATIVE VALIDATION HELPERS
// ============================================================

async function rejectedToken(
  input: unknown,
  expected: JwtValidationErrorCode,
  jwks?: string,
  config: AuthConfig = configuredAuth(),
  now: number = TEST.now
): Promise<void> {

  const current = await fixture();

  const result = await validateJwt(

    input,

    jwks ?? current.jwks,

    config,

    now

  );

  assert(

    result.valid === false,

    "Unsafe token unexpectedly validated"

  );

  equal(result.error, expected);

  assert(

    !Object.hasOwn(result, "identity")

  );

}

async function rejectedClaims(
  overrides: Record<string, unknown>,
  expected: JwtValidationErrorCode
): Promise<void> {

  await rejectedToken(

    await token(overrides),

    expected

  );

}

async function rejectedHeader(
  overrides: Record<string, unknown>,
  expected: JwtValidationErrorCode
): Promise<void> {

  await rejectedToken(

    await token({}, overrides),

    expected

  );

}

async function alteredJwks(
  overrides: Record<string, unknown>
): Promise<string> {

  const current = await fixture();

  return JSON.stringify({

    keys: [

      {

        ...current.publicJwk,

        ...overrides

      }

    ]

  });

}

// ============================================================
// 08. MODULE AND SECURITY POLICY
// ============================================================

Deno.test("AUTH-JWT-01 module identity and limits", () => {

  equal(

    JWT_VALIDATOR_VERSION,

    TEST.engineVersion

  );

  equal(

    JWT_VALIDATOR_MODULE,

    TEST.engineModule

  );

  equal(JWT_SECURITY_LIMITS.algorithm, "ES256");

  equal(JWT_SECURITY_LIMITS.curve, "P-256");

  equal(JWT_SECURITY_LIMITS.hash, "SHA-256");

  equal(JWT_SECURITY_LIMITS.signatureBytes, 64);

  equal(JWT_SECURITY_LIMITS.coordinateBytes, 32);

  equal(JWT_SECURITY_LIMITS.maxJwksKeys, 16);

  equal(TRUST_ANCHORS.issuer, TEST.issuer);

  equal(TRUST_ANCHORS.resource, TEST.resource);

  assert(Object.isFrozen(JWT_SECURITY_LIMITS));

});

// ============================================================
// 09. BASE64URL AND STRICT JSON
// ============================================================

Deno.test("AUTH-JWT-02 canonical Base64URL round trip", () => {

  const original = new Uint8Array([

    0, 1, 2, 127, 128, 254, 255

  ]);

  const encoded = encodeBase64Url(original);

  assert(/^[A-Za-z0-9_-]+$/.test(encoded));

  const decoded = decodeBase64Url(encoded, 32);

  equal(

    JSON.stringify([...decoded]),

    JSON.stringify([...original])

  );

});

Deno.test("AUTH-JWT-03 reject malformed Base64URL", () => {

  for (const value of [

    "",

    "YQ==",

    "YQ=",

    "Y Q",

    "YQ\n",

    "a",

    "++",

    "//",

    "YR",

    null,

    42

  ]) {

    rejects(

      () => decodeBase64Url(value, 32),

      "INVALID_BASE64URL"

    );

  }

  rejects(

    () => decodeBase64Url("YWJj", 1),

    "INVALID_BASE64URL"

  );

});

Deno.test("AUTH-JWT-04 strict JSON valid structures", () => {

  const input =

    '{"a":[1,true,null,{"b":"value"}],"n":-1.25e2}';

  const parsed = parseStrictJson(input);

  equal(

    JSON.stringify(parsed),

    JSON.stringify(JSON.parse(input))

  );

});

Deno.test("AUTH-JWT-05 reject duplicate JSON members", () => {

  for (const input of [

    '{"alg":"ES256","alg":"none"}',

    '{"a":{"kid":"one","kid":"two"}}',

    '{"aud":"first","\\u0061ud":"second"}',

    '[{"scope":"a","scope":"b"}]'

  ]) {

    rejects(

      () => parseStrictJson(input),

      "DUPLICATE_JSON_MEMBER"

    );

  }

});

Deno.test("AUTH-JWT-06 reject malformed JSON", () => {

  for (const input of [

    "",

    '{"a":}',

    '{"a":1,}',

    '[1,]',

    '{"a":01}',

    '{"a":NaN}',

    '{"a":Infinity}',

    '{"a":1} trailing',

    '{"a":"\\q"}'

  ]) {

    rejects(

      () => parseStrictJson(input),

      "INVALID_JSON"

    );

  }

});

Deno.test("AUTH-JWT-07 reject excessive JSON complexity", () => {

  const nested =

    "[".repeat(20) +

    "0" +

    "]".repeat(20);

  rejects(

    () => parseStrictJson(nested),

    "JSON_COMPLEXITY_EXCEEDED"

  );

  const largeArray = JSON.stringify(

    Array(2100).fill(0)

  );

  rejects(

    () => parseStrictJson(largeArray),

    "JSON_COMPLEXITY_EXCEEDED"

  );

  rejects(

    () => parseStrictJson('{"a":"long"}', 4),

    "INVALID_JSON"

  );

});

// ============================================================
// 10. AUTHORIZATION HEADER
// ============================================================

Deno.test("AUTH-JWT-08 extract canonical Bearer token", () => {

  equal(

    extractBearerToken("Bearer aaa.bbb.ccc"),

    "aaa.bbb.ccc"

  );

  equal(

    extractBearerToken("bearer aaa.bbb.ccc"),

    "aaa.bbb.ccc"

  );

});

Deno.test("AUTH-JWT-09 reject missing or malformed authorization", () => {

  for (const value of [

    undefined,

    null,

    ""

  ]) {

    rejects(

      () => extractBearerToken(value),

      "MISSING_TOKEN"

    );

  }

  for (const value of [

    "Basic aaa.bbb.ccc",

    "Bearer",

    "Bearer  aaa.bbb.ccc",

    "Bearer aaa.bbb",

    "Bearer aaa.bbb.ccc, Bearer xxx.yyy.zzz",

    "Bearer aaa.bbb.ccc\r\nX-Injected: true",

    42

  ]) {

    rejects(

      () => extractBearerToken(value),

      "INVALID_AUTHORIZATION_HEADER"

    );

  }

});

// ============================================================
// 11. CONFIGURATION BOUNDARY
// ============================================================

Deno.test("AUTH-JWT-10 authentication disabled by default", async () => {

  const disabled = loadAuthConfig(

    () => undefined

  );

  await rejectedToken(

    await token(),

    "AUTHENTICATION_DISABLED",

    undefined,

    disabled

  );

});

Deno.test("AUTH-JWT-11 reject substituted configuration", async () => {

  const valid = configuredAuth();

  const invalid = {

    ...valid,

    issuer: "https://example.invalid/auth"

  };

  await rejectedToken(

    await token(),

    "INVALID_CONFIGURATION",

    undefined,

    invalid

  );

  await rejectedToken(

    await token(),

    "INVALID_CONFIGURATION",

    undefined,

    {

      ...valid,

      audience: "https://example.invalid/mcp"

    }

  );

  await rejectedToken(

    await token(),

    "INVALID_CONFIGURATION",

    undefined,

    {

      ...valid,

      jwksUri: "https://example.invalid/jwks"

    }

  );

});

// ============================================================
// 12. COMPACT JWT STRUCTURE
// ============================================================

Deno.test("AUTH-JWT-12 reject oversized tokens", async () => {

  await rejectedToken(

    "a".repeat(TEST.maxTokenBytes + 1),

    "TOKEN_TOO_LARGE"

  );

  rejects(

    () => extractBearerToken(

      "Bearer " +

      "a".repeat(TEST.maxTokenBytes + 1)

    ),

    "TOKEN_TOO_LARGE"

  );

});

Deno.test("AUTH-JWT-13 reject invalid compact serialization", async () => {

  for (const value of [

    "",

    null,

    undefined,

    42,

    "aaa",

    "aaa.bbb",

    "aaa.bbb.",

    "aaa..ccc",

    "aaa.bbb.ccc.ddd",

    "aaa.bbb.ccc.ddd.eee",

    "aaa.bbb.ccc="

  ]) {

    await rejectedToken(

      value,

      "INVALID_TOKEN_FORMAT"

    );

  }

});

Deno.test("AUTH-JWT-14 reject invalid UTF-8 and BOM", async () => {

  const invalidUtf8 = encodeBase64Url(

    new Uint8Array([0xc3, 0x28])

  );

  await rejectedToken(

    await signEncoded(

      invalidUtf8,

      encodeJson(claims())

    ),

    "INVALID_UTF8"

  );

  const validHeader = new TextEncoder().encode(

    JSON.stringify(header())

  );

  const withBom = new Uint8Array(

    validHeader.length + 3

  );

  withBom.set([0xef, 0xbb, 0xbf]);

  withBom.set(validHeader, 3);

  await rejectedToken(

    await signEncoded(

      encodeBase64Url(withBom),

      encodeJson(claims())

    ),

    "INVALID_UTF8"

  );

});

Deno.test("AUTH-JWT-15 reject duplicate JWT header and claims", async () => {

  const duplicateHeader =

    `{"alg":"ES256","alg":"none","typ":"at+jwt","kid":"${TEST.keyId}"}`;

  await rejectedToken(

    await signEncoded(

      encodeBase64Url(

        new TextEncoder().encode(duplicateHeader)

      ),

      encodeJson(claims())

    ),

    "DUPLICATE_JSON_MEMBER"

  );

  const duplicateClaims =

    '{"sub":"first","sub":"second"}';

  await rejectedToken(

    await signEncoded(

      encodeJson(header()),

      encodeBase64Url(

        new TextEncoder().encode(duplicateClaims)

      )

    ),

    "DUPLICATE_JSON_MEMBER"

  );

});

// ============================================================
// 13. JOSE ALGORITHM AND TOKEN TYPE
// ============================================================

Deno.test("AUTH-JWT-16 reject unsecured and symmetric algorithms", async () => {

  for (const alg of [

    "none",

    "HS256",

    "HS384",

    "HS512",

    "RS256",

    "ES384",

    "es256",

    null

  ]) {

    await rejectedHeader(

      { alg },

      "INVALID_ALGORITHM"

    );

  }

});

Deno.test("AUTH-JWT-17 reject ID tokens and unapproved token types", async () => {

  for (const typ of [

    "JWT",

    "id+jwt",

    "application/jwt",

    "",

    null,

    undefined

  ]) {

    await rejectedHeader(

      { typ },

      "INVALID_TOKEN_TYPE"

    );

  }

});

Deno.test("AUTH-JWT-18 reject external key references and JOSE extensions", async () => {

  for (const overrides of [

    { jku: "https://example.invalid/jwks" },

    { x5u: "https://example.invalid/cert" },

    { jwk: {} },

    { x5c: ["synthetic"] },

    { crit: ["unknown"] },

    { b64: false },

    { cty: "JWT" }

  ]) {

    await rejectedHeader(

      overrides,

      "INVALID_HEADER"

    );

  }

});

Deno.test("AUTH-JWT-19 reject unsafe key identifiers", async () => {

  for (const kid of [

    "",

    null,

    undefined,

    "../key",

    "https://example.invalid/key",

    "key\r\nInjected: true",

    "key with spaces",

    "a".repeat(129)

  ]) {

    await rejectedHeader(

      { kid },

      "INVALID_KEY_ID"

    );

  }

});

// ============================================================
// 14. JWKS SECURITY
// ============================================================

Deno.test("AUTH-JWT-20 reject malformed JWKS documents", async () => {

  const validToken = await token();

  for (const jwks of [

    "null",

    "[]",

    "{}",

    '{"keys":[]}',

    '{"keys":null}',

    '{"keys":"invalid"}',

    '{"keys":[null]}',

    JSON.stringify({

      keys: Array(17).fill({})

    })

  ]) {

    await rejectedToken(

      validToken,

      "INVALID_JWKS",

      jwks

    );

  }

});

Deno.test("AUTH-JWT-21 reject duplicate JWKS identifiers", async () => {

  const current = await fixture();

  const jwks = JSON.stringify({

    keys: [

      current.publicJwk,

      current.publicJwk

    ]

  });

  await rejectedToken(

    await token(),

    "DUPLICATE_KEY_ID",

    jwks

  );

});

Deno.test("AUTH-JWT-22 reject private or symmetric key material", async () => {

  for (const field of [

    "d", "p", "q", "dp", "dq", "qi", "oth", "k"

  ]) {

    await rejectedToken(

      await token(),

      "INVALID_JWKS",

      await alteredJwks({

        [field]: "synthetic-private-value"

      })

    );

  }

});

Deno.test("AUTH-JWT-23 reject unknown verification key", async () => {

  await rejectedHeader(

    { kid: "unknown-synthetic-key" },

    "KEY_NOT_FOUND"

  );

});

Deno.test("AUTH-JWT-24 reject incompatible key algorithm and curve", async () => {

  for (const overrides of [

    { kty: "RSA" },

    { kty: "oct" },

    { crv: "P-384" },

    { alg: "HS256" },

    { alg: "RS256" },

    { alg: undefined }

  ]) {

    await rejectedToken(

      await token(),

      "INVALID_KEY",

      await alteredJwks(overrides)

    );

  }

});

Deno.test("AUTH-JWT-25 reject unsafe key usage and references", async () => {

  for (const overrides of [

    { use: "enc" },

    { key_ops: ["sign"] },

    { key_ops: ["verify", "sign"] },

    { key_ops: [] },

    { jku: "https://example.invalid/jwks" },

    { x5u: "https://example.invalid/cert" },

    { jwk: {} },

    { x5c: ["synthetic"] }

  ]) {

    await rejectedToken(

      await token(),

      "INVALID_KEY",

      await alteredJwks(overrides)

    );

  }

});

// ============================================================
// AUTH-JWT-26
// P-256 SECURITY TEST HARDENING V1.0.2
//
// Preserve all original negative cases.
// Add independent standardized field boundary vectors.
// Reject nonzero points outside the curve.
// Verify rejection before Web Crypto import.
// Preserve positive validation of legitimate public keys.
//
// No new Deno.test identifiers.
// No changes to the 40-test inventory.
// ============================================================

Deno.test("AUTH-JWT-26 reject malformed elliptic-curve coordinates", async () => {

  const validToken = await token();

  const current = await fixture();

  // --------------------------------------------------------
  // A. ORIGINAL NEGATIVE SECURITY CASES
  // --------------------------------------------------------

  await rejectedToken(

    validToken,

    "INVALID_KEY",

    await alteredJwks({

      x: encodeBase64Url(new Uint8Array(31))

    })

  );

  await rejectedToken(

    validToken,

    "INVALID_BASE64URL",

    await alteredJwks({

      y: "invalid="

    })

  );

  const zero = encodeBase64Url(

    new Uint8Array(32)

  );

  await rejectedToken(

    validToken,

    "KEY_IMPORT_FAILED",

    await alteredJwks({

      x: zero,

      y: zero

    })

  );

  // --------------------------------------------------------
  // B. INDEPENDENT P-256 FIELD BOUNDARY VECTORS
  //
  // These constants are independent test vectors.
  // They are not imported from the validator.
  // --------------------------------------------------------

  const fieldPrimeHex =

    "ffffffff00000001000000000000000000000000ffffffffffffffffffffffff";

  const fieldPrimePlusOneHex =

    "ffffffff00000001000000000000000000000001000000000000000000000000";

  const maximumCoordinateHex =

    "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff";

  function encodeCoordinateHex(

    hex: string

  ): string {

    assert(

      /^[0-9a-f]{64}$/.test(hex),

      "Invalid independent P-256 test vector"

    );

    const bytes = new Uint8Array(32);

    for (

      let index = 0;

      index < bytes.length;

      index++

    ) {

      bytes[index] = Number.parseInt(

        hex.slice(index * 2, index * 2 + 2),

        16

      );

    }

    return encodeBase64Url(bytes);

  }

  const fieldPrime = encodeCoordinateHex(

    fieldPrimeHex

  );

  const fieldPrimePlusOne = encodeCoordinateHex(

    fieldPrimePlusOneHex

  );

  const maximumCoordinate = encodeCoordinateHex(

    maximumCoordinateHex

  );

  const oneBytes = new Uint8Array(32);

  oneBytes[31] = 1;

  const one = encodeBase64Url(oneBytes);

  // Confirm all mathematical test vectors use valid
  // canonical Base64URL encodings of exactly 32 bytes.

  for (const coordinate of [

    zero,

    one,

    fieldPrime,

    fieldPrimePlusOne,

    maximumCoordinate

  ]) {

    equal(

      decodeBase64Url(coordinate, 32).length,

      32

    );

  }

  assert(

    fieldPrime !== fieldPrimePlusOne,

    "Boundary vectors must remain distinct"

  );

  assert(

    fieldPrimePlusOne !== maximumCoordinate,

    "Maximum coordinate vector must remain distinct"

  );

  // --------------------------------------------------------
  // C. DIRECT PRE-IMPORT AND END-TO-END REJECTION
  //
  // P-256 field elements must satisfy:
  // 0 <= coordinate < p
  //
  // The point (1,1) is within the field but does not
  // satisfy the standardized P-256 curve equation.
  // --------------------------------------------------------

  const invalidPoints = [

    {

      name: "all-zero affine point",

      coordinates: {

        x: zero,

        y: zero

      }

    },

    {

      name: "X coordinate equal to field prime",

      coordinates: {

        x: fieldPrime

      }

    },

    {

      name: "Y coordinate equal to field prime",

      coordinates: {

        y: fieldPrime

      }

    },

    {

      name: "X coordinate greater than field prime",

      coordinates: {

        x: fieldPrimePlusOne

      }

    },

    {

      name: "Y coordinate greater than field prime",

      coordinates: {

        y: fieldPrimePlusOne

      }

    },

    {

      name: "maximum 256-bit X coordinate",

      coordinates: {

        x: maximumCoordinate

      }

    },

    {

      name: "maximum 256-bit Y coordinate",

      coordinates: {

        y: maximumCoordinate

      }

    },

    {

      name: "nonzero off-curve point (1,1)",

      coordinates: {

        x: one,

        y: one

      }

    }

  ] as const;

  for (const testCase of invalidPoints) {

    const invalidJwks = await alteredJwks(

      testCase.coordinates

    );

    try {

      // Direct selection must reject malformed mathematical
      // points before any Web Crypto import or verification.

      rejects(

        () => selectVerificationJwk(

          invalidJwks,

          TEST.keyId

        ),

        "KEY_IMPORT_FAILED"

      );

      // The complete validator must also fail closed.
      // No verified identity may be returned.

      await rejectedToken(

        validToken,

        "KEY_IMPORT_FAILED",

        invalidJwks

      );

    } catch (error) {

      throw new Error(

        `P-256 security case failed: ${testCase.name}`,

        { cause: error }

      );

    }

  }

  // --------------------------------------------------------
  // D. POSITIVE CONTROL: VALID GENERATED P-256 KEY
  // --------------------------------------------------------

  const validKey = selectVerificationJwk(

    current.jwks,

    TEST.keyId

  );

  equal(validKey.kty, "EC");

  equal(validKey.crv, "P-256");

  equal(validKey.alg, "ES256");

  equal(validKey.x, current.publicJwk.x);

  equal(validKey.y, current.publicJwk.y);

  equal(validKey.ext, false);

  assert(

    !Object.hasOwn(validKey, "d"),

    "Private key material must not be returned"

  );

  // --------------------------------------------------------
  // E. POSITIVE CONTROL: STANDARD P-256 GENERATOR
  //
  // Independent known valid public point.
  // Selection only; no private key or signing operation.
  // --------------------------------------------------------

  const generatorX = encodeCoordinateHex(

    "6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296"

  );

  const generatorY = encodeCoordinateHex(

    "4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5"

  );

  const generatorJwks = await alteredJwks({

    x: generatorX,

    y: generatorY

  });

  const generatorKey = selectVerificationJwk(

    generatorJwks,

    TEST.keyId

  );

  equal(generatorKey.x, generatorX);

  equal(generatorKey.y, generatorY);

  equal(generatorKey.crv, "P-256");

  // --------------------------------------------------------
  // F. END-TO-END POSITIVE REGRESSION
  //
  // Legitimate tokens must remain valid after hardening.
  // Cryptographic validation must not grant authorization.
  // --------------------------------------------------------

  const validResult = await validateJwt(

    validToken,

    current.jwks,

    configuredAuth(),

    TEST.now

  );

  assert(

    validResult.valid === true,

    "Valid P-256 token rejected after security hardening"

  );

  equal(

    validResult.identity.signatureVerified,

    true

  );

  equal(

    validResult.identity.claimsVerified,

    true

  );

  equal(

    validResult.identity.authorizationGranted,

    false

  );

  equal(

    validResult.identity.productionAuthorizationGranted,

    false

  );

});

// ============================================================
// 15. CRYPTOGRAPHIC SIGNATURE VALIDATION
// ============================================================

Deno.test("AUTH-JWT-27 valid ES256 signature and claims", async () => {

  const current = await fixture();

  const identity = await verifyJwt(

    await token(),

    current.jwks,

    configuredAuth(),

    TEST.now

  );

  equal(identity.issuer, TEST.issuer);

  equal(identity.audience, TEST.resource);

  equal(identity.subject, TEST.subject);

  equal(identity.clientId, TEST.clientId);

  equal(identity.tokenId, TEST.tokenId);

  equal(identity.keyId, TEST.keyId);

  equal(identity.algorithm, "ES256");

  equal(identity.signatureVerified, true);

  equal(identity.claimsVerified, true);

  equal(identity.authorizationGranted, false);

  equal(

    identity.productionAuthorizationGranted,

    false

  );

  equal(identity.scopes.length, 2);

  assert(Object.isFrozen(identity));

  assert(Object.isFrozen(identity.scopes));

});

Deno.test("AUTH-JWT-28 reject modified payload", async () => {

  const original = await token();

  const [encodedHeader, , signature] =

    original.split(".");

  const modified = encodeJson(

    claims({

      sub: "substituted-user"

    })

  );

  await rejectedToken(

    `${encodedHeader}.${modified}.${signature}`,

    "INVALID_SIGNATURE"

  );

});

Deno.test("AUTH-JWT-29 reject modified signature and wrong signing key", async () => {

  const original = await token();

  const [encodedHeader, encodedPayload, signature] =

    original.split(".");

  const modified = decodeBase64Url(signature, 64);

  modified[0] ^= 1;

  await rejectedToken(

    `${encodedHeader}.${encodedPayload}.${encodeBase64Url(modified)}`,

    "INVALID_SIGNATURE"

  );

  const foreign = await crypto.subtle.generateKey(

    {

      name: "ECDSA",

      namedCurve: "P-256"

    },

    false,

    ["sign", "verify"]

  );

  const foreignToken = await signEncoded(

    encodeJson(header()),

    encodeJson(claims()),

    foreign.privateKey

  );

  await rejectedToken(

    foreignToken,

    "INVALID_SIGNATURE"

  );

});

Deno.test("AUTH-JWT-30 reject invalid signature length", async () => {

  const original = await token();

  const [encodedHeader, encodedPayload] =

    original.split(".");

  const shortSignature = encodeBase64Url(

    new Uint8Array(63)

  );

  await rejectedToken(

    `${encodedHeader}.${encodedPayload}.${shortSignature}`,

    "INVALID_SIGNATURE_FORMAT"

  );

  const longSignature = encodeBase64Url(

    new Uint8Array(65)

  );

  await rejectedToken(

    `${encodedHeader}.${encodedPayload}.${longSignature}`,

    "INVALID_BASE64URL"

  );

});

// ============================================================
// 16. ISSUER AND AUDIENCE BINDING
// ============================================================

Deno.test("AUTH-JWT-31 reject issuer substitution", async () => {

  for (const iss of [

    "https://example.invalid/auth",

    TEST.issuer + "/",

    TEST.issuer + "?test=1",

    null,

    undefined

  ]) {

    await rejectedClaims(

      { iss },

      "INVALID_ISSUER"

    );

  }

});

Deno.test("AUTH-JWT-32 exact resource audience binding", async () => {

  const current = await fixture();

  const valid = await validateJwt(

    await token({

      aud: [TEST.resource]

    }),

    current.jwks,

    configuredAuth(),

    TEST.now

  );

  assert(valid.valid);

  equal(valid.identity.audience, TEST.resource);

  for (const aud of [

    "authenticated",

    "https://example.invalid/mcp",

    TEST.resource + "/",

    [],

    [TEST.resource, "other-resource"],

    [TEST.resource, TEST.resource],

    null,

    undefined

  ]) {

    await rejectedClaims(

      { aud },

      "INVALID_AUDIENCE"

    );

  }

});

// ============================================================
// 17. IDENTITY AND CLIENT BINDING
// ============================================================

Deno.test("AUTH-JWT-33 reject invalid subject and token identifier", async () => {

  for (const value of [

    "",

    null,

    undefined,

    42,

    " user",

    "user\n",

    "a".repeat(257)

  ]) {

    await rejectedClaims(

      { sub: value },

      "INVALID_SUBJECT"

    );

    await rejectedClaims(

      { jti: value },

      "INVALID_TOKEN_ID"

    );

  }

});

Deno.test("AUTH-JWT-34 reject unauthorized OAuth client", async () => {

  for (const client_id of [

    TEST.foreignClientId,

    "",

    null,

    undefined,

    "unregistered-client",

    TEST.clientId + " "

  ]) {

    await rejectedClaims(

      { client_id },

      "INVALID_CLIENT_ID"

    );

  }

});

// ============================================================
// 18. TOKEN LIFETIME AND CLOCK VALIDATION
// ============================================================

Deno.test("AUTH-JWT-35 reject expired tokens", async () => {

  await rejectedClaims(

    {

      iat: TEST.now - 300,

      exp: TEST.now - 31,

      nbf: TEST.now - 300

    },

    "TOKEN_EXPIRED"

  );

  await rejectedClaims(

    {

      iat: TEST.now - 300,

      exp: TEST.now - 30,

      nbf: TEST.now - 300

    },

    "TOKEN_EXPIRED"

  );

});

Deno.test("AUTH-JWT-36 reject future-issued and inactive tokens", async () => {

  await rejectedClaims(

    {

      iat: TEST.now + 31

    },

    "TOKEN_ISSUED_IN_FUTURE"

  );

  await rejectedClaims(

    {

      nbf: TEST.now + 31

    },

    "TOKEN_NOT_ACTIVE"

  );

});

Deno.test("AUTH-JWT-37 reject invalid time claims and excessive lifetime", async () => {

  for (const value of [

    null,

    undefined,

    "1800000000",

    -1,

    1.5

  ]) {

    await rejectedClaims(

      { exp: value },

      "INVALID_TIME_CLAIM"

    );

    await rejectedClaims(

      { iat: value },

      "INVALID_TIME_CLAIM"

    );

  }

  await rejectedClaims(

    { nbf: null },

    "INVALID_TIME_CLAIM"

  );

  await rejectedClaims(

    {

      exp: TEST.now - 60

    },

    "INVALID_TIME_CLAIM"

  );

  await rejectedClaims(

    {

      nbf: TEST.now + 600

    },

    "INVALID_TIME_CLAIM"

  );

  await rejectedClaims(

    {

      iat: TEST.now,

      exp: TEST.now + 3601

    },

    "TOKEN_LIFETIME_EXCEEDED"

  );

  await rejectedToken(

    await token(),

    "INVALID_CLOCK",

    undefined,

    configuredAuth(),

    Number.NaN

  );

});

// ============================================================
// 19. SCOPE CLAIM SECURITY
// ============================================================

Deno.test("AUTH-JWT-38 reject unapproved and malformed scopes", async () => {

  for (const scope of [

    "",

    null,

    undefined,

    ["ats:analyze"],

    "admin:all",

    "service_role",

    "*",

    "openid",

    "ats:analyze ats:analyze",

    "ats:analyze  skills:analyze",

    " ats:analyze",

    "ats:analyze ",

    "ats:analyze\nskills:analyze",

    "ats:analyze admin:all"

  ]) {

    await rejectedClaims(

      { scope },

      "INVALID_SCOPE"

    );

  }

  const restricted = configuredAuth({

    [AUTH_ENV.scopes]: "ats:analyze"

  });

  await rejectedToken(

    await token({

      scope: "skills:analyze"

    }),

    "INVALID_SCOPE",

    undefined,

    restricted

  );

});

// ============================================================
// 20. BEARER INTEGRATION AND FAIL-CLOSED STATUS
// ============================================================

Deno.test("AUTH-JWT-39 isolated Bearer validation and sanitized results", async () => {

  const current = await fixture();

  const syntheticToken = await token(

    { nbf: undefined },

    { typ: "application/at+jwt" }

  );

  const valid = await validateBearerAuthorization(

    `Bearer ${syntheticToken}`,

    current.jwks,

    configuredAuth(),

    TEST.now

  );

  assert(valid.valid);

  equal(valid.identity.notBefore, null);

  equal(

    valid.identity.authorizationGranted,

    false

  );

  const missing = await validateBearerAuthorization(

    null,

    current.jwks,

    configuredAuth(),

    TEST.now

  );

  assert(!missing.valid);

  equal(missing.error, "MISSING_TOKEN");

  const sensitive =

    "synthetic-sensitive-invalid-token";

  const invalid = await validateJwt(

    sensitive,

    current.jwks,

    configuredAuth(),

    TEST.now

  );

  assert(!invalid.valid);

  assert(

    !JSON.stringify(invalid).includes(sensitive)

  );

  assert(

    !Object.hasOwn(invalid, "identity")

  );

  const key = selectVerificationJwk(

    current.jwks,

    TEST.keyId

  );

  equal(key.kty, "EC");

  equal(key.crv, "P-256");

  equal(key.alg, "ES256");

  equal(key.ext, false);

  assert(!Object.hasOwn(key, "d"));

});

Deno.test("AUTH-JWT-40 production authorization remains disabled", () => {

  const status = getSafeJwtValidatorStatus();

  equal(

    status.cryptographicCandidateImplemented,

    true

  );

  equal(

    status.signatureValidationImplemented,

    true

  );

  equal(

    status.claimValidationImplemented,

    true

  );

  equal(

    status.audienceBindingValidationImplemented,

    true

  );

  equal(

    status.trustedJwksRetrievalImplemented,

    false

  );

  equal(

    status.jwksCacheImplemented,

    false

  );

  equal(

    status.providerTokenProfileVerified,

    false

  );

  equal(

    status.runtimeAuthenticationIntegrated,

    false

  );

  equal(status.protectedToolsEnabled, false);

  equal(status.accountAccessEnabled, false);

  equal(status.administrativeAccessEnabled, false);

  equal(status.tokenIssuanceEnabled, false);

  equal(

    status.productionAuthorizationGranted,

    false

  );

  assert(Object.isFrozen(status));

  const error = new JwtValidationError(

    "INVALID_SIGNATURE"

  );

  equal(error.code, "INVALID_SIGNATURE");

  equal(error.name, "JwtValidationError");

});

// ============================================================
// END - JWT CRYPTOGRAPHIC SECURITY TESTS V1.0.0
// Security Remediation V1.0.2
//
// Expected inventory:
// AUTH-JWT-01 through AUTH-JWT-40
//
// AUTH-JWT-26 enhanced coverage:
// - Original malformed coordinate cases preserved.
// - Independent P-256 field boundary vectors.
// - Rejection of coordinates equal to p.
// - Rejection of coordinates greater than p.
// - Rejection of maximum 256-bit coordinates.
// - Rejection of nonzero off-curve points.
// - Direct pre-import validation.
// - End-to-end fail-closed validation.
// - Valid generated public key positive control.
// - Standard P-256 generator positive control.
// - Valid token regression.
//
// Synthetic ephemeral cryptographic keys only.
// Private keys are non-extractable.
// No real OAuth token issuance.
// No external network requests.
// No environment access.
// No database access.
// No Supabase configuration changes.
// No production deployment.
//
// Production Authorization: NOT GRANTED
// ============================================================
