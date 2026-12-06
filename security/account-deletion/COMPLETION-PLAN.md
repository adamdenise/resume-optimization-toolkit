# Worknely Account Deletion Secure Completion Plan
Version: 1.0.0 | Stage 01 | Status: PLANNING ONLY
Baseline: 79dd56da79d6e32c4b55c08c6a650554183d44f3
Security Lock: ACTIVE IN SOURCE | Production authorization: NOT GRANTED | Deployment: DISABLED FOR THIS PLAN

## 01. Scope and provenance
This document is based on the static Secure Completion Assessment at the pinned baseline. No live schema, credentials, deletion, deployment or new tests are authorized. Preserve all 342 original blobs and all existing branch heads. MCP baseline remains 680 cumulative controls (560 executed in the previous MCP validation, 120 historical not rerun); do not add deletion controls to that count. WAS is deferred. This plan does not assert live readiness.

Pinned source inventory (paths relative to baseline):
- supabase/functions/worknely-delete-account/index.ts — fdbab580a755f868e7f504d27546ed53123530ad; V7.21.4.12.16.
- worknely-deletion-executor.js — 3ca19a41508397ebdc5a95c6d41a3252ed3fd9e4; V7.21.4.12.9.
- worknely-account-deletion-status.js — 5c586ac3c88fca94b609366904c4e5a6ceba2779; V7.21.4.12.20.
- worknely-deletion-diagnostic.js — 80004861c7ee740ccfbcb255a3e01982ffcceb52; V7.21.4.12.18.
- worknely-privacy-center.js — 677c6718ab37d90cf2310dcbc877d77d8851bf8a; legacy.
- worknely-privacy-center-v7.21.5.5.1.js — 0dd53546f3cfad81f7c8f7fe22961bd1ea6f8ea8.
- worknely-data-export.js — 9c136b81b1b8d171c80b72ee1b2b0ca2a176f1df; V7.21.3.5.1.
- index.html — ff9f412683dfc5516bc2b85a2b97c5aa4a0dc24c.
- .github/workflows/deploy-account-deletion.yml — e22467f90b8a2a4edde93073b4597086c0146f14.

## 02. Current contract and remediation register
Backend uses nonprivileged auth.getUser(token), origin and method checks, JSON content type, bounded 4096-byte UTF-8 body, field allowlist, sanitized errors. Status returns HTTP 200 BACKEND_READY with securityLock=true, deletionEnabled=false, dryRunOnly=true, dryRunAuthorized=false, mode=security-locked. All deletion requests reaching the execution gate return 503 DELETION_DISABLED. No admin client. controlledTestCompleted is a source assertion, not fresh evidence.
| ID | Finding | Required resolution |
|---|---|---|
| AD-GAP-01 | Historical executor expects V7.21.4.12.2 and restricted-execution, incompatible with locked backend | Preserve historical reference; exclude from release assets; design new contract, never bypass checks |
| AD-GAP-02 | Export self-test compares VERSION to 7.21.3.3 rather than actual 7.21.3.5.1 | Correct version assertion with explicit version policy and regression |
| AD-GAP-03 | Export covers three tables and selected Auth fields only | Inventory all data including preferences; document scope and lawful retention |
| AD-GAP-04 | Existing deployment workflow intentionally enforces lock, maps source to dynamic-task and lists deployed functions | Preserve workflow; separate future gated release pipeline; listing is not runtime proof |
| AD-GAP-05 | Status engine and active Privacy Center accept locked mode only; deletion button disabled | New versioned frontend contract, six languages, explicit confirmation and verified progress |
All gaps OPEN. Executor and diagnostic are not loaded by baseline index.html; other entrypoints and packaging require verification.

