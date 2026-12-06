// WORKNELY MCP Runtime Security Contract V1.0.0
// Offline classification only. No authentication or dispatch authority.
import { resolveToolPolicy, getToolAuthorizationPolicies, AUTHORIZATION_POLICY } from "../mcp-auth-authorization/tool-authorization.ts";
import { GAP_IDS, getSafeProviderVerificationContractStatus } from "../mcp-provider-verification/provider-verification-contract.ts";
import type { WorknelyTool, WorknelyScope } from "../mcp-auth-foundation/auth-config.ts";

export const RUNTIME_AUTH_CONTRACT_VERSION = "1.0.0" as const;
export const RUNTIME_BASELINE_COMMIT = "f78319e46fa7b5be2f4880d069951de01d17cee9" as const;
export const RUNTIME_SECURITY_BASELINE = 520 as const;
export const RUNTIME_MODE = "OFFLINE_ONLY" as const;
export const RUNTIME_LIMITS = Object.freeze({ maxBodyBytes:16384, maxJsonDepth:16, maxJsonNodes:1024, bodyTimeoutMs:5000, maxToolNameLength:128 } as const);
export const RUNTIME_METHODS = Object.freeze(["initialize","notifications/initialized","ping","tools/list","tools/call"] as const);
export type RuntimeMethod = typeof RUNTIME_METHODS[number];
export const RUNTIME_ROUTE_CLASSES = Object.freeze(["PUBLIC_CANDIDATE","PROTECTED","UNKNOWN"] as const);
export type RuntimeRouteClass = typeof RUNTIME_ROUTE_CLASSES[number];
export const RUNTIME_REASONS = Object.freeze(["PUBLIC_REVIEW_REQUIRED","PROTECTED_EXECUTION_BLOCKED","INVALID_REQUEST","UNKNOWN_ROUTE","DEPENDENCY_INTEGRITY_FAILED","ASSESSMENT_FAILED"] as const);
export type RuntimeReason = typeof RUNTIME_REASONS[number];

const RESTRICTIONS = Object.freeze({
  authenticated:false, signatureVerified:false, tokenClaimsVerified:false,
  authorizationGranted:false, executionAllowed:false, protectedExecutionAllowed:false,
  publicExecutionAllowed:false, liveProviderVerified:false, providerCompatibilityConfirmed:false,
  compatibilityGapsResolved:0, runtimeAuthenticationIntegrated:false,
  protectedToolsEnabled:false, accountAccessEnabled:false, administrativeAccessEnabled:false,
  databaseAccessEnabled:false, tokenIssuanceEnabled:false, productionAuthorizationGranted:false,
  deploymentAuthorized:false
} as const);
export const RUNTIME_TRUST_POLICY = Object.freeze({
  denyByDefault:true, exactScopeMatching:true, canonicalParsingRequired:true,
  duplicateJsonKeysRejectedByFutureRouter:true, independentReviewRequired:true,
  liveProviderEvidenceRequired:true, callerSuppliedIdentityAllowed:false,
  callerSuppliedKeysAllowed:false, callerSuppliedApprovalAllowed:false,
  callerSuppliedAdapterAllowed:false, wildcardScopesAllowed:false,
  tokenPassthroughAllowed:false, providerNetworkAllowed:false,
  ...RESTRICTIONS
} as const);

const EXPECTED_TOOLS = Object.freeze([
  ["worknely_get_capabilities",null],
  ["worknely_ats_analysis","ats:analyze"],
  ["worknely_skill_gap","skills:analyze"],
  ["worknely_job_match","jobs:match"],
  ["worknely_resume_optimizer","resume:optimize"],
  ["worknely_interview_prep","interview:prepare"],
  ["worknely_cover_letter","coverletter:generate"],
  ["worknely_career_plan","career:plan"]
].map(row=>Object.freeze(row)));
function dependenciesIntact(): boolean {
  const policies=getToolAuthorizationPolicies();
  const evidence=getSafeProviderVerificationContractStatus();
  return Object.isFrozen(policies) && policies.length===8 &&
    EXPECTED_TOOLS.every(([tool,scope])=>{
      const p=resolveToolPolicy(tool);
      return p!==null && Object.isFrozen(p) && p.tool===tool &&
        p.requiredScope===scope && p.access===(scope===null?"public":"protected");
    }) && new Set(policies.map(p=>p.tool)).size===8 &&
    AUTHORIZATION_POLICY.denyByDefault===true &&
    AUTHORIZATION_POLICY.exactScopeMatching===true &&
    AUTHORIZATION_POLICY.productionAuthorizationGranted===false &&
    AUTHORIZATION_POLICY.protectedToolsEnabled===false &&
    Object.isFrozen(GAP_IDS) && GAP_IDS.length===8 &&
    GAP_IDS.every((id,i)=>id==="PROFILE-GAP-0"+(i+1)) &&
    evidence.liveProviderVerified===false &&
    evidence.compatibilityGapsResolved===0 &&
    evidence.productionAuthorizationGranted===false &&
    evidence.deploymentAuthorized===false;
}

