// ============================================================
// WORKNELY MCP PROTECTED RESOURCE METADATA SECURITY TESTS
// Module: 10.6.2.5.1.9.2.3.3
// Remediation: 10.6.2.5.1.9.2.3.3.1
// Version: 1.0.1
// Target Metadata Engine: 1.0.0
// Fix: TS2352 negative test type conversion
// Standards: RFC 9728 / MCP 2025-11-25
// Expected tests: 40
// Network: DENIED
// Environment: DENIED
// Credentials: NONE
// Production Authorization: NOT GRANTED
// ============================================================

import {
  AUTH_METADATA_VERSION,
  AUTH_METADATA_MODULE,
  METADATA_CONFIG,
  PROTECTED_RESOURCE_METADATA_URI,
  AuthMetadataError,
  validateResourceIdentifier,
  validateIssuerIdentifier,
  deriveMetadataUri,
  validateMetadataUri,
  validateMetadataScopes,
  buildProtectedResourceMetadata,
  validateProtectedResourceMetadata,
  handleMetadataRequest,
  buildBearerChallenge,
  createBearerChallengeResponse,
  getSafeMetadataStatus
} from "./auth-metadata.ts";

import type {
  MetadataErrorCode,
  BearerChallengeKind
} from "./auth-metadata.ts";

import {
  TRUST_ANCHORS,
  PLANNED_SCOPES
} from "../mcp-auth-foundation/auth-config.ts";

import type {
  WorknelyScope
} from "../mcp-auth-foundation/auth-config.ts";

// ============================================================
// 01. INDEPENDENT EXPECTED VALUES
// Public identifiers only. No credentials.
// ============================================================

const EXPECTED = Object.freeze({

  resource:
    "https://xuyronnwsokfadnekeir.supabase.co/functions/v1/worknely-mcp",

  issuer:
    "https://xuyronnwsokfadnekeir.supabase.co/auth/v1",

  metadataUri:
    "https://xuyronnwsokfadnekeir.supabase.co/.well-known/oauth-protected-resource/functions/v1/worknely-mcp",

  resourceName: "Worknely MCP",

  version: "1.0.0",

  module: "10.6.2.5.1.9.2.3.3"

} as const);

// ============================================================
// 02. LOCAL ASSERTIONS
// No external assertion libraries.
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

function rejects(

  operation: () => unknown,

  expectedCode: MetadataErrorCode

): void {

  let caught = false;

  try {

    operation();

  } catch (error) {

    assert(

      error instanceof AuthMetadataError,

      "Unexpected error type"

    );

    equal(
      error.code,
      expectedCode
    );

    caught = true;

  }

  assert(

    caught,

    "Unsafe metadata input was accepted"

  );

}

function requireResponse(

  response: Response | null

): Response {

  assert(

    response instanceof Response,

    "Expected HTTP response"

  );

  return response;

}

function candidate(

  overrides: Record<string, unknown> = {}

): Record<string, unknown> {

  return {

    ...buildProtectedResourceMetadata(),

    ...overrides

  };

}

function metadataRequest(

  url: string = EXPECTED.metadataUri,

  method = "GET",

  headers: HeadersInit = {}

): Request {

  return new Request(url, {

    method,

    headers

  });

}

// ============================================================
// 03. MODULE AND RESOURCE IDENTITY
// ============================================================

Deno.test("AUTH-META-01 module identity", () => {

  equal(
    AUTH_METADATA_VERSION,
    EXPECTED.version
  );

  equal(
    AUTH_METADATA_MODULE,
    EXPECTED.module
  );

  equal(
    METADATA_CONFIG.protocolVersion,
    "2025-11-25"
  );

});

Deno.test("AUTH-META-02 canonical resource", () => {

  equal(

    validateResourceIdentifier(
      EXPECTED.resource
    ),

    EXPECTED.resource

  );

  equal(
    TRUST_ANCHORS.resource,
    EXPECTED.resource
  );

});

Deno.test("AUTH-META-03 reject insecure resource scheme", () => {

  rejects(

    () => validateResourceIdentifier(

      EXPECTED.resource.replace(
        "https:",
        "http:"
      )

    ),

    "INVALID_RESOURCE"

  );

});

Deno.test("AUTH-META-04 reject foreign resource host", () => {

  rejects(

    () => validateResourceIdentifier(

      "https://example.invalid/functions/v1/worknely-mcp"

    ),

    "INVALID_RESOURCE"

  );

});

