
// ============================================================
// WORKNELY MCP SERVER
// Module 10.6.2.5.1.8 - MCP Protocol Tests
// Original Module: 10.6.2.4
// Target Server Version: 0.1.3
// Protocol Test Suite Version: 2.0.0
// Runtime: Deno
// Architecture: Stateless Streamable HTTP
// Expected Protocol Tests: 35
// External Dependencies: NONE
// Production Access: DISABLED
// Deployment: DISABLED
// ============================================================

import { handleRequest } from "./index.ts";

// ============================================================
// 01. TEST CONFIGURATION
// ============================================================

const CONFIG = Object.freeze({

  endpoint: "http://localhost/worknely-mcp",

  serverName: "worknely-mcp",

  serverVersion: "0.1.3",

  requestedProtocol: "2025-11-25",

  supportedProtocols: [
    "2025-11-25",
    "2025-06-18",
    "2025-03-26"
  ],

  product: "Worknely",

  toolName: "worknely_get_capabilities",

  trustedOrigin: "https://chatgpt.com",

  untrustedOrigin: "https://example.invalid",

  maxBodyBytes: 16384,

  expectedTests: 35

});

const INITIALIZE_PARAMS = {

  protocolVersion: CONFIG.requestedProtocol,

  capabilities: {},

  clientInfo: {
    name: "worknely-protocol-qa",
    version: "2.0.0"
  }

};

// ============================================================
// 02. ASSERTION ENGINE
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
  headers: Headers
): void {

  assertEquals(
    headers.get("Cache-Control"),
    "no-store",
    "Cache-Control"
  );

  assertEquals(
    headers.get("X-Content-Type-Options"),
    "nosniff",
    "X-Content-Type-Options"
  );

  assertEquals(
    headers.get("Referrer-Policy"),
    "no-referrer",
    "Referrer-Policy"
  );

  assertEquals(
    headers.get("X-Frame-Options"),
    "DENY",
    "X-Frame-Options"
  );

}

// ============================================================
// 03. PROTOCOL TYPES
// ============================================================

type RpcId = string | number;

type JsonRecord = Record<string, unknown>;

interface RpcError {

  code: number;

  message: string;

  data?: unknown;

}

interface RpcEnvelope {

  jsonrpc?: string;

  id?: RpcId | null;

  result?: JsonRecord;

  error?: RpcError;

}

interface ProtocolResponse {

  status: number;

  headers: Headers;

  text: string;

  json: RpcEnvelope | null;

}

interface RpcResponse extends ProtocolResponse {

  id: RpcId;

}

interface ToolDefinition {

  name?: string;

  inputSchema?: {
    type?: string;
  };

  annotations?: {
    readOnlyHint?: boolean;
    destructiveHint?: boolean;
    idempotentHint?: boolean;
    openWorldHint?: boolean;
  };

}

interface PublicCapabilities {

  product?: string;

  server?: string;

  version?: string;

  module?: string;

  stage?: string;

  website?: string;

  availableTools?: string[];

  plannedTools?: string[];

  careerAnalysisAvailableViaMcp?: boolean;

  security?: {

    accountAccess?: boolean;

    databaseAccess?: boolean;

    personalDataAccess?: boolean;

    persistentStorage?: boolean;

  };

}

// ============================================================
// 04. ISOLATED HTTP CLIENT
// ============================================================

async function request(
  options: {

    method?: string;

    headers?: Record<string, string>;

    body?: string;

    protocolVersion?: string;

  } = {}
): Promise<ProtocolResponse> {

  const headers = new Headers({

    "Content-Type": "application/json",

    "Accept":
      "application/json, text/event-stream",

    "MCP-Protocol-Version":
      options.protocolVersion ||
      CONFIG.requestedProtocol

  });

  for (
    const [key, value] of
    Object.entries(options.headers || {})
  ) {

    headers.set(key, value);

  }

  const input = new Request(

    CONFIG.endpoint,

    {

      method: options.method || "POST",

      headers,

      body: options.body

    }

  );

  // Direct invocation only.
  // No fetch and no external network requests.

  const response = await handleRequest(input);

  const text = await response.text();

  let json: RpcEnvelope | null = null;

  if (text.length > 0) {

    try {

      const parsed = JSON.parse(text);

      if (
        parsed !== null &&
        typeof parsed === "object" &&
        !Array.isArray(parsed)
      ) {

        json = parsed as RpcEnvelope;

      }

    } catch {

      json = null;

    }

  }

  assertSecurityHeaders(response.headers);

  return {

    status: response.status,

    headers: response.headers,

    text,

    json

  };

}