## 03. Preliminary data inventory
| Category | Evidence / coverage | Required evidence before activation |
|---|---|---|
| resumes | Export owner filter user_id | Schema, FK, RLS, triggers, dependent records |
| career_analyses | Same | Same |
| job_applications | Same | Same |
| privacy_preferences | Candidate additional category, exact persistence unverified | Actual storage location, owner and retention |
| Auth identity | Selected profile fields exported | Identity lifecycle and provider behavior |
| Sessions / refresh tokens | Excluded from export | Revocation and residual access-token enforcement |
| Browser data | Excluded | Per-owner storage/cache inventory, logout and cleanup |
| Storage objects | Unknown | Buckets, ownership, references and deletion constraints |
| Logs, backups, external processors | Excluded/unknown | Retention, lawful exceptions, restore suppression and processor obligations |
| Other tables, billing, subscriptions | Unknown | Exhaustive catalog and applicable retention/cancellation |
Export uses keyset pagination of 100, maximum 50000 rows per table, 20 MiB final file, 120-second prepared lifetime, ownership checks and selected columns. Separate reads are not atomic. Downloaded copies cannot be remotely erased. Export is optional, not a deletion prerequisite. Inventory contract must identify each resource, owner key, dependencies, deletion/anonymization policy, verification method and evidence status. Unknown ownership or missing coverage blocks activation.

## 04. Mandatory acceptance gates
G01 Server-derived verified identity only; no caller-selected target.
G02 Cross-account deletion impossible under tested adversarial inputs.
G03 Recent server-verified reauthentication and explicit confirmation bound to user/session/request and expiry.
G04 Complete verified data inventory and documented retention exceptions.
G05 Durable idempotency, single active operation per owner, replay protection.
G06 Concurrent writes blocked server-side throughout deletion, including old sessions.
G07 Recoverable partial failures, durable checkpoints and reconciliation.
G08 Verify own-data outcomes and preservation of foreign data.
G09 Revoke refresh sessions and deny residual access tokens; verify identity removal.
G10 No privileged credentials in frontend, logs or artifacts; least privilege server-side.
G11 Sanitized responses and minimal retention-limited audit records.
G12 Full applicable regression, independent review and separate explicit activation approval.
All gates UNVERIFIED for operational execution. Offline tests cannot close live gates.

## 05. Threat model
Trust boundaries: browser (untrusted), HTTP gateway, verified Auth identity, server authorization, durable operation state, database and isolated privileged executor. Threats and proposed controls:
- Cross-account targeting / forged identity: reject target fields, derive owner from verified identity, enforce owner-scoped operations and negative tests.
- Stolen token / replay: fresh proof, single-use short-lived confirmation, session binding, durable idempotency; typed phrase alone is not reauthentication.
- Race / duplicate requests: atomic state transitions, per-owner uniqueness and locks; browser busy flag is not security.
- Concurrent writes / stale JWT: server-enforced deletion state across all write and read paths, deny access while pending, do not rely on local logout.
- Partial failure / timeout: durable checkpoint, bounded retries, reconciliation and manual review on ambiguous outcomes.
- Privilege escalation / leakage: isolate administrative adapter, least privilege, no client credentials, redact tokens and personal data.
- Malformed input / resource exhaustion: strict duplicate-key rejection, exact action schema, bounded body/time/depth, rate limits, safe errors; CORS is not authentication.
- Supply chain / accidental deployment: pinned dependencies and actions, separate offline CI, immutable evidence, explicit release approval.
- Backup restore / retained data: documented exceptions, expiry and restore-time deletion suppression.
Risk severity is proposed, not proof of exploitation.

## 06. Fail-closed architecture and proposed contract
Keep current locked endpoint and status behavior unchanged. Future versioned interface must distinguish service readiness from operation status. Proposed stages: verified identity -> fresh authentication -> explicit confirmation -> durable request -> inventory validation -> isolated executor -> reconciliation -> verified receipt. Exact schemas and codes to be finalized in Stage 03. No user-supplied identity, privilege, adapter, approval or arbitrary table names. Deny unknown fields, actions and versions. Fail closed on dependency failure, incomplete inventory or uncertain outcome. Status requests must never cause deletion. Any future status lookup must enforce ownership, including after identity removal (design a minimal, expiring receipt mechanism without exposing account data). Preserve six-language UI, recovery-mode guards, account-switch invalidation and cancellation of pending reads. No automatic deletion on page load.

