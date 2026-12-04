// ============================================================
// WORKNELY MCP JWT & JWKS CRYPTOGRAPHIC VALIDATION ENGINE
// Module: 10.6.2.5.1.9.2.3.4
// Version: 1.0.0
// Security Remediation: V1.0.2
// Runtime: Deno / TypeScript / Web Crypto
// Standards: RFC 7517 / 7518 / 7519 / 8725 / 9068
// Public Key Validation: NIST SP 800-56A Rev. 3
// Architecture: Isolated Fail-Closed JWT Validator
// Production Authorization: NOT GRANTED
// ============================================================

import {
  TRUST_ANCHORS,
  PLANNED_SCOPES,
  AUTH_ENV,
  loadAuthConfig
} from "../mcp-auth-foundation/auth-config.ts";

import type {
  AuthConfig,
  ConfiguredAuthConfig,
  WorknelyScope
} from "../mcp-auth-foundation/auth-config.ts";

// ============================================================
// 01. MODULE IDENTIFICATION
// ============================================================

export const JWT_VALIDATOR_VERSION = "1.0.0";

export const JWT_VALIDATOR_MODULE =
  "10.6.2.5.1.9.2.3.4";

// ============================================================
// 02. SECURITY LIMITS
// ============================================================

export const JWT_SECURITY_LIMITS = Object.freeze({

  algorithm: "ES256",

  curve: "P-256",

  hash: "SHA-256",

  signatureBytes: 64,

  coordinateBytes: 32,

  maxHeaderBytes: 2048,

  maxPayloadBytes: 12288,

  maxJwksBytes: 65536,

  maxJwksKeys: 16,

  maxKeyIdLength: 128,

  maxSubjectLength: 256,

  maxTokenIdLength: 256,

  maxJsonDepth: 16,

  maxJsonNodes: 2048,

  maxScopeLength: 512,

  acceptedTokenTypes: Object.freeze([
    "at+jwt",
    "application/at+jwt"
  ] as const),

  productionAuthorizationGranted: false,

  protectedToolsEnabled: false,

  tokenIssuanceEnabled: false

} as const);

// ============================================================
// 03. SANITIZED ERROR TYPES
// ============================================================

export type JwtValidationErrorCode =
  | "AUTHENTICATION_DISABLED"
  | "INVALID_CONFIGURATION"
  | "MISSING_TOKEN"
  | "INVALID_AUTHORIZATION_HEADER"
  | "TOKEN_TOO_LARGE"
  | "INVALID_TOKEN_FORMAT"
  | "INVALID_BASE64URL"
  | "INVALID_UTF8"
  | "INVALID_JSON"
  | "DUPLICATE_JSON_MEMBER"
  | "JSON_COMPLEXITY_EXCEEDED"
  | "INVALID_HEADER"
  | "INVALID_ALGORITHM"
  | "INVALID_TOKEN_TYPE"
  | "INVALID_KEY_ID"
  | "INVALID_SIGNATURE_FORMAT"
  | "INVALID_JWKS"
  | "DUPLICATE_KEY_ID"
  | "KEY_NOT_FOUND"
  | "INVALID_KEY"
  | "KEY_IMPORT_FAILED"
  | "INVALID_SIGNATURE"
  | "INVALID_ISSUER"
  | "INVALID_AUDIENCE"
  | "INVALID_SUBJECT"
  | "INVALID_CLIENT_ID"
  | "INVALID_TOKEN_ID"
  | "INVALID_TIME_CLAIM"
  | "TOKEN_EXPIRED"
  | "TOKEN_NOT_ACTIVE"
  | "TOKEN_ISSUED_IN_FUTURE"
  | "TOKEN_LIFETIME_EXCEEDED"
  | "INVALID_SCOPE"
  | "INVALID_CLOCK"
  | "VALIDATION_FAILED";

export class JwtValidationError extends Error {

  readonly code: JwtValidationErrorCode;

