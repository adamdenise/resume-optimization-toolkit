// ============================================================
// WORKNELY MCP TOOL AUTHORIZATION POLICY ENGINE
// Module: 10.6.2.5.1.9.2.3.5.1
// Version: 1.0.0
// Architecture: Deny-by-Default / Least Privilege
// Protocol: MCP 2025-11-25
// Historical Baseline: 280
// Runtime: Deno / TypeScript
// Production Authorization: NOT GRANTED
// ============================================================

import {
  TRUST_ANCHORS,
  AUTH_ENV,
  PLANNED_SCOPES,
  TOOL_POLICY,
  loadAuthConfig
} from "../mcp-auth-foundation/auth-config.ts";

import type {
  AuthConfig,
  ConfiguredAuthConfig,
  WorknelyScope,
  WorknelyTool
} from "../mcp-auth-foundation/auth-config.ts";

import {
  createTrustedJwksProvider
} from "../mcp-auth-jwt/jwks-provider.ts";

import type {
  TrustedJwksProvider,
  JwksProviderDependencies,
  TrustedBearerValidationResult
} from "../mcp-auth-jwt/jwks-provider.ts";

import type {
  VerifiedJwtIdentity
} from "../mcp-auth-jwt/jwt-validator.ts";

// ============================================================
// 01. MODULE IDENTITY
// ============================================================

export const TOOL_AUTHORIZATION_VERSION = "1.0.0";

export const TOOL_AUTHORIZATION_MODULE =
  "10.6.2.5.1.9.2.3.5.1";

// ============================================================
// 02. IMMUTABLE SECURITY POLICY
// ============================================================

export const AUTHORIZATION_POLICY = Object.freeze({

  protocolVersion: TRUST_ANCHORS.protocolVersion,

  issuer: TRUST_ANCHORS.issuer,

  audience: TRUST_ANCHORS.resource,

  algorithm: "ES256",

  maxToolNameLength: 128,

  maxSubjectLength: 256,

  maxTokenIdLength: 256,

  protectedToolCount: 7,

  publicToolCount: 1,

  denyByDefault: true,

  exactScopeMatching: true,

  caseSensitiveToolNames: true,

  wildcardScopesAllowed: false,

  implicitScopeInheritanceAllowed: false,

  callerSuppliedIdentityAllowed: false,

  callerSuppliedRolesAllowed: false,

  tokenPassthroughAllowed: false,

  accountAccessEnabled: false,

  administrativeAccessEnabled: false,

  protectedToolsEnabled: false,

  runtimeAuthenticationIntegrated: false,

  productionAuthorizationGranted: false

} as const);

// ============================================================
// 03. AUTHORIZATION DECISION TYPES
// ============================================================

export type AuthorizationReason =

  | "PUBLIC_TOOL"

  | "SCOPE_REQUIREMENTS_SATISFIED"

  | "UNKNOWN_TOOL"

  | "AUTHENTICATION_DISABLED"

  | "AUTHENTICATION_REQUIRED"

  | "INVALID_TOKEN"

  | "INVALID_IDENTITY"

  | "INSUFFICIENT_SCOPE"

  | "SCOPE_NOT_CONFIGURED"

  | "AUTHORIZATION_UNAVAILABLE"

  | "ENGINE_CLOSED";

export interface ToolAuthorizationDecision {

  readonly tool: WorknelyTool | null;

  readonly access:
    | "public"
    | "protected"
    | "unknown";

  readonly policySatisfied: boolean;

  readonly authenticated: boolean;

  readonly requiredScope: WorknelyScope | null;

  readonly reason: AuthorizationReason;

  readonly status: 200 | 401 | 403 | 404 | 503;

  readonly executionAllowed: false;

  readonly productionAuthorizationGranted: false;

}

export interface ToolAuthorizationPolicy {

  readonly tool: WorknelyTool;

  readonly access: "public" | "protected";

  readonly requiredScope: WorknelyScope | null;

}

// ============================================================
// 04. SANITIZED CONFIGURATION ERROR
// ============================================================

export class ToolAuthorizationError extends Error {

  readonly code: "INVALID_CONFIGURATION";

  constructor() {

    super("Tool authorization configuration rejected");

    this.name = "ToolAuthorizationError";

    this.code = "INVALID_CONFIGURATION";

  }

}

