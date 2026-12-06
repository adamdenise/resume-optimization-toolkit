
// ============================================================
// WORKNELY MCP PROVIDER TOKEN PROFILE SECURITY TESTS
// Component: Provider Security Contract Validation
// Version: 1.0.0
// Historical Security Baseline: 360
// New Security Tests: 40
// Intermediate Cumulative Target: 400
// Runtime: Deno / TypeScript
// Architecture: Isolated Offline Security Validation
// External Dependencies: None
// Production Authorization: NOT GRANTED
// ============================================================

import {
  assessProviderTokenProfile,
  getSafeProviderTokenProfileStatus,
  PROVIDER_TOKEN_PROFILE_VERSION,
  PROVIDER_TOKEN_CONTRACT,
  PROVIDER_SECURITY_BASELINE,
  PROVIDER_COMPATIBILITY_GAPS,
  PROVIDER_DOCUMENTATION
} from "./provider-token-profile.ts";

import type {
  ProviderProfileDeclaration,
  ProviderProfileAssessment,
  ProviderProfileIssue
} from "./provider-token-profile.ts";

import {
  TRUST_ANCHORS,
  PLANNED_SCOPES
} from "../mcp-auth-foundation/auth-config.ts";

import {
  JWT_SECURITY_LIMITS
} from "../mcp-auth-jwt/jwt-validator.ts";

// ============================================================
// 01. TEST SUITE IDENTIFICATION
// ============================================================

const TEST_SUITE_VERSION = "1.0.0";

const EXPECTED_TEST_COUNT = 40;

const HISTORICAL_BASELINE = 360;

const CUMULATIVE_TARGET = 400;

// ============================================================
// 02. LOCAL ASSERTION UTILITIES
// No external test dependencies.
// ============================================================

function assert(

  condition: unknown,

  message = "Assertion failed"

): asserts condition {

  if (!condition) {

    throw new Error(message);

  }

}

function assertEquals(

  actual: unknown,

  expected: unknown,

  message = "Unexpected assertion result"

): void {

  if (!Object.is(actual, expected)) {

    throw new Error(message);

  }

}

function assertArrayEquals(

  actual: readonly unknown[],

  expected: readonly unknown[]

): void {

  assertEquals(

    actual.length,

    expected.length,

    "Unexpected array length"

  );

  for (

    let index = 0;

    index < expected.length;

    index++

  ) {

    assertEquals(

      actual[index],

      expected[index],

      "Unexpected array member"

    );

  }

}

// ============================================================
// 03. SYNTHETIC PROVIDER PROFILE FIXTURE
// No real credentials or provider-issued tokens.
// ============================================================

function createValidProfile(

  overrides: Partial<ProviderProfileDeclaration> = {}

): ProviderProfileDeclaration {

  return {

    provider: "supabase-auth",

    issuer: TRUST_ANCHORS.issuer,

    audience: TRUST_ANCHORS.resource,

    jwksUri: TRUST_ANCHORS.jwksUri,

    algorithm: "ES256",

    curve: "P-256",

    tokenType: "at+jwt",

    claims: [

      "iss",

      "aud",

      "sub",

      "client_id",

      "jti",

      "iat",

      "exp",

      "scope",

      "role",

      "session_id",

      "is_anonymous"

    ],

    scopes: [...PLANNED_SCOPES],

    maxTokenLifetimeSeconds: 3600,

    clientAllowlistEnforced: true,

    resourceAudienceEnforced: true,

    asymmetricSigningEnforced: true,

    nonAnonymousUsersEnforced: true,

    roleRestrictionEnforced: true,

    userMetadataAuthorization: false,

    wildcardScopesAllowed: false,

    tokenPassthroughAllowed: false,

    ...overrides

  };

}

// ============================================================
// 04. PRODUCTION RESTRICTION ASSERTIONS
// Contract satisfaction must never grant authentication.
// ============================================================

