# Worknely Privacy Center Export — Cancellation & UI Lifecycle Security Design
Stage 06.10.3 | V1.0.0 | PROPOSED / DOCUMENTARY ONLY
Immutable baseline: 72c36ebae0a787e52a5f84e71ed38ef30fd46414
Security Lock ACTIVE IN SOURCE | WAS DEFERRED | Production authorization NOT GRANTED

## 1. Authority, scope and exact source provenance
This design refines Stage 06.10.2 P6-02/03/04/05/06/07/08/10/11/12; P6-01 and P6-09 remain dependencies. It neither implements nor authorizes migration, changes APIs, closes gates, enables deletion, or changes the approved data scope. Source observations below are static, not demonstrated exploitation. Exact Git blob pins read at the baseline:
| Source | Blob SHA |
|---|---|
| security/account-deletion/PRIVACY-CENTER-EXPORT-INTEGRATION-CONTRACT.md | a59b846920f1b8978d0e0d8c478d1af0c68b4cd7 |
| security/account-deletion/DATA-EXPORT-MIGRATION-BLUEPRINT.md | 030308c0b52352a94c3b23f7dfd2f774808db984 |
| security/account-deletion/DATA-EXPORT-REMEDIATION-CONTRACT.md | cc20ed527ca04ace2f8d78560e6996111ce72ce6 |
| security/account-deletion/DATA-EXPORT-VALIDATION-EVIDENCE.md | 687aebca585ef807bf4abda3042d69ff2cad8670 |
| security/account-deletion/data-export-release-candidate.js | 42d97bf990137426ac0f87be07c5cf5a2b639bb1 |
| security/account-deletion/data-export-release-candidate_test.ts | b033e330ceeb998436823b68099dd0b6db73c67a |
| security/account-deletion/data-export-release-candidate-boundary_test.ts | 7b98d4e66c87f453a29d18d00949fa291c68e9d6 |
| worknely-privacy-center-v7.21.5.5.1.js | 0dd53546f3cfad81f7c8f7fe22961bd1ea6f8ea8 |
| worknely-data-export.js | 9c136b81b1b8d171c80b72ee1b2b0ca2a176f1df |
| index.html | ff9f412683dfc5516bc2b85a2b97c5aa4a0dc24c |

Baseline observations:
- Index lines 5109/5114 load active export 7.21.3.5.1 and Privacy Center 7.21.5.5.1, not isolated 7.21.3.6-rc.3. Active selfTest/header/footer mismatch remains AD-GAP-02; final release pin is unassigned.
- UI lines 262–278, 294–406: expiry timer captures revision/owner; reset clears timer, increments revision and discards but does not propagate cancelExport. exportValid checks ticket/owner/exportAllowed, not captured engine/client/session/mount identity. Prepare validates only limited shape; download clears UI expiry before await, uses loose success check; finally discards but is not protected against cleanup exceptions. Downloading lacks explicit cancel control.
- UI lines 558–648, 1308–1351, 1464–1474: clear/refresh/auth/mount/page events require coordinated ownership fencing. Auth callback filters bindingClient and owner changes, but same-owner token refresh is not explicitly invalidated there. Mount can move an existing root. Page restore cannot assume refreshed account or subscription state is authoritative.
- Candidate lines 19–45, 288–344: bounded requests, global cancelExport/invalidate, generation, private in-memory marker, operation identity and abort, handoff cancellation, discard registry and URL release. The marker is an access-token string in engine memory, NOT a server session proof; UI must not copy it. Inspect same-client obsolete subscription callbacks, reentrant cleanup and global ownership before migration.
- Candidate lines 732–851: capability expires using monotonic and wall clock; discard clears prepared Blob and timer but does not itself settle native pending promise. Native share races against cancellation; handoffBusy identity in finally protects newer handoff. getState lines 860–877 exposes preparation busy only. Candidate pagehide/pageshow lines 1072–1091 invalidate/rebind. RC/RB16–18 evidence is mocked engine-level behavior, not UI integration or OS guarantees.

