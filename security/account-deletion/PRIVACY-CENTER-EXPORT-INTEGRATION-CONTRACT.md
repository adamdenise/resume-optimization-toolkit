# Worknely Privacy Center Export Integration Security Contract
Stage 06.10.2 | V1.0.0 | PROPOSED / DOCUMENTARY ONLY
Immutable baseline 4c1750d2a2033aed137d46221687153c4438f2e2
Security Lock ACTIVE IN SOURCE; WAS DEFERRED; production authorization NOT GRANTED.

## 1. Scope and provenance
This contract formalizes P6 from the migration blueprint. It does not implement P6, activate the candidate, authorize migration or close any acceptance gate. Exact source pins:
- security/account-deletion/DATA-EXPORT-MIGRATION-BLUEPRINT.md — 030308c0b52352a94c3b23f7dfd2f774808db984
- security/account-deletion/DATA-EXPORT-REMEDIATION-CONTRACT.md — cc20ed527ca04ace2f8d78560e6996111ce72ce6
- security/account-deletion/data-export-release-candidate.js — 42d97bf990137426ac0f87be07c5cf5a2b639bb1
- worknely-privacy-center-v7.21.5.5.1.js — 0dd53546f3cfad81f7c8f7fe22961bd1ea6f8ea8
- worknely-data-export.js — 9c136b81b1b8d171c80b72ee1b2b0ca2a176f1df
- index.html — ff9f412683dfc5516bc2b85a2b97c5aa4a0dc24c
Current active engine 7.21.3.5.1, stale selfTest/header/footer 7.21.3.3; candidate 7.21.3.6-rc.3 isolated under WorknelyDataExportReleaseCandidate. Active global WorknelyDataExport and event worknely:dataexportready; candidate event worknely:dataexportcandidateready. Index currently loads active engine and Privacy Center 7.21.5.5.1. UI exportEngine checks prepareExport only; resetExport clears expiry, increments revision and discards but does not propagate cancelExport; exportValid checks ticket/owner/exportAllowed, not explicit captured engine/session/mount identity. Downloading UI lacks explicit cancel control. These are source observations, not evidence of exploitation. Final active release version remains unassigned.

## 2. Normative P6 controls and proposed test inventory
All controls OPEN. Test IDs PCET-01 through PCET-12 are scenario groups, not executed tests or individual case counts. Each semicolon-separated scenario requires its own independently asserted case in a later authorized harness.
### P6-01 — Version compatibility
Requirement: Require independently pinned approved engine/UI pair, exact runtime version and required callable API; validate ready event and current global identity. Missing or mixed assets disable export; no fallback to older engine.
Proposed PCET-01 scenarios: Missing engine; wrong version; missing cancelExport; stale ready event; mixed cache pair.
Acceptance: every applicable scenario passes with no unauthorized publication, handoff or state mutation; retain sanitized evidence. Status OPEN.

### P6-02 — Ownership
Requirement: Bind explicit expectedUserId to verified current owner, engine/client identity and session epoch. UI never receives tokens or selects another dataset.
Proposed PCET-02 scenarios: Foreign owner; owner changes before confirm; owner changes during prepare; malformed owner.
Acceptance: every applicable scenario passes with no unauthorized publication, handoff or state mutation; retain sanitized evidence. Status OPEN.

### P6-03 — Consent
Requirement: Only explicit confirmation invokes prepareExport; new operation requires fresh consent; initialization, refresh and language changes never initiate export.
Proposed PCET-03 scenarios: Load without consent; cancel confirmation; double confirm; retry requires consent.
Acceptance: every applicable scenario passes with no unauthorized publication, handoff or state mutation; retain sanitized evidence. Status OPEN.

### P6-04 — Cancellation
Requirement: Invalidate UI ticket first, clear timer, detach capability, cancel captured engine only while operation ownership is current, discard in finally. Global cancelExport is not per-operation; serialize ownership and prohibit stale callbacks cancelling newer work.
Proposed PCET-04 scenarios: Cancel pending query; cancel ready capability; cancel native handoff; old cancellation cannot cancel new operation.
Acceptance: every applicable scenario passes with no unauthorized publication, handoff or state mutation; retain sanitized evidence. Status OPEN.