  constructor(code: JwtValidationErrorCode) {

    super(`JWT validation rejected: ${code}`);

    this.name = "JwtValidationError";

    this.code = code;

  }

}

function reject(
  code: JwtValidationErrorCode
): never {

  throw new JwtValidationError(code);

}

// ============================================================
// 04. VALIDATED TOKEN TYPES
// ============================================================

type JsonRecord = Record<string, unknown>;

export interface VerifiedJwtIdentity {

  readonly issuer: string;

  readonly audience: string;

  readonly subject: string;

  readonly clientId: string;

  readonly tokenId: string;

  readonly issuedAt: number;

  readonly expiresAt: number;

  readonly notBefore: number | null;

  readonly scopes: readonly WorknelyScope[];

  readonly algorithm: "ES256";

  readonly keyId: string;

  readonly signatureVerified: true;

  readonly claimsVerified: true;

  readonly authorizationGranted: false;

  readonly productionAuthorizationGranted: false;

}

export type JwtValidationResult =
  | Readonly<{
      valid: true;
      identity: VerifiedJwtIdentity;
    }>
  | Readonly<{
      valid: false;
      error: JwtValidationErrorCode;
    }>;

interface ParsedJwt {

  readonly keyId: string;

  readonly signingInput: Uint8Array<ArrayBuffer>;

  readonly signature: Uint8Array<ArrayBuffer>;

  readonly payload: JsonRecord;

}

// ============================================================
// 05. SAFE RECORD VALIDATION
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
// 06. STRICT BASE64URL
// Reject padding, alternate encodings and malformed input.
// ============================================================

export function encodeBase64Url(
  bytes: Uint8Array
): string {

  let binary = "";

  for (const byte of bytes) {

    binary += String.fromCharCode(byte);

  }

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");

}

export function decodeBase64Url(
  value: unknown,
  maximumBytes: number
): Uint8Array<ArrayBuffer> {

  if (

    typeof value !== "string" ||

    value.length === 0 ||

    !Number.isSafeInteger(maximumBytes) ||

    maximumBytes < 1 ||

    maximumBytes > 65536 ||

    value.length >
      Math.ceil(maximumBytes * 4 / 3) ||

    !/^[A-Za-z0-9_-]+$/.test(value) ||

    value.length % 4 === 1

  ) {

    reject("INVALID_BASE64URL");

  }

  let binary: string;

  try {

    const base64 = value
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const padded = base64.padEnd(

      Math.ceil(base64.length / 4) * 4,

      "="

    );

    binary = atob(padded);

  } catch {

    reject("INVALID_BASE64URL");

  }

  if (binary.length > maximumBytes) {

    reject("INVALID_BASE64URL");

  }

  const bytes = new Uint8Array(binary.length);

  for (

    let index = 0;

    index < binary.length;

    index++

  ) {

    bytes[index] = binary.charCodeAt(index);

  }

  if (encodeBase64Url(bytes) !== value) {

    reject("INVALID_BASE64URL");

  }

  return bytes;

}

// ============================================================
// 07. STRICT UTF-8 DECODING
// ============================================================

function decodeUtf8(
  bytes: Uint8Array<ArrayBuffer>
): string {

  try {

    if (

      bytes.length >= 3 &&

      bytes[0] === 0xef &&

      bytes[1] === 0xbb &&

      bytes[2] === 0xbf

    ) {

      reject("INVALID_UTF8");

    }

    return new TextDecoder(

      "utf-8",

      { fatal: true }

    ).decode(bytes);

  } catch {

    reject("INVALID_UTF8");

  }

}

// ============================================================
// 08. STRICT JSON PARSER
// Duplicate member detection before JSON.parse.
// Bounded nesting and node count.
// ============================================================