// ============================================================
// 05. EXACT TOOL NAME RESOLUTION
// No aliases, normalization or inherited properties.
// ============================================================

export function resolveToolPolicy(

  toolName: unknown

): ToolAuthorizationPolicy | null {

  if (

    typeof toolName !== "string" ||

    toolName.length === 0 ||

    toolName.length >
      AUTHORIZATION_POLICY.maxToolNameLength ||

    /[^A-Za-z0-9_.-]/.test(toolName) ||

    !Object.hasOwn(TOOL_POLICY, toolName)

  ) {

    return null;

  }

  const name = toolName as WorknelyTool;

  const policy = TOOL_POLICY[name];

  return Object.freeze({

    tool: name,

    access: policy.access,

    requiredScope: policy.requiredScope

  });

}

// ============================================================
// 06. IMMUTABLE POLICY INVENTORY
// ============================================================

export function getToolAuthorizationPolicies():

  readonly ToolAuthorizationPolicy[] {

  const policies: ToolAuthorizationPolicy[] = [];

  for (const name of Object.keys(TOOL_POLICY)) {

    const policy = resolveToolPolicy(name);

    if (policy === null) {

      throw new ToolAuthorizationError();

    }

    policies.push(policy);

  }

  return Object.freeze(policies);

}

// ============================================================
// 07. CONFIGURATION REVALIDATION
// Never trust a caller-provided configuration by shape alone.
// ============================================================

function validateConfiguration(

  configuration: AuthConfig

): AuthConfig {

  try {

    if (configuration.mode === "disabled") {

      return loadAuthConfig(() => undefined);

    }

    if (

      configuration.mode !== "configured" ||

      configuration.issuer !== TRUST_ANCHORS.issuer ||

      configuration.resource !== TRUST_ANCHORS.resource ||

      configuration.audience !== TRUST_ANCHORS.resource ||

      configuration.jwksUri !== TRUST_ANCHORS.jwksUri ||

      !Array.isArray(configuration.algorithms) ||

      configuration.algorithms.length !== 1 ||

      configuration.algorithms[0] !== "ES256" ||

      !Array.isArray(configuration.clientIds) ||

      !Array.isArray(configuration.scopes) ||

      configuration.requireIssuer !== true ||

      configuration.requireAudience !== true ||

      configuration.requireExpiration !== true ||

      configuration.requireIssuedAt !== true ||

      configuration.requireSubject !== true ||

      configuration.requireClientId !== true ||

      configuration.validateNotBeforeWhenPresent !== true ||

      configuration.rejectIdTokens !== true ||

      configuration.allowSymmetricAlgorithms !== false ||

      configuration.allowTokenPassthrough !== false ||

      configuration.allowUntrustedJwksUrls !== false ||

      configuration.protectedToolsEnabled !== false ||

      configuration.runtimeValidatorImplemented !== false ||

      configuration.productionAuthorizationGranted !== false

    ) {

      throw new ToolAuthorizationError();

    }

    const values: Record<string, string> = {

      [AUTH_ENV.mode]: "configured",

      [AUTH_ENV.issuer]: configuration.issuer,

      [AUTH_ENV.resource]: configuration.resource,

      [AUTH_ENV.audience]: configuration.audience,

      [AUTH_ENV.algorithm]: "ES256",

      [AUTH_ENV.clientIds]:
        configuration.clientIds.join(","),

      [AUTH_ENV.scopes]:
        configuration.scopes.join(","),

      [AUTH_ENV.clockTolerance]:
        String(configuration.clockToleranceSeconds),

      [AUTH_ENV.maxTokenBytes]:
        String(configuration.maxTokenBytes),

      [AUTH_ENV.maxTokenLifetime]:
        String(configuration.maxTokenLifetimeSeconds),

      [AUTH_ENV.jwksTimeout]:
        String(configuration.jwksTimeoutMs),

      [AUTH_ENV.jwksCacheTtl]:
        String(configuration.jwksCacheTtlSeconds)

    };

    return loadAuthConfig(

      name => Object.hasOwn(values, name)

        ? values[name]

        : undefined

    );

  } catch {

    throw new ToolAuthorizationError();

  }

}

// ============================================================
// 08. EXACT SCOPE REGISTRY
// ============================================================