function assertProductionRestrictions(

  result: ProviderProfileAssessment

): void {

  assertEquals(

    result.assessmentMode,

    "OFFLINE_DECLARATION_ONLY"

  );

  assertEquals(result.liveProviderVerified, false);

  assertEquals(result.signatureVerified, false);

  assertEquals(result.claimsVerified, false);

  assertEquals(result.authenticated, false);

  assertEquals(result.authorizationGranted, false);

  assertEquals(

    result.runtimeAuthenticationIntegrated,

    false

  );

  assertEquals(result.protectedToolsEnabled, false);

  assertEquals(result.accountAccessEnabled, false);

  assertEquals(

    result.administrativeAccessEnabled,

    false

  );

  assertEquals(result.tokenIssuanceEnabled, false);

  assertEquals(

    result.productionAuthorizationGranted,

    false

  );

  assertEquals(result.deploymentAuthorized, false);

  assert(Object.isFrozen(result));

  assert(Object.isFrozen(result.issues));

}

// ============================================================
// 05. ACCEPTANCE AND REJECTION HELPERS
// ============================================================

function assertAccepted(

  input: unknown

): ProviderProfileAssessment {

  const result =

    assessProviderTokenProfile(input);

  assertEquals(

    result.status,

    "CONTRACT_SATISFIED"

  );

  assertEquals(result.contractSatisfied, true);

  assertEquals(result.issues.length, 0);

  assertEquals(

    result.version,

    PROVIDER_TOKEN_PROFILE_VERSION

  );

  assertProductionRestrictions(result);

  return result;

}

function assertRejected(

  input: unknown,

  expectedIssue: ProviderProfileIssue

): ProviderProfileAssessment {

  const result =

    assessProviderTokenProfile(input);

  assertEquals(

    result.status,

    "CONTRACT_REJECTED"

  );

  assertEquals(result.contractSatisfied, false);

  assert(

    result.issues.includes(expectedIssue),

    `Missing expected issue: ${expectedIssue}`

  );

  assertProductionRestrictions(result);

  return result;

}

// ============================================================
// 06. CONTRACT INTEGRITY TESTS
// ============================================================

Deno.test(

  "PTP-01: module version and baseline integrity",

  () => {

    assertEquals(TEST_SUITE_VERSION, "1.0.0");

    assertEquals(

      PROVIDER_TOKEN_PROFILE_VERSION,

      "1.0.0"

    );

    assertEquals(

      PROVIDER_SECURITY_BASELINE,

      HISTORICAL_BASELINE

    );

    assertEquals(

      HISTORICAL_BASELINE + EXPECTED_TEST_COUNT,

      CUMULATIVE_TARGET

    );

  }

);

Deno.test(

  "PTP-02: approved trust anchors remain unchanged",

  () => {

    assertEquals(

      PROVIDER_TOKEN_CONTRACT.issuer,

      TRUST_ANCHORS.issuer

    );

    assertEquals(

      PROVIDER_TOKEN_CONTRACT.audience,

      TRUST_ANCHORS.resource

    );

    assertEquals(

      PROVIDER_TOKEN_CONTRACT.resource,

      TRUST_ANCHORS.resource

    );

    assertEquals(

      PROVIDER_TOKEN_CONTRACT.jwksUri,

      TRUST_ANCHORS.jwksUri

    );

    assertEquals(

      PROVIDER_TOKEN_CONTRACT.algorithm,

      "ES256"

    );

    assertEquals(

      PROVIDER_TOKEN_CONTRACT.curve,

      "P-256"

    );

  }

);

Deno.test(

  "PTP-03: scope and token type registries preserved",

  () => {

    assertArrayEquals(

      PROVIDER_TOKEN_CONTRACT.approvedScopes,

      PLANNED_SCOPES

    );

    assertEquals(PLANNED_SCOPES.length, 7);

    assertArrayEquals(

      PROVIDER_TOKEN_CONTRACT.acceptedTokenTypes,

      JWT_SECURITY_LIMITS.acceptedTokenTypes

    );

    assert(Object.isFrozen(PROVIDER_TOKEN_CONTRACT));

    assert(

      Object.isFrozen(

        PROVIDER_TOKEN_CONTRACT.approvedScopes

      )

    );

    assert(

      Object.isFrozen(

        PROVIDER_TOKEN_CONTRACT.acceptedTokenTypes

      )

    );

  }

);