// This is a bounded classification descriptor, NOT a parsed JSON-RPC envelope.
// The future router must independently enforce wire parsing, ID and notification semantics.
export interface RuntimeRouteRequest {
  readonly method: RuntimeMethod;
  readonly tool: string | null;
  readonly notification: boolean;
}
export interface RuntimeRouteDecision extends Readonly<typeof RESTRICTIONS> {
  readonly version: typeof RUNTIME_AUTH_CONTRACT_VERSION;
  readonly mode: typeof RUNTIME_MODE;
  readonly provenance: "INTERNAL_OFFLINE_CLASSIFIER";
  readonly route: RuntimeRouteClass;
  readonly reason: RuntimeReason;
  readonly method: RuntimeMethod | null;
  readonly tool: WorknelyTool | null;
  readonly requiredScope: WorknelyScope | null;
  readonly notification: boolean | null;
  readonly compatibilityGapCount: 8;
}
function decision(reason:RuntimeReason, route:RuntimeRouteClass="UNKNOWN",
  method:RuntimeMethod|null=null, tool:WorknelyTool|null=null,
  requiredScope:WorknelyScope|null=null, notification:boolean|null=null):RuntimeRouteDecision {
  return Object.freeze({version:RUNTIME_AUTH_CONTRACT_VERSION,mode:RUNTIME_MODE,
    provenance:"INTERNAL_OFFLINE_CLASSIFIER",route,reason,method,tool,requiredScope,
    notification,compatibilityGapCount:8,...RESTRICTIONS});
}
function snapshot(input:unknown): Record<string,unknown>|null {
  if(typeof input!=="object"||input===null) return null;
  const proto=Object.getPrototypeOf(input);
  if(proto!==Object.prototype&&proto!==null) return null;
  const keys=Reflect.ownKeys(input);
  if(keys.length!==3||!["method","tool","notification"].every(k=>keys.includes(k))) return null;
  const out:Record<string,unknown>=Object.create(null);
  for(const key of ["method","tool","notification"]){
    const d=Object.getOwnPropertyDescriptor(input,key);
    if(!d||!d.enumerable||!Object.hasOwn(d,"value")) return null;
    out[key]=d.value;
  }
  return out;
}
export function classifyRuntimeRoute(input:unknown):RuntimeRouteDecision {
  try {
    if(!dependenciesIntact()) return decision("DEPENDENCY_INTEGRITY_FAILED");
    const q=snapshot(input);
    if(!q||typeof q.method!=="string"||typeof q.notification!=="boolean") return decision("INVALID_REQUEST");
    if(!RUNTIME_METHODS.some(m=>m===q.method)) return decision("UNKNOWN_ROUTE");
    const method=q.method as RuntimeMethod;
    if(q.notification!==(method==="notifications/initialized")) return decision("INVALID_REQUEST");
    if(method==="tools/call"){
      const policy=resolveToolPolicy(q.tool);
      if(!policy) return decision("UNKNOWN_ROUTE");
      if(policy.access==="protected") return decision("PROTECTED_EXECUTION_BLOCKED","PROTECTED",method,policy.tool,policy.requiredScope,false);
      return decision("PUBLIC_REVIEW_REQUIRED","PUBLIC_CANDIDATE",method,policy.tool,null,false);
    }
    if(q.tool!==null) return decision("INVALID_REQUEST");
    return decision("PUBLIC_REVIEW_REQUIRED","PUBLIC_CANDIDATE",method,null,null,q.notification);
  } catch {
    return decision("ASSESSMENT_FAILED");
  }
}
export function getSafeRuntimeAuthContractStatus(){
  return Object.freeze({version:RUNTIME_AUTH_CONTRACT_VERSION,baselineCommit:RUNTIME_BASELINE_COMMIT,
    historicalSecurityBaseline:RUNTIME_SECURITY_BASELINE,mode:RUNTIME_MODE,
    compatibilityGapCount:8,contractImplemented:true,routerImplemented:false,
    adapterImplemented:false,harnessImplemented:false, ...RESTRICTIONS});
}
// No caller decision is accepted as evidence. Classification is never an execution grant.
// Proxy traps may execute in the caller's JS realm; exceptions are sanitized.
// No I/O, credential handling, runtime registration or deployment.
