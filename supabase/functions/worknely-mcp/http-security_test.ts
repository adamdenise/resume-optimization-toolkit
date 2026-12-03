
// ============================================================
// WORKNELY MCP SERVER
// Module 10.6.2.5.1.7.2 - HTTP Runtime Security Tests
// Target Server Version: 0.1.3
// Test Suite Version: 1.0.0
// Runtime: Deno
// External Dependencies: NONE
// Production Access: DISABLED
// Deployment: DISABLED
// ============================================================

import { handleRequest } from "./index.ts";

// ============================================================
// 01. TEST CONFIGURATION
// ============================================================

const TEST_CONFIG = Object.freeze({
  url: "http://localhost/worknely-mcp",
  serverVersion: "0.1.3",
  maxBodyBytes: 16384,
  maxJsonDepth: 16,
  maxJsonNodes: 1024,
  bodyTimeoutMs: 5000,
  allowedOrigin: "https://chatgpt.com",
  secondaryOrigin: "https://adamdenise.github.io",
  blockedOrigin: "https://untrusted.example"
});

const DEFAULT_HEADERS = {
  "Content-Type": "application/json",
  "Accept": "application/json, text/event-stream"
};

// ============================================================
// 02. ASSERTION UTILITIES
// ============================================================

function assert(
  condition: unknown,
  message: string
): asserts condition {

  if (!condition) {
    throw new Error(message);
  }
}

function assertEquals(
  actual: unknown,
  expected: unknown,
  label: string
): void {

  if (!Object.is(actual, expected)) {

    throw new Error(
      `${label}: expected ${JSON.stringify(expected)}, ` +
      `received ${JSON.stringify(actual)}`
    );
  }
}

function assertSecurityHeaders(
  response: Response
): void {

  assertEquals(
    response.headers.get("Cache-Control"),
    "no-store",
    "Cache-Control"
  );

  assertEquals(
    response.headers.get("X-Content-Type-Options"),
    "nosniff",
    "X-Content-Type-Options"
  );

  assertEquals(
    response.headers.get("Referrer-Policy"),
    "no-referrer",
    "Referrer-Policy"
  );

  assertEquals(
    response.headers.get("X-Frame-Options"),
    "DENY",
    "X-Frame-Options"
  );
}

// ============================================================
// 03. REQUEST FACTORY
// ============================================================

function createRequest(
  body: BodyInit | null,
  options: {
    method?: string;
    headers?: Record<string, string>;
    removeHeaders?: string[];
  } = {}
): Request {

  const headers = new Headers(DEFAULT_HEADERS);

  for (
    const [key, value] of
    Object.entries(options.headers || {})
  ) {
    headers.set(key, value);
  }

  for (const key of options.removeHeaders || []) {
    headers.delete(key);
  }

  return new Request(TEST_CONFIG.url, {
    method: options.method || "POST",
    headers,
    body
  });
}

function rpcRequest(
  method = "ping",
  id: string | number = 1,
  params?: Record<string, unknown>
): string {

  return JSON.stringify({
    jsonrpc: "2.0",
    id,
    method,
    ...(params === undefined ? {} : { params })
  });
}

async function expectStatus(
  request: Request,
  expectedStatus: number
): Promise<void> {

  const response = await handleRequest(request);

  assertEquals(
    response.status,
    expectedStatus,
    "HTTP status"
  );

  assertSecurityHeaders(response);

  await response.text();
}

async function expectRpcError(
  request: Request,
  expectedCode: number
): Promise<void> {

  const response = await handleRequest(request);

  assertEquals(
    response.status,
    400,
    "HTTP status"
  );

  assertSecurityHeaders(response);

  const payload = await response.json();

  assertEquals(
    payload.jsonrpc,
    "2.0",
    "JSON-RPC version"
  );

  assertEquals(
    payload.error?.code,
    expectedCode,
    "JSON-RPC error code"
  );

  assertEquals(
    payload.id,
    null,
    "JSON-RPC error ID"
  );
}

// ============================================================
// 04. ORIGIN SECURITY TESTS
// ============================================================

Deno.test("HTTP-01: Reject unauthorized origin", async () => {

  await expectStatus(
    createRequest(rpcRequest(), {
      headers: {
        Origin: TEST_CONFIG.blockedOrigin
      }
    }),
    403
  );
});

Deno.test("HTTP-02: Reject null origin", async () => {

  await expectStatus(
    createRequest(rpcRequest(), {
      headers: {
        Origin: "null"
      }
    }),
    403
  );
});

Deno.test("HTTP-03: Reject misleading origin", async () => {

  await expectStatus(
    createRequest(rpcRequest(), {
      headers: {
        Origin: "https://chatgpt.com.untrusted.example"
      }
    }),
    403
  );
});

Deno.test("HTTP-04: Accept ChatGPT origin", async () => {

  await expectStatus(
    createRequest(rpcRequest(), {
      headers: {
        Origin: TEST_CONFIG.allowedOrigin
      }
    }),
    200
  );
});

