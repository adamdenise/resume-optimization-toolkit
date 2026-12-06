// @ts-nocheck
// Stage 06.9 V1.0.0; offline mocked candidate integration, not real Safari or P6.
// Source baseline 32728a36075c77f0995ee7a3fbd2f952ff784419
// Candidate blob 3f4753fce7b93b0cee791c14091f263783a41b4a
// Run: deno test --allow-read=security/account-deletion/data-export-release-candidate.js security/account-deletion/data-export-release-candidate_test.ts
// Known failing assertions intentionally retained. No network or real credentials.

const tests = [];
const test=(name,fn)=>tests.push({name,fn});
const assert=(v,m="assertion failed")=>{if(!v)throw Error(m)};
const eq=(a,b)=>assert(JSON.stringify(a)===JSON.stringify(b),"unexpected result");
const columns={resumes:"id,user_id,title,content,created_at,updated_at,design",career_analyses:"id,user_id,analysis_type,target_role,language,score,result,engine_version,created_at",job_applications:"id,user_id,company,job_title,location,job_url,employment_type,work_mode,status,applied_at,interview_at,follow_up_at,notes,created_at,updated_at"};
function fixture(table,id="000001",owner="owner-a"){return Object.assign(Object.fromEntries(columns[table].split(",").map(k=>[k,null])),{id,user_id:owner});}
function harness(source){
 let now=0,seq=0,session={user:{id:"owner-a"},access_token:"synthetic-marker-a"},callback,language="en";
 const timers=new Map(),events={},urls=new Map(),revoked=[],anchors=[],queries=[],ready=[];
 const h={rows:{},queryHook:null,share:null,clickHook:null,queries,urls,revoked,anchors,ready,aborted:0,clock:n=>{now+=n},advance(n){now+=n;for(const [id,t] of [...timers])if(t.at<=now&&timers.delete(id))t.fn()},emit(e,s=session){session=s;callback?.(e,s)},lang(l){language=l},event(e){events[e]?.()},replace(){window.worknelySupabase={...client}},prepare(){return h.api.prepareExport({consent:true,expectedUserId:"owner-a"})}};
 const client={auth:{getUser:async()=>({data:{user:session?.user?{...session.user,email:"fixture@example.invalid",access_token:"synthetic-excluded"}:null}}),getSession:async()=>({data:{session}}),onAuthStateChange(fn){callback=fn;return {data:{subscription:{unsubscribe(){}}}}}},from(table){const q={table,select(v){this.cols=v;return this},eq(k,v){this.owner=[k,v];return this},order(k,v){this.sort=[k,v];return this},limit(v){this.cap=v;return this},gt(k,v){this.cursor=v;return this},abortSignal(s){s.addEventListener("abort",()=>h.aborted++);return this},then(resolve,reject){queries.push(this);const result=()=>({data:(h.rows[table]||[]).filter(r=>!this.cursor||r.id>this.cursor).slice(0,this.cap)});return Promise.resolve().then(()=>h.queryHook?h.queryHook(this,result):result()).then(resolve,reject)}};return q}};
 const window={worknelySupabase:client,WorknelyLocalization:{getLanguage:()=>language},addEventListener:(e,f)=>events[e]=f};
 const document={documentElement:{lang:"en"},getElementById:()=>null,dispatchEvent:e=>ready.push(e),body:{appendChild:a=>anchors.push(a)},createElement:()=>({style:{},click(){h.clickHook?.()},remove(){this.removed=true}})};
 const navigator={canShare:()=>!!h.share,share:args=>h.share(args)};
 class MockBlob{constructor(parts){this.text=parts.join("");this.size=new TextEncoder().encode(this.text).length}}
 class MockFile{constructor(parts,name){this.parts=parts;this.name=name}}
 class MockAbort{constructor(){const listeners=[];this.signal={addEventListener:(_,fn)=>listeners.push(fn)};this.abort=()=>listeners.forEach(fn=>fn())}}
 class MockDate extends Date{static now(){return now}}
 new Function("window","document","navigator","URL","Blob","File","AbortController","performance","setTimeout","clearTimeout","CustomEvent","Date","TextEncoder",source)(window,document,navigator,{createObjectURL:b=>{const u="mock:"+ ++seq;urls.set(u,b);return u},revokeObjectURL:u=>{revoked.push(u);urls.delete(u)}},MockBlob,MockFile,MockAbort,{now:()=>now},(fn,ms)=>{const id=++seq;timers.set(id,{fn,at:now+ms});return id},id=>timers.delete(id),class{constructor(type,opts){this.type=type;this.detail=opts.detail}},MockDate,TextEncoder);
 h.api=window.WorknelyDataExportReleaseCandidate;return h;
}
const flush=async()=>{for(let i=0;i<100;i++)await Promise.resolve()};
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve}};
test("RC01 independent release pin",async s=>{const h=harness(s);eq(h.api.version,"7.21.3.6-rc.3");eq(h.ready[0].detail.version,"7.21.3.6-rc.3");eq(h.api.selfTest("7.21.3.6-rc.3").failed,0);eq(h.api.selfTest("wrong").failed,1)});
test("RC02 consent and owner",async s=>{const h=harness(s);assert(!(await h.api.prepareExport({consent:false,expectedUserId:"owner-a"})).ok);assert(!(await h.api.prepareExport({consent:true,expectedUserId:"foreign"})).ok);eq(h.queries.length,0)});
test("RC03 projection and handoff",async s=>{const h=harness(s);h.rows.resumes=[fixture("resumes")];const f=await h.prepare();assert(f.ok);const d=await f.download();eq(d,{ok:true,initiated:true,method:"browser-download"});const doc=JSON.parse([...h.urls.values()][0].text);eq(doc.export_engine_version,"7.21.3.6-rc.3");eq(doc.format_version,"1.0");eq(doc.summary.resumes,1);assert(!("access_token" in doc.account));assert(h.anchors[0].removed);assert(!(await f.download()).ok);h.advance(60000);eq(h.urls.size,0)});
test("RC04 exact page and terminator",async s=>{const h=harness(s);h.rows.resumes=Array.from({length:100},(_,i)=>fixture("resumes",String(i).padStart(6,"0")));const f=await h.prepare();assert(f.ok);eq(f.counts.resumes,100);eq(h.queries.filter(q=>q.table==="resumes").length,2);for(const q of h.queries){eq(q.cols,columns[q.table]);eq(q.owner,["user_id","owner-a"]);eq(q.cap,100)}});
for(const [name,mutate] of [["foreign",r=>r.user_id="foreign"],["extra",r=>r.secret="synthetic"],["missing",r=>delete r.user_id],["nested cycle",r=>{r.content={};r.content.loop=r.content}],["nested depth",r=>{r.content=Array.from({length:18}).reduce(x=>[x],null)}],["invalid id",r=>r.id=""]])test("RC reject "+name,async s=>{const h=harness(s),r=fixture("resumes");mutate(r);h.rows.resumes=[r];assert(!(await h.prepare()).ok);eq(h.urls.size,0)});
test("RC duplicate page",async s=>{const h=harness(s);h.queryHook=q=>({data:q.table==="resumes"?[fixture("resumes")]:[]});assert(!(await h.prepare()).ok)});
test("RC oversized page",async s=>{const h=harness(s);h.queryHook=()=>({data:Array.from({length:101},(_,i)=>fixture("resumes",String(i)))});assert(!(await h.prepare()).ok)});
for(const action of ["cancel","replace","session","logout","pagehide","recovery"])test("RC stale "+action,async s=>{const h=harness(s),d=deferred();h.queryHook=()=>d.promise;const p=h.prepare();await flush();assert(h.queries.length>0);if(action==="cancel")h.api.cancelExport();if(action==="replace")h.replace();if(action==="session")h.emit("TOKEN_REFRESHED",{user:{id:"owner-a"},access_token:"synthetic-marker-b"});if(action==="logout")h.emit("SIGNED_OUT",null);if(action==="pagehide")h.event("pagehide");if(action==="recovery")h.emit("PASSWORD_RECOVERY");d.resolve({data:[]});assert(!(await p).ok);eq(h.urls.size,0)});
test("RC request timeout and late response",async s=>{const h=harness(s),d=deferred();h.queryHook=()=>d.promise;const p=h.prepare();await flush();h.advance(15000);assert(!(await p).ok);assert(h.aborted>0);d.resolve({data:[]});await flush();eq(h.urls.size,0)});
test("RC delayed timer deadline",async s=>{const h=harness(s),d=deferred();h.queryHook=(q,result)=>q.table==="resumes"?d.promise:result();const p=h.prepare();await flush();h.clock(15001);h.queryHook=null;d.resolve({data:[]});assert(!(await p).ok,"request accepted after deadline")});
test("RC exact expiry",async s=>{const h=harness(s),f=await h.prepare();assert(f.ok);h.clock(120000);assert(!(await f.download()).ok)});
test("RC discard",async s=>{const h=harness(s),f=await h.prepare();assert(f.ok);f.discard();f.discard();assert(!(await f.download()).ok)});
test("RC concurrent preparation",async s=>{const h=harness(s),d=deferred();h.queryHook=()=>d.promise;const p=h.prepare();await flush();eq((await h.prepare()).code,"EXPORT_BUSY");h.api.cancelExport();assert(!(await p).ok);d.resolve({data:[]})});
test("RC native rejection no fallback",async s=>{const h=harness(s);h.share=()=>Promise.reject(Error("synthetic rejection"));const f=await h.prepare();assert(f.ok);assert(!(await f.download()).ok);eq(h.urls.size,0);assert(!(await f.download()).ok)});
test("RC native concurrency and cancellation",async s=>{const h=harness(s),d=deferred();h.share=()=>d.promise;const f=await h.prepare();assert(f.ok);const p=f.download();eq((await f.download()).code,"EXPORT_BUSY");h.api.cancelExport();const next=await h.prepare();d.resolve();await p;assert(next.ok,"cancelled native share blocks new preparation")});
test("RC URL cancellation",async s=>{const h=harness(s),f=await h.prepare();assert(f.ok);assert((await f.download()).ok);h.api.cancelExport();eq(h.urls.size,0)});
test("RC six languages",async s=>{const h=harness(s);for(const l of ["en","ro","it","de","fr","es"]){h.lang(l);eq(h.api.getLanguage(),l);assert(h.api.translate("EXPORT_READY").length>0)}});
test("RC aggregate bytes",async s=>{const h=harness(s);for(const t of Object.keys(columns)){const r=fixture(t);r[ t==="resumes"?"content":t==="career_analyses"?"result":"notes"]="x".repeat(8*1024*1024);h.rows[t]=[r]}assert(!(await h.prepare()).ok)});

const source = await Deno.readTextFile(new URL("./data-export-release-candidate.js", import.meta.url));
for(const t of tests) Deno.test(t.name,()=>t.fn(source));
