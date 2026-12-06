// @ts-nocheck
// Stage 06.9.3 V1.0.0; baseline 3becb4e66f119646964ea8526dd19e5aadc22a31
// Correct mock Blob byteLength and deterministic Date; RB03 tests independently predicted aggregate crossing.
// Independent copied mock harness; original suite unchanged. Virtual clock, not real Safari.
// deno test --allow-read=security/account-deletion/data-export-release-candidate.js security/account-deletion/data-export-release-candidate-boundary_test.ts
const tests = [];
const test=(name,fn)=>tests.push({name,fn});
const assert=(v,m="assertion failed")=>{if(!v)throw Error(m)};
const eq=(a,b)=>assert(JSON.stringify(a)===JSON.stringify(b),"actual="+JSON.stringify(a)+" expected="+JSON.stringify(b));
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
 class MockBlob{constructor(parts){this.text=parts.join("");this.size=new TextEncoder().encode(this.text).byteLength}}
 class MockFile{constructor(parts,name){this.parts=parts;this.name=name}}
 class MockAbort{constructor(){const listeners=[];this.signal={addEventListener:(_,fn)=>listeners.push(fn)};this.abort=()=>listeners.forEach(fn=>fn())}}
 class MockDate extends Date{constructor(...args){super(...(args.length?args:[now]))}static now(){return now}}
 new Function("window","document","navigator","URL","Blob","File","AbortController","performance","setTimeout","clearTimeout","CustomEvent","Date","TextEncoder",source)(window,document,navigator,{createObjectURL:b=>{const u="mock:"+ ++seq;urls.set(u,b);return u},revokeObjectURL:u=>{revoked.push(u);urls.delete(u)}},MockBlob,MockFile,MockAbort,{now:()=>now},(fn,ms)=>{const id=++seq;timers.set(id,{fn,at:now+ms});return id},id=>timers.delete(id),class{constructor(type,opts){this.type=type;this.detail=opts.detail}},MockDate,TextEncoder);
 h.api=window.WorknelyDataExportReleaseCandidate;return h;
}
const flush=async()=>{for(let i=0;i<100;i++)await Promise.resolve()};
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve}};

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
test("RB17 native late settlement",async s=>{const h=harness(s),d=deferred();h.share=()=>d.promise;const f=await h.prepare();assert(f.ok);const p=f.download();h.api.cancelExport();h.share=null;const g=await h.prepare();assert(g.ok);d.resolve();assert(!(await p).ok);assert((await g.download()).ok)});
test("RB18 native old settlement cannot unlock new handoff",async s=>{const h=harness(s),a=deferred(),b=deferred();h.share=()=>a.promise;const f=await h.prepare();const p=f.download();h.api.cancelExport();h.share=()=>b.promise;const g=await h.prepare();assert(g.ok);const q=g.download();a.resolve();assert(!(await p).ok);eq((await h.prepare()).code,"EXPORT_BUSY");b.resolve();assert((await q).ok)});

const source = await Deno.readTextFile(new URL("./data-export-release-candidate.js", import.meta.url));
for(const t of tests) Deno.test(t.name,()=>t.fn(source));
