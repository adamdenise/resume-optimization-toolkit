// ============================================================
// WORKNELY MCP TRUSTED JWKS RETRIEVAL & CACHE ENGINE
// Module: 10.6.2.5.1.9.2.3.4.2
// Version: 1.0.0
// Runtime: Deno / TypeScript / Web Crypto
// Architecture: Trusted JWKS Provider / Fail-Closed Cache
// Production Authorization: NOT GRANTED
// ============================================================

import {
  TRUST_ANCHORS,
  AUTH_ENV,
  loadAuthConfig
} from "../mcp-auth-foundation/auth-config.ts";

import type {
  AuthConfig,
  ConfiguredAuthConfig
} from "../mcp-auth-foundation/auth-config.ts";

import {
  JWT_SECURITY_LIMITS,
  JwtValidationError,
  parseStrictJson,
  selectVerificationJwk,
  validateBearerAuthorization
} from "./jwt-validator.ts";

import type {
  JwtValidationResult
} from "./jwt-validator.ts";

// ============================================================
// 01. MODULE IDENTIFICATION
// ============================================================

export const JWKS_PROVIDER_VERSION = "1.0.0";

export const JWKS_PROVIDER_MODULE =
  "10.6.2.5.1.9.2.3.4.2";

// ============================================================
// 02. SECURITY POLICY
// ============================================================

export const JWKS_PROVIDER_POLICY = Object.freeze({

  issuer: TRUST_ANCHORS.issuer,

  endpoint: TRUST_ANCHORS.jwksUri,

  algorithm: "ES256",

  curve: "P-256",

  maxResponseBytes:
    JWT_SECURITY_LIMITS.maxJwksBytes,

  maxKeys:
    JWT_SECURITY_LIMITS.maxJwksKeys,

  minTimeoutMs: 500,

  maxTimeoutMs: 5000,

  minCacheTtlSeconds: 30,

  maxCacheTtlSeconds: 600,

  refreshCooldownMs: 30000,

  failureCooldownMs: 5000,

  maxCacheControlLength: 1024,

  redirectsAllowed: false,

  staleKeysAllowed: false,

  clientProvidedUrlsAllowed: false,

  clientProvidedKeysAllowed: false,

  persistentStorageEnabled: false,

  productionAuthorizationGranted: false

} as const);

// ============================================================
// 03. SANITIZED ERROR TYPES
// ============================================================

export type JwksProviderErrorCode =
  | "AUTHENTICATION_DISABLED"
  | "INVALID_CONFIGURATION"
  | "INVALID_ENDPOINT"
  | "INVALID_CLOCK"
  | "INVALID_KEY_ID"
  | "JWKS_TIMEOUT"
  | "JWKS_NETWORK_FAILURE"
  | "JWKS_HTTP_FAILURE"
  | "JWKS_REDIRECT_REJECTED"
  | "JWKS_INVALID_CONTENT_TYPE"
  | "JWKS_INVALID_CONTENT_LENGTH"
  | "JWKS_RESPONSE_TOO_LARGE"
  | "JWKS_EMPTY_RESPONSE"
  | "JWKS_INVALID_UTF8"
  | "JWKS_INVALID_DOCUMENT"
  | "JWKS_DUPLICATE_KEY_ID"
  | "JWKS_PRIVATE_KEY_REJECTED"
  | "JWKS_NO_SUPPORTED_KEYS"
  | "JWKS_INVALID_CACHE_CONTROL"
  | "JWKS_KEY_NOT_FOUND"
  | "JWKS_REFRESH_THROTTLED"
  | "JWKS_PROVIDER_UNAVAILABLE"
  | "JWKS_PROVIDER_CLOSED";

export class JwksProviderError extends Error {

  readonly code: JwksProviderErrorCode;

  constructor(code: JwksProviderErrorCode) {

    super(`JWKS provider rejected: ${code}`);

    this.name = "JwksProviderError";

    this.code = code;

  }

}

function reject(
  code: JwksProviderErrorCode
): never {

  throw new JwksProviderError(code);

}

// ============================================================
// 04. INTERNAL TYPES
// ============================================================

type JsonRecord = Record<string, unknown>;

export type JwksFetch = (

  input: string,

  init: RequestInit

) => Promise<Response>;

export type JwksClock = () => number;

export interface JwksProviderDependencies {

  readonly fetcher?: JwksFetch;

  readonly clock?: JwksClock;

}

