
// ============================================================
// WORKNELY MCP PROVIDER COMPATIBILITY SECURITY TESTS
// Component: Provider Compatibility Policy Validation
// Version: 1.0.0
// Historical Security Baseline: 360
// Pending Provider Profile Tests: 40
// New Compatibility Security Tests: 40
// Cumulative Security Target: 440
// Runtime: Deno / TypeScript
// Architecture: Isolated Offline Security Validation
// External Test Dependencies: None
// Production Authorization: NOT GRANTED
// ============================================================

import {
  assessProviderCompatibility,
  getProviderVerificationRequirements,
  getSafeProviderCompatibilityStatus,
  PROVIDER_COMPATIBILITY_VERSION,
  PROVIDER_COMPATIBILITY_COMPONENT,
  PROVIDER_COMPATIBILITY_BASELINE,
  PROVIDER_COMPATIBILITY_POLICY,
  LIVE_VERIFICATION_REQUIREMENTS,
  PENDING_PROVIDER_PROFILE_TESTS,
  PROVIDER_PROFILE_INTERMEDIATE_TARGET
} from "./provider-compatibility.ts";

import type {
  ProviderCompatibilityAssessment,
  ProviderCompatibilityReason
} from "./provider-compatibility.ts";

import {
  assessProviderTokenProfile,
  PROVIDER_TOKEN_PROFILE_VERSION,
  PROVIDER_TOKEN_CONTRACT,
  PROVIDER_COMPATIBILITY_GAPS,
  PROVIDER_SECURITY_BASELINE
} from "./provider-token-profile.ts";

import type {
  ProviderProfileDeclaration,
  ProviderProfileIssue
} from "./provider-token-profile.ts";

import {
  TRUST_ANCHORS,
  PLANNED_SCOPES
} from "../mcp-auth-foundation/auth-config.ts";

// ============================================================
// 01. TEST SUITE IDENTIFICATION
// ============================================================

const TEST_SUITE_VERSION = "1.0.0";

const HISTORICAL_BASELINE = 360;

const PROFILE_TEST_COUNT = 40;

const COMPATIBILITY_TEST_COUNT = 40;

const CUMULATIVE_TARGET = 440;

// ============================================================
// 02. LOCAL ASSERTION UTILITIES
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
//
// No credentials or real provider tokens.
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
// 04. EXPECTED SECURITY INVENTORIES
// ============================================================

const EXPECTED_GAP_IDS = Object.freeze([

  "PROFILE-GAP-01",
  "PROFILE-GAP-02",
  "PROFILE-GAP-03",
  "PROFILE-GAP-04",
  "PROFILE-GAP-05",
  "PROFILE-GAP-06",
  "PROFILE-GAP-07",
  "PROFILE-GAP-08"

] as const);

const EXPECTED_VERIFICATION_REASONS =
  Object.freeze([

    "LIVE_PROVIDER_EVIDENCE_REQUIRED",

    "CRYPTOGRAPHIC_VERIFICATION_REQUIRED",

    "TOKEN_CLAIMS_VERIFICATION_REQUIRED",

    "CLIENT_POLICY_VERIFICATION_REQUIRED",

    "SCOPE_POLICY_VERIFICATION_REQUIRED",

    "SECURITY_REVIEW_REQUIRED"

  ] as const satisfies readonly ProviderCompatibilityReason[]);

const RESULT_FALSE_FLAGS = Object.freeze([

  "liveProviderVerified",

  "providerCompatibilityConfirmed",

  "providerIdentityVerified",

  "signatureVerified",

  "tokenClaimsVerified",

  "clientPolicyVerified",

  "scopePolicyVerified",

  "securityReviewCompleted",

  "authenticated",

  "authorizationGranted",

  "runtimeAuthenticationIntegrated",

  "protectedToolsEnabled",

  "accountAccessEnabled",

  "administrativeAccessEnabled",

  "tokenIssuanceEnabled",

  "productionAuthorizationGranted",

  "deploymentAuthorized"

] as const);

