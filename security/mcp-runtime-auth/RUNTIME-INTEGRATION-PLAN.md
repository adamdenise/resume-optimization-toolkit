# WORKNELY MCP — Runtime Authentication Integration Plan
Version: 1.0.0 | Date: 2026-12-06
Status: PLANNING ONLY | Production authorization: NOT GRANTED | Deployment: DISABLED

## 01. Baseline and scope
Validated commit: f78319e46fa7b5be2f4880d069951de01d17cee9
Branch: security/mcp-runtime-auth-integration
377 original Git blobs. Offline gate: 400 executed tests passed, zero failures/skips, plus 120 historical controls not rerun = 520 cumulative.
Evidence: https://github.com/adamdenise/resume-optimization-toolkit/actions/runs/47662471566/job/146122889914
Evidence documentation: https://github.com/adamdenise/resume-optimization-toolkit/blob/security/mcp-provider-verification-evidence/security/mcp-provider-verification/SECURITY-GATE.md
This plan authorizes no runtime changes, real credentials, provider network calls, Supabase changes, SQL, deployment or production access. Only this document is authorized for this commit.

## 02. Existing server and security boundary
Source: supabase/functions/worknely-mcp/index.ts at the baseline commit; blob 54a6049009731cc9b429b3f0eee47c627d31ac72.
Version 0.1.3, MCP SDK 1.32.2, stateless Streamable HTTP, POST only, 16384-byte body limit, depth 16, nodes 1024, body timeout 5000 ms. One registered public capabilities tool; seven planned protected tools. Existing HTTP, UTF-8, JSON-RPC and response hardening must remain intact. JSON.parse currently does not reject duplicate keys; authentication and authorization are not connected. Do not modify the operational entry point or its lockfile in this module.

## 03. Fail-closed architecture
Untrusted HTTP -> bounded HTTP validation -> strict UTF-8 and duplicate-aware JSON parsing -> canonical request classification -> explicit public route allowlist OR protected authentication boundary -> internally owned JWT/JWKS validation -> verified identity -> exact tool authorization -> live provider evidence gate -> independent execution approval -> protected dispatch.
All protected dispatch remains blocked in this module, including when synthetic authentication and scope checks succeed. Unknown routes, malformed requests, missing evidence, dependency errors and exceptions deny access. Public routes must never expose protected tools or data. No implicit public fallback. Preserve notification semantics (no JSON-RPC response to notifications); reject unauthorized notifications without invoking handlers. Define metadata routing separately from POST transport and review MCP protocol compatibility before operational integration. Parse once into a bounded canonical representation; ensure SDK dispatch cannot reinterpret a different method or tool. Reject duplicate decoded JSON keys, ambiguous envelopes, unsupported batches and unexpected request fields. Enforce body, depth, node and time limits during parsing. Reject duplicate/combined authorization headers and unsupported credential locations. Never trust Origin as authentication.

## 04. Dependencies and trust ownership
Reuse without weakening: security/mcp-auth-foundation/auth-config.ts (pinned trust anchors, scope/client policy); security/mcp-auth-metadata/auth-metadata.ts (resource metadata); security/mcp-auth-jwt/jwt-validator.ts and jwks-provider.ts (signature, claims, trusted keys); security/mcp-auth-authorization/tool-authorization.ts and authorization-response.ts (exact scopes and sanitized responses); security/mcp-provider-profile/provider-token-profile.ts and provider-compatibility.ts; security/mcp-provider-verification/provider-verification-contract.ts and provider-verification-engine.ts (synthetic evidence only).
ToolAuthorizationEngine.executionAllowed remains false even on policy success. Internally own dependencies, clock and synthetic fixtures; no caller-supplied identity, keys, adapters, scopes or approval. No network or environment access during import. Synthetic adapter must never be selectable by a request in production. Future live JWKS uses pinned endpoint, bounded retrieval, no redirects or stale fallback; unknown keys fail closed. Keep request identity isolated; no global identity cache. No token passthrough or raw credentials in responses/logs.

## 05. Tool registry
| Tool | Exact scope |
|---|---|
| worknely_ats_analysis | ats:analyze |
| worknely_skill_gap | skills:analyze |
| worknely_job_match | jobs:match |
| worknely_resume_optimizer | resume:optimize |
| worknely_interview_prep | interview:prepare |
| worknely_cover_letter | coverletter:generate |
| worknely_career_plan | career:plan |
Confirm registry equality against existing policy before implementation. No wildcard, implicit inheritance, role bypass or user_metadata authorization. Account, administrative, database and personal data access remain disabled. Only worknely_get_capabilities is currently registered.

