// @ts-nocheck
// Stage 06.10.5.4 V1.0.0. Exact rc.4 target; native Deno TextEncoder, virtual browser/auth/time.
// No engine instrumentation, source rewriting, actual native share or live requests.
// Historical RC/RB/PC assertions copied from pinned sources into this separate file.
// Three old expectations replaced with stronger quarantine contract; RC01/RC03 release pins updated.
// NS partial/deferred inventory is recorded independently by workflow; no dummy or ignored tests.
const tests=[];
const test=(name,fn)=>tests.push({name,fn});
const assert=(v,m="assertion failed")=>{if(!v)throw Error(m)};
const eq=(a,b)=>assert(JSON.stringify(a)===JSON.stringify(b),"unexpected result");
const columns={resumes:"id,user_id,title,content,created_at,updated_at,design",career_analyses:"id,user_id,analysis_type,target_role,language,score,result,engine_version,created_at",job_applications:"id,user_id,company,job_title,location,job_url,employment_type,work_mode,status,applied_at,interview_at,follow_up_at,notes,created_at,updated_at"};
function fixture(table,id="000001",owner="owner-a"){return Object.assign(Object.fromEntries(columns[table].split(",").map(k=>[k,null])),{id,user_id:owner});}
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
const flush=async()=>{for(let i=0;i<100;i++)await Promise.resolve()};
async function completed(p){
 let done=false,value,error;
 p.then(v=>{done=true;value=v},e=>{done=true;error=e});
 for(let i=0;i<100&&!done;i++)await Promise.resolve();
 assert(done,"logical completion did not settle within microtask barrier");
 if(error)throw error;
 return value;
}
function harness(source){
 let mono=0,wall=0,seq=0,session={user:{id:"owner-a"},access_token:"synthetic-marker-a"},callback,language="en";
 const timers=new Map(),events={},urls=new Map(),revoked=[],anchors=[],queries=[],ready=[],subscriptions=[];
 const h={rows:{},queryHook:null,share:null,clickHook:null,fileHook:null,clearHook:null,removeHook:null,revokeHook:null,queries,urls,revoked,anchors,ready,timers,subscriptions,aborted:0,authReads:0,nativeCalls:0,storageAttempts:0,networkAttempts:0,listenerCount:0,
 clock(n){mono+=n;wall+=n},wall(n){wall+=n},advance(n){mono+=n;wall+=n;for(const [id,t] of [...timers])if(t.at<=mono&&timers.delete(id))t.fn()},
 emit(e,s=session){session=s;callback?.(e,s)},lang(l){language=l},event(e,detail={}){events[e]?.(detail)},replace(){window.worknelySupabase={...client}},
 prepare(uid="owner-a"){return h.api.prepareExport({consent:true,expectedUserId:uid})}};
 const client={auth:{
 getUser:async()=>{h.authReads++;return {data:{user:session?.user?{...session.user,email:"fixture@example.invalid",access_token:"synthetic-excluded"}:null}}},
 getSession:async()=>{h.authReads++;return {data:{session}}},
 onAuthStateChange(fn){callback=fn;subscriptions.push(fn);return {data:{subscription:{unsubscribe(){}}}}}
 },from(table){
 const q={table,select(v){this.cols=v;return this},eq(k,v){this.owner=[k,v];return this},order(k,v){this.sort=[k,v];return this},limit(v){this.cap=v;return this},gt(k,v){this.cursor=v;return this},abortSignal(s){s.addEventListener("abort",()=>h.aborted++);return this},then(resolve,reject){queries.push(this);const result=()=>({data:(h.rows[table]||[]).filter(r=>!this.cursor||r.id>this.cursor).slice(0,this.cap)});return Promise.resolve().then(()=>h.queryHook?h.queryHook(this,result):result()).then(resolve,reject)}};return q
 }};
 const forbiddenStorage=new Proxy({}, {get(){h.storageAttempts++;throw Error("storage forbidden")},set(){h.storageAttempts++;throw Error("storage forbidden")}});
 const forbiddenNetwork=()=>{h.networkAttempts++;throw Error("network forbidden")};
 const window={worknelySupabase:client,WorknelyLocalization:{getLanguage:()=>language},addEventListener:(e,f)=>{h.listenerCount++;events[e]=f},localStorage:forbiddenStorage,sessionStorage:forbiddenStorage,indexedDB:forbiddenStorage,fetch:forbiddenNetwork};
 const document={documentElement:{lang:"en"},getElementById:()=>null,dispatchEvent:e=>ready.push(e),body:{appendChild:a=>anchors.push(a)},createElement:()=>({style:{},click(){h.clickHook?.()},remove(){h.removeHook?.();this.removed=true}})};
 const navigator={canShare:()=>!!h.share,share:args=>{h.nativeCalls++;return h.share(args)}};
 class MockBlob{constructor(parts){this.text=parts.join("");this.size=new TextEncoder().encode(this.text).byteLength}}
 class MockFile{constructor(parts,name){h.fileHook?.();this.parts=parts;this.name=name}}
 class MockAbort{constructor(){const listeners=[];this.signal={addEventListener:(_,fn)=>listeners.push(fn)};this.abort=()=>listeners.forEach(fn=>fn())}}
 class MockDate extends Date{constructor(...args){super(...(args.length?args:[wall]))}static now(){return wall}}
 const mockURL={createObjectURL:b=>{const u="mock:"+ ++seq;urls.set(u,b);return u},revokeObjectURL:u=>{h.revokeHook?.(u);revoked.push(u);urls.delete(u)}};
 const run=()=>new Function("window","document","navigator","URL","Blob","File","AbortController","performance","setTimeout","clearTimeout","CustomEvent","Date","TextEncoder","localStorage","sessionStorage","indexedDB","fetch",source)(window,document,navigator,mockURL,MockBlob,MockFile,MockAbort,{now:()=>mono},(fn,ms)=>{const id=++seq;timers.set(id,{fn,at:mono+ms});return id},id=>{h.clearHook?.(id);timers.delete(id)},class{constructor(type,opts){this.type=type;this.detail=opts.detail}},MockDate,TextEncoder,forbiddenStorage,forbiddenStorage,forbiddenStorage,forbiddenNetwork);
 run();h.api=window.WorknelyDataExportReleaseCandidateRC4;h.window=window;h.navigator=navigator;h.document=document;h.reloadSameRealm=run;return h;
}
async function readyFile(h){const f=await h.prepare();assert(f.ok,"prepare must succeed");return f}
async function pending(h){const d=deferred();h.share=()=>d.promise;const f=await readyFile(h);const p=f.download();return {d,f,p}}
function state(h,n,logical,blocked){const s=h.api.getState();eq(s.nativeSettlementState,n);eq(s.handoffPending,logical);eq(s.exportAdmissionBlocked,blocked)}
async function denied(h,uid="owner-a"){const q=h.queries.length,a=h.authReads;eq((await h.prepare(uid)).code,"EXPORT_BUSY");eq(h.queries.length,q);eq(h.authReads,a)}
function failed(r){eq(r.ok,false);eq(r.code,"DOWNLOAD_FAILED");assert(!Object.hasOwn(r,"initiated"));assert(!Object.hasOwn(r,"method"))}
function noFallback(h){eq(h.urls.size,0);eq(h.anchors.length,0)}
async function settleCancelled(h,x,reject=false){if(reject)x.d.reject(Error("synthetic native rejection"));else x.d.resolve();await flush();state(h,"none",false,false)}
function success(r,method="native-share"){eq(r,{ok:true,initiated:true,method})}