## 07. Transactions and reconciliation
Proposed state machine: REQUESTED -> VERIFIED -> ACCESS_BLOCKED -> DATA_PURGE_PENDING -> DATA_PURGED -> IDENTITY_PURGE_PENDING -> VERIFYING -> COMPLETED; failure states RETRY_PENDING and MANUAL_REVIEW. Cancellation permitted only before irreversible work, with explicit policy. State names are provisional.
Use atomic database transactions for state changes and related database operations where verified feasible; do not assume Auth, Storage and PostgreSQL share a transaction. Persist minimal operation state outside cascading user records with controlled access and retention. Acquire per-owner lock, enforce write barrier, revoke sessions as supported, delete dependent records in verified order, reconcile storage and Auth separately, verify outcomes before completion. Retain access barrier until all relevant gates pass. Use durable idempotency keys bound to owner and operation; retry only known-safe steps. On lost response, inspect authoritative state before retrying; never report success solely from HTTP 200. No rollback promise for irreversible deletion. Recovery means forward reconciliation, not restoration of erased data. Verify foreign-account fixtures unchanged. Define bounded retry/backoff, escalation and retention before implementation.

## 08. Ten-stage roadmap
1. Completion Plan (this document): pinned baseline and scope.
2. Data Ownership & Inventory Contract: static catalog, unknowns, evidence requirements; live discovery separately authorized.
3. Deletion Security Contract: exact schemas, trust boundaries, reauthentication, gates.
4. Deletion State Machine: pure offline transitions and invariants.
5. Synthetic Deletion Executor: in-memory fixtures, injected failures, no real provider or credentials.
6. Data Export Remediation: version regression and inventory coverage; no silent expansion of sensitive fields.
7. Privacy Center Integration: simulated status and confirmation, six languages, no real execution.
8. Unified Deletion Security Tests: offline CI, immutable inventory and reports.
9. Independent Security Review: evidence review, unresolved gaps and separate approval.
10. Controlled Activation: separately authorized isolated environment, disposable fixtures, live evidence and release decision; never automatic.
Stages 02–10 pending. Stage 01 completion requires post-commit integrity verification.

## 09. Test and evidence plan
Define unique test IDs and expected results before implementation; no fabricated counts. Suites: HTTP/schema (method, origin, content type, malformed UTF-8, duplicate keys, limits, timeout); identity (missing/invalid/expired session, foreign owner, recovery mode, stale authentication); confirmation/replay (expiry, wrong session, duplicate request); state machine (invalid transitions, concurrent requests, cancellation boundary); executor (synthetic ownership, dependency ordering, partial failures, lost response, retries, foreign fixtures); export (version, pagination, bounds, account switch, expiry, no credentials); UI (six languages, accessibility, disabled default, stale responses, no automatic execution); release guard (no real network, secrets, admin client or deployment in offline suite).
Record commit, source hashes, tool versions, exact test inventory, pass/fail/skip counts, logs and sanitized artifacts. Fail on missing tests, unexpected skips, source drift or failed invariants. Preserve existing MCP evidence and keep deletion counts separate. Future isolated live tests require separate authorization and verify schema/RLS, session revocation, storage, Auth deletion, reconciliation and foreign fixture integrity. No live tests in this plan.

## 10. Change control and release gate
Only this Markdown document is authorized for addition on security/account-deletion-completion. No operational source edits, merges, workflow dispatch, Supabase changes, real tokens, account deletion or deployment. Preserve Security Lock constants and existing deployment workflow. Compare all baseline blob paths, modes, types and SHA values before and after commit; require exactly one addition and unchanged pre-existing branch heads. Record verification externally after commit. Unknown live configuration remains a blocker. Production authorization NOT GRANTED; WAS DEFERRED; MCP baseline 680 preserved.
