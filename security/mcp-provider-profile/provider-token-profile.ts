
// ============================================================
// WORKNELY MCP PROVIDER TOKEN PROFILE VERIFICATION
// Component: Provider Security Contract
// Version: 1.0.0
// Historical Security Baseline: 360
// Architecture: Isolated Offline Profile Assessment
// Runtime: Deno / TypeScript
// Dependencies: Existing Authentication Foundation
// Production Authorization: NOT GRANTED
// ============================================================

import {
  TRUST_ANCHORS,
  PLANNED_SCOPES
} from "../mcp-auth-foundation/auth-config.ts";

import {
  JWT_SECURITY_LIMITS
} from "../mcp-auth-jwt/jwt-validator.ts";

// ============================================================
// 01. MODULE IDENTIFICATION
// ============================================================

export const PROVIDER_TOKEN_PROFILE_VERSION =
  "1.0.0";

export const PROVIDER_TOKEN_PROFILE_COMPONENT =
  "provider-token-profile";

export const PROVIDER_SECURITY_BASELINE =
  360;

// ============================================================
// 02. DOCUMENTATION REFERENCES
// Documentation is not live provider evidence.
// ============================================================

export const PROVIDER_DOCUMENTATION =
  Object.freeze({

    jwtClaims:
      "https://supabase.com/docs/guides/auth/jwt-fields",

    tokenSecurity:
      "https://supabase.com/docs/guides/auth/oauth-server/token-security",

    provider: "supabase-auth",

    documentationOnly: true,

    liveProviderVerified: false

  } as const);

// ============================================================
// 03. WORKNELY PROVIDER SECURITY CONTRACT
// Existing trust anchors are reused without modification.
// ============================================================

export const PROVIDER_TOKEN_CONTRACT =
  Object.freeze({

    provider: "supabase-auth",

    issuer: TRUST_ANCHORS.issuer,

    audience: TRUST_ANCHORS.resource,

    resource: TRUST_ANCHORS.resource,

    jwksUri: TRUST_ANCHORS.jwksUri,

    algorithm: TRUST_ANCHORS.algorithm,

    curve: TRUST_ANCHORS.curve,

    acceptedTokenTypes:
      JWT_SECURITY_LIMITS.acceptedTokenTypes,

    requiredClaims: Object.freeze([

      "iss",

      "aud",

      "sub",

      "client_id",

      "jti",

      "iat",

      "exp",

      "scope"

    ] as const),

    additionalProviderClaims:
      Object.freeze([

        "role",

        "session_id",

        "is_anonymous"

      ] as const),

    requiredRole: "authenticated",

    approvedScopes: PLANNED_SCOPES,

    maxTokenLifetimeSeconds: 3600,

    maxClockToleranceSeconds: 60,

    requireAsymmetricSigning: true,

    requireResourceAudience: true,

    requireRegisteredClient: true,

    requireExplicitAccessTokenType: true,

    requireTokenId: true,

    requireScopeClaim: true,

    requireNonAnonymousUser: true,

    allowIdTokens: false,

    allowSymmetricAlgorithms: false,

    allowDefaultAudience: false,

    allowWildcardScopes: false,

    allowRoleBasedScopeBypass: false,

    allowTokenPassthrough: false,

    allowUserMetadataAuthorization: false,

    liveProviderVerified: false,

    runtimeAuthenticationIntegrated: false,

    protectedToolsEnabled: false,

    productionAuthorizationGranted: false

  } as const);

// ============================================================
// 04. PROVIDER PROFILE TYPES
// These are offline capability declarations.
// They are not credentials or authenticated identities.
// ============================================================

export interface ProviderProfileDeclaration {

  readonly provider: string;

  readonly issuer: string;

  readonly audience: string;

  readonly jwksUri: string;

  readonly algorithm: string;

  readonly curve: string;

  readonly tokenType: string;

  readonly claims: readonly string[];

  readonly scopes: readonly string[];

  readonly maxTokenLifetimeSeconds: number;

  readonly clientAllowlistEnforced: boolean;

  readonly resourceAudienceEnforced: boolean;

  readonly asymmetricSigningEnforced: boolean;

  readonly nonAnonymousUsersEnforced: boolean;

  readonly roleRestrictionEnforced: boolean;

  readonly userMetadataAuthorization: boolean;

  readonly wildcardScopesAllowed: boolean;

  readonly tokenPassthroughAllowed: boolean;

}

