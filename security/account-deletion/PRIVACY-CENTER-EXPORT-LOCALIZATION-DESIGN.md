# Worknely Privacy Center Export — Six-Language Compatibility Security Design
Stage 06.10.4 | V1.0.0 | PROPOSED / DOCUMENTARY ONLY
Immutable baseline: 6fbf60a69635e4103908d058ec538d37b5107039
Security Lock ACTIVE IN SOURCE | WAS DEFERRED | Production authorization NOT GRANTED

## 1. Scope and immutable provenance
Refines P6-09 and its dependencies P6-01/03/05/06/07/08/10/11/12; preserves Stage 06.10.3 ownership, cancellation, expiry and native-share containment. No implementation, release version assignment, new engine API, migration, gate closure or operational authorization. Exact source pins read at baseline:
| Source | Git blob SHA |
|---|---|
| security/account-deletion/PRIVACY-CENTER-EXPORT-LIFECYCLE-DESIGN.md | ee7f945037b6be02a5f0ee0ce4c7717826e1cece |
| security/account-deletion/PRIVACY-CENTER-EXPORT-INTEGRATION-CONTRACT.md | a59b846920f1b8978d0e0d8c478d1af0c68b4cd7 |
| security/account-deletion/DATA-EXPORT-MIGRATION-BLUEPRINT.md | 030308c0b52352a94c3b23f7dfd2f774808db984 |
| security/account-deletion/DATA-EXPORT-REMEDIATION-CONTRACT.md | cc20ed527ca04ace2f8d78560e6996111ce72ce6 |
| security/account-deletion/DATA-EXPORT-VALIDATION-EVIDENCE.md | 687aebca585ef807bf4abda3042d69ff2cad8670 |
| worknely-privacy-center-v7.21.5.5.1.js | 0dd53546f3cfad81f7c8f7fe22961bd1ea6f8ea8 |
| worknely-data-export.js | 9c136b81b1b8d171c80b72ee1b2b0ca2a176f1df |
| security/account-deletion/data-export-release-candidate.js | 42d97bf990137426ac0f87be07c5cf5a2b639bb1 |
| worknely-localization.js | 9b2e9e489dd16e11cf27be8274b23be58b48a750 |
| worknely-i18n.js | 66b9bd3e861394bce611b6aa1d0acdb78b51a983 |
| worknely-privacy-center-integration-test.html | 72ae7bab111269c64115ca2f10b737044c4f3527 |
| worknely-privacy-preferences-ui.js | e591cd9d058caaf0bf9859e2d8963609564823df |
| security/account-deletion/data-export-release-candidate_test.ts | b033e330ceeb998436823b68099dd0b6db73c67a |
| security/account-deletion/data-export-release-candidate-boundary_test.ts | 7b98d4e66c87f453a29d18d00949fa291c68e9d6 |
| index.html | ff9f412683dfc5516bc2b85a2b97c5aa4a0dc24c |

