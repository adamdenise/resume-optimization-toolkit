# ADR-WORKNELY-MCP-001 — Authorization Architecture Decision
Version: 1.0.0
Date: 2026-12-06
Status: CONDITIONAL — OWNER PREFERENCE RECORDED — IMPLEMENTATION DEFERRED

## 1. Provenance and scope
Parent: d217afdf00c59c2717e791feb5f2e611f4d443c3; FEASIBILITY-ASSESSMENT.md at that exact commit was reread. Validated implementation fb1972292ed4a55ff743818760d205197e34551a; 560 offline tests passed (400 regression + 160 runtime), 120 historical controls not rerun, cumulative accounting 680. Eight live gaps remain open. No new tests or live verification.

## 2. Alternatives
| Option | Architecture | Benefit | Limitation |
|---|---|---|---|
| A | Direct Supabase OAuth | Existing anchors, low complexity | Default audience and scope mismatch; typ and jti uncertain |
| B | Supabase with custom access token hook | Payload customization | Header control and resource/grant lifecycle unconfirmed; ordinary session/RLS impact |
| C | Dedicated authorization server with Supabase identity/data | Separate issuer and resource server | New trust profile, federation, operational cost and audit |
| D | Worknely authorization broker | Own delegated grants and issuance | Highest protocol, key, consent and revocation burden |

Original C considered mature third-party products. Owner subsequently requested C be developed internally as Worknely Native Authorization Server (WAS), without external OAuth subscriptions, after existing modules are completed. Revised C retains dedicated issuer separation but inherits D's implementation risks. External candidates below are benchmarks, not procurement recommendations. No bespoke cryptographic primitives; use reviewed standard libraries.

## 3. Mandatory acceptance and rejection gates
| ID | Mandatory evidence |
|---|---|
| ADR-G01 | Exact resource audience and RFC 8707 binding at authorization, exchange and refresh |
| ADR-G02 | Signed at+jwt or application/at+jwt; access-token provenance, reject ID/generic tokens |
| ADR-G03 | Valid unique server-generated jti at issuance; replay separately assessed |
| ADR-G04 | Exact seven tool scopes, consented grants, narrowing and revocation; no wildcard |
| ADR-G05 | ES256/P-256, pinned trusted JWKS, rotation, reject invalid keys/signatures |
| ADR-G06 | Approved UUID client IDs, allowlist max 16, exact redirects and client interoperability |
| ADR-G07 | Verified sub/session, authenticated role, nonanonymous identity; no user_metadata authority |
| ADR-G08 | Lifetime <=3600 seconds, iat/exp and nbf when present, tolerance 0–60 seconds |
| ADR-G09 | Authorization code with PKCE S256, single-use codes, CSRF and mix-up defenses |
| ADR-G10 | MCP discovery, RFC 9728 and RFC 8414 metadata, correct challenges and registration interoperability |
| ADR-G11 | Cross-user isolation, ownership, RLS and separate downstream authorization |
| ADR-G12 | Revocation, session lifecycle, key rotation and refresh replay handling |
| ADR-G13 | No token passthrough, privilege escalation or caller-supplied authority |
| ADR-G14 | Fail-closed behavior, regression and independent review |

Reject production integration if any gate fails or lacks sufficient evidence. First eight correspond to existing gaps; six additional selection criteria are proposed, not executed tests. UUID allowlist may conflict with URL-based client IDs; no silent relaxation, assess preregistration and actual client interoperability.

## 4. External benchmarks
| Candidate | Documentary findings | Cost assumption | Status |
|---|---|---|---|
| Keycloak | OAuth/PKCE; RFC 8707 and MCP 2025-11-25 support experimental; exact JWT profile unconfirmed | Open-source license cost zero, hosting/maintenance extra | Research only |
| Auth0 | Prior assessment documents RFC 9068, jti/client_id and MCP resource support; ES256, UUID and identity profile unconfirmed | Prior advertised free tier up to 25,000 external MAU; feature limits unverified | Research only |
| Ory Hydra | Prior assessment: OSS 26.2.0 lacks resource indicators; commercial OEL 26.4.7 supports them; exact profile unconfirmed | Prior developer tier free/nonproduction; production USD 770/year quoted previously, not current quote | Research only |
| ZITADEL | DCR guide documents resource parameter ignored in authorization code flow and shared audience; ES256 documented previously | Pricing not established | Documented DCR configuration fails G01 |

No candidate passes all gates. Keycloak and ZITADEL documentation rechecked for this record; Auth0 and Ory findings/prices carried forward from prior assessment, not independently refreshed. Missing documentation is not proof of impossibility.