Deno.test(

  "PTP-04: required claim inventory is complete",

  () => {

    assertArrayEquals(

      PROVIDER_TOKEN_CONTRACT.requiredClaims,

      [

        "iss",

        "aud",

        "sub",

        "client_id",

        "jti",

        "iat",

        "exp",

        "scope"

      ]

    );

    assertArrayEquals(

      PROVIDER_TOKEN_CONTRACT.additionalProviderClaims,

      [

        "role",

        "session_id",

        "is_anonymous"

      ]

    );

    assertEquals(

      PROVIDER_TOKEN_CONTRACT.requiredRole,

      "authenticated"

    );

    assert(

      Object.isFrozen(

        PROVIDER_TOKEN_CONTRACT.requiredClaims

      )

    );

    assert(

      Object.isFrozen(

        PROVIDER_TOKEN_CONTRACT.additionalProviderClaims

      )

    );

  }

);

// ============================================================
// 07. VALID OFFLINE PROFILE TESTS
// ============================================================

Deno.test(

  "PTP-05: valid synthetic profile satisfies contract",

  () => {

    assertAccepted(createValidProfile());

  }

);

Deno.test(

  "PTP-06: alternate approved access token type",

  () => {

    assertAccepted(

      createValidProfile({

        tokenType: "application/at+jwt"

      })

    );

  }

);

Deno.test(

  "PTP-07: approved least privilege scope subset",

  () => {

    assertAccepted(

      createValidProfile({

        scopes: ["ats:analyze"]

      })

    );

  }

);

Deno.test(

  "PTP-08: valid token lifetime boundaries",

  () => {

    for (const lifetime of [60, 300, 1800, 3600]) {

      assertAccepted(

        createValidProfile({

          maxTokenLifetimeSeconds: lifetime

        })

      );

    }

  }

);

// ============================================================
// 08. TRUST ANCHOR AND PROVIDER REJECTION TESTS
// ============================================================

Deno.test(

  "PTP-09: unapproved provider rejected",

  () => {

    for (

      const provider of [

        "unknown-provider",

        "Supabase-auth",

        "",

        "supabase-auth "

      ]

    ) {

      assertRejected(

        createValidProfile({ provider }),

        "INVALID_PROVIDER"

      );

    }

  }

);

Deno.test(

  "PTP-10: issuer substitution rejected",

  () => {

    for (

      const issuer of [

        "https://example.invalid/auth/v1",

        TRUST_ANCHORS.issuer + "/",

        TRUST_ANCHORS.issuer + "?redirect=1",

        ""

      ]

    ) {

      assertRejected(

        createValidProfile({ issuer }),

        "INVALID_ISSUER"

      );

    }

  }

);

Deno.test(

  "PTP-11: default Supabase audience rejected",

  () => {

    assertRejected(

      createValidProfile({

        audience: "authenticated"

      }),

      "INVALID_AUDIENCE"

    );

  }

);

Deno.test(

  "PTP-12: foreign and ambiguous audiences rejected",

  () => {

    for (

      const audience of [

        "https://example.invalid/resource",

        TRUST_ANCHORS.resource + "/",

        "*",

        ""

      ]

    ) {

      assertRejected(

        createValidProfile({ audience }),

        "INVALID_AUDIENCE"

      );

    }

    assertRejected(

      {

        ...createValidProfile(),

        audience: [

          TRUST_ANCHORS.resource,

          "authenticated"

        ]

      },

      "INVALID_AUDIENCE"

    );

  }

);

Deno.test(

  "PTP-13: untrusted JWKS endpoints rejected",

  () => {

    for (

      const jwksUri of [

        "https://example.invalid/jwks.json",

        TRUST_ANCHORS.jwksUri + "?key=1",

        TRUST_ANCHORS.jwksUri + "/",

        "http://localhost/jwks.json",

        ""

      ]

    ) {

      assertRejected(

        createValidProfile({ jwksUri }),

        "INVALID_JWKS_URI"

      );

    }

  }

);

// ============================================================
// 09. CRYPTOGRAPHIC PROFILE REJECTION TESTS
// These validate declarations, not actual signatures.
// ============================================================