Deno.test("AUTH-META-05 reject resource URI variations", () => {

  for (const value of [

    EXPECTED.resource + "/",

    EXPECTED.resource + "?test=1",

    EXPECTED.resource + "#fragment",

    EXPECTED.resource.replace(
      "/worknely-mcp",
      "/other-resource"
    ),

    null,

    undefined,

    42,

    {}

  ]) {

    rejects(

      () => validateResourceIdentifier(value),

      "INVALID_RESOURCE"

    );

  }

});

// ============================================================
// 04. AUTHORIZATION SERVER IDENTITY
// ============================================================

Deno.test("AUTH-META-06 canonical authorization issuer", () => {

  equal(

    validateIssuerIdentifier(
      EXPECTED.issuer
    ),

    EXPECTED.issuer

  );

  equal(
    TRUST_ANCHORS.issuer,
    EXPECTED.issuer
  );

});

Deno.test("AUTH-META-07 reject foreign authorization issuer", () => {

  rejects(

    () => validateIssuerIdentifier(

      "https://example.invalid/auth/v1"

    ),

    "INVALID_ISSUER"

  );

});

Deno.test("AUTH-META-08 reject invalid issuer variations", () => {

  for (const value of [

    EXPECTED.issuer + "/",

    EXPECTED.issuer + "?redirect=1",

    EXPECTED.issuer + "#fragment",

    EXPECTED.issuer.replace(
      "https:",
      "http:"
    ),

    null,

    {},

    42

  ]) {

    rejects(

      () => validateIssuerIdentifier(value),

      "INVALID_ISSUER"

    );

  }

});

// ============================================================
// 05. RFC 9728 WELL-KNOWN URI
// ============================================================

Deno.test("AUTH-META-09 RFC 9728 URI derivation", () => {

  equal(

    deriveMetadataUri(),

    EXPECTED.metadataUri

  );

  equal(

    deriveMetadataUri(
      EXPECTED.resource
    ),

    EXPECTED.metadataUri

  );

  equal(

    PROTECTED_RESOURCE_METADATA_URI,

    EXPECTED.metadataUri

  );

});

Deno.test("AUTH-META-10 reject foreign derivation resource", () => {

  rejects(

    () => deriveMetadataUri(

      "https://example.invalid/mcp"

    ),

    "INVALID_RESOURCE"

  );

});

Deno.test("AUTH-META-11 exact metadata URI validation", () => {

  equal(

    validateMetadataUri(
      EXPECTED.metadataUri
    ),

    EXPECTED.metadataUri

  );

});

Deno.test("AUTH-META-12 reject metadata URI substitutions", () => {

  for (const value of [

    EXPECTED.metadataUri + "/",

    EXPECTED.metadataUri + "?test=1",

    EXPECTED.metadataUri + "#fragment",

    EXPECTED.metadataUri.replace(
      "https:",
      "http:"
    ),

    "https://example.invalid/.well-known/oauth-protected-resource",

    EXPECTED.resource +
      "/.well-known/oauth-protected-resource",

    null,

    {}

  ]) {

    rejects(

      () => validateMetadataUri(value),

      "INVALID_METADATA_URI"

    );

  }

});

// ============================================================
// 06. SCOPE ALLOWLIST
// ============================================================

Deno.test("AUTH-META-13 approved planned scopes", () => {

  const result = validateMetadataScopes(
    [...PLANNED_SCOPES]
  );

  equal(result.length, 7);

  for (const scope of PLANNED_SCOPES) {

    assert(
      result.includes(scope)
    );

  }

  assert(
    Object.isFrozen(result)
  );

});

Deno.test("AUTH-META-14 reject unknown and privileged scopes", () => {

  for (const scope of [

    "admin:all",

    "account:write",

    "service_role",

    "*",

    "openid"

  ]) {

    rejects(

      () => validateMetadataScopes([scope]),

      "INVALID_SCOPE"

    );

  }

});

Deno.test("AUTH-META-15 reject duplicate scopes", () => {

  rejects(

    () => validateMetadataScopes([

      "ats:analyze",

      "ats:analyze"

    ]),

    "DUPLICATE_SCOPE"

  );

});

Deno.test("AUTH-META-16 reject malformed scope collections", () => {

  for (const value of [

    [],

    null,

    undefined,

    "ats:analyze",

    [42],

    [null],

    [" ats:analyze"],

    ["ats:analyze "],

    Array(8).fill("ats:analyze")

  ]) {

    rejects(

      () => validateMetadataScopes(value),

      "INVALID_SCOPE"

    );

  }

});