function isApprovedScope(

  value: unknown

): value is WorknelyScope {

  return (

    typeof value === "string" &&

    PLANNED_SCOPES.some(

      scope => scope === value

    )

  );

}

// ============================================================
// 09. SCOPE SET VALIDATION
// No wildcard, duplicate or unconfigured scopes.
// ============================================================

function validateScopeSet(

  scopes: unknown,

  configuration: ConfiguredAuthConfig

): scopes is readonly WorknelyScope[] {

  if (

    !Array.isArray(scopes) ||

    scopes.length === 0 ||

    scopes.length > PLANNED_SCOPES.length

  ) {

    return false;

  }

  const seen = new Set<WorknelyScope>();

  for (const scope of scopes) {

    if (

      !isApprovedScope(scope) ||

      !configuration.scopes.includes(scope) ||

      seen.has(scope)

    ) {

      return false;

    }

    seen.add(scope);

  }

  return true;

}

// ============================================================
// 10. SAFE IDENTITY FIELD VALIDATION
// ============================================================

function validIdentityString(

  value: unknown,

  maximumLength: number

): value is string {

  return (

    typeof value === "string" &&

    value.length > 0 &&

    value.length <= maximumLength &&

    value.trim() === value &&

    !/[\u0000-\u001F\u007F]/.test(value)

  );

}

function validTime(

  value: unknown

): value is number {

  return (

    typeof value === "number" &&

    Number.isSafeInteger(value) &&

    value >= 0 &&

    value <= 253402300799

  );

}

// ============================================================
// 11. VERIFIED IDENTITY DEFENSE IN DEPTH
//
// PRIVATE MODULE FUNCTION.
//
// This function is not a replacement for cryptographic
// validation. It is called only with the result returned
// by the internally owned trusted JWKS provider.
// ============================================================

function validateVerifiedIdentity(

  identity: VerifiedJwtIdentity,

  configuration: ConfiguredAuthConfig,

  now: number

): boolean {

  if (

    identity === null ||

    typeof identity !== "object" ||

    !Object.isFrozen(identity) ||

    identity.signatureVerified !== true ||

    identity.claimsVerified !== true ||

    identity.authorizationGranted !== false ||

    identity.productionAuthorizationGranted !== false ||

    identity.algorithm !== "ES256" ||

    identity.issuer !== TRUST_ANCHORS.issuer ||

    identity.audience !== TRUST_ANCHORS.resource ||

    identity.issuer !== configuration.issuer ||

    identity.audience !== configuration.audience ||

    !validIdentityString(

      identity.subject,

      AUTHORIZATION_POLICY.maxSubjectLength

    ) ||

    !validIdentityString(

      identity.tokenId,

      AUTHORIZATION_POLICY.maxTokenIdLength

    ) ||

    !configuration.clientIds.includes(identity.clientId) ||

    !validIdentityString(identity.keyId, 128) ||

    !/^[A-Za-z0-9_-]+$/.test(identity.keyId) ||

    !validTime(now) ||

    !validTime(identity.issuedAt) ||

    !validTime(identity.expiresAt)

  ) {

    return false;

  }

  const tolerance =

    configuration.clockToleranceSeconds;

  if (

    identity.expiresAt <= identity.issuedAt ||

    identity.expiresAt <= now - tolerance ||

    identity.issuedAt > now + tolerance ||

    identity.expiresAt - identity.issuedAt >

      configuration.maxTokenLifetimeSeconds

  ) {

    return false;

  }

  if (identity.notBefore !== null) {

    if (

      !validTime(identity.notBefore) ||

      identity.notBefore >= identity.expiresAt ||

      identity.notBefore > now + tolerance

    ) {

      return false;

    }

  }

  if (

    !validateScopeSet(

      identity.scopes,

      configuration

    ) ||

    !Object.isFrozen(identity.scopes)

  ) {

    return false;

  }

  return true;

}

// ============================================================
// 12. IMMUTABLE AUTHORIZATION DECISION
//
// Policy satisfaction is not an execution grant.
// All execution and production flags remain false.
// ============================================================

