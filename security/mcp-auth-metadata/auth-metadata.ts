// ============================================================
// WORKNELY MCP PROTECTED RESOURCE METADATA
// Module: 10.6.2.5.1.9.2.3.3
// Version: 1.0.0
// Standards: RFC 9728 / MCP 2025-11-25
// Runtime: Deno / TypeScript
// Architecture: Isolated Metadata Foundation
// Production Authorization: NOT GRANTED
// ============================================================

import {
  TRUST_ANCHORS,
  PLANNED_SCOPES
} from "../mcp-auth-foundation/auth-config.ts";

import type {
  WorknelyScope
} from "../mcp-auth-foundation/auth-config.ts";

// ============================================================
// 01. MODULE IDENTIFICATION
// ============================================================

export const AUTH_METADATA_VERSION = "1.0.0";

export const AUTH_METADATA_MODULE =
  "10.6.2.5.1.9.2.3.3";

// ============================================================
// 02. CANONICAL RESOURCE IDENTIFIERS
// Public identifiers only. No credentials.
// ============================================================

export const METADATA_CONFIG = Object.freeze({

  resource: TRUST_ANCHORS.resource,

  issuer: TRUST_ANCHORS.issuer,

  resourceName: "Worknely MCP",

  protocolVersion:
    TRUST_ANCHORS.protocolVersion,

  wellKnownPrefix:
    "/.well-known/oauth-protected-resource",

  maxScopes:
    PLANNED_SCOPES.length,

  maxChallengeLength: 2048,

  maxRequestUrlLength: 4096,

  productionAuthorizationGranted: false,

  runtimeAuthenticationImplemented: false,

  providerResourceBindingVerified: false,

  protectedToolsEnabled: false

} as const);

// ============================================================
// 03. METADATA TYPES
// ============================================================

export interface ProtectedResourceMetadata {

  readonly resource: string;

  readonly authorization_servers:
    readonly string[];

  readonly resource_name: string;

  readonly bearer_methods_supported:
    readonly ["header"];

  readonly scopes_supported?:
    readonly WorknelyScope[];

}

export type MetadataErrorCode =
  | "INVALID_RESOURCE"
  | "INVALID_METADATA_URI"
  | "INVALID_SCOPE"
  | "DUPLICATE_SCOPE"
  | "INVALID_CHALLENGE"
  | "CHALLENGE_TOO_LARGE"
  | "INVALID_METADATA"
  | "INVALID_ISSUER";

// ============================================================
// 04. SANITIZED ERROR CLASS
// Never expose request headers or supplied values.
// ============================================================

export class AuthMetadataError extends Error {

  readonly code: MetadataErrorCode;

  constructor(code: MetadataErrorCode) {

    super(
      `Protected resource metadata rejected: ${code}`
    );

    this.name = "AuthMetadataError";

    this.code = code;

  }

}

// ============================================================
// 05. EXACT CANONICAL RESOURCE VALIDATION
// ============================================================

export function validateResourceIdentifier(

  value: unknown

): string {

  if (

    typeof value !== "string" ||

    value !== METADATA_CONFIG.resource

  ) {

    throw new AuthMetadataError(
      "INVALID_RESOURCE"
    );

  }

  return METADATA_CONFIG.resource;

}

// ============================================================
// 06. AUTHORIZATION SERVER VALIDATION
// ============================================================

export function validateIssuerIdentifier(

  value: unknown

): string {

  if (

    typeof value !== "string" ||

    value !== METADATA_CONFIG.issuer

  ) {

    throw new AuthMetadataError(
      "INVALID_ISSUER"
    );

  }

  return METADATA_CONFIG.issuer;

}

// ============================================================
// 07. RFC 9728 WELL-KNOWN URI DERIVATION
// The well-known component precedes the resource path.
// ============================================================

export function deriveMetadataUri(

  resource: unknown =
    METADATA_CONFIG.resource

): string {

  const approved =
    validateResourceIdentifier(resource);

  const url = new URL(approved);

  if (

    url.protocol !== "https:" ||

    url.username !== "" ||

    url.password !== "" ||

    url.search !== "" ||

    url.hash !== ""

  ) {

    throw new AuthMetadataError(
      "INVALID_RESOURCE"
    );

  }

  return (

    url.origin +

    METADATA_CONFIG.wellKnownPrefix +

    url.pathname

  );

}

export const PROTECTED_RESOURCE_METADATA_URI =
  deriveMetadataUri();

// ============================================================
// 08. EXACT METADATA URI VALIDATION
// Reject foreign hosts, redirects and alternate paths.
// ============================================================

export function validateMetadataUri(

  value: unknown

): string {

  if (

    typeof value !== "string" ||

    value !== PROTECTED_RESOURCE_METADATA_URI

  ) {

    throw new AuthMetadataError(
      "INVALID_METADATA_URI"
    );

  }

  return PROTECTED_RESOURCE_METADATA_URI;

}

// ============================================================
// 09. PLANNED SCOPE VALIDATION
// This does not grant or activate any scope.
// ============================================================

