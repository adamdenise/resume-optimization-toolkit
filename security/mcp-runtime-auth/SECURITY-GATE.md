# WORKNELY MCP — RUNTIME AUTHENTICATION SECURITY GATE

Version: 1.0.0
Date: 2026-12-06
Status: OFFLINE SECURITY GATE PASSED
Production authorization: NOT GRANTED
Deployment: DISABLED

## 01. Provenance and scope

Validated implementation branch: security/mcp-runtime-auth-integration
Validated commit: fb1972292ed4a55ff743818760d205197e34551a
Evidence branch: security/mcp-runtime-auth-evidence
Original baseline: f78319e46fa7b5be2f4880d069951de01d17cee9
Workflow: .github/workflows/worknely-mcp-runtime-auth-security.yml (V1.0.0)
Run: 47663946735; job: 146127574946; attempt: 1.
[Validated commit](https://github.com/adamdenise/resume-optimization-toolkit/commit/fb1972292ed4a55ff743818760d205197e34551a) | [Workflow logs](https://github.com/adamdenise/resume-optimization-toolkit/actions/runs/47663946735/job/146127574946)

The GitHub job API reports completed/success. Final logs at 2026-12-06 14:58:14 UTC confirm exact JUnit acceptance and the cumulative gate. This document records that execution; it does not rerun tests or grant authority.

## 02. Repository integrity

The original 377 baseline blobs were compared with the validated 387 blobs by path, SHA, mode and type. All original blobs match; no deletions or changes. Exactly ten additions:

- .github/workflows/worknely-mcp-runtime-auth-security.yml
- security/mcp-runtime-auth/RUNTIME-INTEGRATION-PLAN.md
- security/mcp-runtime-auth/runtime-auth-adapter.ts
- security/mcp-runtime-auth/runtime-auth-adapter_test.ts
- security/mcp-runtime-auth/runtime-auth-contract.ts
- security/mcp-runtime-auth/runtime-auth-contract_test.ts
- security/mcp-runtime-auth/runtime-auth-router.ts
- security/mcp-runtime-auth/runtime-auth-router_test.ts
- security/mcp-runtime-auth/runtime-integration-harness.ts
- security/mcp-runtime-auth/runtime-integration-harness_test.ts

The validated workflow also checked baseline ancestry, source hashes and unchanged tracked files after tests. The evidence branch is created from the validated commit; this document is the only authorized addition (expected 388 blobs). Post-commit integrity must be checked externally; this document cannot attest to its own future commit hash.

## 03. Confirmed execution

Deno 2.9.8; TypeScript check passed. All 14 suites passed. Exact declared test names matched JUnit testcase names, with no failures, errors, skipped or disabled tests. The skipped failure-summary workflow step is expected and is not a skipped test.

| Suite | Passed |
|---|---:|
| security/mcp-auth-authorization/privilege-escalation_test.ts | 40 |
| security/mcp-auth-authorization/tool-authorization_test.ts | 40 |
| security/mcp-auth-foundation/auth-config_test.ts | 40 |
| security/mcp-auth-jwt/jwks-provider_test.ts | 40 |
| security/mcp-auth-jwt/jwt-validator_test.ts | 40 |
| security/mcp-auth-metadata/auth-metadata_test.ts | 40 |
| security/mcp-provider-profile/provider-compatibility_test.ts | 40 |
| security/mcp-provider-profile/provider-token-profile_test.ts | 40 |
| security/mcp-provider-verification/provider-verification-contract_test.ts | 40 |
| security/mcp-provider-verification/provider-verification-engine_test.ts | 40 |
| security/mcp-runtime-auth/runtime-auth-adapter_test.ts | 40 |
| security/mcp-runtime-auth/runtime-auth-contract_test.ts | 40 |
| security/mcp-runtime-auth/runtime-auth-router_test.ts | 40 |
| security/mcp-runtime-auth/runtime-integration-harness_test.ts | 40 |
| Total | 560 |

400 regression + 160 runtime = 560 executed and passed. 120 historical controls were not rerun. Cumulative accounting: 680, not 680 tests executed in this run. Previous cumulative baseline: 520.

## 04. Exact Git blob SHA inventory

28 TypeScript files and two plans pinned by the workflow; workflow and operational server hashes recorded separately. These are Git blob identifiers, not archive SHA-256 digests.

| Path | Git blob SHA |
|---|---|
| .github/workflows/worknely-mcp-runtime-auth-security.yml | `6e20c93d4f44fe77e005509c3fd46029f7a95904` |
| security/mcp-auth-authorization/authorization-response.ts | `25b5f390bbb71f97e84b867da467436c03918189` |
| security/mcp-auth-authorization/privilege-escalation_test.ts | `f46e7c538e15ca3ecd61d26e418553519a83c339` |
| security/mcp-auth-authorization/tool-authorization.ts | `ba2d5466e0e1a05b82e7a6c80c7cc4edb7707a24` |
| security/mcp-auth-authorization/tool-authorization_test.ts | `369658a1f3546d346219267a74e51d3fdd22d5c7` |
| security/mcp-auth-foundation/auth-config.ts | `511d9fe45507395de2139c3e89334c6c3b2a488d` |
| security/mcp-auth-foundation/auth-config_test.ts | `0e0a72ecc0b00ccdbcaf5f6e62550b7b2548109a` |
| security/mcp-auth-jwt/jwks-provider.ts | `ce036b0909ae9365c4b0ddcbdf56ea4ba279bf56` |
| security/mcp-auth-jwt/jwks-provider_test.ts | `55afb49c9b29fde0980906cfbd3b0ae897ddea3e` |
| security/mcp-auth-jwt/jwt-validator.ts | `44ec433f7f15981e2e2f5016b7299f00172a7cd0` |
| security/mcp-auth-jwt/jwt-validator_test.ts | `de0ffdba1e327f0d0f6127bafe7a3e0498852c32` |
| security/mcp-auth-metadata/auth-metadata.ts | `e3b87d1dceeed886cc1b8963c8fce87f045eaa63` |
| security/mcp-auth-metadata/auth-metadata_test.ts | `f258701c229d8dae20f60223130cb73f04b02858` |
| security/mcp-provider-profile/provider-compatibility.ts | `c846b6d0c51427454994406a34a8af11740c24be` |
| security/mcp-provider-profile/provider-compatibility_test.ts | `02ad4d5d5808728751cffe11a7846c5c1bb99fa8` |
| security/mcp-provider-profile/provider-token-profile.ts | `224b228d5c0b8bb8fec6d43e9d5054fd24b47cd7` |
| security/mcp-provider-profile/provider-token-profile_test.ts | `bdd0b14bce2d22ff3d433e3582662b552495616a` |
| security/mcp-provider-verification/LIVE-VERIFICATION-PLAN.md | `e233b7dbf0dc5a02a277a83db168f1d506b1df33` |
| security/mcp-provider-verification/provider-verification-contract.ts | `f02b03ad12d546d2553b2574c728537f3c7c9e9d` |
| security/mcp-provider-verification/provider-verification-contract_test.ts | `61e0923c5d9b10486b9a43fb52c3335988cc467a` |
| security/mcp-provider-verification/provider-verification-engine.ts | `49ea8da7c09492753f1a532b2e86a63c87c51b43` |
| security/mcp-provider-verification/provider-verification-engine_test.ts | `1dcc0bcd6f67d90155ec22375c527287afabba45` |
| security/mcp-runtime-auth/RUNTIME-INTEGRATION-PLAN.md | `feda2b687c3de31872fa257c8863d53b47aee5f4` |
| security/mcp-runtime-auth/runtime-auth-adapter.ts | `c6a534a65d2f47f3f913942f55f67f6a611d7a16` |
| security/mcp-runtime-auth/runtime-auth-adapter_test.ts | `e4032d8c710d6785ecbe36ffd01a90b0d2222e00` |
| security/mcp-runtime-auth/runtime-auth-contract.ts | `a28f0285baf3f3c90e507f917cfe19faa0faea79` |
| security/mcp-runtime-auth/runtime-auth-contract_test.ts | `f12f9094bd2ec82efb0a7a55523dc567fa5024f4` |
| security/mcp-runtime-auth/runtime-auth-router.ts | `e41f9d09734bb5f74561176733fb58146678e89a` |
| security/mcp-runtime-auth/runtime-auth-router_test.ts | `9039903094575d678b3e862fadacb2714c25259e` |
| security/mcp-runtime-auth/runtime-integration-harness.ts | `c59a9a2c913944afaefb01e12f9a61cc3c4c1562` |
| security/mcp-runtime-auth/runtime-integration-harness_test.ts | `1592b1b7d3de17670b7fbb221ef7663c7fcd0850` |
| supabase/functions/worknely-mcp/index.ts | `54a6049009731cc9b429b3f0eee47c627d31ac72` |

## 05. Artifact evidence

Artifact ID: 15993747131
Name: worknely-runtime-auth-47663946735-1
Size: 42776 bytes; 31 files reported uploaded (14 JUnit reports, 14 test logs, inventory, Deno version, unified report).
Created: 2026-12-06T14:58:15Z
Expires: 2027-01-05T14:58:14Z
SHA-256: 4cb555a34eb8f14cf08b0ab1c9180c9c28c9c5e305de8ed36302d18011c5caf2
[Artifact](https://github.com/adamdenise/resume-optimization-toolkit/actions/runs/47663946735/artifacts/15993747131)

Upload log digest matches GitHub artifact API digest. Archive bytes were not independently downloaded, inspected or rehashed. Retention is limited; this document preserves metadata, not the archive itself.

## 06. Fail-closed evidence and boundaries

The offline tests cover strict parsing, exact routing, synthetic JWT/JWKS checks, forged authority rejection, concurrent isolation, notification handling, sanitized immutable results and blocked protected dispatch. The final harness tests include all 13 synthetic scenarios and seven protected tools. Zero-dispatch counters are structural invariants, not operational telemetry. The workflow runs Deno tests without permission grants, with --cached-only and --no-prompt. CI setup and artifact upload require GitHub infrastructure; offline refers to security test execution, not the entire CI service.

No live provider verification, compatibility confirmation, operational runtime integration, authentication or authorization grant, protected execution, account or administrative access, token issuance, production authorization or deployment is established by this gate. No real provider tokens or Supabase changes were authorized. Report restriction flags are declared policy states backed by the offline suite, not measurements of production behavior.

## 07. Eight unresolved live provider gaps

Source: security/mcp-provider-verification/LIVE-VERIFICATION-PLAN.md at the validated commit.

| Gap | Required future evidence | Status |
|---|---|---|
| PROFILE-GAP-01 | Exact resource-bound audience; reject default/foreign/ambiguous audience | OPEN |
| PROFILE-GAP-02 | Verified access-token type at+jwt or application/at+jwt and provenance | OPEN |
| PROFILE-GAP-03 | Mandatory valid jti and issuance policy; replay protection separately assessed | OPEN |
| PROFILE-GAP-04 | Explicit approved tool scopes and provider issuance/enforcement; no wildcard or role bypass | OPEN |
| PROFILE-GAP-05 | Trusted issuer JWKS, ES256/P-256 signature and rotation evidence | OPEN |
| PROFILE-GAP-06 | Verified registered client_id and independently reviewed allowlist | OPEN |
| PROFILE-GAP-07 | Authenticated non-anonymous role, verified subject and session evidence; no user_metadata authority | OPEN |
| PROFILE-GAP-08 | Verified iat/exp, maximum lifetime 3600 seconds, clock tolerance 0–60 seconds | OPEN |

Resolved: 0/8. Synthetic success does not resolve any live gap. Provider defaults are hypotheses, not observed configuration.

## 08. Warnings and limitations

Upload logs contain DEP0040 (punycode), DEP0169 (url.parse), and Node.js 20 deprecation/forced Node.js 24 for actions/upload-artifact@v4. No failure resulted in this run. External actions use version tags, not immutable commit pins; runner ubuntu-latest is mutable. Recommend separate reviewed supply-chain hardening. No independent full archive sanitization audit, live security assessment or operational telemetry. The workflow report flags are not independent proof of production restrictions. Test count is not a measure of exhaustive coverage. The historical 120 controls are not fresh evidence.

## 09. Next gates

Review provider feasibility against the exact existing contract; if incompatible, stop and propose a separately reviewed architecture without weakening validation. Obtain explicit approval for isolated live verification, least-privilege test identities, evidence retention and revocation. Independently review all eight gaps before proposing operational integration. Protected tools, independent security review and controlled release remain separate gates.

## 10. Change control

Documentation only. Preserve the implementation branch and all 387 validated blobs. No merge, provider calls, real tokens, Supabase changes or deployment. Offline gate PASSED; cumulative controls accounted for 680; live gaps resolved 0/8; production authorization NOT GRANTED; deployment DISABLED.
