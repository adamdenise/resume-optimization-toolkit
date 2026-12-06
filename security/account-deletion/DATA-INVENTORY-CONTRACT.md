# Worknely Data Ownership & Inventory Contract
Version 1.0.0 | Stage 02/10 | STATIC DOCUMENTARY CONTRACT
Parent: 316a54c707e557c141e3bb5b68a24faf276e79ee
Operational inventory complete: FALSE. Security Lock ACTIVE IN SOURCE. Production authorization NOT GRANTED. WAS DEFERRED.

## 01. Provenance and evidence classes
COMPLETION-PLAN.md at the parent commit was reread. Parent tree contains 343 blobs, not truncated. STATIC means a literal source contract or test expectation, not live schema evidence. PROPOSED means a future requirement. UNKNOWN means no sufficient evidence. No live access or tests. The four named application tables below are confirmed source references, not an exhaustive live catalog. No SQL schema/migration files identified in the parent tree. Selected relevant sources inspected, not every executable or vendored file.

## 02. Pinned source references
All paths at parent commit:
- COMPLETION-PLAN.md: security/account-deletion/COMPLETION-PLAN.md (a2855098d43a0ea45621924b693524f7b4848b6a)
- worknely-data-export.js (9c136b81b1b8d171c80b72ee1b2b0ca2a176f1df)
- worknely-save-account.js (8781607c9597d9c1bf8a04683365a61f982281db)
- dashboard.js (5805d8550b7be6c3f98396bfbcb07811cb70c896)
- worknely-template-persistence.js (1171448c0bef5067b7151ba3b97ce9a112259742)
- worknely-career-storage.js (420831af581be2ba73662c7a77b1e7a4ccedc44a)
- worknely-job-storage.js (c41d361c8c15ed5b2e41d1114a7ae42918a859ec)
- worknely-privacy-preferences.js (4c90520bb972043d18d8e3dc63ed9fb810c7077a)
- worknely-auth.js (35c0d6572475ecfbed6ede67e9b580b7bd6e6ad1)
- index.html (ff9f412683dfc5516bc2b85a2b97c5aa4a0dc24c)
- pricing.html (38b1d51a5432b4a26276694fbb75d6893ffd7b40)
- .github/workflows/worknely-cross-account-security.yml (cf7a8e6abc0aa248ea5ef7467593b916cba627a2)
- .github/workflows/browser-storage-inventory.yml (2a0cfa06906e00a62bd3e0691e2a97851f2a15b1)
- .github/workflows/browser-storage-runtime-validation.yml (2e88ba666b7df453a1266e5f9b560753d02eb9a8)
- .github/workflows/authenticated-storage-validation.yml (fb90e7f2690fc47e5cd7990e609ae5dd77d4dc9b)
- supabase/functions/worknely-delete-account/index.ts (fdbab580a755f868e7f504d27546ed53123530ad)

## 03. Application resource catalog
| ID | Table | Owner selector (STATIC) | Record selector | Proposed disposition |
|---|---|---|---|---|
| DI-01 | resumes | user_id | id | Erase owned rows and dependent design/content |
| DI-02 | career_analyses | user_id | id | Erase owned analyses |
| DI-03 | job_applications | user_id | id | Erase owned applications |
| DI-04 | privacy_preferences | user_id | user_id in source queries | Erase preferences unless documented lawful minimal consent evidence must be retained |
Actual PK, unique constraints, data types, FK, cascade, triggers, grants and RLS UNKNOWN for all four. Do not infer uniqueness from query selectors. All dispositions conditional on verified ownership, dependencies and retention policy.
Observed export columns (not full schema):
- resumes: id,user_id,title,content,created_at,updated_at,design.
- career_analyses: id,user_id,analysis_type,target_role,language,score,result,engine_version,created_at.
- job_applications: id,user_id,company,job_title,location,job_url,employment_type,work_mode,status,applied_at,interview_at,follow_up_at,notes,created_at,updated_at.
- privacy_preferences source fields: user_id,analytics_consent,personalization_consent,marketing_consent,consent_version,created_at,updated_at. Consent version 1.0; optional defaults false. Update excludes owner and timestamps and uses updated_at condition. No automatic consent activation or persistent browser storage claimed by engine.
AD-GAP-03 strengthened: preferences table explicitly referenced by source and cross-account workflow, absent from export allowlist. AD-GAP-02 version self-test remains open. Do not expand export automatically.