export function parseStrictJson(
  text: string,
  maximumBytes: number =
    JWT_SECURITY_LIMITS.maxJwksBytes
): unknown {

  if (

    typeof text !== "string" ||

    !Number.isSafeInteger(maximumBytes) ||

    maximumBytes < 1 ||

    maximumBytes >
      JWT_SECURITY_LIMITS.maxJwksBytes ||

    text.length > maximumBytes ||

    new TextEncoder().encode(text).length >
      maximumBytes

  ) {

    reject("INVALID_JSON");

  }

  let position = 0;

  let nodes = 0;

  function whitespace(): void {

    while (

      position < text.length &&

      (

        text[position] === " " ||

        text[position] === "\t" ||

        text[position] === "\r" ||

        text[position] === "\n"

      )

    ) {

      position++;

    }

  }

  function readString(): string {

    if (text[position] !== '"') {

      reject("INVALID_JSON");

    }

    const start = position;

    position++;

    while (position < text.length) {

      const character = text[position];

      position++;

      if (character === "\\") {

        if (position >= text.length) {

          reject("INVALID_JSON");

        }

        position++;

        continue;

      }

      if (character === '"') {

        try {

          const value: unknown = JSON.parse(

            text.slice(start, position)

          );

          if (typeof value !== "string") {

            reject("INVALID_JSON");

          }

          return value;

        } catch {

          reject("INVALID_JSON");

        }

      }

    }

    reject("INVALID_JSON");

  }

  function scanValue(depth: number): void {

    nodes++;

    if (

      depth > JWT_SECURITY_LIMITS.maxJsonDepth ||

      nodes > JWT_SECURITY_LIMITS.maxJsonNodes

    ) {

      reject("JSON_COMPLEXITY_EXCEEDED");

    }

    whitespace();

    const character = text[position];

    if (character === "{") {

      position++;

      whitespace();

      const seen = new Set<string>();

      if (text[position] === "}") {

        position++;

        return;

      }

      while (position < text.length) {

        whitespace();

        const key = readString();

        if (seen.has(key)) {

          reject("DUPLICATE_JSON_MEMBER");

        }

        seen.add(key);

        nodes++;

        if (

          nodes >
            JWT_SECURITY_LIMITS.maxJsonNodes

        ) {

          reject("JSON_COMPLEXITY_EXCEEDED");

        }

        whitespace();

        if (text[position] !== ":") {

          reject("INVALID_JSON");

        }

        position++;

        scanValue(depth + 1);

        whitespace();

        if (text[position] === "}") {

          position++;

          return;

        }

        if (text[position] !== ",") {

          reject("INVALID_JSON");

        }

        position++;

      }

      reject("INVALID_JSON");

    }

    if (character === "[") {

      position++;

      whitespace();

      if (text[position] === "]") {

        position++;

        return;

      }

      while (position < text.length) {

        scanValue(depth + 1);

        whitespace();

        if (text[position] === "]") {

          position++;

          return;

        }

        if (text[position] !== ",") {

          reject("INVALID_JSON");

        }

        position++;

      }

      reject("INVALID_JSON");

    }

    if (character === '"') {

      readString();

      return;

    }

    const start = position;

    while (

      position < text.length &&

      !/[\s,\]}]/.test(text[position])

    ) {

      position++;

    }

    if (position === start) {

      reject("INVALID_JSON");

    }

    const primitive = text.slice(

      start,

      position

    );

    if (

      primitive !== "true" &&

      primitive !== "false" &&

      primitive !== "null" &&

      !/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/
        .test(primitive)

    ) {

      reject("INVALID_JSON");

    }

  }

  scanValue(1);

  whitespace();

  if (position !== text.length) {

    reject("INVALID_JSON");

  }

  try {

    return JSON.parse(text);

  } catch {

    reject("INVALID_JSON");

  }

}

// ============================================================
// 09. CONFIGURATION REVALIDATION
// Reconstruct trusted configuration before verification.
// ============================================================