const REQUIRED_POLICY_FLAGS = Object.freeze([

  "requireProfileContract",

  "requireLiveProviderVerification",

  "requireCryptographicVerification",

  "requireVerifiedTokenClaims",

  "requireTrustedIssuer",

  "requireResourceAudience",

  "requireRegisteredClient",

  "requireApprovedSigningKey",

  "requireExplicitAccessTokenType",

  "requireVerifiedScopes",

  "requireNonAnonymousUser",

  "requireRoleRestriction",

  "requireExpirationValidation",

  "requireIndependentSecurityReview",

  "failClosed"

] as const);

const PROHIBITED_POLICY_FLAGS = Object.freeze([

  "allowSelfDeclaredEvidence",

  "allowCallerSuppliedAssessment",

  "allowUnverifiedCompatibility",

  "allowPartialCompatibility",

  "allowFallbackAuthentication",

  "allowDefaultAudience",

  "allowSymmetricAlgorithms",

  "allowWildcardScopes",

  "allowTokenPassthrough",

  "allowUserMetadataAuthorization",

  "allowProductionOverride",

  "productionAuthorizationGranted",

  "deploymentAuthorized"

] as const);

// ============================================================
// 05. COMMON SECURITY ASSERTIONS
// ============================================================

function assertSecurityRestrictions(
  result: ProviderCompatibilityAssessment
): void {

  assertEquals(
    result.version,
    PROVIDER_COMPATIBILITY_VERSION
  );

  assertEquals(
    result.profileVersion,
    PROVIDER_TOKEN_PROFILE_VERSION
  );

  assertEquals(
    result.assessmentMode,
    "OFFLINE_DECLARATION_ONLY"
  );

  assertEquals(
    result.liveVerificationRequired,
    true
  );

  assertEquals(
    result.compatibilityGapCount,
    8
  );

  assertEquals(
    result.compatibilityGapsResolved,
    0
  );

  assertArrayEquals(
    result.unresolvedGapIds,
    EXPECTED_GAP_IDS
  );

  for (const flag of RESULT_FALSE_FLAGS) {

    assertEquals(
      result[flag],
      false,
      `Security flag must remain false: ${flag}`
    );

  }

  for (
    const reason of EXPECTED_VERIFICATION_REASONS
  ) {

    assert(
      result.reasons.includes(reason),
      `Missing verification requirement: ${reason}`
    );

  }

  assertEquals(
    new Set(result.reasons).size,
    result.reasons.length
  );

  assertEquals(
    new Set(result.profileIssues).size,
    result.profileIssues.length
  );

  assert(Object.isFrozen(result));

  assert(Object.isFrozen(result.reasons));

  assert(Object.isFrozen(result.profileIssues));

  assert(Object.isFrozen(result.unresolvedGapIds));

}

// ============================================================
// 06. DECISION ASSERTION HELPERS
// ============================================================

function assertLiveVerificationRequired(
  input: unknown
): ProviderCompatibilityAssessment {

  const result =
    assessProviderCompatibility(input);

  assertEquals(
    result.status,
    "LIVE_VERIFICATION_REQUIRED"
  );

  assertEquals(
    result.profileContractSatisfied,
    true
  );

  assertEquals(
    result.offlineAssessmentCompleted,
    true
  );

  assertEquals(
    result.profileIssues.length,
    0
  );

  assertArrayEquals(
    result.reasons,
    EXPECTED_VERIFICATION_REASONS
  );

  assertSecurityRestrictions(result);

  return result;

}

function assertProfileRejected(
  input: unknown,
  expectedIssue: ProviderProfileIssue
): ProviderCompatibilityAssessment {

  const result =
    assessProviderCompatibility(input);

  assertEquals(
    result.status,
    "PROFILE_REJECTED"
  );

  assertEquals(
    result.profileContractSatisfied,
    false
  );

  assertEquals(
    result.offlineAssessmentCompleted,
    true
  );

  assert(
    result.reasons.includes(
      "PROFILE_CONTRACT_REJECTED"
    )
  );

  assert(
    result.profileIssues.includes(expectedIssue),
    `Missing expected profile issue: ${expectedIssue}`
  );

  assertSecurityRestrictions(result);

  return result;

}

