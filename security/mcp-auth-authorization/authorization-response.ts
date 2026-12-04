// ============================================================
// WORKNELY MCP AUTHORIZATION RESPONSE ADAPTER
// Module: 10.6.2.5.1.9.2.3.5.2
// Version: 1.0.0
// Protocol: MCP 2025-11-25
// Standards: RFC 6750 / RFC 9728 / JSON-RPC 2.0
// Historical Baseline: 280
// Runtime: Deno / TypeScript
// Production Authorization: NOT GRANTED
// ============================================================

import {
  TRUST_ANCHORS
} from "../mcp-auth-foundation/auth-config.ts";

import type {
  WorknelyScope
} from "../mcp-auth-foundation/auth-config.ts";

import {
  buildBearerChallenge,
  PROTECTED_RESOURCE_METADATA_URI
} from "../mcp-auth-metadata/auth-metadata.ts";

import type {
  BearerChallengeKind
} from "../mcp-auth-metadata/auth-metadata.ts";

import {
  resolveToolPolicy
} from "./tool-authorization.ts";

import type {
  AuthorizationReason,
  ToolAuthorizationDecision
} from "./tool-authorization.ts";

// ============================================================
// 01. MODULE IDENTITY
// ============================================================

export const AUTHORIZATION_RESPONSE_VERSION = "1.0.0";

export const AUTHORIZATION_RESPONSE_MODULE =
  "10.6.2.5.1.9.2.3.5.2";

// ============================================================
// 02. IMMUTABLE RESPONSE SECURITY POLICY
// ============================================================

export const AUTHORIZATION_RESPONSE_POLICY = Object.freeze({

  protocolVersion: TRUST_ANCHORS.protocolVersion,

  resource: TRUST_ANCHORS.resource,

  resourceMetadataUri: PROTECTED_RESOURCE_METADATA_URI,

  maxRpcIdLength: 256,

  maxChallengeLength: 2048,

  maxResponseBytes: 8192,

  denyByDefault: true,

  exactScopeMatching: true,

  arbitraryHeadersAllowed: false,

  arbitraryErrorMessagesAllowed: false,

  tokenDisclosureAllowed: false,

  identityDisclosureAllowed: false,

  stackTraceDisclosureAllowed: false,

  internalErrorDisclosureAllowed: false,

  callerSuppliedMetadataUriAllowed: false,

  callerSuppliedScopesAllowed: false,

  redirectsAllowed: false,

  responseCachingAllowed: false,

  protectedToolsEnabled: false,

  runtimeAuthenticationIntegrated: false,

  productionAuthorizationGranted: false

} as const);

// ============================================================
// 03. PUBLIC RESPONSE TYPES
// ============================================================

export type AuthorizationHttpStatus =
  | 401
  | 403
  | 404
  | 503;

export type PublicAuthorizationError =
  | "AUTHENTICATION_REQUIRED"
  | "INVALID_TOKEN"
  | "INSUFFICIENT_SCOPE"
  | "ACCESS_DENIED"
  | "TOOL_NOT_FOUND"
  | "SERVICE_UNAVAILABLE";

export type AuthorizationRpcId =
  | string
  | number
  | null;

export type AuthorizationRpcErrorCode =
  | -32001
  | -32003
  | -32004
  | -32005;

export interface AuthorizationErrorDescriptor {

  readonly status: AuthorizationHttpStatus;

  readonly error: PublicAuthorizationError;

  readonly message: string;

  readonly rpcCode: AuthorizationRpcErrorCode;

  readonly challenge: string | null;

}

export interface AuthorizationHttpError {

  readonly error: PublicAuthorizationError;

  readonly message: string;

}

export interface AuthorizationJsonRpcError {

  readonly jsonrpc: "2.0";

  readonly id: AuthorizationRpcId;

  readonly error: {

    readonly code: AuthorizationRpcErrorCode;

    readonly message: string;

    readonly data: {

      readonly error: PublicAuthorizationError;

    };

  };

}

// ============================================================
// 04. FIXED PUBLIC ERROR MESSAGES
//
// No request values or internal exception messages.
// ============================================================

const PUBLIC_MESSAGES = Object.freeze({

  AUTHENTICATION_REQUIRED:
    "Authentication is required.",

  INVALID_TOKEN:
    "The access token is invalid or expired.",

  INSUFFICIENT_SCOPE:
    "Additional authorization is required.",

  ACCESS_DENIED:
    "Access denied.",

  TOOL_NOT_FOUND:
    "The requested tool is unavailable.",

  SERVICE_UNAVAILABLE:
    "The service is temporarily unavailable."

} as const);