Deno.test("HTTP-05: Accept Worknely origin", async () => {

  await expectStatus(
    createRequest(rpcRequest(), {
      headers: {
        Origin: TEST_CONFIG.secondaryOrigin
      }
    }),
    200
  );
});

Deno.test("HTTP-06: Accept request without origin", async () => {

  await expectStatus(
    createRequest(rpcRequest()),
    200
  );
});

// ============================================================
// 05. HTTP METHOD PROTECTION
// ============================================================

Deno.test("HTTP-07: Reject GET", async () => {

  const response = await handleRequest(
    createRequest(null, {
      method: "GET"
    })
  );

  assertEquals(response.status, 405, "HTTP status");

  assertEquals(
    response.headers.get("Allow"),
    "POST",
    "Allowed methods"
  );

  assertSecurityHeaders(response);
});

Deno.test("HTTP-08: Reject PUT", async () => {

  await expectStatus(
    createRequest(rpcRequest(), {
      method: "PUT"
    }),
    405
  );
});

Deno.test("HTTP-09: Reject DELETE", async () => {

  await expectStatus(
    createRequest(null, {
      method: "DELETE"
    }),
    405
  );
});

Deno.test("HTTP-10: Reject PATCH", async () => {

  await expectStatus(
    createRequest(rpcRequest(), {
      method: "PATCH"
    }),
    405
  );
});

Deno.test("HTTP-11: Reject OPTIONS", async () => {

  await expectStatus(
    createRequest(null, {
      method: "OPTIONS"
    }),
    405
  );
});

// ============================================================
// 06. CONTENT TYPE AND ENCODING
// ============================================================

Deno.test("HTTP-12: Reject text/plain", async () => {

  await expectStatus(
    createRequest(rpcRequest(), {
      headers: {
        "Content-Type": "text/plain"
      }
    }),
    415
  );
});

Deno.test("HTTP-13: Reject missing Content-Type", async () => {

  const request = createRequest(
    new TextEncoder().encode(rpcRequest()),
    {
      removeHeaders: ["Content-Type"]
    }
  );

  await expectStatus(request, 415);
});

Deno.test("HTTP-14: Accept JSON with charset", async () => {

  await expectStatus(
    createRequest(rpcRequest(), {
      headers: {
        "Content-Type": "application/json; charset=utf-8"
      }
    }),
    200
  );
});

Deno.test("HTTP-15: Reject gzip encoding", async () => {

  await expectStatus(
    createRequest(rpcRequest(), {
      headers: {
        "Content-Encoding": "gzip"
      }
    }),
    415
  );
});

Deno.test("HTTP-16: Accept identity encoding", async () => {

  await expectStatus(
    createRequest(rpcRequest(), {
      headers: {
        "Content-Encoding": "identity"
      }
    }),
    200
  );
});

// ============================================================
// 07. REQUEST BODY SIZE PROTECTION
// ============================================================

Deno.test("HTTP-17: Reject missing request body", async () => {

  await expectStatus(
    createRequest(null),
    400
  );
});

Deno.test("HTTP-18: Reject empty request body", async () => {

  await expectStatus(
    createRequest(""),
    400
  );
});

Deno.test("HTTP-19: Reject oversized Content-Length", async () => {

  await expectStatus(
    createRequest(rpcRequest(), {
      headers: {
        "Content-Length": "16385"
      }
    }),
    413
  );
});

Deno.test("HTTP-20: Reject invalid Content-Length", async () => {

  await expectStatus(
    createRequest(rpcRequest(), {
      headers: {
        "Content-Length": "invalid"
      }
    }),
    400
  );
});

Deno.test("HTTP-21: Reject zero Content-Length", async () => {

  await expectStatus(
    createRequest("", {
      headers: {
        "Content-Length": "0"
      }
    }),
    400
  );
});

Deno.test("HTTP-22: Reject oversized actual body", async () => {

  const body = "x".repeat(
    TEST_CONFIG.maxBodyBytes + 1
  );

  await expectStatus(
    createRequest(body),
    413
  );
});

Deno.test("HTTP-23: Accept exact body size limit", async () => {

  const payload = rpcRequest();

  const byteLength =
    new TextEncoder().encode(payload).byteLength;

  const body = payload + " ".repeat(
    TEST_CONFIG.maxBodyBytes - byteLength
  );

  assertEquals(
    new TextEncoder().encode(body).byteLength,
    TEST_CONFIG.maxBodyBytes,
    "Exact body size"
  );

  await expectStatus(
    createRequest(body),
    200
  );
});

// ============================================================
// 08. JSON AND UTF-8 SECURITY
// ============================================================

Deno.test("HTTP-24: Reject malformed JSON", async () => {

  await expectRpcError(
    createRequest('{"jsonrpc":'),
    -32700
  );
});

Deno.test("HTTP-25: Reject invalid UTF-8", async () => {

  const invalidBytes = new Uint8Array([
    0xC3,
    0x28
  ]);

  await expectRpcError(
    createRequest(invalidBytes),
    -32700
  );
});