## 2. State machine and authority model (normative proposal)
States: disabled (gate), idle, confirm, preparing, ready, downloading, done, error, expired. Cancellation is an event, not success; draining/quarantine are orthogonal locks, not new public engine API states. State updates synchronous; no yield between accepted action and reservation. All events not explicitly allowed are ignored or fail closed; render cannot grant authority.
| From | Event and guard | To | Atomic effects |
|---|---|---|---|
| disabled | current approved pair + verified current context + no containment lock | idle | reset safe view; no consent |
| idle/done/error/expired | request/retry, valid context, no lock | confirm | capture consent context; no preparation yet |
| confirm | cancel | idle | invalidate confirmation, no engine call |
| confirm | explicit confirm + same context | preparing | reserve single operation, consume consent; call prepare once |
| preparing | current validated success | ready | attach owned capability, arm fenced expiry |
| preparing | current error/timeout/invalid result | error | release owned resources; contain uncertainty |
| ready | valid explicit user gesture, unexpired | downloading | reserve handoff, consume UI permission synchronously |
| ready | due timer or deadline check | expired | invalidate and cancel/discard owned capability |
| downloading | current exact initiated result and unexpired context | done | terminal UI wording initiated, not saved |
| downloading | current rejection/invalid result | error | consume, cleanup, no retry/fallback automatically |
| downloading | deadline reached | expired | invalidate; propagate cancellation; no success claim |
| preparing/ready/downloading | explicit cancel | idle or disabled | invalidate first, scoped engine cancellation and cleanup |
| any | logout/replacement/recovery/pagehide/unmount/invalid pair | disabled or idle after revalidation | invalidate context; no restored capability |
| any | obsolete completion/event | unchanged | cleanup only uniquely owned resources |

Keep a single export coordinator per page/active engine; all callers must participate in the exclusive lease, or disable export. No assumption that arbitrary global callers can be safely serialized by UI alone. Confirm context is distinct from verified operation context; verification of owner by engine remains mandatory. Operation identity remains stable from prepare through ready/handoff; use separate action epoch for download and render-handler fencing, not a new unrelated owner. UI refresh that clears/replaces account/context invalidates first; pure translation/render changes do not initiate, extend, or resurrect export. Retry always returns to fresh confirm.

## 3. Operation ownership and generation fencing
Private in-memory context: operation identity, unique UI epoch/ticket, action epoch, approved release pair, captured engine object, captured client object, verified expectedUserId, opaque session epoch, subscription binding epoch, mount epoch/root/container identity, stage, monotonic/wall deadlines, capability identity, timer handle and handoff identity. No credentials in context except existing private engine marker; no raw owner or session identifiers in diagnostics. Counters/identity must not be reused across replacement; fail closed on overflow or ambiguous authority.
Three independent fences: context epoch (auth/client/mount/version/suspension), operation lease (prepare-to-handoff), action epoch (handlers/timers/completion). Engine generation is separate and private; UI never assumes equality to its own counter. Session epochs derive from trusted lifecycle observation, not token access in UI. If trustworthy same-owner replacement detection cannot be obtained, block release.
Current predicate (conceptual): exact lease AND epochs AND expected stage AND captured engine===approved current engine AND captured client===current verified client AND verified owner/session unchanged AND current connected root in expected connected container AND not loading/recovery/suspended AND version/API compatible AND permitted deadline. Check immediately before external calls, after each await (success or failure), before publication/render and before handoff; repeat after potentially reentrant synchronous browser callbacks. Event detail/DOM id/engine readiness event alone is not authority.
Only current owner may publish status, capability, timer or release lease. Stale success: validate safe own data descriptors and discard only returned capability attributable to obsolete operation and not aliased to a current capability. Stale malformed/aliased result: do not invoke arbitrary accessors or discard current object; enter containment through current coordinator, not stale mutation. Stale error: no render, no status, no global cancel. Stale finally: release only locally owned resources, never current busy, timer or DOM. Failures map to allowlisted local statuses and generic errors, not raw strings.
Guard direct DOM handlers by captured render/action identity and stage; stale nodes cannot initiate export. Render uses safe textContent/status; no payload content in DOM. Reserve lease before invoking engine, render callbacks or any adapter capable of reentry.

