// @ts-nocheck
// Stage 06.10.5.1 V1.0.0 — independent page ceiling, synthetic short-page provider.
// Baseline 0e4a49663eaac95c9ad071e723207db2b62fd3f7; engine blob 42d97bf990137426ac0f87be07c5cf5a2b639bb1.
// Harness copied from boundary test blob 7b98d4e66c87f453a29d18d00949fa291c68e9d6, no change to original tests.
// Native Deno TextEncoder, deterministic mock Blob/Date, virtual browser/auth/time.
// No network, live database, OS share, or claim of real Safari validation.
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

const limit=20*1024*1024;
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
const source=await Deno.readTextFile(new URL("./data-export-release-candidate.js",import.meta.url));
for(const t of tests) Deno.test(t.name,()=>t.fn(source));
