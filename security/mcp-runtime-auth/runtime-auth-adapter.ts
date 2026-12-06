// WORKNELY MCP Runtime Authentication Adapter V1.0.0
// Synthetic self-check only; never accepts external credentials or authority.
import {routeRuntimeRequest,getSafeRuntimeAuthRouterStatus} from "./runtime-auth-router.ts";
import {AUTH_ENV,TRUST_ANCHORS,PLANNED_SCOPES,loadAuthConfig} from "../mcp-auth-foundation/auth-config.ts";
import {encodeBase64Url,validateJwt} from "../mcp-auth-jwt/jwt-validator.ts";
import {createToolAuthorizationEngine} from "../mcp-auth-authorization/tool-authorization.ts";
import type {JwksFetch} from "../mcp-auth-jwt/jwks-provider.ts";
export const RUNTIME_AUTH_ADAPTER_VERSION="1.0.0" as const;
export const SYNTHETIC_SCENARIOS=Object.freeze(["VALID","MISSING","MALFORMED","WRONG_SIGNATURE","WRONG_AUDIENCE","WRONG_CLIENT","WRONG_SCOPE","EXPIRED","WRONG_ROLE","ANONYMOUS","WRONG_TYPE","MISSING_JTI","JWKS_UNAVAILABLE"] as const);
export type SyntheticScenario=typeof SYNTHETIC_SCENARIOS[number];
export const ADAPTER_REASONS=Object.freeze(["INVALID_SCENARIO","ROUTE_REJECTED","PUBLIC_REVIEW_REQUIRED","SYNTHETIC_POLICY_SATISFIED","SYNTHETIC_AUTHENTICATION_REJECTED","SYNTHETIC_SCOPE_REJECTED","SYNTHETIC_PROVIDER_ROLE_REJECTED","SYNTHETIC_DEPENDENCY_UNAVAILABLE","ADAPTER_FAILED"] as const);
type Reason=typeof ADAPTER_REASONS[number];
const SAFE=getSafeRuntimeAuthRouterStatus();
const DENIED=Object.freeze({authenticated:false,signatureVerified:false,tokenClaimsVerified:false,authorizationGranted:false,executionAllowed:false,protectedExecutionAllowed:false,publicExecutionAllowed:false,liveProviderVerified:false,providerCompatibilityConfirmed:false,compatibilityGapsResolved:0,runtimeAuthenticationIntegrated:false,protectedToolsEnabled:false,accountAccessEnabled:false,administrativeAccessEnabled:false,databaseAccessEnabled:false,tokenIssuanceEnabled:false,productionAuthorizationGranted:false,deploymentAuthorized:false} as const);
function report(reason:Reason,checked=false,satisfied=false){
  return Object.freeze({version:RUNTIME_AUTH_ADAPTER_VERSION,mode:"OFFLINE_ONLY" as const,provenance:"INTERNAL_SYNTHETIC_ADAPTER" as const,reason,syntheticAuthenticationPassed:checked,syntheticPolicySatisfied:satisfied,compatibilityGapCount:8,...DENIED});
}
const CLIENT="11111111-1111-4111-8111-111111111111";
const FOREIGN="22222222-2222-4222-8222-222222222222";
const SESSION="33333333-3333-4333-8333-333333333333";
const KID="runtime-synthetic-key";
const encode=(v:unknown)=>encodeBase64Url(new TextEncoder().encode(JSON.stringify(v)));
function configuration(){
  const v:Record<string,string>={
    [AUTH_ENV.mode]:"configured",[AUTH_ENV.issuer]:TRUST_ANCHORS.issuer,
    [AUTH_ENV.resource]:TRUST_ANCHORS.resource,[AUTH_ENV.audience]:TRUST_ANCHORS.resource,
    [AUTH_ENV.algorithm]:"ES256",[AUTH_ENV.clientIds]:CLIENT,[AUTH_ENV.scopes]:PLANNED_SCOPES.join(","),
    [AUTH_ENV.clockTolerance]:"0",[AUTH_ENV.maxTokenBytes]:"8192",[AUTH_ENV.maxTokenLifetime]:"3600",
    [AUTH_ENV.jwksTimeout]:"3000",[AUTH_ENV.jwksCacheTtl]:"300"
  };
  return loadAuthConfig(k=>Object.hasOwn(v,k)?v[k]:undefined);
}
// Only raw request bytes and a closed synthetic scenario selector are accepted.
// No caller token, claims, keys, clock, fetcher, identity or decision is accepted.
export async function evaluateSyntheticRuntimeAuthentication(input:unknown,scenario:unknown="VALID"){
  try{
    if(!SYNTHETIC_SCENARIOS.some(s=>s===scenario))return report("INVALID_SCENARIO");
    const route=routeRuntimeRequest(input);
    if(route.executionAllowed!==false||route.authorizationGranted!==false||route.liveProviderVerified!==false||!Object.isFrozen(route))return report("ROUTE_REJECTED");
    if(route.reason==="PUBLIC_REVIEW_REQUIRED")return report("PUBLIC_REVIEW_REQUIRED");
    const d=route.classification;
    if(route.reason!=="PROTECTED_EXECUTION_BLOCKED"||!d||d.route!=="PROTECTED"||!d.tool||!d.requiredScope||d.notification!==false||d.executionAllowed!==false||!Object.isFrozen(d))return report("ROUTE_REJECTED");
    const cfg=configuration();
    if(cfg.mode!=="configured")return report("SYNTHETIC_DEPENDENCY_UNAVAILABLE");
    const pair=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]);
    const pub=await crypto.subtle.exportKey("jwk",pair.publicKey);
    if(pair.privateKey.extractable||Object.hasOwn(pub,"d"))return report("ADAPTER_FAILED");
    const jwks=JSON.stringify({keys:[{...pub,kid:KID,alg:"ES256",use:"sig",key_ops:["verify"]}]});
    const now=Math.floor(Date.now()/1000);
    const claims={iss:TRUST_ANCHORS.issuer,aud:scenario==="WRONG_AUDIENCE"?"foreign":TRUST_ANCHORS.resource,
      sub:"synthetic-runtime-subject",client_id:scenario==="WRONG_CLIENT"?FOREIGN:CLIENT,
      jti:scenario==="MISSING_JTI"?undefined:crypto.randomUUID(),iat:now-10,exp:scenario==="EXPIRED"?now-1:now+300,
      scope:scenario==="WRONG_SCOPE"?PLANNED_SCOPES.find(s=>s!==d.requiredScope):d.requiredScope,
      role:scenario==="WRONG_ROLE"?"service_role":"authenticated",is_anonymous:scenario==="ANONYMOUS",session_id:SESSION};
    const signingInput=encode({alg:"ES256",typ:scenario==="WRONG_TYPE"?"JWT":"at+jwt",kid:KID})+"."+encode(claims);
    const key=scenario==="WRONG_SIGNATURE"?(await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"])).privateKey:pair.privateKey;
    const signature=await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},key,new TextEncoder().encode(signingInput));
    const token=signingInput+"."+encodeBase64Url(new Uint8Array(signature));
    const fetcher:JwksFetch=async (url,init)=>{
      const headers=new Headers(init.headers);
      if(url!==TRUST_ANCHORS.jwksUri||init.method!=="GET"||init.redirect!=="error"||init.credentials!=="omit"||headers.has("Authorization")||headers.has("Cookie"))throw Error("MOCK_TRANSPORT_REJECTED");
      if(scenario==="JWKS_UNAVAILABLE")return new Response(null,{status:503});
      return new Response(jwks,{status:200,headers:{"Content-Type":"application/json","Cache-Control":"max-age=300"}});
    };
    const engine=createToolAuthorizationEngine(cfg,{fetcher,clock:()=>1000});
    try{
      const credential=scenario==="MISSING"?undefined:scenario==="MALFORMED"?"Bearer synthetic-invalid":"Bearer "+token;
      const a=await engine.evaluate(d.tool,credential);
      if(!Object.isFrozen(a)||a.executionAllowed!==false||a.productionAuthorizationGranted!==false||a.tool!==d.tool||a.requiredScope!==d.requiredScope)return report("ADAPTER_FAILED");
      if(a.status===503)return report("SYNTHETIC_DEPENDENCY_UNAVAILABLE");
      if(!a.authenticated)return report("SYNTHETIC_AUTHENTICATION_REJECTED");
      // Independently validate the same internally generated token before checking
      // additional provider-role claims bound to its immutable signing input.
      const verified=await validateJwt(token,jwks,cfg,now);
      if(!verified.valid||verified.identity.signatureVerified!==true||verified.identity.claimsVerified!==true)return report("SYNTHETIC_AUTHENTICATION_REJECTED");
      if(claims.role!=="authenticated"||claims.is_anonymous!==false||claims.session_id!==SESSION)return report("SYNTHETIC_PROVIDER_ROLE_REJECTED");
      if(!a.policySatisfied||a.status!==200||!verified.identity.scopes.includes(d.requiredScope))return report("SYNTHETIC_SCOPE_REJECTED",true);
      return report("SYNTHETIC_POLICY_SATISFIED",true,true);
    }finally{engine.close();}
  }catch{return report("ADAPTER_FAILED");}
}
export function getSafeRuntimeAuthAdapterStatus(){
  return Object.freeze({...SAFE,...DENIED,version:RUNTIME_AUTH_ADAPTER_VERSION,adapterImplemented:true,
    syntheticOnly:true,externalCredentialsAccepted:false,providerNetworkAllowed:false,dispatchImplemented:false});
}
// Ephemeral nonextractable private keys and per-call engine; no global identity cache.
// Mock transport never delegates to fetch. Synthetic success is not live authentication.
// No HTTP Authorization parsing, replay prevention, provider access or operational dispatch.
