# Worknely Native Share Settlement — Security Remediation Blueprint
Stage 06.10.5.2 | V1.0.0 | PROPOSED / DOCUMENTARY ONLY
Immutable baseline: e52807e6494906aceea1207c5f65791cf643e1cc
Security Lock ACTIVE IN SOURCE | WAS DEFERRED | Production authorization NOT GRANTED

## 1. Scope and provenance
Refines P6-04/05/06/07/08/10/11/12, lifecycle LC gates and version/cache prerequisites. This is a proposed remediation contract, not implementation, release activation, test execution or production approval. Preserve exact existing scope, all 364 files, historical evidence and isolated rc.3. Exact Git blob pins read at baseline:
| Source | Blob SHA |
|---|---|
| security/account-deletion/data-export-release-candidate.js | 42d97bf990137426ac0f87be07c5cf5a2b639bb1 |
| security/account-deletion/data-export-release-candidate_test.ts | b033e330ceeb998436823b68099dd0b6db73c67a |
| security/account-deletion/data-export-release-candidate-boundary_test.ts | 7b98d4e66c87f453a29d18d00949fa291c68e9d6 |
| security/account-deletion/data-export-release-candidate-page-ceiling_test.ts | e09d93a2919597ba53ab728837051d251424df7f |
| .github/workflows/worknely-data-export-deno-validation.yml | 26140418f05d0ad5f6239e0df701dba44d00348a |
| security/account-deletion/PRIVACY-CENTER-EXPORT-LIFECYCLE-DESIGN.md | ee7f945037b6be02a5f0ee0ce4c7717826e1cece |
| security/account-deletion/PRIVACY-CENTER-EXPORT-INTEGRATION-CONTRACT.md | a59b846920f1b8978d0e0d8c478d1af0c68b4cd7 |
| security/account-deletion/PRIVACY-CENTER-EXPORT-LOCALIZATION-DESIGN.md | 2978fbf01623cf22ca3708a15b8bc0779e3ab1f2 |
| security/account-deletion/DATA-EXPORT-VERSION-CACHE-SYNCHRONIZATION-DESIGN.md | ea16e1051f783f2c75576e40d4cc6d057ed21745 |
| security/account-deletion/DATA-EXPORT-MIGRATION-BLUEPRINT.md | 030308c0b52352a94c3b23f7dfd2f774808db984 |
| security/account-deletion/DATA-EXPORT-VALIDATION-EVIDENCE.md | 687aebca585ef807bf4abda3042d69ff2cad8670 |
| worknely-data-export.js | 9c136b81b1b8d171c80b72ee1b2b0ca2a176f1df |
| worknely-privacy-center-v7.21.5.5.1.js | 0dd53546f3cfad81f7c8f7fe22961bd1ea6f8ea8 |
| index.html | ff9f412683dfc5516bc2b85a2b97c5aa4a0dc24c |

