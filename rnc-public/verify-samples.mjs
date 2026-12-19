// Offline acceptance-record check by default. Allow an optional replay against
// just the public endpoint. A full live replay uses up to 24 RNC attempts.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
const record = JSON.parse(readFileSync(new URL("./release-state.json",import.meta.url),"utf8"));
const samples=record.numericBaseline.smokeCases;
const modes=process.argv.slice(2);
assert.ok(!modes.length || (modes.length===1 && modes[0]==="--live"),"Use no flag for offline verification, or --live");
const live=modes.length===1;
assert.equal(samples.length,24);
const names=[...new Set(samples.map(s=>s.request.name))].sort();
assert.deepEqual(names,[...record.numericBaseline.tools].sort());
assert(names.every(n=>record.mcp.tools.includes(n)));
assert.equal(names.length,20);
function cost({name,arguments:a}) {
  if(name==="getHealth")return 0;
  if(name!=="batchCount")return 1;
  assert.ok(a.queries.length>=2&&a.queries.length<=3);
  return a.queries.length;
}
const attempts=samples.reduce((sum,c)=>sum+cost(c.request),0);
assert.equal(attempts,24);
function numeric(v) {
  if(typeof v==="number")return Number.isFinite(v);
  return Boolean(v&&typeof v==="object"&&Object.values(v).every(numeric));
}
function check(v) {
  if("ipm" in v) {
    const n=v.subcorpusWords??v.denominatorWords;
    assert.ok(n>0 && Math.abs(v.ipm-v.hits*1e6/n)<1e-8);
  }
  if("minimumHits" in v) assert.ok(!("ipm" in v) && !("hits" in v) && v.groupsWithoutHits>0);
  for(const item of Object.values(v)) if(item && typeof item==="object")check(item);
}
const endpoint="https://rnc-public-api-free.rnc-public-free.workers.dev/mcp";
let protocol="2025-03-26";
async function rpc(id,method,params) {
  const res=await fetch(endpoint,{method:"POST",headers:{
    "Content-Type":"application/json",Accept:"application/json, text/event-stream","MCP-Protocol-Version":protocol},
    body:JSON.stringify({jsonrpc:"2.0",id,method,params}),redirect:"error",signal:AbortSignal.timeout(38000)});
  if(id===undefined) { assert.equal(res.status,202); await res.body?.cancel(); return; }
  if(res.status===429) throw Error("Daily limit or rate limit. Stop. Retry-After "+(res.headers.get("Retry-After")??"unknown"));
  assert.equal(res.status,200);
  const msg=await res.json();
  assert.equal(msg.id,id);
  if(!msg.result || msg.result.isError) {
    const e=msg.result?.structuredContent;
    throw Error("Stopped. "+(e?.code??"MCP error")+" "+(e?.upstreamStatus??"")+" Retry after "+(e?.retryAfterSeconds??"unknown"));
  }
  return msg.result;
}
if(live) {
  console.log("Public replay, maximum RNC attempts:",attempts);
  const init=await rpc(1,"initialize",{protocolVersion:protocol,capabilities:{},clientInfo:{name:"rnc-public-samples",version:"1.0.0"}});
  assert.equal(init.serverInfo.name,"rnc-public-api-free");
  protocol=init.protocolVersion;
  await rpc(undefined,"notifications/initialized",{});
  const catalog=await rpc(2,"tools/list",{});
  assert.deepEqual(catalog.tools.map(t=>t.name).sort(),[...record.mcp.tools].sort());
}
let spent=false;
for (const [i,{request,result}] of samples.entries()) {
  assert(numeric(result));
  check(result);
  if(live) {
    if(spent && cost(request)) await delay(13000);
    const call=await rpc(i+3,"tools/call",request);
    const actual=call.structuredContent;
    assert(numeric(actual));
    check(actual);
    // A data refresh can legitimately change the reference numbers.
    assert.deepEqual(actual,result,request.name+" changed, inspect source date and query before interpreting");
    if(cost(request))spent=true;
  }
}
console.log(live?"Live":"Offline",samples.length,"cases for",names.length,"tools passed.");