Static observations (not confirmed exploits):
- Index loads worknely-localization.js?v=7.18.3.4.1 and worknely-i18n.js?v=3.1 (2433/2439), active export 7.21.3.5.1 and UI 7.21.5.5.1 (5109/5114). Isolated candidate 7.21.3.6-rc.3 not active. AD-GAP-02 version inconsistency remains.
- UI 249–291 contains six arrays of two status texts and twelve export texts; positional indexes couple semantics to order. In confirm, et(9) is the JSON label, not a scope disclosure. Ready fallback at 465 also uses et(9), not a ready status. Lines 350/389 accept result.code with loose fallback; 488 invokes engine.translate on stored code. Ready shows filename, size and three counts. Lines 505–525 resolve language and may fall back to raw dictionary key; 535 uses textContent. Lines 1145–1156 replace root children and reset preferences UI on render; root.lang is set, aria-busy follows account loading rather than explicitly export state. 1426–1462 render on readiness/language/selector events. Downloading has no explicit cancel button.
- Active engine 35–175 and candidate 117–258 have the same ten message keys in six languages; translate uses ordinary property lookup, safeError checks own English keys but includes success-only EXPORT_READY. Neither lookup alone establishes strict phase-specific failure validation or trusted strings. UI getter optional-chains the object, not getLanguage method, unlike engine. Both normalize lower-case base before hyphen, no trim. Central localization 699–709 trims first; 714–738 persists only language preference under worknely.language. Central API and events 993–1057, 1149–1173, 1194–1221, 1309–1342; legacy i18n 252–255, 461–498 uses selector and queued render. These event paths can duplicate/reorder render notifications.
- Engine document language resolved at serialization (active 482, candidate 566); JSON field names, data and limitations are not UI translation keys. Preserve scope, format and existing limitations; do not imply six-language translation of exported personal content.
- UI selfTest 1390–1423 checks base dictionary entries and lock/preferences state, not full positional export arrays/async semantics. Engine selfTests check translation presence, not meaning/accessibility. Existing Privacy Center integration fixture checks six UI/preferences language states; original candidate RC six languages checks getLanguage and nonempty EXPORT_READY. No end-to-end localization race evidence implied.

## 2. Canonical locale resolution and fallback
| Canonical code | Language | Formatting locale |
|---|---|---|
| en | English | en-US |
| ro | Română | ro-RO |
| it | Italiano | it-IT |
| de | Deutsch | de-DE |
| fr | Français | fr-FR |
| es | Español | es-ES |

Proposed one resolved locale per render transaction: callable approved WorknelyLocalization.getLanguage first; when absent/unavailable, current #language value, then document.documentElement.lang, then en. Read once under guarded access; only primitive strings are candidates; trim, lowercase and take base before hyphen; accept exactly six own allowlisted codes. Nonempty unsupported authoritative string resolves to en, not to contradictory lower-priority source. Missing/empty/throwing/malformed provider may use next safe source; if none, en. Reject arbitrary objects, accessors where inspectable, coercion hooks, oversized strings and prototype-like inputs. No underscore normalization or arbitrary locale discovery. Event detail is notification only: re-read authoritative current locale, never use event detail as identity, consent or version authority. Align UI/engine normalization in separately approved implementation; do not assume current sources already identical.
Use immutable named semantic keys and exact own data descriptors; no inherited properties, raw key fallback, dynamic HTML, user-derived translation keys, remote catalogs or executable translations. Validate complete catalog against independently pinned manifest, exact language/key set, nonblank string values and review placeholders. For a missing ordinary translation, use the reviewed English string and mark that element lang=en. For missing/malformed safety-critical warnings, confirmation/control labels, blocked/expiry/initiated messages, use a complete embedded reviewed English safety view with export disabled until compatible catalog restored; not a silent fallback to another engine. Unsupported locale with intact English catalog is normal fallback and not by itself a security failure. Unknown error code maps to known generic key in current locale. No runtime raw exception/key text. Catalog version mismatch disables export even if strings appear usable.
Existing locale preference persistence remains permitted; language events must not write privacy consent, account data, export metadata or payload to storage. No new export persistence. No login/export authorization derived from language.

## 3. Strict error and result localization
Engine API remains Stage 06.10.2. UI checks current ownership/context before inspecting result, safe own data descriptors, phase-specific shape and exact primitive values. Never directly display result.message, error.message, stack, cause, HTTP body, token, identity, query, raw error code or user-authored payload. Engine message retained only as validated string field where required by existing contract; UI rendering uses trusted local semantic keys from allowlisted codes. Approved engine remains trusted code, not a sandbox boundary. Reject accessor-bearing or malformed results without executing getters; unknown or inherited keys including constructor/toString/__proto__ fail closed. Success-only EXPORT_READY never a failure code. No new engine error codes; extra statuses below are UI-local.
| Existing failure code | Meaning and safe action |
|---|---|
| AUTH_REQUIRED | Sign in; no retry without verified context |
| RECOVERY_ACTIVE | Complete recovery; export blocked |
| EXPORT_BUSY | Operation in progress; no concurrent action |
| EXPORT_FAILED | Generic preparation failure; fresh consent if eligible |
| SESSION_CHANGED | Session changed; reverify; no old capability |
| EXPORT_LIMIT | Supported export limit exceeded; no partial file |
| DOWNLOAD_FAILED | Handoff failed or not confirmed; no auto fallback/replay |
| CLIENT_UNAVAILABLE | Data service unavailable; reverify availability |
| CONSENT_REQUIRED | Explicit confirmation required; never auto-prepare |