// ============================================================
// 05. JSON-RPC CLIENT
// ============================================================

async function rpc(

  method: string,

  params: JsonRecord = {},

  id: RpcId = 1,

  protocolVersion = CONFIG.requestedProtocol

): Promise<RpcResponse> {

  const response = await request({

    protocolVersion,

    body: JSON.stringify({

      jsonrpc: "2.0",

      id,

      method,

      params

    })

  });

  return {

    ...response,

    id

  };

}

function assertRpcSuccess(
  response: RpcResponse
): JsonRecord {

  assertEquals(

    response.status,

    200,

    "HTTP status"

  );

  assert(

    response.headers
      .get("Content-Type")
      ?.includes("application/json"),

    "Expected JSON response"

  );

  assert(

    response.json !== null,

    "Missing JSON-RPC response"

  );

  assertEquals(

    response.json.jsonrpc,

    "2.0",

    "JSON-RPC version"

  );

  assertEquals(

    response.json.id,

    response.id,

    "JSON-RPC response ID"

  );

  assert(

    !response.json.error,

    "Unexpected JSON-RPC error"

  );

  assert(

    response.json.result !== null &&

    typeof response.json.result === "object" &&

    !Array.isArray(response.json.result),

    "Missing JSON-RPC result"

  );

  return response.json.result;

}

// ============================================================
// 06. INITIALIZATION HELPERS
// ============================================================

async function initialize(): Promise<RpcResponse> {

  return await rpc(

    "initialize",

    INITIALIZE_PARAMS,

    "worknely-init"

  );

}

async function negotiateProtocol(): Promise<string> {

  const response = await initialize();

  const result = assertRpcSuccess(response);

  const protocol = result.protocolVersion;

  assert(

    typeof protocol === "string",

    "Missing negotiated protocol"

  );

  assert(

    CONFIG.supportedProtocols.includes(protocol),

    `Unsupported negotiated protocol: ${protocol}`

  );

  return protocol;

}

async function protocolRpc(

  method: string,

  params: JsonRecord = {},

  id: RpcId = 1

): Promise<RpcResponse> {

  const protocol = await negotiateProtocol();

  return await rpc(

    method,

    params,

    id,

    protocol

  );

}

// ============================================================
// 07. TOOL DISCOVERY HELPERS
// ============================================================

async function getTools(): Promise<ToolDefinition[]> {

  const response = await protocolRpc(

    "tools/list",

    {},

    "worknely-tools-list"

  );

  const result = assertRpcSuccess(response);

  assert(

    Array.isArray(result.tools),

    "Missing tools array"

  );

  return result.tools as ToolDefinition[];

}

async function getFoundationTool():
  Promise<ToolDefinition> {

  const tools = await getTools();

  const tool = tools.find(

    item => item.name === CONFIG.toolName

  );

  assert(

    tool !== undefined,

    "Foundation tool not discovered"

  );

  return tool;

}

// ============================================================
// 08. TOOL EXECUTION HELPERS
// ============================================================

async function callFoundationTool():
  Promise<RpcResponse> {

  return await protocolRpc(

    "tools/call",

    {

      name: CONFIG.toolName,

      arguments: {}

    },

    "worknely-capabilities"

  );

}

async function getCapabilities():
  Promise<PublicCapabilities> {

  const response = await callFoundationTool();

  const result = assertRpcSuccess(response);

  assert(

    result.isError !== true,

    "Foundation tool returned an error"

  );

  assert(

    Array.isArray(result.content),

    "Missing tool content"

  );

  assertEquals(

    result.content.length,

    1,

    "Tool content count"

  );

  const content = result.content[0];

  assertEquals(

    content?.type,

    "text",

    "Tool content type"

  );

  assert(

    typeof content?.text === "string",

    "Missing tool text payload"

  );

  const capabilities = JSON.parse(content.text);

  assert(

    capabilities !== null &&

    typeof capabilities === "object" &&

    !Array.isArray(capabilities),

    "Invalid capabilities JSON"

  );

  return capabilities as PublicCapabilities;

}

// ============================================================
// 09. INITIALIZATION TESTS
// Tests: MCP-01 to MCP-08
// ============================================================

