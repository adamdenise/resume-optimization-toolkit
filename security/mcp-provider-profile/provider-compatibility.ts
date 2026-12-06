
// ============================================================
// WORKNELY MCP PROVIDER COMPATIBILITY POLICY
// Component: Provider Compatibility Security Gate
// Version: 1.0.0
// Historical Security Baseline: 360
// Pending Provider Profile Tests: 40
// Architecture: Isolated Offline Security Assessment
// Runtime: Deno / TypeScript
// Production Authorization: NOT GRANTED
// ============================================================

import {
  assessProviderTokenProfile,
  PROVIDER_TOKEN_PROFILE_VERSION,
  PROVIDER_TOKEN_CONTRACT,
  PROVIDER_COMPATIBILITY_GAPS,
  PROVIDER_SECURITY_BASELINE
} from "./provider-token-profile.ts";

import type {
  ProviderProfileAssessment,
  ProviderProfileIssue
} from "./provider-token-profile.ts";

// ============================================================
// 01. MODULE IDENTIFICATION
// ============================================================

export const PROVIDER_COMPATIBILITY_VERSION =
  "1.0.0";

export const PROVIDER_COMPATIBILITY_COMPONENT =
  "provider-compatibility";

export const PROVIDER_COMPATIBILITY_BASELINE =
  360;

export const PENDING_PROVIDER_PROFILE_TESTS =
  40;

export const PROVIDER_PROFILE_INTERMEDIATE_TARGET =
  400;

// ============================================================
// 02. COMPATIBILITY POLICY
//
// Offline compatibility never constitutes live provider
// verification, authentication or authorization.
// ============================================================

export const PROVIDER_COMPATIBILITY_POLICY =
  Object.freeze({

    version:
      PROVIDER_COMPATIBILITY_VERSION,

    provider:
      PROVIDER_TOKEN_CONTRACT.provider,

    requiredProfileVersion:
      PROVIDER_TOKEN_PROFILE_VERSION,

    assessmentMode:
      "OFFLINE_DECLARATION_ONLY",

    requireProfileContract: true,

    requireLiveProviderVerification: true,

    requireCryptographicVerification: true,

    requireVerifiedTokenClaims: true,

    requireTrustedIssuer: true,

    requireResourceAudience: true,

    requireRegisteredClient: true,

    requireApprovedSigningKey: true,

    requireExplicitAccessTokenType: true,

    requireVerifiedScopes: true,

    requireNonAnonymousUser: true,

    requireRoleRestriction: true,

    requireExpirationValidation: true,

    requireIndependentSecurityReview: true,

    allowSelfDeclaredEvidence: false,

    allowCallerSuppliedAssessment: false,

    allowUnverifiedCompatibility: false,

    allowPartialCompatibility: false,

    allowFallbackAuthentication: false,

    allowDefaultAudience: false,

    allowSymmetricAlgorithms: false,

    allowWildcardScopes: false,

    allowTokenPassthrough: false,

    allowUserMetadataAuthorization: false,

    allowProductionOverride: false,

    failClosed: true,

    productionAuthorizationGranted: false,

    deploymentAuthorized: false

  } as const);

// ============================================================
// 03. COMPATIBILITY DECISION TYPES
// ============================================================

export type ProviderCompatibilityStatus =

  | "PROFILE_REJECTED"

  | "LIVE_VERIFICATION_REQUIRED"

  | "ASSESSMENT_FAILED";

export type ProviderCompatibilityReason =

  | "PROFILE_CONTRACT_REJECTED"

  | "LIVE_PROVIDER_EVIDENCE_REQUIRED"

  | "CRYPTOGRAPHIC_VERIFICATION_REQUIRED"

  | "TOKEN_CLAIMS_VERIFICATION_REQUIRED"

  | "CLIENT_POLICY_VERIFICATION_REQUIRED"

  | "SCOPE_POLICY_VERIFICATION_REQUIRED"

  | "SECURITY_REVIEW_REQUIRED"

  | "DEPENDENCY_INTEGRITY_FAILED"

  | "COMPATIBILITY_ASSESSMENT_FAILED";