function decision(

  policy: ToolAuthorizationPolicy | null,

  reason: AuthorizationReason,

  status: ToolAuthorizationDecision["status"],

  authenticated = false,

  policySatisfied = false

): ToolAuthorizationDecision {

  return Object.freeze({

    tool: policy?.tool ?? null,

    access: policy?.access ?? "unknown",

    policySatisfied,

    authenticated,

    requiredScope: policy?.requiredScope ?? null,

    reason,

    status,

    executionAllowed: false,

    productionAuthorizationGranted: false

  });

}

// ============================================================
// 13. SANITIZED TOKEN FAILURE MAPPING
// Never return raw token values or identity claims.
// ============================================================

function mapAuthenticationFailure(

  policy: ToolAuthorizationPolicy,

  result: Extract<

    TrustedBearerValidationResult,

    { valid: false }

  >

): ToolAuthorizationDecision {

  switch (result.error) {

    case "MISSING_TOKEN":

      return decision(

        policy,

        "AUTHENTICATION_REQUIRED",

        401

      );

    case "AUTHENTICATION_DISABLED":

      return decision(

        policy,

        "AUTHENTICATION_DISABLED",

        503

      );

    case "JWKS_PROVIDER_UNAVAILABLE":

    case "INVALID_CONFIGURATION":

    case "INVALID_JWKS":

    case "DUPLICATE_KEY_ID":

    case "INVALID_KEY":

    case "KEY_IMPORT_FAILED":

    case "INVALID_CLOCK":

    case "VALIDATION_FAILED":

      return decision(

        policy,

        "AUTHORIZATION_UNAVAILABLE",

        503

      );

    default:

      return decision(

        policy,

        "INVALID_TOKEN",

        401

      );

  }

}

// ============================================================
// 14. TRUSTED AUTHORIZATION ENGINE
//
// The provider is created internally.
// No request-supplied identity or validation result.
// No external handler execution.
// ============================================================

export class ToolAuthorizationEngine {

  readonly #configuration: AuthConfig;

  readonly #provider: TrustedJwksProvider | null;

  #closed = false;

  constructor(

    configuration: AuthConfig,

    dependencies: JwksProviderDependencies = {}

  ) {

    this.#configuration =

      validateConfiguration(configuration);

    this.#provider =

      this.#configuration.mode === "configured"

        ? createTrustedJwksProvider(

            this.#configuration,

            dependencies

          )

        : null;

  }

  // ========================================================
  // 15. DENY-BY-DEFAULT AUTHORIZATION EVALUATION
  // ========================================================

