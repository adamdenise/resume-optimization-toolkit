// WORKNELY MCP Isolated Integration Harness V1.0.0
// Offline simulation only. No HTTP listener, SDK registration or dispatch.
import {getSafeRuntimeAuthContractStatus,RUNTIME_LIMITS} from "./runtime-auth-contract.ts";
import {routeRuntimeRequest,ROUTER_REASONS} from "./runtime-auth-router.ts";
import {evaluateSyntheticRuntimeAuthentication,getSafeRuntimeAuthAdapterStatus,SYNTHETIC_SCENARIOS,ADAPTER_REASONS} from "./runtime-auth-adapter.ts";
import type {RouterReason} from "./runtime-auth-router.ts";

export const RUNTIME_INTEGRATION_HARNESS_VERSION="1.0.0" as const;
export const HARNESS_REASONS=Object.freeze(["INVALID_INPUT","INVALID_SCENARIO","ROUTE_REJECTED","PUBLIC_REVIEW_REQUIRED","PROTECTED_EXECUTION_BLOCKED","DEPENDENCY_REJECTED","HARNESS_FAILED"] as const);
type Reason=typeof HARNESS_REASONS[number];
type AdapterReason=typeof ADAPTER_REASONS[number];
const DENIED=Object.freeze({authenticated:false,signatureVerified:false,tokenClaimsVerified:false,authorizationGranted:false,executionAllowed:false,protectedExecutionAllowed:false,publicExecutionAllowed:false,liveProviderVerified:false,providerCompatibilityConfirmed:false,compatibilityGapsResolved:0,runtimeAuthenticationIntegrated:false,protectedToolsEnabled:false,accountAccessEnabled:false,administrativeAccessEnabled:false,databaseAccessEnabled:false,tokenIssuanceEnabled:false,productionAuthorizationGranted:false,deploymentAuthorized:false} as const);
const ZERO=Object.freeze({protectedHandlerInvocations:0,publicHandlerInvocations:0,providerNetworkRequests:0,dispatchAttempts:0} as const);
const SAFE=getSafeRuntimeAuthAdapterStatus();
type SimulatedError=Readonly<{jsonrpc:"2.0";id:null;error:Readonly<{code:number;message:string}>}>;
function errorFor(reason:Reason):SimulatedError {
  const code=reason==="INVALID_INPUT"||reason==="INVALID_SCENARIO"||reason==="ROUTE_REJECTED"?-32600:reason==="DEPENDENCY_REJECTED"||reason==="HARNESS_FAILED"?-32603:-32000;
  const message=code===-32600?"Invalid request":code===-32603?"Internal error":"Execution unavailable";
  return Object.freeze({jsonrpc:"2.0",id:null,error:Object.freeze({code,message})});
}
function report(reason:Reason,routerReason:RouterReason|null=null,adapterReason:AdapterReason|null=null,silent=false,checked=false,satisfied=false){
  return Object.freeze({version:RUNTIME_INTEGRATION_HARNESS_VERSION,mode:"OFFLINE_ONLY" as const,provenance:"INTERNAL_OFFLINE_HARNESS" as const,
    reason,routerReason,adapterReason,responseMode:silent?"NO_JSON_RPC_RESPONSE" as const:"SANITIZED_ERROR" as const,
    simulatedResponse:silent?null:errorFor(reason),syntheticAuthenticationPassed:checked,syntheticPolicySatisfied:satisfied,
    compatibilityGapCount:8,...DENIED,...ZERO});
}
function dependenciesIntact(){
  const c=getSafeRuntimeAuthContractStatus(),a=getSafeRuntimeAuthAdapterStatus();
  return Object.isFrozen(c)&&Object.isFrozen(a)&&c.version==="1.0.0"&&a.version==="1.0.0"&&
    c.mode==="OFFLINE_ONLY"&&a.mode==="OFFLINE_ONLY"&&c.contractImplemented===true&&a.routerImplemented===true&&a.adapterImplemented===true&&
    a.syntheticOnly===true&&a.externalCredentialsAccepted===false&&a.providerNetworkAllowed===false&&a.dispatchImplemented===false&&
    c.compatibilityGapCount===8&&a.compatibilityGapCount===8&&Object.entries(DENIED).every(([k,v])=>Reflect.get(c,k)===v&&Reflect.get(a,k)===v);
}
// Own a private bounded snapshot before routing. No caller-supplied object is
// used as an identity, decision, callback, transport, or approval.
function snapshot(input:unknown):Uint8Array|null {
  if(!(input instanceof Uint8Array)||Object.getPrototypeOf(input)!==Uint8Array.prototype)return null;
  const proto=Object.getPrototypeOf(Uint8Array.prototype);
  const length=Object.getOwnPropertyDescriptor(proto,"byteLength")!.get!.call(input) as number;
  const buffer=Object.getOwnPropertyDescriptor(proto,"buffer")!.get!.call(input);
  if(!(buffer instanceof ArrayBuffer)||Object.getPrototypeOf(buffer)!==ArrayBuffer.prototype||length>RUNTIME_LIMITS.maxBodyBytes)return null;
  const bytes=new Uint8Array(length);
  Uint8Array.prototype.set.call(bytes,input);
  return bytes;
}
export async function simulateRuntimeIntegration(input:unknown,scenario:unknown="VALID"){
  let silent=false;
  try {
    const bytes=snapshot(input);
    if(!bytes)return report("INVALID_INPUT");
    const route=routeRuntimeRequest(bytes);
    silent=route.responseMode==="NO_JSON_RPC_RESPONSE";
    if(!dependenciesIntact()||!Object.isFrozen(route)||!ROUTER_REASONS.includes(route.reason)||
      route.executionAllowed!==false||route.publicExecutionAllowed!==false||route.protectedExecutionAllowed!==false||
      route.authenticated!==false||route.authorizationGranted!==false||route.liveProviderVerified!==false||
      route.compatibilityGapsResolved!==0||route.productionAuthorizationGranted!==false||route.deploymentAuthorized!==false)
      return report("DEPENDENCY_REJECTED",null,null,silent);
    if(!SYNTHETIC_SCENARIOS.some(s=>s===scenario))return report("INVALID_SCENARIO",route.reason,null,silent);
    const d=route.classification;
    if(route.reason!=="PUBLIC_REVIEW_REQUIRED"&&route.reason!=="PROTECTED_EXECUTION_BLOCKED")
      return report("ROUTE_REJECTED",route.reason,null,silent);
    if(!d||!Object.isFrozen(d)||d.provenance!=="INTERNAL_OFFLINE_CLASSIFIER"||
      Object.entries(DENIED).some(([k,v])=>Reflect.get(d,k)!==v))
      return report("DEPENDENCY_REJECTED",route.reason,null,silent);
    if(route.reason==="PUBLIC_REVIEW_REQUIRED"){
      if(d.route!=="PUBLIC_CANDIDATE"||d.notification!==silent)return report("DEPENDENCY_REJECTED",route.reason,null,silent);
      return report("PUBLIC_REVIEW_REQUIRED",route.reason,null,silent);
    }
    if(silent||d.route!=="PROTECTED"||d.notification!==false||!d.tool||!d.requiredScope)
      return report("DEPENDENCY_REJECTED",route.reason,null,silent);
    // Adapter independently reclassifies the SAME private bytes; no SDK parses
    // or dispatches either representation. This is not a production parse-once API.
    const a=await evaluateSyntheticRuntimeAuthentication(bytes,scenario);
    if(!Object.isFrozen(a)||a.provenance!=="INTERNAL_SYNTHETIC_ADAPTER"||a.mode!=="OFFLINE_ONLY"||
      a.version!=="1.0.0"||a.compatibilityGapCount!==8||!ADAPTER_REASONS.includes(a.reason)||
      Object.entries(DENIED).some(([k,v])=>Reflect.get(a,k)!==v))
      return report("DEPENDENCY_REJECTED",route.reason,null,silent);
    const positive=a.reason==="SYNTHETIC_POLICY_SATISFIED";
    const checked=positive||a.reason==="SYNTHETIC_SCOPE_REJECTED";
    if(a.syntheticPolicySatisfied!==positive||a.syntheticAuthenticationPassed!==checked||
      a.reason==="PUBLIC_REVIEW_REQUIRED"||a.reason==="ROUTE_REJECTED"||a.reason==="INVALID_SCENARIO")
      return report("DEPENDENCY_REJECTED",route.reason,null,silent);
    if(a.reason==="ADAPTER_FAILED"||a.reason==="SYNTHETIC_DEPENDENCY_UNAVAILABLE")
      return report("DEPENDENCY_REJECTED",route.reason,a.reason,silent);
    return report("PROTECTED_EXECUTION_BLOCKED",route.reason,a.reason,silent,checked,positive);
  }catch{return report("HARNESS_FAILED",null,null,silent);}
}
export function getSafeRuntimeIntegrationHarnessStatus(){
  return Object.freeze({...SAFE,...DENIED,...ZERO,version:RUNTIME_INTEGRATION_HARNESS_VERSION,
    harnessImplemented:true,simulatedResponseOnly:true,operationalRegistrationImplemented:false,dispatchImplemented:false});
}
// Null IDs deliberately avoid echoing caller data; simulated errors are NOT
// production JSON-RPC responses. Notification suppression follows the router.
// Counters describe the absence of dispatch/network paths, not instrumentation
// of an operational server. No handlers, live credentials or provider access.
