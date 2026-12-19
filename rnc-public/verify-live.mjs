// Read public pages, health and MCP metadata only. Never invoke a corpus tool.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const state = JSON.parse(readFileSync(new URL("./release-state.json", import.meta.url), "utf8"));
const origin = "https://rnc-public-api-free.rnc-public-free.workers.dev";
const call = (path, init = {}) => fetch(origin + path, {
  ...init, redirect: "error", signal: AbortSignal.timeout(15000)
});
for (const path of ["/", "/support", "/terms", "/privacy"]) {
  const response = await call(path);
  assert.equal(response.status, 200, path);
  const html = await response.text();
  assert.match(html,/24 hours/);
  const bytes=Buffer.from(html);
  assert.equal(createHash("sha256").update(bytes).digest("hex"),state.live.pages.find(a=>a.path===path).sha256,path);
  const amount = state.budget.dailyAttempts.toLocaleString("en-US");
  if (path === "/privacy") {
    assert.match(html,/batch sends each item separately/i);
    assert.match(html,/matched locally/i);
  } else assert.ok(html.includes(amount + " RNC API attempts"), "Check the published limit at " + path);
  assert.doesNotMatch(html, /\b64 RNC API attempts\b/);
  if (path === "/") {
    assert.ok(html.includes('href="https://github.com/kopotev/rnc-proxy-public"'), "Missing project repository link");
  }
  console.log(path, path==="/privacy" ? "data handling checked" : amount+" attempts");
}
for (const asset of state.live.pages) {
  if (!asset.path.startsWith("/export")) continue;
  const response=await call(asset.path);
  assert.equal(response.status,200,asset.path);
  assert.equal(response.headers.get("referrer-policy"),"no-referrer");
  assert.match(response.headers.get("content-security-policy"),/frame-ancestors 'none'/);
  const bytes=Buffer.from(await response.arrayBuffer());
  assert.equal(createHash("sha256").update(bytes).digest("hex"),asset.sha256,asset.path);
  if(asset.path==="/export") {
    assert.match(bytes.toString("utf8"),/id="builder"/);
    assert.match(bytes.toString("utf8"),/id="run"/);
  }
  console.log(asset.path,"matches release");
}
const health = await call("/health");
assert.equal(health.status, 200);
assert.equal((await health.json()).service, state.worker.name);

let protocol = "2025-03-26";
async function metadata(id, method, params) {
  assert.ok(["initialize", "notifications/initialized", "tools/list"].includes(method));
  const response = await call("/mcp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "MCP-Protocol-Version": protocol
    },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params })
  });
  if (id === undefined) {
    assert.equal(response.status, 202);
    await response.body?.cancel();
    return;
  }
  assert.equal(response.status, 200, method);
  const body = await response.json();
  assert.equal(body.id, id);
  assert.ok(body.result && !body.error, method);
  return body.result;
}
const init = await metadata(1, "initialize", {
  protocolVersion: protocol, capabilities: {},
  clientInfo: { name: "rnc-public-quota-check", version: "1.0.0" }
});
assert.equal(init.serverInfo.name, state.worker.name);
protocol = init.protocolVersion;
await metadata(undefined, "notifications/initialized", {});
const result = await metadata(2, "tools/list", {});
assert.ok(!result.nextCursor);
assert.deepEqual(result.tools.map(t => t.name).sort(), [...state.mcp.tools].sort());
for (const tool of result.tools) {
  const makesFile=["exportContexts","exportStatistics"].includes(tool.name);
  assert.equal(tool.annotations.readOnlyHint, !makesFile);
  assert.equal(tool.inputSchema.additionalProperties, false);
  assert.equal(tool.annotations.openWorldHint, true);
  assert.equal(tool.annotations.idempotentHint, !makesFile);
  const props=tool.inputSchema.properties;
  if (tool.name==="getHealth") assert.deepEqual(props,{});
  else if (tool.name==="getCsvExport") {
    assert.equal(props.jobId.pattern,"^[0-9a-f]{48}$");
  } else if (tool.name==="exportStatistics") {
    assert.equal(props.sourceTool.enum.length,21);
    assert.equal(props.parameters.additionalProperties,false);
  } else {
    const corpus=props.corpus.properties.type;
    if (state.mcp.mainOnly.includes(tool.name)) assert.equal(corpus.const,"MAIN");
    else if (state.mcp.parallelOnly.includes(tool.name)) assert.equal(corpus.const,"PARA");
    else assert.equal(corpus.enum.length,state.mcp.corpora);
  }
  if (["getContexts","getParallelContexts","countFiltered","exportContexts"].includes(tool.name)) {
    assert.equal(props.words.maxItems,5);
    assert.equal(props.words.minItems,1);
    assert.ok(props.metadata.properties.author);
    assert.ok(props.metadata.properties.title);
    if(tool.name.startsWith("get")) {
      assert.equal(props.limit.maximum,15);
      assert.ok(props.after.pattern);
    } else assert(!props.after && !props.limit);
    if(tool.name==="getParallelContexts")assert(tool.inputSchema.required.includes("foreignWords"));
  }
  if (makesFile||tool.name==="getCsvExport") {
    assert.equal(tool._meta.ui.resourceUri,"ui://rnc-public/csv/v1.html");
    assert.equal(tool.outputSchema.properties.retentionHours.const,24);
  }
  if (tool.name==="batchCount") {
    assert.equal(props.queries.minItems,2);
    assert.equal(props.queries.maxItems,3);
  }
  assert.equal(tool.annotations.destructiveHint, false);
  assert.deepEqual(tool._meta.securitySchemes, [{ type: "noauth" }]);
}
console.log("Health and discovery passed.", result.tools.map(t => t.name).join(", "));