// ============================================================
// 04. LIVE VERIFICATION REQUIREMENTS
//
// Requirements are intentionally unresolved.
// No evidence submission or approval API is exposed.
// ============================================================

export const LIVE_VERIFICATION_REQUIREMENTS =
  Object.freeze([

    Object.freeze({

      id: "PROFILE-GAP-01",

      component: "audience",

      requirement:
        "RESOURCE_BOUND_AUDIENCE_VERIFICATION",

      evidenceRequired: true,

      verified: false

    }),

    Object.freeze({

      id: "PROFILE-GAP-02",

      component: "token-type",

      requirement:
        "ACCESS_TOKEN_TYPE_VERIFICATION",

      evidenceRequired: true,

      verified: false

    }),

    Object.freeze({

      id: "PROFILE-GAP-03",

      component: "token-id",

      requirement:
        "MANDATORY_TOKEN_ID_VERIFICATION",

      evidenceRequired: true,

      verified: false

    }),

    Object.freeze({

      id: "PROFILE-GAP-04",

      component: "scopes",

      requirement:
        "EXPLICIT_TOOL_SCOPE_VERIFICATION",

      evidenceRequired: true,

      verified: false

    }),

    Object.freeze({

      id: "PROFILE-GAP-05",

      component: "signing-key",

      requirement:
        "TRUSTED_ES256_P256_KEY_VERIFICATION",

      evidenceRequired: true,

      verified: false

    }),

    Object.freeze({

      id: "PROFILE-GAP-06",

      component: "oauth-client",

      requirement:
        "REGISTERED_CLIENT_POLICY_VERIFICATION",

      evidenceRequired: true,

      verified: false

    }),

    Object.freeze({

      id: "PROFILE-GAP-07",

      component: "provider-role",

      requirement:
        "NON_ANONYMOUS_ROLE_VERIFICATION",

      evidenceRequired: true,

      verified: false

    }),

    Object.freeze({

      id: "PROFILE-GAP-08",

      component: "token-lifetime",

      requirement:
        "TOKEN_EXPIRATION_POLICY_VERIFICATION",

      evidenceRequired: true,

      verified: false

    })

  ] as const);

// ============================================================
// 05. IMMUTABLE COMPATIBILITY RESULT
//
// No credentials, token values, identities or sensitive
// provider configuration are returned.
// ============================================================

export interface ProviderCompatibilityAssessment {

  readonly version: string;

  readonly profileVersion: string;

  readonly status: ProviderCompatibilityStatus;

  readonly reasons:
    readonly ProviderCompatibilityReason[];

  readonly profileIssues:
    readonly ProviderProfileIssue[];

  readonly assessmentMode:
    "OFFLINE_DECLARATION_ONLY";

  readonly profileContractSatisfied: boolean;

  readonly offlineAssessmentCompleted: boolean;

  readonly compatibilityGapCount: number;

  readonly compatibilityGapsResolved: 0;

  readonly unresolvedGapIds: readonly string[];

  readonly liveVerificationRequired: true;

  readonly liveProviderVerified: false;

  readonly providerCompatibilityConfirmed: false;

  readonly providerIdentityVerified: false;

  readonly signatureVerified: false;

  readonly tokenClaimsVerified: false;

  readonly clientPolicyVerified: false;

  readonly scopePolicyVerified: false;

  readonly securityReviewCompleted: false;

  readonly authenticated: false;

  readonly authorizationGranted: false;

  readonly runtimeAuthenticationIntegrated: false;

  readonly protectedToolsEnabled: false;

  readonly accountAccessEnabled: false;

  readonly administrativeAccessEnabled: false;

  readonly tokenIssuanceEnabled: false;

  readonly productionAuthorizationGranted: false;

  readonly deploymentAuthorized: false;

}

// ============================================================
// 06. APPROVED COMPATIBILITY REASONS
// ============================================================