Deno.test(
  "MCP-01: Initialize HTTP 200",
  async () => {

    const response = await initialize();

    assertEquals(

      response.status,

      200,

      "Initialize HTTP status"

    );

  }
);

Deno.test(
  "MCP-02: JSON-RPC response envelope",
  async () => {

    const response = await initialize();

    assertRpcSuccess(response);

  }
);

Deno.test(
  "MCP-03: Initialize response ID matches",
  async () => {

    const response = await initialize();

    assertEquals(

      response.json?.id,

      response.id,

      "Initialize response ID"

    );

  }
);

Deno.test(
  "MCP-04: Supported MCP protocol negotiated",
  async () => {

    const protocol = await negotiateProtocol();

    assert(

      CONFIG.supportedProtocols.includes(protocol),

      "Unsupported MCP protocol"

    );

  }
);

Deno.test(
  "MCP-05: Worknely server identity",
  async () => {

    const response = await initialize();

    const result = assertRpcSuccess(response);

    const serverInfo =
      result.serverInfo as JsonRecord | undefined;

    assertEquals(

      serverInfo?.name,

      CONFIG.serverName,

      "Server name"

    );

  }
);

Deno.test(
  "MCP-06: Worknely server version",
  async () => {

    const response = await initialize();

    const result = assertRpcSuccess(response);

    const serverInfo =
      result.serverInfo as JsonRecord | undefined;

    assertEquals(

      serverInfo?.version,

      CONFIG.serverVersion,

      "Server version"

    );

  }
);

Deno.test(
  "MCP-07: Tools capability advertised",
  async () => {

    const response = await initialize();

    const result = assertRpcSuccess(response);

    const capabilities =
      result.capabilities as JsonRecord | undefined;

    assert(

      capabilities?.tools !== undefined,

      "Tools capability missing"

    );

  }
);

Deno.test(
  "MCP-08: Stateless transport without session ID",
  async () => {

    const response = await initialize();

    assertRpcSuccess(response);

    assert(

      !response.headers.has("MCP-Session-Id"),

      "Unexpected MCP session identifier"

    );

  }
);

// ============================================================
// 10. INITIALIZED NOTIFICATION
// Test: MCP-09
// ============================================================

Deno.test(
  "MCP-09: Initialized notification accepted",
  async () => {

    const protocol = await negotiateProtocol();

    const response = await request({

      protocolVersion: protocol,

      body: JSON.stringify({

        jsonrpc: "2.0",

        method: "notifications/initialized"

      })

    });

    assertEquals(

      response.status,

      202,

      "Notification HTTP status"

    );

    assertEquals(

      response.text,

      "",

      "Notification response body"

    );

  }
);

// ============================================================
// 11. PING TESTS
// Tests: MCP-10 to MCP-11
// ============================================================

Deno.test(
  "MCP-10: Ping HTTP 200",
  async () => {

    const response = await protocolRpc("ping");

    assertEquals(

      response.status,

      200,

      "Ping HTTP status"

    );

  }
);

Deno.test(
  "MCP-11: Ping valid JSON-RPC result",
  async () => {

    const response = await protocolRpc(

      "ping",

      {},

      "worknely-ping"

    );

    assertRpcSuccess(response);

  }
);

// ============================================================
// 12. TOOL DISCOVERY TESTS
// Tests: MCP-12 to MCP-17
// ============================================================

Deno.test(
  "MCP-12: Tools list HTTP 200",
  async () => {

    const response = await protocolRpc("tools/list");

    assertEquals(

      response.status,

      200,

      "Tools list HTTP status"

    );

  }
);

Deno.test(
  "MCP-13: Exactly one foundation tool exposed",
  async () => {

    const tools = await getTools();

    assertEquals(

      tools.length,

      1,

      "Available tool count"

    );

  }
);

Deno.test(
  "MCP-14: Capabilities tool discovered",
  async () => {

    const tool = await getFoundationTool();

    assertEquals(

      tool.name,

      CONFIG.toolName,

      "Foundation tool name"

    );

  }
);

Deno.test(
  "MCP-15: Tool input schema available",
  async () => {

    const tool = await getFoundationTool();

    assertEquals(

      tool.inputSchema?.type,

      "object",

      "Tool input schema"

    );

  }
);

Deno.test(
  "MCP-16: Read-only annotation",
  async () => {

    const tool = await getFoundationTool();

    assertEquals(

      tool.annotations?.readOnlyHint,

      true,

      "Read-only annotation"

    );

  }
);