// ============================================================
// 05. APPLICATION-SPECIFIC JSON-RPC ERROR CODES
//
// These are Worknely server error codes.
// They are not represented as official MCP codes.
// ============================================================

export const AUTHORIZATION_RPC_CODES = Object.freeze({

  authenticationRequired: -32001,

  accessDenied: -32003,

  toolNotFound: -32004,

  serviceUnavailable: -32005

} as const);

// ============================================================
// 06. STRICT DECISION FIELD INVENTORY
//
// Only the exact engine decision shape is accepted.
// No arbitrary data, credentials or identity objects.
// ============================================================

const DECISION_FIELDS = Object.freeze([

  "tool",

  "access",

  "policySatisfied",

  "authenticated",

  "requiredScope",

  "reason",

  "status",

  "executionAllowed",

  "productionAuthorizationGranted"

] as const);

// ============================================================
// 07. APPROVED INTERNAL REASONS
// ============================================================

const APPROVED_REASONS:
  readonly AuthorizationReason[] = Object.freeze([

    "PUBLIC_TOOL",

    "SCOPE_REQUIREMENTS_SATISFIED",

    "UNKNOWN_TOOL",

    "AUTHENTICATION_DISABLED",

    "AUTHENTICATION_REQUIRED",

    "INVALID_TOKEN",

    "INVALID_IDENTITY",

    "INSUFFICIENT_SCOPE",

    "SCOPE_NOT_CONFIGURED",

    "AUTHORIZATION_UNAVAILABLE",

    "ENGINE_CLOSED"

  ]);

// ============================================================
// 08. SAFE DECISION SNAPSHOT
//
// Reject accessors, inherited properties, symbols,
// mutable objects and unexpected fields.
//
// Structural validation is not cryptographic proof
// of authorization or decision provenance.
// ============================================================

function snapshotDecision(

  value: unknown

): ToolAuthorizationDecision | null {

  try {

    if (

      value === null ||

      typeof value !== "object" ||

      Array.isArray(value) ||

      !Object.isFrozen(value)

    ) {

      return null;

    }

    const prototype = Object.getPrototypeOf(value);

    if (

      prototype !== Object.prototype &&

      prototype !== null

    ) {

      return null;

    }

    const keys = Reflect.ownKeys(value);

    if (

      keys.length !== DECISION_FIELDS.length ||

      keys.some(

        key =>

          typeof key !== "string" ||

          !DECISION_FIELDS.some(

            field => field === key

          )

      )

    ) {

      return null;

    }

    const snapshot: Record<string, unknown> =
      Object.create(null);

    for (const field of DECISION_FIELDS) {

      const descriptor =
        Object.getOwnPropertyDescriptor(

          value,

          field

        );

      if (

        descriptor === undefined ||

        !Object.hasOwn(descriptor, "value") ||

        descriptor.writable !== false ||

        descriptor.configurable !== false

      ) {

        return null;

      }

      snapshot[field] = descriptor.value;

    }

    if (

      snapshot.executionAllowed !== false ||

      snapshot.productionAuthorizationGranted !== false ||

      typeof snapshot.policySatisfied !== "boolean" ||

      typeof snapshot.authenticated !== "boolean" ||

      !APPROVED_REASONS.some(

        reason => reason === snapshot.reason

      )

    ) {

      return null;

    }

    if (

      snapshot.status !== 200 &&

      snapshot.status !== 401 &&

      snapshot.status !== 403 &&

      snapshot.status !== 404 &&

      snapshot.status !== 503

    ) {

      return null;

    }

    if (snapshot.tool === null) {

      if (

        snapshot.access !== "unknown" ||

        snapshot.requiredScope !== null

      ) {

        return null;

      }

    } else {

      const policy =
        resolveToolPolicy(snapshot.tool);

      if (

        policy === null ||

        snapshot.access !== policy.access ||

        snapshot.requiredScope !==
          policy.requiredScope

      ) {

        return null;

      }

    }

    return Object.freeze(

      snapshot

    ) as unknown as ToolAuthorizationDecision;

  } catch {

    return null;

  }

}

// ============================================================
// 09. DECISION CONSISTENCY VALIDATION
//
// Every internal reason must match its expected
// HTTP status and authentication state.
// ============================================================