const REQUIRED_VERIFICATION_REASONS =
  Object.freeze([

    "LIVE_PROVIDER_EVIDENCE_REQUIRED",

    "CRYPTOGRAPHIC_VERIFICATION_REQUIRED",

    "TOKEN_CLAIMS_VERIFICATION_REQUIRED",

    "CLIENT_POLICY_VERIFICATION_REQUIRED",

    "SCOPE_POLICY_VERIFICATION_REQUIRED",

    "SECURITY_REVIEW_REQUIRED"

  ] as const);

// ============================================================
// 07. APPROVED PROFILE ISSUE INVENTORY
//
// Only sanitized issue identifiers may cross the boundary.
// ============================================================

const APPROVED_PROFILE_ISSUES =
  Object.freeze([

    "INVALID_PROFILE",

    "INVALID_PROVIDER",

    "INVALID_ISSUER",

    "INVALID_AUDIENCE",

    "INVALID_JWKS_URI",

    "INVALID_ALGORITHM",

    "INVALID_CURVE",

    "INVALID_TOKEN_TYPE",

    "INVALID_CLAIM_INVENTORY",

    "MISSING_REQUIRED_CLAIM",

    "INVALID_SCOPE_INVENTORY",

    "UNAPPROVED_SCOPE",

    "INVALID_TOKEN_LIFETIME",

    "CLIENT_ALLOWLIST_NOT_ENFORCED",

    "RESOURCE_AUDIENCE_NOT_ENFORCED",

    "ASYMMETRIC_SIGNING_NOT_ENFORCED",

    "NON_ANONYMOUS_POLICY_NOT_ENFORCED",

    "ROLE_RESTRICTION_NOT_ENFORCED",

    "USER_METADATA_AUTHORIZATION_ALLOWED",

    "WILDCARD_SCOPES_ALLOWED",

    "TOKEN_PASSTHROUGH_ALLOWED",

    "ASSESSMENT_FAILED"

  ] as const satisfies readonly ProviderProfileIssue[]);

// ============================================================
// 08. DEPENDENCY INTEGRITY VALIDATION
//
// Existing profile contract and historical baseline
// must remain consistent with the approved policy.
// ============================================================

function validateDependencyIntegrity(): boolean {

  if (

    PROVIDER_TOKEN_PROFILE_VERSION !== "1.0.0" ||

    PROVIDER_SECURITY_BASELINE !==
      PROVIDER_COMPATIBILITY_BASELINE ||

    PROVIDER_COMPATIBILITY_BASELINE !== 360 ||

    PROVIDER_TOKEN_CONTRACT.provider !==
      "supabase-auth" ||

    PROVIDER_TOKEN_CONTRACT.algorithm !==
      "ES256" ||

    PROVIDER_TOKEN_CONTRACT.curve !==
      "P-256" ||

    PROVIDER_TOKEN_CONTRACT.liveProviderVerified !==
      false ||

    PROVIDER_TOKEN_CONTRACT
      .productionAuthorizationGranted !== false ||

    PROVIDER_TOKEN_CONTRACT
      .runtimeAuthenticationIntegrated !== false ||

    PROVIDER_TOKEN_CONTRACT
      .protectedToolsEnabled !== false

  ) {

    return false;

  }

  if (

    PROVIDER_TOKEN_CONTRACT
      .allowDefaultAudience !== false ||

    PROVIDER_TOKEN_CONTRACT
      .allowSymmetricAlgorithms !== false ||

    PROVIDER_TOKEN_CONTRACT
      .allowWildcardScopes !== false ||

    PROVIDER_TOKEN_CONTRACT
      .allowTokenPassthrough !== false ||

    PROVIDER_TOKEN_CONTRACT
      .allowRoleBasedScopeBypass !== false ||

    PROVIDER_TOKEN_CONTRACT
      .allowUserMetadataAuthorization !== false

  ) {

    return false;

  }

  if (

    PROVIDER_COMPATIBILITY_GAPS.length !== 8 ||

    LIVE_VERIFICATION_REQUIREMENTS.length !== 8 ||

    !Object.isFrozen(PROVIDER_TOKEN_CONTRACT) ||

    !Object.isFrozen(PROVIDER_COMPATIBILITY_GAPS) ||

    !Object.isFrozen(LIVE_VERIFICATION_REQUIREMENTS)

  ) {

    return false;

  }

  const identifiers = new Set<string>();

  for (

    let index = 0;

    index < LIVE_VERIFICATION_REQUIREMENTS.length;

    index++

  ) {

    const gap =
      PROVIDER_COMPATIBILITY_GAPS[index];

    const requirement =
      LIVE_VERIFICATION_REQUIREMENTS[index];

    if (

      gap === undefined ||

      requirement === undefined ||

      gap.id !== requirement.id ||

      gap.component !== requirement.component ||

      gap.verificationRequired !== true ||

      gap.resolved !== false ||

      requirement.evidenceRequired !== true ||

      requirement.verified !== false ||

      identifiers.has(requirement.id) ||

      !Object.isFrozen(gap) ||

      !Object.isFrozen(requirement)

    ) {

      return false;

    }

    identifiers.add(requirement.id);

  }

  return identifiers.size === 8;

}