Nine existing failure codes plus one success-only engine message key. Preparation accepts only a valid failure object with allowlisted failure code, otherwise generic EXPORT_FAILED; handoff accepts valid allowlisted failures appropriate to verified context (generic DOWNLOAD_FAILED for malformed/unknown outcome, phase-inconsistent codes, native rejection or throw). Do not use any code to restore authorization; BUSY is not a release signal. All success requires strict ok:true, initiated:true, method native-share/browser-download; done means requested/initiated only, not saved, delivered, received or remotely recallable. No translation result from incompatible/replaced engine used as authority or UI text. Local status rendering cannot change error classification, stage, scope or controls.

## 4. Six-language semantic manifest (proposed reviewed copy)
The following is proposed canonical export-specific UI text, not an implemented dictionary or certified linguistic review. All six columns must preserve intent; independent native-language review before activation. Existing base dictionary labels for resumes/career/jobs remain subject to exact key and semantic checks. No change to export payload schema.
| UI key | EN | RO | IT | DE | FR | ES |
|---|---|---|---|---|---|---|
| REQUEST | Request data export | Solicită exportul datelor | Richiedi esportazione dei dati | Datenexport anfordern | Demander un export de données | Solicitar exportación de datos |
| SCOPE | Only supported application data is included. | Sunt incluse doar datele aplicației acceptate pentru export. | Sono inclusi solo i dati dell'applicazione supportati. | Nur unterstützte Anwendungsdaten sind enthalten. | Seules les données de l'application prises en charge sont incluses. | Solo se incluyen los datos compatibles de la aplicación. |
| WARNING | This file contains personal information. Store it securely. | Fișierul conține date cu caracter personal. Păstrează-l în siguranță. | Il file contiene dati personali. Conservalo in modo sicuro. | Die Datei enthält personenbezogene Daten. Bewahre sie sicher auf. | Le fichier contient des données personnelles. Conservez-le en lieu sûr. | El archivo contiene datos personales. Guárdalo de forma segura. |
| CONFIRM | Confirm and prepare export | Confirmă și pregătește exportul | Conferma e prepara l'esportazione | Export bestätigen und vorbereiten | Confirmer et préparer l'export | Confirmar y preparar la exportación |
| CANCEL | Cancel | Anulează | Annulla | Abbrechen | Annuler | Cancelar |
| PREPARING | Preparing your data… | Se pregătesc datele… | Preparazione dei dati… | Deine Daten werden vorbereitet… | Préparation de vos données… | Preparando tus datos… |
| READY | Your data is ready to download. | Datele sunt pregătite pentru descărcare. | I dati sono pronti per il download. | Deine Daten stehen zum Download bereit. | Vos données sont prêtes à être téléchargées. | Tus datos están listos para descargar. |
| DOWNLOAD | Download my data | Descarcă datele mele | Scarica i miei dati | Meine Daten herunterladen | Télécharger mes données | Descargar mis datos |
| DOWNLOADING | Requesting file handoff… | Se solicită transferul fișierului… | Richiesta di trasferimento del file… | Dateiübergabe wird angefordert… | Demande de transfert du fichier… | Solicitando la transferencia del archivo… |
| INITIATED | File handoff initiated. Check your browser or Files. | Transferul fișierului a fost inițiat. Verifică browserul sau aplicația Fișiere. | Trasferimento del file avviato. Controlla il browser o File. | Dateiübergabe gestartet. Prüfe deinen Browser oder deine Dateien. | Transfert du fichier lancé. Vérifiez le navigateur ou Fichiers. | Transferencia del archivo iniciada. Comprueba el navegador o Archivos. |
| EXPIRED | Export expired. Confirm a new request. | Exportul a expirat. Confirmă o solicitare nouă. | Esportazione scaduta. Conferma una nuova richiesta. | Export abgelaufen. Bestätige eine neue Anfrage. | Export expiré. Confirmez une nouvelle demande. | La exportación ha caducado. Confirma una nueva solicitud. |
| RETRY | Try again | Încearcă din nou | Riprova | Erneut versuchen | Réessayer | Reintentar |
| UNAVAILABLE | Export unavailable. | Export indisponibil. | Esportazione non disponibile. | Export nicht verfügbar. | Export indisponible. | Exportación no disponible. |
| CANCELLED | Export request cancelled. | Solicitarea de export a fost anulată. | Richiesta di esportazione annullata. | Exportanfrage abgebrochen. | Demande d'export annulée. | Solicitud de exportación cancelada. |
| SHARE_PENDING | Previous file handoff is not confirmed complete. Export is temporarily blocked. | Finalizarea transferului anterior nu este confirmată. Exportul este blocat temporar. | Il completamento del trasferimento precedente non è confermato. L'esportazione è temporaneamente bloccata. | Der Abschluss der vorherigen Dateiübergabe ist nicht bestätigt. Der Export ist vorübergehend gesperrt. | La fin du transfert précédent n'est pas confirmée. L'export est temporairement bloqué. | No se ha confirmado la finalización de la transferencia anterior. La exportación está bloqueada temporalmente. |
| NO_RECALL | Files already handed to the system cannot be recalled here. | Fișierele deja transferate către sistem nu pot fi retrase de aici. | I file già trasferiti al sistema non possono essere richiamati da qui. | Bereits an das System übergebene Dateien können hier nicht zurückgerufen werden. | Les fichiers déjà remis au système ne peuvent pas être rappelés ici. | Los archivos ya transferidos al sistema no se pueden recuperar desde aquí. |
| DELETION_LOCKED | Account deletion is not enabled. | Ștergerea contului nu este activată. | L'eliminazione dell'account non è attiva. | Die Kontolöschung ist nicht aktiviert. | La suppression du compte n'est pas activée. | La eliminación de la cuenta no está activada. |
| JSON_LABEL | JSON file | Fișier JSON | File JSON | JSON-Datei | Fichier JSON | Archivo JSON |