function validateConfiguration(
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
// 10. AUTHORIZATION HEADER EXTRACTION
// Header transport only. No query or body token extraction.
// ============================================================

export function extractBearerToken(
  authorization: unknown,
  maximumBytes: number = 8192
): string {

  if (

    authorization === null ||

    authorization === undefined ||

    authorization === ""

  ) {

    reject("MISSING_TOKEN");

  }

  if (

    typeof authorization !== "string" ||

    !Number.isSafeInteger(maximumBytes) ||

    maximumBytes < 1024 ||

    maximumBytes > 16384

  ) {

    reject("INVALID_AUTHORIZATION_HEADER");

  }

  if (

    authorization.length >
      maximumBytes + 7

  ) {

    reject("TOKEN_TOO_LARGE");

  }

  const match =
    /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i
      .exec(authorization);

  if (!match) {

    reject("INVALID_AUTHORIZATION_HEADER");

  }

  return match[1];

}

// ============================================================
// 11. KEY IDENTIFIER VALIDATION
// No URLs, path traversal or header injection.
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
// 12. JOSE HEADER VALIDATION
// Exact local profile. No remote key references.
// ============================================================

function validateJoseHeader(
  value: unknown
): string {

  if (!isRecord(value)) {

    reject("INVALID_HEADER");

  }

  const allowed = new Set([

    "alg",

    "typ",

    "kid"

  ]);

  for (const key of Object.keys(value)) {

    if (!allowed.has(key)) {

      reject("INVALID_HEADER");

    }

  }

  if (own(value, "alg") !== "ES256") {

    reject("INVALID_ALGORITHM");

  }

  const type = own(value, "typ");

  if (

    type !== "at+jwt" &&

    type !== "application/at+jwt"

  ) {

    reject("INVALID_TOKEN_TYPE");

  }

  return validateKeyId(

    own(value, "kid")

  );

}

// ============================================================
// 13. JWT COMPACT SERIALIZATION
// Exactly three segments. No JWE or detached payloads.
// ============================================================

function parseJwt(
  token: unknown,
  config: ConfiguredAuthConfig
): ParsedJwt {

  if (

    typeof token !== "string" ||

    token.length === 0

  ) {

    reject("INVALID_TOKEN_FORMAT");

  }

  if (token.length > config.maxTokenBytes) {

    reject("TOKEN_TOO_LARGE");

  }

  if (

    !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/
      .test(token)

  ) {

    reject("INVALID_TOKEN_FORMAT");

  }

  const parts = token.split(".");

  if (parts.length !== 3) {

    reject("INVALID_TOKEN_FORMAT");

  }

  const [

    encodedHeader,

    encodedPayload,

    encodedSignature

  ] = parts;

  const header = parseStrictJson(

    decodeUtf8(

      decodeBase64Url(

        encodedHeader,

        JWT_SECURITY_LIMITS.maxHeaderBytes

      )

    ),

    JWT_SECURITY_LIMITS.maxHeaderBytes

  );

  const keyId = validateJoseHeader(header);

  const payload = parseStrictJson(

    decodeUtf8(

      decodeBase64Url(

        encodedPayload,

        JWT_SECURITY_LIMITS.maxPayloadBytes

      )

    ),

    JWT_SECURITY_LIMITS.maxPayloadBytes

  );

  if (!isRecord(payload)) {

    reject("INVALID_JSON");

  }

  const signature = decodeBase64Url(

    encodedSignature,

    JWT_SECURITY_LIMITS.signatureBytes

  );

  if (

    signature.length !==
      JWT_SECURITY_LIMITS.signatureBytes

  ) {

    reject("INVALID_SIGNATURE_FORMAT");

  }

  const signingInput = new TextEncoder().encode(

    `${encodedHeader}.${encodedPayload}`

  );

  return {

    keyId,

    signingInput,

    signature,

    payload

  };

}

// ============================================================
// 13A. P-256 PUBLIC KEY MATERIAL VALIDATION
//
// Security Remediation V1.0.2
//
// Validate public affine coordinates before Web Crypto import.
//
// P-256 / secp256r1:
//   y² = x³ - 3x + b (mod p)
//
// Fixed standardized domain parameters.
// No attacker-controlled curve parameters.
// No private key operations.
// No custom signature verification.
// No external dependencies.
//
// P-256 has cofactor 1. Valid finite points belong to
// its prime-order group.
//
// KEY_IMPORT_FAILED includes rejection of mathematically
// invalid public key material during pre-import validation.
// ============================================================

const P256_FIELD_PRIME =

  0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn;

const P256_CURVE_B =

  0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604bn;

function coordinateToBigInt(

  bytes: Uint8Array

): bigint {

  if (

    bytes.length !==
      JWT_SECURITY_LIMITS.coordinateBytes

  ) {

    reject("INVALID_KEY");

  }

  let value = 0n;

  for (const byte of bytes) {

    value =

      (value << 8n) | BigInt(byte);

  }

  return value;

}

function p256Modulo(

  value: bigint

): bigint {

  const remainder =

    value % P256_FIELD_PRIME;

  return remainder < 0n

    ? remainder + P256_FIELD_PRIME

    : remainder;

}

function validateP256PublicPoint(

  xBytes: Uint8Array,

  yBytes: Uint8Array

): void {

  const x = coordinateToBigInt(xBytes);

  const y = coordinateToBigInt(yBytes);

  // Reject non-canonical field elements.
  // Never reduce invalid input coordinates modulo p.

  if (

    x < 0n ||

    y < 0n ||

    x >= P256_FIELD_PRIME ||

    y >= P256_FIELD_PRIME

  ) {

    reject("KEY_IMPORT_FAILED");

  }

  // Reject the invalid all-zero affine representation.

  if (

    x === 0n &&

    y === 0n

  ) {

    reject("KEY_IMPORT_FAILED");

  }

  // Validate the standardized P-256 curve equation.
  // All operands are public and bounded to 256-bit inputs.

  const left = p256Modulo(

    y * y

  );

  const right = p256Modulo(

    x * x * x -

    3n * x +

    P256_CURVE_B

  );

  if (left !== right) {

    reject("KEY_IMPORT_FAILED");

  }

}

// ============================================================
// 14. TRUSTED JWKS DOCUMENT PARSING
// Input must originate from the trusted provider adapter.
// This module does not perform network retrieval.
// ============================================================

export function selectVerificationJwk(
  jwksJson: string,
  keyId: string
): JsonWebKey {

  const approvedKeyId = validateKeyId(keyId);

  const document = parseStrictJson(

    jwksJson,

    JWT_SECURITY_LIMITS.maxJwksBytes

  );

  if (!isRecord(document)) {

    reject("INVALID_JWKS");

  }

  const keys = own(document, "keys");

  if (

    !Array.isArray(keys) ||

    keys.length < 1 ||

    keys.length >
      JWT_SECURITY_LIMITS.maxJwksKeys

  ) {

    reject("INVALID_JWKS");

  }

  const identifiers = new Set<string>();

  let selected: JsonRecord | undefined;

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

  for (const key of keys) {

    if (!isRecord(key)) {

      reject("INVALID_JWKS");

    }

    for (const field of privateFields) {

      if (Object.hasOwn(key, field)) {

        reject("INVALID_JWKS");

      }

    }

    const identifier = validateKeyId(

      own(key, "kid")

    );

    if (identifiers.has(identifier)) {

      reject("DUPLICATE_KEY_ID");

    }

    identifiers.add(identifier);

    if (identifier === approvedKeyId) {

      selected = key;

    }

  }

  if (selected === undefined) {

    reject("KEY_NOT_FOUND");

  }

  if (

    own(selected, "kty") !== "EC" ||

    own(selected, "crv") !== "P-256" ||

    own(selected, "alg") !== "ES256"

  ) {

    reject("INVALID_KEY");

  }

  const use = own(selected, "use");

  if (

    use !== undefined &&

    use !== "sig"

  ) {

    reject("INVALID_KEY");

  }

  const operations = own(

    selected,

    "key_ops"

  );

  if (

    operations !== undefined &&

    (

      !Array.isArray(operations) ||

      operations.length !== 1 ||

      operations[0] !== "verify"

    )

  ) {

    reject("INVALID_KEY");

  }

  for (const field of [

    "jku",

    "jwk",

    "x5u",

    "x5c"

  ]) {

    if (Object.hasOwn(selected, field)) {

      reject("INVALID_KEY");

    }

  }

  const x = own(selected, "x");

  const y = own(selected, "y");

  if (

    typeof x !== "string" ||

    typeof y !== "string"

  ) {

    reject("INVALID_KEY");

  }

  const xBytes = decodeBase64Url(

    x,

    JWT_SECURITY_LIMITS.coordinateBytes

  );

  const yBytes = decodeBase64Url(

    y,

    JWT_SECURITY_LIMITS.coordinateBytes

  );

  if (

    xBytes.length !== 32 ||

    yBytes.length !== 32

  ) {

    reject("INVALID_KEY");

  }

  // V1.0.2: Fail closed before returning public key material.
  // Shared validation protects both JWT and JWKS consumers.

  validateP256PublicPoint(

    xBytes,

    yBytes

  );

  return {

    kty: "EC",

    crv: "P-256",

    alg: "ES256",

    x,

    y,

    ext: false,

    key_ops: ["verify"]

  };

}

// ============================================================
// 15. PUBLIC KEY IMPORT
// Explicit public point validation precedes Web Crypto import.
// Native Web Crypto remains responsible for key import.
// ============================================================

async function importVerificationKey(
  jwk: JsonWebKey
): Promise<CryptoKey> {

  try {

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

      reject("INVALID_KEY");

    }

    return key;

  } catch {

    reject("KEY_IMPORT_FAILED");

  }

}