export function validateMetadataScopes(

  values: unknown

): readonly WorknelyScope[] {

  if (

    !Array.isArray(values) ||

    values.length < 1 ||

    values.length >
      METADATA_CONFIG.maxScopes

  ) {

    throw new AuthMetadataError(
      "INVALID_SCOPE"
    );

  }

  const allowed =
    new Set<string>(PLANNED_SCOPES);

  const seen = new Set<string>();

  const result: WorknelyScope[] = [];

  for (const value of values) {

    if (

      typeof value !== "string" ||

      !allowed.has(value)

    ) {

      throw new AuthMetadataError(
        "INVALID_SCOPE"
      );

    }

    if (seen.has(value)) {

      throw new AuthMetadataError(
        "DUPLICATE_SCOPE"
      );

    }

    seen.add(value);

    result.push(
      value as WorknelyScope
    );

  }

  return Object.freeze(result);

}

// ============================================================
// 10. BUILD PUBLIC METADATA CANDIDATE
// Unverified scopes are deliberately not advertised.
// No authorization server JWKS is misrepresented as
// the protected resource's own signing keys.
// ============================================================

export function buildProtectedResourceMetadata():

  ProtectedResourceMetadata {

  const authorizationServers =
    Object.freeze([

      validateIssuerIdentifier(
        METADATA_CONFIG.issuer
      )

    ]);

  const bearerMethods =
    Object.freeze(
      ["header"] as const
    );

  return Object.freeze({

    resource:
      validateResourceIdentifier(
        METADATA_CONFIG.resource
      ),

    authorization_servers:
      authorizationServers,

    resource_name:
      METADATA_CONFIG.resourceName,

    bearer_methods_supported:
      bearerMethods

  });

}

// ============================================================
// 11. STRICT CANDIDATE METADATA VALIDATION
// Local Worknely profile, not a generic RFC parser.
// ============================================================

export function validateProtectedResourceMetadata(

  value: unknown

): ProtectedResourceMetadata {

  if (

    value === null ||

    typeof value !== "object" ||

    Array.isArray(value)

  ) {

    throw new AuthMetadataError(
      "INVALID_METADATA"
    );

  }

  const metadata =
    value as Record<string, unknown>;

  const expectedKeys = [

    "resource",

    "authorization_servers",

    "resource_name",

    "bearer_methods_supported"

  ];

  const actualKeys =
    Reflect.ownKeys(metadata);

  if (

    actualKeys.length !==
      expectedKeys.length ||

    actualKeys.some(

      key =>

        typeof key !== "string" ||

        !expectedKeys.includes(key)

    )

  ) {

    throw new AuthMetadataError(
      "INVALID_METADATA"
    );

  }

  for (const key of expectedKeys) {

    const descriptor =
      Object.getOwnPropertyDescriptor(
        metadata,
        key
      );

    if (

      descriptor === undefined ||

      !Object.hasOwn(
        descriptor,
        "value"
      )

    ) {

      throw new AuthMetadataError(
        "INVALID_METADATA"
      );

    }

  }

  validateResourceIdentifier(
    metadata.resource
  );

  const servers =
    metadata.authorization_servers;

  if (

    !Array.isArray(servers) ||

    servers.length !== 1

  ) {

    throw new AuthMetadataError(
      "INVALID_ISSUER"
    );

  }

  validateIssuerIdentifier(
    servers[0]
  );

  if (

    metadata.resource_name !==
      METADATA_CONFIG.resourceName

  ) {

    throw new AuthMetadataError(
      "INVALID_METADATA"
    );

  }

  const methods =
    metadata.bearer_methods_supported;

  if (

    !Array.isArray(methods) ||

    methods.length !== 1 ||

    methods[0] !== "header"

  ) {

    throw new AuthMetadataError(
      "INVALID_METADATA"
    );

  }

  return buildProtectedResourceMetadata();

}

// ============================================================
// 12. SECURITY RESPONSE HEADERS
// ============================================================

function metadataHeaders(): Headers {

  return new Headers({

    "Content-Type":
      "application/json",

    "Cache-Control":
      "no-store",

    "X-Content-Type-Options":
      "nosniff",

    "Referrer-Policy":
      "no-referrer",

    "X-Frame-Options":
      "DENY"

  });

}

// ============================================================
// 13. GENERIC ERROR RESPONSES
// ============================================================

function metadataErrorResponse(

  status: number,

  code: string

): Response {

  return new Response(

    JSON.stringify({
      error: code
    }),

    {

      status,

      headers: metadataHeaders()

    }

  );

}

// ============================================================
// 14. ISOLATED METADATA REQUEST HANDLER
// No listener, routing registration or deployment.
// Returns null for requests outside the metadata route.
// ============================================================