// ============================================================
// 09. PROFILE ASSESSMENT SAFETY VALIDATION
//
// The assessment must originate from the internal
// profile evaluator, never from a caller-provided result.
// ============================================================

function validateProfileAssessment(

  assessment: ProviderProfileAssessment

): boolean {

  if (

    !Object.isFrozen(assessment) ||

    !Array.isArray(assessment.issues) ||

    !Object.isFrozen(assessment.issues) ||

    assessment.version !==
      PROVIDER_TOKEN_PROFILE_VERSION ||

    assessment.assessmentMode !==
      "OFFLINE_DECLARATION_ONLY"

  ) {

    return false;

  }

  if (

    assessment.liveProviderVerified !== false ||

    assessment.signatureVerified !== false ||

    assessment.claimsVerified !== false ||

    assessment.authenticated !== false ||

    assessment.authorizationGranted !== false ||

    assessment.runtimeAuthenticationIntegrated !==
      false ||

    assessment.protectedToolsEnabled !== false ||

    assessment.accountAccessEnabled !== false ||

    assessment.administrativeAccessEnabled !==
      false ||

    assessment.tokenIssuanceEnabled !== false ||

    assessment.productionAuthorizationGranted !==
      false ||

    assessment.deploymentAuthorized !== false

  ) {

    return false;

  }

  if (

    assessment.issues.length >
      APPROVED_PROFILE_ISSUES.length ||

    new Set(assessment.issues).size !==
      assessment.issues.length

  ) {

    return false;

  }

  for (const issue of assessment.issues) {

    if (

      !APPROVED_PROFILE_ISSUES.some(

        approved => approved === issue

      )

    ) {

      return false;

    }

  }

  if (

    assessment.status === "CONTRACT_SATISFIED"

  ) {

    return (

      assessment.contractSatisfied === true &&

      assessment.issues.length === 0

    );

  }

  if (

    assessment.status === "CONTRACT_REJECTED"

  ) {

    return (

      assessment.contractSatisfied === false &&

      assessment.issues.length > 0

    );

  }

  return false;

}

// ============================================================
// 10. IMMUTABLE RESULT FACTORY
//
// Every result remains fail-closed.
// No status can grant access or production approval.
// ============================================================