Deno.test(
  "MCP-17: Non-destructive annotation",
  async () => {

    const tool = await getFoundationTool();

    assertEquals(

      tool.annotations?.destructiveHint,

      false,

      "Destructive annotation"

    );

    assertEquals(

      tool.annotations?.idempotentHint,

      true,

      "Idempotent annotation"

    );

    assertEquals(

      tool.annotations?.openWorldHint,

      false,

      "Open-world annotation"

    );

  }
);

// ============================================================
// 13. TOOL EXECUTION TESTS
// Tests: MCP-18 to MCP-27
// ============================================================

Deno.test(
  "MCP-18: Tool call HTTP 200",
  async () => {

    const response = await callFoundationTool();

    assertEquals(

      response.status,

      200,

      "Tool call HTTP status"

    );

  }
);

Deno.test(
  "MCP-19: Tool execution successful",
  async () => {

    const response = await callFoundationTool();

    const result = assertRpcSuccess(response);

    assert(

      result.isError !== true,

      "Tool execution failed"

    );

  }
);

Deno.test(
  "MCP-20: Valid capabilities JSON payload",
  async () => {

    const capabilities = await getCapabilities();

    assert(

      typeof capabilities === "object",

      "Invalid capabilities payload"

    );

  }
);

Deno.test(
  "MCP-21: Worknely product identity",
  async () => {

    const capabilities = await getCapabilities();

    assertEquals(

      capabilities.product,

      CONFIG.product,

      "Product identity"

    );

    assertEquals(

      capabilities.server,

      CONFIG.serverName,

      "Capabilities server identity"

    );

  }
);

Deno.test(
  "MCP-22: Capabilities version matches",
  async () => {

    const capabilities = await getCapabilities();

    assertEquals(

      capabilities.version,

      CONFIG.serverVersion,

      "Capabilities version"

    );

  }
);

Deno.test(
  "MCP-23: No account access advertised",
  async () => {

    const capabilities = await getCapabilities();

    assertEquals(

      capabilities.security?.accountAccess,

      false,

      "Account access"

    );

  }
);

Deno.test(
  "MCP-24: No database access advertised",
  async () => {

    const capabilities = await getCapabilities();

    assertEquals(

      capabilities.security?.databaseAccess,

      false,

      "Database access"

    );

  }
);

Deno.test(
  "MCP-25: No personal data access advertised",
  async () => {

    const capabilities = await getCapabilities();

    assertEquals(

      capabilities.security?.personalDataAccess,

      false,

      "Personal data access"

    );

  }
);

Deno.test(
  "MCP-26: No persistent storage advertised",
  async () => {

    const capabilities = await getCapabilities();

    assertEquals(

      capabilities.security?.persistentStorage,

      false,

      "Persistent storage"

    );

  }
);

Deno.test(
  "MCP-27: Planned career tools not exposed as active",
  async () => {

    const capabilities = await getCapabilities();

    assertEquals(

      capabilities.careerAnalysisAvailableViaMcp,

      false,

      "Career analysis availability"

    );

    assert(

      Array.isArray(capabilities.availableTools),

      "Missing available tools"

    );

    assertEquals(

      capabilities.availableTools.length,

      1,

      "Active tool count"

    );

    assertEquals(

      capabilities.availableTools[0],

      CONFIG.toolName,

      "Active tool identity"

    );

    const expectedPlannedTools = [

      "worknely_ats_analysis",

      "worknely_skill_gap",

      "worknely_job_match",

      "worknely_resume_optimizer",

      "worknely_interview_prep",

      "worknely_cover_letter",

      "worknely_career_plan"

    ];

    assert(

      Array.isArray(capabilities.plannedTools),

      "Missing planned tools"

    );

    assertEquals(

      capabilities.plannedTools.length,

      expectedPlannedTools.length,

      "Planned tool count"

    );

    for (const tool of expectedPlannedTools) {

      assert(

        capabilities.plannedTools.includes(tool),

        `Missing planned tool: ${tool}`

      );

      assert(

        !capabilities.availableTools.includes(tool),

        `Planned tool incorrectly active: ${tool}`

      );

    }

    const discoveredTools = await getTools();

    for (const tool of discoveredTools) {

      assert(

        tool.name === CONFIG.toolName,

        "Unexpected active MCP tool"

      );

    }

  }
);

