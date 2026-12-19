// Offline acceptance evidence. This script never calls the RNC or OpenAI.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const read=name=>readFileSync(new URL("./"+name,import.meta.url));
const snapshot=JSON.parse(read("release-state.json"));
const {budget,worker}=snapshot;
const {live,mcp,workerTests:tests}=snapshot.contextBaseline;
assert.equal(live.version,16);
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
console.log("Historical v16 checks passed",cases.length,"observations. MAIN",end.rows,"contexts,",end.hits,"hits,",end.docs,"documents. PARA sample correctly marked partial.");

const current=snapshot.live,tools=snapshot.mcp.tools,results=snapshot.workerTests;
assert.equal(current.version,worker.version);
assert.equal(createHash("sha256").update(read("chat-csv.patch")).digest("hex"),results.chatCsvPatchSha256);
assert.equal(results.tests.length,results.passed);
assert.equal(results.failed+results.skipped,0);
assert.equal(results.passed,58);
assert.equal(createHash("sha256").update(read("csv-download.patch")).digest("hex"),results.csvDownloadPatchSha256);
assert.equal(results.sourcePatchFilesChecked,3);
assert.equal(results.patchReplayFilesMatched,41);
assert.equal(current.toolsListed,tools.length);
assert.equal(new Set(tools).size,26);
assert.equal(current.verifiedAgainstPreviousDefinitions,26);
const browser=current.chatAcceptance;
assert.equal(browser.first,5);
assert.equal(browser.continuation,15);
assert.equal(browser.distinct,20);
assert.equal(browser.explicitTwenty.file,false);
assert.equal(browser.explicitTwenty.rows,20);
assert.equal(browser.twentyOne.explicitFormat,false);
assert.equal(browser.twentyOne.preview,5);
assert.equal(browser.twentyOne.downloadRows,21);
assert.equal(browser.explicitFile.downloadRows,5);
const full=browser.fullExport;
assert.equal(full.rows,full.singleHitRows+full.doubleHitRows);
assert.equal(full.hits,full.singleHitRows+2*full.doubleHitRows);
assert.equal(full.rows,94);
assert.equal(full.hits,98);
assert.equal(full.creditedRows,full.rows);
assert.equal(full.earlierSamplesMatch,true);
assert.equal(browser.originalCard.httpBefore,404);
assert.equal(browser.originalCard.downloadedRowsAfter,full.rows);
assert.equal(browser.originalCard.matchesDirect,true);
assert.equal(browser.yearly.downloadedRows,21);
assert.equal(browser.yearly.countsMatched,21);
assert.equal(browser.yearly.roundedIpmMatched,21);
assert.ok(browser.yearly.yearsMatched);
assert.equal(browser.yearly.explicitFormat,false);
for(const f of browser.files){
  assert.equal(Date.parse(f.expiresAt)-Date.parse(f.readyAt),86400000);
  assert.equal(f.linkInChat,true);
  assert.equal(f.expiryInChat,true);
}
assert.equal(browser.files.length,4);
assert.equal(snapshot.mcp.openAiScan.published,26);
assert.deepEqual(snapshot.mcp.openAiScan.unpublished,[]);
assert.equal(snapshot.mcp.openAiScan.serverInstructions.published,false);
assert.equal(snapshot.mcp.openAiScan.packageResubmitted,false);
assert.equal(snapshot.mcp.openAiScan.manualReviewRequested,false);
assert.equal(snapshot.mcp.csv.requestedRowsAbove,20);
assert.equal(snapshot.mcp.csv.hoursAfterReady,24);
assert.equal(snapshot.mcp.csv.statusCheckRncCost+snapshot.mcp.csv.downloadRncCost,0);
assert.equal(snapshot.mcp.csv.statisticSources,21);
assert.ok(!budget.noRncAttempt.includes("exportContexts"));
const done=name=>current.cases.find(c=>c.case===name && c.status==="ready");
const files=current.cases.filter(c=>c.verified);
assert.equal(files.length,7);
for (const file of files) {
  const d=done(file.case);
  assert.equal(d.rows,file.records);
  assert.ok(file.bytes>0);
  assert.ok(file.legacyButtonMatches && file.otherParametersRejected);
  assert.ok(Date.parse(d.readyAt)>=Date.parse(d.createdAt));
  assert.equal(Date.parse(d.expiresAt)-Date.parse(d.readyAt),86400000);
}
assert.equal(done("sample").rows,21);
assert.equal(done("sample").limitedToRequest,true);
assert.equal(done("sample").complete,false);
assert.equal(done("small").rows,5);
assert.equal(done("parallel").rows,5);
assert.equal(done("parallel").limitedToRequest,true);
assert.equal(done("parallel").complete,false);
assert.ok(done("parallel").warnings.length);
assert.equal(done("all").complete,true);
assert.equal(done("all").rows,94);
assert.equal(done("all").hits,98);
assert.equal(done("all").documents,24);
assert.equal(done("all").pages,3);
assert.deepEqual(current.cases.filter(c=>c.case==="all"&&c.status==="preparing").map(c=>c.rows),[35,76]);
assert.equal(done("years").rows,21);
assert.equal(done("numbers").rows,1);
const chat=current.cases.find(c=>c.case==="chat");
const count=current.cases.find(c=>c.case==="count");
assert.deepEqual([chat.first,chat.continuation,chat.file],[5,15,false]);
assert.equal(count.hits,98);
assert.equal(count.file,false);
assert.ok(Math.abs(count.ipm-ref.export.hits*1e6/ref.export.subcorpusWords)<1e-10);
const expected=3+files.filter(f=>f.case!=="health").reduce((n,f)=>n+done(f.case).pages,0);
assert.equal(expected,current.publicApiAttemptsInReplay);
assert.doesNotMatch(JSON.stringify(current),/\b[a-f0-9]{48}\b|\/csv\/|downloadUrl|jobId/);
console.log("Current release and chat checks passed",tools.length,"tools,",files.length,"files, 5 + 15 inline, 21-row sample, 94 rows across three pages.");