function assertAssessmentFailed(
  input: unknown
): ProviderCompatibilityAssessment {

  const result =
    assessProviderCompatibility(input);

  assertEquals(
    result.status,
    "ASSESSMENT_FAILED"
  );

  assertEquals(
    result.profileContractSatisfied,
    false
  );

  assertEquals(
    result.offlineAssessmentCompleted,
    false
  );

  assert(
    result.reasons.includes(
      "COMPATIBILITY_ASSESSMENT_FAILED"
    )
  );

  assertArrayEquals(
    result.profileIssues,
    ["ASSESSMENT_FAILED"]
  );

  assertSecurityRestrictions(result);

  return result;

}

// ============================================================
// 07. MODULE AND BASELINE INTEGRITY TESTS
// ============================================================

Deno.test(
  "PCP-01: module identification and version integrity",
  () => {

    assertEquals(TEST_SUITE_VERSION, "1.0.0");

    assertEquals(
      PROVIDER_COMPATIBILITY_VERSION,
      "1.0.0"
    );

    assertEquals(
      PROVIDER_COMPATIBILITY_COMPONENT,
      "provider-compatibility"
    );

    assertEquals(
      PROVIDER_COMPATIBILITY_POLICY.version,
      PROVIDER_COMPATIBILITY_VERSION
    );

    assertEquals(
      PROVIDER_COMPATIBILITY_POLICY.requiredProfileVersion,
      PROVIDER_TOKEN_PROFILE_VERSION
    );

  }
);

Deno.test(
  "PCP-02: historical baseline remains unchanged",
  () => {

    assertEquals(
      PROVIDER_SECURITY_BASELINE,
      HISTORICAL_BASELINE
    );

    assertEquals(
      PROVIDER_COMPATIBILITY_BASELINE,
      HISTORICAL_BASELINE
    );

    assertEquals(
      PENDING_PROVIDER_PROFILE_TESTS,
      PROFILE_TEST_COUNT
    );

    assertEquals(
      PROVIDER_PROFILE_INTERMEDIATE_TARGET,
      HISTORICAL_BASELINE + PROFILE_TEST_COUNT
    );

    assertEquals(
      HISTORICAL_BASELINE +
        PROFILE_TEST_COUNT +
        COMPATIBILITY_TEST_COUNT,
      CUMULATIVE_TARGET
    );

  }
);

Deno.test(
  "PCP-03: provider and assessment mode preserved",
  () => {

    assertEquals(
      PROVIDER_COMPATIBILITY_POLICY.provider,
      "supabase-auth"
    );

    assertEquals(
      PROVIDER_COMPATIBILITY_POLICY.provider,
      PROVIDER_TOKEN_CONTRACT.provider
    );

    assertEquals(
      PROVIDER_COMPATIBILITY_POLICY.assessmentMode,
      "OFFLINE_DECLARATION_ONLY"
    );

  }
);

Deno.test(
  "PCP-04: mandatory security policy flags enforced",
  () => {

    for (const flag of REQUIRED_POLICY_FLAGS) {

      assertEquals(
        PROVIDER_COMPATIBILITY_POLICY[flag],
        true,
        `Mandatory policy disabled: ${flag}`
      );

    }

  }
);

Deno.test(
  "PCP-05: prohibited security policy flags disabled",
  () => {

    for (const flag of PROHIBITED_POLICY_FLAGS) {

      assertEquals(
        PROVIDER_COMPATIBILITY_POLICY[flag],
        false,
        `Prohibited policy enabled: ${flag}`
      );

    }

  }
);

// ============================================================
// 08. VERIFICATION REQUIREMENT INTEGRITY TESTS
// ============================================================

Deno.test(
  "PCP-06: exactly eight live verification requirements",
  () => {

    assertEquals(
      LIVE_VERIFICATION_REQUIREMENTS.length,
      8
    );

    assertEquals(
      PROVIDER_COMPATIBILITY_GAPS.length,
      8
    );

    assertArrayEquals(
      LIVE_VERIFICATION_REQUIREMENTS.map(
        requirement => requirement.id
      ),
      EXPECTED_GAP_IDS
    );

  }
);