Deno.test("AUTH-META-17 reject scope header injection", () => {

  for (const scope of [

    "ats:analyze\r\nX-Injected: true",

    'ats:analyze"',

    "ats:analyze\u0000",

    "ats:analyze,admin:all",

    "ats:analyze admin:all"

  ]) {

    rejects(

      () => validateMetadataScopes([scope]),

      "INVALID_SCOPE"

    );

  }

});

// ============================================================
// 07. METADATA DOCUMENT SECURITY
// ============================================================

Deno.test("AUTH-META-18 canonical metadata document", () => {

  const metadata =
    buildProtectedResourceMetadata();

  equal(
    metadata.resource,
    EXPECTED.resource
  );

  equal(
    metadata.resource_name,
    EXPECTED.resourceName
  );

  equal(
    metadata.authorization_servers.length,
    1
  );

  equal(
    metadata.authorization_servers[0],
    EXPECTED.issuer
  );

  equal(
    metadata.bearer_methods_supported.length,
    1
  );

  equal(
    metadata.bearer_methods_supported[0],
    "header"
  );

});

Deno.test("AUTH-META-19 metadata immutability", () => {

  const metadata =
    buildProtectedResourceMetadata();

  assert(
    Object.isFrozen(metadata)
  );

  assert(
    Object.isFrozen(
      metadata.authorization_servers
    )
  );

  assert(
    Object.isFrozen(
      metadata.bearer_methods_supported
    )
  );

  assert(
    Object.isFrozen(METADATA_CONFIG)
  );

});

Deno.test("AUTH-META-20 unverified capabilities not advertised", () => {

  const metadata =
    buildProtectedResourceMetadata();

  for (const field of [

    "scopes_supported",

    "jwks_uri",

    "client_id",

    "client_secret",

    "access_token",

    "refresh_token",

    "authorization_endpoint",

    "token_endpoint"

  ]) {

    equal(

      Object.hasOwn(metadata, field),

      false

    );

  }

  equal(
    Object.keys(metadata).length,
    4
  );

});

Deno.test("AUTH-META-21 validate canonical metadata", () => {

  const metadata =
    buildProtectedResourceMetadata();

  const result =
    validateProtectedResourceMetadata(
      metadata
    );

  equal(

    JSON.stringify(result),

    JSON.stringify(metadata)

  );

  assert(
    Object.isFrozen(result)
  );

});

Deno.test("AUTH-META-22 reject invalid metadata structure", () => {

  for (const value of [

    null,

    undefined,

    [],

    {},

    42,

    "metadata"

  ]) {

    rejects(

      () => validateProtectedResourceMetadata(value),

      "INVALID_METADATA"

    );

  }

});

Deno.test("AUTH-META-23 reject substituted metadata resource", () => {

  rejects(

    () => validateProtectedResourceMetadata(

      candidate({

        resource:
          "https://example.invalid/mcp"

      })

    ),

    "INVALID_RESOURCE"

  );

});

Deno.test("AUTH-META-24 reject unauthorized issuer lists", () => {

  for (const servers of [

    [],

    null,

    EXPECTED.issuer,

    ["https://example.invalid/auth"],

    [

      EXPECTED.issuer,

      "https://example.invalid/auth"

    ],

    [

      EXPECTED.issuer,

      EXPECTED.issuer

    ]

  ]) {

    rejects(

      () => validateProtectedResourceMetadata(

        candidate({

          authorization_servers: servers

        })

      ),

      "INVALID_ISSUER"

    );

  }

});

Deno.test("AUTH-META-25 reject unsafe bearer methods", () => {

  for (const methods of [

    [],

    ["query"],

    ["body"],

    ["header", "query"],

    ["header", "body"],

    ["HEADER"],

    "header",

    null

  ]) {

    rejects(

      () => validateProtectedResourceMetadata(

        candidate({

          bearer_methods_supported: methods

        })

      ),

      "INVALID_METADATA"

    );

  }

});

Deno.test("AUTH-META-26 reject unexpected metadata fields", () => {

  for (const extra of [

    {

      scopes_supported: ["admin:all"]

    },

    {

      jwks_uri:
        "https://example.invalid/jwks"

    },

    {

      client_secret:
        "synthetic-test-value"

    },

    {

      resource_name:
        "Substituted Resource"

    }

  ]) {

    rejects(

      () => validateProtectedResourceMetadata(

        candidate(extra)

      ),

      "INVALID_METADATA"

    );

  }

});