// Historical mapping: RC01 and RC03 release pin, RC native concurrency/RB17/RB18 stronger semantics.
test("RC01 independent release pin",async s=>{const h=harness(s);eq(h.api.version,"7.21.3.6-rc.4");eq(h.ready[0].type,"worknely:dataexportcandidaterc4ready");eq(h.ready[0].detail.version,"7.21.3.6-rc.4");eq(h.api.selfTest("7.21.3.6-rc.4").failed,0);eq(h.api.selfTest("7.21.3.6-rc.3").failed,1);assert(!("WorknelyDataExport" in h.window)&&!("WorknelyDataExportReleaseCandidate" in h.window))});
test("RC02 consent and owner",async s=>{const h=harness(s);assert(!(await h.api.prepareExport({consent:false,expectedUserId:"owner-a"})).ok);assert(!(await h.api.prepareExport({consent:true,expectedUserId:"foreign"})).ok);eq(h.queries.length,0)});
test("RC03 projection and handoff",async s=>{const h=harness(s);h.rows.resumes=[fixture("resumes")];const f=await h.prepare();assert(f.ok);const d=await f.download();eq(d,{ok:true,initiated:true,method:"browser-download"});const doc=JSON.parse([...h.urls.values()][0].text);eq(doc.export_engine_version,"7.21.3.6-rc.4");eq(doc.format_version,"1.0");eq(doc.summary.resumes,1);assert(!("access_token" in doc.account));assert(h.anchors[0].removed);assert(!(await f.download()).ok);h.advance(60000);eq(h.urls.size,0)});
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
test("RC native concurrency and cancellation",async s=>{const h=harness(s),x=await pending(h);eq((await x.f.download()).code,"EXPORT_BUSY");h.api.cancelExport();failed(await completed(x.p));await denied(h);state(h,"quarantined",false,true);await settleCancelled(h,x);const f=await readyFile(h);f.discard()});
test("RC URL cancellation",async s=>{const h=harness(s),f=await h.prepare();assert(f.ok);assert((await f.download()).ok);h.api.cancelExport();eq(h.urls.size,0)});
test("RC six languages",async s=>{const h=harness(s);for(const l of ["en","ro","it","de","fr","es"]){h.lang(l);eq(h.api.getLanguage(),l);assert(h.api.translate("EXPORT_READY").length>0)}});
test("RC aggregate bytes",async s=>{const h=harness(s);for(const t of Object.keys(columns)){const r=fixture(t);r[ t==="resumes"?"content":t==="career_analyses"?"result":"notes"]="x".repeat(8*1024*1024);h.rows[t]=[r]}assert(!(await h.prepare()).ok)});