interface ValidatedJwksDocument {

  readonly json: string;

  readonly keyIds: readonly string[];

}

interface CachedJwks {

  readonly json: string;

  readonly keyIds: readonly string[];

  readonly fetchedAt: number;

  readonly expiresAt: number;

}

interface RetrievedJwks {

  readonly document: ValidatedJwksDocument;

  readonly ttlMs: number;

}

export interface JwksProviderStatus {

  readonly version: string;

  readonly module: string;

  readonly cacheAvailable: boolean;

  readonly cachedKeyCount: number;

  readonly refreshInProgress: boolean;

  readonly closed: boolean;

  readonly productionAuthorizationGranted: false;

}

export type TrustedBearerValidationResult =

  | JwtValidationResult

  | Readonly<{

      valid: false;

      error: "JWKS_PROVIDER_UNAVAILABLE";

    }>;

// ============================================================
// 05. SAFE RECORD HELPERS
// ============================================================

function isRecord(

  value: unknown

): value is JsonRecord {

  return (

    value !== null &&

    typeof value === "object" &&

    !Array.isArray(value)

  );

}

function own(

  record: JsonRecord,

  key: string

): unknown {

  return Object.hasOwn(record, key)

    ? record[key]

    : undefined;

}

// ============================================================
// 06. EXACT TRUSTED ENDPOINT
// No caller-controlled URL or redirect destination.
// ============================================================

export function validateTrustedJwksEndpoint(

  value: unknown

): string {

  if (

    typeof value !== "string" ||

    value !== TRUST_ANCHORS.jwksUri

  ) {

    reject("INVALID_ENDPOINT");

  }

  let url: URL;

  try {

    url = new URL(value);

  } catch {

    reject("INVALID_ENDPOINT");

  }

  if (

    url.protocol !== "https:" ||

    url.username !== "" ||

    url.password !== "" ||

    url.search !== "" ||

    url.hash !== "" ||

    url.href !== TRUST_ANCHORS.jwksUri

  ) {

    reject("INVALID_ENDPOINT");

  }

  return TRUST_ANCHORS.jwksUri;

}

// ============================================================
// 07. CONFIGURATION REVALIDATION
// ============================================================

function validateProviderConfig(

  config: AuthConfig

): ConfiguredAuthConfig {

  if (config.mode === "disabled") {

    reject("AUTHENTICATION_DISABLED");

  }

  try {

    if (

      config.mode !== "configured" ||

      config.issuer !== TRUST_ANCHORS.issuer ||

      config.resource !== TRUST_ANCHORS.resource ||

      config.audience !== TRUST_ANCHORS.resource ||

      config.jwksUri !== TRUST_ANCHORS.jwksUri ||

      config.algorithms.length !== 1 ||

      config.algorithms[0] !== "ES256" ||

      config.allowSymmetricAlgorithms !== false ||

      config.allowTokenPassthrough !== false ||

      config.allowUntrustedJwksUrls !== false ||

      config.rejectIdTokens !== true ||

      config.protectedToolsEnabled !== false ||

      config.productionAuthorizationGranted !== false

    ) {

      reject("INVALID_CONFIGURATION");

    }

    validateTrustedJwksEndpoint(config.jwksUri);

    const values: Record<string, string> = {

      [AUTH_ENV.mode]: "configured",

      [AUTH_ENV.issuer]: config.issuer,

      [AUTH_ENV.resource]: config.resource,

      [AUTH_ENV.audience]: config.audience,

      [AUTH_ENV.algorithm]: "ES256",

      [AUTH_ENV.clientIds]:
        config.clientIds.join(","),

      [AUTH_ENV.scopes]:
        config.scopes.join(","),

      [AUTH_ENV.clockTolerance]:
        String(config.clockToleranceSeconds),

      [AUTH_ENV.maxTokenBytes]:
        String(config.maxTokenBytes),

      [AUTH_ENV.maxTokenLifetime]:
        String(config.maxTokenLifetimeSeconds),

      [AUTH_ENV.jwksTimeout]:
        String(config.jwksTimeoutMs),

      [AUTH_ENV.jwksCacheTtl]:
        String(config.jwksCacheTtlSeconds)

    };

    const validated = loadAuthConfig(

      name => values[name]

    );

    if (validated.mode !== "configured") {

      reject("INVALID_CONFIGURATION");

    }

    return validated;

  } catch {

    reject("INVALID_CONFIGURATION");

  }

}