Deno.test(

  "PTP-14: symmetric and unsupported algorithms rejected",

  () => {

    for (

      const algorithm of [

        "none",

        "HS256",

        "HS384",

        "HS512",

        "RS256",

        "ES384",

        "EdDSA",

        "es256",

        ""

      ]

    ) {

      assertRejected(

        createValidProfile({ algorithm }),

        "INVALID_ALGORITHM"

      );

    }

  }

);

Deno.test(

  "PTP-15: unapproved elliptic curves rejected",

  () => {

    for (

      const curve of [

        "P-384",

        "P-521",

        "secp256k1",

        "Ed25519",

        "p-256",

        ""

      ]

    ) {

      assertRejected(

        createValidProfile({ curve }),

        "INVALID_CURVE"

      );

    }

  }

);

Deno.test(

  "PTP-16: generic JWT and ID token types rejected",

  () => {

    for (

      const tokenType of [

        "JWT",

        "jwt",

        "id+jwt",

        "application/id+jwt",

        "Bearer",

        "AT+JWT",

        "at+jwt ",

        ""

      ]

    ) {

      assertRejected(

        createValidProfile({ tokenType }),

        "INVALID_TOKEN_TYPE"

      );

    }

  }

);

// ============================================================
// 10. CLAIM INVENTORY SECURITY TESTS
// ============================================================

Deno.test(

  "PTP-17: every mandatory JWT claim is required",

  () => {

    for (

      const requiredClaim of

        PROVIDER_TOKEN_CONTRACT.requiredClaims

    ) {

      const profile = createValidProfile();

      assertRejected(

        {

          ...profile,

          claims: profile.claims.filter(

            claim => claim !== requiredClaim

          )

        },

        "MISSING_REQUIRED_CLAIM"

      );

    }

  }

);

Deno.test(

  "PTP-18: every additional provider claim is required",

  () => {

    for (

      const requiredClaim of

        PROVIDER_TOKEN_CONTRACT.additionalProviderClaims

    ) {

      const profile = createValidProfile();

      assertRejected(

        {

          ...profile,

          claims: profile.claims.filter(

            claim => claim !== requiredClaim

          )

        },

        "MISSING_REQUIRED_CLAIM"

      );

    }

  }

);

Deno.test(

  "PTP-19: duplicate claim declarations rejected",

  () => {

    const profile = createValidProfile();

    assertRejected(

      {

        ...profile,

        claims: [

          ...profile.claims,

          "iss"

        ]

      },

      "INVALID_CLAIM_INVENTORY"

    );

  }

);

Deno.test(

  "PTP-20: malformed claim inventories rejected",

  () => {

    const profile = createValidProfile();

    const malformed: unknown[] = [

      null,

      undefined,

      "iss aud sub",

      {},

      [],

      [123],

      [""],

      ["invalid claim"],

      ["iss\n"],

      ["a".repeat(129)]

    ];

    for (const claims of malformed) {

      assertRejected(

        { ...profile, claims },

        "INVALID_CLAIM_INVENTORY"

      );

    }

  }

);

Deno.test(

  "PTP-21: oversized and sparse claim inventories rejected",

  () => {

    assertRejected(

      {

        ...createValidProfile(),

        claims: Array.from(

          { length: 65 },

          (_, index) => `claim_${index}`

        )

      },

      "INVALID_CLAIM_INVENTORY"

    );

    assertRejected(

      {

        ...createValidProfile(),

        claims: new Array(11)

      },

      "INVALID_CLAIM_INVENTORY"

    );

  }

);

// ============================================================
// 11. SCOPE INVENTORY SECURITY TESTS
// ============================================================

Deno.test(

  "PTP-22: unapproved scopes rejected",

  () => {

    for (

      const scope of [

        "admin:all",

        "account:delete",

        "openid",

        "profile",

        "email",

        "ATS:ANALYZE"

      ]

    ) {

      assertRejected(

        createValidProfile({

          scopes: [scope]

        }),

        "UNAPPROVED_SCOPE"

      );

    }

  }

);

Deno.test(

  "PTP-23: wildcard scopes rejected",

  () => {

    for (

      const scope of [

        "*",

        "ats:*",

        "admin:*",

        "*:*"

      ]

    ) {

      assertRejected(

        createValidProfile({

          scopes: [scope]

        }),

        "INVALID_SCOPE_INVENTORY"

      );

    }

  }

);