  async evaluate(

    toolName: unknown,

    authorization: unknown = undefined

  ): Promise<ToolAuthorizationDecision> {

    let policy: ToolAuthorizationPolicy | null = null;

    try {

      if (this.#closed) {

        return decision(

          null,

          "ENGINE_CLOSED",

          503

        );

      }

      policy = resolveToolPolicy(toolName);

      // Unknown tools are never implicitly authorized.

      if (policy === null) {

        return decision(

          null,

          "UNKNOWN_TOOL",

          404

        );

      }

      // Public capability discovery does not grant
      // an authenticated identity.

      if (

        policy.access === "public" &&

        policy.requiredScope === null

      ) {

        return decision(

          policy,

          "PUBLIC_TOOL",

          200,

          false,

          true

        );

      }

      // Every protected tool must have an explicit scope.

      if (

        policy.access !== "protected" ||

        policy.requiredScope === null ||

        !isApprovedScope(policy.requiredScope)

      ) {

        return decision(

          policy,

          "AUTHORIZATION_UNAVAILABLE",

          503

        );

      }

      if (

        this.#configuration.mode !== "configured" ||

        this.#provider === null

      ) {

        return decision(

          policy,

          "AUTHENTICATION_DISABLED",

          503

        );

      }

      const configuration = this.#configuration;

      // Server policy cannot be expanded by token claims.

      if (

        !configuration.scopes.includes(

          policy.requiredScope

        )

      ) {

        return decision(

          policy,

          "SCOPE_NOT_CONFIGURED",

          403

        );

      }

      // Validate the actual Bearer credential using
      // the internally owned trusted provider.

      const authentication =

        await this.#provider.validateAuthorization(

          authorization

        );

      // Recheck lifecycle after asynchronous validation.

      if (this.#closed) {

        return decision(

          policy,

          "ENGINE_CLOSED",

          503

        );

      }

      if (authentication.valid === false) {

        return mapAuthenticationFailure(

          policy,

          authentication

        );

      }

      const identity = authentication.identity;

      const now = Math.floor(Date.now() / 1000);

      if (

        !validateVerifiedIdentity(

          identity,

          configuration,

          now

        )

      ) {

        return decision(

          policy,

          "INVALID_IDENTITY",

          401

        );

      }

      // Exact, case-sensitive scope comparison.
      // No role-based bypass.
      // No wildcard or scope inheritance.

      if (

        !identity.scopes.includes(

          policy.requiredScope

        )

      ) {

        return decision(

          policy,

          "INSUFFICIENT_SCOPE",

          403,

          true

        );

      }

      // Policy evaluation succeeded.
      // Execution remains disabled in this candidate.

      return decision(

        policy,

        "SCOPE_REQUIREMENTS_SATISFIED",

        200,

        true,

        true

      );

    } catch {

      return decision(

        policy,

        "AUTHORIZATION_UNAVAILABLE",

        503

      );

    }

  }

  // ========================================================
  // 16. SAFE ENGINE SHUTDOWN
  // ========================================================

  close(): void {

    if (this.#closed) {

      return;

    }

    this.#closed = true;

    this.#provider?.close();

  }

  // ========================================================
  // 17. SANITIZED ENGINE STATUS
  // No tokens, claims, client IDs or user identifiers.
  // ========================================================

  getStatus() {

    return Object.freeze({

      version: TOOL_AUTHORIZATION_VERSION,

      module: TOOL_AUTHORIZATION_MODULE,

      configurationMode: this.#configuration.mode,

      closed: this.#closed,

      policyEngineImplemented: true,

      denyByDefault: true,

      exactScopeMatching: true,

      trustedProviderIntegratedInCandidate: true,

      callerSuppliedIdentityAllowed: false,

      wildcardScopesAllowed: false,

      accountAccessEnabled: false,

      administrativeAccessEnabled: false,

      protectedToolsEnabled: false,

      runtimeAuthenticationIntegrated: false,

      productionAuthorizationGranted: false

    });

  }

}

// ============================================================
// 18. TRUSTED ENGINE FACTORY
//
// Configuration and dependencies must originate from
// trusted server initialization code.
//
// Never construct this engine from request parameters.
// Injected transport and clock are for isolated testing.
// ============================================================

export function createToolAuthorizationEngine(

  configuration: AuthConfig,

  dependencies: JwksProviderDependencies = {}

): ToolAuthorizationEngine {

  return new ToolAuthorizationEngine(

    configuration,

    dependencies

  );

}

// ============================================================
// 19. SAFE MODULE STATUS
// ============================================================

export function getSafeToolAuthorizationStatus() {

  return Object.freeze({

    version: TOOL_AUTHORIZATION_VERSION,

    module: TOOL_AUTHORIZATION_MODULE,

    policyEngineImplemented: true,

    scopeRegistryIntegrated: true,

    denyByDefaultImplemented: true,

    exactScopeMatchingImplemented: true,

    privilegeEscalationProtectionImplemented: true,

    trustedProviderIntegrationCandidate: true,

    publicToolCount: 1,

    protectedToolCount: 7,

    callerSuppliedIdentityAllowed: false,

    wildcardScopesAllowed: false,

    implicitScopeInheritanceAllowed: false,

    authorizationResponseAdapterImplemented: false,

    liveProviderCompatibilityVerified: false,

    runtimeAuthenticationIntegrated: false,

    protectedToolsEnabled: false,

    accountAccessEnabled: false,

    administrativeAccessEnabled: false,

    tokenIssuanceEnabled: false,

    productionAuthorizationGranted: false

  });

}

// ============================================================
// END - TOOL AUTHORIZATION POLICY ENGINE V1.0.0
//
// Historical baseline: 280 validated controls.
//
// Exact tool registry.
// Deny-by-default.
// Exact OAuth scope matching.
// Internally owned trusted JWKS provider.
// Cryptographic validation before scope evaluation.
// No caller-supplied authenticated identities.
// No role-based authorization bypass.
// No wildcard scope grants.
// No implicit permission inheritance.
// No account or administrative access.
// No protected tool execution.
// No automatic network request on module import.
// No database access.
// No real token issuance.
// No Supabase configuration changes.
// No production deployment.
//
// Production Authorization: NOT GRANTED
// ============================================================