// ============================================================
// 08. KEY IDENTIFIER VALIDATION
// ============================================================

function validateKeyId(

  value: unknown

): string {

  if (

    typeof value !== "string" ||

    value.length < 1 ||

    value.length >
      JWT_SECURITY_LIMITS.maxKeyIdLength ||

    !/^[A-Za-z0-9_-]+$/.test(value)

  ) {

    reject("INVALID_KEY_ID");

  }

  return value;

}

// ============================================================
// 09. PUBLIC JWKS DOCUMENT VALIDATION
// Unsupported public keys are not used.
// Private or symmetric key material rejects the document.
// ============================================================

export function validateJwksDocument(

  json: string

): ValidatedJwksDocument {

  let document: unknown;

  try {

    document = parseStrictJson(

      json,

      JWKS_PROVIDER_POLICY.maxResponseBytes

    );

  } catch {

    reject("JWKS_INVALID_DOCUMENT");

  }

  if (!isRecord(document)) {

    reject("JWKS_INVALID_DOCUMENT");

  }

  const keys = own(document, "keys");

  if (

    !Array.isArray(keys) ||

    keys.length < 1 ||

    keys.length > JWKS_PROVIDER_POLICY.maxKeys

  ) {

    reject("JWKS_INVALID_DOCUMENT");

  }

  const privateFields = [

    "d",

    "p",

    "q",

    "dp",

    "dq",

    "qi",

    "oth",

    "k"

  ];

  const seen = new Set<string>();

  const supported: (JsonWebKey & { kid: string })[] = [];

  const keyIds: string[] = [];

  for (const key of keys) {

    if (!isRecord(key)) {

      reject("JWKS_INVALID_DOCUMENT");

    }

    for (const field of privateFields) {

      if (Object.hasOwn(key, field)) {

        reject("JWKS_PRIVATE_KEY_REJECTED");

      }

    }

    if (own(key, "kty") === "oct") {

      reject("JWKS_PRIVATE_KEY_REJECTED");

    }

    const keyId = validateKeyId(

      own(key, "kid")

    );

    if (seen.has(keyId)) {

      reject("JWKS_DUPLICATE_KEY_ID");

    }

    seen.add(keyId);

    if (

      own(key, "kty") !== "EC" ||

      own(key, "crv") !== "P-256" ||

      own(key, "alg") !== "ES256"

    ) {

      continue;

    }

    let validated: JsonWebKey;

    try {

      validated = selectVerificationJwk(

        JSON.stringify({

          keys: [key]

        }),

        keyId

      );

    } catch {

      reject("JWKS_INVALID_DOCUMENT");

    }

    supported.push({

      ...validated,

      kid: keyId,

      use: "sig"

    });

    keyIds.push(keyId);

  }

  if (supported.length === 0) {

    reject("JWKS_NO_SUPPORTED_KEYS");

  }

  return Object.freeze({

    json: JSON.stringify({

      keys: supported

    }),

    keyIds: Object.freeze([...keyIds])

  });

}

// ============================================================
// 10. PUBLIC KEY MATERIAL VERIFICATION
// Reject invalid elliptic-curve points before caching.
// ============================================================

async function verifyPublicKeyMaterial(

  document: ValidatedJwksDocument

): Promise<void> {

  for (const keyId of document.keyIds) {

    try {

      const jwk = selectVerificationJwk(

        document.json,

        keyId

      );

      const key = await crypto.subtle.importKey(

        "jwk",

        jwk,

        {

          name: "ECDSA",

          namedCurve: "P-256"

        },

        false,

        ["verify"]

      );

      if (

        key.type !== "public" ||

        key.algorithm.name !== "ECDSA" ||

        key.extractable !== false ||

        key.usages.length !== 1 ||

        key.usages[0] !== "verify"

      ) {

        reject("JWKS_INVALID_DOCUMENT");

      }

    } catch {

      reject("JWKS_INVALID_DOCUMENT");

    }

  }

}

// ============================================================
// 11. RESPONSE HEADER VALIDATION
// ============================================================

