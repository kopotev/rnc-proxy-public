// Offline acceptance evidence. This script never calls the RNC or OpenAI.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const read=name=>readFileSync(new URL("./"+name,import.meta.url));
const {live,mcp,budget,worker,workerTests:tests}=JSON.parse(read("release-state.json"));
const {cases,reference:ref}=live;
assert.equal(worker.outboundHeaders["X-RNC-Client"],"rnc-proxy-chatgpt-public");
assert.equal(worker.outboundHeaders["User-Agent"],"rnc-proxy-chatgpt-public/0.1.0");
assert.equal(createHash("sha256").update(read("contexts.patch")).digest("hex"),tests.contextsPatchSha256);
assert.equal(tests.tests.length,tests.passed);
assert.equal(tests.failed+tests.skipped,0);
assert.equal(budget.dailyAttempts,1000);
assert.equal(budget.retries,0);
assert.equal(mcp.tools.length,new Set(mcp.tools).size);
assert.equal(mcp.tools.length,24);
const scan=mcp.openAiScan;
assert.deepEqual(scan.unpublished.map(t=>t.name),["exportContexts"]);
assert.equal(scan.published+scan.unpublished.length,mcp.tools.length);
assert.equal(scan.published,23);
assert.equal(scan.packageResubmitted,false);
assert.equal(scan.manualReviewRequested,false);
assert.equal(live.smokeCasesPassed,cases.length);
assert(cases.every(c=>!c.failure));
assert.equal(cases.filter(c=>!["exportContexts","getHealth"].includes(c.name)).length,live.publicApiAttemptsInReplay);
const byName=n=>cases.filter(c=>c.name===n);
const same=(v,expected)=>{
  for (const [k,value] of Object.entries(expected))assert.equal(v[k],value);
  if (v.ipm!==undefined) {
    const n=v.subcorpusWords??v.denominatorWords;
    assert(n>0&&Math.abs(v.ipm-v.hits*1e6/n)<1e-8);
  }
};
same(byName("countFiltered")[0].result,ref.filtered);
same(byName("countLemma")[0].result,ref.syntaxCount);
assert.equal(byName("getHealth")[0].result.sharedDailyAttempts,budget.dailyAttempts);
for(const [name,pair] of [["getContexts",false],["getParallelContexts",true]]) {
  const found=byName(name);
  assert.deepEqual(found.map(r=>r.range),[[1,5],[6,20]]);
  assert.deepEqual(found.map(r=>r.returned),[5,15]);
  assert.deepEqual(found.map(r=>r.continuation),[true,false]);
  for (const r of found) {
    same(r.stats,pair?ref.parallel:ref.filtered);
    for(const k of ["authors","titles","years"])assert.equal(r.credits[k],r.returned);
    if(pair) {
      assert(!("ipm" in r.stats));
      assert.equal(r.credits.paired,r.returned);
      assert.equal(r.credits.translators,r.returned);
    }
    assert.equal(r.distinct,r.range[1]);
  }
}
assert.equal(byName("exportContexts").length,2);
for(const link of byName("exportContexts")) {
  assert(link.fragmentVerified&&!link.started);
  assert.deepEqual(link.formats,["CSV","JSONL"]);
}
const pages=byName("export/page").filter(p=>p.corpus.type==="MAIN");
assert.deepEqual(pages.map(p=>p.page),[0,1,2]);
assert.deepEqual(pages.map(p=>p.complete),[false,false,true]);
for(const page of pages) {
  same(page.expected,ref.export);
  assert.equal(page.underfilled+page.unknown+page.unreadable+page.warnings,0);
  assert.deepEqual(page.formatsChecked,["CSV","JSONL"]);
}
const end=pages.at(-1);
assert(end.done && end.complete && end.hits===ref.export.hits && end.docs===ref.export.texts);
assert.equal(end.rows,94);
const pair=byName("export/page").find(p=>p.corpus.type==="PARA");
assert(pair.rows>0&&!pair.complete&&!pair.done);
assert.equal(pair.pages,132);
console.log("Passed",cases.length,"observations. MAIN",end.rows,"contexts,",end.hits,"hits,",end.docs,"documents. PARA sample correctly marked partial.");