### P6-05 — Stale UI
Requirement: Check ticket, owner, session epoch, engine identity, connected current mount, allowed stage and recovery/suspension after each await and before publication. Discard stale returned capability without updating new UI.
Proposed PCET-05 scenarios: Late success; late error; detached mount; remounted UI; replaced engine.
Acceptance: every applicable scenario passes with no unauthorized publication, handoff or state mutation; retain sanitized evidence. Status OPEN.

### P6-06 — Session replacement
Requirement: Invalidate on same-owner session replacement, logout, client/account switch, recovery and pagehide; pageshow rebind and verify, no restoration of capability. Keep session epoch opaque and private.
Proposed PCET-06 scenarios: Same-owner refresh; logout; client switch; recovery; pagehide/pageshow.
Acceptance: every applicable scenario passes with no unauthorized publication, handoff or state mutation; retain sanitized evidence. Status OPEN.

### P6-07 — Expiry
Requirement: UI timer 119000ms conservative from readiness; engine 120000ms authoritative from capability creation, monotonic/wall guards. Timer delay never authorizes expired handoff; expired requires new consent.
Proposed PCET-07 scenarios: 119000 UI expiry; 120000 engine expiry; delayed timer; expired click.
Acceptance: every applicable scenario passes with no unauthorized publication, handoff or state mutation; retain sanitized evidence. Status OPEN.

### P6-08 — Concurrency
Requirement: One owned preparation or handoff at a time; reject repeated clicks synchronously; late settlement cannot unlock newer operation. Review unresolved native share and getState.busy visibility before migration.
Proposed PCET-08 scenarios: Double prepare; double download; cancelled share then new prepare; old share settlement during new share.
Acceptance: every applicable scenario passes with no unauthorized publication, handoff or state mutation; retain sanitized evidence. Status OPEN.

### P6-09 — Six-language compatibility
Requirement: Preserve en/ro/it/de/fr/es, safe localized allowlisted errors, accessible status and labels; no raw exception or token. Language change cannot initiate export or resurrect capability.
Proposed PCET-09 scenarios: Six language matrix for consent/ready/error/expiry/initiated; unsupported language fallback; language change during preparation.
Acceptance: every applicable scenario passes with no unauthorized publication, handoff or state mutation; retain sanitized evidence. Status OPEN.

### P6-10 — Browser handoff
Requirement: Explicit user gesture, synchronous final guards, no asynchronous auth wait before native share. Only initiated:true with approved method is success; never claim saved. No fallback after native rejection; OS handoff cannot be recalled.
Proposed PCET-10 scenarios: Browser initiated; native initiated; native rejection; malformed success; real iOS Safari user activation and Files/share behavior.
Acceptance: every applicable scenario passes with no unauthorized publication, handoff or state mutation; retain sanitized evidence. Status OPEN.

### P6-11 — Lifecycle cleanup
Requirement: Clear timers, discard capability, revoke URLs on invalidation and bounded fallback, remove anchors even on failure. No persistent export storage or payload logging.
Proposed PCET-11 scenarios: Repeated reset; URL revoke; anchor cleanup on throw; timer cleanup; no persistent storage.
Acceptance: every applicable scenario passes with no unauthorized publication, handoff or state mutation; retain sanitized evidence. Status OPEN.

### P6-12 — Fail closed
Requirement: Invalid version, identity, result shape, error or unsupported state disables or rejects export; no partial file; preserve locked deletion and preferences.
Proposed PCET-12 scenarios: Malformed result; unknown error; thrown cleanup; locked deletion unchanged; preferences unchanged.
Acceptance: every applicable scenario passes with no unauthorized publication, handoff or state mutation; retain sanitized evidence. Status OPEN.

## 3. API contract
Required engine surface: version, prepareExport, cancelExport, getState, getLanguage, translate, initialize, selfTest. Require independently approved release pin; selfTest(expectedRelease) must reject mismatch and must not be interpreted as database/browser proof. Readiness event is notification, not authority. Validate engine again at operation boundaries. prepareExport receives only own data fields consent:true and expectedUserId: verified owner string; no token, table selector or extra options. Success requires ok:true, filename safe nonempty JSON basename, finite positive integer size <=20971520, counts with exactly resumes/career_analyses/job_applications nonnegative integers <=50000, message string, callable download and discard. Reject malformed or accessor-bearing results without invoking untrusted getters; engine is trusted release code, not a sandbox boundary. Failure requires ok:false and allowlisted code; unknown/throw maps to generic EXPORT_FAILED or DOWNLOAD_FAILED. Codes from existing engine include AUTH_REQUIRED, RECOVERY_ACTIVE, EXPORT_BUSY, EXPORT_FAILED, SESSION_CHANGED, EXPORT_LIMIT, EXPORT_READY, DOWNLOAD_FAILED, CLIENT_UNAVAILABLE, CONSENT_REQUIRED; success-only code not accepted as failure. Proposed additional UI statuses are local, not invented engine API. download success requires ok:true, initiated:true, method native-share or browser-download. Never infer saved or delivered. discard idempotent; cancelExport global invalidation, no operation ID returned. No automatic fallback or silent downgrade.
Preserve format_version 1.0, authenticated_user_application_data scope, three supported tables, existing account projection and limitations. No privacy_preferences expansion, raw auth metadata or complete-data claim.

