# Worknely Data Export — Version & Cache Synchronization Security Design
Stage 06.10.5 | V1.0.0 | PROPOSED / DOCUMENTARY ONLY
Immutable baseline: c6a3eb821f1e6018702cc7ee6793ca21d91c8d52
Security Lock ACTIVE IN SOURCE | WAS DEFERRED | Production authorization NOT GRANTED

## 1. Scope, evidence and immutable source pins
Refines P6-01 and dependencies P6-04/05/06/07/08/09/10/11/12, E01 and prior migration, lifecycle and localization designs. No release manifest implementation, version assignment, cache mutation, service-worker change, migration, production activation or deployment authorized here. Exact source pins read at baseline:
| Source | Git blob SHA |
|---|---|
| security/account-deletion/PRIVACY-CENTER-EXPORT-LOCALIZATION-DESIGN.md | 2978fbf01623cf22ca3708a15b8bc0779e3ab1f2 |
| security/account-deletion/PRIVACY-CENTER-EXPORT-LIFECYCLE-DESIGN.md | ee7f945037b6be02a5f0ee0ce4c7717826e1cece |
| security/account-deletion/PRIVACY-CENTER-EXPORT-INTEGRATION-CONTRACT.md | a59b846920f1b8978d0e0d8c478d1af0c68b4cd7 |
| security/account-deletion/DATA-EXPORT-MIGRATION-BLUEPRINT.md | 030308c0b52352a94c3b23f7dfd2f774808db984 |
| security/account-deletion/DATA-EXPORT-REMEDIATION-CONTRACT.md | cc20ed527ca04ace2f8d78560e6996111ce72ce6 |
| security/account-deletion/DATA-EXPORT-VALIDATION-EVIDENCE.md | 687aebca585ef807bf4abda3042d69ff2cad8670 |
| worknely-data-export.js | 9c136b81b1b8d171c80b72ee1b2b0ca2a176f1df |
| security/account-deletion/data-export-release-candidate.js | 42d97bf990137426ac0f87be07c5cf5a2b639bb1 |
| worknely-privacy-center-v7.21.5.5.1.js | 0dd53546f3cfad81f7c8f7fe22961bd1ea6f8ea8 |
| worknely-privacy-center.js | 677c6718ab37d90cf2310dcbc877d77d8851bf8a |
| worknely-localization.js | 9b2e9e489dd16e11cf27be8274b23be58b48a750 |
| worknely-i18n.js | 66b9bd3e861394bce611b6aa1d0acdb78b51a983 |
| worknely-privacy-center-integration-test.html | 72ae7bab111269c64115ca2f10b737044c4f3527 |
| worknely-account-deletion-status.js | 5c586ac3c88fca94b609366904c4e5a6ceba2779 |
| worknely-privacy-preferences.js | 4c90520bb972043d18d8e3dc63ed9fb810c7077a |
| worknely-privacy-preferences-ui.js | e591cd9d058caaf0bf9859e2d8963609564823df |
| security/account-deletion/data-export-release-candidate_test.ts | b033e330ceeb998436823b68099dd0b6db73c67a |
| security/account-deletion/data-export-release-candidate-boundary_test.ts | 7b98d4e66c87f453a29d18d00949fa291c68e9d6 |
| .github/workflows/browser-storage-inventory.yml | 2a0cfa06906e00a62bd3e0691e2a97851f2a15b1 |
| .github/workflows/browser-storage-runtime-validation.yml | 2e88ba666b7df453a1266e5f9b560753d02eb9a8 |
| .github/workflows/worknely-deletion-state-machine-security.yml | 0c963d06f0baf3c8b5bccdfa4cb345cc176f6863 |
| .github/workflows/deploy-account-deletion.yml | e22467f90b8a2a4edde93073b4597086c0146f14 |
| supabase/functions/worknely-delete-account/index.ts | fdbab580a755f868e7f504d27546ed53123530ad |
| index.html | ff9f412683dfc5516bc2b85a2b97c5aa4a0dc24c |