Deno.test(
  "PCP-07: requirements match existing provider gaps",
  () => {

    for (
      let index = 0;
      index < LIVE_VERIFICATION_REQUIREMENTS.length;
      index++
    ) {

      const requirement =
        LIVE_VERIFICATION_REQUIREMENTS[index];

      const gap =
        PROVIDER_COMPATIBILITY_GAPS[index];

      assert(requirement !== undefined);

      assert(gap !== undefined);

      assertEquals(requirement.id, gap.id);

      assertEquals(
        requirement.component,
        gap.component
      );

      assertEquals(
        gap.verificationRequired,
        true
      );

      assertEquals(gap.resolved, false);

    }

  }
);

Deno.test(
  "PCP-08: every requirement remains unresolved",
  () => {

    const identifiers = new Set<string>();

    for (
      const requirement of LIVE_VERIFICATION_REQUIREMENTS
    ) {

      assertEquals(
        requirement.evidenceRequired,
        true
      );

      assertEquals(
        requirement.verified,
        false
      );

      assert(!identifiers.has(requirement.id));

      identifiers.add(requirement.id);

    }

    assertEquals(identifiers.size, 8);

  }
);

Deno.test(
  "PCP-09: compatibility policy and requirements immutable",
  () => {

    assert(
      Object.isFrozen(
        PROVIDER_COMPATIBILITY_POLICY
      )
    );

    assert(
      Object.isFrozen(
        LIVE_VERIFICATION_REQUIREMENTS
      )
    );

    for (
      const requirement of LIVE_VERIFICATION_REQUIREMENTS
    ) {

      assert(Object.isFrozen(requirement));

    }

    assertEquals(
      Reflect.set(
        PROVIDER_COMPATIBILITY_POLICY,
        "allowProductionOverride",
        true
      ),
      false
    );

    assertEquals(
      Reflect.set(
        LIVE_VERIFICATION_REQUIREMENTS[0],
        "verified",
        true
      ),
      false
    );

  }
);

Deno.test(
  "PCP-10: safe verification inventory is isolated",
  () => {

    const first =
      getProviderVerificationRequirements();

    const second =
      getProviderVerificationRequirements();

    assertEquals(first.length, 8);

    assert(Object.isFrozen(first));

    assert(Object.isFrozen(second));

    assert(first !== second);

    for (
      let index = 0;
      index < first.length;
      index++
    ) {

      const item = first[index];

      const original =
        LIVE_VERIFICATION_REQUIREMENTS[index];

      assert(item !== undefined);

      assert(original !== undefined);

      assert(Object.isFrozen(item));

      assert(item !== original);

      assertEquals(item.id, original.id);

      assertEquals(
        item.component,
        original.component
      );

      assertEquals(
        item.requirement,
        original.requirement
      );

      assertEquals(item.evidenceRequired, true);

      assertEquals(item.verified, false);

      assertArrayEquals(
        Object.keys(item).sort(),
        [
          "component",
          "evidenceRequired",
          "id",
          "requirement",
          "verified"
        ]
      );

    }

  }
);

// ============================================================
// 09. VALID OFFLINE COMPATIBILITY DECISIONS
// ============================================================

Deno.test(
  "PCP-11: valid profile requires live verification",
  () => {

    assertLiveVerificationRequired(
      createValidProfile()
    );

  }
);

Deno.test(
  "PCP-12: alternate approved token type remains blocked",
  () => {

    assertLiveVerificationRequired(
      createValidProfile({
        tokenType: "application/at+jwt"
      })
    );

  }
);

Deno.test(
  "PCP-13: approved least privilege scopes grant no access",
  () => {

    for (const scope of PLANNED_SCOPES) {

      assertLiveVerificationRequired(
        createValidProfile({
          scopes: [scope]
        })
      );

    }

  }
);

Deno.test(
  "PCP-14: valid token lifetime does not authorize access",
  () => {

    for (const lifetime of [60, 300, 1800, 3600]) {

      assertLiveVerificationRequired(
        createValidProfile({
          maxTokenLifetimeSeconds: lifetime
        })
      );

    }

  }
);

Deno.test(
  "PCP-15: null prototype profile remains offline only",
  () => {

    const profile = Object.assign(
      Object.create(null),
      createValidProfile()
    );

    assertLiveVerificationRequired(profile);

  }
);