## 4. Cancellation propagation and reentrancy
cancelExport() is engine-global, not per-operation, has no operation ID and no acknowledgment contract. Never call it from an obsolete completion, detached handler or stale timer. Do not look up a replacement engine to cancel old work. Invalidate logically first:
1. Coordinator atomically verifies lease/event and enters draining; advance epoch, detach owned capability/timer/consent, block new acquisition, remove export authority before any external cleanup. Capture old engine/lease/resources in a local cleanup record.
2. Clear owned timer and mark cancel requested once. While the exclusive cleanup lease still owns that captured engine, invoke its cancelExport exactly once for current operation cancellation, ready/downloading expiry or context invalidation. Reentrant cancellation observes draining and cannot repeat global cancel. Confirm-only cancellation does not call engine. Independent engine auth/pagehide invalidation may duplicate logical invalidation; must be harmless and must not cancel a newer lease.
3. In finally discard only old capability, detach event listeners/resources as applicable, clear local references; independently attempt each cleanup even if another throws. Candidate aborts supported requests and rejects bounded wrapper; an underlying adapter may ignore signal. No late query may publish, advance pagination or clear new busy. No partial data/file. Cancellation is not proof remote request stopped.
4. Release cleanup lease by identity only after synchronous cancellation/cleanup completes and authority is known. If exception, unresolved authority, or unknown engine behavior, remain disabled; no retry on unknown engine. Async cancellation acknowledgment is not in approved API; require separate design review if needed. No arbitrary timeout turns uncertainty into permission. Rebind/reverify in new context before fresh consent.
All invalidation sources converge here: explicit cancel, clear/refresh replacing context, owner/session/client switch, engine replacement/mismatch, recovery, pagehide, mount detach/reparent, expiry, failure with owned resources. Missing engine cannot be called; old reference may be cleaned only with proven exclusive ownership. A detached UI cannot cancel a newer engine's operation.

## 5. Session, mount and page lifecycle
Auth subscription captures client AND unique binding epoch; ignore callbacks from old/unsubscribed bindings including same-client rebind. Advance session epoch on sign-out, account switch, recovery, relevant same-owner session replacement/token refresh, unavailable or ambiguous identity; conservative invalidation on uncertain events. Repeated benign notifications may be treated as invalidation, never as new consent. Auth callback performs synchronous invalidation; schedule async verification outside callback to avoid reentrancy/deadlock. No raw session token read by UI, no network await in final gesture, no server revocation guarantee.
On client replacement invalidate before rebinding; verify fresh getUser and engine session compatibility before enabling; reject old verification after await. On root detach/reparent/new mount, advance mount epoch even if DOM id is reused; detect actual root/container connection and identity at each boundary, not just root.isConnected. Idempotent initialization and one live subscription/listener set; obsolete callbacks fenced even when unsubscribe fails.
On pagehide set suspended first, invalidate and clear safe view; no capability stored in localStorage/sessionStorage/IndexedDB/cache/history state. On pageshow including BFCache, do not restore old readiness, consent, session authority or pending handoff; rebind/reverify and recheck release pair, mount, recovery and containment. Listener ordering (engine first/UI first) must be safe. Visibility/background delay cannot extend expiry; visibility events alone are not proof native dialog closed.

## 6. Deadlines and expiry
Preserve candidate 15000ms per auth/query request, 120000ms overall preparation; effective request deadline min(request start+15000, preparation deadline). Timers are advisory: compare monotonic deadline at resolution, before next query and before capability creation. Candidate engine capability expires at creation+120000ms, monotonic OR wall time >= deadline. UI conservative readiness deadline 119000ms from accepted ready, monotonic OR wall time; if engine created earlier, its earlier deadline wins. UI never asserts 1000ms guaranteed margin or reconstructs engine creation from arrival. Exact boundary denied; delayed timer or wall rollback cannot extend monotonic deadline. Clock unavailable/nonfinite -> fail closed; no use of wall rollback as authorization.
Capture deadline and timer ownership in lease; stale timer cannot affect new operation even with same owner. Recheck on render, click, resume, completion. Keep an owned deadline while downloading; do not silently clear expiry at transition to downloading. On expiry invoke scoped cancellation to settle logical handoff, discard, show expired only if current context. An already handed-off file cannot be recalled. No automatic regeneration, retry or extension; fresh consent required. Successful browser URL fallback revocation max 60000ms from click, independent of UI status; on background/resume check due URLs, never rely on punctual timer.