function validateResponseHeaders(

  response: Response

): void {

  if (

    response.redirected ||

    (

      response.status >= 300 &&

      response.status < 400

    )

  ) {

    reject("JWKS_REDIRECT_REJECTED");

  }

  if (response.status !== 200) {

    reject("JWKS_HTTP_FAILURE");

  }

  if (

    response.url !== "" &&

    response.url !== TRUST_ANCHORS.jwksUri

  ) {

    reject("JWKS_REDIRECT_REJECTED");

  }

  const contentType =

    response.headers.get("Content-Type") ?? "";

  if (

    !/^(?:application\/json|application\/jwk-set\+json)(?:\s*;\s*charset\s*=\s*(?:"utf-8"|utf-8))?\s*$/i

      .test(contentType)

  ) {

    reject("JWKS_INVALID_CONTENT_TYPE");

  }

  const contentLength =

    response.headers.get("Content-Length");

  if (contentLength !== null) {

    if (!/^(0|[1-9][0-9]*)$/.test(contentLength)) {

      reject("JWKS_INVALID_CONTENT_LENGTH");

    }

    const size = Number(contentLength);

    if (!Number.isSafeInteger(size)) {

      reject("JWKS_INVALID_CONTENT_LENGTH");

    }

    if (size > JWKS_PROVIDER_POLICY.maxResponseBytes) {

      reject("JWKS_RESPONSE_TOO_LARGE");

    }

    if (size === 0) {

      reject("JWKS_EMPTY_RESPONSE");

    }

  }

}

// ============================================================
// 12. BOUNDED RESPONSE BODY READER
// Limits apply to actual decoded response bytes.
// ============================================================

async function readLimitedResponse(

  response: Response

): Promise<string> {

  if (response.body === null) {

    reject("JWKS_EMPTY_RESPONSE");

  }

  const reader = response.body.getReader();

  const chunks: Uint8Array[] = [];

  let total = 0;

  try {

    while (true) {

      const result = await reader.read();

      if (result.done) {

        break;

      }

      if (!(result.value instanceof Uint8Array)) {

        reject("JWKS_INVALID_DOCUMENT");

      }

      total += result.value.byteLength;

      if (total > JWKS_PROVIDER_POLICY.maxResponseBytes) {

        reject("JWKS_RESPONSE_TOO_LARGE");

      }

      if (result.value.byteLength > 0) {

        chunks.push(result.value);

      }

    }

  } catch (error) {

    void reader.cancel().catch(() => undefined);

    throw error;

  } finally {

    reader.releaseLock();

  }

  if (total === 0) {

    reject("JWKS_EMPTY_RESPONSE");

  }

  const bytes = new Uint8Array(total);

  let offset = 0;

  for (const chunk of chunks) {

    bytes.set(chunk, offset);

    offset += chunk.byteLength;

  }

  if (

    bytes.length >= 3 &&

    bytes[0] === 0xef &&

    bytes[1] === 0xbb &&

    bytes[2] === 0xbf

  ) {

    reject("JWKS_INVALID_UTF8");

  }

  try {

    return new TextDecoder(

      "utf-8",

      { fatal: true }

    ).decode(bytes);

  } catch {

    reject("JWKS_INVALID_UTF8");

  }

}

// ============================================================
// 13. CACHE CONTROL
// Never exceed configured TTL or provider max-age.
// No stale-if-error or stale-while-revalidate fallback.
// ============================================================

export function calculateJwksCacheTtl(

  headers: Headers,

  configuredTtlSeconds: number

): number {

  if (

    !Number.isSafeInteger(configuredTtlSeconds) ||

    configuredTtlSeconds <
      JWKS_PROVIDER_POLICY.minCacheTtlSeconds ||

    configuredTtlSeconds >
      JWKS_PROVIDER_POLICY.maxCacheTtlSeconds

  ) {

    reject("INVALID_CONFIGURATION");

  }

  const cacheControl =

    headers.get("Cache-Control") ?? "";

  if (

    cacheControl.length >
      JWKS_PROVIDER_POLICY.maxCacheControlLength

  ) {

    reject("JWKS_INVALID_CACHE_CONTROL");

  }

  const directives = cacheControl

    .split(",")

    .map(value => value.trim().toLowerCase())

    .filter(value => value !== "");

  let ttl = configuredTtlSeconds;

  let maxAgeSeen = false;

  let prohibitCaching = false;

  for (const directive of directives) {

    const name = directive.split("=")[0].trim();

    if (

      name === "no-store" ||

      name === "no-cache" ||

      name === "private"

    ) {

      prohibitCaching = true;

    }

    if (name === "max-age") {

      if (maxAgeSeen) {

        reject("JWKS_INVALID_CACHE_CONTROL");

      }

      maxAgeSeen = true;

      const match =

        /^max-age\s*=\s*(?:"(\d+)"|(\d+))$/

          .exec(directive);

      if (!match) {

        reject("JWKS_INVALID_CACHE_CONTROL");

      }

      const seconds = Number(match[1] ?? match[2]);

      if (

        !Number.isSafeInteger(seconds) ||

        seconds < 0

      ) {

        reject("JWKS_INVALID_CACHE_CONTROL");

      }

      ttl = Math.min(ttl, seconds);

    }

  }

  const ageHeader = headers.get("Age");

  if (ageHeader !== null) {

    if (!/^\d+$/.test(ageHeader)) {

      reject("JWKS_INVALID_CACHE_CONTROL");

    }

    const age = Number(ageHeader);

    if (!Number.isSafeInteger(age)) {

      reject("JWKS_INVALID_CACHE_CONTROL");

    }

    ttl = Math.max(0, ttl - age);

  }

  if (prohibitCaching) {

    return 0;

  }

  return ttl * 1000;

}