Deno.test("AUTH-META-27 reject metadata accessor properties", () => {

  const value = candidate();

  let getterExecuted = false;

  Object.defineProperty(

    value,

    "resource",

    {

      enumerable: true,

      get() {

        getterExecuted = true;

        return EXPECTED.resource;

      }

    }

  );

  rejects(

    () => validateProtectedResourceMetadata(value),

    "INVALID_METADATA"

  );

  equal(
    getterExecuted,
    false
  );

});

// ============================================================
// 08. ISOLATED HTTP METADATA HANDLER
// Request objects are local.
// No actual HTTP connections.
// ============================================================

Deno.test("AUTH-META-28 public metadata GET response", async () => {

  const response = requireResponse(

    handleMetadataRequest(
      metadataRequest()
    )

  );

  equal(response.status, 200);

  const metadata = await response.json();

  equal(
    metadata.resource,
    EXPECTED.resource
  );

  equal(
    metadata.authorization_servers[0],
    EXPECTED.issuer
  );

  equal(

    Object.hasOwn(
      metadata,
      "scopes_supported"
    ),

    false

  );

});

Deno.test("AUTH-META-29 metadata security response headers", () => {

  const response = requireResponse(

    handleMetadataRequest(
      metadataRequest()
    )

  );

  equal(

    response.headers.get("content-type"),

    "application/json"

  );

  equal(

    response.headers.get("cache-control"),

    "no-store"

  );

  equal(

    response.headers.get("x-content-type-options"),

    "nosniff"

  );

  equal(

    response.headers.get("referrer-policy"),

    "no-referrer"

  );

  equal(

    response.headers.get("x-frame-options"),

    "DENY"

  );

  equal(

    response.headers.get("set-cookie"),

    null

  );

});

Deno.test("AUTH-META-30 reject unsupported HTTP methods", async () => {

  for (const method of [

    "POST",

    "PUT",

    "PATCH",

    "DELETE",

    "OPTIONS"

  ]) {

    const response = requireResponse(

      handleMetadataRequest(

        metadataRequest(

          EXPECTED.metadataUri,

          method

        )

      )

    );

    equal(response.status, 405);

    equal(

      response.headers.get("allow"),

      "GET"

    );

    const body = await response.json();

    equal(

      body.error,

      "METHOD_NOT_ALLOWED"

    );

  }

});

Deno.test("AUTH-META-31 unrelated MCP routes preserved", () => {

  for (const url of [

    EXPECTED.resource,

    EXPECTED.issuer,

    EXPECTED.metadataUri + "/",

    "https://example.invalid/unrelated"

  ]) {

    equal(

      handleMetadataRequest(

        metadataRequest(url)

      ),

      null

    );

  }

});

Deno.test("AUTH-META-32 reject foreign metadata request host", () => {

  const foreign = new URL(
    EXPECTED.metadataUri
  );

  foreign.hostname = "example.invalid";

  const response = requireResponse(

    handleMetadataRequest(

      metadataRequest(foreign.href)

    )

  );

  equal(response.status, 400);

  equal(

    response.headers.get("location"),

    null

  );

});

Deno.test("AUTH-META-33 reject metadata query and fragment", () => {

  for (const suffix of [

    "?test=1",

    "?access_token=synthetic-value",

    "#fragment"

  ]) {

    const response = requireResponse(

      handleMetadataRequest(

        metadataRequest(

          EXPECTED.metadataUri + suffix

        )

      )

    );

    equal(response.status, 400);

  }

});

Deno.test("AUTH-META-34 reject oversized request URI", async () => {

  const response = requireResponse(

    handleMetadataRequest(

      metadataRequest(

        EXPECTED.metadataUri +

        "?value=" +

        "a".repeat(4096)

      )

    )

  );

  equal(response.status, 414);

  const body = await response.json();

  equal(

    body.error,

    "URI_TOO_LONG"

  );

});

// ============================================================
// 09. WWW-AUTHENTICATE SECURITY
// ============================================================

Deno.test("AUTH-META-35 missing token challenge", () => {

  const challenge =
    buildBearerChallenge(
      "missing_token"
    );

  equal(challenge.status, 401);

  equal(

    challenge.header,

    `Bearer resource_metadata="${EXPECTED.metadataUri}"`

  );

  assert(

    !challenge.header.includes(
      'error='
    )

  );

  assert(
    Object.isFrozen(challenge)
  );

});

