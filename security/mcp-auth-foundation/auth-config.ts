// ============================================================
// WORKNELY MCP AUTHENTICATION CONFIGURATION FOUNDATION
// Module: 10.6.2.5.1.9.2.3.2
// Version: 1.0.0
// Architecture: Fail-Closed Authentication Configuration
// Runtime: Deno / TypeScript
// Dependencies: None
// Production Authorization: NOT GRANTED
// ============================================================

export const AUTH_FOUNDATION_VERSION = "1.0.0";

export const AUTH_FOUNDATION_MODULE =
  "10.6.2.5.1.9.2.3.2";

// ============================================================
// 01. AUTHENTICATION TYPES
// ============================================================

export type AuthMode =
  | "disabled"
  | "configured";

export type AccessLevel =
  | "public"
  | "protected"
  | "account"
  | "administrative";

export type ConfigErrorCode =
  | "INVALID_MODE"
  | "MISSING_CONFIGURATION"
  | "INVALID_CONFIGURATION"
  | "UNAPPROVED_ISSUER"
  | "UNAPPROVED_RESOURCE"
  | "INVALID_AUDIENCE"
  | "INVALID_ALGORITHM"
  | "INVALID_CLIENT_ID"
  | "INVALID_LIMIT"
  | "INVALID_SCOPE"
  | "ENVIRONMENT_UNAVAILABLE";

export type EnvReader = (
  name: string
) => string | undefined;

// ============================================================
// 02. APPROVED PUBLIC TRUST ANCHORS
// These identifiers are public, not credentials.
// ============================================================

export const TRUST_ANCHORS = Object.freeze({

  issuer:
    "https://xuyronnwsokfadnekeir.supabase.co/auth/v1",

  resource:
    "https://xuyronnwsokfadnekeir.supabase.co/functions/v1/worknely-mcp",

  jwksUri:
    "https://xuyronnwsokfadnekeir.supabase.co/auth/v1/.well-known/jwks.json",

  algorithm: "ES256",

  curve: "P-256",

  protocolVersion: "2025-11-25",

  productionAuthorizationGranted: false,

  runtimeValidatorImplemented: false,

  accountAccessEnabled: false,

  administrativeAccessEnabled: false

} as const);

// ============================================================
// 03. APPROVED ENVIRONMENT VARIABLES
// No API keys, passwords or private signing keys.
// ============================================================

export const AUTH_ENV = Object.freeze({

  mode: "WORKNELY_MCP_AUTH_MODE",

  issuer: "WORKNELY_MCP_AUTH_ISSUER",

  resource: "WORKNELY_MCP_AUTH_RESOURCE",

  audience: "WORKNELY_MCP_AUTH_AUDIENCE",

  algorithm: "WORKNELY_MCP_AUTH_ALGORITHM",

  clientIds: "WORKNELY_MCP_AUTH_CLIENT_IDS",

  scopes: "WORKNELY_MCP_AUTH_SCOPES",

  clockTolerance:
    "WORKNELY_MCP_AUTH_CLOCK_TOLERANCE_SECONDS",

  maxTokenBytes:
    "WORKNELY_MCP_AUTH_MAX_TOKEN_BYTES",

  maxTokenLifetime:
    "WORKNELY_MCP_AUTH_MAX_TOKEN_LIFETIME_SECONDS",

  jwksTimeout:
    "WORKNELY_MCP_AUTH_JWKS_TIMEOUT_MS",

  jwksCacheTtl:
    "WORKNELY_MCP_AUTH_JWKS_CACHE_TTL_SECONDS"

} as const);

// ============================================================
// 04. PLANNED SCOPE REGISTRY
// Planning only. No scope grants are issued.
// ============================================================

export const PLANNED_SCOPES = Object.freeze([

  "ats:analyze",

  "skills:analyze",

  "jobs:match",

  "resume:optimize",

  "interview:prepare",

  "coverletter:generate",

  "career:plan"

] as const);

export type WorknelyScope =
  typeof PLANNED_SCOPES[number];