const limit=20*1024*1024;
const ids=n=>Array.from({length:n},(_,i)=>fixture("resumes",String(i).padStart(6,"0")));
function pages(h,n,all=false){h.queryHook=q=>{const count=all||q.table==="resumes"?n:0;const start=q.cursor?Number(q.cursor)+1:0;return {data:Array.from({length:Math.max(0,Math.min(100,count-start))},(_,i)=>fixture(q.table,String(start+i).padStart(6,"0")))}}}
test("RB01 exact 50000 rows",async s=>{const h=harness(s);pages(h,50000);const f=await h.prepare();assert(f.ok);eq(f.counts.resumes,50000);eq(h.queries.length,503);f.discard()});
test("RB02 row 50001 denied",async s=>{const h=harness(s);pages(h,50001);const f=await h.prepare();eq(f.code,"EXPORT_LIMIT");eq(h.queries.length,501)});
// Full 150000 rows cannot reach the page ceiling with this schema and aggregate budget.
// Independently calculate first page crossing the compact UTF-8 limit, then require fail-closed.
// Exact page ceiling remains unexercised; do not claim independent page-limit coverage.
test("RB03 aggregate limit precedes 1503 page ceiling",async s=>{const h=harness(s);pages(h,50000,true);let bytes=0,expected=0,crossed=false;outer:for(const table of Object.keys(columns)){for(let start=0;start<=50000;start+=100){expected++;for(let i=start;i<Math.min(start+100,50000);i++){bytes+=new TextEncoder().encode(JSON.stringify(fixture(table,String(i).padStart(6,"0")))).byteLength;if(bytes>limit){crossed=true;break outer}}}}assert(crossed&&expected<1503);const f=await h.prepare();eq(f.code,"EXPORT_LIMIT");eq(h.queries.length,expected);eq(h.urls.size,0);assert(!f.download)});
test("RB04 exact nested depth 16",async s=>{const h=harness(s),r=fixture("resumes");r.content=Array.from({length:16}).reduce(x=>[x],null);h.rows.resumes=[r];assert((await h.prepare()).ok)});
test("RB05 nested depth 17 denied",async s=>{const h=harness(s),r=fixture("resumes");r.content=Array.from({length:17}).reduce(x=>[x],null);h.rows.resumes=[r];eq((await h.prepare()).code,"EXPORT_LIMIT")});
test("RB06 exact 100000 nodes",async s=>{const h=harness(s),r=fixture("resumes");r.content=Array(99993).fill(null);h.rows.resumes=[r];assert((await h.prepare()).ok)});
test("RB07 100001 nodes denied",async s=>{const h=harness(s),r=fixture("resumes");r.content=Array(99994).fill(null);h.rows.resumes=[r];eq((await h.prepare()).code,"EXPORT_LIMIT")});
test("RB08 accessor rejected",async s=>{const h=harness(s),r=fixture("resumes");let called=false;Object.defineProperty(r,"content",{enumerable:true,get(){called=true;return null}});h.rows.resumes=[r];assert(!(await h.prepare()).ok);assert(!called)});
test("RB09 exact final bytes",async s=>{const h=harness(s),r=fixture("resumes");r.content="";h.rows.resumes=[r];const f=await h.prepare();assert(f.ok);const n=limit-f.size;f.discard();r.content="x".repeat(n);const g=await h.prepare();assert(g.ok);eq(g.size,limit);g.discard()});
test("RB10 final bytes plus one",async s=>{const h=harness(s),r=fixture("resumes");r.content="";h.rows.resumes=[r];const f=await h.prepare();assert(f.ok);f.discard();r.content="x".repeat(limit-f.size+1);eq((await h.prepare()).code,"EXPORT_LIMIT")});
test("RB11 UTF8 byte accounting",async s=>{const h=harness(s),r=fixture("resumes");r.content="";h.rows.resumes=[r];const f=await h.prepare();assert(f.ok);f.discard();r.content="é".repeat(Math.floor((limit-f.size)/2)+1);eq((await h.prepare()).code,"EXPORT_LIMIT")});
for(const ms of [14999,15000,15001])test("RB request deadline "+ms,async s=>{const h=harness(s),d=deferred();h.queryHook=()=>d.promise;const p=h.prepare();await flush();assert(h.queries.length>0);h.clock(ms);h.queryHook=null;d.resolve({data:[]});eq((await p).ok,ms<15000)});
test("RB15 overall deadline",async s=>{const h=harness(s);h.queryHook=(q,result)=>{h.clock(14000);return result()};pages(h,1000);const orig=h.queryHook;h.queryHook=(q,result)=>{h.clock(14000);return orig(q,result)};assert(!(await h.prepare()).ok)});
test("RB16 generation fencing",async s=>{const h=harness(s),d=deferred();h.queryHook=()=>d.promise;const p=h.prepare();await flush();h.api.cancelExport();h.queryHook=null;const next=await h.prepare();assert(next.ok);d.resolve({data:[]});assert(!(await p).ok);assert((await next.download()).ok)});
test("RB17 native late settlement",async s=>{const h=harness(s),x=await pending(h);h.api.cancelExport();failed(await completed(x.p));await denied(h);state(h,"quarantined",false,true);await settleCancelled(h,x);h.share=null;success(await (await readyFile(h)).download(),"browser-download")});
test("RB18 native old settlement cannot unlock new handoff",async s=>{const h=harness(s),a=await pending(h);h.api.cancelExport();failed(await completed(a.p));await denied(h);await settleCancelled(h,a);const b=await pending(h);a.d.resolve();a.f.discard();await flush();state(h,"pending",true,true);await denied(h);b.d.resolve();success(await completed(b.p));state(h,"none",false,false)});