Deno.test("AUTH-META-36 invalid token challenge", () => {

  const challenge =
    buildBearerChallenge(
      "invalid_token"
    );

  equal(challenge.status, 401);

  equal(

    challenge.header,

    `Bearer resource_metadata="${EXPECTED.metadataUri}", error="invalid_token"`

  );

});

Deno.test("AUTH-META-37 insufficient scope challenge", () => {

  const challenge =
    buildBearerChallenge(

      "insufficient_scope",

      [

        "ats:analyze",

        "skills:analyze"

      ]

    );

  equal(challenge.status, 403);

  equal(

    challenge.header,

    `Bearer resource_metadata="${EXPECTED.metadataUri}", error="insufficient_scope", scope="ats:analyze skills:analyze"`

  );

});

// ============================================================
// AUTH-META-38
// V1.0.1 Type Safety Fix
// Explicit unknown bridge for intentionally invalid test data.
// Runtime rejection remains mandatory.
// ============================================================

Deno.test("AUTH-META-38 reject unsafe challenge inputs", () => {

  rejects(

    () => buildBearerChallenge(

      "unknown" as BearerChallengeKind

    ),

    "INVALID_CHALLENGE"

  );

  rejects(

    () => buildBearerChallenge(

      "insufficient_scope"

    ),

    "INVALID_SCOPE"

  );

  rejects(

    () => buildBearerChallenge(

      "insufficient_scope",

      []

    ),

    "INVALID_SCOPE"

  );

  rejects(

    () => buildBearerChallenge(

      "invalid_token",

      [

        "ats:analyze\r\nX-Injected: true"

      ] as unknown as WorknelyScope[]

    ),

    "INVALID_SCOPE"

  );

  rejects(

    () => buildBearerChallenge(

      "insufficient_scope",

      [

        "ats:analyze",

        "ats:analyze"

      ]

    ),

    "DUPLICATE_SCOPE"

  );

});

Deno.test("AUTH-META-39 authentication error HTTP responses", async () => {

  const cases: ReadonlyArray<{

    kind: BearerChallengeKind;

    status: number;

    error: string;

    scopes?: readonly WorknelyScope[];

  }> = [

    {

      kind: "missing_token",

      status: 401,

      error: "AUTHENTICATION_REQUIRED"

    },

    {

      kind: "invalid_token",

      status: 401,

      error: "INVALID_TOKEN"

    },

    {

      kind: "insufficient_scope",

      status: 403,

      error: "INSUFFICIENT_SCOPE",

      scopes: ["ats:analyze"]

    }

  ];

  for (const item of cases) {

    const response =
      createBearerChallengeResponse(

        item.kind,

        item.scopes

      );

    equal(

      response.status,

      item.status

    );

    equal(

      response.headers.get(
        "www-authenticate"
      ),

      buildBearerChallenge(

        item.kind,

        item.scopes

      ).header

    );

    equal(

      response.headers.get(
        "cache-control"
      ),

      "no-store"

    );

    equal(

      response.headers.get(
        "set-cookie"
      ),

      null

    );

    const body = await response.json();

    equal(
      body.error,
      item.error
    );

  }

});

// ============================================================
// 10. FAIL-CLOSED MODULE STATUS
// ============================================================

Deno.test("AUTH-META-40 production access remains disabled", () => {

  const status =
    getSafeMetadataStatus();

  equal(

    status.metadataCandidateImplemented,

    true

  );

  equal(

    status.metadataRoutePublished,

    false

  );

  equal(

    status.metadataRuntimeIntegrated,

    false

  );

  equal(

    status.scopesAdvertised,

    false

  );

  equal(

    status.providerResourceBindingVerified,

    false

  );

  equal(

    status.runtimeAuthenticationImplemented,

    false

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

  assert(
    Object.isFrozen(status)
  );

  const synthetic =
    "synthetic-sensitive-metadata-value";

  let caught = false;

  try {

    validateResourceIdentifier(
      synthetic
    );

  } catch (error) {

    assert(
      error instanceof AuthMetadataError
    );

    assert(

      !error.message.includes(
        synthetic
      )

    );

    caught = true;

  }

  assert(caught);

});

// ============================================================
// END - PROTECTED RESOURCE METADATA SECURITY TESTS
// Version: 1.0.1
// Remediation: 10.6.2.5.1.9.2.3.3.1
// Expected inventory: AUTH-META-01 through AUTH-META-40
// All 40 tests preserved.
// TS2352 negative test conversion corrected.
// Runtime security assertions preserved.
// No external network requests.
// No environment access.
// No token issuance.
// No database access.
// No Supabase configuration changes.
// No production deployment.
// ============================================================