function createCompatibilityAssessment(

  status: ProviderCompatibilityStatus,

  reasons: readonly ProviderCompatibilityReason[],

  profileIssues: readonly ProviderProfileIssue[] = []

): ProviderCompatibilityAssessment {

  const profileContractSatisfied =

    status === "LIVE_VERIFICATION_REQUIRED";

  const offlineAssessmentCompleted =

    status !== "ASSESSMENT_FAILED";

  const sanitizedReasons = Object.freeze(

    [...new Set(reasons)]

  );

  const sanitizedIssues = Object.freeze(

    [...new Set(profileIssues)]

  );

  const unresolvedGapIds = Object.freeze(

    LIVE_VERIFICATION_REQUIREMENTS.map(

      requirement => requirement.id

    )

  );

  return Object.freeze({

    version:
      PROVIDER_COMPATIBILITY_VERSION,

    profileVersion:
      PROVIDER_TOKEN_PROFILE_VERSION,

    status,

    reasons: sanitizedReasons,

    profileIssues: sanitizedIssues,

    assessmentMode:
      "OFFLINE_DECLARATION_ONLY",

    profileContractSatisfied,

    offlineAssessmentCompleted,

    compatibilityGapCount:
      LIVE_VERIFICATION_REQUIREMENTS.length,

    compatibilityGapsResolved: 0,

    unresolvedGapIds,

    liveVerificationRequired: true,

    liveProviderVerified: false,

    providerCompatibilityConfirmed: false,

    providerIdentityVerified: false,

    signatureVerified: false,

    tokenClaimsVerified: false,

    clientPolicyVerified: false,

    scopePolicyVerified: false,

    securityReviewCompleted: false,

    authenticated: false,

    authorizationGranted: false,

    runtimeAuthenticationIntegrated: false,

    protectedToolsEnabled: false,

    accountAccessEnabled: false,

    administrativeAccessEnabled: false,

    tokenIssuanceEnabled: false,

    productionAuthorizationGranted: false,

    deploymentAuthorized: false

  });

}

// ============================================================
// 11. FAIL-CLOSED COMPATIBILITY ASSESSMENT
//
// Accepts only an untrusted offline profile declaration.
//
// The internal profile evaluator is always invoked.
// Caller-provided verification flags are never trusted.
//
// No live provider evidence can be approved here.
// ============================================================

export function assessProviderCompatibility(

  input: unknown

): ProviderCompatibilityAssessment {

  try {

    // --------------------------------------------------------
    // Dependency integrity gate
    // --------------------------------------------------------

    if (!validateDependencyIntegrity()) {

      return createCompatibilityAssessment(

        "ASSESSMENT_FAILED",

        [

          "DEPENDENCY_INTEGRITY_FAILED",

          ...REQUIRED_VERIFICATION_REASONS

        ]

      );

    }

    // --------------------------------------------------------
    // Internal offline profile assessment
    // --------------------------------------------------------

    const profileAssessment =

      assessProviderTokenProfile(input);

    // --------------------------------------------------------
    // Validate internal result invariants
    // --------------------------------------------------------

    if (

      !validateProfileAssessment(profileAssessment)

    ) {

      return createCompatibilityAssessment(

        "ASSESSMENT_FAILED",

        [

          "DEPENDENCY_INTEGRITY_FAILED",

          ...REQUIRED_VERIFICATION_REASONS

        ]

      );

    }

    // --------------------------------------------------------
    // Exceptional profile evaluation
    // --------------------------------------------------------

    if (

      profileAssessment.issues.includes(

        "ASSESSMENT_FAILED"

      )

    ) {

      return createCompatibilityAssessment(

        "ASSESSMENT_FAILED",

        [

          "COMPATIBILITY_ASSESSMENT_FAILED",

          ...REQUIRED_VERIFICATION_REASONS

        ],

        ["ASSESSMENT_FAILED"]

      );

    }

    // --------------------------------------------------------
    // Incompatible profile
    // --------------------------------------------------------

    if (

      profileAssessment.status ===
        "CONTRACT_REJECTED"

    ) {

      return createCompatibilityAssessment(

        "PROFILE_REJECTED",

        [

          "PROFILE_CONTRACT_REJECTED",

          ...REQUIRED_VERIFICATION_REASONS

        ],

        profileAssessment.issues

      );

    }

    // --------------------------------------------------------
    // Offline contract satisfied
    //
    // This is not a provider compatibility approval.
    // All eight verification gaps remain unresolved.
    // --------------------------------------------------------

    if (

      profileAssessment.status ===
        "CONTRACT_SATISFIED" &&

      profileAssessment.contractSatisfied === true

    ) {

      return createCompatibilityAssessment(

        "LIVE_VERIFICATION_REQUIRED",

        REQUIRED_VERIFICATION_REASONS

      );

    }

    // --------------------------------------------------------
    // Unknown or inconsistent result
    // --------------------------------------------------------

    return createCompatibilityAssessment(

      "ASSESSMENT_FAILED",

      [

        "COMPATIBILITY_ASSESSMENT_FAILED",

        ...REQUIRED_VERIFICATION_REASONS

      ]

    );

  } catch {

    // --------------------------------------------------------
    // No raw exception information is exposed.
    // --------------------------------------------------------

    return createCompatibilityAssessment(

      "ASSESSMENT_FAILED",

      [

        "COMPATIBILITY_ASSESSMENT_FAILED",

        ...REQUIRED_VERIFICATION_REASONS

      ]

    );

  }

}