## 04. Auth and identity
DI-05 Auth identity: client signUp/signInWithPassword/getUser/signOut; verified identity must be derived server-side, never supplied by caller. Export profile fields id,email,created_at,updated_at,email_confirmed_at,last_sign_in_at only. Auth provider identities, metadata, MFA, recovery records and underlying Auth schema/relationships UNKNOWN. Proposed deletion via supported privileged server interface only after dependencies verified.
DI-06 Sessions and credentials: browser client persistSession=true and autoRefreshToken=true; locked backend both false. Workflow discovers localStorage keys matching /^sb-.+-auth-token$/ and checks logout removal/reload. This is a test expectation, not fresh runtime evidence. Never export tokens, passwords or credentials. Verify refresh revocation and denial of residual access tokens at every protected resource. Local logout alone insufficient.

## 05. Browser and local data
DI-07 Anonymous preference allowlist in runtime workflow: worknely.language, worknely.resume.template, worknely.resume.color. These are device/origin preferences, not proven account-owned records. Proposed preserve nonpersonal preferences unless user chooses reset; never clear another account's data indiscriminately.
DI-08 Authenticated browser storage: inspect localStorage, sessionStorage, IndexedDB, Cache Storage, cookies, in-memory state, object URLs and prepared exports. Workflow inventories names without printing values, tests session removal. Anonymous workflow expects empty sessionStorage/cookies/cache and no synthetic resume in local/session storage. Actual current runtime and all origins UNKNOWN. Proposed invalidate own session and in-memory data, revoke prepared export/object URLs, clear only verified account-specific keys, handle account switching and other tabs. Remote devices and downloaded files cannot be guaranteed erased by browser cleanup. No broad localStorage.clear() as an ownership mechanism.

## 06. Storage and external retention
DI-09 Supabase Storage: buckets, object paths, ownership fields, object references, versions and policies UNKNOWN. Do not infer absence from lack of inspected calls. Verify supported object deletion and dependencies before Auth removal; never delete arbitrary prefixes or manipulate metadata as substitute for object deletion.
DI-10 Logs, audit records, backups, replicas, caches: locations, retention, legal exceptions, access and restore procedures UNKNOWN. Proposed minimal audit, documented retention deadlines and restore suppression.
DI-11 External processors, email/marketing, billing/subscriptions: pricing source says no active paid subscriptions; this does not prove absence of provider records. Inventory processors, cancellation and retention obligations. Marketing planned, not proof of deployed data store.
DI-12 Other tables, views, functions, queues, derived analytics, shared resources and future modules: UNKNOWN; exhaustive catalog required. Shared data needs explicit ownership/disposition rules. No blind cascade.

## 07. Relationships and dependency contract
STATIC logical relationship: application user_id is populated/filtered from authenticated user context; record id used for resumes, analyses and applications; preferences queries use user_id. Dashboard/template persistence share resumes. Export reads the first three tables independently, not atomically. No physical FK or cascade verified. Proposed inventory record requires resource ID, source evidence, schema-qualified name, owner selector, owner verification, PK/unique constraints, inbound/outbound dependencies, triggers, RLS/grants, disposition, retention justification/deadline, execution adapter, verification method and evidence status. Dependency graph must be verified before ordering; reject cycles/unknown edges until resolved. Never accept arbitrary table or owner from caller.

## 08. Live evidence gates (future separate authorization)
L01 exhaustive schema/catalog, tables/views/functions and ownership mapping; L02 PK/FK/unique/cascade/triggers and dependencies; L03 RLS and grants for every role and operation; L04 Auth identity/session lifecycle and residual JWT enforcement; L05 Storage buckets/objects/ownership; L06 browser runtime inventory across supported origins and account switches; L07 processors/billing/logs/backups and approved retention; L08 verified write barrier and durable reconciliation; L09 foreign fixture preservation and own-data absence; L10 independent review and explicit release approval. All OPEN. Collect sanitized schema/evidence, not real user rows or credentials. Unknown ownership, dependencies or retention blocks activation. Stage 01 G01–G12 remain mandatory and unverified.

## 09. Verification and disposition rules
Proposed executor must consume a closed, versioned inventory approved server-side. No dynamic arbitrary table names, caller-selected target, unverified cascade or success inferred from empty response. Verify owned records absent or lawfully retained under explicit policy; compare foreign fixtures unchanged; reconcile ambiguous outcomes; maintain access barrier. Auth/Storage/database operations are not assumed atomic. Export optional and not prerequisite. Future synthetic tests cover unknown resources, forged owner, duplicate selectors, shared data, retention exceptions, dependency cycles, partial failures, account switches and incomplete verification. No tests executed here. No live gates closed.

## 10. Change control
Only DATA-INVENTORY-CONTRACT.md added; expected 344 blobs, preserve all 343 parent blobs and other branch heads. No operational code edits, no Supabase access or changes, no real tokens, no deletion, no deployment. Security Lock constants remain unchanged. MCP 680 cumulative controls (560 previously executed +120 historical not rerun) preserved separately; no new test count. WAS deferred. Stage 02 documentary completion does not mean complete operational inventory. Stage 03 may define offline security contract, but production remains blocked.