// ============================================================
// 05. SANITIZED ASSESSMENT REASONS
// No raw tokens, claim values or credentials are returned.
// ============================================================

export type ProviderProfileIssue =

  | "INVALID_PROFILE"

  | "INVALID_PROVIDER"

  | "INVALID_ISSUER"

  | "INVALID_AUDIENCE"

  | "INVALID_JWKS_URI"

  | "INVALID_ALGORITHM"

  | "INVALID_CURVE"

  | "INVALID_TOKEN_TYPE"

  | "INVALID_CLAIM_INVENTORY"

  | "MISSING_REQUIRED_CLAIM"

  | "INVALID_SCOPE_INVENTORY"

  | "UNAPPROVED_SCOPE"

  | "INVALID_TOKEN_LIFETIME"

  | "CLIENT_ALLOWLIST_NOT_ENFORCED"

  | "RESOURCE_AUDIENCE_NOT_ENFORCED"

  | "ASYMMETRIC_SIGNING_NOT_ENFORCED"

  | "NON_ANONYMOUS_POLICY_NOT_ENFORCED"

  | "ROLE_RESTRICTION_NOT_ENFORCED"

  | "USER_METADATA_AUTHORIZATION_ALLOWED"

  | "WILDCARD_SCOPES_ALLOWED"

  | "TOKEN_PASSTHROUGH_ALLOWED"

  | "ASSESSMENT_FAILED";

// ============================================================
// 06. IMMUTABLE ASSESSMENT RESULT
// Contract satisfaction is never authentication.
// ============================================================

export interface ProviderProfileAssessment {

  readonly version: string;

  readonly status:

    | "CONTRACT_SATISFIED"

    | "CONTRACT_REJECTED";

  readonly contractSatisfied: boolean;

  readonly issues:
    readonly ProviderProfileIssue[];

  readonly assessmentMode:
    "OFFLINE_DECLARATION_ONLY";

  readonly liveProviderVerified: false;

  readonly signatureVerified: false;