// ============================================================
// 12. SAFE VERIFICATION INVENTORY
//
// Returns only requirement identifiers and unresolved
// verification states.
//
// Does not expose tokens, endpoints or provider secrets.
// ============================================================

export function getProviderVerificationRequirements() {

  return Object.freeze(

    LIVE_VERIFICATION_REQUIREMENTS.map(

      requirement => Object.freeze({

        id: requirement.id,

        component: requirement.component,

        requirement: requirement.requirement,

        evidenceRequired: true as const,

        verified: false as const

      })

    )

  );

}

// ============================================================
// 13. SAFE COMPATIBILITY MODULE STATUS
//
// Historical controls are not represented as newly
// executed tests.
// ============================================================

export function getSafeProviderCompatibilityStatus() {

  return Object.freeze({

    version:
      PROVIDER_COMPATIBILITY_VERSION,

    component:
      PROVIDER_COMPATIBILITY_COMPONENT,

    profileVersion:
      PROVIDER_TOKEN_PROFILE_VERSION,

    historicalSecurityBaseline:
      PROVIDER_COMPATIBILITY_BASELINE,

    pendingProviderProfileTests:
      PENDING_PROVIDER_PROFILE_TESTS,

    intermediateCumulativeTarget:
      PROVIDER_PROFILE_INTERMEDIATE_TARGET,

    compatibilityPolicyImplemented: true,

    offlineCompatibilityAssessmentImplemented:
      true,

    dependencyIntegrityCheckImplemented: true,

    internalProfileAssessmentRequired: true,

    callerSuppliedAssessmentAllowed: false,

    selfDeclaredEvidenceAllowed: false,

    compatibilityGapCount:
      LIVE_VERIFICATION_REQUIREMENTS.length,

    compatibilityGapsResolved: 0,

    liveVerificationRequired: true,

    liveProviderVerified: false,

    providerCompatibilityConfirmed: false,

    providerIdentityVerified: false,

    cryptographicVerificationPerformed: false,

    tokenClaimsVerified: false,

    clientPolicyVerified: false,

    scopePolicyVerified: false,

    securityReviewCompleted: false,

    authenticationGranted: false,

    authorizationGranted: false,

    runtimeAuthenticationIntegrated: false,

    protectedToolsEnabled: false,

    accountAccessEnabled: false,

    administrativeAccessEnabled: false,

    tokenIssuanceEnabled: false,

    productionAuthorizationGranted: false,

    deploymentAuthorized: false

  });

}

// ============================================================
// END - PROVIDER COMPATIBILITY POLICY V1.0.0
//
// Historical security baseline: 360 controls.
// Pending provider profile tests: 40.
// Intermediate cumulative target: 400.
//
// Offline compatibility assessment only.
// Existing profile evaluator reused.
// Existing security baseline preserved.
// All eight provider verification gaps remain unresolved.
//
// No caller-supplied assessment approval.
// No self-declared evidence approval.
// No live provider verification.
// No JWT decoding.
// No signature verification.
// No authenticated identity construction.
// No authorization grants.
// No network requests.
// No environment access introduced.
// No database access.
// No token issuance.
// No Supabase configuration changes.
// No runtime integration.
// No protected tool execution.
// No production deployment.
//
// Production Authorization: NOT GRANTED
// ============================================================