// ============================================================
// 10. PROVIDER AND TRUST ANCHOR REJECTION TESTS
// ============================================================

Deno.test(
  "PCP-16: unknown provider rejected",
  () => {

    for (
      const provider of [
        "",
        "unknown-provider",
        "Supabase-auth",
        "supabase-auth "
      ]
    ) {

      assertProfileRejected(
        createValidProfile({ provider }),
        "INVALID_PROVIDER"
      );

    }

  }
);

Deno.test(
  "PCP-17: substituted issuer rejected",
  () => {

    for (
      const issuer of [
        "",
        "https://example.invalid/auth/v1",
        TRUST_ANCHORS.issuer + "/",
        TRUST_ANCHORS.issuer + "?redirect=1"
      ]
    ) {

      assertProfileRejected(
        createValidProfile({ issuer }),
        "INVALID_ISSUER"
      );

    }

  }
);

Deno.test(
  "PCP-18: default and foreign audiences rejected",
  () => {

    for (
      const audience of [
        "",
        "authenticated",
        "*",
        "https://example.invalid/resource",
        TRUST_ANCHORS.resource + "/"
      ]
    ) {

      assertProfileRejected(
        createValidProfile({ audience }),
        "INVALID_AUDIENCE"
      );

    }

    assertProfileRejected(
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
  "PCP-19: untrusted JWKS endpoints rejected",
  () => {

    for (
      const jwksUri of [
        "",
        "http://localhost/jwks.json",
        "https://example.invalid/jwks.json",
        TRUST_ANCHORS.jwksUri + "/",
        TRUST_ANCHORS.jwksUri + "?key=1"
      ]
    ) {

      assertProfileRejected(
        createValidProfile({ jwksUri }),
        "INVALID_JWKS_URI"
      );

    }

  }
);

// ============================================================
// 11. CRYPTOGRAPHIC PROFILE REJECTION TESTS
//
// These tests evaluate declarations, not signatures.
// ============================================================

Deno.test(
  "PCP-20: unsupported signing algorithms rejected",
  () => {

    for (
      const algorithm of [
        "none",
        "HS256",
        "HS512",
        "RS256",
        "ES384",
        "EdDSA",
        "es256",
        ""
      ]
    ) {

      assertProfileRejected(
        createValidProfile({ algorithm }),
        "INVALID_ALGORITHM"
      );

    }

  }
);

Deno.test(
  "PCP-21: unapproved signing curves rejected",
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

      assertProfileRejected(
        createValidProfile({ curve }),
        "INVALID_CURVE"
      );

    }

  }
);

Deno.test(
  "PCP-22: generic JWT and ID token declarations rejected",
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

      assertProfileRejected(
        createValidProfile({ tokenType }),
        "INVALID_TOKEN_TYPE"
      );

    }

  }
);

// ============================================================
// 12. CLAIM AND SCOPE SECURITY TESTS
// ============================================================

Deno.test(
  "PCP-23: missing mandatory claims reject compatibility",
  () => {

    const requiredClaims = [

      ...PROVIDER_TOKEN_CONTRACT.requiredClaims,

      ...PROVIDER_TOKEN_CONTRACT.additionalProviderClaims

    ];

    for (const claim of requiredClaims) {

      const profile = createValidProfile();

      assertProfileRejected(
        {
          ...profile,
          claims: profile.claims.filter(
            value => value !== claim
          )
        },
        "MISSING_REQUIRED_CLAIM"
      );

    }

  }
);

Deno.test(
  "PCP-24: malformed claim inventories rejected",
  () => {

    const profile = createValidProfile();

    for (
      const claims of [
        null,
        undefined,
        [],
        {},
        "iss aud sub",
        [123],
        ["invalid claim"],
        ["iss\n"],
        [...profile.claims, "iss"],
        new Array(11)
      ]
    ) {

      assertProfileRejected(
        { ...profile, claims },
        "INVALID_CLAIM_INVENTORY"
      );

    }

  }
);

Deno.test(
  "PCP-25: unauthorized scopes rejected",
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

      assertProfileRejected(
        createValidProfile({
          scopes: [scope]
        }),
        "UNAPPROVED_SCOPE"
      );

    }

  }
);

