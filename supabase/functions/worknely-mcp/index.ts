
// ============================================================
// WORKNELY MCP SERVER
// Module 10.6.2.1 - MCP Server Foundation
// Module 10.6.2.5.1.2 - SDK Security Remediation
// Module 10.6.2.5.1.7 - HTTP Security Hardening
// Version: 0.1.3
// Architecture: Stateless Streamable HTTP
// Runtime: Supabase Edge Functions / Deno
// Release status: SECURITY VALIDATION REQUIRED
// ============================================================

import {
  McpServer
} from "npm:@modelcontextprotocol/sdk@1.32.2/server/mcp.js";

import {
  WebStandardStreamableHTTPServerTransport
} from "npm:@modelcontextprotocol/sdk@1.32.2/server/webStandardStreamableHttp.js";

// ============================================================
// 01. SERVER CONFIGURATION
// ============================================================

const CONFIG = Object.freeze({
  name: "worknely-mcp",
  version: "0.1.3",
  module: "10.6.2.5.1.7",
  product: "Worknely",

  maxBodyBytes: 16384,
  maxJsonDepth: 16,
  maxJsonNodes: 1024,
  bodyTimeoutMs: 5000,
  maxMethodLength: 128,
  maxIdLength: 256,

  website:
    "https://adamdenise.github.io/resume-optimization-toolkit/"
});

const ALLOWED_ORIGINS = new Set([
  "https://chatgpt.com",
  "https://adamdenise.github.io"
]);

// ============================================================
// 02. SECURITY RESPONSE HEADERS
// ============================================================

function securityHeaders(): Headers {
  return new Headers({
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "X-Frame-Options": "DENY"
  });
}

function errorResponse(
  status: number,
  message: string
): Response {
  return new Response(
    JSON.stringify({
      error: message
    }),
    {
      status,
      headers: securityHeaders()
    }
  );
}

function rpcError(
  status: number,
  code: number,
  message: string
): Response {
  return new Response(
    JSON.stringify({
      jsonrpc: "2.0",
      id: null,
      error: {
        code,
        message
      }
    }),
    {
      status,
      headers: securityHeaders()
    }
  );
}

function secureResponse(
  response: Response
): Response {

  const headers = new Headers(response.headers);

  headers.set("Cache-Control", "no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Frame-Options", "DENY");

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

// ============================================================
// 03. HTTP HEADER VALIDATION
// ============================================================

function validateHeaders(
  request: Request
): Response | null {

  const origin = request.headers.get("origin");

  if (
    origin !== null &&
    !ALLOWED_ORIGINS.has(origin)
  ) {
    return errorResponse(
      403,
      "Origin not allowed"
    );
  }

  if (request.method !== "POST") {

    const headers = securityHeaders();

    headers.set("Allow", "POST");

    return new Response(null, {
      status: 405,
      headers
    });
  }

  const contentType =
    request.headers.get("content-type") || "";

  if (
    !/^application\/json(?:\s*;|$)/i.test(
      contentType
    )
  ) {
    return errorResponse(
      415,
      "Application JSON required"
    );
  }

  const encoding = request.headers.get(
    "content-encoding"
  );

  if (
    encoding !== null &&
    encoding.trim().toLowerCase() !== "identity"
  ) {
    return errorResponse(
      415,
      "Content encoding not supported"
    );
  }

  const contentLength = request.headers.get(
    "content-length"
  );

  if (contentLength !== null) {

    if (!/^\d+$/.test(contentLength)) {
      return errorResponse(
        400,
        "Invalid content length"
      );
    }

    const length = Number(contentLength);

    if (
      !Number.isSafeInteger(length) ||
      length > CONFIG.maxBodyBytes
    ) {
      return errorResponse(
        413,
        "Request too large"
      );
    }

    if (length === 0) {
      return errorResponse(
        400,
        "Request body required"
      );
    }
  }

  return null;
}

// ============================================================
// 04. REQUEST BODY PROTECTION
// ============================================================

async function readLimitedBody(
  request: Request
): Promise<Uint8Array<ArrayBuffer> | Response> {

  const reader = request.body?.getReader();

  if (!reader) {
    return errorResponse(
      400,
      "Request body required"
    );
  }

  const chunks: Uint8Array[] = [];

  let size = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let timedOut = false;

  const timeout = new Promise<never>((_, reject) => {

    timer = setTimeout(() => {
      timedOut = true;
      reject(new Error("BODY_TIMEOUT"));
    }, CONFIG.bodyTimeoutMs);

  });

  try {

    while (true) {

      const { done, value } = await Promise.race([
        reader.read(),
        timeout
      ]);

      if (done) break;

      size += value.byteLength;

      if (size > CONFIG.maxBodyBytes) {

        void reader.cancel().catch(() => {});

        return errorResponse(
          413,
          "Request too large"
        );
      }

      if (value.byteLength > 0) {
        chunks.push(value);
      }
    }

    if (size === 0) {
      return errorResponse(
        400,
        "Request body required"
      );
    }

    const bytes = new Uint8Array(size);

    let offset = 0;

    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }

    return bytes;

  } catch {

    void reader.cancel().catch(() => {});

    if (timedOut) {
      return errorResponse(
        408,
        "Request body timeout"
      );
    }

    return errorResponse(
      400,
      "Unable to read request body"
    );

  } finally {

    if (timer !== undefined) {
      clearTimeout(timer);
    }

    reader.releaseLock();
  }
}