## 7. Native share and browser handoff races
Call capability.download directly within explicit user gesture after synchronous checks; no await, promise scheduling or fresh auth request before invoking share. Avoid untrusted/reentrant render before handoff; reserve state synchronously then render safely. Engine rechecks context before/after canShare and before share, URL creation/anchor click; capability consumed before any browser API. Missing support/canShare false may choose browser path before any native share invocation. Once share invoked, any rejection (including AbortError), invalidation, expiry or unknown outcome forbids automatic browser fallback. Validate only ok:true, initiated:true, method in native-share/browser-download; never claim saved/delivered.
Two distinct lifetimes: logical handoff lease versus actual OS/browser share promise. Candidate Promise.race cancellation releases logical lease but cannot close OS sheet or guarantee actual promise settlement. Proposed conservative UI policy: after cancel/expiry of pending native share, allow safe idle/disabled view, but quarantine new export/handoff until actual underlying native promise settles and current context is reverified, or independently validated safe browser lifecycle reset. No timer or getState().busy=false proves closure. Quarantine must carry only opaque handoff ownership, no payload/token, and must not unlock an unrelated handoff. Current approved API does not expose actual native settlement or complete handoff busy; this is an unresolved implementation/design dependency, requiring separate approval (internal coordinator/compatible lifecycle signal or explicitly approved alternative). No invented public API or claim candidate already implements quarantine. If unavailable, keep export disabled in uncertainty. This intentionally strengthens the UI policy beyond RC/RB17–18 mocked logical cancellation; preserve their engine fencing assertions and separately test UI containment.
Track original native settlement even if logical race finishes first; observe both fulfillment and rejection to avoid unhandled rejection. Old completion cannot change new UI, timer, lease or busy; only its own quarantine record may be released, followed by fresh verification. Browser anchor: remove in finally even if append/click throws; release failed/uninitiated URL immediately. Successful click may retain URL for bounded 60000ms handoff; invalidate/revoke immediately on logout/cancel/recovery/pagehide/version change, even after done. If click already occurred, no promise of recall. Guard reentrant browser callbacks; no second click or false success after invalidation.

## 8. Resource ownership and cleanup
| Resource | Owner / release rule |
|---|---|
| Consent | confirmation epoch; consumed once, never persisted |
| UI timer | operation+action epoch; clear on terminal/invalidation, rearm only for same deadline |
| Request/abort | engine operation; abort supported request, fence ignored abort, clear per-request timeout |
| Prepared Blob/capability | unique operation; discard idempotently; remove registry/reference; no replay |
| Native promise | handoff identity; logical cancel + observe original settlement; OS owns handed bytes |
| Anchor | handoff identity; remove in finally even on failure |
| Object URL + revoke timer | engine registry keyed by unique URL/handoff; immediate invalidation or bounded success fallback |
| Auth/listeners | binding/mount/page epochs; unsubscribe/remove obsolete callbacks, fence duplicates |
| UI status/lease | current coordinator only; old finally cannot reset it |

Cleanup best effort does not mean authorization best effort: any unknown remaining capability or unsafe release blocks new export until verified containment. Dropping JS references does not prove memory zeroization or OS deletion. No raw exception, credential, payload or personal data in logging, telemetry, tests or UI status. Preserve existing limited scope, three tables, account projection, format 1.0, six languages en/ro/it/de/fr/es, preferences and locked deletion. Preserve initiated-not-saved wording and localized accessible cancel/expiry/blocked states; language changes do not grant authority.

