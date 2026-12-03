
 // ============================================================
// WORKNELY MCP SERVER
// Module 10.6.2.1 - MCP Server Foundation
// Patch 10.6.2.2.1 - TypeScript Buffer Compatibility Fix
// Module 10.6.2.5.1.2 - MCP SDK Security Remediation
// Version: 0.1.2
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
  version: "0.1.2",
  module: "10.6.2.5.1.2",
  product: "Worknely",
  maxBodyBytes: 16384,
  website:
    "https://adamdenise.github.io/resume-optimization-toolkit/"
});

const ALLOWED_ORIGINS = new Set([
  "https://chatgpt.com",
  "https://adamdenise.github.io"
]);

// ============================================================
// 02. SECURITY RESPONSE
// ============================================================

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
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
      }
    }
  );
}

// ============================================================
// 03. REQUEST BODY PROTECTION
// TypeScript ArrayBuffer compatibility retained
// ============================================================

async function readLimitedBody(
  request: Request
): Promise<Uint8Array<ArrayBuffer> | Response> {

  const contentLength = request.headers.get(
    "content-length"
  );

  if (
    contentLength !== null &&
    Number(contentLength) > CONFIG.maxBodyBytes
  ) {
    return errorResponse(
      413,
      "Request too large"
    );
  }

  const reader = request.body?.getReader();

  if (!reader) {
    return errorResponse(
      400,
      "Request body required"
    );
  }

  const chunks: Uint8Array[] = [];
  let size = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      size += value.byteLength;

      if (size > CONFIG.maxBodyBytes) {
        await reader.cancel();

        return errorResponse(
          413,
          "Request too large"
        );
      }

      chunks.push(value);
    }

    const bytes = new Uint8Array(size);
    let offset = 0;

    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }

    return bytes;

  } finally {
    reader.releaseLock();
  }
}

// ============================================================
// 04. MCP SERVER FACTORY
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
// 05. HTTP REQUEST HANDLER
// ============================================================

Deno.serve(async (request: Request) => {

  // Origin validation

  const origin = request.headers.get("origin");

  if (
    origin &&
    !ALLOWED_ORIGINS.has(origin)
  ) {
    return errorResponse(
      403,
      "Origin not allowed"
    );
  }

  // Stateless HTTP transport

  if (request.method !== "POST") {
    return new Response(
      null,
      {
        status: 405,
        headers: {
          "Allow": "POST",
          "Cache-Control": "no-store"
        }
      }
    );
  }

  // Content-Type validation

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

  try {

    // Enforce request size limit

    const body = await readLimitedBody(
      request
    );

    if (body instanceof Response) {
      return body;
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

      const mcpRequest = new Request(
        request.url,
        {
          method: "POST",
          headers: request.headers,
          body
        }
      );

      return await transport.handleRequest(
        mcpRequest
      );

    } finally {

      await server.close();

    }

  } catch {

    return errorResponse(
      500,
      "Request processing failed"
    );

  }
});

// ============================================================
// END - WORKNELY MCP FOUNDATION
// Module 10.6.2.5.1.2
// Version 0.1.2
// SECURITY VALIDATION REQUIRED BEFORE DEPLOYMENT
// ============================================================