async function checkPages(source,counts,expectedPages,expectedOK){
 const h=harness(source);
 assert(Object.values(counts).reduce((a,b)=>a+b,3)===expectedPages);
 assert(expectedOK===(expectedPages<=1503));
 let compactRowBytes=0;
 for(const [table,count] of Object.entries(counts)){
   assert(count<50000);
   for(let i=1;i<=count;i++){
     compactRowBytes+=new TextEncoder().encode(JSON.stringify(fixture(table,String(i).padStart(6,"0")))).byteLength;
   }
 }
 assert(compactRowBytes<limit/10,"byte ceiling must not mask page boundary");
 h.queryHook=q=>{
   const i=q.cursor?Number(q.cursor)+1:1;
   return {data:i<=counts[q.table]?[fixture(q.table,String(i).padStart(6,"0"))]:[]};
 };
 const f=await h.prepare();
 const expectedQueries=Math.min(expectedPages,1503);
 try{
   eq(h.queries.length,expectedQueries);
   let pos=0;
   for(const [table,count] of Object.entries(counts)){
     for(let i=0;i<=count&&pos<expectedQueries;i++,pos++){
       const q=h.queries[pos];
       eq(q.table,table);eq(q.cols,columns[table]);eq(q.owner,["user_id","owner-a"]);eq(q.sort,["id",{"ascending":true}]);eq(q.cap,100);
       eq(q.cursor,i?String(i).padStart(6,"0"):undefined);
     }
   }
   eq(pos,expectedQueries);
   eq(h.urls.size,0);eq(h.anchors.length,0);
   if(expectedOK){
     assert(f.ok===true);eq(f.counts,counts);
     assert(Number.isInteger(f.size)&&f.size>0&&f.size<limit);
     assert(typeof f.download==="function"&&typeof f.discard==="function");
   }else{
     assert(f.ok===false);eq(f.code,"EXPORT_LIMIT");
     assert(typeof f.download==="undefined"&&typeof f.discard==="undefined");
     assert(!Object.hasOwn(f,"counts")&&!Object.hasOwn(f,"filename")&&!Object.hasOwn(f,"size"));
     eq(h.queries.at(-1).table,"job_applications");
     eq(h.queries.at(-1).cursor,"000500");
   }
 }finally{f.discard?.();}
 assert(h.urls.size===0&&h.anchors.length===0);
}
test("PC01 independent 1499 pages allowed",s=>checkPages(s,{resumes:498,career_analyses:499,job_applications:499},1499,true));
test("PC02 independent 1503 pages allowed",s=>checkPages(s,{resumes:500,career_analyses:500,job_applications:500},1503,true));
test("PC03 independent 1504th page blocked before query",s=>checkPages(s,{resumes:500,career_analyses:500,job_applications:501},1504,false));