export const TOOL_POLICY = Object.freeze({

  worknely_get_capabilities: Object.freeze({
    access: "public",
    requiredScope: null
  }),

  worknely_ats_analysis: Object.freeze({
    access: "protected",
    requiredScope: "ats:analyze"
  }),

  worknely_skill_gap: Object.freeze({
    access: "protected",
    requiredScope: "skills:analyze"
  }),

  worknely_job_match: Object.freeze({
    access: "protected",
    requiredScope: "jobs:match"
  }),

  worknely_resume_optimizer: Object.freeze({
    access: "protected",
    requiredScope: "resume:optimize"
  }),

  worknely_interview_prep: Object.freeze({
    access: "protected",
    requiredScope: "interview:prepare"
  }),

  worknely_cover_letter: Object.freeze({
    access: "protected",
    requiredScope: "coverletter:generate"
  }),

  worknely_career_plan: Object.freeze({
    access: "protected",
    requiredScope: "career:plan"
  })

} as const);

export type WorknelyTool =
  keyof typeof TOOL_POLICY;

// ============================================================
// 05. CONFIGURATION ERROR
// Error messages never contain environment values.
// ============================================================

export class AuthConfigError extends Error {

  readonly code: ConfigErrorCode;

  readonly field: string;

  constructor(
    code: ConfigErrorCode,
    field: string
  ) {

    super(
      `Authentication configuration rejected: ${code}`
    );

    this.name = "AuthConfigError";

    this.code = code;

    this.field = field;

  }

}

// ============================================================
// 06. IMMUTABLE CONFIGURATION TYPES
// ============================================================

export interface DisabledAuthConfig {

  readonly mode: "disabled";

  readonly protectedToolsEnabled: false;

  readonly productionAuthorizationGranted: false;

}

export interface ConfiguredAuthConfig {

  readonly mode: "configured";

  readonly issuer: string;

  readonly resource: string;

  readonly audience: string;

  readonly jwksUri: string;

  readonly algorithms: readonly ["ES256"];

  readonly clientIds: readonly string[];

  readonly scopes: readonly WorknelyScope[];

  readonly clockToleranceSeconds: number;

  readonly maxTokenBytes: number;

  readonly maxTokenLifetimeSeconds: number;

  readonly jwksTimeoutMs: number;

  readonly jwksCacheTtlSeconds: number;

  readonly requireIssuer: true;

  readonly requireAudience: true;

  readonly requireExpiration: true;

  readonly requireIssuedAt: true;

  readonly requireSubject: true;

  readonly requireClientId: true;

  readonly validateNotBeforeWhenPresent: true;

  readonly rejectIdTokens: true;

  readonly allowSymmetricAlgorithms: false;

  readonly allowTokenPassthrough: false;

  readonly allowUntrustedJwksUrls: false;

  readonly protectedToolsEnabled: false;

  readonly runtimeValidatorImplemented: false;

  readonly productionAuthorizationGranted: false;

}

export type AuthConfig =
  | DisabledAuthConfig
  | ConfiguredAuthConfig;

// ============================================================
// 07. SAFE ENVIRONMENT READER
// ============================================================

function readValue(

  reader: EnvReader,

  field: string

): string | undefined {

  let value: unknown;

  try {

    value = reader(field);

  } catch {

    throw new AuthConfigError(
      "ENVIRONMENT_UNAVAILABLE",
      field
    );

  }

  if (value === undefined) {

    return undefined;

  }

  if (

    typeof value !== "string" ||

    value.length === 0 ||

    value.length > 4096 ||

    value.trim() !== value ||

    /[\u0000-\u001F\u007F]/.test(value)

  ) {

    throw new AuthConfigError(
      "INVALID_CONFIGURATION",
      field
    );

  }

  return value;

}

function requiredValue(

  reader: EnvReader,

  field: string

): string {

  const value = readValue(
    reader,
    field
  );

  if (value === undefined) {

    throw new AuthConfigError(
      "MISSING_CONFIGURATION",
      field
    );

  }

  return value;

}

// ============================================================
// 08. STRICT NUMERIC LIMITS
// ============================================================