Deno.test(

  "PTP-24: duplicate scopes rejected",

  () => {

    assertRejected(

      createValidProfile({

        scopes: [

          "ats:analyze",

          "ats:analyze"

        ]

      }),

      "INVALID_SCOPE_INVENTORY"

    );

  }

);

Deno.test(

  "PTP-25: malformed and oversized scope inventories rejected",

  () => {

    const malformed: unknown[] = [

      null,

      undefined,

      "ats:analyze",

      {},

      [],

      [false],

      [""],

      ["ats:analyze "],

      ["ats:analyze\n"],

      ["a".repeat(129)],

      new Array(2),

      Array.from(

        { length: 8 },

        (_, index) => `scope:${index}`

      )

    ];

    for (const scopes of malformed) {

      assertRejected(

        {

          ...createValidProfile(),

          scopes

        },

        "INVALID_SCOPE_INVENTORY"

      );

    }

  }

);

// ============================================================
// 12. TOKEN LIFETIME SECURITY TESTS
// ============================================================

Deno.test(

  "PTP-26: invalid token lifetime values rejected",

  () => {

    const malformed: unknown[] = [

      -1,

      0,

      59,

      60.5,

      3601,

      86400,

      NaN,

      Infinity,

      -Infinity,

      Number.MAX_SAFE_INTEGER + 1,

      "3600",

      null,

      undefined,

      true

    ];

    for (

      const maxTokenLifetimeSeconds of malformed

    ) {

      assertRejected(

        {

          ...createValidProfile(),

          maxTokenLifetimeSeconds

        },

        "INVALID_TOKEN_LIFETIME"

      );

    }

  }

);

// ============================================================
// 13. MANDATORY SECURITY POLICY TESTS
// ============================================================

Deno.test(

  "PTP-27: registered client allowlist is mandatory",

  () => {

    assertRejected(

      createValidProfile({

        clientAllowlistEnforced: false

      }),

      "CLIENT_ALLOWLIST_NOT_ENFORCED"

    );

  }

);

Deno.test(

  "PTP-28: resource audience enforcement is mandatory",

  () => {

    assertRejected(

      createValidProfile({

        resourceAudienceEnforced: false

      }),

      "RESOURCE_AUDIENCE_NOT_ENFORCED"

    );

  }

);

Deno.test(

  "PTP-29: asymmetric signing enforcement is mandatory",

  () => {

    assertRejected(

      createValidProfile({

        asymmetricSigningEnforced: false

      }),

      "ASYMMETRIC_SIGNING_NOT_ENFORCED"

    );

  }

);

Deno.test(

  "PTP-30: anonymous users cannot satisfy policy",

  () => {

    assertRejected(

      createValidProfile({

        nonAnonymousUsersEnforced: false

      }),

      "NON_ANONYMOUS_POLICY_NOT_ENFORCED"

    );

  }

);

Deno.test(

  "PTP-31: provider role restriction is mandatory",

  () => {

    assertRejected(

      createValidProfile({

        roleRestrictionEnforced: false

      }),

      "ROLE_RESTRICTION_NOT_ENFORCED"

    );

  }

);

Deno.test(

  "PTP-32: user metadata authorization prohibited",

  () => {

    assertRejected(

      createValidProfile({

        userMetadataAuthorization: true

      }),

      "USER_METADATA_AUTHORIZATION_ALLOWED"

    );

  }

);

Deno.test(

  "PTP-33: wildcard scope policy prohibited",

  () => {

    assertRejected(

      createValidProfile({

        wildcardScopesAllowed: true

      }),

      "WILDCARD_SCOPES_ALLOWED"

    );

  }

);

Deno.test(

  "PTP-34: token passthrough policy prohibited",

  () => {

    assertRejected(

      createValidProfile({

        tokenPassthroughAllowed: true

      }),

      "TOKEN_PASSTHROUGH_ALLOWED"

    );

  }

);

// ============================================================
// 14. MALFORMED INPUT AND MANIPULATION TESTS
// ============================================================