Existing nine failure-code translations are the pinned starting corpus in candidate lines 123–199; require a native-language semantic review of each. EXPORT_LIMIT wording must cover supported resource limits, not falsely promise that only file size is checked. DOWNLOAD_FAILED wording must not imply a native sheet was closed or no file was handed off. Generic fallback and safe cancellation status must be distinct; cancelled describes request only. UI-local SHARE_PENDING and NO_RECALL implement wording policy for the proposed quarantine, not a claim that OS cancellation is implemented.

## 5. Language change during asynchronous lifecycle
Keep locale revision independent of context epoch, operation lease, action epoch, mount epoch and engine generation. Pure language change must not call prepareExport/download/cancelExport, consume/recreate consent, reset expiry, acquire/release lease, mutate owner or trigger account/preference writes. Re-render current valid state from semantic keys and safe typed fields, not saved translated strings. Re-read current locale after every await immediately before safe publication; do not capture a stale string for future DOM update. Coalesce duplicate readiness/selector/language events; old scheduled render checks latest locale revision, connected current mount, context and expected stage before committing; no old snapshot can overwrite newer state. Do not increment security operation epoch solely for ordinary rerender. Increment render-handler identity to fence stale DOM actions as in Stage 06.10.3; a focused live button may be retained by safe keyed rendering. No stale render may reenable a control.
- Idle/disabled: show latest locale and same authorization decision. Confirm: keep current unconsumed confirmation only when scope, warning and control semantics remain identical and visible in new locale; require explicit current-language confirmation. If catalog compatibility or semantics uncertain, invalidate confirmation and block; no silent consent.
- Preparing: retain operation identity and deadlines; current completion resolves into current locale; late result from obsolete session/mount/engine discarded per lifecycle contract.
- Ready: retain same capability only if current context and both deadlines valid; update labels and formatted metadata without reserializing or regenerating Blob. Expired click denied even if expiry timer delayed during language render.
- Downloading: preserve handoff lease and deadline. Synchronous explicit gesture invokes download before any async rendering/auth; language event cannot invoke native share, browser click or fallback. Pending original native promise quarantine survives locale changes and page restore until approved settlement evidence.
- Done/error/expired: render latest safe semantic status, never restore previous ready capability. Retry returns to fresh confirm. On concurrent auth/session/client/engine/mount invalidation, security invalidation takes priority; language render cannot resurrect old view. Cleanup throws remain fail closed.
- Do not remount preferences or deletion controls simply to translate export; coordinate existing component language APIs and preserve unsaved preference state if safe, otherwise explicitly handle loss without implicit persistence. Audit current root replacement/resetPreferencesUI and other global/legacy localization listeners before implementation. This is a proposed design constraint, not proof baseline already meets it.

