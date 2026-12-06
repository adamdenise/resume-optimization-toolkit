// WORKNELY MCP Secure Request Router V1.0.0
// Offline byte-buffer boundary. No HTTP transport, credentials or dispatch.
import { classifyRuntimeRoute, getSafeRuntimeAuthContractStatus, RUNTIME_LIMITS } from "./runtime-auth-contract.ts";
import type { RuntimeRouteDecision } from "./runtime-auth-contract.ts";

export const RUNTIME_AUTH_ROUTER_VERSION="1.0.0" as const;
export const ROUTER_REASONS=Object.freeze(["INVALID_INPUT","BODY_TOO_LARGE","INVALID_UTF8","INVALID_JSON","DUPLICATE_KEY","LIMIT_EXCEEDED","INVALID_ENVELOPE","UNKNOWN_ROUTE","DEPENDENCY_REJECTED","PUBLIC_REVIEW_REQUIRED","PROTECTED_EXECUTION_BLOCKED","ROUTER_FAILED"] as const);
export type RouterReason=typeof ROUTER_REASONS[number];
type Json=null|boolean|number|string|Json[]|{[key:string]:Json};
type Obj={[key:string]:Json};
class Rejection extends Error {
  constructor(readonly reason:RouterReason){super(reason);}
}
function reject(reason:RouterReason):never {throw new Rejection(reason);}
function object(v:Json|undefined):v is Obj {return v!==null&&typeof v==="object"&&!Array.isArray(v);}
function exact(o:Obj,allowed:readonly string[],required:readonly string[]):boolean {
  return Object.keys(o).every(k=>allowed.includes(k))&&required.every(k=>Object.hasOwn(o,k));
}
function validUnicode(s:string):boolean {
  for(let i=0;i<s.length;i++){
    const c=s.charCodeAt(i);
    if(c>=0xd800&&c<=0xdbff){const n=s.charCodeAt(++i);if(!(n>=0xdc00&&n<=0xdfff))return false;}
    else if(c>=0xdc00&&c<=0xdfff)return false;
  }
  return true;
}
// Single recursive parser; JSON.parse is used only for isolated string literals.
// Null-prototype objects prevent prototype setters; decoded keys are checked before insertion.
function parse(text:string):Json {
  let i=0,nodes=0;
  const start=performance.now();
  function budget(){if(performance.now()-start>RUNTIME_LIMITS.bodyTimeoutMs)reject("LIMIT_EXCEEDED");}
  function ws(){while(i<text.length&&(" \t\r\n".includes(text[i])))i++;}
  function str():string {
    const begin=i++;
    while(i<text.length){
      const c=text[i++];
      if(c==='"'){
        let s:string;
        try{s=JSON.parse(text.slice(begin,i));}catch{return reject("INVALID_JSON");}
        if(!validUnicode(s))reject("INVALID_JSON");
        return s;
      }
      if(c==="\\"){if(i>=text.length)reject("INVALID_JSON");i++;}
      else if(c.charCodeAt(0)<32)reject("INVALID_JSON");
    }
    return reject("INVALID_JSON");
  }
  function value(depth:number):Json {
    budget();if(++nodes>RUNTIME_LIMITS.maxJsonNodes||depth>RUNTIME_LIMITS.maxJsonDepth)reject("LIMIT_EXCEEDED");
    ws();const c=text[i];
    if(c==='"')return str();
    if(c==="{"){
      i++;ws();const o:Obj=Object.create(null);const seen=new Set<string>();
      if(text[i]==="}"){i++;return o;}
      while(true){
        budget();ws();if(text[i]!=='"')reject("INVALID_JSON");
        const k=str();if(seen.has(k))reject("DUPLICATE_KEY");seen.add(k);
        if(k==="__proto__"||k==="constructor"||k==="prototype")reject("INVALID_JSON");
        ws();if(text[i++]!==":")reject("INVALID_JSON");
        o[k]=value(depth+1);ws();const end=text[i++];
        if(end==="}")return o;if(end!==",")reject("INVALID_JSON");
      }
    }
    if(c==="["){
      i++;ws();const a:Json[]=[];if(text[i]==="]"){i++;return a;}
      while(true){a.push(value(depth+1));ws();const end=text[i++];if(end==="]")return a;if(end!==",")reject("INVALID_JSON");}
    }
    for(const [literal,v] of [["true",true],["false",false],["null",null]] as const){
      if(text.startsWith(literal,i)){i+=literal.length;return v;}
    }
    const m=/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(text.slice(i));
    if(!m) return reject("INVALID_JSON");
    i+=m[0].length;const num=Number(m[0]);
    if(!Number.isFinite(num)||Math.abs(num)>Number.MAX_SAFE_INTEGER)reject("INVALID_JSON");
    return num;
  }
  const v=value(1);ws();budget();if(i!==text.length)reject("INVALID_JSON");return v;
}
const SAFE=getSafeRuntimeAuthContractStatus();
export interface RuntimeRouterResult {
  readonly version:typeof RUNTIME_AUTH_ROUTER_VERSION;
  readonly mode:"OFFLINE_ONLY";
  readonly reason:RouterReason;
  readonly classification:RuntimeRouteDecision|null;
  readonly responseMode:"NO_JSON_RPC_RESPONSE"|"SANITIZED_ERROR";
  readonly executionAllowed:false;
  readonly protectedExecutionAllowed:false;
  readonly publicExecutionAllowed:false;
  readonly authenticated:false;
  readonly authorizationGranted:false;
  readonly liveProviderVerified:false;
  readonly compatibilityGapsResolved:0;
  readonly productionAuthorizationGranted:false;
  readonly deploymentAuthorized:false;
}
function result(reason:RouterReason,classification:RuntimeRouteDecision|null=null,notification=false):RuntimeRouterResult {
  return Object.freeze({version:RUNTIME_AUTH_ROUTER_VERSION,mode:"OFFLINE_ONLY",reason,classification,
    responseMode:notification?"NO_JSON_RPC_RESPONSE":"SANITIZED_ERROR",
    executionAllowed:false,protectedExecutionAllowed:false,publicExecutionAllowed:false,
    authenticated:false,authorizationGranted:false,liveProviderVerified:false,
    compatibilityGapsResolved:0,productionAuthorizationGranted:false,deploymentAuthorized:false});
}
// Accept only a bounded ordinary Uint8Array, not a Request or stream.
// No raw body, params, IDs, exception messages or credentials leave this boundary.
export function routeRuntimeRequest(input:unknown):RuntimeRouterResult {
  let notification=false;
  try {
    if(!(input instanceof Uint8Array)||Object.getPrototypeOf(input)!==Uint8Array.prototype) return result("INVALID_INPUT");
    // Intrinsic typed-array accessors avoid caller-defined length/buffer getters.
    const proto=Object.getPrototypeOf(Uint8Array.prototype);
    const length=Object.getOwnPropertyDescriptor(proto,"byteLength")!.get!.call(input) as number;
    const buffer=Object.getOwnPropertyDescriptor(proto,"buffer")!.get!.call(input);
    if(!(buffer instanceof ArrayBuffer)||Object.getPrototypeOf(buffer)!==ArrayBuffer.prototype)return result("INVALID_INPUT");
    if(length>RUNTIME_LIMITS.maxBodyBytes)return result("BODY_TOO_LARGE");
    const bytes=new Uint8Array(length);
    Uint8Array.prototype.set.call(bytes,input);
    let text:string;
    try{text=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes);}catch{return result("INVALID_UTF8");}
    const v=parse(text);
    if(!object(v)||v.jsonrpc!=="2.0"||typeof v.method!=="string"||!v.method.length)return result("INVALID_ENVELOPE");
    notification=!Object.hasOwn(v,"id");
    if(!exact(v,["jsonrpc","method","id","params"],["jsonrpc","method"]))return result("INVALID_ENVELOPE",null,notification);
    if(!notification&&!(typeof v.id==="string"&&v.id.length<=128||typeof v.id==="number"&&Number.isSafeInteger(v.id)))return result("INVALID_ENVELOPE");
    const params=v.params;
    if(params!==undefined&&!object(params))return result("INVALID_ENVELOPE",null,notification);
    let tool:string|null=null;
    switch(v.method){
      case "initialize":
        if(!object(params)||!exact(params,["protocolVersion","capabilities","clientInfo"],["protocolVersion","capabilities","clientInfo"])||
          typeof params.protocolVersion!=="string"||!params.protocolVersion.length||!object(params.capabilities)||!object(params.clientInfo)||
          !exact(params.clientInfo,["name","version"],["name","version"])||typeof params.clientInfo.name!=="string"||typeof params.clientInfo.version!=="string")
          return result("INVALID_ENVELOPE",null,notification);
        break;
      case "tools/call":
        if(!object(params)||!exact(params,["name","arguments"],["name"])||typeof params.name!=="string"||
          !params.name.length||params.name.length>RUNTIME_LIMITS.maxToolNameLength||
          (params.arguments!==undefined&&!object(params.arguments)))return result("INVALID_ENVELOPE",null,notification);
        tool=params.name;break;
      case "ping":case "tools/list":case "notifications/initialized":
        if(params!==undefined&&Object.keys(params).length!==0)return result("INVALID_ENVELOPE",null,notification);
        break;
      default:return result("UNKNOWN_ROUTE",null,notification);
    }
    const d=classifyRuntimeRoute({method:v.method,tool,notification});
    if(d.route==="UNKNOWN")return result(d.reason==="UNKNOWN_ROUTE"?"UNKNOWN_ROUTE":d.reason==="INVALID_REQUEST"?"INVALID_ENVELOPE":"DEPENDENCY_REJECTED",d,notification);
    if(d.executionAllowed!==false||d.authorizationGranted!==false||d.liveProviderVerified!==false||!Object.isFrozen(d))return result("DEPENDENCY_REJECTED",null,notification);
    return result(d.route==="PROTECTED"?"PROTECTED_EXECUTION_BLOCKED":"PUBLIC_REVIEW_REQUIRED",d,notification);
  }catch(e){return result(e instanceof Rejection?e.reason:"ROUTER_FAILED",null,notification);}
}
export function getSafeRuntimeAuthRouterStatus(){
  return Object.freeze({...SAFE,version:RUNTIME_AUTH_ROUTER_VERSION,routerImplemented:true,
    transportImplemented:false,credentialHandlingImplemented:false,dispatchImplemented:false});
}
// Strict offline subset: no batches, null IDs, pagination, metadata or extensions.
// Parser timeout is cooperative, not a streaming HTTP read deadline.
// A future HTTP boundary must enforce headers, streaming size/time limits and origin policy.
// No SDK receives the raw body or any parsed arguments in this module.