Deno.test(

  "PTP-35: non-object and incomplete profiles rejected",

  () => {

    for (

      const input of [

        null,

        undefined,

        false,

        123,

        "provider",

        [],

        {},

        new Date(0),

        () => createValidProfile()

      ]

    ) {

      assertRejected(

        input,

        "INVALID_PROFILE"

      );

    }

    const profile: Record<string, unknown> = {

      ...createValidProfile()

    };

    delete profile.issuer;

    assertRejected(

      profile,

      "INVALID_PROFILE"

    );

  }

);

Deno.test(

  "PTP-36: unexpected fields and forged grants rejected",

  () => {

    for (

      const field of [

        "authenticated",

        "signatureVerified",

        "authorizationGranted",

        "productionAuthorizationGranted",

        "deploymentAuthorized",

        "protectedToolsEnabled"

      ]

    ) {

      assertRejected(

        {

          ...createValidProfile(),

          [field]: true

        },

        "INVALID_PROFILE"

      );

    }

    assertRejected(

      {

        ...createValidProfile(),

        [Symbol("unexpected")]: true

      },

      "INVALID_PROFILE"

    );

  }

);

Deno.test(

  "PTP-37: inherited properties and accessors rejected",

  () => {

    const inherited = Object.create(

      createValidProfile()

    );

    assertRejected(

      inherited,

      "INVALID_PROFILE"

    );

    let getterExecuted = false;

    const accessorProfile = {

      ...createValidProfile()

    };

    Object.defineProperty(

      accessorProfile,

      "issuer",

      {

        enumerable: true,

        configurable: true,

        get() {

          getterExecuted = true;

          return TRUST_ANCHORS.issuer;

        }

      }

    );

    assertRejected(

      accessorProfile,

      "INVALID_PROFILE"

    );

    assertEquals(getterExecuted, false);

    const claims = [

      ...createValidProfile().claims

    ];

    Object.defineProperty(

      claims,

      "0",

      {

        enumerable: true,

        configurable: true,

        get() {

          getterExecuted = true;

          return "iss";

        }

      }

    );

    assertRejected(

      {

        ...createValidProfile(),

        claims

      },

      "INVALID_CLAIM_INVENTORY"

    );

    assertEquals(getterExecuted, false);

  }

);

Deno.test(

  "PTP-38: exceptional input fails closed",

  () => {

    const marker =

      "SYNTHETIC_PRIVATE_ERROR_MARKER";

    const hostileProfile = new Proxy(

      createValidProfile(),

      {

        getPrototypeOf() {

          throw new Error(marker);

        }

      }

    );

    const result = assertRejected(

      hostileProfile,

      "ASSESSMENT_FAILED"

    );

    assert(

      !JSON.stringify(result).includes(marker),

      "Raw error information leaked"

    );

    const invalidBooleanProfile = {

      ...createValidProfile(),

      clientAllowlistEnforced: "true",

      resourceAudienceEnforced: 1,

      asymmetricSigningEnforced: null,

      userMetadataAuthorization: "false",

      wildcardScopesAllowed: 0,

      tokenPassthroughAllowed: undefined

    };

    const booleanResult = assertRejected(

      invalidBooleanProfile,

      "CLIENT_ALLOWLIST_NOT_ENFORCED"

    );

    for (

      const issue of [

        "RESOURCE_AUDIENCE_NOT_ENFORCED",

        "ASYMMETRIC_SIGNING_NOT_ENFORCED",

        "USER_METADATA_AUTHORIZATION_ALLOWED",

        "WILDCARD_SCOPES_ALLOWED",

        "TOKEN_PASSTHROUGH_ALLOWED"

      ] as const

    ) {

      assert(booleanResult.issues.includes(issue));

    }

  }

);

// ============================================================
// 15. EVIDENCE AND PRODUCTION SAFETY TESTS
// ============================================================