function isConsistentDecision(

  value: ToolAuthorizationDecision

): boolean {

  const protectedTool =

    value.access === "protected" &&

    value.tool !== null &&

    value.requiredScope !== null;

  const unknownTool =

    value.access === "unknown" &&

    value.tool === null &&

    value.requiredScope === null;

  switch (value.reason) {

    case "PUBLIC_TOOL":

      return (

        value.status === 200 &&

        value.access === "public" &&

        value.tool !== null &&

        value.requiredScope === null &&

        value.policySatisfied === true &&

        value.authenticated === false

      );

    case "SCOPE_REQUIREMENTS_SATISFIED":

      return (

        value.status === 200 &&

        protectedTool &&

        value.policySatisfied === true &&

        value.authenticated === true

      );

    case "UNKNOWN_TOOL":

      return (

        value.status === 404 &&

        unknownTool &&

        value.policySatisfied === false &&

        value.authenticated === false

      );

    case "AUTHENTICATION_REQUIRED":

    case "INVALID_TOKEN":

    case "INVALID_IDENTITY":

      return (

        value.status === 401 &&

        protectedTool &&

        value.policySatisfied === false &&

        value.authenticated === false

      );

    case "INSUFFICIENT_SCOPE":

      return (

        value.status === 403 &&

        protectedTool &&

        value.policySatisfied === false &&

        value.authenticated === true

      );

    case "SCOPE_NOT_CONFIGURED":

      return (

        value.status === 403 &&

        protectedTool &&

        value.policySatisfied === false &&

        value.authenticated === false

      );

    case "AUTHENTICATION_DISABLED":

      return (

        value.status === 503 &&

        protectedTool &&

        value.policySatisfied === false &&

        value.authenticated === false

      );

    case "AUTHORIZATION_UNAVAILABLE":

      return (

        value.status === 503 &&

        value.policySatisfied === false &&

        value.authenticated === false

      );

    case "ENGINE_CLOSED":

      return (

        value.status === 503 &&

        (protectedTool || unknownTool) &&

        value.policySatisfied === false &&

        value.authenticated === false

      );

    default:

      return false;

  }

}

// ============================================================
// 10. SAFE PUBLIC ERROR DESCRIPTOR
// ============================================================

function createDescriptor(

  status: AuthorizationHttpStatus,

  error: PublicAuthorizationError,

  rpcCode: AuthorizationRpcErrorCode,

  challenge: string | null = null

): AuthorizationErrorDescriptor {

  return Object.freeze({

    status,

    error,

    message: PUBLIC_MESSAGES[error],

    rpcCode,

    challenge

  });

}

// ============================================================
// 11. FAIL-CLOSED FALLBACK
//
// No exception details.
// No authentication challenge.
// No information about internal infrastructure.
// ============================================================

function unavailableDescriptor():

  AuthorizationErrorDescriptor {

  return createDescriptor(

    503,

    "SERVICE_UNAVAILABLE",

    AUTHORIZATION_RPC_CODES.serviceUnavailable

  );

}

// ============================================================
// 12. TRUSTED SCOPE CHALLENGE CONSTRUCTION
//
// Scope is resolved from the immutable tool registry.
// Never accept scopes directly from request parameters.
// ============================================================

function createScopeChallenge(

  kind: BearerChallengeKind,

  scope: WorknelyScope,

  expectedStatus: 401 | 403

): string {

  const challenge = buildBearerChallenge(

    kind,

    Object.freeze([scope])

  );

  if (

    challenge.status !== expectedStatus ||

    typeof challenge.header !== "string" ||

    challenge.header.length === 0 ||

    challenge.header.length >

      AUTHORIZATION_RESPONSE_POLICY.maxChallengeLength ||

    !challenge.header.startsWith("Bearer ") ||

    /[\r\n\u0000]/.test(challenge.header)

  ) {

    throw new Error(

      "Authorization challenge rejected"

    );

  }

  return challenge.header;

}

// ============================================================
// 13. AUTHORIZATION DECISION MAPPING
//
// All successful policy evaluations remain blocked
// because production execution is not authorized.
// ============================================================