// ============================================================
// 14. TRUSTED NETWORK RETRIEVAL
// Fixed HTTPS destination.
// No credentials, Authorization header or redirects.
// ============================================================

async function retrieveTrustedJwks(

  config: ConfiguredAuthConfig,

  fetcher: JwksFetch,

  controller: AbortController

): Promise<RetrievedJwks> {

  const endpoint = validateTrustedJwksEndpoint(

    config.jwksUri

  );

  let timer: ReturnType<typeof setTimeout> | undefined;

  let response: Response | undefined;

  const timeout = new Promise<never>((_, rejectTimeout) => {

    timer = setTimeout(() => {

      rejectTimeout(

        new JwksProviderError("JWKS_TIMEOUT")

      );

      controller.abort();

    }, config.jwksTimeoutMs);

  });

  const operation = async (): Promise<RetrievedJwks> => {

    try {

      response = await fetcher(

        endpoint,

        {

          method: "GET",

          redirect: "error",

          credentials: "omit",

          cache: "no-store",

          referrerPolicy: "no-referrer",

          headers: {

            "Accept":

              "application/jwk-set+json, application/json"

          },

          signal: controller.signal

        }

      );

      validateResponseHeaders(response);

      const ttlMs = calculateJwksCacheTtl(

        response.headers,

        config.jwksCacheTtlSeconds

      );

      const json = await readLimitedResponse(response);

      const document = validateJwksDocument(json);

      await verifyPublicKeyMaterial(document);

      if (controller.signal.aborted) {

        reject("JWKS_PROVIDER_UNAVAILABLE");

      }

      return Object.freeze({

        document,

        ttlMs

      });

    } catch (error) {

      if (error instanceof JwksProviderError) {

        throw error;

      }

      reject("JWKS_NETWORK_FAILURE");

    } finally {

      if (response?.body && !response.body.locked) {

        void response.body.cancel().catch(

          () => undefined

        );

      }

    }

  };

  try {

    return await Promise.race([

      operation(),

      timeout

    ]);

  } finally {

    if (timer !== undefined) {

      clearTimeout(timer);

    }

    controller.abort();

  }

}

// ============================================================
// 15. TRUSTED JWKS PROVIDER
// In-memory cache, bounded TTL and single-flight retrieval.
// ============================================================

export class TrustedJwksProvider {

  readonly #config: ConfiguredAuthConfig;

  readonly #fetcher: JwksFetch;

  readonly #clock: JwksClock;

  #cache: CachedJwks | null = null;

  #inFlight: Promise<CachedJwks> | null = null;

  #controller: AbortController | null = null;

  #lastAttemptAt: number | null = null;

  #lastFailureAt: number | null = null;

  #lastClock: number | null = null;

  #generation = 0;

  #closed = false;

  constructor(

    configuration: AuthConfig,

    dependencies: JwksProviderDependencies = {}

  ) {

    this.#config = validateProviderConfig(

      configuration

    );

    this.#fetcher =

      dependencies.fetcher ??

      ((input, init) => fetch(input, init));

    this.#clock =

      dependencies.clock ??

