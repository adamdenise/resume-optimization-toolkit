# WORKNELY MCP — LIVE PROVIDER VERIFICATION PLAN

Version: 1.0.0
Date: 2026-12-06
Status: PLANNING ONLY
Production authorization: NOT GRANTED
Deployment: DISABLED

## 01. Baseline and provenance

Validated source commit: 44e5234b71d7288bdbfe2d34f5d13a42f67bfd85.
Original inventory: 371 files; historical integrity: 366 files; approved security source hashes: 16.
Workflow V1.0.1, run 47661361390: 320 executed tests passed, plus 120 previously validated controls, yielding 440 cumulative controls.
Evidence: https://github.com/adamdenise/resume-optimization-toolkit/actions/runs/47661361390
Source contracts: security/mcp-provider-profile/provider-token-profile.ts and provider-compatibility.ts at the validated commit.
All eight provider gaps remain unresolved. This plan is not evidence of live compatibility.

## 02. Scope and prohibitions

Only offline planning and subsequent separately approved synthetic testing are in scope. No real tokens, production credentials, user data, provider network calls, Supabase changes, SQL, migrations, runtime integration, token issuance or deployment. No production authorization. Preserve all original source files and existing trust anchors. Future live verification requires separate explicit approval and an isolated environment.

## 03. Architecture and trust boundaries

Synthetic fixture generator (ephemeral test-only keys) -> bounded evidence input -> internal trusted verification adapter -> cryptographic checks -> verified claims -> client/scope/role policy -> sanitized evidence report -> fail-closed gate.
Separate synthetic and future live adapters. Synthetic results must never resolve live gaps. Do not accept caller-supplied verification booleans, trust anchors, keys, or approval decisions. Reject unknown fields, malformed inputs, oversized data, duplicate claims and unsupported algorithms. Reuse existing validators and policies without weakening them. No network or environment access during import. Future live JWKS retrieval must use the pinned issuer endpoint, bounded timeouts and response sizes, no untrusted redirects or token-supplied key URLs. Unknown keys and retrieval failures fail closed. No token passthrough.

## 04. Eight compatibility gaps and acceptance criteria

| Gap | Contract requirement | Positive evidence required in a future authorized live phase | Negative checks |
|---|---|---|---|
| PROFILE-GAP-01 audience | Exact Worknely MCP resource audience | Provider-issued access token cryptographically verified with approved resource audience; provider resource-binding behavior confirmed | Reject default authenticated audience, foreign or ambiguous audiences |
| PROFILE-GAP-02 token-type | at+jwt or application/at+jwt | Verified protected header matches existing access-token type policy; access-token provenance confirmed | Reject ID tokens, absent or unsupported type |
| PROFILE-GAP-03 token-id | Mandatory jti | Verified nonempty valid jti and provider issuance policy evidence | Reject missing, malformed or duplicate claim; assess replay separately, since jti alone does not prevent replay |
| PROFILE-GAP-04 scopes | Explicit approved Worknely tool scopes | Verified scope claim and provider issuance/enforcement evidence for authorized client and requested permissions | Reject wildcard, unknown scopes, missing required tool scope and role-based bypass |
| PROFILE-GAP-05 signing-key | ES256/P-256 | Trusted issuer JWKS and valid signature using approved key; rotation behavior documented | Reject symmetric algorithms, wrong curve, unknown kid, invalid signature and untrusted key URLs |
| PROFILE-GAP-06 oauth-client | Registered client allowlist | Verified client_id and independently reviewed registration/allowlist evidence | Reject unknown, malformed or mismatched clients |
| PROFILE-GAP-07 provider-role | authenticated non-anonymous user | Verified role, sub, is_anonymous and session evidence; provider semantics reviewed | Reject anonymous users, invalid subject, wrong role and user_metadata-based authorization |
| PROFILE-GAP-08 token-lifetime | Maximum 3600 seconds | Verified iat and exp, approved lifetime policy and bounded clock tolerance (0–60 seconds) | Reject expired, future-issued, malformed or excessive-lifetime tokens |

The exact existing contract governs acceptance; these criteria do not authorize changes to it. Provider defaults are hypotheses to verify, not observed project configuration.

## 05. Evidence contract

Proposed fields: schema version, baseline commit, verification mode, gap identifier, sanitized check identifier, result, evidence provenance, timestamp and reviewer status. Use closed enumerations and bounded immutable structures. Reject missing or duplicate gap identifiers, unknown modes, forged provenance and inconsistent results. Reports must never contain raw JWTs, private keys, credentials, personal identifiers or arbitrary exception messages. Synthetic evidence is explicitly labeled SYNTHETIC_ONLY. Future live evidence must be internally produced by an approved adapter, bound to the reviewed environment and configuration, and independently reviewed; a hash or self-declared flag alone is insufficient.

## 06. Verification engine

Use internally owned dependencies and existing trust anchors, JWT/JWKS validators and scope registry. Verify signature before trusting claims. Evaluate all eight gap requirements independently, aggregate failures without granting access, and return sanitized immutable results. Fail closed on exceptions, dependency mismatch, missing evidence, unsupported input and partial success. Synthetic execution always returns liveProviderVerified=false, providerCompatibilityConfirmed=false and compatibilityGapsResolved=0. Authentication, authorization, protected tools, account access, administrative access, token issuance, runtime integration and deployment remain false. Future live verification must be a separate reviewed implementation, not a mode switch controlled by callers.

## 07. Proposed implementation inventory

Directory: security/mcp-provider-verification/
- LIVE-VERIFICATION-PLAN.md (this document)
- provider-verification-contract.ts
- provider-verification-contract_test.ts
- provider-verification-engine.ts
- provider-verification-engine_test.ts

Workflow: .github/workflows/worknely-mcp-provider-verification.yml

Only this document is authorized in the present commit. Other files require subsequent approval.

## 08. Test and CI acceptance

Proposed 40 contract and 40 engine tests, subject to risk-based coverage review. Include malformed input, forged evidence, mode confusion, immutability, dependency integrity, all eight positive and negative synthetic checks, cross-client and cross-scope isolation, key mismatch, expiration boundaries, sanitized output and fail-closed behavior.
Future CI must verify exact branch, baseline ancestry, original 371 blob hashes and modes, exact approved additions, approved source hashes, pinned runtime, compilation, exact test inventory and JUnit names, zero failures/skips, and no tracked modifications. Preserve existing workflow unchanged. New workflow must explicitly account for the expanded inventory (377 files if all six proposed additions are approved) and run only on the new branch. No deployment jobs or production secrets. Review immutable action pinning before implementation.
Target: 400 executed tests (320 regression + 80 proposed new), plus 120 historical controls not rerun = 520 cumulative. This is a target, not a validated result.

## 09. Future live verification decision gates

First review current provider documentation and feasibility of resource audience, token type, jti and custom scopes. If the provider cannot meet the contract, stop and propose a separately reviewed authorization architecture; never silently relax validation. Then obtain explicit authorization for an isolated test environment, define least-privilege test clients and accounts, approve evidence retention and revocation procedures, and perform controlled verification without exposing tokens in logs. Independent review of all eight gaps is mandatory before any runtime integration proposal. Production approval remains a separate decision.

## 10. Change control and final status

Original validated branch remains unchanged. This documentation commit is not a new test execution. No merge to main, deployment, provider calls or Supabase changes. Preserve evidence links and distinguish synthetic, historical and live evidence.
Planning status: DOCUMENTED.
Live gaps resolved: 0/8.
Validated cumulative baseline: 440.
Proposed cumulative target: 520.
Production authorization: NOT GRANTED.
Deployment: DISABLED.