export function describeAuthorizationDecision(

  input: unknown

): AuthorizationErrorDescriptor {

  try {

    const value = snapshotDecision(input);

    if (

      value === null ||

      !isConsistentDecision(value)

    ) {

      return unavailableDescriptor();

    }

    const policy = value.tool === null

      ? null

      : resolveToolPolicy(value.tool);

    const scope = policy?.requiredScope ?? null;

    switch (value.reason) {

      case "AUTHENTICATION_REQUIRED":

        if (scope === null) {

          return unavailableDescriptor();

        }

        return createDescriptor(

          401,

          "AUTHENTICATION_REQUIRED",

          AUTHORIZATION_RPC_CODES.authenticationRequired,

          createScopeChallenge(

            "missing_token",

            scope,

            401

          )

        );

      case "INVALID_TOKEN":

      case "INVALID_IDENTITY":

        if (scope === null) {

          return unavailableDescriptor();

        }

        return createDescriptor(

          401,

          "INVALID_TOKEN",

          AUTHORIZATION_RPC_CODES.authenticationRequired,

          createScopeChallenge(

            "invalid_token",

            scope,

            401

          )

        );

      case "INSUFFICIENT_SCOPE":

        if (scope === null) {

          return unavailableDescriptor();

        }

        return createDescriptor(

          403,

          "INSUFFICIENT_SCOPE",

          AUTHORIZATION_RPC_CODES.accessDenied,

          createScopeChallenge(

            "insufficient_scope",

            scope,

            403

          )

        );

      case "SCOPE_NOT_CONFIGURED":

        // Requesting more scopes cannot enable a scope
        // that is unavailable in server configuration.

        return createDescriptor(

          403,

          "ACCESS_DENIED",

          AUTHORIZATION_RPC_CODES.accessDenied

        );

      case "UNKNOWN_TOOL":

        return createDescriptor(

          404,

          "TOOL_NOT_FOUND",

          AUTHORIZATION_RPC_CODES.toolNotFound

        );

      case "PUBLIC_TOOL":

      case "SCOPE_REQUIREMENTS_SATISFIED":

        // Policy satisfaction is not an execution grant.
        // This isolated adapter cannot execute any tool.

        return unavailableDescriptor();

      case "AUTHENTICATION_DISABLED":

      case "AUTHORIZATION_UNAVAILABLE":

      case "ENGINE_CLOSED":

      default:

        return unavailableDescriptor();

    }

  } catch {

    return unavailableDescriptor();

  }

}

// ============================================================
// 14. FIXED SECURITY RESPONSE HEADERS
//
// No arbitrary header injection.
// No CORS wildcard.
// No cookies.
// No redirects.
// ============================================================

function createSecurityHeaders(): Headers {

  return new Headers({

    "Content-Type":

      "application/json; charset=utf-8",

    "Cache-Control":

      "no-store",

    "Pragma":

      "no-cache",

    "X-Content-Type-Options":

      "nosniff",

    "Referrer-Policy":

      "no-referrer",

    "X-Frame-Options":

      "DENY",

    "Content-Security-Policy":

      "default-src 'none'; frame-ancestors 'none'"

  });

}

// ============================================================
// 15. BOUNDED JSON SERIALIZATION
//
// Only internally constructed response objects.
// ============================================================

function serializeResponse(

  body: AuthorizationHttpError |
    AuthorizationJsonRpcError

): string {

  const serialized = JSON.stringify(body);

  const bytes = new TextEncoder().encode(

    serialized

  );

  if (

    bytes.byteLength >

      AUTHORIZATION_RESPONSE_POLICY.maxResponseBytes

  ) {

    throw new Error(

      "Authorization response rejected"

    );

  }

  return serialized;

}

// ============================================================
// 16. SANITIZED HTTP RESPONSE BUILDER
//
// OAuth errors remain at the HTTP transport level.
// ============================================================

export function createAuthorizationHttpResponse(

  input: unknown

): Response {

  try {

    const descriptor =

      describeAuthorizationDecision(input);

    const headers = createSecurityHeaders();

    if (descriptor.challenge !== null) {

      headers.set(

        "WWW-Authenticate",

        descriptor.challenge

      );

    }

    const body: AuthorizationHttpError =

      Object.freeze({

        error: descriptor.error,

        message: descriptor.message

      });

    return new Response(

      serializeResponse(body),

      {

        status: descriptor.status,

        headers

      }

    );

  } catch {

    return createUnavailableHttpResponse();

  }

}

// ============================================================
// 17. JSON-RPC REQUEST ID VALIDATION
//
// The ID is only a correlation value.
// Never use it as identity or authorization evidence.
//
// Only pass IDs from previously validated requests.
// ============================================================

export function sanitizeAuthorizationRpcId(

  value: unknown

): AuthorizationRpcId {

  if (typeof value === "string") {

    if (

      value.length >

        AUTHORIZATION_RESPONSE_POLICY.maxRpcIdLength ||

      /[\u0000-\u001F\u007F]/.test(value)

    ) {

      return null;

    }

    return value;

  }

  if (

    typeof value === "number" &&

    Number.isSafeInteger(value)

  ) {

    return value;

  }

  return null;

}

// ============================================================
// 18. IMMUTABLE JSON-RPC ERROR CONSTRUCTION
//
// No result object.
// No isError tool result.
// No raw token, subject, client ID or internal reason.
//
// Only for validated JSON-RPC requests.
// Notifications must not receive JSON-RPC responses.
// ============================================================