## 4. Lifecycle and ownership
Proposed state machine: idle -> confirm -> preparing -> ready -> downloading -> done/error. confirm cancellation -> idle; preparing/ready/downloading cancellation -> idle after invalidation; ready expiry -> expired; expired/error/done retry -> confirm only after fresh consent. Any auth/client/session/mount/recovery/pagehide invalidation -> idle or disabled; no stale transition. Disabled is a UI gate, not a new engine state. Capture immutable ticket, verified owner, opaque session epoch, engine reference, mount identity and expected stage before asynchronous work. Increment ticket synchronously before cleanup; detach owned capability and timer before external calls. Recheck context before every publish and handoff, and after every await. Stale success discard only its own capability; stale error ignored; stale finally must not clear current busy or timer. Cleanup exceptions cannot restore authority. Do not call global cancelExport from stale completion. On explicit cancellation of current owned operation call captured engine, not newly discovered global; ensure cleanup completes or fail closed before allowing replacement. Native OS share cannot be recalled; late promise result must not affect new operation. Review expiry/discard-only native pending and getState.busy limitations before implementation. UI expiry timer is advisory, engine expiry authoritative. No real credentials or raw session marker in UI, logs or tests.

## 5. Localization and accessibility
For each of en, ro, it, de, fr, es test consent warning, prepare, cancel, ready, expiry, retry, busy, auth/session failure, unavailable, download initiated and native rejection. Use existing language resolution and English fallback for unsupported locale; no raw code/stack trace shown. Preserve personal-data storage warning and limited scope. Accessible status announcements, keyboard activation, disabled controls and touch targets; no claim of WCAG certification. Language changes rerender safe status only, not export or auth side effects.

## 6. Acceptance gates and evidence
P6-01..12 all OPEN. Existing E01..E10 export gates remain 0/10 closed; deletion operational gates 0/22. P6 does not supersede remediation contract. Required before migration: independently approved release pair, exact API/lifecycle implementation review, all applicable PCET offline scenarios, 46 original candidate cases rerun in actual Deno with native TextEncoder, original Blob mock compatibility resolved under separate authorization, exact page ceiling independently exercised or explicitly approved residual-risk disposition. RB03 only demonstrates aggregate limit preceding 1503 pages; not page-ceiling proof. Historical 46/46 JS mock results (28+18) at ac6f51a045d196a4ddc1e552d9e33c9c6befb68a; no tests executed here. Historical Account Deletion 100/100, synthetic DERT49/49, MCP680 separate (120 historical not rerun); cumulative875 not current execution. Before production: real iOS Safari user activation, native share rejection, browser download, background/restore and cache mismatch evidence; live schema/RLS/inventory/retention only under separate authorization; independent review, unified regression and explicit release approval. No claim of production readiness. CI immutable baseline requires separate rebaseline.
Proposed test harness uses synthetic DOM, mount, auth/session epoch, engine stubs, actual isolated candidate where appropriate, virtual clock/timers, deferred promises, synthetic data and browser API mocks. Distinguish UI contract mocks from candidate integration and real browser evidence. Record exact case IDs, source pins, expected/actual, pass/fail, skipped/deferred separately, no payloads or credentials. No test implementation authorized here.

## 7. Change control
Expected 358 -> 359 blobs, only this document added. Preserve every existing path/mode/type/SHA and all other branch heads. Verify exact content after commit. No engine, Privacy Center, index, tests or workflow modifications; no live Supabase, real tokens, deletion or deployment. Security Lock remains active in source, WAS deferred. Next proposed stage 06.10.3 cancellation and UI lifecycle design; separate approval required.