## 6. Accessibility, metadata and semantic safety
Use native buttons with explicit type=button, actual disabled state, localized accessible names and stable logical focus target. Keyboard Enter/Space and touch follow same action/lease guard; no synthetic automatic action. On rerender restore focus only to same authorized connected logical control, else safe status/heading; never focus/activate stale button. Accessible export status with stable role=status, aria-live=polite and appropriate atomic announcement; avoid duplicate announcements on repeated event. Export-specific aria-busy reflects preparation/handoff without suppressing necessary status/cancel announcement; do not confuse it with account loading or OS settlement. Errors/blocked/expiry distinguishable by text, not color alone. Set section lang to resolved canonical code; annotate individual English fallbacks. All six LTR; test wrapping, diacritics, narrow 320 CSS px, text zoom 200%, 44px proposed touch targets, readable contrast and no horizontal clipping of controls. Screen reader/keyboard and actual iOS Safari verification independently required; no WCAG certification claim.
Use textContent, fixed element/attribute names, safe numeric formatting only after strict counts/size checks; filename validated safe JSON basename, render literally, no URL or HTML interpretation. Do not localize filenames, machine JSON keys, identifiers, ISO timestamps, scope, format_version or user-authored text. Metadata counts exactly three nonnegative integers <=50000, size positive integer <=20971520 bytes; formatting never changes authorization or actual size. Existing UI divides bytes by 1024 then labels kilobyte; proposed explicit KiB (1024 bytes) or exact bytes with consistent units and independent expected formatting. On Intl failure, use safe deterministic ASCII integer counts and exact bytes with reviewed label, or hide optional metadata without granting permission to invalid result; no raw exception. Preserve JSON language resolution at serialization, with approved canonical code; UI locale may later differ from immutable Blob language. Never rewrite prepared bytes on language change. Existing English limitations remain unchanged; do not claim localized JSON or complete personal-data portability. No credentials, account identifiers, raw errors or exported content in status, accessibility labels or logs.

