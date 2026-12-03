// ============================================================
// WORKNELY AUTHENTICATION CONFIGURATION SECURITY TESTS
// Module: 10.6.2.5.1.9.2.3.2
// Version: 1.0.0
// Expected tests: 40
// Network: DENIED
// Environment: DENIED
// Credentials: NONE
// ============================================================

import {

  AUTH_ENV,

  TRUST_ANCHORS,

  PLANNED_SCOPES,

  TOOL_POLICY,

  AuthConfigError,

  loadAuthConfig,

  evaluateFoundationAccess,

  getSafeAuthStatus

} from "./auth-config.ts";

import type {

  ConfigErrorCode,

  ConfiguredAuthConfig

} from "./auth-config.ts";

// ============================================================
// 01. LOCAL ASSERTIONS
// ============================================================

function assert(

  condition: unknown,

  message = "Assertion failed"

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

    "Unexpected assertion value"

  );

}

// ============================================================
// 02. SYNTHETIC CONFIGURATION FIXTURE
// Client IDs are fictional test identifiers.
// ============================================================

const CLIENT_A =
  "11111111-1111-4111-8111-111111111111";

const CLIENT_B =
  "22222222-2222-4222-8222-222222222222";

function validEnvironment():

  Record<string, string> {

  return {

    [AUTH_ENV.mode]: "configured",

    [AUTH_ENV.issuer]:
      TRUST_ANCHORS.issuer,

    [AUTH_ENV.resource]:
      TRUST_ANCHORS.resource,

    [AUTH_ENV.audience]:
      TRUST_ANCHORS.resource,

    [AUTH_ENV.algorithm]:
      "ES256",

    [AUTH_ENV.clientIds]:
      CLIENT_A,

    [AUTH_ENV.scopes]:
      PLANNED_SCOPES.join(",")

  };

}

function configured(

  overrides: Record<string, string> = {}

): ConfiguredAuthConfig {

  const environment = {

    ...validEnvironment(),

    ...overrides

  };

  const result = loadAuthConfig(

    name => environment[name]

  );

  assert(
    result.mode === "configured"
  );

  return result;

}

function rejects(

  environment: Record<string, string>,

  code: ConfigErrorCode

): void {

  let caught = false;

  try {

    loadAuthConfig(

      name => environment[name]

    );

  } catch (error) {

    assert(
      error instanceof AuthConfigError
    );

    equal(
      error.code,
      code
    );

    caught = true;

  }

  assert(
    caught,
    "Unsafe configuration was accepted"
  );

}

function rejectOverride(

  field: string,

  value: string,

  code: ConfigErrorCode

): void {

  rejects(

    {

      ...validEnvironment(),

      [field]: value

    },

    code

  );

}

// ============================================================
// 03. DEFAULT AND MODE SECURITY
// ============================================================

Deno.test("AUTH-CFG-01 default disabled", () => {

  const result = loadAuthConfig(
    () => undefined
  );

  equal(result.mode, "disabled");

  equal(
    result.protectedToolsEnabled,
    false
  );

});

Deno.test("AUTH-CFG-02 explicit disabled", () => {

  const result = loadAuthConfig(

    name => name === AUTH_ENV.mode
      ? "disabled"
      : undefined

  );

  equal(result.mode, "disabled");

});

Deno.test("AUTH-CFG-03 reject enabled mode", () => {

  rejectOverride(

    AUTH_ENV.mode,

    "enabled",

    "INVALID_MODE"

  );

});

Deno.test("AUTH-CFG-04 reject unknown mode", () => {

  rejectOverride(

    AUTH_ENV.mode,

    "production",

    "INVALID_MODE"

  );

});

Deno.test("AUTH-CFG-05 reject empty mode", () => {

  rejectOverride(

    AUTH_ENV.mode,

    "",

    "INVALID_CONFIGURATION"

  );

});

Deno.test("AUTH-CFG-06 reject whitespace", () => {

  rejectOverride(

    AUTH_ENV.mode,

    " configured",

    "INVALID_CONFIGURATION"

  );

});

Deno.test("AUTH-CFG-07 environment unavailable", () => {

  let caught = false;

  try {

    loadAuthConfig(() => {

      throw new Error(
        "Synthetic environment failure"
      );

    });

  } catch (error) {

    assert(
      error instanceof AuthConfigError
    );

    equal(

      error.code,

      "ENVIRONMENT_UNAVAILABLE"

    );

    caught = true;

  }

  assert(caught);

});

Deno.test("AUTH-CFG-08 valid configuration", () => {

  const result = configured();

  equal(result.mode, "configured");

  equal(
    result.protectedToolsEnabled,
    false
  );

  equal(
    result.productionAuthorizationGranted,
    false
  );

});

// ============================================================
// 04. TRUST ANCHOR SECURITY
// ============================================================

