// Node.js 22.16+. Discovery is read-only. Only --run=... creates temporary
// files or spends RNC attempts. Default logs never include job IDs, URLs or passages.
import assert from "node:assert/strict";
import {setTimeout as delay} from "node:timers/promises";
import {readFileSync} from "node:fs";
const origin="https://rnc-public-api-free.rnc-public-free.workers.dev";
const time=()=>new Date().toISOString();
const report=record=>console.log(JSON.stringify({at:time(),...record}));
const picks=process.argv.find(arg=>arg.startsWith("--run="))?.slice(6).split(",")??[];
const choices=new Set(["health","sample","all","small","parallel","numbers","years","chat","count"]);
assert.equal(new Set(picks).size,picks.length);
assert.ok(picks.every(n=>choices.has(n)));
const main={corpus:{type:"MAIN"},words:[{lemma:"книга",grammar:["S","gen","pl"]}],
  metadata:{category:"художественная",genre:"фантастика",yearFrom:2000,yearTo:2009}};
const pair={corpus:{type:"PARA",lang:"eng"},words:[{lemma:"кот"}],foreignWords:[{lemma:"cat"}]};
const series={corpus:{type:"MAIN"},lemma:"книга",yearFrom:2000,yearTo:2020,partOfSpeech:"S",intervalPolicy:"exact"};
const uri="ui://rnc-public/csv/v1.html";
let seq=0,last=0;
async function rpc(method,params={}) {
  const id=++seq;
  const r=await fetch(origin+"/mcp",{method:"POST",headers:{"Content-Type":"application/json",
    Accept:"application/json, text/event-stream","MCP-Protocol-Version":"2025-03-26"},
    body:JSON.stringify({jsonrpc:"2.0",method,id,params}),redirect:"error",signal:AbortSignal.timeout(43000)});
  const msg=await r.json();
  if (!r.ok||msg.error||msg.result?.isError) {
    const d=msg.result?.structuredContent;
    report({method,tool:params.name,http:r.status,code:msg.error?.code??d?.code,upstream:d?.upstreamStatus,
      retryAfterSeconds:d?.retryAfterSeconds,resetAt:d?.resetAt});
    throw Error("MCP check stopped");
  }
  assert.equal(msg.id,id);
  return msg.result;
}
const call=(name,args)=>rpc("tools/call",{name,arguments:args});
async function pace() {
  if(last)await delay(Math.max(0,last+13000-Date.now()));
  last=Date.now();
}
async function discovery() {
  const meta=await rpc("initialize",{protocolVersion:"2025-03-26",capabilities:{},clientInfo:{name:"rnc-csv-check",version:"1"}});
  assert.match(meta.instructions,/20 requested/);
  const {tools}=await rpc("tools/list");
  assert.equal(tools.length,26);
  if(process.env.RNC_CATALOG_16)assert.deepEqual(tools.slice(0,23),JSON.parse(readFileSync(process.env.RNC_CATALOG_16,"utf8")).slice(0,23));
  assert.deepEqual(tools.slice(23).map(t=>t.name),["exportContexts","exportStatistics","getCsvExport"]);
  for(const tool of tools.slice(23)){
    assert.equal(tool.annotations.readOnlyHint,tool.name==="getCsvExport");
    assert.equal(tool.annotations.destructiveHint,false);
    assert.equal(tool._meta.ui.resourceUri,uri);
    assert.equal(tool._meta.ui.visibility.includes("app"),tool.name==="getCsvExport");
  }
  const sources=tools[24].inputSchema.properties.sourceTool.enum;
  assert.equal(sources.length,21);
  const list=await rpc("resources/list");
  assert.ok(list.resources.some(r=>r.uri===uri));
  const card=(await rpc("resources/read",{uri})).contents[0];
  assert.equal(card.mimeType,"text/html;profile=mcp-app");
  assert.ok(card.text.includes("getCsvExport")&&card.text.includes("ui/initialize"));
  assert.match(card.text,/openExternal\(\{href:current\.downloadUrl,redirectUrl:false\}\)/);
  assert.deepEqual(card._meta.ui.csp,{connectDomains:[],resourceDomains:[]});
  const health=(await call("getHealth",{})).structuredContent;
  assert.equal(health.sharedDailyAttempts,1000);
  report({case:"discovery",tools:tools.length,statisticSources:sources.length,card:true,sharedDailyAttempts:health.sharedDailyAttempts});
}
// RFC 4180 record count, including quoted commas, escaped quotes and embedded newlines.
function records(csv) {
  let quoted=false,n=0;
  for(let i=0;i<csv.length;i++){
    if(csv[i]==='"'){
      if(quoted && csv[i+1]==='"')i++;
      else quoted=!quoted;
    }else if(!quoted&&csv[i]==="\n")n++;
  }
  assert.ok(!quoted && csv.endsWith("\r\n"));
  return n-1;
}
let pagesKnown;
async function collect(key,name,args){
  if(key!=="health")await pace();
  let r=await call(name,args),d=r.structuredContent;
  const id=d.jobId;
  assert.ok(/^[a-f0-9]{48}$/.test(id));
  let polls=0;
  while(d.status==="preparing") {
    assert.ok(!d.downloadUrl && !d.expiresAt);
    report({case:key,status:d.status,rows:d.rows,pages:d.pages,totalPages:d.totalPages});
    assert.ok(++polls<=22,"Stop polling. Do not retry the export.");
    await delay(Math.max(15,Math.min(60,d.nextCheckAfterSeconds))*1000);
    r=await call("getCsvExport",{jobId:id});d=r.structuredContent;
    assert.ok(d.jobId===id);
  }
  if(key!=="health")last=Date.now();
  report({case:key,status:d.status,code:d.code,sourceStatus:d.sourceStatus,retry:d.retryAfterSeconds,rows:d.rows,
    pages:d.pages,totalPages:d.totalPages,hits:d.totalHits,documents:d.totalDocuments,complete:d.complete,
    limitedToRequest:d.limitedToRequest,warnings:d.warnings,createdAt:d.createdAt,readyAt:d.readyAt,expiresAt:d.expiresAt});
  assert.ok(["ready","partial"].includes(d.status));
  assert.equal(d.retentionHours,24);
  assert.equal(Date.parse(d.expiresAt)-Date.parse(d.readyAt),86400000);
  assert.ok(Date.parse(d.readyAt)>=Date.parse(d.createdAt));
  assert.ok(d.downloadUrl===origin+"/csv/"+id+".csv");
  assert.ok(r.content[0].text.includes(d.downloadUrl)&&r.content[0].text.includes("UTC"));
  assert.equal(d.preview.length,Math.min(d.rows,5));
  const head=await fetch(d.downloadUrl,{method:"HEAD",redirect:"error",signal:AbortSignal.timeout(20000)});
  assert.equal(head.status,200);
  const file=await fetch(d.downloadUrl,{redirect:"error",signal:AbortSignal.timeout(30000)});
  assert.equal(file.status,200);
  assert.match(file.headers.get("content-type"),/^text\/csv; charset=utf-8/i);
  assert.match(file.headers.get("content-disposition"),/^attachment; filename="rnc-[\w-]+\.csv"$/);
  assert.match(file.headers.get("cache-control"),/no-store/);
  assert.equal(file.headers.get("referrer-policy"),"no-referrer");
  const bytes=new Uint8Array(await file.arrayBuffer());
  // Previously rendered cards may attach a return URL. Test both forms
  // with a synthetic conversation ID. The Worker must never redirect.
  const back="https://chatgpt.com/c/00000000-0000-4000-8000-000000000001";
  const old=d.downloadUrl+"?redirectUrl="+encodeURIComponent(back);
  for(const method of ["HEAD","GET"]){
    const legacy=await fetch(old,{method,redirect:"error",signal:AbortSignal.timeout(30000)});
    assert.equal(legacy.status,200);
    assert.ok(!legacy.headers.has("location"));
    assert.match(legacy.headers.get("cache-control"),/no-store/);
    assert.equal(legacy.headers.get("referrer-policy"),"no-referrer");
    const body=new Uint8Array(await legacy.arrayBuffer());
    if(method==="GET")assert.deepEqual(body,bytes);
    else assert.equal(body.length,0);
  }
  for(const bad of [d.downloadUrl+"?extra=1",old+"&extra=1",d.downloadUrl+"?redirectUrl=https%3A%2F%2Fexample.invalid"]){
    const denied=await fetch(bad,{method:"HEAD",redirect:"error",signal:AbortSignal.timeout(20000)});
    assert.equal(denied.status,404);
  }
  assert.equal(bytes.length,d.bytes);
  assert.ok(bytes[0]===239&&bytes[1]===187&&bytes[2]===191);
  const csv=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
  assert.equal(records(csv),d.rows);
  if(name==="exportContexts"){
    assert.ok(csv.startsWith("number,corpus,language,author,title,year"));
    assert.ok(d.preview.every(p=>p.text?.length));
    if(key==="parallel")assert.ok(d.preview.every(p=>p.foreign?.length));
    if(key==="sample")pagesKnown=d.totalPages;
  }else assert.ok(csv.includes(args.sourceTool));
  const repeat=(await call("getCsvExport",{jobId:id})).structuredContent;
  assert.ok(repeat.downloadUrl===d.downloadUrl && repeat.expiresAt===d.expiresAt);
  report({case:key,verified:true,bytes:d.bytes,records:d.rows,polls,expiresInHours:d.retentionHours,
    legacyButtonMatches:true,otherParametersRejected:true,
    credits:d.kind==="contexts"?d.preview.filter(r=>r.author&&r.title&&r.year).length:undefined});
  assert.equal(d.status,"ready");
  if(args.maxRows)assert.equal(d.rows,args.maxRows);
  if(key==="all")assert.equal(d.complete,true);
  if(key==="years")assert.equal(d.rows,21);
  if(key==="numbers"||key==="health")assert.equal(d.rows,1);
  if(process.argv.includes("--show-sample-link") && key==="sample")console.log("DEMO "+d.downloadUrl);
}
async function run(){
  await discovery();
  for(const key of picks){
    switch(key){
      case "health":await collect(key,"exportStatistics",{sourceTool:"getHealth",parameters:{}});break;
      case "sample":await collect(key,"exportContexts",{...main,maxRows:21});break;
      case "small":await collect(key,"exportContexts",{...main,maxRows:5});break;
      case "parallel":await collect(key,"exportContexts",{...pair,maxRows:5});break;
      case "numbers":await collect(key,"exportStatistics",{sourceTool:"countLemma",parameters:{corpus:{type:"SYNTAX"},lemma:"книга"}});break;
      case "years":await collect(key,"exportStatistics",{sourceTool:"getYearlyDistribution",parameters:series});break;
      case "all":
        assert.ok(pagesKnown>0&&pagesKnown<=4,"Run sample first and check the number of pages");
        await collect(key,"exportContexts",main);break;
      case "chat":{
        await pace();const a=(await call("getContexts",{...main,limit:5})).structuredContent;
        assert.equal(a.returned,5);
        assert.ok(!a.downloadUrl && a.next);
        await pace();const b=(await call("getContexts",{...main,after:a.next,limit:15})).structuredContent;
        assert.equal(b.returned,15);
        assert.ok(!b.downloadUrl);
        const rows=[...a.contexts,...b.contexts];
        assert.ok(rows.every((r,i)=>r.number===i+1));
        report({case:key,first:a.returned,continuation:b.returned,hits:a.stats.hits,documents:a.stats.texts,file:false});break;
      }
      case "count":{
        await pace();const r=(await call("countFiltered",main)).structuredContent;
        assert.ok(!r.downloadUrl && !r.jobId && !r.contexts && r.hits>20);
        report({case:key,hits:r.hits,documents:r.texts,ipm:r.ipm,file:false});break;
      }
    }
  }
}
try {await run();}
catch(e) {
  // Avoid disclosing passages and capability URLs even in assertion failures.
  console.error("Verification failed", e.name, String(e.message).split("\n")[0].replace(/[a-f0-9]{48}/g,"[redacted]").slice(0,120));
  process.exitCode=1;
}