// ============================================================
// 05. JSON COMPLEXITY PROTECTION
// ============================================================

function validateJsonComplexity(
  value: unknown
): boolean {

  const stack: Array<{
    value: unknown;
    depth: number;
  }> = [{
    value,
    depth: 1
  }];

  let nodes = 0;

  while (stack.length > 0) {

    const current = stack.pop()!;

    nodes++;

    if (
      nodes > CONFIG.maxJsonNodes ||
      current.depth > CONFIG.maxJsonDepth
    ) {
      return false;
    }

    if (
      current.value !== null &&
      typeof current.value === "object"
    ) {

      const children = Array.isArray(current.value)
        ? current.value
        : Object.values(
            current.value as Record<string, unknown>
          );

      for (const child of children) {

        if (
          nodes + stack.length >=
          CONFIG.maxJsonNodes
        ) {
          return false;
        }

        stack.push({
          value: child,
          depth: current.depth + 1
        });
      }
    }
  }

  return true;
}

// ============================================================
// 06. JSON-RPC ENVELOPE VALIDATION
// ============================================================

function isRecord(
  value: unknown
): value is Record<string, unknown> {

  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function validRequestId(
  id: unknown
): boolean {

  if (typeof id === "string") {
    return id.length <= CONFIG.maxIdLength;
  }

  return (
    typeof id === "number" &&
    Number.isFinite(id)
  );
}

function validateRpcEnvelope(
  value: unknown
): boolean {

  if (!isRecord(value)) {
    return false;
  }

  if (value.jsonrpc !== "2.0") {
    return false;
  }

  const hasId = Object.hasOwn(value, "id");
  const hasMethod = Object.hasOwn(value, "method");
  const hasResult = Object.hasOwn(value, "result");
  const hasError = Object.hasOwn(value, "error");

  // JSON-RPC request or notification

  if (hasMethod) {

    if (
      typeof value.method !== "string" ||
      value.method.length === 0 ||
      value.method.length > CONFIG.maxMethodLength
    ) {
      return false;
    }

    if (hasResult || hasError) {
      return false;
    }

    if (
      hasId &&
      !validRequestId(value.id)
    ) {
      return false;
    }

    if (
      Object.hasOwn(value, "params") &&
      !isRecord(value.params)
    ) {
      return false;
    }

    return true;
  }

  // JSON-RPC response

  if (
    !hasId ||
    hasResult === hasError ||
    Object.hasOwn(value, "params")
  ) {
    return false;
  }

  if (
    !validRequestId(value.id) &&
    !(hasError && value.id === null)
  ) {
    return false;
  }

  if (hasError) {

    if (!isRecord(value.error)) {
      return false;
    }

    if (
      typeof value.error.code !== "number" ||
      !Number.isInteger(value.error.code) ||
      typeof value.error.message !== "string"
    ) {
      return false;
    }
  }

  return true;
}

// ============================================================
// 07. STRICT UTF-8 AND JSON VALIDATION
// ============================================================

function validateBody(
  body: Uint8Array<ArrayBuffer>
): Response | null {

  let parsed: unknown;

  try {

    const decoder = new TextDecoder(
      "utf-8",
      { fatal: true }
    );

    const text = decoder.decode(body);

    parsed = JSON.parse(text);

  } catch {

    return rpcError(
      400,
      -32700,
      "Parse error"
    );
  }

  if (!validateJsonComplexity(parsed)) {

    return rpcError(
      400,
      -32600,
      "Request complexity limit exceeded"
    );
  }

  if (!validateRpcEnvelope(parsed)) {

    return rpcError(
      400,
      -32600,
      "Invalid Request"
    );
  }

  return null;
}

// ============================================================
// 08. MCP SERVER FACTORY
// ============================================================

function createWorknelyServer(): McpServer {

  const server = new McpServer({
    name: CONFIG.name,
    version: CONFIG.version
  });

  // ----------------------------------------------------------
  // TOOL 01 - PUBLIC CAPABILITIES
  // ----------------------------------------------------------

  server.registerTool(
    "worknely_get_capabilities",
    {
      title: "Worknely Capabilities",

      description:
        "Returns public information about Worknely " +
        "and its currently available MCP functionality.",

      inputSchema: {},

      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
      }
    },

    async () => {

      const capabilities = {

        product: CONFIG.product,
        server: CONFIG.name,
        version: CONFIG.version,
        module: CONFIG.module,

        stage: "MCP Foundation",

        website: CONFIG.website,

        availableTools: [
          "worknely_get_capabilities"
        ],

        plannedTools: [
          "worknely_ats_analysis",
          "worknely_skill_gap",
          "worknely_job_match",
          "worknely_resume_optimizer",
          "worknely_interview_prep",
          "worknely_cover_letter",
          "worknely_career_plan"
        ],

        security: {
          accountAccess: false,
          databaseAccess: false,
          personalDataAccess: false,
          persistentStorage: false
        },

        careerAnalysisAvailableViaMcp: false
      };

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              capabilities,
              null,
              2
            )
          }
        ]
      };
    }
  );

  return server;
}

