// Run with Node 22.16.0 and the dedicated, patched Public Worker source path.
// The test intercepts the requests at fetch. It never uses a real RNC credential.
import test from "node:test";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import assert from "node:assert/strict";

const root=process.argv[2];
assert(root,"Supply the dedicated Public Worker source directory as the first argument");
const state=JSON.parse(readFileSync(new URL("./release-state.json",import.meta.url),"utf8"));
const {PublicBudget}=await import(pathToFileURL(resolve(root,"src/budget.js")).href);
const id="rnc-proxy-chatgpt-public";
test("all public lookups, batch items, continuations and export pages identify the integration",async t=>{
  const db=new DatabaseSync(":memory:");
  t.after(()=>db.close());
  const sql={exec(q,...args){const result=db.prepare(q).all(...args.map(x=>x instanceof ArrayBuffer?new Uint8Array(x):x));return {toArray:()=>result}}};
  const obj=new PublicBudget({storage:{sql,transactionSync:fn=>fn(),async setAlarm(){}},waitUntil(){}},{RUSCORPORA_TOKEN:"fixture-only",PUBLIC_ENABLED:"true"});
  const sent=[];
  t.mock.method(globalThis,"fetch",async r=>{
    sent.push(r);
    return Response.json({queryStats:{textCount:0,wordUsageCount:0},groups:[]});
  });
  const a=state.contextBaseline.live.inputs;
  const cases=state.numericBaseline.smokeCases.map(c=>c.request);
  for(const [name,args] of [["countFiltered",a.filtered],["getContexts",a.filtered],
       ["getContexts",a.syntaxContexts],["getParallelContexts",a.parallel],["exportContexts",a.filtered]]) {
    cases.push({name,arguments:args});
    if (name.startsWith("get")) cases.push({name,arguments:{...args,after:"5."+"a".repeat(32),limit:15}});
  }
  for (const search of [a.parallel,a.syntaxContexts]) cases.push({name:"exportContexts",arguments:{...search,maxRows:5}});
  for (const c of state.numericBaseline.smokeCases.filter(c=>["countLemma","batchCount","getHealth"].includes(c.request.name)).slice(0,20)) {
    if(cases.some(x=>x.name==="exportStatistics"&&x.arguments.sourceTool===c.request.name)) continue;
    cases.push({name:"exportStatistics",arguments:{sourceTool:c.request.name,parameters:c.request.arguments}});
  }
  cases.push({name:"getCsvExport",arguments:{jobId:"0".repeat(48)}});
  assert.deepEqual([...new Set(cases.map(c=>c.name))].sort(),[...state.mcp.tools].sort());
  for(const q of [a.export,a.parallel])for(const page of [0,1]) {
    cases.push({name:"export-page",arguments:{...q,page,docsPerPage:10}});
  }
  for(const op of cases) {
    const n=sent.length;
    const page=op.name==="export-page";
    // A fake zero response is sufficient to check transport. Projection
    // and successful tool responses are tested in the Worker suite.
    const create=["exportStatistics","exportContexts"].includes(op.name);
    const route=create?"csv-start":op.name==="getCsvExport"?"csv-status":page?"export-page":"attempt";
    const r=await obj.fetch(new Request("https://budget.internal/"+route,
      {method:"POST",body:JSON.stringify(page?op.arguments:op)}));
    await r.body?.cancel();
    const source=op.name==="exportStatistics"?op.arguments.sourceTool:op.name;
    const expected=["getHealth","getCsvExport"].includes(source)?0:source==="batchCount"?2:1;
    assert.equal(sent.length-n,expected,op.name);
    for(const request of sent.slice(n)) {
      assert.equal(new URL(request.url).origin,"https://ruscorpora.ru");
      assert.equal(request.redirect,"manual");
      assert.equal(request.headers.get("X-RNC-Client"),id,op.name);
      assert.equal(request.headers.get("User-Agent"),id+"/0.1.0",op.name);
    }
  }
  assert.equal(db.prepare("SELECT n FROM usage").get().n,sent.length);
  assert.equal(sent.length,41);
  console.log("Checked",cases.length,"paths and",sent.length,"intercepted requests. No external traffic.");
});