function readInteger(

  reader: EnvReader,

  field: string,

  defaultValue: number,

  minimum: number,

  maximum: number

): number {

  const raw = readValue(
    reader,
    field
  );

  if (raw === undefined) {

    return defaultValue;

  }

  if (!/^(0|[1-9][0-9]*)$/.test(raw)) {

    throw new AuthConfigError(
      "INVALID_LIMIT",
      field
    );

  }

  const value = Number(raw);

  if (

    !Number.isSafeInteger(value) ||

    value < minimum ||

    value > maximum

  ) {

    throw new AuthConfigError(
      "INVALID_LIMIT",
      field
    );

  }

  return value;

}

// ============================================================
// 09. EXACT TRUST ANCHOR VALIDATION
// ============================================================

function exactValue(

  reader: EnvReader,

  field: string,

  expected: string,

  errorCode: ConfigErrorCode

): string {

  const value = requiredValue(
    reader,
    field
  );

  if (value !== expected) {

    throw new AuthConfigError(
      errorCode,
      field
    );

  }

  return value;

}

// ============================================================
// 10. CLIENT ALLOWLIST
// Pre-registered client IDs only in this foundation.
// Dynamic registration is not trusted automatically.
// ============================================================

function readClientIds(

  reader: EnvReader

): readonly string[] {

  const raw = requiredValue(
    reader,
    AUTH_ENV.clientIds
  );

  const ids = raw.split(",");

  if (

    ids.length < 1 ||

    ids.length > 16

  ) {

    throw new AuthConfigError(
      "INVALID_CLIENT_ID",
      AUTH_ENV.clientIds
    );

  }

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

  for (const id of ids) {

    if (

      !uuidPattern.test(id) ||

      id ===
        "00000000-0000-0000-0000-000000000000"

    ) {

      throw new AuthConfigError(
        "INVALID_CLIENT_ID",
        AUTH_ENV.clientIds
      );

    }

  }

  if (new Set(ids).size !== ids.length) {

    throw new AuthConfigError(
      "INVALID_CLIENT_ID",
      AUTH_ENV.clientIds
    );

  }

  return Object.freeze([...ids]);

}

// ============================================================
// 11. SCOPE ALLOWLIST
// ============================================================

function readScopes(

  reader: EnvReader

): readonly WorknelyScope[] {

  const raw = requiredValue(
    reader,
    AUTH_ENV.scopes
  );

  const values = raw.split(",");

  const allowed = new Set<string>(
    PLANNED_SCOPES
  );

  if (

    values.length < 1 ||

    values.length > PLANNED_SCOPES.length ||

    new Set(values).size !== values.length ||

    values.some(
      scope => !allowed.has(scope)
    )

  ) {

    throw new AuthConfigError(
      "INVALID_SCOPE",
      AUTH_ENV.scopes
    );

  }

  return Object.freeze(

    values.map(
      scope => scope as WorknelyScope
    )

  );

}

// ============================================================
// 12. FAIL-CLOSED CONFIGURATION LOADER
// ============================================================