## 2. Verified historical evidence and limitations
Re-read [run 47675491138](https://github.com/adamdenise/resume-optimization-toolkit/actions/runs/47675491138), [job 146164197470](https://github.com/adamdenise/resume-optimization-toolkit/actions/runs/47675491138/job/146164197470): completed SUCCESS at exact baseline above. Logs identify Deno 2.9.8 stable Linux x86_64, compilation success, 49 passed / 0 failed (2s), sanitized JUnit validation success with exact names and 49 passed, 0 failed, 0 errors, 0 skipped; working tree unchanged, artifact upload success.
| Suite | Executed | Passed | Failed/errors/skipped |
|---|---:|---:|---|
| Original RC | 28 | 28 | 0/0/0 |
| RB boundary | 18 | 18 | 0/0/0 |
| PC independent page ceiling | 3 | 3 | 0/0/0 |
| Total | 49 | 49 | 0/0/0 |
PC01 permits 1499 pages; PC02 permits 1503; PC03 denies attempted page 1504 before query with EXPORT_LIMIT; sparse synthetic one-row pages isolate the cap from row/byte limits. Native TextEncoder used; original length and supplemental byteLength mock Blob paths exercised. Actual database behavior, native Blob/browser activation and Safari not proved. Cached-only tests with narrow read permission for candidate file, no network permission; tool setup/checkout/artifact upload are not a fully network-isolated CI runner.
Artifact 15999065268, worknely-data-export-deno-47675491138-1, 2831 bytes, recorded SHA-256 df758dc70bab4f2a5af70b8df6aa342d495876b88a186716f8d0e1cbb77f7ca3, expires 2027-01-05. Evidence reviewed from job logs/step conclusions and artifact metadata; archive contents not independently downloaded/rehashed in this stage. Report explicitly nativeShareSettlementVisibility OPEN, realSafari OPEN, browserMockOnly true, productionAuthorizationGranted false, deploymentAuthorized false.
Earlier JS/V8 exploratory cases NSV-01/02/03 using pinned rc.3 and boundary harness, synthetic encoder and virtual clocks: cancel leaves original share unresolved while logical result fails and new prepare succeeds; expiry at 120000ms discards but does not settle logical download without cancel; old settlement cannot unlock a newer active handoff. These prior observations are distinct from the 49 Deno cases, not new executions or actual OS observations. Native Share Settlement Visibility remains OPEN.
Historical 46/46 JS mock superseded for rc.3 runtime evidence by 49/49 Deno, not additive. Historical DSMT/SDET 100/100 and synthetic DERT49/49 at run 47668623565; MCP680 separate includes 120 historical not rerun. If counting disjoint historical suites, 878 (680+149+49) historical cases, not all executed together or proof of current release; no aggregate pass claim for remediated code. No new tests executed in this documentary stage.

## 3. Source findings and security objective
- Candidate lines 19–45: 15000ms request, 120000ms prep and expiry, cancelExport calls invalidate; existing session marker is private access-token string in memory, not proof of server-side session identity. Never export it.
- Lines 288–295: invalidate increments generation, sets handoffBusy=null before calling previous.cancel(), aborts current preparation, discards registered files and releases URLs. This releases logical handoff admission even if original navigator.share promise remains pending.
- Lines 678–692: prepare checks busy/handoffBusy before binding and invalidation. After logical cancellation clears handoffBusy, new prepare may succeed before original promise settles. Lines 758–813: download reserves handoff, consumes capability, invokes share synchronously and awaits Promise.race([navigator.share(...),cancelled]); finally discards and clears matching handoff. Race observes cancellation, does not cancel native promise or recall OS bytes. Existing matching-identity finally protects newer handoff; preserve that protection.
- Lines 738–756: expiry timer only discard; dual monotonic/wall check in guard. Expiry during unresolved share does not by itself settle logical handoff. Lines 857–892: getState().busy reflects prep, nativeShareSupported only feature presence, no actual promise visibility. Lines 1072–1091 pagehide invalidates, pageshow rebinds; does not prove native settlement.
- UI lines 267–278 expire only ready at 119000ms; 300–321 reset discards and increments revision but no engine cancel; 365–400 clears expiry before download, renders before call, accepts loose success; 451–459 downloading no cancel button. UI not compatible with isolated candidate by global/version; active engine 7.21.3.5.1 still has separate older behavior and no public cancelExport. Candidate remediation alone will not make active UI safe.
Threat addressed: reentrant or stale logical cancellation, new operations and old native completions can coexist across account/session change or page lifecycle. Do not equate JS cancellation or timeout, promise fulfillment, OS share sheet closure, target delivery or file saved. A Web Share promise settlement is the observable browser API boundary, not a proof of recipient delivery or universal OS-sheet state; real browser semantics require independent testing.

## 4. Proposed two-lifetime model and ownership
Separate preparation lease, logical handoff lease and actual native invocation record. Per approved engine instance/document coordinator, at most one export admission/handoff; actual invocation record survives invalidation and blocks both prepare and download until release conditions. No production global or API changes authorized here.
| Native record state | Meaning | Admission |
|---|---|---|
| none | no known outstanding invocation, no uncertainty, coordinator valid | eligible only after all other guards |
| reserved | exclusive identity before any potentially reentrant invocation; not yet known called | blocked |
| pending | share called; original promise observer installed or being safely attached | blocked |
| quarantined | logical cancellation/expiry/context invalidation occurred; original invocation unresolved | blocked |
| uncertain | call/return/observer ambiguous, cleanup failed or ownership cannot be proven | blocked until independently validated safe reset or attributable settlement |
| settled | attributable original promise fulfilled/rejected; logical cleanup still owned | blocked until cleanup and current context checks complete |
Logical lease states preparing/ready/downloading/done/error/expired/cancelled as previous lifecycle design; cancel is event, not success. Native record is not a prepared file or new UI success state. A single record token with nonreused object identity, captured engine/release/document/lease identity, invocation status, logical invalidated/settled flags and observer state. Keep no Blob/File/payload, session token, owner string, raw exception or recipient in retained quarantine metadata. Actual browser/OS may retain passed file; cannot promise erasure. Minimize closures retained by observer; detach app references when logical cancellation settles. No persistent export/session coupling or broadcast of private data.
Reserve logical lease synchronously before File/canShare or other reentrant callback; reserve actual invocation identity before invoking share. If cancellation/replacement occurs before share invoked, do not call share; release only attributable uninvoked reservation after synchronous call stack returns and local cleanup verified. If invalidation occurs inside share before promise return, reserved record remains blocking; attach observer to returned original promise even though logical lease already cancelled. Never skip observer due to stale logical guard. Settle actual record only from its own original promise fulfillment/rejection (or separately reviewed proof of no invocation / safe lifecycle reset). Do not use Promise.race settlement, timer, getState().busy false, visibility, pageshow, logout, engine overwrite, nativeSupport flag, cleanup finally or a public event as evidence.
Use captured trusted native method with proper receiver, invoke once synchronously in explicit user activation, install both fulfillment and rejection observer immediately without awaiting prior work. Avoid unhandled rejection of raw promise or cancelled race. Treat malformed return, throwing getter/thenable or ambiguous synchronous throw after invocation as uncertain; distinguish proven pre-invocation failure vs unknown side effect. Do not execute arbitrary thenables as trusted native proof; specify validated native Promise/realm assumptions under implementation review. No retry/fallback after invoking share even on AbortError or sync throw. Unsupported/missing share or canShare false can choose browser path before any invocation, with current guards and no uncertainty. Reentrant canShare/File/URL/anchor callback invalidation blocks subsequent action.

## 5. Cancellation, deadlines, generation and cleanup contract
Logical cancellation settles promptly and independently of original native promise. First invalidate UI/context and reserve containment, then cancel owned logical handoff and detach capability, clear owned timers, discard and revoke URLs. Keep actual native record and observer; state quarantined if pending/reserved. Do not keep logical Promise pending waiting for native settlement. Global cancelExport() remains idempotent and returns no authorization/settlement acknowledgment; only invoke on captured exclusive current lease; old timer/handler/finally cannot cancel newer operation. Per-capability discard while its own handoff pending should invalidate that capability's logical handoff, not global cancellation of arbitrary new work. Separate internal final cleanup from public discard to avoid cancelling a valid settled success. No stale global side effect. Repeated cancel, discard or expiry is safe.
Retain existing request 15000ms, prep 120000ms, engine capability creation+120000ms dual monotonic/wall deadline and UI ready+119000ms; UI interval is not guaranteed earlier than engine deadline because creation precedes readiness. Keep expiry checks while downloading. Earliest due deadline invalidates logical handoff and settles failure promptly even when original native promise unresolved; no timeout releases quarantine. Test exact and delayed timer boundaries; check guards on every action/reentry/await/publication; background timer throttling means not a guarantee of real-time wall-clock cleanup while suspended. On resumed execution check both clocks before any operation. If clock evidence unreliable fail closed. Browser object URL fallback max 60000ms from successful click, immediate revocation on invalidation, remove owned anchors, never revoke unrelated resources; verify cleanup success or fail closed. No URL/anchor after share invocation. Cleanup failures do not erase quarantine or authorize new work.
Actual observer uses record identity, not current generation as sole condition: it must be able to mark old original promise settled after logical generation change, but cannot publish old UI, restore owner, enable new lease, reset timers, revoke newer URLs, cancel current engine or clear a different record. Only clear matching record after all owned logical cleanup done and verified; old observer may release its own containment, not grant consent. If context changed require fresh session/client/mount/release verification and explicit new request. No automatic prepare after settlement. Guard same-owner token refresh conservatively; session substitution, client replacement, logout, recovery, mount replacement, pagehide and version mismatch logically invalidate; quarantine remains independent of account owner.

## 6. API compatibility and admission visibility (proposal)
Keep prepareExport({consent:true,expectedUserId}) options and result shapes, callable download/discard, cancelExport(), getState(), getLanguage(), translate(), initialize(), selfTest(expectedRelease). Keep existing public active global/event only after approved migration; isolated remediated candidate has new independently assigned version/pin, not silent rc.3 substitution. Exact release tuple per Stage 06.10.5. No new error codes: preparation while actual reservation/pending/quarantine/uncertainty returns EXPORT_BUSY for valid consent before auth/table reads; handoff returns EXPORT_BUSY for conflict, DOWNLOAD_FAILED for cancelled/expired/invalid outcome. Existing success strictly ok:true, initiated:true, method native-share/browser-download; never claim saved/delivered. Preserve format_version 1.0, authenticated_user_application_data, three tables and existing projection/limitations, six languages.
Proposed additive getState own primitive fields: nativeSettlementState (none/reserved/pending/quarantined/uncertain/settled), handoffPending (logical lease boolean), exportAdmissionBlocked (aggregate local block boolean). Keep busy as legacy preparation boolean; explicitly not sufficient for admission. Define enum and cross-field invariants: any non-none native state blocks admission; logical handoff/prep/draining/uncertainty/suspended/invalid pair also block; none is not auth proof. A settled record stays blocked until attributable cleanup. Freeze fresh snapshot; no promise/object/record ID/session/owner/payload/error details exposed. UI must require fields and exact compatible version, treat missing/inconsistent/accessor values as unavailable and fail closed. No new public cancellation token or promise handle. State changes may emit proposed dedicated notification worknely:dataexportstatechange with version/release metadata only; event not authority; UI re-reads current captured engine state under guard, handles missed/duplicate/forged events; bounded passive recheck while mounted and on lifecycle events, never auto-prepare. Event name and exact fields proposed, unimplemented, require separate authorization. No event payload carrying settlement truth independently of engine. Strict release pairing ensures older UI cannot be treated as compatible; engine must independently deny direct calls while blocked.
Use UI-local SHARE_PENDING and NO_RECALL copy in EN/RO/IT/DE/FR/ES from localization design; no raw failure details, no assertion OS sheet closed. Explicit cancel in downloading, maintain expiry, disabled controls and accessible status, fresh confirm after verified release. Reserve state and invoke download synchronously before unsafe render/await; revalidate after return and before render. UI state and engine state are complementary; a stale UI may not bypass engine block.

## 7. BFCache, engine replacement and cross-document limits
On pagehide set suspended first, fence context and logical lease, invalidate capabilities; retain pending/uncertain native record and observer in same realm. BFCache may freeze callbacks; pageshow (persisted true or false) rechecks actual record, current release/engine/client/mount and auth, never restores consent/ready. Event order UI-first or engine-first idempotent. Visibility/online, controllerchange, focus, elapsed time or new session do not clear pending state. Pending native invocation may never settle; fail closed indefinitely for that realm rather than use arbitrary unlock timeout. A user-initiated reload/new document is not automatically proof of OS settlement; approved safe reset policy must be independently validated on real browser. Do not recommend forced reload while unresolved. No promise of closing OS dialog, no remote recall.
Engine replacement cannot transfer/unlock old invocation by overwriting global. Shared coordinator should own quarantine independent of module instance while document alive; if ownership transfer or observer unavailable, block rather than assume old state gone. Do not co-load rc.3/new engine or legacy UI. New document/other tabs/process termination have no guaranteed access to old promise; local coordinator cannot prove cross-document/OS global exclusivity. No persistent flag containing personal data or invented universal safe reset; design/validate cross-tab and historical-client containment or explicit reviewed residual-risk disposition before production. Preserve release freshness/cache gates. Do not claim a new Git commit controls old cached code.

## 8. Historical test compatibility and deliberate semantic changes
Keep original rc.3 artifact and all 49 existing tests/pins unchanged now. Historical green assertions test the old contract, not the stronger quarantine policy. Proposed separately authorized isolated successor and new target-specific test inventory; never modify assertions silently or count historic green as successor pass.
| Historical case | Impact under proposed successor |
|---|---|
| RC01 independent release pin | version/global/event and selfTest expected pin deliberately updated only in successor-specific test; old rc.3 pin intact |
| RC native concurrency and cancellation (line45) | expects new prepare before original d.resolve; incompatible; successor asserts EXPORT_BUSY until original settles and cleanup/context verified |
| RB17 native late settlement (line50) | expects g.ok before d.resolve; incompatible; successor denies while quarantined, then new explicit prepare/download; stale result cannot publish |
| RB18 native old settlement cannot unlock new handoff (line51) | expects second share start before first settlement; incompatible reachability; successor first asserts second denied, then settles first and begins fresh share, exercises delayed duplicate/stale observer/finally not unlocking new record |
| RC native rejection no fallback (line44) | retain, strengthen actual rejection and no unhandled rejection/URL fallback |
| RC exact expiry/discard/concurrent preparation/URL cancellation | retain relevant behavior, extend pending-share expiry/discard and no new admission while quarantined |
| RC stale cancel/replace/session/logout/pagehide/recovery and RB16 | retain non-native generation fencing; extend each across pending actual share |
| RC03 browser projection and handoff, RC04, RB01–15, PC01–03 | preserve scope, paging, bytes, deadline, cleanup and browser fallback; rerun against successor independent pins |
| All other original RC/RB cases | preserve invariant coverage and six-language behavior; review complete name/expected-outcome inventory before successor implementation |
Three historical assertions (RC native concurrency, RB17, RB18) conflict with new quarantine semantics; RC01 requires release pin adaptation. Preserve old suite against original engine, do not execute unchanged version-specific expectations against changed target and label as regressions without explanation. Require explicit old-to-new mapping, same invariant or intentionally stronger replacement, separate JUnit groups and no skipped/renamed-away failures. Proposed 48 new NS cases below are not an automatic count of final successor suite; legacy invariant mappings may overlap. Final exact inventory agreed before implementation. Existing Deno workflow exact two-commit ancestry and 364-file tree is historical; cannot reuse on successor tree unchanged. Existing unified deletion workflow auto-trigger path includes this Markdown and old 353-file baseline; expected historical preflight incompatibility, no manual dispatch/rebaseline allowed here.

## 9. Deterministic remediation acceptance inventory (proposed, not executed)
Use pinned exact successor source (unassigned), real Deno TextEncoder, deterministic mock Blob/File, dual clocks independently controlled, separate logical and original native deferred promises, explicit microtask barriers, captured observer/finally scheduling, synthetic auth/session/DOM, reentrant browser hooks and counters for calls, queries, releases, storage/URLs/anchors/listeners. No sleeps, live auth, real data or OS claims. Test original promise remains pending after logical cancellation, then independent resolution/rejection; assert exact states and call counts and no raw data disclosure. Each NS-01..48 denotes one proposed independent case.
| ID | Schedule / expected outcome |
|---|---|
| NS-01 | supported native share invoked once synchronously; pending actual record visible, logical handoff pending |
| NS-02 | pending share blocks direct prepare before auth/table reads |
| NS-03 | repeated click / other capability blocked; no second share |
| NS-04 | native resolve current valid lease -> strict initiated result, owned cleanup, no saved claim |
| NS-05 | native reject -> DOWNLOAD_FAILED, no fallback, release only after cleanup |
| NS-06 | AbortError -> same rejection policy; no raw exception |
| NS-07 | missing share support -> browser path only before invocation |
| NS-08 | canShare false -> browser path before invocation, valid context |
| NS-09 | canShare throws before invocation -> safe reviewed pre-invocation fallback only if context valid |
| NS-10 | reentrant cancel inside canShare -> no share or anchor |
| NS-11 | reentrant invalidate inside File construction -> no share or anchor |
| NS-12 | reentrant cancel inside share before return -> retain reservation, attach original observer, logical failure |
| NS-13 | share synchronous throw with ambiguous side effect -> uncertain, no fallback |
| NS-14 | malformed return/observer attachment ambiguity -> uncertain, no unsafe release |
| NS-15 | explicit cancel while original pending -> logical DOWNLOAD_FAILED promptly, quarantine retained |
| NS-16 | repeat cancel -> idempotent, no release/no extra effects |
| NS-17 | direct prepare during quarantine -> EXPORT_BUSY, zero data reads |
| NS-18 | capability discard during pending share -> owned logical failure, quarantine retained |
| NS-19 | owned public discard after valid success -> idempotent, no new cancellation |
| NS-20 | original resolves after cancel -> own record settled, never old success UI |
| NS-21 | original rejects after cancel -> same safe release, no unhandled rejection |
| NS-22 | logical cleanup delayed after original settlement -> block until cleanup |
| NS-23 | cleanup throws -> fail closed, no admission |
| NS-24 | original never settles -> logical completion bounded when execution available, quarantine remains |
| NS-25 | engine expiry 119999ms -> no premature expiry if UI deadline not due |
| NS-26 | engine expiry 120000ms during share -> logical failure, no unlock |
| NS-27 | engine expiry 120001ms with delayed timer -> guard denies stale result |
| NS-28 | wall clock reaches deadline first -> logical invalidation, original retained |
| NS-29 | UI readiness+119000ms while downloading -> owned cancel, no deadline reset |
| NS-30 | language change during quarantine -> correct localized safe status, no new work |
| NS-31 | same-owner session refresh during pending -> logical invalidation, record survives |
| NS-32 | logout then different owner login -> block until settlement and fresh context |
| NS-33 | client replacement/recovery -> invalidate, no stale auth or capability |
| NS-34 | stale cancel handler after new lease -> denied, no global cancel |
| NS-35 | old observer duplicate/delayed callback during new record -> cannot clear new lock |
| NS-36 | old logical finally during newer lease -> no cancellation, URL or timer mutation |
| NS-37 | mount replaced with original pending -> no old UI publication, block |
| NS-38 | pagehide engine-first -> logical cancel, retain native quarantine |
| NS-39 | pagehide UI-first -> same invariant, idempotent |
| NS-40 | BFCache persisted restore with pending original -> no restored consent, blocked |
| NS-41 | BFCache restore after attributable settlement -> cleanup/reverify, fresh consent only |
| NS-42 | pageshow nonpersisted/visibility/controllerchange event alone -> no settlement authority |
| NS-43 | engine replacement with old unresolved record -> shared containment or disabled |
| NS-44 | missing/inconsistent getState additions or forged notification -> disabled |
| NS-45 | busy false but native quarantined -> UI and direct engine admission blocked |
| NS-46 | browser anchor cleanup and 60000ms URL policy -> owned resources only, no regression |
| NS-47 | settlement after version/manifest mismatch -> no authority, no old UI or fallback |
| NS-48 | all terminal branches -> no payload/credential persistence, no deletion/preference write; exact scope preserved |

Real iOS Safari separately requires physical user gesture, supported/unsupported canShare paths, actual original promise resolve/reject vs app logical cancel, background/foreground, BFCache, dismissal, expiry, context change, same-document and new-document boundaries. Use synthetic data, device/iOS/Safari version, observed promise timeline without raw content, separate confirmation of download/share initiation vs recipient outcome. Do not infer native settlement from UI alone. Unknown OS behavior or cross-document reset remains blocked; real browser testing requires separate authorization. Accessibility/language cases and prior PCET/PCL/LOC/VC remain applicable.

## 10. Remediation sequencing and acceptance gates
Proposed next separately authorized step: isolated successor candidate, preserve original rc.3 and all historical tests, independent version/manifest pin; implement dual lifetime state, expiry propagation, bounded logical cancellation, observer ownership and safe visibility only. Then separately authorized successor-specific tests and offline workflow with exact file scope and immutable expected inventory; real Safari validation and reviewed reset/legacy risk; only then coordinated migration (06.10.6), post-migration validation 06.10.7, unified regression and final evidence. No active engine/UI/index changes in this stage. Do not treat blueprint completion as permission to edit candidate or activate production.
| Gate | Required proof | Status |
|---|---|---|
| NS-A actual settlement | original promise observer, reservation/reentrancy, independent logical cancellation; NS01–24 | OPEN |
| NS-B expiry | dual clocks and delayed timer behavior during pending share; NS25–29 | OPEN |
| NS-C ownership | context/generation/record fencing and stale cleanup; NS30–37 | OPEN |
| NS-D lifecycle | BFCache and replacement containment, safe reset/cross-document limits; NS38–43 | OPEN |
| NS-E compatibility | exact successor API/manifest, six-language UI and historical mapping, NS44–48 | OPEN |
| NS-F evidence | all applicable deterministic tests, independent Deno rerun, actual iOS Safari, no persistence/scope regression, separate approval | OPEN |
Native Share Settlement Visibility OPEN; real iOS Safari OPEN. Deno 49/49 and independent page ceiling PASS for immutable rc.3 only; successor regression still required. P6 0/12, LC 0/6, LOC 0/6, VC 0/6, NS 0/6, export E01..E10 0/10, deletion operational gates 0/22 closed. Release freshness/host/service-worker inventory and live database RLS/schema/retention remain unverified. AD-GAP-02/03 open. No new deployment or production authorization; Security Lock active in source, WAS deferred.

## 11. Change control
Expected 364 -> 365 blobs, exactly this Markdown added. Verify nontruncated tree, parent, exact written content, all 364 path/mode/type/blob IDs unchanged and 14 other branch heads preserved. No motor/UI/index/test/workflow/backend edits; no live Supabase, real tokens, workflow dispatch, deployment, actual browser/OS calls or new runtime tests. Proposed API visibility fields, separate state-change notification and conservative indefinite quarantine are design decisions requiring later explicit implementation approval and compatibility review. Unknown original settlement must remain a blocker; no silent waiver.