// ============================================================
// 14. INVALID MCP OPERATIONS
// Tests: MCP-28 to MCP-30
// ============================================================

Deno.test(
  "MCP-28: Unknown MCP method rejected",
  async () => {

    const response = await protocolRpc(

      "worknely/invalid-method",

      {},

      "invalid-method-test"

    );

    assertEquals(

      response.json?.error?.code,

      -32601,

      "Unknown method error code"

    );

    assertEquals(

      response.json?.id,

      response.id,

      "Unknown method response ID"

    );

    assert(

      response.json?.result === undefined,

      "Unknown method returned a result"

    );

  }
);

Deno.test(
  "MCP-29: Unknown tool rejected",
  async () => {

    const response = await protocolRpc(

      "tools/call",

      {

        name: "worknely_nonexistent_tool",

        arguments: {}

      },

      "unknown-tool-test"

    );

    assert(

      response.status < 500,

      "Unknown tool caused server failure"

    );

    assert(

      Boolean(response.json?.error) ||

      response.json?.result?.isError === true,

      "Unknown tool was not rejected"

    );

    assertEquals(

      response.json?.id,

      response.id,

      "Unknown tool response ID"

    );

  }
);

Deno.test(
  "MCP-30: Malformed JSON rejected",
  async () => {

    const response = await request({

      body: '{"jsonrpc":'

    });

    assertEquals(

      response.status,

      400,

      "Malformed JSON HTTP status"

    );

    assertEquals(

      response.json?.error?.code,

      -32700,

      "Malformed JSON error code"

    );

    assertEquals(

      response.json?.id,

      null,

      "Malformed JSON response ID"

    );

  }
);

// ============================================================
// 15. HTTP SECURITY BOUNDARIES
// Tests: MCP-31 to MCP-35
// ============================================================

Deno.test(
  "MCP-31: Untrusted origin rejected",
  async () => {

    const response = await request({

      headers: {

        Origin: CONFIG.untrustedOrigin

      },

      body: JSON.stringify({

        jsonrpc: "2.0",

        id: "untrusted-origin",

        method: "ping"

      })

    });

    assertEquals(

      response.status,

      403,

      "Untrusted origin HTTP status"

    );

  }
);

Deno.test(
  "MCP-32: GET method rejected",
  async () => {

    const response = await request({

      method: "GET",

      headers: {

        Accept: "text/event-stream"

      }

    });

    assertEquals(

      response.status,

      405,

      "GET HTTP status"

    );

    assertEquals(

      response.headers.get("Allow"),

      "POST",

      "Allowed HTTP methods"

    );

  }
);

Deno.test(
  "MCP-33: Unsupported content type rejected",
  async () => {

    const response = await request({

      headers: {

        "Content-Type": "text/plain"

      },

      body: "invalid"

    });

    assertEquals(

      response.status,

      415,

      "Unsupported content type status"

    );

  }
);

Deno.test(
  "MCP-34: Oversized request rejected",
  async () => {

    const body = JSON.stringify({

      jsonrpc: "2.0",

      id: "oversized-request",

      method: "ping",

      params: {

        padding: "x".repeat(17000)

      }

    });

    assert(

      new TextEncoder().encode(body).byteLength >
        CONFIG.maxBodyBytes,

      "Test payload is not oversized"

    );

    const response = await request({

      body

    });

    assertEquals(

      response.status,

      413,

      "Oversized request status"

    );

  }
);

Deno.test(
  "MCP-35: Trusted ChatGPT origin accepted",
  async () => {

    const protocol = await negotiateProtocol();

    const id = "trusted-chatgpt-origin";

    const response = await request({

      protocolVersion: protocol,

      headers: {

        Origin: CONFIG.trustedOrigin

      },

      body: JSON.stringify({

        jsonrpc: "2.0",

        id,

        method: "ping"

      })

    });

    assertRpcSuccess({

      ...response,

      id

    });

    assert(

      !response.headers.has("MCP-Session-Id"),

      "Unexpected session ID"

    );

  }
);

// ============================================================
// END - WORKNELY MCP PROTOCOL TEST SUITE
// Module 10.6.2.5.1.8
// Original Module: 10.6.2.4
// Target Server Version: 0.1.3
// Test Suite Version: 2.0.0
// Total Protocol Tests: 35
// Existing HTTP Runtime Tests: 35
// Combined Test Target: 70
// External Network Access: NONE
// Production Deployment: DISABLED
// ============================================================