## 5. Official references
- https://www.keycloak.org/securing-apps/mcp-authz-server
- https://zitadel.com/docs/guides/integrate/dynamic-client-registration
- https://auth0.com/docs/secure/tokens/access-tokens/access-token-profiles
- https://auth0.com/pricing
- https://www.ory.sh/docs/hydra/
- https://www.ory.sh/pricing
- https://supabase.com/docs/guides/auth/oauth-server
- https://supabase.com/docs/guides/auth/auth-hooks/custom-access-token-hook
- https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization
- https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/
- https://datatracker.ietf.org/doc/html/rfc9068
- https://datatracker.ietf.org/doc/html/rfc8707
- https://datatracker.ietf.org/doc/html/rfc9700
- https://datatracker.ietf.org/doc/html/rfc9728
- https://datatracker.ietf.org/doc/html/rfc8414
- https://datatracker.ietf.org/doc/html/rfc7636
References other than the two rechecked guides are reference entry points from prior research or standards references, not claims of fresh verification. Contract remains pinned to MCP 2025-11-25; newer revisions require separate review.

## 6. Costs and TCO
A/B potentially zero incremental cash cost within existing plan limits, not guaranteed. C external managed costs depend on plan; self-hosting illustrative EUR 8/month plus 3 hours/month at EUR 20/hour = EUR 68/month or EUR 816/year economic cost. Excludes initial development, audit, incidents, backups and domain. WAS targets zero external OAuth subscription and zero incremental development cash cost using existing GitHub/Deno/Supabase limits; production hosting, durable transactional state, secure key custody, availability and audit may cost money. No guarantee of zero production cost. Proposed post-security commercial weights: TCO 30%, maintenance 25%, reuse 20%, scalability 15%, portability 10%; no scored ranking without evidence.

## 7. Risk register
Critical: wrong audience/confused deputy, unauthorized grants, key compromise, cross-user access, incorrect identity linking. Controls: exact resource/grant binding, protected signing keys, rotation, issuer+subject mapping (never email alone), ownership/RLS. High: replay, code races, refresh reuse, CSRF, mix-up, SSRF in client metadata, redirect abuse, provider outages, parser disagreement, supply chain. Controls: atomic single-use code consumption, PKCE, bounded lifetimes, reviewed refresh rotation/revocation, exact redirects, bounded metadata retrieval, fail-closed JWKS, canonical parsing, dependency pins. Medium: free-tier exhaustion and operational burden. Monitor costs and quotas; stop rather than weaken policy. Independent review required before production.

## 8. Trust anchors and reuse
A/B preserve existing issuer/resource/JWKS anchors subject to evidence. C/D require explicit new versioned issuer and pinned JWKS profile; no generic multi-issuer fallback. Resource URI remains exact unless separately approved. Reevaluate auth-config.ts, auth metadata, jwt-validator.ts, jwks-provider.ts, provider-token-profile.ts, tool-authorization.ts, runtime-auth-router.ts, runtime-auth-adapter.ts and runtime-integration-harness.ts. Reuse strict parsing, routing, exact scopes, isolation, sanitized errors and fail-closed logic where applicable. Cryptographic validation reuse conditional on new profile. Rerun all 560 executable tests and add provider-specific tests; 120 historical controls remain historical until rerun. No numeric reuse percentage claimed. Existing 680 baseline is historical evidence, not proof of WAS security.

## 9. Conditional decision and sequencing
Original assessment favored A/B first and mature C fallback, D deferred. Owner preference supersedes external procurement recommendation: preserve Supabase identity/data, investigate existing modules without policy relaxation, defer WAS blueprint until current started modules are complete. Revised C is internally owned dedicated issuer, not an approved production implementation. No purchase or external provider selection. Future blueprint must cover OAuth/PKCE, registry, consent/grants, token issuance, JWKS/key rotation, sessions/refresh, revocation, identity bridge and sanitized audit. Establish threat model, durable atomic storage, secure key custody and cost feasibility before coding. If any mandatory gate or budget constraint cannot be satisfied, stop/reassess; do not weaken security. Separate isolated verification and independent review, then separate production approval. Main application launch should not depend unnecessarily on WAS.

## 10. Change control and limitations
Documentary decision only. No live tokens, provider project access, Supabase changes, operational server changes, deployment or new tests. Preserve 389 parent blobs; only this ADR added, expected 390. Architecture decision conditional; WAS deferred; live gaps 0/8; runtime authentication integrated FALSE; protected tools disabled; production authorization NOT GRANTED; deployment DISABLED.