Deno.test("HTTP-26: Reject excessive JSON depth", async () => {

  let nested: unknown = "test";

  for (let i = 0; i < 20; i++) {
    nested = {
      child: nested
    };
  }

  const body = JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "ping",
    params: {
      nested
    }
  });

  await expectRpcError(
    createRequest(body),
    -32600
  );
});

Deno.test("HTTP-27: Reject excessive JSON nodes", async () => {

  const body = rpcRequest("ping", 1, {
    items: Array.from(
      { length: 1100 },
      () => 0
    )
  });

  await expectRpcError(
    createRequest(body),
    -32600
  );
});

Deno.test("HTTP-28: Reject JSON array envelope", async () => {

  await expectRpcError(
    createRequest("[]"),
    -32600
  );
});

Deno.test("HTTP-29: Reject JSON null envelope", async () => {

  await expectRpcError(
    createRequest("null"),
    -32600
  );
});

// ============================================================
// 09. JSON-RPC ENVELOPE SECURITY
// ============================================================

Deno.test("HTTP-30: Reject invalid JSON-RPC version", async () => {

  const body = JSON.stringify({
    jsonrpc: "1.0",
    id: 1,
    method: "ping"
  });

  await expectRpcError(
    createRequest(body),
    -32600
  );
});

Deno.test("HTTP-31: Reject excessive method length", async () => {

  await expectRpcError(
    createRequest(
      rpcRequest("x".repeat(129))
    ),
    -32600
  );
});

Deno.test("HTTP-32: Reject excessive request ID length", async () => {

  await expectRpcError(
    createRequest(
      rpcRequest("ping", "x".repeat(257))
    ),
    -32600
  );
});

Deno.test("HTTP-33: Reject invalid params type", async () => {

  const body = JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "ping",
    params: "invalid"
  });

  await expectRpcError(
    createRequest(body),
    -32600
  );
});

// ============================================================
// 10. REQUEST BODY TIMEOUT
// ============================================================

Deno.test("HTTP-34: Enforce request body timeout", async () => {

  let cancelled = false;

  const slowBody = new ReadableStream<Uint8Array>({

    start() {
      // Intentionally leave the stream open.
    },

    cancel() {
      cancelled = true;
    }
  });

  const started = performance.now();

  const response = await handleRequest(
    createRequest(slowBody)
  );

  const elapsed = performance.now() - started;

  assertEquals(
    response.status,
    408,
    "Timeout HTTP status"
  );

  assertSecurityHeaders(response);

  assert(
    elapsed >= TEST_CONFIG.bodyTimeoutMs - 250,
    "Timeout triggered too early"
  );

  assert(
    elapsed < TEST_CONFIG.bodyTimeoutMs + 5000,
    "Timeout exceeded acceptable tolerance"
  );

  assert(
    cancelled,
    "Request stream was not cancelled"
  );

  const payload = await response.json();

  assertEquals(
    payload.error,
    "Request body timeout",
    "Public timeout error"
  );
});

// ============================================================
// 11. SUCCESS RESPONSE AND ERROR DISCLOSURE
// ============================================================

Deno.test("HTTP-35: Valid MCP response and safe errors", async () => {

  const response = await handleRequest(
    createRequest(
      rpcRequest("ping", "worknely-test")
    )
  );

  assertEquals(
    response.status,
    200,
    "Valid MCP HTTP status"
  );

  assertSecurityHeaders(response);

  const payload = await response.json();

  assertEquals(
    payload.jsonrpc,
    "2.0",
    "JSON-RPC version"
  );

  assertEquals(
    payload.id,
    "worknely-test",
    "JSON-RPC response ID"
  );

  assert(
    Object.hasOwn(payload, "result"),
    "Missing MCP result"
  );

  assert(
    !Object.hasOwn(payload, "error"),
    "Unexpected MCP error"
  );

  const invalidResponse = await handleRequest(
    createRequest('{"invalid":')
  );

  assertEquals(
    invalidResponse.status,
    400,
    "Invalid request status"
  );

  const errorPayload = await invalidResponse.json();

  assertEquals(
    errorPayload.error?.message,
    "Parse error",
    "Public error message"
  );

  assertEquals(
    errorPayload.error?.code,
    -32700,
    "Public error code"
  );

  assert(
    !Object.hasOwn(errorPayload, "stack"),
    "Stack trace exposed"
  );

  assert(
    !Object.hasOwn(errorPayload.error, "stack"),
    "Internal error stack exposed"
  );

  assert(
    !Object.hasOwn(errorPayload.error, "data"),
    "Unexpected internal error data"
  );
});

// ============================================================
// END - WORKNELY HTTP RUNTIME SECURITY TESTS
// Module 10.6.2.5.1.7.2
// Total Tests: 35
// External Network Access: NONE
// Production Deployment: DISABLED
// ============================================================
