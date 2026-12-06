# WORKNELY MCP — LIVE PROVIDER FEASIBILITY ASSESSMENT
Version: 1.0.0
Date: 2026-12-06
Status: DOCUMENTARY ASSESSMENT COMPLETE — LIVE COMPATIBILITY NOT CONFIRMED
Production authorization: NOT GRANTED
Deployment: DISABLED

## 01. Scope and provenance
Validated implementation: fb1972292ed4a55ff743818760d205197e34551a.
Evidence parent: 331f694c61aed80bd637be796a28f31832ffb0ec.
Evidence: security/mcp-runtime-auth/SECURITY-GATE.md; run 47663946735, job 146127574946.
560 tests passed in the recorded offline run (400 regression + 160 runtime); 120 historical controls not rerun; cumulative accounting 680. No tests rerun for this report. All eight live gaps remain OPEN. This report preserves the preceding documentary assessment, not live project observations.

## 02. Sources and standards
Official references used in the preceding assessment:
- [Supabase OAuth server](https://supabase.com/docs/guides/auth/oauth-server)
- [Supabase MCP authentication](https://supabase.com/docs/guides/auth/oauth-server/mcp-authentication)
- [Token security and RLS](https://supabase.com/docs/guides/auth/oauth-server/token-security)
- [JWT claims](https://supabase.com/docs/guides/auth/jwt-fields)
- [Custom access token hook](https://supabase.com/docs/guides/auth/auth-hooks/custom-access-token-hook)
- [JWT signing keys](https://supabase.com/docs/guides/auth/signing-keys)
- [Sessions](https://supabase.com/docs/guides/auth/sessions)
- [OAuth 2.1 draft](https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/)
- [RFC 9068](https://datatracker.ietf.org/doc/html/rfc9068)
- [RFC 8707](https://datatracker.ietf.org/doc/html/rfc8707)
- [RFC 9728](https://datatracker.ietf.org/doc/html/rfc9728)
- [RFC 8414](https://datatracker.ietf.org/doc/html/rfc8414)
- [RFC 7591](https://datatracker.ietf.org/doc/html/rfc7591)
- [MCP Authorization 2025-11-25](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization)

OAuth 2.1 support does not imply RFC 9068 token profile compliance. MCP revision 2025-11-25 references OAuth 2.1 draft-13, requires protected resource metadata and authorization server discovery, supports preregistration, recommends client ID metadata documents and optionally dynamic registration. Resource indicators and audience validation are required for the MCP flow; token passthrough is prohibited. Worknely adds stricter JWT profile and exact scope requirements. Supabase documents authorization code with PKCE, client registration, consent and JWT access tokens. The token security and MCP authorization pages were reopened for this documentation step; the RFC editor endpoint for RFC 9068 was unavailable on this recheck. Other references preserve the preceding research; they were not all independently reopened in this documentation step. The preceding assessment also reported the changelog index unavailable.

## 03. Validated contract
Sources at validated implementation commit: security/mcp-auth-foundation/auth-config.ts, security/mcp-provider-profile/provider-token-profile.ts, security/mcp-provider-verification/LIVE-VERIFICATION-PLAN.md, security/mcp-runtime-auth/RUNTIME-INTEGRATION-PLAN.md. Preserve exact issuer, resource audience, pinned JWKS, ES256/P-256, explicit at+jwt or application/at+jwt, iss/aud/sub/client_id/jti/iat/exp/scope, authenticated role, nonanonymous status and session evidence. Client allowlist up to 16 UUIDs. Lifetime <=3600 seconds, tolerance 0–60 seconds (default 30). No generic JWT type, symmetric algorithms, default audience, wildcard scopes, role bypass, user_metadata authority or token passthrough.

## 04. Eight-gap matrix
| Gap | Documentary classification | Required acceptance evidence |
|---|---|---|
| PROFILE-GAP-01 | Default audience mismatch: authenticated instead of exact MCP resource. Hook customization documented, RFC 8707 binding not established. | Resource parameter honored during authorization, token exchange and refresh; reject wrong/default/ambiguous audience; isolate ordinary app tokens. |
| PROFILE-GAP-02 | Header typ control unconfirmed; payload hook is not header control. | Signed at+jwt or application/at+jwt, verified access-token provenance, reject ID/generic tokens. |
| PROFILE-GAP-03 | jti optional in documented profile; customization candidate. | Server-generated unique valid jti at issuance and refresh; reject absent/malformed; assess replay separately. |
| PROFILE-GAP-04 | Documented OIDC scopes do not establish custom tool grants. | Exact approved scopes requested, consented, issued, narrowed and revoked; reject unknown/wildcard/missing scope and role bypass. |
| PROFILE-GAP-05 | Asymmetric signing feasible documentarily. | ES256/P-256, pinned trusted JWKS, rotation, reject wrong curve/unknown kid/invalid signature and untrusted URLs. |
| PROFILE-GAP-06 | OAuth registration and client_id documented. | Approved UUID client registration, redirect URI and PKCE checks, foreign client rejection, independent allowlist review; client interoperability. |
| PROFILE-GAP-07 | Identity and session claims documented; policy needed. | Verified sub/session_id, role authenticated, is_anonymous false; reject anonymous/wrong role; ownership checks and no user_metadata authority. |
| PROFILE-GAP-08 | Lifetime configuration feasible documentarily. | Verified iat/exp/nbf when present, reject expired/future/excessive lifetime, refresh behavior and bounded clock tolerance. |

Classification: two documented default/profile mismatches (01,04), two uncertain/customization candidates (02,03), four documentarily feasible (05–08). These are analytical classifications, not proven impossibility or live resolution. All eight OPEN, 0/8 resolved. A hook can customize aud by client and add claims, but must not fabricate grants or substitute for resource binding. A jti is not replay prevention by itself.

## 05. Exact tool permissions
| Tool | Scope |
|---|---|
| worknely_ats_analysis | ats:analyze |
| worknely_skill_gap | skills:analyze |
| worknely_job_match | jobs:match |
| worknely_resume_optimizer | resume:optimize |
| worknely_interview_prep | interview:prepare |
| worknely_cover_letter | coverletter:generate |
| worknely_career_plan | career:plan |

## 06. Architecture alternatives
| Option | Design | Benefits | Constraints |
|---|---|---|---|
| A | Direct Supabase OAuth issuer | Lowest integration complexity; existing anchors | Default audience and scope mismatch; typ and jti unresolved |
| B | Supabase OAuth plus custom access token hook | Client-specific payload customization | Header control and resource/grant lifecycle not established; risk to normal sessions |
| C | Mature dedicated authorization server, Supabase identity/data layer | Potential resource-bound JWT and custom grants | Product-specific capability, cost, identity federation, new issuer/JWKS and audit required |
| D | Worknely authorization broker | Maximum policy flexibility | Highest implementation and operational burden: consent, grants, keys, revocation, OAuth security; avoid bespoke OAuth if mature solution available |

A/B low-to-medium complexity; C high; D very high. Costs are qualitative and unverified. No provider product selected. A/B cannot be approved until all gaps independently satisfied. C/D require a separately versioned trust profile and regression; never silently accept a second issuer or weaken current validation.

## 07. Risks and controls
- Token passthrough/confused deputy: exact audience and client/grant binding; separate downstream credentials and authorization.
- Cross-user data access: ownership and RLS, least privilege; no routine service_role bypass.
- Revocation/replay: explicit session and grant revocation semantics; short token lifetime, separately reviewed replay mitigation.
- Client abuse: approved registration, exact redirect URIs, PKCE, consent, rate limiting; assess client ID metadata documents and SSRF defenses.
- Credential leakage: minimize claims, redact logs, isolate test identities, no raw tokens in evidence.
- Parser disagreement: canonical parsing and consistent dispatch semantics; no external authority.
- Edge gateway: independently verify metadata GET routes, bearer handling, 401/403 challenges and gateway compatibility.
- Supply chain: immutable action pins and dependency integrity review; prior warnings and artifact limitations remain recorded in SECURITY-GATE.md.

## 08. Recommendation and decision gate
Investigate native Supabase feasibility first; if any mandatory requirement cannot be satisfied, evaluate mature dedicated authorization servers before bespoke issuance. Preserve Supabase user authentication/data layer where appropriate. Proposed initial MCP lifetime 600–900 seconds subject to client refresh tests, not a contract change. Do not select architecture until evidence and cost review. Reuse existing validators/router/policies where applicable; new trust anchors require explicit approval and regression. No production authorization from documentary or synthetic evidence.

## 09. Future evidence plan
Separately approve an isolated nonproduction environment, test clients/users, least privilege, retention and revocation. Test positive and negative cases for every gap including refresh, rotation, cross-client/resource isolation and failures. Collect sanitized evidence with provenance and independent review, not caller assertions. Verify discovery, consent, PKCE, registration, resource binding and scope challenges end-to-end. Stop on incompatibility. Then separately approve operational integration, seven protected tools, independent security review and controlled release.

## 10. Limitations and change control
Public documentation is not actual project configuration. Missing documentation is not proof of impossibility. No live provider requests, real tokens, Supabase modifications, operational server changes, merges or deployment authorized. No new tests executed. Preserve all 388 parent blobs; only this report added (expected 389); post-commit integrity checked externally. Direct compatibility NOT CONFIRMED; architecture decision PENDING; live gaps 0/8; runtime integration FALSE; protected tools disabled; production authorization NOT GRANTED; deployment DISABLED.