Static observations, not live incidents:
- Active export runtime 7.21.3.5.1 (line16), header/footer 7.21.3.3 (2/1097), selfTest compares 7.21.3.3 (894), exported document uses VERSION (476), format 1.0. Active global WorknelyDataExport, ready event worknely:dataexportready detail.version, no public cancelExport (1050–1092). AD-GAP-02 OPEN.
- Candidate 7.21.3.6-rc.3 (header/runtime/footer aligned); independent expectedRelease selfTest (949), isolated WorknelyDataExportReleaseCandidate and worknely:dataexportcandidateready (1094–1123), includes cancelExport. Candidate is not loaded by index. RC01 tests correct/wrong version in mocks only.
- Active Privacy Center 7.21.5.5.1 (13) has stale header/footer 7.21.3.2 (2/1516); global WorknelyPrivacyCenter and worknely:privacycenterready. Legacy worknely-privacy-center.js runtime 7.21.4.12.21 publishes the same global/event. Active UI checks only prepareExport in exportEngine; readiness listener calls render. No duplicate-global admission fence demonstrated.
- Index lines 2433/2439 load worknely-localization.js?v=7.18.3.4.1 and worknely-i18n.js?v=3.1; central locale API runtime 7.18.3.4.1, legacy i18n tag is cache identifier, not verified public runtime version. Index 5109–5114 loads export 7.21.3.5.1, deletion status 7.21.4.12.20, preferences 7.21.5.3, preferences UI 7.21.5.4 and Privacy Center 7.21.5.5.1 in order. Separate application version 7.21.6.13.3.2.2.1.5.9 is not an export compatibility pin.
- Existing isolated UI fixture uses candidate UI file with query v=7.21.5.5.2 (564), expects UI runtime 7.21.5.5.1 (776), stub export version 7.21.3.3 (403). Distinguish test-harness revision/cache ID from production runtime; do not activate fixture or assume it proves release synchronization.
- Active/candidate/UI pagehide/pageshow invalidation/reinitialization and central locale/legacy render listeners exist; no evidence here of a fresh release-authority check after BFCache or global replacement. Backend source DELETION_ENABLED=false and SECURITY_LOCK=true unchanged; no live verification.
- Existing offline deletion workflow matches push to security/account-deletion-completion with security/account-deletion/**. Its immutable 353-file baseline assertion (40–41) cannot pass unchanged at 362 files. This documentation commit may automatically trigger that existing CI; no manual dispatch and no rebaseline authorized. The account-deletion deployment workflow is manual-only and main-only. No claim of CI success or hosting settings.

## 2. Release Manifest and independent trust anchors (normative proposal)
One approved release tuple, not independent ranges or best-effort compatibility. Final values UNASSIGNED; no placeholder authorizes activation. Use an independently reviewed build/release descriptor pinned by bootstrap and regression harness, with exact own data schema and no unknown fields. Separate source evidence from runtime admission. Proposed fields:
| Field/group | Required semantics |
|---|---|
| manifest_schema_version | Independently assigned schema; reject unknown |
| release_id / release_epoch | Unique immutable release identity; no reuse across changed bytes or rollback |
| approval_state | Explicit authorization, default disabled; documentary approval is not activation |
| engine | Exact path, immutable asset URL, runtime version, SHA-256 delivered-byte digest, SRI where supported, global, ready event, public API contract |
| privacy_center | Exact path/URL, runtime version/digest, global, ready event, mount contract |
| catalog | Exact semantic catalog ID and digest, six locales, approved error/key manifest, embedded or separate resource explicitly declared |
| localization | Central provider version/path/digest, legacy i18n dependency identity and selector/event contract |
| bootstrap/index | Exact source path, release descriptor identity, expected scripts/order, independently recorded index digest |
| dependencies | Exact deletion-status/preferences UI/storage versions, source digests, auth/client and lifecycle compatibility pins; no automatic upgrade |
| export_contract | format_version=1.0, authenticated_user_application_data, three tables and existing projections/limitations; API and lifecycle policy versions |
| cache_policy | Canonical immutable URLs, allowed origin/base path, revalidation policy, no runtime remote catalog fallback, SW admission policy |
| evidence/rollback | Approved source commit/tree, independent manifest/artifact hashes, validation case inventory, previous compatible disabled/approved tuple, rollback authorization |

Avoid digest self-reference: build artifact bytes first, hash externally, generate manifest/bootstrap references; record index and manifest digests in detached release evidence pinned by an independent trusted release process. Do not embed a file's own final digest in itself or assert a version against its own runtime value. Git blob SHA-1 identifies repository objects, not SHA-256 of served response bytes; store both distinctly. Exact normalized deployment bytes and MIME/origin must be verified before authorization. A digest asserted by the same untrusted script is not independent proof. SRI on approved scripts (and supported resources) must be pinned in trusted HTML/bootstrap; dynamic resources require separately reviewed verification before execution. No arbitrary URL, redirect, remote script injection, eval, or trust-on-first-use. SRI does not authenticate stale HTML or defend a fully compromised origin; document trust boundary and separate freshness evidence.
Use distinct immutable content-addressed or unique release-specific asset paths where feasible, rather than relying solely on query strings. Align engine/UI header/footer/runtime/getState/selfTest, export_engine_version and event detail, index references, catalog identity and tests; do not change JSON format merely to revise assets. Final versions chosen under separate implementation approval. Keep rc.3 isolated under its existing global/event; changed production build must have separately approved identity.

## 3. Admission, mixed-version and readiness protection
Default export DISABLED before scripts resolve. Bootstrap verifies exact approved tuple, trusted resource integrity, unique expected script identities, no active/legacy/candidate duplicates, expected origin and dependency ordering. Reject missing/late/extra/ambiguous asset, runtime or catalog mismatch, missing callable API, selfTest mismatch, wrong scope/format, unexpected replacement or unverified approval. Explicitly require version, prepareExport, cancelExport, getState, getLanguage, translate, initialize, selfTest; selfTest(expected engine version from independent manifest) must validate declared checks, not be interpreted as browser/database proof. Require UI/catalog compatibility independently of engine; catalog six locales and critical copy manifest as Stage 06.10.4. Existing deletion/preferences locks preserved.
Resource admission precedes execution where possible; use one approved entry/loader path and a one-instance registration/initialization guard before subscribing. If conflicting script executed before detection, assume its old closures/listeners may survive global overwrite. Freeze alone does not prevent reassigning window globals. Do not simply replace global, remove script node, call unknown cleanup, or claim old instance destroyed. Disable export and contain; fresh trusted document plus revalidation required. No runtime import of candidate or legacy as fallback. No partial capability or UI-only gate bypass: engine admission must also enforce approved activation/context so direct public prepareExport cannot bypass disabled UI.
Readiness events remain notification only: worknely:dataexportready, worknely:privacycenterready, worknely:localizationready, worknely:languagechange. Candidate event never grants active authority. Check exact event version/shape when present, then independently read approved globals/identity and manifest; no trust in arbitrary detail or dispatch source. Event emitted before UI subscription is normal: inspect installed approved assets at bootstrap and bounded initialization completion, no need to replay event; duplicate notifications idempotent. Stale or forged event cannot enable export, create consent, change auth or extend deadline. Mismatching event alone does not override independently verified current tuple; reject notification and re-evaluate current compatibility, disable on actual uncertainty. Bounded initialization timeout fails closed, not infinite spinner. No silent downgrade.
Capture release tuple ID, engine/client/mount identities, session/context epochs and lease at confirmation/preparation; revalidate before every publish and handoff, after awaits and on lifecycle events. Synchronous final gesture checks only; do not fetch manifest, perform async hash or await auth between click and native share. Invalidation first, owned cancellation/discard/cleanup per Stage 06.10.3, preserve original-native quarantine. Language rerender cannot change release authority.

## 4. Cache and service-worker inventory (static, not runtime proof)
Complete recursive tree enumerated 361 blobs. No conventional service-worker/manifest/workbox/PWA path (including sw.js, service-worker.js or web manifest) identified by filename inventory; vendor PDF.js pdf.worker.mjs is a dedicated PDF worker asset, not evidence of Service Worker registration. Literal pattern scan of all 74 root HTML/JS/JS.-suffix/CSS files for serviceWorker/ServiceWorker, CacheStorage, caches dot/bracket usage and manifest link produced no such matches. Export/UI path reference scan found index 5109/5114 and isolated test UI reference 564; no candidate path loaded by inspected web roots. This bounded lexical scan does not prove absence of computed/dynamic APIs, third-party behavior, historical deployments, registrations from same-origin paths, HTTP/CDN cache, installed PWA or runtime worker control. Vendor bundles were not exhaustively audited for SW behavior. No live browser, hosting configuration or response headers inspected.
Existing browser-storage-inventory.yml 43–52 defines Cache Storage and Service Workers regexes; browser-storage-runtime-validation.yml 205–241 enumerates caches.keys()/navigator.serviceWorker.getRegistrations(), cases 08/09 and 32/33 assert zero in tested context. These workflow sources are not a run result for current baseline, production origin, Safari or historical browser profiles. Read-only static scan conducted here, no new test execution.
| Layer | Required later inventory/evidence |
|---|---|
| HTTP/browser memory and disk cache | exact requested URL, response status/ETag/Cache-Control/Age where present, actual bytes/digest, 304 behavior, reload/navigation |
| CDN/hosting | actual publishing source/branch/settings, propagation and cache keys, redirects, content type, stale-on-error behavior, verified served release tuple; do not assume configuration or purge API available |
| CacheStorage | names and owned scope, request keys/response metadata, no export payload; distinguish support, empty, inaccessible |
| Service Worker | registration scope/script URL, active/waiting/installing, controlling worker identity, controllerchange, update/unregister behavior and cache routing |
| BFCache | pagehide/pageshow and persisted flag, old DOM/JS/lease invalidation, revalidation before enable |
| Offline/PWA/historical clients | cached HTML, prior coherent tuple, old tabs, installed app/webview, stale worker scope, cold/warm/offline restore |
| Dependencies | script and catalog paths, fixture versus active references, dynamic loaders, same-origin paths and relevant vendor behavior; independent complete release audit |

Proposed no new service worker or export cache. If unrecognized controller or inaccessible inventory cannot establish safe policy, block export until reviewed remediation; API unsupported is not equivalent to empty, and absence of CacheStorage API does not itself imply an unsafe controller. Record capability/uncertainty explicitly. Do not unregister workers, wipe all caches, localStorage, cookies or IndexedDB, clear auth or delete unrelated origin assets. If an owned legacy cache requires remediation, separately authorize exact scope and cache names, inventory ownership, prevent races with waiting worker and other tabs, validate impact; unknown registrations are containment triggers, not deletion permission. Do not store payload, capability, auth response or personal metadata in any cache. Existing language preference/auth storage policies remain unchanged.

## 5. Cache policy and freshness boundary
Prefer short-lived/revalidated entry HTML and release authority (no-store for authority where supported), long-lived immutable versioned static assets with independently verified bytes; avoid public caching of personalized responses. Verify actual hosting supports policy; do not promise header control on GitHub Pages or assume cache-busting query is honored by every intermediary. Never mutate bytes under an immutable asset URL. On 304, verify retained bytes correspond to pinned digest, not only ETag. On asset missing/404, integrity error, stale-on-error, redirect outside approved policy, offline missing asset or mixed versions, fail closed. No alternate CDN or older script retry. No automatic hard reload while operation, consent or native uncertainty exists.
Important limit: a coherent but obsolete HTML/manifest/engine/UI set can satisfy its own old local pins, and legacy clients lacking the new gate cannot be retroactively controlled by a new commit. Local compatibility is not current release authorization or remote revocation. Propose independently trusted, freshness-bounded release authorization before enabling export on a new document/resume, with explicit approved release/expiry and authenticated source. Source, trust anchoring, time bounds, offline behavior and revocation mechanism remain UNASSIGNED and require separate design/authorization; no new backend, WAS, live service or secret implied. If reliable freshness cannot be established, keep new export disabled, including offline; old clients remain a separate migration/containment risk requiring explicit disposition. No claim that this design can remotely disable old code or recall bytes. No network request initiated by this documentary stage. Distinguish host asset delivery from session verification and server-side RLS; frontend gating is not backend security.
Future release authorization must be validated before consent/preparation, rechecked before publication and handoff against a still-valid local deadline (monotonic and trusted time policy); stale/error fails closed. No extra network await inside final user gesture. Release freshness cannot extend engine expiry or restore session/capability. Cross-tab notices may prompt revalidation, never grant authority; each document independently verifies. Avoid storing sensitive release/session coupling; no payload logging.

## 6. BFCache, reload and lifecycle sequencing
On pagehide, set suspended before external callbacks, invalidate context and release lease, clear timers, discard/revoke owned resources; preserve pending actual-native quarantine according to Stage 06.10.3. On pageshow, whether persisted true/false, do not restore consent/readiness/owner authority; invalidate old render and mount/action epochs, verify controller/cache policy, approved release freshness, engine/UI/catalog identities, session/client/recovery and containment. A restored document retains old JS even when a new release is published. If version authority mismatched, remain disabled; offer safe user-initiated reload only after cleanup and no unresolved native uncertainty, or reviewed safe browser reset. No reload loop or automatic restore. Handle engine-first/UI-first events idempotently; suspended or late callbacks cannot re-enable. visibilitychange, online, controllerchange, storage/cross-tab notification may trigger safe revalidation; never infer actual native sheet closure or fresh auth from these events.
New tab and cold load start disabled. Warm reload may reuse verified immutable bytes, but not consent or capability. BFCache, HTTP cache, CacheStorage and native OS handoff are distinct; clearing one does not clear others. Preserve 119000ms UI / 120000ms engine capability expiry, 15000ms request / 120000ms preparation deadlines, 60000ms successful anchor URL fallback; current release failure cancels owned work before any replacement. Do not restart deadlines on language/cache event.

## 7. Coordinated migration and rollback (proposed, separate approvals)
Atomic means one reviewed source change and fail-closed admission, not guaranteed atomic CDN propagation or all-client upgrade.
| Order | Required action and stop condition |
|---|---|
| M01 | Pin current tree, existing pair, legacy/test references, hosting and rollback inventory; branch lease; no production action |
| M02 | Resolve prerequisites: actual Deno 46 cases, exact page-ceiling evidence or authorized documented residual-risk disposition, native settlement visibility/containment design; approve manifest schema, final versions, security/locale copy and freshness policy; otherwise STOP |
| M03 | Separately authorize exact implementation scope on isolated branch, compatible engine/UI/catalog/bootstrap/index and dependencies; new immutable URLs, no active/candidate coexistence; initially disabled |
| M04 | Build once, hash and verify bytes and references, independently pin expected versions, static duplicate checks and exact diff; no secrets or payload |
| M05 | Execute offline candidate/integration PCL/PCET/PCL10 and VC scenarios, exact counts, regression and independent review; separately authorize workflow rebaseline, no live data |
| M06 | Validate isolated staging delivery/cache/BFCache, real iOS Safari/accessibility, historical client/worker behavior; no production deployment authorized by this plan |
| M07 | After independent approval, publish immutable assets before compatible entry point, verify bytes/availability, switch reviewed entry/authority as one release; no partial activation; source branch change alone is not hosting authorization |
| M08 | Recheck actual serving tuple and cold/warm/stale/offline paths; maintain disabled state until all production gates and explicit activation approval; monitor sanitized release metadata only under separate authorization |
| M09 | On any mismatch, disable affected release, contain owned operations, collect sanitized evidence; no silent old-engine fallback |

Rollback triggers include missing/mismatched asset, stale coherent release without authorization, unresolved worker/OS state, auth/cancellation regression, bad catalog, incorrect download behavior, evidence failure. First disable new admissions; invalidate owned operations and cleanup, preserve native quarantine; cannot recall already handed files. Record exact failed tuple, source SHA and safe diagnostics. Prefer a reviewed disabled containment release if previous pair has open security defects. Restore only independently approved compatible complete tuple (engine/UI/catalog/bootstrap/index), with a new rollback release epoch/entry references and verified immutable bytes; never overwrite immutable asset paths or force-push/reset branch. Old engine 7.21.3.5.1 has known gaps and is not approved safe fallback. Reverify scope, security lock, all relevant gates and hosting/client freshness; no automatic re-enable, no restoring old consent/data. Preserve unrelated work, separate authorization for rollback or production release. Unavailable freshness/hosting control or legacy unguarded clients remain blockers, not implied success.

## 8. Deterministic acceptance inventory (proposed; zero executed)
Use pinned fixture manifests/asset bytes and independent expected digests, fake loader, controlled delivery/cache/worker/controller state, synthetic DOM/client/session, dual clocks, deferred promises, explicit barriers, counters for listeners, init, prepare/cancel/discard/download/URL/anchor/storage. Each VC-01..64 one planned independent case; assert exact state, current release/lease, no unexpected execution/admission/handoff/persistence, no stale publication, and cleanup ownership. Mock cache delivery differs from actual hosting/Safari evidence.
| ID | Deterministic schedule and required outcome |
|---|---|
| VC-01 | approved exact tuple with fresh authority and verified context -> idle only, no prepare |
| VC-02 | missing manifest -> disabled |
| VC-03 | unknown schema or extra field -> disabled |
| VC-04 | unset/placeholder version or approval -> disabled |
| VC-05 | engine runtime wrong despite correct query -> disabled |
| VC-06 | engine header/footer/selfTest inconsistent -> release validation fails |
| VC-07 | selfTest wrong independent expected pin -> fail |
| VC-08 | same runtime label, altered delivered bytes -> integrity fails |
| VC-09 | wrong index/manifest detached digest -> release verification fails |
| VC-10 | missing required cancelExport -> disabled |
| VC-11 | new engine + old UI -> disabled |
| VC-12 | old engine + new UI -> disabled |
| VC-13 | matching engine/UI + old catalog -> disabled |
| VC-14 | missing critical locale key -> English disabled safety view |
| VC-15 | correct catalog but mismatched provider/legacy dependency -> disabled |
| VC-16 | incompatible deletion/preferences dependencies -> preserve locked controls, no export admission |
| VC-17 | format/scope mismatch -> disabled, no schema downgrade |
| VC-18 | wrong origin/redirect -> resource rejected |
| VC-19 | unexpected MIME or integrity rejection -> disabled |
| VC-20 | candidate script alongside active -> containment, no second init |
| VC-21 | legacy and active UI loaded -> containment, no stale handlers |
| VC-22 | duplicate identical script -> one instance or disabled on ambiguity |
| VC-23 | global overwritten after ready -> invalidate old lease; no cancel of new instance |
| VC-24 | direct prepare call while release gate disabled -> denied |
| VC-25 | ready event before listener -> bootstrap verifies current tuple, no replay needed |
| VC-26 | duplicate correct readiness -> idempotent init/subscriptions |
| VC-27 | forged correct-version event with missing asset -> disabled |
| VC-28 | stale event with valid current tuple -> ignore stale notification; no new authority |
| VC-29 | candidate-ready event -> no active admission |
| VC-30 | bounded initialization deadline/missing asset -> disabled |
| VC-31 | warm cache correct pinned bytes + fresh authority -> idle, fresh consent |
| VC-32 | HTTP 304 with wrong retained bytes -> integrity rejection |
| VC-33 | cache key ignores query, old bytes delivered -> mismatch denied |
| VC-34 | stale HTML references old script + new catalog -> disabled |
| VC-35 | new HTML references not-yet-published asset -> disabled, no fallback |
| VC-36 | entirely coherent obsolete tuple with expired/unapproved authority -> disabled in gated client |
| VC-37 | legacy ungated client fixture -> record inability to remotely enforce; migration gate remains open |
| VC-38 | offline with missing assets -> disabled |
| VC-39 | offline coherent assets without verifiable freshness -> disabled |
| VC-40 | stale-on-error response -> no authority from cache |
| VC-41 | CacheStorage unavailable vs empty -> distinct evidence; unknown policy denied |
| VC-42 | unknown controlling service worker -> disabled; no blanket unregister |
| VC-43 | waiting worker/controllerchange during prepare -> invalidate; no stale data |
| VC-44 | same-origin unrelated cache/registration -> no deletion or mutation |
| VC-45 | cache contains synthetic export marker -> fail no persistence gate, scoped remediation only |
| VC-46 | old tab receives untrusted cross-tab release event -> revalidate, no enable |
| VC-47 | pagehide with ready capability -> discard, clear timer, revoke owned URLs |
| VC-48 | BFCache persisted restore after new release -> no old consent/readiness; verify or disable |
| VC-49 | pageshow persisted false -> fresh verification, no restored capability |
| VC-50 | UI-first then engine pagehide -> no newer lease cancelled |
| VC-51 | engine-first then UI pagehide -> idempotent invalidation |
| VC-52 | pending native share then BFCache restore -> quarantine, no reload/enable |
| VC-53 | old deferred result after release invalidation -> owned discard only, no stale render |
| VC-54 | release authorization expires exactly at gesture -> deny synchronously |
| VC-55 | delayed expiry timer and cache/visibility event -> no deadline extension |
| VC-56 | languagechange with valid current tuple/ready -> same capability and expiry |
| VC-57 | mismatch during native handoff -> logical cancel, no fallback or saved claim |
| VC-58 | controller/asset recovery while draining -> no new lease before verified cleanup |
| VC-59 | partial publish order simulated -> no admission until full verified approved tuple |
| VC-60 | rollback to incompatible prior pair -> disabled, no silent fallback |
| VC-61 | approved disabled rollback tuple, new epoch -> disabled, no consent restore |
| VC-62 | reusing immutable URL with modified bytes -> release build rejected |
| VC-63 | workflow/host release evidence missing -> no deployment/activation authorization |
| VC-64 | all mismatch/rollback paths -> preferences unchanged, deletion lock active, no payload persistence |

## 9. Acceptance gates and evidence
| Gate | Required independent proof | Status |
|---|---|---|
| VC-A manifest/integrity | exact tuple, independent digest/version pins, build and served bytes, VC01–19/62 | OPEN |
| VC-B admission/events | unique instance, engine/UI gate, readiness race protection, VC20–30 | OPEN |
| VC-C cache/freshness | actual hosting/cache policy, coherent obsolete-client risk disposition, VC31–46 | OPEN |
| VC-D lifecycle | real BFCache/Safari, session/lease fencing and quarantine, VC47–58 | OPEN |
| VC-E migration/rollback | isolated source/build/delivery evidence, approved rollback and no partial activation, VC59–64 | OPEN |
| VC-F integration | all applicable VC/PCET/PCL/PCL10 cases, independent regression, localization/accessibility, no deletion regression, explicit approvals | OPEN |

64 proposed VC cases, not test implementation/execution. Prior PCL 56 and PCL10 208 planned IDs remain separate, may overlap semantically; no cumulative passing count. P6 0/12, lifecycle 0/6, localization 0/6, VC 0/6, E01–E10 0/10, deletion operational gates 0/22 closed. Actual Deno/native TextEncoder/original Blob mock compatibility and exact 46-case rerun OPEN; independent 1503 page ceiling OPEN (RB03 tests earlier aggregate crossing); real iOS Safari OPEN; Native Share Settlement Visibility OPEN (actual native promise not exposed by approved API). Deno/page-ceiling prerequisites remain per prior contracts, no silent waiver; native settlement design unresolved. Additional release-authority freshness and historical client/hosting/SW evidence OPEN. AD-GAP-02/03 remain open.
Historical 46/46 candidate JS mock at ac6f51a045d196a4ddc1e552d9e33c9c6befb68a, DSMT/SDET 100/100, synthetic DERT49/49 at run 47668623565, MCP680 separate including 120 historical not rerun; historical cumulative875 not current execution. No new runtime tests performed here; automatic CI may be triggered by branch update, existing stale baseline cannot establish current test success. Evidence later: exact source SHA/tree, manifest and served digests, independent expected results, case IDs, pass/fail/skip/defer, sanitized logs, actual browser/hosting configuration and rollback drill; no credentials/payloads. Actual live schema/RLS/inventory/retention and production approval separate.
Stage 06.10.6 coordinated migration is conditional on prerequisite evidence and separate authorization. Do not proceed directly merely because five documentary stages are complete. Proposed next step is separately authorized offline prerequisite resolution and precise implementation scope, not deployment.

## 10. Change control
Expected 361 -> 362 blobs; only this Markdown file added. Verify complete recursive tree, every preexisting file path/mode/type/blob SHA unchanged, exactly one addition, exact parent and file contents, other branch heads unchanged. No operational engine/UI/catalog/index/tests/workflow/source changes, no live Supabase, real tokens, deletion, manual workflow dispatch, cache purge or deployment. Security Lock remains active in source, WAS deferred. Proposed immutable URLs, independent freshness authority, detached digest evidence and no-new-worker policy are design decisions only; availability and implementation require later approval.