export function createAuthorizationJsonRpcError(

  input: unknown,

  requestId: unknown

): AuthorizationJsonRpcError {

  const descriptor =

    describeAuthorizationDecision(input);

  const id = sanitizeAuthorizationRpcId(

    requestId

  );

  return Object.freeze({

    jsonrpc: "2.0",

    id,

    error: Object.freeze({

      code: descriptor.rpcCode,

      message: descriptor.message,

      data: Object.freeze({

        error: descriptor.error

      })

    })

  });

}

// ============================================================
// 19. OPTIONAL JSON-RPC HTTP ERROR RESPONSE
//
// The caller must establish that the input was a
// validated JSON-RPC request, not a notification.
//
// HTTP status and WWW-Authenticate are preserved.
// This function does not replace transport validation.
// ============================================================

export function createAuthorizationJsonRpcResponse(

  input: unknown,

  requestId: unknown

): Response {

  try {

    const descriptor =

      describeAuthorizationDecision(input);

    const headers = createSecurityHeaders();

    if (descriptor.challenge !== null) {

      headers.set(

        "WWW-Authenticate",

        descriptor.challenge

      );

    }

    const body: AuthorizationJsonRpcError =

      Object.freeze({

        jsonrpc: "2.0",

        id: sanitizeAuthorizationRpcId(

          requestId

        ),

        error: Object.freeze({

          code: descriptor.rpcCode,

          message: descriptor.message,

          data: Object.freeze({

            error: descriptor.error

          })

        })

      });

    return new Response(

      serializeResponse(body),

      {

        status: descriptor.status,

        headers

      }

    );

  } catch {

    return createUnavailableHttpResponse();

  }

}

// ============================================================
// 20. SAFE UNAVAILABLE RESPONSE
//
// Fixed fallback independent of supplied input.
// ============================================================

export function createUnavailableHttpResponse():

  Response {

  const descriptor = unavailableDescriptor();

  return new Response(

    JSON.stringify({

      error: descriptor.error,

      message: descriptor.message

    }),

    {

      status: 503,

      headers: createSecurityHeaders()

    }

  );

}

// ============================================================
// 21. SAFE MODULE STATUS
//
// No user identifiers.
// No credentials.
// No runtime authorization claims.
// ============================================================

export function getSafeAuthorizationResponseStatus() {

  return Object.freeze({

    version: AUTHORIZATION_RESPONSE_VERSION,

    module: AUTHORIZATION_RESPONSE_MODULE,

    protocolVersion:

      AUTHORIZATION_RESPONSE_POLICY.protocolVersion,

    authorizationResponseAdapterImplemented: true,

    httpErrorMappingImplemented: true,

    jsonRpcErrorMappingImplemented: true,

    bearerChallengesImplemented: true,

    scopeChallengesImplemented: true,

    protectedResourceMetadataIntegrated: true,

    decisionConsistencyValidationImplemented: true,

    denyByDefaultImplemented: true,

    fixedPublicErrorMessages: true,

    tokenDisclosureAllowed: false,

    identityDisclosureAllowed: false,

    arbitraryHeadersAllowed: false,

    arbitraryErrorMessagesAllowed: false,

    stackTraceDisclosureAllowed: false,

    responseCachingAllowed: false,

    notificationRoutingIntegrated: false,

    metadataRoutePublished: false,

    liveProviderCompatibilityVerified: false,

    runtimeAuthenticationIntegrated: false,

    protectedToolsEnabled: false,

    tokenIssuanceEnabled: false,

    productionAuthorizationGranted: false

  });

}

// ============================================================
// END - MCP AUTHORIZATION RESPONSE ADAPTER V1.0.0
//
// Historical baseline: 280 validated controls.
//
// Strict authorization decision validation.
// Deny-by-default response mapping.
// HTTP 401 / 403 / 404 / 503.
// RFC 6750 Bearer authentication challenges.
// RFC 9728 protected resource metadata reference.
// Exact registry-derived scope challenges.
// Fixed public error messages.
// Application-specific JSON-RPC server errors.
// Bounded JSON serialization.
// Security response headers.
// No arbitrary header injection.
// No raw token disclosure.
// No identity or credential disclosure.
// No internal exception disclosure.
// No successful protected tool execution.
// No external network requests.
// No environment access.
// No database access.
// No token issuance.
// No Supabase configuration changes.
// No production deployment.
//
// Production Authorization: NOT GRANTED
// ============================================================