## 06. Eight unresolved provider gaps
| Gap | Future live acceptance evidence |
|---|---|
| PROFILE-GAP-01 | Exact resource audience and provider resource binding; reject default/foreign audience |
| PROFILE-GAP-02 | Verified at+jwt or application/at+jwt and access-token provenance; reject ID tokens |
| PROFILE-GAP-03 | Valid mandatory jti and issuance policy; replay assessed separately |
| PROFILE-GAP-04 | Explicit approved scopes issued and enforced for client; reject wildcard/unknown scopes |
| PROFILE-GAP-05 | Trusted ES256/P-256 signature, pinned JWKS and rotation; reject wrong curve/unknown kid |
| PROFILE-GAP-06 | Verified client_id and independently reviewed registration/allowlist |
| PROFILE-GAP-07 | Verified authenticated non-anonymous role, subject and session evidence; no user_metadata authority |
| PROFILE-GAP-08 | Verified iat/exp, lifetime <=3600 seconds, clock tolerance 0–60 seconds |
All eight remain OPEN; synthetic 8/8 is not live evidence. If provider cannot satisfy contract, stop and propose separately reviewed alternative, never silently weaken policy. Live verification requires separate approval, isolated environment and independent review.

## 07. Ten proposed deliverables
Directory security/mcp-runtime-auth/ unless specified.
1. RUNTIME-INTEGRATION-PLAN.md
2. runtime-auth-contract.ts
3. runtime-auth-contract_test.ts (40 proposed)
4. runtime-auth-router.ts
5. runtime-auth-router_test.ts (40 proposed)
6. runtime-auth-adapter.ts
7. runtime-auth-adapter_test.ts (40 proposed)
8. runtime-integration-harness.ts
9. runtime-integration-harness_test.ts (40 proposed)
10. .github/workflows/worknely-mcp-runtime-auth-security.yml
Each subsequent addition requires explicit authorization. Expected final inventory 387 blobs if exactly ten additions; 378 after this plan. No modifications to original 377 blobs.

## 08. Implementation and test strategy
Contract: closed enums, immutable bounded decisions, deny-by-default flags and provenance. Router: strict parsing, exact method/tool classification, public allowlist, notification handling and sanitized errors. Adapter: reuse internally owned authorization engine with synthetic fixtures, no real provider access; policy satisfaction never grants execution. Harness: isolated request-to-response simulation, zero protected handler invocations, no operational server registration. Test malformed/oversized input, duplicate keys including escaped equivalents, parser disagreement, forged identity/approval, missing/invalid credentials, wrong audience/client/scope/role, expired tokens, key mismatch, concurrent isolation, notification behavior, sanitized output, dependency failures and synthetic/live confusion. Verify no side effects on denied paths. Test counts are proposed, subject to risk coverage review.

## 09. CI and acceptance criteria
Require exact branch and baseline ancestry; compare all 377 original blob paths, modes, types and hashes; exact ten approved additions; pin security source hashes; verify working tree integrity; pin Deno 2.9.8 subject to compatibility review; compile TypeScript; run 400 regression tests plus proposed 160 new tests; exact unique test inventory and JUnit name multisets; zero failures/errors/skips; no tracked changes; no provider network permissions or production secrets; no deployment jobs. Review immutable action SHA pinning and dependency lock integrity. Report sanitized evidence and artifact digest. Require zero unauthorized protected executions, forged identity rejection, cross-request/client isolation, no credential leakage, unchanged operational server and all production flags false. Target 560 executed + 120 historical not rerun = 680 cumulative, not yet validated. Do not count synthetic gap coverage as live resolution.

## 10. Release gates and change control
Offline harness validation -> separately authorized live provider feasibility and verification -> independent review of all eight gaps -> separately approved operational integration and regression -> protected career tool integration with ownership/data access review -> independent security review -> separately authorized controlled release. Review current MCP and Supabase documentation and deployment packaging/gateway behavior before operational changes. No merge to main or deployment in this module. Preserve baseline evidence branch separately.
Current baseline 520; proposed 680; live gaps resolved 0/8; runtime authentication integrated false; protected tools enabled false; account/admin access false; token issuance false; production authorization false; deployment false.