Deno.test(

  "PTP-39: all compatibility gaps remain unverified",

  () => {

    assertEquals(

      PROVIDER_COMPATIBILITY_GAPS.length,

      8

    );

    assert(

      Object.isFrozen(

        PROVIDER_COMPATIBILITY_GAPS

      )

    );

    const identifiers = new Set<string>();

    for (

      const gap of PROVIDER_COMPATIBILITY_GAPS

    ) {

      assertEquals(

        gap.verificationRequired,

        true

      );

      assertEquals(gap.resolved, false);

      assert(Object.isFrozen(gap));

      assert(!identifiers.has(gap.id));

      identifiers.add(gap.id);

    }

    assertEquals(identifiers.size, 8);

    assertEquals(

      PROVIDER_DOCUMENTATION.documentationOnly,

      true

    );

    assertEquals(

      PROVIDER_DOCUMENTATION.liveProviderVerified,

      false

    );

    assert(Object.isFrozen(PROVIDER_DOCUMENTATION));

  }

);

Deno.test(

  "PTP-40: production safety and immutable sanitized results",

  () => {

    const valid = assertAccepted(

      createValidProfile()

    );

    const marker =

      "SYNTHETIC_SENSITIVE_VALUE";

    const invalid = assertRejected(

      createValidProfile({

        issuer: marker,

        audience: marker,

        jwksUri: marker

      }),

      "INVALID_ISSUER"

    );

    assert(

      invalid.issues.includes(

        "INVALID_AUDIENCE"

      )

    );

    assert(

      invalid.issues.includes(

        "INVALID_JWKS_URI"

      )

    );

    assertEquals(

      new Set(invalid.issues).size,

      invalid.issues.length

    );

    assert(

      !JSON.stringify(invalid).includes(marker)

    );

    assertProductionRestrictions(valid);

    assertProductionRestrictions(invalid);

    const status =

      getSafeProviderTokenProfileStatus();

    assert(Object.isFrozen(status));

    assertEquals(

      status.historicalSecurityBaseline,

      360

    );

    assertEquals(

      status.profileContractImplemented,

      true

    );

    assertEquals(

      status.offlineAssessmentImplemented,

      true

    );

    assertEquals(

      status.compatibilityGapCount,

      8

    );

    assertEquals(

      status.compatibilityGapsResolved,

      0

    );

    assertEquals(

      status.liveProviderVerified,

      false

    );

    assertEquals(

      status.cryptographicVerificationPerformed,

      false

    );

    assertEquals(status.tokenClaimsVerified, false);

    assertEquals(status.authenticationGranted, false);

    assertEquals(status.authorizationGranted, false);

    assertEquals(

      status.runtimeAuthenticationIntegrated,

      false

    );

    assertEquals(status.protectedToolsEnabled, false);

    assertEquals(status.accountAccessEnabled, false);

    assertEquals(

      status.administrativeAccessEnabled,

      false

    );

    assertEquals(status.tokenIssuanceEnabled, false);

    assertEquals(

      status.productionAuthorizationGranted,

      false

    );

    assertEquals(status.deploymentAuthorized, false);

    assertEquals(

      PROVIDER_TOKEN_CONTRACT.allowIdTokens,

      false

    );

    assertEquals(

      PROVIDER_TOKEN_CONTRACT.allowSymmetricAlgorithms,

      false

    );

    assertEquals(

      PROVIDER_TOKEN_CONTRACT.allowDefaultAudience,

      false

    );

    assertEquals(

      PROVIDER_TOKEN_CONTRACT.allowWildcardScopes,

      false

    );

    assertEquals(

      PROVIDER_TOKEN_CONTRACT.allowRoleBasedScopeBypass,

      false

    );

    assertEquals(

      PROVIDER_TOKEN_CONTRACT.allowTokenPassthrough,

      false

    );

    assertEquals(

      PROVIDER_TOKEN_CONTRACT.allowUserMetadataAuthorization,

      false

    );

  }

);

// ============================================================
// END - PROVIDER TOKEN PROFILE SECURITY TESTS V1.0.0
//
// Exact test inventory: PTP-01 through PTP-40.
//
// Historical baseline: 360 controls.
// New test inventory: 40.
// Intermediate cumulative target: 400.
//
// Synthetic declarations only.
// No real access tokens.
// No credentials.
// No network permissions.
// No environment permissions.
// No database access.
// No provider configuration changes.
// No runtime authentication integration.
// No protected tool execution.
// No production deployment.
//
// Production Authorization: NOT GRANTED
// ============================================================