// ============================================================
// 16. CRYPTOGRAPHIC SIGNATURE VERIFICATION
// JOSE ES256 raw R || S signature format.
// Native Web Crypto signature verification only.
// ============================================================

async function verifySignature(
  parsed: ParsedJwt,
  key: CryptoKey
): Promise<void> {

  let verified = false;

  try {

    verified = await crypto.subtle.verify(

      {

        name: "ECDSA",

        hash: "SHA-256"

      },

      key,

      parsed.signature,

      parsed.signingInput

    );

  } catch {

    reject("INVALID_SIGNATURE");

  }

  if (verified !== true) {

    reject("INVALID_SIGNATURE");

  }

}

// ============================================================
// 17. STRICT NUMERIC DATE VALIDATION
// ============================================================

function numericDate(
  value: unknown
): number {

  if (

    typeof value !== "number" ||

    !Number.isSafeInteger(value) ||

    value < 0

  ) {

    reject("INVALID_TIME_CLAIM");

  }

  return value;

}

// ============================================================
// 18. SAFE CLAIM IDENTIFIERS
// ============================================================

function claimIdentifier(
  value: unknown,
  maximumLength: number,
  error: JwtValidationErrorCode
): string {

  if (

    typeof value !== "string" ||

    value.length < 1 ||

    value.length > maximumLength ||

    value.trim() !== value ||

    /[\u0000-\u001F\u007F]/.test(value)

  ) {

    reject(error);

  }

  return value;

}