## 7. Deterministic acceptance inventory (proposed, not executed)
Use pinned exact catalogs and separately reviewed expected strings/semantics, synthetic DOM/client/session/mount/engine, deferred promises, virtual timers and dual clocks, explicit microtask barriers, instrumented handlers/render/cancel/prepare/download/storage/URL/anchor counts. Do not use production credentials, live service, arbitrary real personal data or sleep-based timing. Mock tests do not prove browser/OS behavior.
Matrix IDs PCL10-M-<locale>-<nn> for each en,ro,it,de,fr,es and each of 28 rows below (168 distinct planned cases, not executed). Each row per locale independently asserts exact expected localized visible/accessibility content, same stage/control availability as canonical English semantics, no raw keys/errors and no unauthorized side effects. Rows 20–28 exercise each existing failure code, not success-only code.
| nn | Scenario / required semantic outcome |
|---|---|
| 01 | idle request; no automatic prepare |
| 02 | confirm scope + personal-data warning + explicit confirm |
| 03 | confirm cancel; no prepare |
| 04 | preparing status and cancel |
| 05 | ready status, valid JSON label, localized counts/size, download and cancel |
| 06 | downloading status and explicit cancel |
| 07 | valid browser initiation; never saved |
| 08 | valid native initiation; never saved |
| 09 | expiry; fresh confirmation required |
| 10 | retry from error; no implicit preparation |
| 11 | unavailable/disabled |
| 12 | cancelled request; no OS recall claim |
| 13 | pending native settlement quarantine |
| 14 | no-recall warning |
| 15 | deletion locked, scope limited |
| 16 | keyboard focus and actual disabled controls |
| 17 | status announcement and lang attributes |
| 18 | narrow layout/diacritics/zoom via DOM contract; real browser separately |
| 19 | native rejection; no fallback, generic handoff failure |
| 20 | AUTH_REQUIRED |
| 21 | RECOVERY_ACTIVE |
| 22 | EXPORT_BUSY |
| 23 | EXPORT_FAILED |
| 24 | SESSION_CHANGED |
| 25 | EXPORT_LIMIT |
| 26 | DOWNLOAD_FAILED |
| 27 | CLIENT_UNAVAILABLE |
| 28 | CONSENT_REQUIRED |

Additional PCL10-X-01..40 independent deterministic cases (40 planned; total 208 planned IDs). For every race assert same lease/deadline/capability identity except authorized invalidation, zero extra prepare/download/cancel/storage, exact current render and no stale publication. For denials assert no unauthorized data handoff.
| ID | Schedule / expected result |
|---|---|
| 01 | uppercase EN-US -> en |
| 02 | whitespace RO-ro -> ro consistently across approved UI/engine |
| 03 | it-IT -> it |
| 04 | de-DE -> de |
| 05 | fr-CA -> fr |
| 06 | es-MX -> es |
| 07 | unsupported authoritative xx with lower-priority ro -> en |
| 08 | missing provider, selector it -> it |
| 09 | missing selector, document lang de -> de |
| 10 | no provider/selector/lang -> en |
| 11 | non-callable provider or throwing getter -> safe fallback, no exception |
| 12 | hostile object with coercion hook -> reject without invoking hook |
| 13 | prototype-like locale / oversized input -> en |
| 14 | forged languagechange detail conflicts with current provider -> provider wins |
| 15 | unknown error code with synthetic secret -> generic localized text, no secret |
| 16 | inherited constructor/toString/__proto__ code -> generic, no invocation |
| 17 | failure with EXPORT_READY code -> generic failure, never ready |
| 18 | accessor-bearing result code/message -> reject without getter invocation |
| 19 | wrong type/empty code -> phase-specific generic |
| 20 | known error with raw message/stack containing synthetic marker -> trusted copy only |
| 21 | missing ordinary translation -> reviewed English + element lang=en |
| 22 | missing safety-critical translation -> complete English disabled safety view |
| 23 | mixed catalog/engine/UI version -> disabled, no downgrade |
| 24 | en confirm -> ro -> explicit current confirm; exactly one prepare |
| 25 | ro preparing -> it -> deferred success -> current it ready |
| 26 | it preparing -> de -> deferred rejection -> current de error |
| 27 | de ready -> fr -> same capability/deadline; no Blob rewrite |
| 28 | fr ready -> es while virtual deadline reached -> expired, click denied |
| 29 | es downloading -> en -> deferred native success -> current en initiated if still valid |
| 30 | native pending cancel then language switch -> quarantine persists |
| 31 | old render scheduled, rapid en/ro/it changes -> latest current locale only |
| 32 | duplicate languagechange/localizationready/selector events -> no repeated side effects or redundant status announcements |
| 33 | owner/session replacement during language render -> invalidation wins, no old UI |
| 34 | mount detach/remount plus old callback -> no stale DOM writes |
| 35 | replaced engine and late translation -> no old text or authorization |
| 36 | stale DOM confirm/download handler from previous render -> denied |
| 37 | hostile filename markup/invalid counts -> reject invalid shape; valid literal text never executes |
| 38 | Intl formatting throws -> safe exact byte/integer fallback; no authority change |
| 39 | language change with unsaved preferences -> no implicit preference write or deletion action |
| 40 | pagehide/pageshow with queued language render/native uncertainty -> no restoration, reverify/contain |