Deno.test(
  "PCP-26: wildcard and duplicate scopes rejected",
  () => {

    for (
      const scopes of [
        ["*"],
        ["ats:*"],
        ["admin:*"],
        ["*:*"],
        ["ats:analyze", "ats:analyze"]
      ]
    ) {

      assertProfileRejected(
        createValidProfile({ scopes }),
        "INVALID_SCOPE_INVENTORY"
      );

    }

  }
);

Deno.test(
  "PCP-27: invalid token lifetime rejected",
  () => {

    for (
      const maxTokenLifetimeSeconds of [
        -1,
        0,
        59,
        60.5,
        3601,
        86400,
        NaN,
        Infinity,
        -Infinity,
        "3600",
        null,
        undefined,
        true
      ]
    ) {

      assertProfileRejected(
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
// 13. MANDATORY SECURITY ENFORCEMENT TESTS
// ============================================================

Deno.test(
  "PCP-28: missing client allowlist enforcement rejected",
  () => {

    assertProfileRejected(
      createValidProfile({
        clientAllowlistEnforced: false
      }),
      "CLIENT_ALLOWLIST_NOT_ENFORCED"
    );

  }
);

Deno.test(
  "PCP-29: missing resource audience enforcement rejected",
  () => {

    assertProfileRejected(
      createValidProfile({
        resourceAudienceEnforced: false
      }),
      "RESOURCE_AUDIENCE_NOT_ENFORCED"
    );

  }
);

Deno.test(
  "PCP-30: missing asymmetric signing enforcement rejected",
  () => {

    assertProfileRejected(
      createValidProfile({
        asymmetricSigningEnforced: false
      }),
      "ASYMMETRIC_SIGNING_NOT_ENFORCED"
    );

  }
);

Deno.test(
  "PCP-31: anonymous user and role policy rejected",
  () => {

    assertProfileRejected(
      createValidProfile({
        nonAnonymousUsersEnforced: false
      }),
      "NON_ANONYMOUS_POLICY_NOT_ENFORCED"
    );

    assertProfileRejected(
      createValidProfile({
        roleRestrictionEnforced: false
      }),
      "ROLE_RESTRICTION_NOT_ENFORCED"
    );

  }
);

Deno.test(
  "PCP-32: prohibited authorization policies rejected",
  () => {

    assertProfileRejected(
      createValidProfile({
        userMetadataAuthorization: true
      }),
      "USER_METADATA_AUTHORIZATION_ALLOWED"
    );

    assertProfileRejected(
      createValidProfile({
        wildcardScopesAllowed: true
      }),
      "WILDCARD_SCOPES_ALLOWED"
    );

    assertProfileRejected(
      createValidProfile({
        tokenPassthroughAllowed: true
      }),
      "TOKEN_PASSTHROUGH_ALLOWED"
    );

  }
);

// ============================================================
// 14. INPUT MANIPULATION AND FAIL-CLOSED TESTS
// ============================================================

Deno.test(
  "PCP-33: malformed and incomplete inputs rejected",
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

      assertProfileRejected(
        input,
        "INVALID_PROFILE"
      );

    }

    const incomplete: Record<string, unknown> = {
      ...createValidProfile()
    };

    delete incomplete.issuer;

    assertProfileRejected(
      incomplete,
      "INVALID_PROFILE"
    );

  }
);

Deno.test(
  "PCP-34: caller supplied assessments rejected",
  () => {

    const profile = createValidProfile();

    const offlineAssessment =
      assessProviderTokenProfile(profile);

    const compatibilityAssessment =
      assessProviderCompatibility(profile);

    assertProfileRejected(
      offlineAssessment,
      "INVALID_PROFILE"
    );

    assertProfileRejected(
      compatibilityAssessment,
      "INVALID_PROFILE"
    );

    assertProfileRejected(
      {
        ...profile,
        assessment: offlineAssessment
      },
      "INVALID_PROFILE"
    );

  }
);

Deno.test(
  "PCP-35: forged verification and production flags rejected",
  () => {

    for (const flag of RESULT_FALSE_FLAGS) {

      assertProfileRejected(
        {
          ...createValidProfile(),
          [flag]: true
        },
        "INVALID_PROFILE"
      );

    }

    for (
      const field of [
        "contractSatisfied",
        "profileContractSatisfied",
        "compatibilityGapsResolved",
        "liveEvidence",
        "securityReviewApproved",
        "productionOverride",
        "verified"
      ]
    ) {

      assertProfileRejected(
        {
          ...createValidProfile(),
          [field]: true
        },
        "INVALID_PROFILE"
      );

    }

    assertProfileRejected(
      {
        ...createValidProfile(),
        [Symbol("unexpected")]: true
      },
      "INVALID_PROFILE"
    );

  }
);

Deno.test(
  "PCP-36: inherited properties and accessors rejected",
  () => {

    const inherited = Object.create(
      createValidProfile()
    );

    assertProfileRejected(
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

    assertProfileRejected(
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

    assertProfileRejected(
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
  "PCP-37: exceptional input fails closed without leakage",
  () => {

    const marker =
      "SYNTHETIC_PRIVATE_COMPATIBILITY_ERROR";

    const hostilePrototype = new Proxy(
      createValidProfile(),
      {
        getPrototypeOf() {
          throw new Error(marker);
        }
      }
    );

    const hostileKeys = new Proxy(
      createValidProfile(),
      {
        ownKeys() {
          throw new Error(marker);
        }
      }
    );

    const hostileDescriptor = new Proxy(
      createValidProfile(),
      {
        getOwnPropertyDescriptor() {
          throw new Error(marker);
        }
      }
    );

    const revoked = Proxy.revocable(
      createValidProfile(),
      {}
    );

    revoked.revoke();

    for (
      const input of [
        hostilePrototype,
        hostileKeys,
        hostileDescriptor,
        revoked.proxy
      ]
    ) {

      const result =
        assertAssessmentFailed(input);

      assert(
        !JSON.stringify(result).includes(marker),
        "Raw exception information leaked"
      );

    }

  }
);

// ============================================================
// 15. RESULT ISOLATION AND PRODUCTION SAFETY TESTS
// ============================================================

Deno.test(
  "PCP-38: sanitized results preserve multiple rejection reasons",
  () => {

    const marker =
      "SYNTHETIC_PRIVATE_PROVIDER_VALUE";

    const result = assertProfileRejected(
      createValidProfile({
        issuer: marker,
        audience: marker,
        jwksUri: marker,
        algorithm: "HS256",
        tokenPassthroughAllowed: true
      }),
      "INVALID_ISSUER"
    );

    for (
      const issue of [
        "INVALID_AUDIENCE",
        "INVALID_JWKS_URI",
        "INVALID_ALGORITHM",
        "TOKEN_PASSTHROUGH_ALLOWED"
      ] as const
    ) {

      assert(
        result.profileIssues.includes(issue)
      );

    }

    assert(
      !JSON.stringify(result).includes(marker),
      "Sensitive input leaked into result"
    );

    assertEquals(
      new Set(result.profileIssues).size,
      result.profileIssues.length
    );

  }
);

Deno.test(
  "PCP-39: compatibility decisions immutable and isolated",
  () => {

    const profile = createValidProfile();

    const first =
      assertLiveVerificationRequired(profile);

    const second =
      assertLiveVerificationRequired(profile);

    const rejected =
      assertProfileRejected(
        createValidProfile({
          audience: "authenticated"
        }),
        "INVALID_AUDIENCE"
      );

    assert(first !== second);

    assert(first.reasons !== second.reasons);

    assert(
      first.unresolvedGapIds !==
        second.unresolvedGapIds
    );

    assert(
      first.profileIssues !==
        second.profileIssues
    );

    assertEquals(
      Reflect.set(
        first,
        "authenticated",
        true
      ),
      false
    );

    assertEquals(
      Reflect.set(
        first,
        "productionAuthorizationGranted",
        true
      ),
      false
    );

    assertEquals(
      Reflect.set(
        first,
        "deploymentAuthorized",
        true
      ),
      false
    );

    assertEquals(
      Reflect.set(
        first.reasons,
        "0",
        "FORGED_APPROVAL"
      ),
      false
    );

    assertEquals(
      Reflect.set(
        first.unresolvedGapIds,
        "0",
        "FORGED_GAP"
      ),
      false
    );

    assertEquals(
      Reflect.set(
        rejected.profileIssues,
        "0",
        "FORGED_ISSUE"
      ),
      false
    );

    assertSecurityRestrictions(first);

    assertSecurityRestrictions(second);

    assertSecurityRestrictions(rejected);

  }
);

Deno.test(
  "PCP-40: final compatibility status remains production blocked",
  () => {

    const status =
      getSafeProviderCompatibilityStatus();

    assert(Object.isFrozen(status));

    assertEquals(
      status.version,
      PROVIDER_COMPATIBILITY_VERSION
    );

    assertEquals(
      status.component,
      PROVIDER_COMPATIBILITY_COMPONENT
    );

    assertEquals(
      status.profileVersion,
      PROVIDER_TOKEN_PROFILE_VERSION
    );

    assertEquals(
      status.historicalSecurityBaseline,
      360
    );

    assertEquals(
      status.pendingProviderProfileTests,
      40
    );

    assertEquals(
      status.intermediateCumulativeTarget,
      400
    );

    assertEquals(
      status.compatibilityPolicyImplemented,
      true
    );

    assertEquals(
      status.offlineCompatibilityAssessmentImplemented,
      true
    );

    assertEquals(
      status.dependencyIntegrityCheckImplemented,
      true
    );

    assertEquals(
      status.internalProfileAssessmentRequired,
      true
    );

    assertEquals(
      status.callerSuppliedAssessmentAllowed,
      false
    );

    assertEquals(
      status.selfDeclaredEvidenceAllowed,
      false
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
      status.liveVerificationRequired,
      true
    );

    const blockedStatusFlags = [

      "liveProviderVerified",

      "providerCompatibilityConfirmed",

      "providerIdentityVerified",

      "cryptographicVerificationPerformed",

      "tokenClaimsVerified",

      "clientPolicyVerified",

      "scopePolicyVerified",

      "securityReviewCompleted",

      "authenticationGranted",

      "authorizationGranted",

      "runtimeAuthenticationIntegrated",

      "protectedToolsEnabled",

      "accountAccessEnabled",

      "administrativeAccessEnabled",

      "tokenIssuanceEnabled",

      "productionAuthorizationGranted",

      "deploymentAuthorized"

    ] as const;

    for (const flag of blockedStatusFlags) {

      assertEquals(
        status[flag],
        false,
        `Production safety flag enabled: ${flag}`
      );

    }

    assertEquals(
      Reflect.set(
        status,
        "productionAuthorizationGranted",
        true
      ),
      false
    );

    assertEquals(
      Reflect.set(
        status,
        "deploymentAuthorized",
        true
      ),
      false
    );

    assertLiveVerificationRequired(
      createValidProfile()
    );

    assertProfileRejected(
      createValidProfile({
        audience: "authenticated"
      }),
      "INVALID_AUDIENCE"
    );

    const exceptionalInput = new Proxy(
      createValidProfile(),
      {
        getPrototypeOf() {
          throw new Error("SYNTHETIC_FAILURE");
        }
      }
    );

    assertAssessmentFailed(
      exceptionalInput
    );

  }
);

// ============================================================
// END - PROVIDER COMPATIBILITY SECURITY TESTS V1.0.0
//
// Exact test inventory: PCP-01 through PCP-40.
//
// Historical security baseline: 360 controls.
// Pending provider profile tests: 40.
// New provider compatibility tests: 40.
// Cumulative security target: 440.
//
// Offline synthetic profile declarations only.
// Existing authentication foundation preserved.
// Existing provider token profile contract preserved.
// Existing provider profile security tests preserved.
//
// No real provider tokens.
// No credentials.
// No external test dependencies.
// No network permissions required by these tests.
// No environment permissions required by these tests.
// No database access.
// No provider configuration changes.
// No runtime authentication integration.
// No protected tool execution.
// No authorization grants.
// No production deployment.
//
// Production Authorization: NOT GRANTED
// ============================================================
