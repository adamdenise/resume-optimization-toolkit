# Worknely MCP — Provider Verification Security Gate
Version: 1.0.0 | Evidence date: 2026-12-06 | Offline gate: PASSED

## 1. Scope and provenance
Repository: adamdenise/resume-optimization-toolkit
Validated branch: security/mcp-provider-live-verification
Validated commit: `f78319e46fa7b5be2f4880d069951de01d17cee9`
Prior baseline commit: `44e5234b71d7288bdbfe2d34f5d13a42f67bfd85`
Evidence branch: security/mcp-provider-verification-evidence
[GitHub Actions run 47662471566, job 146122889914](https://github.com/adamdenise/resume-optimization-toolkit/actions/runs/47662471566/job/146122889914)
Job completed successfully. Final gate logged at 14:43:05 UTC on 2026-12-06. This is an internal offline validation record, not an independent security certification or live provider approval.

## 2. Cumulative accounting
| Category | Count | Evidence status |
|---|---:|---|
| Historical controls not rerun | 120 | Carried forward |
| Regression tests | 320 | Passed in this run |
| Evidence Contract tests | 40 | Passed in this run |
| Verification Engine tests | 40 | Passed in this run |
| Executed total | 400 | 400 passed, 0 failed, 0 skipped |
| Cumulative total | 520 | 120 historical + 400 executed |

Prior cumulative baseline: 440. Increment: 80. The 520 figure does not mean 520 tests were executed in this run or that every control is independent.

## 3. Exact test suites
| Suite | Passed |
|---|---:|
| privilege-escalation_test.ts | 40/40 |
| tool-authorization_test.ts | 40/40 |
| auth-config_test.ts | 40/40 |
| jwks-provider_test.ts | 40/40 |
| jwt-validator_test.ts | 40/40 |
| auth-metadata_test.ts | 40/40 |
| provider-compatibility_test.ts | 40/40 |
| provider-token-profile_test.ts | 40/40 |
| provider-verification-contract_test.ts | 40/40 |
| provider-verification-engine_test.ts | 40/40 |
JUnit validation compared exact testcase name multisets against source declarations, required ten reports and rejected failures, errors, skipped and disabled cases. PVEC-01–40 and PVEE-01–40 passed.

## 4. Execution gates
Checkout, execution context, baseline and SHA inventory, Deno setup, Deno 2.9.8 version and TypeScript check, all ten suites, unchanged tracked repository, exact JUnit and cumulative gate, success summary, artifact upload and post-job cleanup all succeeded. Failure summary was skipped as expected.
Baseline inventory: 371 original blobs unchanged, six authorized additions, 377 total. Twenty TypeScript SHA pins and one planning document SHA verified. The workflow blob below is recorded for provenance, not a self-pin.

## 5. Git blob SHA inventory
| Path | Git blob SHA |
|---|---|
| `.github/workflows/worknely-mcp-provider-verification.yml` | `f65d4543e52750f0df9bdfd550e03fd6e9fe71b1` |
| `security/mcp-auth-authorization/authorization-response.ts` | `25b5f390bbb71f97e84b867da467436c03918189` |
| `security/mcp-auth-authorization/privilege-escalation_test.ts` | `f46e7c538e15ca3ecd61d26e418553519a83c339` |
| `security/mcp-auth-authorization/tool-authorization.ts` | `ba2d5466e0e1a05b82e7a6c80c7cc4edb7707a24` |
| `security/mcp-auth-authorization/tool-authorization_test.ts` | `369658a1f3546d346219267a74e51d3fdd22d5c7` |
| `security/mcp-auth-foundation/auth-config.ts` | `511d9fe45507395de2139c3e89334c6c3b2a488d` |
| `security/mcp-auth-foundation/auth-config_test.ts` | `0e0a72ecc0b00ccdbcaf5f6e62550b7b2548109a` |
| `security/mcp-auth-jwt/jwks-provider.ts` | `ce036b0909ae9365c4b0ddcbdf56ea4ba279bf56` |
| `security/mcp-auth-jwt/jwks-provider_test.ts` | `55afb49c9b29fde0980906cfbd3b0ae897ddea3e` |
| `security/mcp-auth-jwt/jwt-validator.ts` | `44ec433f7f15981e2e2f5016b7299f00172a7cd0` |
| `security/mcp-auth-jwt/jwt-validator_test.ts` | `de0ffdba1e327f0d0f6127bafe7a3e0498852c32` |
| `security/mcp-auth-metadata/auth-metadata.ts` | `e3b87d1dceeed886cc1b8963c8fce87f045eaa63` |
| `security/mcp-auth-metadata/auth-metadata_test.ts` | `f258701c229d8dae20f60223130cb73f04b02858` |
| `security/mcp-provider-profile/provider-compatibility.ts` | `c846b6d0c51427454994406a34a8af11740c24be` |
| `security/mcp-provider-profile/provider-compatibility_test.ts` | `02ad4d5d5808728751cffe11a7846c5c1bb99fa8` |
| `security/mcp-provider-profile/provider-token-profile.ts` | `224b228d5c0b8bb8fec6d43e9d5054fd24b47cd7` |
| `security/mcp-provider-profile/provider-token-profile_test.ts` | `bdd0b14bce2d22ff3d433e3582662b552495616a` |
| `security/mcp-provider-verification/LIVE-VERIFICATION-PLAN.md` | `e233b7dbf0dc5a02a277a83db168f1d506b1df33` |
| `security/mcp-provider-verification/provider-verification-contract.ts` | `f02b03ad12d546d2553b2574c728537f3c7c9e9d` |
| `security/mcp-provider-verification/provider-verification-contract_test.ts` | `61e0923c5d9b10486b9a43fb52c3335988cc467a` |
| `security/mcp-provider-verification/provider-verification-engine.ts` | `49ea8da7c09492753f1a532b2e86a63c87c51b43` |
| `security/mcp-provider-verification/provider-verification-engine_test.ts` | `1dcc0bcd6f67d90155ec22375c527287afabba45` |

## 6. Synthetic gap coverage
| Gap | Synthetic test | Live status |
|---|---|---|
| PROFILE-GAP-01: Resource audience | PVEE-04 passed | OPEN |
| PROFILE-GAP-02: Access token type | PVEE-05 passed | OPEN |
| PROFILE-GAP-03: Mandatory token ID | PVEE-06 passed | OPEN |
| PROFILE-GAP-04: Explicit scopes | PVEE-07 passed | OPEN |
| PROFILE-GAP-05: ES256/P-256 signing key | PVEE-08 passed | OPEN |
| PROFILE-GAP-06: Registered OAuth client | PVEE-09 passed | OPEN |
| PROFILE-GAP-07: Non-anonymous provider role | PVEE-10 passed | OPEN |
| PROFILE-GAP-08: Token lifetime | PVEE-11 passed | OPEN |
Engine uses internally generated ephemeral synthetic keys and tokens. No caller-supplied credentials, evidence or approval. Synthetic success does not establish real provider compatibility. Presence of jti alone does not establish replay prevention.

## 7. Evidence artifact
Name: worknely-provider-verification-47662471566-1
Artifact ID: 15992443595
[Download artifact](https://github.com/adamdenise/resume-optimization-toolkit/actions/runs/47662471566/artifacts/15992443595)
23 files; 32,473 bytes; retention 30 days.
Reported archive SHA-256: `29768a493754d06d4dd910a7c87ebf0666b28f1c070aa9422305d4802ed33a8b`.
Includes ten JUnit reports, ten suite logs, inventory.json, deno-version.txt and unified-provider-verification-report.json. Upload and digest confirmed from job logs; archive contents and digest not independently downloaded/recomputed. Preserve separately before expiration.

## 8. Security restrictions
Live provider verified: false; provider compatibility confirmed: false; live gaps resolved: 0/8; runtime authentication integrated: false; authentication and authorization granted: false; protected tools, account access, administrative access and token issuance enabled: false; production authorization granted: false; deployment authorized/performed: false. No real provider tokens, Supabase changes or deployment in this documentation operation. No production authorization is implied by passing the offline gate.

## 9. Warnings and limitations
Artifact upload emitted DEP0040 (punycode), DEP0169 (url.parse), and Node.js 20 deprecation warnings for actions/upload-artifact@v4. Nonblocking; upload succeeded. External action tags are not immutable commit pins. Historical 120 controls were not rerun; synthetic suites are not a live-provider audit. Engine gap tests exercise public report outcomes, not independent probes of every internal operation. Further live verification and independent review remain required.

## 10. Evidence preservation policy
This document is the sole intended addition on the evidence branch. The validated implementation branch and its strict 377-file inventory must remain unchanged. The evidence branch is expected to contain 378 blobs; it is not the validated execution branch. Do not merge this document into the strict inventory without an explicitly approved baseline update. Verify post-commit tree integrity separately. No deployment, runtime integration or provider changes authorized.