Additional implementation acceptance must cover every required PCL/PCET case, exact manifest schema (six locales x 18 UI-local semantic keys plus nine failure codes and EXPORT_READY), base dictionary key set and approved copy/placeholder equivalence. Matrix covers six-language scenarios but does not count every potential string/key pair as an executed test. Later harness must enumerate exact IDs, assert expected and actual, source/catalog hashes, pass/fail/skip/defer separately, zero required skipped, sanitized evidence, native-language review sign-off and separate accessibility/browser evidence. No tests created or executed now.

## 8. Acceptance gates and dependencies
| Gate | Independent evidence needed | Status |
|---|---|---|
| LOC-A | Canonical locale precedence/fallback and exact compatible manifest; X01–14,21–23 | OPEN |
| LOC-B | Strict phase/result/error allowlist, no disclosure; M19–28, X15–20,37–38 | OPEN |
| LOC-C | Six-language semantic equivalence, scope/consent/initiation truthfulness, reviewed copy; all M rows | OPEN |
| LOC-D | Async locale revision and stale-UI fencing, expiry and quarantine; X24–36,40 and applicable PCL | OPEN |
| LOC-E | Accessible names, live status, focus, touch, layout and actual browser/screen reader evidence; M16–18 | OPEN |
| LOC-F | Preferences/deletion lock preserved, no new persistence, compatible release, independent regression; X39–40 and applicable PCET/PCL | OPEN |

P6 remains 0/12 closed; lifecycle LC-A..F 0/6; E01..E10 0/10; deletion operational gates 0/22. LOC gates 0/6. Historical 46/46 candidate JS mock cases (28+18) at ac6f51a045d196a4ddc1e552d9e33c9c6befb68a not rerun. Actual Deno/native TextEncoder/original Blob mock compatibility OPEN; exact independent 1503 page ceiling OPEN (RB03 tests aggregate crossing earlier); real iOS Safari OPEN; Native Share Settlement Visibility OPEN (approved API does not expose actual native promise settlement; proposed quarantine unresolved). Resolve Deno and page-ceiling evidence or separately approved documented residual-risk disposition for page ceiling before migration, as previous contract specifies. Resolve actual native containment design before migration; no claim that Safari/OS closure follows logical cancellation. Historical DSMT/SDET 100/100, synthetic DERT49/49 at run 47668623565; MCP680 separate includes 120 historical not rerun. Historical cumulative875 not current execution. No CI claim, no production approval, no live schema/RLS/inventory/retention evidence. AD-GAP-02/03 remain open.
Stage 06.10.5 proposed version/cache synchronization plan must pin catalog/UI/engine compatibility and event contract; separate authorization required. No operational source change in this stage.

## 9. Change control
Expected 360 -> 361 blobs; only this Markdown file added. Verify pre/post complete recursive tree, every existing path/mode/type/blob SHA unchanged, exactly one addition, exact parent and file contents, and other branch heads unchanged. No active/candidate engine, Privacy Center, localization engine, index.html, preferences, tests or workflow modifications. No real tokens, live Supabase, deletion, workflow dispatch or deployment. Security Lock remains active in source; WAS deferred. Proposed locale normalization alignment, named manifest, explicit KiB/byte formatting and conservative safety-catalog fallback are design decisions requiring later implementation and validation approval.