export function loadAuthConfig(

  reader: EnvReader

): AuthConfig {

  const mode = readValue(
    reader,
    AUTH_ENV.mode
  ) ?? "disabled";

  if (mode === "disabled") {

    return Object.freeze({

      mode: "disabled",

      protectedToolsEnabled: false,

      productionAuthorizationGranted: false

    });

  }

  if (mode !== "configured") {

    throw new AuthConfigError(
      "INVALID_MODE",
      AUTH_ENV.mode
    );

  }

  const issuer = exactValue(

    reader,

    AUTH_ENV.issuer,

    TRUST_ANCHORS.issuer,

    "UNAPPROVED_ISSUER"

  );

  const resource = exactValue(

    reader,

    AUTH_ENV.resource,

    TRUST_ANCHORS.resource,

    "UNAPPROVED_RESOURCE"

  );

  const audience = exactValue(

    reader,

    AUTH_ENV.audience,

    TRUST_ANCHORS.resource,

    "INVALID_AUDIENCE"

  );

  exactValue(

    reader,

    AUTH_ENV.algorithm,

    TRUST_ANCHORS.algorithm,

    "INVALID_ALGORITHM"

  );

  const clientIds = readClientIds(
    reader
  );

  const scopes = readScopes(
    reader
  );

  const algorithms = Object.freeze(
    ["ES256"] as const
  );

  const config: ConfiguredAuthConfig = {

    mode: "configured",

    issuer,

    resource,

    audience,

    jwksUri: TRUST_ANCHORS.jwksUri,

    algorithms,

    clientIds,

    scopes,

    clockToleranceSeconds: readInteger(

      reader,

      AUTH_ENV.clockTolerance,

      30,

      0,

      60

    ),

    maxTokenBytes: readInteger(

      reader,

      AUTH_ENV.maxTokenBytes,

      8192,

      1024,

      16384

    ),

    maxTokenLifetimeSeconds: readInteger(

      reader,

      AUTH_ENV.maxTokenLifetime,

      3600,

      60,

      3600

    ),

    jwksTimeoutMs: readInteger(

      reader,

      AUTH_ENV.jwksTimeout,

      3000,

      500,

      5000

    ),

    jwksCacheTtlSeconds: readInteger(

      reader,

      AUTH_ENV.jwksCacheTtl,

      300,

      30,

      600

    ),

    requireIssuer: true,

    requireAudience: true,

    requireExpiration: true,

    requireIssuedAt: true,

    requireSubject: true,

    requireClientId: true,

    validateNotBeforeWhenPresent: true,

    rejectIdTokens: true,

    allowSymmetricAlgorithms: false,

    allowTokenPassthrough: false,

    allowUntrustedJwksUrls: false,

    protectedToolsEnabled: false,

    runtimeValidatorImplemented: false,

    productionAuthorizationGranted: false

  };

  return Object.freeze(config);

}

// ============================================================
// 13. DENO ENVIRONMENT ADAPTER
// No environment access during module import.
// ============================================================

export function loadRuntimeAuthConfig(): AuthConfig {

  return loadAuthConfig(

    name => Deno.env.get(name)

  );

}

// ============================================================
// 14. FAIL-CLOSED FOUNDATION ACCESS POLICY
// Configuration is not proof of authentication.
// ============================================================

export type FoundationDecision = Readonly<{

  allowed: boolean;

  access: AccessLevel | "unknown";

  reason:
    | "PUBLIC_TOOL"
    | "UNKNOWN_TOOL"
    | "AUTHENTICATION_NOT_IMPLEMENTED";

}>;

export function evaluateFoundationAccess(

  toolName: unknown

): FoundationDecision {

  if (

    typeof toolName !== "string" ||

    !Object.hasOwn(
      TOOL_POLICY,
      toolName
    )

  ) {

    return Object.freeze({

      allowed: false,

      access: "unknown",

      reason: "UNKNOWN_TOOL"

    });

  }

  if (

    toolName ===
    "worknely_get_capabilities"

  ) {

    return Object.freeze({

      allowed: true,

      access: "public",

      reason: "PUBLIC_TOOL"

    });

  }

  return Object.freeze({

    allowed: false,

    access: "protected",

    reason:
      "AUTHENTICATION_NOT_IMPLEMENTED"

  });

}

// ============================================================
// 15. SANITIZED CONFIGURATION STATUS
// No client IDs, tokens or environment values exposed.
// ============================================================

export function getSafeAuthStatus(

  config: AuthConfig

) {

  return Object.freeze({

    version: AUTH_FOUNDATION_VERSION,

    module: AUTH_FOUNDATION_MODULE,

    mode: config.mode,

    configurationValidated:
      config.mode === "configured",

    runtimeValidatorImplemented: false,

    protectedToolsEnabled: false,

    accountAccessEnabled: false,

    administrativeAccessEnabled: false,

    tokenIssuanceEnabled: false,

    productionAuthorizationGranted: false

  });

}

// ============================================================
// END - AUTHENTICATION CONFIGURATION FOUNDATION V1.0.0
// Configuration only.
// No JWT signature validation.
// No token issuance.
// No network requests.
// No database access.
// No production deployment.
// ============================================================