export function handleMetadataRequest(

  request: Request

): Response | null {

  if (

    request.url.length >
      METADATA_CONFIG.maxRequestUrlLength

  ) {

    return metadataErrorResponse(

      414,

      "URI_TOO_LONG"

    );

  }

  let url: URL;

  try {

    url = new URL(request.url);

  } catch {

    return metadataErrorResponse(

      400,

      "INVALID_REQUEST_URI"

    );

  }

  const expected = new URL(

    PROTECTED_RESOURCE_METADATA_URI

  );

  if (

    url.pathname !== expected.pathname

  ) {

    return null;

  }

  if (

    url.href !==
      PROTECTED_RESOURCE_METADATA_URI

  ) {

    return metadataErrorResponse(

      400,

      "INVALID_METADATA_URI"

    );

  }

  if (request.method !== "GET") {

    const headers =
      metadataHeaders();

    headers.set("Allow", "GET");

    return new Response(

      JSON.stringify({

        error: "METHOD_NOT_ALLOWED"

      }),

      {

        status: 405,

        headers

      }

    );

  }

  try {

    const metadata =
      validateProtectedResourceMetadata(

        buildProtectedResourceMetadata()

      );

    return new Response(

      JSON.stringify(metadata),

      {

        status: 200,

        headers: metadataHeaders()

      }

    );

  } catch {

    return metadataErrorResponse(

      500,

      "METADATA_UNAVAILABLE"

    );

  }

}

// ============================================================
// 15. BEARER CHALLENGE TYPES
// ============================================================

export type BearerChallengeKind =
  | "missing_token"
  | "invalid_token"
  | "insufficient_scope";

export interface BearerChallenge {

  readonly status: 401 | 403;

  readonly header: string;

}

// ============================================================
// 16. SAFE AUTHENTICATION CHALLENGE BUILDER
// Only fixed values and approved scopes.
// No user-controlled descriptions or URLs.
// ============================================================

export function buildBearerChallenge(

  kind: BearerChallengeKind,

  requiredScopes?: readonly WorknelyScope[]

): BearerChallenge {

  if (

    kind !== "missing_token" &&

    kind !== "invalid_token" &&

    kind !== "insufficient_scope"

  ) {

    throw new AuthMetadataError(
      "INVALID_CHALLENGE"
    );

  }

  const parameters: string[] = [

    `resource_metadata="${validateMetadataUri(
      PROTECTED_RESOURCE_METADATA_URI
    )}"`

  ];

  let status: 401 | 403 = 401;

  if (kind === "invalid_token") {

    parameters.push(

      'error="invalid_token"'

    );

  }

  if (kind === "insufficient_scope") {

    status = 403;

    parameters.push(

      'error="insufficient_scope"'

    );

    if (requiredScopes === undefined) {

      throw new AuthMetadataError(
        "INVALID_SCOPE"
      );

    }

  }

  if (requiredScopes !== undefined) {

    const scopes =
      validateMetadataScopes(
        requiredScopes
      );

    parameters.push(

      `scope="${scopes.join(" ")}"`

    );

  }

  const header =

    "Bearer " +

    parameters.join(", ");

  if (

    header.length >
      METADATA_CONFIG.maxChallengeLength ||

    /[\r\n\u0000]/.test(header)

  ) {

    throw new AuthMetadataError(
      "CHALLENGE_TOO_LARGE"
    );

  }

  return Object.freeze({

    status,

    header

  });

}

// ============================================================
// 17. ISOLATED AUTHENTICATION ERROR RESPONSE
// This constructs responses only.
// It does not authenticate or authorize requests.
// ============================================================

export function createBearerChallengeResponse(

  kind: BearerChallengeKind,

  requiredScopes?: readonly WorknelyScope[]

): Response {

  const challenge =
    buildBearerChallenge(

      kind,

      requiredScopes

    );

  const headers =
    metadataHeaders();

  headers.set(

    "WWW-Authenticate",

    challenge.header

  );

  const error =

    kind === "missing_token"

      ? "AUTHENTICATION_REQUIRED"

      : kind === "invalid_token"

      ? "INVALID_TOKEN"

      : "INSUFFICIENT_SCOPE";

  return new Response(

    JSON.stringify({ error }),

    {

      status: challenge.status,

      headers

    }

  );

}

// ============================================================
// 18. SAFE MODULE STATUS
// ============================================================

export function getSafeMetadataStatus() {

  return Object.freeze({

    version:
      AUTH_METADATA_VERSION,

    module:
      AUTH_METADATA_MODULE,

    metadataCandidateImplemented: true,

    metadataRoutePublished: false,

    metadataRuntimeIntegrated: false,

    authorizationServerConfigured: true,

    scopesAdvertised: false,

    providerResourceBindingVerified: false,

    runtimeAuthenticationImplemented: false,

    protectedToolsEnabled: false,

    tokenIssuanceEnabled: false,

    productionAuthorizationGranted: false

  });

}

// ============================================================
// END - PROTECTED RESOURCE METADATA V1.0.0
// RFC 9728 metadata candidate.
// No external network requests.
// No environment access.
// No token issuance.
// No JWT validation.
// No database access.
// No runtime listener.
// No production deployment.
// ============================================================