// ============================================================
// 19. EXACT AUDIENCE BINDING
// Worknely accepts only its own canonical resource.
// Multi-resource tokens are rejected by local policy.
// ============================================================

function validateAudience(
  value: unknown,
  expected: string
): string {

  if (value === expected) {

    return expected;

  }

  if (

    Array.isArray(value) &&

    value.length === 1 &&

    value[0] === expected

  ) {

    return expected;

  }

  reject("INVALID_AUDIENCE");

}

// ============================================================
// 20. TOKEN TIME VALIDATION
// ============================================================

function validateTokenTimes(
  payload: JsonRecord,
  config: ConfiguredAuthConfig,
  now: number
) {

  if (

    !Number.isSafeInteger(now) ||

    now < 0 ||

    now > 253402300799

  ) {

    reject("INVALID_CLOCK");

  }

  const issuedAt = numericDate(

    own(payload, "iat")

  );

  const expiresAt = numericDate(

    own(payload, "exp")

  );

  const notBeforeValue = own(

    payload,

    "nbf"

  );

  const notBefore =

    notBeforeValue === undefined

      ? null

      : numericDate(notBeforeValue);

  const tolerance =
    config.clockToleranceSeconds;

  if (expiresAt <= issuedAt) {

    reject("INVALID_TIME_CLAIM");

  }

  if (

    expiresAt - issuedAt >
      config.maxTokenLifetimeSeconds

  ) {

    reject("TOKEN_LIFETIME_EXCEEDED");

  }

  if (issuedAt > now + tolerance) {

    reject("TOKEN_ISSUED_IN_FUTURE");

  }

  if (expiresAt <= now - tolerance) {

    reject("TOKEN_EXPIRED");

  }

  if (notBefore !== null) {

    if (notBefore >= expiresAt) {

      reject("INVALID_TIME_CLAIM");

    }

    if (notBefore > now + tolerance) {

      reject("TOKEN_NOT_ACTIVE");

    }

  }

  return {

    issuedAt,

    expiresAt,

    notBefore

  };

}