Deno.test("AUTH-CFG-09 missing issuer", () => {

  const environment = validEnvironment();

  delete environment[AUTH_ENV.issuer];

  rejects(

    environment,

    "MISSING_CONFIGURATION"

  );

});

Deno.test("AUTH-CFG-10 reject HTTP issuer", () => {

  rejectOverride(

    AUTH_ENV.issuer,

    TRUST_ANCHORS.issuer.replace(
      "https:",
      "http:"
    ),

    "UNAPPROVED_ISSUER"

  );

});

Deno.test("AUTH-CFG-11 reject foreign issuer", () => {

  rejectOverride(

    AUTH_ENV.issuer,

    "https://example.invalid/auth/v1",

    "UNAPPROVED_ISSUER"

  );

});

Deno.test("AUTH-CFG-12 reject issuer trailing slash", () => {

  rejectOverride(

    AUTH_ENV.issuer,

    TRUST_ANCHORS.issuer + "/",

    "UNAPPROVED_ISSUER"

  );

});

Deno.test("AUTH-CFG-13 reject foreign resource", () => {

  rejectOverride(

    AUTH_ENV.resource,

    "https://example.invalid/mcp",

    "UNAPPROVED_RESOURCE"

  );

});

Deno.test("AUTH-CFG-14 reject generic audience", () => {

  rejectOverride(

    AUTH_ENV.audience,

    "authenticated",

    "INVALID_AUDIENCE"

  );

});

Deno.test("AUTH-CFG-15 reject wildcard audience", () => {

  rejectOverride(

    AUTH_ENV.audience,

    "*",

    "INVALID_AUDIENCE"

  );

});

Deno.test("AUTH-CFG-16 exact audience", () => {

  const result = configured();

  equal(

    result.audience,

    TRUST_ANCHORS.resource

  );

});

Deno.test("AUTH-CFG-17 reject HS256", () => {

  rejectOverride(

    AUTH_ENV.algorithm,

    "HS256",

    "INVALID_ALGORITHM"

  );

});

Deno.test("AUTH-CFG-18 reject none algorithm", () => {

  rejectOverride(

    AUTH_ENV.algorithm,

    "none",

    "INVALID_ALGORITHM"

  );

});

Deno.test("AUTH-CFG-19 reject multiple algorithms", () => {

  rejectOverride(

    AUTH_ENV.algorithm,

    "ES256,HS256",

    "INVALID_ALGORITHM"

  );

});

Deno.test("AUTH-CFG-20 trusted JWKS only", () => {

  const result = configured({

    WORKNELY_MCP_AUTH_JWKS_URI:
      "https://example.invalid/jwks"

  });

  equal(

    result.jwksUri,

    TRUST_ANCHORS.jwksUri

  );

  equal(

    result.allowUntrustedJwksUrls,

    false

  );

});

// ============================================================
// 05. CLIENT AND SCOPE SECURITY
// ============================================================

Deno.test("AUTH-CFG-21 missing client allowlist", () => {

  const environment = validEnvironment();

  delete environment[AUTH_ENV.clientIds];

  rejects(

    environment,

    "MISSING_CONFIGURATION"

  );

});

Deno.test("AUTH-CFG-22 reject wildcard client", () => {

  rejectOverride(

    AUTH_ENV.clientIds,

    "*",

    "INVALID_CLIENT_ID"

  );

});

Deno.test("AUTH-CFG-23 reject malformed client", () => {

  rejectOverride(

    AUTH_ENV.clientIds,

    "not-a-client-id",

    "INVALID_CLIENT_ID"

  );

});

Deno.test("AUTH-CFG-24 reject duplicate clients", () => {

  rejectOverride(

    AUTH_ENV.clientIds,

    `${CLIENT_A},${CLIENT_A}`,

    "INVALID_CLIENT_ID"

  );

});

Deno.test("AUTH-CFG-25 valid client allowlist", () => {

  const result = configured({

    [AUTH_ENV.clientIds]:
      `${CLIENT_A},${CLIENT_B}`

  });

  equal(result.clientIds.length, 2);

  assert(
    Object.isFrozen(result.clientIds)
  );

});

Deno.test("AUTH-CFG-26 reject unknown scope", () => {

  rejectOverride(

    AUTH_ENV.scopes,

    "admin:all",

    "INVALID_SCOPE"

  );

});

Deno.test("AUTH-CFG-27 reject wildcard scope", () => {

  rejectOverride(

    AUTH_ENV.scopes,

    "*",

    "INVALID_SCOPE"

  );

});

Deno.test("AUTH-CFG-28 reject duplicate scopes", () => {

  rejectOverride(

    AUTH_ENV.scopes,

    "ats:analyze,ats:analyze",

    "INVALID_SCOPE"

  );

});

