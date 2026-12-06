// Stage 06.3 V1.0.0 | pinned engine 65e547aa7b5dd76421802c47746ab8c05bbbb25a
// 49 executable DERT cases. Deferred: 01,02 active release; 18 UI; 51–54 browser.
// 06 tests language selection only; 33–34 virtual timing only; 39,55,56 model only.
// 47–48 synchronous/reentrant only. No live RLS, real auth, browser or deployment evidence.
// 28–31: generic EXPORT_LIMIT cannot establish which internal budget fired.
// Boundary expectations deliberately fail if a scenario stops before the intended budget.
// No skip, ignore, external dependencies or permissions.
import { createSyntheticDataExportEngine as create, getSafeDataExportStatus, VERSION,
  FORMAT_VERSION, TABLES, COLUMNS, LANGUAGES, LIMITS, SCENARIOS } from "./synthetic-data-export-engine.ts";
type Engine = ReturnType<typeof create>;
type Report = ReturnType<Engine["apply"]>;
function eq(a: unknown,b: unknown) {
  if(JSON.stringify(a)!==JSON.stringify(b)) throw new Error("Assertion failed: expected "+JSON.stringify(b)+"; got "+JSON.stringify(a));
}
function yes(a: unknown) { if(!a) throw new Error("Assertion failed"); }
const call=(e:Engine,action:string,value:unknown=null)=>e.apply({action,value});
const prepare=(e:Engine,n=1,language="en",consent:unknown=true)=>call(e,"prepare",{consent,expectedUserId:"synthetic-owner-"+n,language});
function run(e:Engine,n=1,language="en") {
  eq(prepare(e,n,language).code,"OK");
  for(let i=0;i<1504;i++){
    const r=call(e,"step");
    if(!r.ok||r.phase==="READY") return {r,steps:i+1};
  }
  throw new Error("Unbounded preparation");
}
function ready(e:Engine,n=1,language="en"){eq(run(e,n,language).r.phase,"READY");}
function doc(e:Engine){const r=call(e,"download");eq(r.code,"OK");yes(typeof r.json==="string");return JSON.parse(r.json!);}
function denied(r:Report){eq(r.ok,false);eq(r.json,undefined);eq(r.operationalExportAuthorized,false);eq(r.executionAllowed,false);}
function fault(s:string,code:string,steps?:number){
  const e=create(s),out=run(e);eq(out.r.code,code);denied(out.r);eq(out.r.phase,"CANCELLED");
  if(steps!==undefined)eq(out.steps,steps);
  denied(call(e,"download"));return out;
}
const keys=(o:object)=>Object.keys(o).sort();
const expected={
 resumes:"id,user_id,title,content,created_at,updated_at,design",
 career_analyses:"id,user_id,analysis_type,target_role,language,score,result,engine_version,created_at",
 job_applications:"id,user_id,company,job_title,location,job_url,employment_type,work_mode,status,applied_at,interview_at,follow_up_at,notes,created_at,updated_at"
};
Deno.test("DERT-03 synthetic format and exact document keys",()=>{const e=create();ready(e);const d=doc(e);eq(VERSION,"1.0.0");eq(FORMAT_VERSION,"1.0");eq(d.export_engine_version,"1.0.0");eq(d.format_version,"1.0");eq(d.scope,"authenticated_user_application_data");eq(keys(d),"application,export_engine_version,format_version,exported_at,language,scope,account,summary,data,limitations".split(",").sort());});
Deno.test("DERT-04 exact three table and column allowlist",()=>{const e=create();ready(e);const d=doc(e);eq([...TABLES],Object.keys(expected));eq(keys(d.data),keys(expected));for(const t of TABLES){eq([...COLUMNS[t]],expected[t].split(","));for(const row of d.data[t])eq(keys(row),expected[t].split(",").sort());}});
Deno.test("DERT-05 exact synthetic profile projection",()=>{const e=create();ready(e);const d=doc(e);eq(keys(d.account),"id,email,created_at,updated_at,email_confirmed_at,last_sign_in_at".split(",").sort());eq(d.account.id,"synthetic-owner-1");eq(d.account.email,"synthetic-owner-1@example.invalid");});
Deno.test("DERT-06 six language selections only",()=>{eq([...LANGUAGES],["en","ro","it","de","fr","es"]);for(const l of LANGUAGES){const e=create("EMPTY");ready(e,1,l);eq(doc(e).language,l);}eq(prepare(create(),1,"xx").code,"INVALID_REQUEST");});
Deno.test("DERT-07 explicit consent",()=>{for(const v of [false,null,1,"true"])denied(prepare(create(),1,"en",v));eq(call(create(),"prepare",{expectedUserId:"synthetic-owner-1",language:"en"}).code,"INVALID_REQUEST");});
Deno.test("DERT-08 missing simulated auth",()=>{const e=create();call(e,"logout");eq(prepare(e).code,"AUTH_REQUIRED");denied(prepare(create("UNKNOWN")));});
Deno.test("DERT-09 foreign owner and isolated output",()=>{const e=create();eq(prepare(e,2).code,"SESSION_CHANGED");ready(e);const a=doc(e);call(e,"switch-account",2);ready(e,2);const b=doc(e);for(const t of TABLES){yes(a.data[t].every((r:{user_id:string})=>r.user_id==="synthetic-owner-1"));yes(b.data[t].every((r:{user_id:string})=>r.user_id==="synthetic-owner-2"));}eq(a.account.id,"synthetic-owner-1");eq(b.account.id,"synthetic-owner-2");});
Deno.test("DERT-10 foreign returned row",()=>{fault("FOREIGN_ROW","EXPORT_FAILED",1);});
Deno.test("DERT-11 missing owner",()=>{fault("MISSING_OWNER","INVALID_REQUEST",1);});
Deno.test("DERT-12 client replacement invalidates ready",()=>{const e=create();ready(e);const g=e.status().generation;call(e,"replace-client");eq(e.status().generation,g+1);denied(call(e,"download"));});
Deno.test("DERT-13 logout during preparation",()=>{const e=create();prepare(e);call(e,"step");call(e,"logout");eq(call(e,"step").code,"AUTH_REQUIRED");denied(call(e,"download"));});
Deno.test("DERT-14 account switch during preparation",()=>{const e=create();prepare(e);call(e,"step");call(e,"switch-account",2);denied(call(e,"step"));ready(e,2);eq(doc(e).account.id,"synthetic-owner-2");});
Deno.test("DERT-15 same owner session replacement",()=>{const e=create();ready(e);call(e,"replace-session");denied(call(e,"download"));ready(e);eq(doc(e).account.id,"synthetic-owner-1");});
Deno.test("DERT-16 recovery blocks",()=>{const e=create();ready(e);call(e,"recovery");eq(call(e,"download").code,"RECOVERY_ACTIVE");eq(prepare(e).code,"RECOVERY_ACTIVE");});
Deno.test("DERT-17 pagehide model invalidates",()=>{const e=create();ready(e);call(e,"pagehide");eq(call(e,"download").code,"SUSPENDED");call(e,"pageshow");denied(call(e,"download"));});
Deno.test("DERT-19 empty dataset",()=>{const e=create("EMPTY");eq(run(e).steps,3);const d=doc(e);for(const t of TABLES)eq(d.data[t],[]);});
Deno.test("DERT-20 multi-page completeness",()=>{const e=create();eq(run(e).steps,8);const d=doc(e);eq(d.data.resumes.map((r:{id:string})=>r.id),Array.from({length:205},(_,i)=>"synthetic-row-"+String(i+1).padStart(6,"0")));});
Deno.test("DERT-21 exact page and empty terminators",()=>{const e=create("EXACT_PAGE");eq(run(e).steps,6);const d=doc(e);for(const t of TABLES)eq(d.data[t].length,100);eq(LIMITS.pageSize,100);});
Deno.test("DERT-22 oversized page",()=>{fault("OVERSIZED_PAGE","EXPORT_FAILED",1);});
Deno.test("DERT-23 duplicate within page",()=>{fault("DUPLICATE_ROW","EXPORT_FAILED",1);});
Deno.test("DERT-24 duplicate across pages",()=>{fault("DUPLICATE_PAGE","EXPORT_FAILED",2);});
Deno.test("DERT-25 nonadvancing cursor",()=>{fault("DUPLICATE_PAGE","EXPORT_FAILED",2);});
Deno.test("DERT-26 backwards cursor",()=>{fault("BACKWARD_CURSOR","EXPORT_FAILED",2);});
Deno.test("DERT-27 invalid id",()=>{fault("INVALID_ID","EXPORT_FAILED",1);});
Deno.test("DERT-28 row ceiling must reach row 50001",()=>{eq(LIMITS.rowsPerTable,50000);fault("ROW_LIMIT","EXPORT_LIMIT",501);});
Deno.test("DERT-29 oversized table payload rejection",()=>{eq(LIMITS.bytes,20971520);fault("TABLE_BYTES","EXPORT_LIMIT",1);});
Deno.test("DERT-30 aggregate payload rejection after separate tables",()=>{fault("AGGREGATE_BYTES","EXPORT_LIMIT",7);});
Deno.test("DERT-31 final serialization limit after all pages",()=>{fault("FINAL_BYTES","EXPORT_LIMIT",8);});
Deno.test("DERT-32 query failure no partial output",()=>{fault("QUERY_ERROR","EXPORT_FAILED",1);});
Deno.test("DERT-33 virtual request timeout only",()=>{eq(LIMITS.requestMs,15000);fault("REQUEST_TIMEOUT","REQUEST_TIMEOUT",1);});
Deno.test("DERT-34 virtual preparation deadline and stale step",()=>{fault("PREPARATION_TIMEOUT","PREPARATION_TIMEOUT",1);const e=create();prepare(e);eq(call(e,"advance",119999).code,"OK");eq(call(e,"advance",1).code,"PREPARATION_TIMEOUT");denied(call(e,"step"));denied(call(e,"download"));});
Deno.test("DERT-35 unexpected fields denied",()=>{fault("EXTRA_FIELD","INVALID_REQUEST",1);});
Deno.test("DERT-36 cyclic nested values rejected",()=>{fault("MALFORMED_NESTED","EXPORT_FAILED",1);});
Deno.test("DERT-37 system credential projection excluded",()=>{const e=create();ready(e);const d=doc(e);for(const k of ["access_token","refresh_token","password","app_metadata","user_metadata","session"])yes(!JSON.stringify(d).includes('"'+k+'"'));});
Deno.test("DERT-38 sanitized exception and hostile input",()=>{const e=create();const r=e.apply(new Proxy({}, {ownKeys(){throw new Error("private diagnostic");}}));eq(r.code,"EXPORT_FAILED");yes(!JSON.stringify(r).includes("private diagnostic"));let invoked=false;const a={get action(){invoked=true;return "download";},value:null};eq(e.apply(a).code,"INVALID_REQUEST");eq(invoked,false);denied(e.apply({action:"prepare",value:null,owner:"foreign"}));});
Deno.test("DERT-39 synthetic no write authority and immutable exports",()=>{const e=create();yes(Object.isFrozen(e));yes(Object.isFrozen(e.status()));yes(Object.isFrozen(COLUMNS.resumes));yes(Object.isFrozen(SCENARIOS));for(const a of ["write","delete","persist","query"])denied(call(e,a));eq(e.status().databaseWritesAllowed,false);eq(e.status().persistentStorageAllowed,false);});
Deno.test("DERT-40 preferences excluded from synthetic scope",()=>{const e=create();ready(e);const d=doc(e);yes(!Object.hasOwn(d.data,"privacy_preferences"));denied(call(e,"query","privacy_preferences"));});
Deno.test("DERT-41 non-atomic limitation",()=>{const e=create();ready(e);yes(doc(e).limitations.includes("Separate reads, not an atomic database snapshot."));});
Deno.test("DERT-42 summary matches datasets",()=>{const e=create();ready(e);const d=doc(e);for(const t of TABLES)eq(d.summary[t],d.data[t].length);});
Deno.test("DERT-43 just before expiry",()=>{const e=create();ready(e);call(e,"advance",119999);eq(call(e,"download").code,"OK");});
Deno.test("DERT-44 exact expiry",()=>{const e=create();ready(e);call(e,"advance",120000);eq(call(e,"download").code,"EXPIRED");});
Deno.test("DERT-45 discard idempotent",()=>{const e=create();ready(e);const a=call(e,"cancel");eq(call(e,"cancel"),a);denied(call(e,"download"));});
Deno.test("DERT-46 cancel during preparation",()=>{const e=create();prepare(e);call(e,"step");call(e,"cancel");denied(call(e,"step"));denied(call(e,"download"));});
Deno.test("DERT-47 concurrent prepare model",()=>{const e=create();prepare(e);eq(prepare(e).code,"EXPORT_BUSY");eq(e.status().phase,"PREPARING");});
Deno.test("DERT-48 reentrant download model",()=>{const e=create();ready(e);let inner:Report|undefined;const cmd=new Proxy({action:"download",value:null},{ownKeys(t){inner=call(e,"download");return Reflect.ownKeys(t);}});eq(e.apply(cmd).code,"OK");eq(inner?.code,"EXPORT_BUSY");eq(inner?.json,undefined);});
Deno.test("DERT-49 consumed capability replay",()=>{const e=create();ready(e);eq(call(e,"download").code,"OK");eq(call(e,"download").code,"CONSUMED");});
Deno.test("DERT-50 stale owner download",()=>{const e=create();ready(e);call(e,"switch-account",2);denied(call(e,"download"));});
Deno.test("DERT-55 no automatic export in model",()=>{const e=create();eq(e.status().phase,"IDLE");denied(call(e,"download"));denied(call(e,"step"));});
Deno.test("DERT-56 synthetic deletion lock and no authority",()=>{const s=getSafeDataExportStatus();eq(s.securityLock,true);eq(s.deletionEnabled,false);eq(s.productionAuthorizationGranted,false);eq(s.deploymentAuthorized,false);eq(s.operationalGatesClosed,0);eq(s.historicalMcpBaseline,680);eq(s.historicalDeletionTests,100);eq(s.dertValidated,0);eq(s.wasDeferred,true);for(const scenario of SCENARIOS){const e=create(scenario);eq(e.status().operationalExportAuthorized,false);eq(e.status().providerNetworkAllowed,false);eq(e.status().securityLock,true);}});