## 9. Deterministic proposed scenario inventory (not executed)
Use synthetic owners A/B, opaque epochs, distinct engine/client/mount objects, controllable deferred auth/query/share promises, fake monotonic and wall clocks separately, controllable timer queue, instrumented DOM/URL/abort calls and explicit microtask barriers. No sleeps, real credentials or live services. Each ID is one independently asserted proposed case; parameterized variants must be enumerated separately in later harness manifest. For every denial assert no unauthorized render, publish, native/anchor handoff or persistent write; assert exact owned cleanup counts, current lease and timer unchanged where applicable. UI stub contract tests distinct from isolated candidate integration and actual Safari.
| ID | Deterministic schedule | Required result |
|---|---|---|
| PCL-01 | initialize/refresh without confirm | zero prepare, idle/disabled |
| PCL-02 | confirm then cancel before prepare | no engine cancel or prepare; idle |
| PCL-03 | double/reentrant confirm before first await | one lease, one prepare |
| PCL-04 | owner changes between request and confirm | no prepare, fresh consent |
| PCL-05 | cancel during deferred auth | cancel once; late success cannot publish |
| PCL-06 | cancel during deferred query, adapter ignores abort | wrapper settles; no next page/partial output |
| PCL-07 | cancel A, start B, resolve A success | discard only A; B unchanged |
| PCL-08 | cancel A, start B, reject A | no stale error, render or unlock |
| PCL-09 | stale cancel handler A while B preparing | zero global cancel on B |
| PCL-10 | cancel callback reenters confirm/cancel | draining blocks, one global cancel |
| PCL-11 | cancel throws, discard succeeds | cleanup attempted, fail closed |
| PCL-12 | discard throws after cancel | remaining cleanup attempted, disabled |
| PCL-13 | engine object replaced before prepare resolves | old owned cleanup; new engine not cancelled |
| PCL-14 | invalid version or missing API/ready event mismatch | disabled, no fallback |
| PCL-15 | same owner TOKEN_REFRESHED while preparing | advance epoch, late result rejected |
| PCL-16 | same owner replacement while ready | discard; old click denied |
| PCL-17 | logout during share | logical cancel; no stale success, quarantine |
| PCL-18 | owner B replaces A during query | no A data rendered or handed off |
| PCL-19 | client replaced during auth verification | old verification rejected |
| PCL-20 | old same-client subscription callback after rebind | ignored, new context unchanged |
| PCL-21 | recovery during readiness | cancel/discard, disabled |
| PCL-22 | detach root during prepare | stale result discarded, no render |
| PCL-23 | remount same DOM id/different identity | old callback/handler denied |
| PCL-24 | reparent existing root | mount epoch changes, old lease invalid |
| PCL-25 | pagehide then pageshow before old prepare settles | reverify, no restored capability |
| PCL-26 | engine pagehide first then UI | no new lease, no stale success |
| PCL-27 | UI pagehide first then engine | same containment, no new lease |
| PCL-28 | ready at UI elapsed 118999ms, engine still valid | one allowed gesture |
| PCL-29 | ready at UI elapsed 119000ms, timer not fired | deny, expire |
| PCL-30 | engine creation precedes readiness; engine elapsed 120000ms | deny even before UI deadline |
| PCL-31 | wall rollback, monotonic reaches deadline | deny |
| PCL-32 | wall jumps forward beyond expiry | deny |
| PCL-33 | old timer fires while B ready | B timer/capability unchanged |
| PCL-34 | deferred request resolves at 15000ms, timer delayed | deadline rejects |
| PCL-35 | overall prep deadline before next request | no new query, fail closed |
| PCL-36 | double download / reentrant canShare | at most one handoff |
| PCL-37 | canShare reenters invalidation | no native share or anchor |
| PCL-38 | native promise rejects | consumed, no browser fallback |
| PCL-39 | native pending reaches UI/engine deadline | logical cancel, expired, quarantine |
| PCL-40 | cancel native then request new export before original settlement | fail closed/quarantine, no new handoff |
| PCL-41 | cancelled native resolves after replacement | no old success; release only its quarantine after reverify |
| PCL-42 | cancelled native rejects late | observed rejection, no stale error |
| PCL-43 | engine-only A cancel then B pending share then A settles (RB18 pattern) | B remains busy; separate from UI quarantine policy |
| PCL-44 | native unsupported before invocation | one browser initiation, no native call |
| PCL-45 | anchor append/click throws | anchor removed, URL revoked, no success |
| PCL-46 | click triggers synchronous invalidation | no success publication/replay; URL revoked; no recall claim |
| PCL-47 | browser success then logout before 60000ms | immediate URL revoke, timer cleared |
| PCL-48 | successful URL fallback reaches 60000ms | revoke once; no retained anchor |
| PCL-49 | malformed prepare result/accessor | fail closed, no accessor invocation/publication |
| PCL-50 | obsolete result aliases current capability | no discard of current capability; containment review |
| PCL-51 | malformed download success or method | error, no saved claim or fallback |
| PCL-52 | language rerender during preparing/ready | no new prepare, no expiry extension |
| PCL-53 | repeated clear/initialize | idempotent subscriptions/cleanup, no replay |
| PCL-54 | unknown native settlement after page restore | remain disabled until verified safe reset |
| PCL-55 | cleanup after done and fresh confirm | prior URL/capability not usable; new consent |
| PCL-56 | all export failures with preferences/deletion UI present | unchanged preferences, deletion locked |