Deno.test("AUTH-CFG-29 planned scopes preserved", () => {

  const result = configured();

  equal(result.scopes.length, 7);

  assert(
    Object.isFrozen(result.scopes)
  );

  for (const scope of PLANNED_SCOPES) {

    assert(
      result.scopes.includes(scope)
    );

  }

});

// ============================================================
// 06. SECURITY LIMITS
// ============================================================

Deno.test("AUTH-CFG-30 secure default limits", () => {

  const result = configured();

  equal(result.clockToleranceSeconds, 30);

  equal(result.maxTokenBytes, 8192);

  equal(result.maxTokenLifetimeSeconds, 3600);

  equal(result.jwksTimeoutMs, 3000);

  equal(result.jwksCacheTtlSeconds, 300);

});

Deno.test("AUTH-CFG-31 reject excessive clock tolerance", () => {

  rejectOverride(

    AUTH_ENV.clockTolerance,

    "61",

    "INVALID_LIMIT"

  );

});

Deno.test("AUTH-CFG-32 reject oversized token limit", () => {

  rejectOverride(

    AUTH_ENV.maxTokenBytes,

    "16385",

    "INVALID_LIMIT"

  );

});

Deno.test("AUTH-CFG-33 reject excessive token lifetime", () => {

  rejectOverride(

    AUTH_ENV.maxTokenLifetime,

    "3601",

    "INVALID_LIMIT"

  );

});

Deno.test("AUTH-CFG-34 reject invalid JWKS timeout", () => {

  rejectOverride(

    AUTH_ENV.jwksTimeout,

    "0",

    "INVALID_LIMIT"

  );

});

Deno.test("AUTH-CFG-35 reject excessive JWKS cache TTL", () => {

  rejectOverride(

    AUTH_ENV.jwksCacheTtl,

    "601",

    "INVALID_LIMIT"

  );

});

Deno.test("AUTH-CFG-36 reject noncanonical numbers", () => {

  for (const value of [

    "-1",

    "1.5",

    "1e3",

    "030",

    "NaN"

  ]) {

    rejectOverride(

      AUTH_ENV.clockTolerance,

      value,

      "INVALID_LIMIT"

    );

  }

});

// ============================================================
// 07. FAIL-CLOSED ACCESS AND IMMUTABILITY
// ============================================================

Deno.test("AUTH-CFG-37 immutable security configuration", () => {

  const result = configured();

  assert(Object.isFrozen(result));

  assert(
    Object.isFrozen(result.algorithms)
  );

  assert(
    Object.isFrozen(TRUST_ANCHORS)
  );

  assert(
    Object.isFrozen(TOOL_POLICY)
  );

  equal(result.requireIssuer, true);

  equal(result.requireAudience, true);

  equal(result.requireExpiration, true);

  equal(result.requireIssuedAt, true);

  equal(result.requireSubject, true);

  equal(result.requireClientId, true);

  equal(result.rejectIdTokens, true);

  equal(
    result.allowSymmetricAlgorithms,
    false
  );

  equal(
    result.allowTokenPassthrough,
    false
  );

});

Deno.test("AUTH-CFG-38 public capabilities preserved", () => {

  const decision = evaluateFoundationAccess(

    "worknely_get_capabilities"

  );

  equal(decision.allowed, true);

  equal(decision.access, "public");

});

Deno.test("AUTH-CFG-39 protected and unknown tools denied", () => {

  for (const tool of Object.keys(TOOL_POLICY)) {

    if (
      tool === "worknely_get_capabilities"
    ) {

      continue;

    }

    equal(

      evaluateFoundationAccess(tool).allowed,

      false

    );

  }

  for (const tool of [

    "admin",

    "account",

    "unknown",

    "__proto__",

    "constructor",

    "toString",

    null,

    undefined,

    42,

    {}

  ]) {

    equal(

      evaluateFoundationAccess(tool).allowed,

      false

    );

  }

});

Deno.test("AUTH-CFG-40 sanitized status and errors", () => {

  const result = configured();

  const status = getSafeAuthStatus(result);

  const serialized = JSON.stringify(status);

  assert(
    !serialized.includes(CLIENT_A)
  );

  assert(
    !serialized.includes(TRUST_ANCHORS.issuer)
  );

  equal(
    status.protectedToolsEnabled,
    false
  );

  equal(
    status.tokenIssuanceEnabled,
    false
  );

  equal(
    status.productionAuthorizationGranted,
    false
  );

  const syntheticValue =
    "synthetic-sensitive-test-value";

  let caught = false;

  try {

    configured({

      [AUTH_ENV.issuer]:
        syntheticValue

    });

  } catch (error) {

    assert(
      error instanceof AuthConfigError
    );

    assert(

      !error.message.includes(
        syntheticValue
      )

    );

    caught = true;

  }

  assert(caught);

});

// ============================================================
// END - 40 AUTHENTICATION CONFIGURATION SECURITY TESTS
// ============================================================