  readonly claimsVerified: false;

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
// 07. APPROVED PROFILE FIELD INVENTORY
// Unknown fields and inherited values are rejected.
// ============================================================

const PROFILE_FIELDS = Object.freeze([

  "provider",

  "issuer",

  "audience",

  "jwksUri",

  "algorithm",

  "curve",

  "tokenType",

  "claims",

  "scopes",

  "maxTokenLifetimeSeconds",

  "clientAllowlistEnforced",

  "resourceAudienceEnforced",

  "asymmetricSigningEnforced",

  "nonAnonymousUsersEnforced",

  "roleRestrictionEnforced",

  "userMetadataAuthorization",

  "wildcardScopesAllowed",

  "tokenPassthroughAllowed"

] as const);

// ============================================================
// 08. SAFE PROFILE SNAPSHOT
// Accessor properties and unexpected fields are rejected.
// ============================================================

type ProfileRecord =
  Record<string, unknown>;

function snapshotProfile(

  input: unknown

): ProfileRecord | null {

  if (

    input === null ||

    typeof input !== "object" ||

    Array.isArray(input)

  ) {

    return null;

  }

  const prototype =
    Object.getPrototypeOf(input);

  if (

    prototype !== Object.prototype &&

    prototype !== null

  ) {

    return null;

  }

  const keys = Reflect.ownKeys(input);

  if (keys.length !== PROFILE_FIELDS.length) {

    return null;

  }

  const snapshot: ProfileRecord =
    Object.create(null);

  for (const key of keys) {

    if (

      typeof key !== "string" ||

      !PROFILE_FIELDS.some(
        field => field === key
      )

    ) {

      return null;

    }

    const descriptor =
      Object.getOwnPropertyDescriptor(
        input,
        key
      );

    if (

      descriptor === undefined ||

      !Object.hasOwn(descriptor, "value") ||

      descriptor.enumerable !== true

    ) {

      return null;

    }

    snapshot[key] = descriptor.value;

  }

  return Object.freeze(snapshot);

}

// ============================================================
// 09. SAFE INVENTORY VALIDATION
// No normalization, duplicates or sparse arrays.
// ============================================================

function snapshotInventory(

  input: unknown,

  maximumItems: number,

  maximumItemLength: number

): readonly string[] | null {

  if (!Array.isArray(input)) {

    return null;

  }

  if (

    Object.getPrototypeOf(input) !==
      Array.prototype

  ) {

    return null;

  }

  const lengthDescriptor =
    Object.getOwnPropertyDescriptor(
      input,
      "length"
    );

  const length = lengthDescriptor?.value;

  if (

    typeof length !== "number" ||

    !Number.isSafeInteger(length) ||

    length < 1 ||

    length > maximumItems

  ) {

    return null;

  }

  if (

    Reflect.ownKeys(input).length !==
      length + 1

  ) {

    return null;

  }

  const values: string[] = [];

  const seen = new Set<string>();

  for (let index = 0; index < length; index++) {

    const descriptor =
      Object.getOwnPropertyDescriptor(
        input,
        String(index)
      );

    if (

      descriptor === undefined ||

      !Object.hasOwn(descriptor, "value") ||

      descriptor.enumerable !== true

    ) {

      return null;

    }

    const value: unknown =
      descriptor.value;

    if (

      typeof value !== "string" ||

      value.length === 0 ||

      value.length > maximumItemLength ||

      !/^[A-Za-z0-9_.:-]+$/.test(value) ||

      seen.has(value)

    ) {

      return null;

    }

    seen.add(value);

    values.push(value);

  }

  return Object.freeze(values);

}

// ============================================================
// 10. CLAIM INVENTORY ASSESSMENT
// Presence in a declaration is not proof of issuance.
// ============================================================

function assessClaims(

  input: unknown,

  issues: ProviderProfileIssue[]

): void {

  const claims = snapshotInventory(

    input,

    64,

    128

  );

  if (claims === null) {

    issues.push(
      "INVALID_CLAIM_INVENTORY"
    );

    return;

  }

  const requiredClaims = [

    ...PROVIDER_TOKEN_CONTRACT.requiredClaims,

    ...PROVIDER_TOKEN_CONTRACT
      .additionalProviderClaims

  ];

  if (

    requiredClaims.some(

      claim => !claims.includes(claim)

    )

  ) {

    issues.push(
      "MISSING_REQUIRED_CLAIM"
    );

  }

}

// ============================================================
// 11. SCOPE INVENTORY ASSESSMENT
// Only existing Worknely scopes are accepted.
// No scope grants are issued.
// ============================================================

function assessScopes(

  input: unknown,

  issues: ProviderProfileIssue[]

): void {

  const scopes = snapshotInventory(

    input,

    PLANNED_SCOPES.length,

    128

  );

  if (scopes === null) {

    issues.push(
      "INVALID_SCOPE_INVENTORY"
    );

    return;

  }

  if (

    scopes.some(

      scope => !PLANNED_SCOPES.some(

        approved => approved === scope

      )

    )

  ) {

    issues.push(
      "UNAPPROVED_SCOPE"
    );

  }

}

// ============================================================
// 12. IMMUTABLE RESULT FACTORY
// Every authentication and execution flag remains false.
// ============================================================

function createAssessment(

  issues: readonly ProviderProfileIssue[]

): ProviderProfileAssessment {

  const uniqueIssues = Object.freeze(

    [...new Set(issues)]

  );

  const satisfied =
    uniqueIssues.length === 0;

  return Object.freeze({

    version:
      PROVIDER_TOKEN_PROFILE_VERSION,

    status: satisfied

      ? "CONTRACT_SATISFIED"

      : "CONTRACT_REJECTED",

    contractSatisfied: satisfied,

    issues: uniqueIssues,

    assessmentMode:
      "OFFLINE_DECLARATION_ONLY",

    liveProviderVerified: false,

    signatureVerified: false,

    claimsVerified: false,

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
// 13. FAIL-CLOSED PROVIDER PROFILE ASSESSMENT
//
// Input must be an offline capability declaration.
//
// Never use this result as proof of authentication,
// token validity, provider identity or authorization.
// ============================================================

export function assessProviderTokenProfile(

  input: unknown

): ProviderProfileAssessment {

  try {

    const profile = snapshotProfile(input);

    if (profile === null) {

      return createAssessment([

        "INVALID_PROFILE"

      ]);

    }

    const issues: ProviderProfileIssue[] = [];

    // --------------------------------------------------------
    // Exact provider identity
    // --------------------------------------------------------

    if (

      profile.provider !==
        PROVIDER_TOKEN_CONTRACT.provider

    ) {

      issues.push("INVALID_PROVIDER");

    }

    // --------------------------------------------------------
    // Exact issuer trust anchor
    // --------------------------------------------------------

    if (

      profile.issuer !==
        PROVIDER_TOKEN_CONTRACT.issuer

    ) {

      issues.push("INVALID_ISSUER");

    }

    // --------------------------------------------------------
    // Resource-bound audience
    // Default authenticated audience is not accepted.
    // --------------------------------------------------------

    if (

      profile.audience !==
        PROVIDER_TOKEN_CONTRACT.audience

    ) {

      issues.push("INVALID_AUDIENCE");

    }

    // --------------------------------------------------------
    // Exact trusted JWKS endpoint
    // --------------------------------------------------------

    if (

      profile.jwksUri !==
        PROVIDER_TOKEN_CONTRACT.jwksUri

    ) {

      issues.push("INVALID_JWKS_URI");

    }

    // --------------------------------------------------------
    // Asymmetric signing algorithm
    // --------------------------------------------------------

    if (

      profile.algorithm !==
        PROVIDER_TOKEN_CONTRACT.algorithm

    ) {

      issues.push("INVALID_ALGORITHM");

    }

    // --------------------------------------------------------
    // Approved elliptic curve
    // --------------------------------------------------------

    if (

      profile.curve !==
        PROVIDER_TOKEN_CONTRACT.curve

    ) {

      issues.push("INVALID_CURVE");

    }

    // --------------------------------------------------------
    // Explicit access token type
    // --------------------------------------------------------

    if (

      !PROVIDER_TOKEN_CONTRACT
        .acceptedTokenTypes.some(

          type => type === profile.tokenType

        )

    ) {

      issues.push("INVALID_TOKEN_TYPE");

    }

    // --------------------------------------------------------
    // Required claim inventory
    // --------------------------------------------------------

    assessClaims(

      profile.claims,

      issues

    );

    // --------------------------------------------------------
    // Approved scope inventory
    // --------------------------------------------------------

    assessScopes(

      profile.scopes,

      issues

    );

    // --------------------------------------------------------
    // Strict token lifetime declaration
    // --------------------------------------------------------

    const lifetime =
      profile.maxTokenLifetimeSeconds;

    if (

      typeof lifetime !== "number" ||

      !Number.isSafeInteger(lifetime) ||

      lifetime < 60 ||

      lifetime >
        PROVIDER_TOKEN_CONTRACT
          .maxTokenLifetimeSeconds

    ) {

      issues.push(
        "INVALID_TOKEN_LIFETIME"
      );

    }

    // --------------------------------------------------------
    // Registered OAuth client enforcement
    // --------------------------------------------------------

    if (

      profile.clientAllowlistEnforced !== true

    ) {

      issues.push(

        "CLIENT_ALLOWLIST_NOT_ENFORCED"

      );

    }

    // --------------------------------------------------------
    // Resource audience enforcement
    // --------------------------------------------------------

    if (

      profile.resourceAudienceEnforced !== true

    ) {

      issues.push(

        "RESOURCE_AUDIENCE_NOT_ENFORCED"

      );

    }

    // --------------------------------------------------------
    // Asymmetric signing enforcement
    // --------------------------------------------------------

    if (

      profile.asymmetricSigningEnforced !== true

    ) {

      issues.push(

        "ASYMMETRIC_SIGNING_NOT_ENFORCED"

      );

    }

    // --------------------------------------------------------
    // Non-anonymous user requirement
    // --------------------------------------------------------

    if (

      profile.nonAnonymousUsersEnforced !== true

    ) {

      issues.push(

        "NON_ANONYMOUS_POLICY_NOT_ENFORCED"

      );

    }

    // --------------------------------------------------------
    // Provider role restriction
    // --------------------------------------------------------

    if (

      profile.roleRestrictionEnforced !== true

    ) {

      issues.push(

        "ROLE_RESTRICTION_NOT_ENFORCED"

      );

    }

    // --------------------------------------------------------
    // User-controlled metadata must never grant access.
    // --------------------------------------------------------

    if (

      profile.userMetadataAuthorization !== false

    ) {

      issues.push(

        "USER_METADATA_AUTHORIZATION_ALLOWED"

      );

    }

    // --------------------------------------------------------
    // Wildcard scopes are prohibited.
    // --------------------------------------------------------

    if (

      profile.wildcardScopesAllowed !== false

    ) {

      issues.push(

        "WILDCARD_SCOPES_ALLOWED"

      );

    }

    // --------------------------------------------------------
    // Token passthrough is prohibited.
    // --------------------------------------------------------

    if (

      profile.tokenPassthroughAllowed !== false

    ) {

      issues.push(

        "TOKEN_PASSTHROUGH_ALLOWED"

      );

    }

    return createAssessment(issues);

  } catch {

    return createAssessment([

      "ASSESSMENT_FAILED"

    ]);

  }

}

// ============================================================
// 14. DOCUMENTED PROVIDER COMPATIBILITY GAPS
//
// These are conservative documentation-based observations.
// They are not verified properties of the live project.
// ============================================================

export const PROVIDER_COMPATIBILITY_GAPS =
  Object.freeze([

    Object.freeze({

      id: "PROFILE-GAP-01",

      component: "audience",

      documentedDefault: "authenticated",

      requiredProfile:
        TRUST_ANCHORS.resource,

      verificationRequired: true,

      resolved: false

    }),

    Object.freeze({

      id: "PROFILE-GAP-02",

      component: "token-type",

      documentedDefault:
        "EXACT_ACCESS_TOKEN_TYPE_NOT_CONFIRMED",

      requiredProfile:
        "RFC9068_ACCESS_TOKEN_TYPE",

      verificationRequired: true,

      resolved: false

    }),

    Object.freeze({

      id: "PROFILE-GAP-03",

      component: "token-id",

      documentedDefault:
        "OPTIONAL_JTI_CLAIM",

      requiredProfile:
        "MANDATORY_JTI_CLAIM",

      verificationRequired: true,

      resolved: false

    }),

    Object.freeze({

      id: "PROFILE-GAP-04",

      component: "scopes",

      documentedDefault:
        "STANDARD_OAUTH_OIDC_SCOPES",

      requiredProfile:
        "EXPLICIT_WORKNELY_TOOL_SCOPES",

      verificationRequired: true,

      resolved: false

    }),

    Object.freeze({

      id: "PROFILE-GAP-05",

      component: "signing-key",

      documentedDefault:
        "PROJECT_SPECIFIC_SIGNING_CONFIGURATION",

      requiredProfile:
        "ES256_P256",

      verificationRequired: true,

      resolved: false

    }),

    Object.freeze({

      id: "PROFILE-GAP-06",

      component: "oauth-client",

      documentedDefault:
        "OAUTH_CLIENT_ID_CLAIM",

      requiredProfile:
        "REGISTERED_CLIENT_ALLOWLIST",

      verificationRequired: true,

      resolved: false

    }),

    Object.freeze({

      id: "PROFILE-GAP-07",

      component: "provider-role",

      documentedDefault:
        "PROVIDER_ROLE_AND_SESSION_CLAIMS",

      requiredProfile:
        "AUTHENTICATED_NON_ANONYMOUS_USER",

      verificationRequired: true,

      resolved: false

    }),

    Object.freeze({

      id: "PROFILE-GAP-08",

      component: "token-lifetime",

      documentedDefault:
        "PROJECT_SPECIFIC_EXPIRATION",

      requiredProfile:
        "MAXIMUM_3600_SECONDS",

      verificationRequired: true,

      resolved: false

    })

  ] as const);

// ============================================================
// 15. SAFE MODULE STATUS
// No sensitive configuration or identity values.
// ============================================================

export function getSafeProviderTokenProfileStatus() {

  return Object.freeze({

    version:
      PROVIDER_TOKEN_PROFILE_VERSION,

    component:
      PROVIDER_TOKEN_PROFILE_COMPONENT,

    historicalSecurityBaseline:
      PROVIDER_SECURITY_BASELINE,

    profileContractImplemented: true,

    offlineAssessmentImplemented: true,

    existingTrustAnchorsReused: true,

    existingScopeRegistryReused: true,

    existingTokenTypePolicyReused: true,

    compatibilityGapCount:
      PROVIDER_COMPATIBILITY_GAPS.length,

    compatibilityGapsResolved: 0,

    documentationBasedAssessment: true,

    liveProviderVerified: false,

    cryptographicVerificationPerformed: false,

    tokenClaimsVerified: false,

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
// END - PROVIDER TOKEN PROFILE VERIFICATION V1.0.0
//
// Historical baseline: 360 controls.
//
// Offline provider contract assessment only.
// Existing authentication trust anchors preserved.
// Existing JWT token type policy preserved.
// Existing scope registry preserved.
// No live provider verification.
// No JWT decoding.
// No signature verification.
// No authenticated identity construction.
// No authorization grants.
// No network requests.
// No environment access during import.
// No database access.
// No token issuance.
// No Supabase configuration changes.
// No runtime integration.
// No production deployment.
//
// Production Authorization: NOT GRANTED
// ============================================================