      (() => performance.now());

  }

  // ========================================================
  // 16. MONOTONIC CLOCK
  // ========================================================

  #now(): number {

    let value: number;

    try {

      value = this.#clock();

    } catch {

      reject("INVALID_CLOCK");

    }

    if (

      !Number.isFinite(value) ||

      value < 0 ||

      value > Number.MAX_SAFE_INTEGER - 600000 ||

      (

        this.#lastClock !== null &&

        value < this.#lastClock

      )

    ) {

      this.#cache = null;

      reject("INVALID_CLOCK");

    }

    this.#lastClock = value;

    return value;

  }

  // ========================================================
  // 17. PROVIDER STATE
  // ========================================================

  #ensureOpen(): void {

    if (this.#closed) {

      reject("JWKS_PROVIDER_CLOSED");

    }

  }

  #freshCache(now: number): CachedJwks | null {

    if (this.#cache === null) {

      return null;

    }

    if (now >= this.#cache.expiresAt) {

      this.#cache = null;

      return null;

    }

    return this.#cache;

  }

  // ========================================================
  // 18. CONTROLLED SINGLE-FLIGHT REFRESH
  // ========================================================

  async #refresh(

    rotationRefresh: boolean

  ): Promise<CachedJwks> {

    this.#ensureOpen();

    if (this.#inFlight !== null) {

      return await this.#inFlight;

    }

    const now = this.#now();

    if (

      this.#lastFailureAt !== null &&

      now - this.#lastFailureAt <

        JWKS_PROVIDER_POLICY.failureCooldownMs

    ) {

      reject("JWKS_REFRESH_THROTTLED");

    }

    if (

      rotationRefresh &&

      this.#lastAttemptAt !== null &&

      now - this.#lastAttemptAt <

        JWKS_PROVIDER_POLICY.refreshCooldownMs

    ) {

      reject("JWKS_REFRESH_THROTTLED");

    }

    this.#lastAttemptAt = now;

    const generation = this.#generation;

    const controller = new AbortController();

    this.#controller = controller;

    const operation = async (): Promise<CachedJwks> => {

      try {

        const retrieved = await retrieveTrustedJwks(

          this.#config,

          this.#fetcher,

          controller

        );

        this.#ensureOpen();

        if (generation !== this.#generation) {

          reject("JWKS_PROVIDER_UNAVAILABLE");

        }

        const fetchedAt = this.#now();

        // Start TTL at request initiation, not completion.
        // Network time therefore cannot extend cache validity.

        const expiresAt = now + retrieved.ttlMs;

        const entry: CachedJwks = Object.freeze({

          json: retrieved.document.json,

          keyIds: retrieved.document.keyIds,

          fetchedAt,

          expiresAt

        });

        this.#cache =

          retrieved.ttlMs > 0 && expiresAt > fetchedAt

            ? entry

            : null;

        this.#lastFailureAt = null;

        return entry;

      } catch (error) {

        if (generation === this.#generation) {

          this.#cache = null;

          this.#lastFailureAt = this.#now();

        }

        if (error instanceof JwksProviderError) {

          throw error;

        }

        reject("JWKS_PROVIDER_UNAVAILABLE");

      }

    };

    const pending = operation();

    this.#inFlight = pending;

    try {

      return await pending;

    } finally {

      if (this.#inFlight === pending) {

        this.#inFlight = null;

      }

      if (this.#controller === controller) {

        this.#controller = null;

      }

    }

  }

  // ========================================================
  // 19. GET TRUSTED JWKS
  // ========================================================

  async getTrustedJwks(): Promise<string> {

    this.#ensureOpen();

    const now = this.#now();

    const cached = this.#freshCache(now);

    if (cached !== null) {

      return cached.json;

    }

    const retrieved = await this.#refresh(false);

    return retrieved.json;

  }

  // ========================================================
  // 20. KEY ROTATION SUPPORT
  // Unknown key IDs trigger at most one controlled refresh.
  // ========================================================

  async getJwksForKey(

    keyId: unknown

  ): Promise<string> {

    this.#ensureOpen();

    const approvedKeyId = validateKeyId(keyId);

    const cached = this.#freshCache(this.#now());

    if (cached !== null) {

      if (cached.keyIds.includes(approvedKeyId)) {

        return cached.json;

      }

      const refreshed = await this.#refresh(true);

      if (!refreshed.keyIds.includes(approvedKeyId)) {

        reject("JWKS_KEY_NOT_FOUND");

      }

      return refreshed.json;

    }

    const retrieved = await this.#refresh(false);

    if (!retrieved.keyIds.includes(approvedKeyId)) {

      reject("JWKS_KEY_NOT_FOUND");

    }

    return retrieved.json;

  }

  // ========================================================
  // 21. TRUSTED BEARER VALIDATION
  // Never accepts JWKS data from the request.
  // ========================================================

  async validateAuthorization(

    authorization: unknown

  ): Promise<TrustedBearerValidationResult> {

    try {

      this.#ensureOpen();

      // First perform local token validation with an empty
      // JWKS document. Malformed tokens are rejected before
      // triggering provider retrieval.

      const preliminary = await validateBearerAuthorization(

        authorization,

        '{"keys":[]}',

        this.#config

      );

      if (preliminary.valid) {

        reject("JWKS_PROVIDER_UNAVAILABLE");

      }

      if (preliminary.error !== "INVALID_JWKS") {

        return preliminary;

      }

      const trustedJwks = await this.getTrustedJwks();

      const result = await validateBearerAuthorization(

        authorization,

        trustedJwks,

        this.#config

      );

      if (

        result.valid ||

        result.error !== "KEY_NOT_FOUND"

      ) {

        return result;

      }

      // Refresh only for unknown key identifiers.
      // Invalid signatures never trigger key refresh.

      const refreshed = await this.#refresh(true);

      return await validateBearerAuthorization(

        authorization,

        refreshed.json,

        this.#config

      );

    } catch (error) {

      if (error instanceof JwtValidationError) {

        return Object.freeze({

          valid: false,

          error: error.code

        });

      }

      return Object.freeze({

        valid: false,

        error: "JWKS_PROVIDER_UNAVAILABLE"

      });

    }

  }

  // ========================================================
  // 22. CACHE INVALIDATION
  // Internal lifecycle operation only.
  // ========================================================

  clearCache(): void {

    this.#generation++;

    this.#cache = null;

    this.#controller?.abort();

  }

  // ========================================================
  // 23. PROVIDER SHUTDOWN
  // ========================================================

  close(): void {

    if (this.#closed) {

      return;

    }

    this.#closed = true;

    this.clearCache();

  }

  // ========================================================
  // 24. SAFE PROVIDER STATUS
  // No key IDs, tokens, credentials or raw JWKS documents.
  // ========================================================

  getStatus(): JwksProviderStatus {

    const cached = this.#closed

      ? null

      : this.#freshCache(this.#now());

    return Object.freeze({

      version: JWKS_PROVIDER_VERSION,

      module: JWKS_PROVIDER_MODULE,

      cacheAvailable: cached !== null,

      cachedKeyCount: cached?.keyIds.length ?? 0,

      refreshInProgress: this.#inFlight !== null,

      closed: this.#closed,

      productionAuthorizationGranted: false

    });

  }

}