test("NS-01 synchronous reservation and original invocation",async s=>{const h=harness(s),d=deferred();let seen=false;h.share=()=>{state(h,"reserved",true,true);seen=true;return d.promise};const f=await readyFile(h),p=f.download();assert(seen);eq(h.nativeCalls,1);state(h,"pending",true,true);d.resolve();success(await completed(p))});
test("NS-02 pending blocks reads",async s=>{const h=harness(s),x=await pending(h);await denied(h);x.d.resolve();success(await completed(x.p))});
test("NS-03 repeat gesture blocked",async s=>{const h=harness(s),x=await pending(h);eq((await x.f.download()).code,"EXPORT_BUSY");eq(h.nativeCalls,1);await denied(h);x.d.resolve();success(await completed(x.p))});
test("NS-04 native fulfillment strict outcome",async s=>{const h=harness(s),x=await pending(h);x.d.resolve();success(await completed(x.p));state(h,"none",false,false);eq(h.timers.size,0);noFallback(h)});
test("NS-05 native rejection no fallback",async s=>{const h=harness(s),x=await pending(h);x.d.reject(Error("private fixture"));failed(await completed(x.p));state(h,"none",false,false);noFallback(h)});
test("NS-06 AbortError sanitized",async s=>{const h=harness(s),x=await pending(h);x.d.reject(Object.assign(Error("private fixture"),{name:"AbortError"}));const r=await completed(x.p);failed(r);assert(!JSON.stringify(r).includes("private fixture"));noFallback(h)});
test("NS-07 missing share browser path",async s=>{const h=harness(s);h.navigator.share=undefined;success(await (await readyFile(h)).download(),"browser-download");eq(h.nativeCalls,0);h.advance(60000);eq(h.urls.size,0)});
test("NS-08 canShare false browser path",async s=>{const h=harness(s);h.share=()=>{throw Error("must not invoke")};h.navigator.canShare=()=>false;success(await (await readyFile(h)).download(),"browser-download");eq(h.nativeCalls,0)});
test("NS-09 canShare throw before invocation",async s=>{const h=harness(s);h.navigator.canShare=()=>{throw Error("fixture")};success(await (await readyFile(h)).download(),"browser-download");eq(h.nativeCalls,0)});
test("NS-10 reentrant cancellation canShare",async s=>{const h=harness(s);h.navigator.canShare=()=>{h.api.cancelExport();return true};failed(await (await readyFile(h)).download());eq(h.nativeCalls,0);noFallback(h)});
test("NS-11 File constructor invalidation",async s=>{const h=harness(s);h.fileHook=()=>h.api.cancelExport();failed(await (await readyFile(h)).download());eq(h.nativeCalls,0);noFallback(h)});
test("NS-12 reentrant share cancellation",async s=>{const h=harness(s),d=deferred();h.share=()=>{state(h,"reserved",true,true);h.api.cancelExport();return d.promise};const f=await readyFile(h);failed(await completed(f.download()));state(h,"quarantined",false,true);await denied(h);d.resolve();await flush();state(h,"none",false,false)});
test("NS-13 synchronous throw uncertain",async s=>{const h=harness(s);h.share=()=>{throw Error("ambiguous fixture")};failed(await (await readyFile(h)).download());state(h,"uncertain",false,true);await denied(h);noFallback(h)});
test("NS-14 malformed return uncertain",async s=>{for(const value of [null,7,{get then(){throw Error("must not read")}}]){const h=harness(s);h.share=()=>value;failed(await (await readyFile(h)).download());state(h,"uncertain",false,true);await denied(h);noFallback(h)}});
test("NS-15 logical cancel independent settlement",async s=>{const h=harness(s),x=await pending(h);let settled=false;x.d.promise.then(()=>settled=true);h.api.cancelExport();failed(await completed(x.p));assert(!settled);state(h,"quarantined",false,true);await settleCancelled(h,x)});
test("NS-16 repeated cancel idempotent",async s=>{const h=harness(s),x=await pending(h);h.api.cancelExport();h.api.cancelExport();failed(await completed(x.p));h.api.cancelExport();state(h,"quarantined",false,true);eq(h.nativeCalls,1);eq(h.timers.size,0);await settleCancelled(h,x)});
test("NS-17 quarantine blocks new reads",async s=>{const h=harness(s),x=await pending(h);h.api.cancelExport();failed(await completed(x.p));await denied(h);await settleCancelled(h,x)});
test("NS-18 discard own pending",async s=>{const h=harness(s),x=await pending(h);x.f.discard();failed(await completed(x.p));state(h,"quarantined",false,true);await settleCancelled(h,x)});
test("NS-19 discard old success harmless",async s=>{const h=harness(s),a=await pending(h);a.d.resolve();success(await completed(a.p));const b=await pending(h);a.f.discard();state(h,"pending",true,true);b.d.resolve();success(await completed(b.p))});
test("NS-20 late fulfillment after cancellation",async s=>{const h=harness(s),x=await pending(h);h.api.cancelExport();const r=await completed(x.p);failed(r);await settleCancelled(h,x);failed(r);eq(h.nativeCalls,1)});
test("NS-21 late rejection after cancellation",async s=>{const h=harness(s),x=await pending(h);h.api.cancelExport();failed(await completed(x.p));await settleCancelled(h,x,true);noFallback(h)});
test("NS-22 settled record blocks through cleanup",async s=>{const h=harness(s),x=await pending(h);let seen=false;h.clearHook=()=>{state(h,"settled",true,true);seen=true};x.d.resolve();success(await completed(x.p));assert(seen);state(h,"none",false,false)});
test("NS-23 cleanup throw fails closed",async s=>{const h=harness(s),x=await pending(h);h.clearHook=()=>{throw Error("synthetic timer cleanup")};x.d.resolve();failed(await completed(x.p));state(h,"uncertain",false,true);await denied(h)});
test("NS-24 never settled original stays blocked",async s=>{const h=harness(s),x=await pending(h);h.api.cancelExport();failed(await completed(x.p));h.advance(3600000);state(h,"quarantined",false,true);await denied(h);eq(h.nativeCalls,1);x.d.resolve();await flush()});
test("NS-25 119999ms not expired",async s=>{const h=harness(s),x=await pending(h);h.advance(119999);state(h,"pending",true,true);x.d.resolve();success(await completed(x.p))});
test("NS-26 120000ms expires logical only",async s=>{const h=harness(s),x=await pending(h);h.advance(120000);failed(await completed(x.p));state(h,"quarantined",false,true);await settleCancelled(h,x)});
test("NS-27 delayed expiry timer guard",async s=>{const h=harness(s),x=await pending(h);h.clock(120001);x.d.resolve();failed(await completed(x.p));state(h,"none",false,false)});
test("NS-28 wall clock first observed guard",async s=>{const h=harness(s),x=await pending(h);h.wall(120000);assert(h.api.getState().exportAdmissionBlocked);failed(await completed(x.p));state(h,"quarantined",false,true);await settleCancelled(h,x)});
test("NS-30 engine locale during quarantine",async s=>{const h=harness(s),x=await pending(h);h.api.cancelExport();failed(await completed(x.p));for(const l of ["en","ro","it","de","fr","es"]){h.lang(l);eq(h.api.getLanguage(),l);const r=await h.prepare();eq(r.code,"EXPORT_BUSY");eq(r.message,h.api.translate("EXPORT_BUSY"));state(h,"quarantined",false,true)}await settleCancelled(h,x)});
test("NS-31 refresh retains original record",async s=>{const h=harness(s),x=await pending(h);h.emit("TOKEN_REFRESHED",{user:{id:"owner-a"},access_token:"synthetic-marker-b"});failed(await completed(x.p));state(h,"quarantined",false,true);await denied(h);await settleCancelled(h,x);assert((await h.prepare()).ok)});
test("NS-32 logout different owner",async s=>{const h=harness(s),x=await pending(h);h.emit("SIGNED_OUT",null);h.emit("SIGNED_IN",{user:{id:"owner-b"},access_token:"synthetic-marker-b"});failed(await completed(x.p));await denied(h,"owner-b");await settleCancelled(h,x);assert(!(await h.prepare()).ok);const f=await h.prepare("owner-b");assert(f.ok);f.discard()});
test("NS-33 client replacement and recovery",async s=>{for(const mode of ["replace","recovery"]){const h=harness(s),x=await pending(h);if(mode==="replace"){h.replace();h.api.getState()}else h.emit("PASSWORD_RECOVERY");failed(await completed(x.p));state(h,"quarantined",false,true);await denied(h);x.d.resolve();await flush();eq(h.api.getState().nativeSettlementState,"none");if(mode==="recovery")await denied(h)}});
test("NS-35 repeated old promise resolution",async s=>{const h=harness(s),a=await pending(h);h.api.cancelExport();failed(await completed(a.p));await settleCancelled(h,a);const b=await pending(h);a.d.resolve();a.d.reject(Error("ignored repeat"));await flush();state(h,"pending",true,true);await denied(h);b.d.resolve();success(await completed(b.p))});
test("NS-36 serialized cleanup and stale discard",async s=>{const h=harness(s),a=await pending(h);h.api.cancelExport();eq((await h.prepare()).code,"EXPORT_BUSY");failed(await completed(a.p));await settleCancelled(h,a);const b=await pending(h);a.f.discard();state(h,"pending",true,true);b.d.resolve();success(await completed(b.p))});
test("NS-38 engine pagehide retains quarantine",async s=>{const h=harness(s),x=await pending(h);h.event("pagehide",{persisted:true});failed(await completed(x.p));state(h,"quarantined",false,true);assert(h.api.getState().suspended);x.d.resolve();await flush();state(h,"none",false,true)});
test("NS-40 synthetic persisted restore pending",async s=>{const h=harness(s),x=await pending(h);h.event("pagehide",{persisted:true});failed(await completed(x.p));h.event("pageshow",{persisted:true});state(h,"quarantined",false,true);await denied(h);await settleCancelled(h,x);assert(!(await x.f.download()).ok)});
test("NS-41 synthetic restore after settlement",async s=>{const h=harness(s),x=await pending(h);h.event("pagehide",{persisted:true});failed(await completed(x.p));x.d.resolve();await flush();h.event("pageshow",{persisted:true});state(h,"none",false,false);assert(!h.api.getState().authenticated);assert(!(await x.f.download()).ok);assert((await h.prepare()).ok)});
test("NS-42 lifecycle notification no unlock",async s=>{const h=harness(s),x=await pending(h);h.api.cancelExport();failed(await completed(x.p));for(const e of ["pageshow","visibilitychange","controllerchange","online"]){h.event(e,{persisted:false});state(h,"quarantined",false,true)}await settleCancelled(h,x)});
test("NS-43 same realm duplicate and conflict",async s=>{const h=harness(s),x=await pending(h);const count=h.listenerCount;h.reloadSameRealm();eq(h.listenerCount,count);eq(h.window.WorknelyDataExportReleaseCandidateRC4,h.api);let blocked=false;try{Object.defineProperty(h.window,"WorknelyDataExportReleaseCandidateRC4",{value:{}})}catch{blocked=true}assert(blocked);h.window.WorknelyDataExport={};h.api.getState();failed(await completed(x.p));state(h,"quarantined",false,true);await denied(h);x.d.resolve();await flush();state(h,"none",false,true)});
test("NS-45 busy false but direct admission blocked",async s=>{const h=harness(s),x=await pending(h);h.api.cancelExport();failed(await completed(x.p));const a=h.api.getState();assert(Object.isFrozen(a));eq(a.busy,false);eq(a.handoffPending,false);eq(a.nativeSettlementState,"quarantined");eq(a.exportAdmissionBlocked,true);await denied(h);await settleCancelled(h,x)});
test("NS-46 browser URL owned lifetime",async s=>{const h=harness(s);success(await (await readyFile(h)).download(),"browser-download");eq(h.urls.size,1);assert(h.anchors[0].removed);h.advance(59999);eq(h.urls.size,1);h.advance(1);eq(h.urls.size,0);eq(h.revoked.length,1);h.revokeHook=()=>{throw Error("fixture")};success(await (await readyFile(h)).download(),"browser-download");h.api.cancelExport();state(h,"uncertain",false,true)});
test("NS-47 global conflict at native settlement",async s=>{const h=harness(s),x=await pending(h);h.window.WorknelyDataExportReleaseCandidate={};x.d.resolve();failed(await completed(x.p));state(h,"none",false,true);await denied(h);noFallback(h)});
test("NS-48 terminal branch scope and side effects",async s=>{for(const mode of ["browser","success","reject","cancel","expiry","uncertain"]){const h=harness(s);for(const t of Object.keys(columns))h.rows[t]=[fixture(t)];const f=await readyFile(h);eq(f.counts,{resumes:1,career_analyses:1,job_applications:1});const d=deferred();if(mode!=="browser")h.share=()=>mode==="uncertain"?null:d.promise;const p=f.download();if(mode==="success")d.resolve();if(mode==="reject")d.reject(Error("fixture"));if(mode==="cancel")h.api.cancelExport();if(mode==="expiry")h.advance(120000);const r=await completed(p);if(mode==="browser"){success(r,"browser-download");const doc=JSON.parse([...h.urls.values()][0].text);eq(doc.format_version,"1.0");eq(doc.scope,"authenticated_user_application_data");eq(Object.keys(doc.account),["id","email","created_at","updated_at","email_confirmed_at","last_sign_in_at"]);assert(!JSON.stringify(doc).includes("synthetic-marker"));h.advance(60000)}else if(mode==="success")success(r);else failed(r);if(mode==="cancel"||mode==="expiry"){d.resolve();await flush()}eq(h.storageAttempts,0);eq(h.networkAttempts,0);eq(h.urls.size,0);for(const q of h.queries){assert(Object.hasOwn(columns,q.table));eq(q.owner,["user_id","owner-a"]);eq(q.cols,columns[q.table])}}});

const source=await Deno.readTextFile(new URL("./data-export-release-candidate-rc4.js",import.meta.url));
for(const t of tests) Deno.test(t.name,()=>t.fn(source));
