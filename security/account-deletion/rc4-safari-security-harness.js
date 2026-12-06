/* Worknely Stage 06.10.5.6 V1.0.0 — isolated browser fixture, never production UI.
 * Exact engine Git blob: 5dfaff495926c1652488db97e9d2bb44bdd16425.
 * No live credentials, network queries, persistent storage, automatic export or native PASS claims.
 * The original navigator.share Promise is returned unchanged. Instrumentation is separate from engine.
 * SRI checks served bytes, not release freshness, trusted origin or cross-document containment.
 */
(()=>{
"use strict";
const VERSION="1.0.0",ENGINE_VERSION="7.21.3.6-rc.4",ENGINE_BLOB="5dfaff495926c1652488db97e9d2bb44bdd16425";
const BASELINE="58ea74b6c9877c1d9757a73087d59efdc0250d5b";
const ENGINE_INTEGRITY="sha256-bQd9E2R1c219RhSbzsKvtQFxMOay3Nep/KlNVnvx2Hk=",ENGINE_SHA256="6d077d136475736d7d46149bcec2afb5017130e6b2dcd7a9fca94d567bf1d879";
const GLOBAL="WorknelyDataExportReleaseCandidateRC4";
const $=id=>document.getElementById(id);
const buttons=["start","prepare","download","cancel","resolve","reject","challenge","refresh","switchOwner","logout","login","replaceClient","recovery","conflict","probe","evidence","saveEvidence"];
const scenarios=Object.freeze({
 SF01:"Actual tap, native invocation, original promise and initiated result",
 SF02:"Unsupported native path and browser JSON initiation",
 SF03:"Native rejection / dismissal, no automatic fallback",
 SF04:"Logical cancel while original is unresolved, quarantine and later settlement",
 SF05:"120s engine / 119s fixture expiry and actual background timing",
 SF06:"Pagehide/pageshow, real BFCache persisted flag, both lifecycle orderings",
 SF07:"Synthetic refresh, logout, replacement and account switch",
 SF08:"Exact engine SRI, same-realm conflict; actual cache freshness not tested",
 SF09:"Cross-document observation limits; inert navigation probe, no safe-reset claim",
 SF10:"Actual Files/share initiation vs saved/delivered; storage/OS audit manual",
 SF11:"Six engine locale messages, accessible fixture controls; UI translation review manual",
 SF12:"Repeated gesture, stale capability, cleanup/cancellation and late settlement; injected cleanup faults not provided"
});
if(new URLSearchParams(location.search).get("bfcache-probe")==="1"){
 $("mainPanel").hidden=true;$("probePanel").hidden=false;
 $("back").addEventListener("click",e=>{if(e.isTrusted)history.back()});
 return; // No engine, provider, instrumentation or export in the inert document.
}
const states=new Set(["none","reserved","pending","quarantined","uncertain","settled"]);
const codes=new Set(["AUTH_REQUIRED","RECOVERY_ACTIVE","EXPORT_BUSY","EXPORT_FAILED","SESSION_CHANGED","EXPORT_LIMIT","DOWNLOAD_FAILED","CLIENT_UNAVAILABLE","CONSENT_REQUIRED"]);
const eventNames=new Set(["start","engine-ready","engine-load-failed","environment-denied","instrumentation-failed","prepare-request","prepare-result","handoff-request","handoff-result","stale-result","cancel","ui-expiry","state","can-share","original-invoked","original-returned","original-fulfilled","original-rejected","original-ambiguous","mock-resolve","mock-reject","challenge-result","synthetic-auth","pagehide","pageshow","visibility","focus","language","conflict","probe-navigation","evidence-limit","fixture-fault"]);
const modeNames=new Set(["native","simulated","simulated-fallback"]);
const authActions=new Set(["refresh","switch","logout","login","replace","recovery"]);
const reasons=new Set(["explicit","expiry","pagehide","pageshow","auth","conflict","fault"]);
const methods=new Set(["native-share","browser-download"]);
const languages=new Set(["en","ro","it","de","fr","es"]);
const timeline=[],limit=2000,startTime=performance.now();
let overflow=false,seq=0,mode=null,order=null,engine=null,started=false,fault=false,suspended=false,loading=false;
let locale="en",owner="fixture-owner-a",marker=1,recovery=false,client=null,lease=null,leaseSeq=0;
let original=null,originalSeq=0,simControl=null,authReads=0,queryReads=0,shareCalls=0,canShareCalls=0,lastState="",lastMessage="Not started",evidenceURL=null,evidenceTimer=null,challenging=false,monitor=null;
let originalShare=null,originalCanShare=null,wrappedShare=null,wrappedCanShare=null;
const apply=Reflect.apply,then=Promise.prototype.then;
const cols=Object.freeze({resumes:"id,user_id,title,content,created_at,updated_at,design",career_analyses:"id,user_id,analysis_type,target_role,language,score,result,engine_version,created_at",job_applications:"id,user_id,company,job_title,location,job_url,employment_type,work_mode,status,applied_at,interview_at,follow_up_at,notes,created_at,updated_at"});
function num(v){return Number.isSafeInteger(v)&&v>=0?v:null}
function scenario(){const id=$("scenario").value;return Object.hasOwn(scenarios,id)?id:"SF01"}
function log(event,fields={}){
 if(!eventNames.has(event))return;
 if(timeline.length>=limit){overflow=true;return}
 const row={seq:++seq,elapsed_ms:Math.max(0,Math.round(performance.now()-startTime)),event,mode,scenario:scenario()};
 for(const k of ["lease","invocation","authReads","queryReads","shareCalls","canShareCalls","bytes"]){if(num(fields[k])!==null)row[k]=fields[k]}
 for(const k of ["ok","persisted","trusted","activation","blocked","busy","handoffPending","suspended","observed","stale","supported","sameOwner","unchangedReads"]){if(typeof fields[k]==="boolean")row[k]=fields[k]}
 if(states.has(fields.nativeState))row.nativeState=fields.nativeState;
 if(codes.has(fields.code))row.code=fields.code;
 if(methods.has(fields.method))row.method=fields.method;
 if(authActions.has(fields.action))row.action=fields.action;
 if(reasons.has(fields.reason))row.reason=fields.reason;
 if(languages.has(fields.language))row.language=fields.language;
 if(["pending","fulfilled","rejected","uncertain","none"].includes(fields.originalState))row.originalState=fields.originalState;
 if(["visible","hidden"].includes(fields.visibility))row.visibility=fields.visibility;
 if(["active","preparing","ready","downloading","cleaning","cancelled","done"].includes(fields.phase))row.phase=fields.phase;
 timeline.push(Object.freeze(row));
}
function note(message){lastMessage=message;$("status").textContent=message}
function trusted(e){return e?.isTrusted===true}
function nativeOutstanding(){return !!original&&(original.state==="pending"||original.state==="uncertain")}
function currentSession(){return owner?{user:{id:owner},access_token:"fixture-only-marker-"+marker}:null}
function makeClient(){
 const listeners=new Set();
 const api={auth:{
  async getUser(){authReads++;return {data:{user:owner?{id:owner,email:"synthetic@example.invalid",created_at:"2026-01-01T00:00:00.000Z"}:null}}},
  async getSession(){authReads++;return {data:{session:currentSession()}}},
  onAuthStateChange(fn){listeners.add(fn);return {data:{subscription:{unsubscribe(){listeners.delete(fn)}}}}}
 },from(table){
  if(!Object.hasOwn(cols,table))throw Error("fixture table denied");
  let selected=null,filter=null,sort=false,cap=null,cursor=null,signal=null;
  const q={select(v){selected=v;return q},eq(k,v){if(k!=="user_id")throw Error("fixture filter denied");filter=v;return q},order(k,v){sort=k==="id"&&v?.ascending===true;return q},limit(v){cap=v;return q},gt(k,v){if(k!=="id")throw Error("fixture cursor denied");cursor=v;return q},abortSignal(s){signal=s;return q},
   then(resolve,reject){
    return Promise.resolve().then(()=>{
     queryReads++;
     if(signal?.aborted||!owner||filter!==owner||selected!==cols[table]||!sort||cap!==100)return {data:null,error:true};
     const r=Object.fromEntries(cols[table].split(",").map(k=>[k,null]));r.id="000001";r.user_id=owner;
     if(table==="resumes"){r.title="Synthetic resume";r.content={summary:"Synthetic fixture — no personal data"}}
     if(table==="career_analyses"){r.analysis_type="synthetic";r.result={fixture:true}}
     if(table==="job_applications"){r.company="Synthetic company";r.job_title="Synthetic role"}
     return {data:cursor&&cursor>=r.id?[]:[r]};
    }).then(resolve,reject);
   }};
  return q;
 }};
 return {api,emit(event){for(const fn of [...listeners])fn(event,currentSession())}};
}
function own(o,k){const d=Object.getOwnPropertyDescriptor(o,k);if(!d||!Object.hasOwn(d,"value"))throw Error("fixture state shape");return d.value}
function compatible(){
 if(!engine||window[GLOBAL]!==engine||engine.version!==ENGINE_VERSION||("WorknelyDataExport" in window)||("WorknelyDataExportReleaseCandidate" in window)||window.worknelySupabase!==client?.api)return false;
 return ["prepareExport","cancelExport","getState","getLanguage","translate","initialize","selfTest"].every(k=>typeof own(engine,k)==="function");
}
function readState(){
 if(!engine)return null;
 try{
  // getState may invalidate an expired/context-changed active handoff. This is an observation,
  // not proof of OS settlement. The fixture never derives settlement from this snapshot.
  const s=engine.getState(),n=own(s,"nativeSettlementState"),blocked=own(s,"exportAdmissionBlocked"),busy=own(s,"busy"),handoffPending=own(s,"handoffPending"),suspendedState=own(s,"suspended");
  if(own(s,"version")!==ENGINE_VERSION||!states.has(n)||[blocked,busy,handoffPending,suspendedState].some(v=>typeof v!=="boolean")||((n!=="none"||busy||handoffPending||suspendedState)&&!blocked))throw Error("fixture state shape");
  const v={nativeState:n,blocked,busy,handoffPending,suspended:suspendedState,originalState:original?.state||"none",authReads,queryReads,shareCalls,canShareCalls};
  const key=JSON.stringify(v);
  if(key!==lastState){lastState=key;log("state",v)}
  return v;
 }catch{fault=true;log("fixture-fault");return null}
}
function render(){
 const s=readState(),pair=engine&&!fault&&compatible(),free=!!pair&&!suspended&&!s?.blocked&&!nativeOutstanding()&&!challenging;
 $("state").textContent=s?JSON.stringify(s,null,2):"Engine not active";
 $("observations").textContent=String(timeline.length)+(overflow?" (truncated — incomplete evidence)":"");
 $("prepare").disabled=!free||!!lease||!owner||recovery||!$("consent").checked;
 $("download").disabled=!free||lease?.phase!=="ready";
 $("cancel").disabled=!engine||!lease;
 $("resolve").disabled=mode!=="simulated"||!simControl;
 $("reject").disabled=$("resolve").disabled;
 $("challenge").disabled=!pair||suspended||challenging||!owner||!s?.blocked;
 for(const id of ["refresh","switchOwner","logout","login","replaceClient","recovery"])$(id).disabled=!pair||suspended;
 $("conflict").disabled=!pair||suspended;
 $("probe").disabled=!engine;
 $("saveEvidence").disabled=!started||!!lease||nativeOutstanding()||!!s?.blocked||!pair;
 $("evidence").disabled=!started;
 $("start").disabled=started||loading;
 $("mode").disabled=started||loading;$("order").disabled=started||loading;
 $("status").textContent=lastMessage;
}
function safeResult(r){
 if(!r||typeof r!=="object")return {ok:false,code:"EXPORT_FAILED"};
 try{
  if(own(r,"ok")===true){const m=own(r,"method");if(own(r,"initiated")===true&&methods.has(m)&&Object.keys(r).length===3)return {ok:true,method:m};}
  if(own(r,"ok")===false){const c=own(r,"code");return {ok:false,code:codes.has(c)?c:"EXPORT_FAILED"}}
 }catch{}
 return {ok:false,code:"EXPORT_FAILED"};
}
function cancelLease(reason){
 const old=lease;
 // Invalidate fixture ownership before engine cancellation. Never cancel from a stale continuation.
 lease=null;$("consent").checked=false;
 if(old){
  old.phase="cancelled";
  log(reason==="expiry"?"ui-expiry":"cancel",{lease:old.id,reason});
  try{engine.cancelExport()}catch{fault=true;log("fixture-fault")}
  finally{try{old.cap?.discard()}catch{fault=true;log("fixture-fault")}old.cap=null}
 }
 note("Logical request cancelled or invalidated. Original native promise may remain unresolved; no OS recall.");
}
function observe(p,record){
 // Attach observer to exact original Promise with captured intrinsic. Never return a chained Promise.
 try{
  apply(then,p,[()=>settle(record,"fulfilled"),()=>settle(record,"rejected")]);
  log("original-returned",{invocation:record.id,observed:true});
 }catch{record.state="uncertain";fault=true;log("original-ambiguous",{invocation:record.id,observed:false})}
}
function settle(record,state){
 if(original!==record||record.state!=="pending")return;
 record.state=state;
 if(simControl?.id===record.id)simControl=null;
 log(state==="fulfilled"?"original-fulfilled":"original-rejected",{invocation:record.id,originalState:state});
 // Observation only: do not touch engine reservation or fixture lease; render after engine microtasks.
 Promise.resolve().then(render);
}
function installInstrumentation(){
 originalShare=navigator.share;originalCanShare=navigator.canShare;
 if(mode==="native"&&(typeof originalShare!=="function"||typeof originalCanShare!=="function"||typeof File!=="function")){
  // Leave truly unsupported browser APIs unchanged. Engine chooses its own fallback.
  return true;
 }
 wrappedCanShare=function(args){
  canShareCalls++;let result=false;
  try{result=mode==="native"?apply(originalCanShare,navigator,[args])===true:mode==="simulated";log("can-share",{supported:result,canShareCalls});return result}
  catch{log("can-share",{supported:false,canShareCalls});throw Error("fixture canShare failed")}
 };
 wrappedShare=function(args){
  // A native call is permitted only from the current fixture gesture, synchronously.
  if(nativeOutstanding()||lease?.phase!=="downloading"||!lease.gesture||!compatible()){fault=true;log("original-ambiguous");throw Error("fixture invocation denied")}
  const record={id:++originalSeq,state:"pending"};original=record;shareCalls++;
  const active=navigator.userActivation?.isActive;
  log("original-invoked",{invocation:record.id,shareCalls,activation:active});
  let p;
  try{
   if(mode==="native")p=apply(originalShare,navigator,[args]); // Exact native original.
   else if(mode==="simulated")p=new Promise((resolve,reject)=>{simControl={id:record.id,resolve,reject}});
   else throw Error("fallback must not invoke share");
  }catch{record.state="uncertain";log("original-ambiguous",{invocation:record.id});throw Error("fixture invocation failed")}
  observe(p,record);return p;
 };
 try{
  Object.defineProperty(navigator,"canShare",{value:wrappedCanShare,writable:false,configurable:false});
  Object.defineProperty(navigator,"share",{value:wrappedShare,writable:false,configurable:false});
  return navigator.canShare===wrappedCanShare&&navigator.share===wrappedShare;
 }catch{return false}
}
function allowedEnvironment(){
 const host=location.hostname.toLowerCase(),loop=["localhost","127.0.0.1","[::1]"].includes(host);
 return window.top===window&&window.isSecureContext===true&&(location.protocol==="https:"||loop)&&
  location.pathname.endsWith("/rc4-safari-security-harness.html")&&!host.endsWith(".github.io")&&
  $("isolated").checked&&!["WorknelyDataExport","WorknelyDataExportReleaseCandidate",GLOBAL,"worknelySupabase","WorknelyLocalization"].some(k=>k in window);
}
function onHide(e){
 suspended=true;log("pagehide",{persisted:e.persisted,trusted:trusted(e)});
 if(lease)cancelLease("pagehide");$("consent").checked=false;
 releaseEvidence();
 // The engine also owns lifecycle containment; order is explicitly selected before loading.
}
function onShow(e){
 suspended=false;log("pageshow",{persisted:e.persisted,trusted:trusted(e)});
 if(lease)cancelLease("pageshow");$("consent").checked=false;
 Promise.resolve().then(render);
}
function lifecycle(){
 window.addEventListener("pagehide",onHide);window.addEventListener("pageshow",onShow);
}
function tick(){
 if(lease&&(lease.phase==="ready"||lease.phase==="downloading")&&
   (performance.now()>=lease.deadline||Date.now()>=lease.wallDeadline))cancelLease("expiry");
 render();
}
async function start(e){
 if(!trusted(e)||started||loading)return;
 if(!allowedEnvironment()||!modeNames.has($("mode").value)||!["ui-first","engine-first"].includes($("order").value)){
  log("environment-denied");note("Denied: use a separately approved isolated top-level HTTPS/loopback origin. No GitHub Pages or existing application globals.");return;
 }
 mode=$("mode").value;order=$("order").value;loading=true;started=true;log("start");note("Loading integrity-pinned isolated engine.");render();
 try{
  client=makeClient();
  Object.defineProperty(window,"worknelySupabase",{value:client.api,writable:true,configurable:false});
  Object.defineProperty(window,"WorknelyLocalization",{value:Object.freeze({getLanguage:()=>locale}),writable:false,configurable:false});
  if(!installInstrumentation()){log("instrumentation-failed");throw Error("instrumentation unavailable")}
  if(order==="ui-first")lifecycle();
  const script=document.createElement("script");script.src="./data-export-release-candidate-rc4.js";script.integrity=ENGINE_INTEGRITY;script.crossOrigin="anonymous";
  if(script.integrity!==ENGINE_INTEGRITY)throw Error("SRI unavailable");
  await new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=reject;document.head.appendChild(script)});
  engine=window[GLOBAL];
  if(!compatible()||engine.selfTest(ENGINE_VERSION).failed!==0)throw Error("engine mismatch");
  if(order==="engine-first")lifecycle();
  engine.initialize();log("engine-ready");note("Isolated engine loaded. No Safari result is certified. Select scenario and explicitly consent.");
  monitor=setInterval(tick,250);
 }catch{fault=true;log("engine-load-failed");note("Fixture blocked: integrity, isolation or instrumentation failed. No export enabled.")}
 finally{loading=false;render()}
}
async function prepare(e){
 if(!trusted(e)||$("prepare").disabled||!compatible()||lease||fault||suspended||nativeOutstanding())return;
 const s=readState();if(!s||s.blocked||!$("consent").checked||!owner||recovery)return;
 $("consent").checked=false;
 const a={id:++leaseSeq,phase:"preparing",cap:null,gesture:false,deadline:Infinity,wallDeadline:Infinity};lease=a;
 log("prepare-request",{lease:a.id,trusted:true});render();
 let result;
 try{result=await engine.prepareExport({consent:true,expectedUserId:owner})}
 catch{result=null}
 if(lease!==a||suspended||!compatible()||fault){
  try{if(result?.ok===true&&typeof result.discard==="function")result.discard()}catch{fault=true}
  log("stale-result",{lease:a.id,stale:true});render();return;
 }
 try{
  if(!result||own(result,"ok")!==true){
   const code=result&&codes.has(result.code)?result.code:"EXPORT_FAILED";log("prepare-result",{lease:a.id,ok:false,code});lease=null;note("Preparation denied: "+code);render();return;
  }
  const size=own(result,"size"),counts=own(result,"counts");
  if(typeof own(result,"download")!=="function"||typeof own(result,"discard")!=="function"||
     !Number.isInteger(size)||size<=0||size>20*1024*1024||
     Object.keys(counts).length!==3||Object.keys(cols).some(k=>own(counts,k)!==1))throw Error("fixture result mismatch");
  a.cap=result;a.phase="ready";a.deadline=performance.now()+119000;a.wallDeadline=Date.now()+119000;
  log("prepare-result",{lease:a.id,ok:true,bytes:size});note("Synthetic JSON ready. Tap handoff once; fixture expiry 119s, engine expiry 120s from creation.");
 }catch{
  try{result?.discard?.()}catch{}lease=null;fault=true;log("fixture-fault");note("Fixture result shape invalid; blocked.");
 }
 render();
}
function handoff(e){
 if(!trusted(e)||$("download").disabled||!compatible()||fault||suspended||nativeOutstanding())return;
 const a=lease;if(!a||a.phase!=="ready"||!a.cap)return;
 if(performance.now()>=a.deadline||Date.now()>=a.wallDeadline){cancelLease("expiry");render();return}
 const s=readState();if(!s||s.blocked)return;
 a.phase="downloading";a.gesture=true;$("download").disabled=true;
 log("handoff-request",{lease:a.id,trusted:true,activation:navigator.userActivation?.isActive});
 let p;
 // No await, asynchronous render or user activation consuming API before this call.
 try{p=a.cap.download()}catch{p=Promise.resolve({ok:false,code:"DOWNLOAD_FAILED"})}
 finally{a.gesture=false}
 note("Handoff invoked. Observe original promise separately from logical result.");render();
 Promise.resolve(p).then(r=>finish(a,safeResult(r)),()=>finish(a,{ok:false,code:"DOWNLOAD_FAILED"}));
}
function finish(a,r){
 log("handoff-result",{lease:a.id,ok:r.ok,method:r.method,code:r.code,stale:lease!==a});
 if(lease!==a){log("stale-result",{lease:a.id,stale:true});render();return}
 lease=null;a.cap=null;a.phase="done";
 note(r.ok?"Handoff initiated ("+r.method+"). Saved/delivered not established.":"Logical handoff failed: "+r.code+". Check original promise and quarantine.");
 render();
}
async function challenge(e){
 if(!trusted(e)||$("challenge").disabled||!compatible()||challenging||!owner)return;
 const s=readState();if(!s?.blocked)return;
 // Explicit negative admission probe only; never auto-start or hand off.
 const a=authReads,q=queryReads;challenging=true;render();
 try{
  const result=await engine.prepareExport({consent:true,expectedUserId:owner});
  const unchangedReads=a===authReads&&q===queryReads;
  const ok=result?.ok===false&&result.code==="EXPORT_BUSY"&&unchangedReads;
  log("challenge-result",{ok,unchangedReads,code:result?.code,authReads,queryReads});
  if(result?.ok===true){result.discard?.();fault=true}
  if(!ok){fault=true;note("Unexpected admission probe result; fixture blocked for review.")}
  else note("Observed EXPORT_BUSY with unchanged auth/query counts. Not a complete SF acceptance result.");
 }catch{fault=true;log("fixture-fault")}
 finally{challenging=false;render()}
}
function changeAuth(action,e){
 if(!trusted(e)||!compatible()||fault||suspended)return;
 if(lease)cancelLease("auth");$("consent").checked=false;
 if(action==="refresh"&&owner){marker++;client.emit("TOKEN_REFRESHED")}
 if(action==="switch"){owner=owner==="fixture-owner-a"?"fixture-owner-b":"fixture-owner-a";marker++;recovery=false;client.emit("SIGNED_OUT");client.emit("SIGNED_IN")}
 if(action==="logout"){owner=null;marker++;recovery=false;client.emit("SIGNED_OUT")}
 if(action==="login"){owner=owner||"fixture-owner-a";marker++;recovery=false;client.emit("SIGNED_OUT");client.emit("SIGNED_IN")}
 if(action==="recovery"&&owner){recovery=true;client.emit("PASSWORD_RECOVERY")}
 if(action==="replace"){client=makeClient();window.worknelySupabase=client.api;engine.initialize()}
 log("synthetic-auth",{action,sameOwner:action==="refresh"||action==="replace"});render();
}
function releaseEvidence(){if(evidenceTimer!==null){clearTimeout(evidenceTimer);evidenceTimer=null}if(evidenceURL){URL.revokeObjectURL(evidenceURL);evidenceURL=null}}
function environment(){
 const ua=navigator.userAgent||"",m=ua.match(/(?:CPU (?:iPhone )?OS|iPhone OS) (\d+(?:_\d+){0,2})/),v=ua.match(/Version\/(\d+(?:\.\d+){0,2})/);
 return {deviceClass:/iPhone/.test(ua)?"iPhone":/iPad/.test(ua)?"iPad":"other-or-unknown",iosVersion:m?m[1].replace(/_/g,"."):null,safariVersion:v&&/Safari\//.test(ua)?v[1]:null,physicalDeviceOperatorConfirmed:$("physical").checked,secureContext:window.isSecureContext===true};
}
function evidence(){
 const s=readState();
 return {schema:"worknely.rc4.fixture.evidence.1",fixtureVersion:VERSION,baseline:BASELINE,engineVersion:ENGINE_VERSION,engineBlob:ENGINE_BLOB,expectedEngineSha256:ENGINE_SHA256,expectedEngineSRI:ENGINE_INTEGRITY,engineLoaded:!!engine,mode,lifecycleOrder:order,environment:environment(),browserMockOnly:mode!=="native",nativeEvidenceRequiresReview:true,scenarioInventory:Object.fromEntries(Object.keys(scenarios).map(id=>[id,{status:"NOT_CERTIFIED",observations:timeline.filter(x=>x.scenario===id).length}])),nativeShareSettlementVisibility:"OPEN",realSafari:"OPEN",productionAuthorizationGranted:false,securityLock:"ACTIVE_IN_PINNED_SOURCE",was:"DEFERRED",syntheticDataOnly:true,overflow,fixtureFault:fault,lastState:s,observations:timeline.slice()};
}
function showEvidence(e){if(!trusted(e)||!started)return;$("evidenceText").value=JSON.stringify(evidence(),null,2);$("evidenceText").hidden=false}
function saveEvidence(e){
 if(!trusted(e)||$("saveEvidence").disabled||lease||nativeOutstanding()||readState()?.blocked)return;
 releaseEvidence();const blob=new Blob([JSON.stringify(evidence(),null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);evidenceURL=url;
 const a=document.createElement("a");a.href=url;a.download="worknely-rc4-fixture-evidence.json";a.rel="noopener";
 try{document.body.appendChild(a);a.click()}finally{a.remove();evidenceTimer=setTimeout(releaseEvidence,60000)}
}
$("start").addEventListener("click",start);
$("consent").addEventListener("change",render);
$("prepare").addEventListener("click",prepare);
$("download").addEventListener("click",handoff);
$("cancel").addEventListener("click",e=>{if(trusted(e)&&lease){cancelLease("explicit");render()}});
$("resolve").addEventListener("click",e=>{if(trusted(e)&&mode==="simulated"&&simControl){const c=simControl;simControl=null;log("mock-resolve",{invocation:c.id});c.resolve()}});
$("reject").addEventListener("click",e=>{if(trusted(e)&&mode==="simulated"&&simControl){const c=simControl;simControl=null;log("mock-reject",{invocation:c.id});c.reject(new Error("synthetic rejection"))}});
$("challenge").addEventListener("click",challenge);
for(const [id,action] of [["refresh","refresh"],["switchOwner","switch"],["logout","logout"],["login","login"],["replaceClient","replace"],["recovery","recovery"]])$(id).addEventListener("click",e=>changeAuth(action,e));
$("language").addEventListener("change",()=>{const v=$("language").value;if(languages.has(v)){locale=v;log("language",{language:v});$("languageStatus").textContent=engine?engine.translate("EXPORT_BUSY"):"";render()}});
$("scenario").addEventListener("change",()=>{$("scenarioText").textContent=scenarios[scenario()]});
$("conflict").addEventListener("click",e=>{if(!trusted(e)||!compatible()||fault)return;if(lease)cancelLease("conflict");Object.defineProperty(window,"WorknelyDataExport",{value:Object.freeze({fixtureConflict:true}),configurable:false,writable:false});fault=true;log("conflict");note("Synthetic same-document conflict; permanently disabled for this document.");render()});
$("probe").addEventListener("click",e=>{if(!trusted(e)||!engine)return;log("probe-navigation");location.assign(location.pathname+"?bfcache-probe=1")});
$("evidence").addEventListener("click",showEvidence);$("saveEvidence").addEventListener("click",saveEvidence);
document.addEventListener("visibilitychange",e=>{if(started){log("visibility",{visibility:document.visibilityState,trusted:trusted(e)});tick()}});
window.addEventListener("focus",e=>{if(started){log("focus",{trusted:trusted(e)});tick()}});
$("scenarioText").textContent=scenarios.SF01;
render();
})();