// ============================================================
// 25. PROVIDER FACTORY
// No network request during construction.
// ============================================================

export function createTrustedJwksProvider(

  configuration: AuthConfig,

  dependencies: JwksProviderDependencies = {}

): TrustedJwksProvider {

  return new TrustedJwksProvider(

    configuration,

    dependencies

  );

}

// ============================================================
// 26. SAFE MODULE STATUS
// ============================================================

export function getSafeJwksProviderStatus() {

  return Object.freeze({

    version: JWKS_PROVIDER_VERSION,

    module: JWKS_PROVIDER_MODULE,

    trustedEndpointConfigured: true,

    retrievalCandidateImplemented: true,

    boundedResponseImplemented: true,

    timeoutImplemented: true,

    redirectProtectionImplemented: true,

    publicKeyValidationImplemented: true,

    memoryCacheImplemented: true,

    cacheExpirationImplemented: true,

    singleFlightImplemented: true,

    rotationRefreshImplemented: true,

    refreshCooldownImplemented: true,

    staleFallbackEnabled: false,

    persistentStorageEnabled: false,

    liveProviderCompatibilityVerified: false,

    runtimeAuthenticationIntegrated: false,

    protectedToolsEnabled: false,

    tokenIssuanceEnabled: false,

    productionAuthorizationGranted: false

  });

}

// ============================================================
// END - TRUSTED JWKS PROVIDER V1.0.0
//
// Fixed HTTPS trust anchor.
// Public verification keys only.
// Bounded memory cache.
// No redirects.
// No stale-key fallback after expiration.
// No token issuance.
// No database access.
// No runtime listener.
// No automatic network request on import.
// No production deployment.
//
// Production Authorization: NOT GRANTED
// ============================================================