56 proposed scenario IDs; zero executed in this stage. PCL-43 tests candidate logical lease independent of stricter proposed UI quarantine. PCL-28/30 must set both clocks explicitly; PCL-41/54 must not treat a fake promise or page event as actual Safari proof. Add actual Safari evidence separately for transient user activation, native success/rejection/cancel, pending sheet with background/restore, browser Files behavior, bounded URL lifetime and cache mismatch. Six-language matrix remains P6-09/Stage 06.10.4; do not count these proposals as executed tests.

## 10. Acceptance gates / evidence
All gates OPEN; no acceptance closure by documentation.
| Gate | Required independent evidence |
|---|---|
| LC-A ownership | PCL-01–14, 33, 36, 49–53: one lease, exact API/version/shape, zero stale or unauthorized effects |
| LC-B auth/mount | PCL-15–27, 54: verified binding/session/mount epochs, both event orders, no resurrection |
| LC-C expiry | PCL-28–35, 39: exact boundaries, dual clocks, delayed timers, no partial export |
| LC-D handoff | PCL-36–46, 54: logical cancellation and actual-native containment design resolved; real Safari independently verified |
| LC-E cleanup | PCL-05–12, 45–48, 53–56: owned resources released, no leakage/persistence, fail closed under faults |
| LC-F integration | All applicable PCL and PCET scenarios, six-language accessibility, locked deletion/preferences, independent review, compatible version/cache plan |

Maintain P6 0/12, E01–E10 0/10, deletion operational gates 0/22 closed. Historical 46/46 candidate JS mock cases (28+18) at ac6f51a045d196a4ddc1e552d9e33c9c6befb68a, not rerun here. Deno native TextEncoder/original Blob mock compatibility and exact 46-case Deno validation OPEN; RB03 aggregate crossing precedes 1503 page ceiling, exact independent page ceiling OPEN; real iOS Safari OPEN. Resolve Deno/page ceiling before migration, or explicitly authorized documented residual-risk disposition for page ceiling, not silent waiver. Historical DSMT/SDET 100/100, synthetic DERT49/49 at run 47668623565; MCP680 separate includes 120 historical not rerun; historical cumulative875 not current execution. No CI claim, no workflow dispatch. Later evidence must pin source SHA, case IDs, deterministic schedule, expected/actual, pass/fail, skipped/deferred separately, exact counts, sanitized outputs; independent browser and live server evidence only under appropriate separate authorization. No production authorization.

## 11. Change control
Expected 359 -> 360 blobs; only this Markdown file added. Verify pre/post complete recursive tree, every preexisting file path/mode/type/blob SHA unchanged, exactly one addition, exact parent and file contents; preserve other branch heads. No modifications to active/candidate engines, Privacy Center, index.html, tests, workflows, preferences or deletion. No live Supabase, real tokens, account deletion, workflow dispatch or deployment. Security Lock remains active in source; WAS deferred. Native-share quarantine is proposed conservative design, not implemented; its compatibility/actual settlement visibility must be explicitly resolved before P6 migration. Next proposed Stage 06.10.4 six-language compatibility, separate approval required.