// ============================================================
// 21. SCOPE CLAIM VALIDATION
// Validation does not grant tool authorization.
// ============================================================

function validateScopeClaim(
  value: unknown,
  config: ConfiguredAuthConfig
): readonly WorknelyScope[] {

  if (

    typeof value !== "string" ||

    value.length < 1 ||

    value.length >
      JWT_SECURITY_LIMITS.maxScopeLength ||

    value.trim() !== value

  ) {

    reject("INVALID_SCOPE");

  }

  const values = value.split(" ");

  const planned = new Set<string>(

    PLANNED_SCOPES

  );

  const configured = new Set<string>(

    config.scopes

  );

  if (

    values.length < 1 ||

    values.length > PLANNED_SCOPES.length ||

    new Set(values).size !== values.length

  ) {

    reject("INVALID_SCOPE");

  }

  const scopes: WorknelyScope[] = [];

  for (const scope of values) {

    if (

      !planned.has(scope) ||

      !configured.has(scope)

    ) {

      reject("INVALID_SCOPE");

    }

    scopes.push(scope as WorknelyScope);

  }

  return Object.freeze(scopes);

}

// ============================================================
// 22. VERIFIED CLAIMS
// Called only after successful signature verification.
// ============================================================

function validateClaims(
  parsed: ParsedJwt,
  config: ConfiguredAuthConfig,
  now: number
): VerifiedJwtIdentity {

  const payload = parsed.payload;

  if (

    own(payload, "iss") !== config.issuer

  ) {

    reject("INVALID_ISSUER");

  }

  const audience = validateAudience(

    own(payload, "aud"),

    config.audience

  );

  const subject = claimIdentifier(

    own(payload, "sub"),

    JWT_SECURITY_LIMITS.maxSubjectLength,

    "INVALID_SUBJECT"

  );

  const clientId = claimIdentifier(

    own(payload, "client_id"),

    128,

    "INVALID_CLIENT_ID"

  );

  if (!config.clientIds.includes(clientId)) {

    reject("INVALID_CLIENT_ID");

  }

  const tokenId = claimIdentifier(

    own(payload, "jti"),

    JWT_SECURITY_LIMITS.maxTokenIdLength,

    "INVALID_TOKEN_ID"

  );

  const times = validateTokenTimes(

    payload,

    config,

    now

  );

  const scopes = validateScopeClaim(

    own(payload, "scope"),

    config

  );

  return Object.freeze({

    issuer: config.issuer,

    audience,

    subject,

    clientId,

    tokenId,

    issuedAt: times.issuedAt,

    expiresAt: times.expiresAt,

    notBefore: times.notBefore,

    scopes,

    algorithm: "ES256",

    keyId: parsed.keyId,

    signatureVerified: true,

    claimsVerified: true,

    authorizationGranted: false,

    productionAuthorizationGranted: false

  });

}