// ============================================================
// 09. SECURE HTTP REQUEST HANDLER
// ============================================================

export async function handleRequest(
  request: Request
): Promise<Response> {

  try {

    // Validate HTTP request headers

    const headerError = validateHeaders(request);

    if (headerError) {
      return headerError;
    }

    // Enforce body size and timeout

    const body = await readLimitedBody(request);

    if (body instanceof Response) {
      return body;
    }

    // Validate UTF-8, JSON and JSON-RPC envelope

    const bodyError = validateBody(body);

    if (bodyError) {
      return bodyError;
    }

    // Create isolated MCP instance

    const server = createWorknelyServer();

    const transport =
      new WebStandardStreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true
      });

    try {

      await server.connect(transport);

      const headers = new Headers(request.headers);

      headers.delete("content-length");
      headers.delete("transfer-encoding");
      headers.delete("content-encoding");

      const mcpRequest = new Request(
        request.url,
        {
          method: "POST",
          headers,
          body
        }
      );

      const response = await transport.handleRequest(
        mcpRequest
      );

      return secureResponse(response);

    } finally {

      await server.close();

    }

  } catch {

    return errorResponse(
      500,
      "Request processing failed"
    );
  }
}

// ============================================================
// 10. SERVER ENTRY POINT
// ============================================================

if (import.meta.main) {
  Deno.serve(handleRequest);
}

// ============================================================
// END - WORKNELY MCP SECURITY HARDENING
// Module 10.6.2.5.1.7
// Version 0.1.3
// SECURITY VALIDATION REQUIRED BEFORE DEPLOYMENT
// ============================================================