// ============================================================
// 23. ISOLATED CRYPTOGRAPHIC VALIDATOR
//
// SECURITY CONTRACT:
// trustedJwksJson must come from a trusted provider adapter.
// Never pass a client-supplied JWKS document.
//
// This function is not a production authentication handler.
// ============================================================

export async function verifyJwt(
  token: unknown,
  trustedJwksJson: string,
  configuration: AuthConfig,
  now: number = Math.floor(Date.now() / 1000)
): Promise<VerifiedJwtIdentity> {

  try {

    const config = validateConfiguration(

      configuration

    );

    const parsed = parseJwt(

      token,

      config

    );

    const jwk = selectVerificationJwk(

      trustedJwksJson,

      parsed.keyId

    );

    const verificationKey =

      await importVerificationKey(jwk);

    await verifySignature(

      parsed,

      verificationKey

    );

    return validateClaims(

      parsed,

      config,

      now

    );

  } catch (error) {

    if (error instanceof JwtValidationError) {

      throw error;

    }

    reject("VALIDATION_FAILED");

  }

}

// ============================================================
// 24. SAFE VALIDATION RESULT
// Never return raw tokens, keys or unverified claims.
// ============================================================

export async function validateJwt(
  token: unknown,
  trustedJwksJson: string,
  configuration: AuthConfig,
  now: number = Math.floor(Date.now() / 1000)
): Promise<JwtValidationResult> {

  try {

    const identity = await verifyJwt(

      token,

      trustedJwksJson,

      configuration,

      now

    );

    return Object.freeze({

      valid: true,

      identity

    });

  } catch (error) {

    const code =

      error instanceof JwtValidationError

        ? error.code

        : "VALIDATION_FAILED";

    return Object.freeze({

      valid: false,

      error: code

    });

  }

}

// ============================================================
// 25. AUTHORIZATION HEADER VALIDATOR
// Isolated candidate only.
// ============================================================

export async function validateBearerAuthorization(
  authorization: unknown,
  trustedJwksJson: string,
  configuration: AuthConfig,
  now: number = Math.floor(Date.now() / 1000)
): Promise<JwtValidationResult> {

  try {

    const config = validateConfiguration(

      configuration

    );

    const token = extractBearerToken(

      authorization,

      config.maxTokenBytes

    );

    return await validateJwt(

      token,

      trustedJwksJson,

      config,

      now

    );

  } catch (error) {

    const code =

      error instanceof JwtValidationError

        ? error.code

        : "VALIDATION_FAILED";

    return Object.freeze({

      valid: false,

      error: code

    });

  }

}

// ============================================================
// 26. SAFE MODULE STATUS
// No token data, private keys or credentials.
// ============================================================

export function getSafeJwtValidatorStatus() {

  return Object.freeze({

    version: JWT_VALIDATOR_VERSION,

    module: JWT_VALIDATOR_MODULE,

    algorithm: "ES256",

    curve: "P-256",

    hash: "SHA-256",

    cryptographicCandidateImplemented: true,

    strictJsonValidationImplemented: true,

    signatureValidationImplemented: true,

    claimValidationImplemented: true,

    accessTokenTypeValidationImplemented: true,

    audienceBindingValidationImplemented: true,

    trustedJwksRetrievalImplemented: false,

    jwksCacheImplemented: false,

    providerTokenProfileVerified: false,

    runtimeAuthenticationIntegrated: false,

    protectedToolsEnabled: false,

    accountAccessEnabled: false,

    administrativeAccessEnabled: false,

    tokenIssuanceEnabled: false,

    productionAuthorizationGranted: false

  });

}

// ============================================================
// END - JWT & JWKS VALIDATION ENGINE V1.0.0
// Security Remediation V1.0.2
//
// Explicit P-256 public point validation.
// Native Web Crypto signature verification.
// No external dependencies.
// No private key imports.
// No token signing or issuance.
// No external network requests.
// No environment access.
// No database access.
// No runtime listener.
// No production deployment.
//
// Production Authorization: NOT GRANTED
// ============================================================
