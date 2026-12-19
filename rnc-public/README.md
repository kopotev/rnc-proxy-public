# RNC Public for ChatGPT

[Use in ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6b14725a92fc8191885b7e55d076f861) · [Website](https://rnc-public-api-free.rnc-public-free.workers.dev/) · [Support](https://rnc-public-api-free.rnc-public-free.workers.dev/support) · [Privacy](https://rnc-public-api-free.rnc-public-free.workers.dev/privacy) · [Terms](https://rnc-public-api-free.rnc-public-free.workers.dev/terms)

[Инструменты и выгрузка](TOOLS_RU.md) · [Проверка с коллегами и обратная связь](PILOT_RU.md) · [Verified requests and results](release-state.json)

RNC Public is an independent integration with the [Russian National Corpus API](https://ruscorpora.ru/api/v1/openapi.json). The public endpoint is `https://rnc-public-api-free.rnc-public-free.workers.dev/mcp` (Streamable HTTP, POST). No user key or login is required. The source lists 24 corpus codes. Available data vary by corpus. Use an assigned ISO 639-3 code for the foreign language of PARA, such as `eng`. Other corpora do not take a language code.

## Release of 19 December 2026

**Worker version 16** serves 100% of public traffic on Workers Free. All 20 previous tool definitions are unchanged. The server advertises 24 read-only tools. OpenAI's [automatic hosted MCP check](https://developers.openai.com/plugins/deploy/app-review#continuous-review-and-tool-updates) published `countFiltered`, `getContexts` and `getParallelContexts`. That brings the ChatGPT total to **23**. The only finding asks for further review of `exportContexts`. This tool is unavailable in ChatGPT. Use the independent [website export form](https://rnc-public-api-free.rnc-public-free.workers.dev/export). No manual review was requested.

The ChatGPT package remains 3.1.1. The updated logo, copy and research skill are outside this server release. The existing listing's SYNTAX warning and statistics-only description predate the current functionality. See the [support page](https://rnc-public-api-free.rnc-public-free.workers.dev/support).

Every outbound RNC request uses `X-RNC-Client: rnc-proxy-chatgpt-public` and `User-Agent: rnc-proxy-chatgpt-public/0.1.0`. These identify the integration. No end-user identity is required. Header tests inspect outgoing requests. They do not rely on access to RNC logs. The Worker name, account, endpoint, credentials, daily counter and auth settings are unchanged.

### Contexts and combined filters

| Tool | Purpose and availability |
| --- | --- |
| `countFiltered` | Counts and available denominators for structured grammar, distance and bibliographic constraints |
| `getContexts` | Up to five monolingual examples, with up to 15 more on explicit continuation |
| `getParallelContexts` | The same sequence for PARA, keeping both sides of each aligned group together |
| `exportContexts` | Builds a browser link on explicit request. Server only, pending further review in ChatGPT |

Use 1–5 positions in `words` and, for PARA, a separate `foreignWords` array. Use a literal lemma or form in at least one position on each side. All tags in `grammar` must hold, while `anyGrammar` specifies alternatives. Subsequent positions take signed `distanceFrom` and `distanceTo` in the range −100 to 100. Combine `metadata` fields such as author, title, creation years, category, genre, text type, translator and region where the corpus supports them. See the [Russian examples](TOOLS_RU.md).

Keep the conditions unchanged and pass the first response's `next` as `after` for one continuation. If the returned prefix changes, `CONTEXTS_CHANGED` prevents an unverified continuation. Cite author, title, year or date range, and any translation credits as supplied. A preview may mark shortened passages with ellipses. Several hits can share one context. A missing credit or count remains unknown.

### Website export

Open the [form](https://rnc-public-api-free.rnc-public-free.workers.dev/export) and enter a query or try the small science-fiction example. The form creates a link locally. Its fragment encodes all terms and filters. Anyone with the link can read them. The first page is requested only on demand. Check the estimated number of pages, then save the first page or proceed. The browser requests one page at a time with a 13-second interval between subsequent pages. It saves progress in IndexedDB. Resume by reopening the same link in the same profile. A timeout stops collection on the failed page. The next explicit continuation starts there.

CSV protects spreadsheet formula cells. JSONL preserves the original projected values and hit lists. The JSON report records the search, corpus totals, collected counts and warnings. Treat only `complete: true` as reconciled coverage. The service requests up to 50 snippets per document for export. The source may limit pages or matches. Fewer results, unverified counts, missing pairs, repeated documents or a changed result set can prevent completion. Save the verified portion and its report. Clear the browser copy after saving on shared machines. The service does not provide complete works, long-running server jobs, arbitrary source queries or account diagnostics.

### Corpus totals and counts

| Tool | Purpose and limits |
| --- | --- |
| `getCorpusStats` | Texts, sentences and word tokens where reported |
| `getCorpusStatsDetails` | Totals and any disambiguation breakdown. Groups may overlap |
| `countWordForm` | One literal word form using the RNC form field |
| `countLemma` | One literal lemma using the RNC lex field |
| `countByPartOfSpeech` | MAIN only. Restrict a lemma or form to S, V, A or ADV |
| `batchCount` | Compare two or three distinct lemma or form queries in one corpus, in order |
| `searchLexGramm` | One tagged item or two positions with a signed distance of −10 to 10 words |
| `searchParallel` | One foreign and one Russian item in aligned PARA texts. No inferred translation or per-language IPM |
| `getQueryStatistics` | MAIN only. Filter one item by an overlapping range of creation years, a fiction genre, or both |

A simple count uses the returned corpus volume for occurrences per million tokens (IPM). A filtered count uses only the reported subcorpus size. If that denominator is missing or zero, IPM is omitted. For example, the lemma `книга` in MAIN texts dated 2000–2002 returned 13,939 hits in 30,239,321 subcorpus tokens, or about 460.96 per million.

### Word Portrait in MAIN

| Tool | Purpose and limits |
| --- | --- |
| `getLemmaDateStats` | Up to 25 consecutive years, counting each group in every overlapping year |
| `getYearlyDistribution` | Up to 250 years in a single Word Portrait request. Select `exact` for single-year dates or `intersect` for overlapping intervals |
| `getWordPortrait` | Source frequency per million and frequency category where available |
| `getWordPortraitDetails` | Numeric breakdown by `pri_cat`, `sphere` or `genre_fi`. Groups can overlap |
| `compareWordSketches` | Two lemmas with the same part of speech. Sketch hits and relation sample sizes. A supplied collocate is matched locally within the returned sample |

**Do not sum overlapping years.** A year with incomplete counts can have a lower bound (`minimumHits`), with no full count or IPM. Missing years remain unknown. The source for these series is the Word Portrait, whose scope can differ from a direct concordance count. A missing collocate in a sketch sample does not establish zero occurrences.

### Field codes and availability

| Tool | Purpose and limits |
| --- | --- |
| `getHealth` | Local service status and declared limits. Does not check source credentials or reveal remaining quota |
| `getCorpusConfig` | Recognized settings and supported Word Portrait features advertised by the RNC |
| `listCorpusAttributes` | Recognized field names, source field count and fields with a reported statistics flag |
| `getCorpusAttribute` | Known MAIN options for `gr`, `syntax`, `genre_fi` or `pri_cat` |
| `getLexGrammSearchForm` | Recognized lexical fields and distance bounds in the source form |
| `getParallelSearchForm` | Recognized fields for each side of the bilingual PARA form |

A value of 1 in an option map records presence. A source form may advertise more fields or a wider distance range than the public search supports. Use [the recorded requests](release-state.json) for examples of supported inputs.

## Shared allowance

All users and tools share **1,000 RNC API attempts per UTC day**. Discovery, local health checks, rejected arguments and requests blocked during a source cooldown use no RNC attempts. Generating a link and opening the form are free of RNC calls. Each preview, continuation or export page uses one attempt when sent. Batch comparisons charge each item immediately before sending it, up to three. A failure stops the sequence. `completed` can contain the earlier results and `failedIndex` is zero-based. Do not retry completed items.

Failed and timed-out upstream requests consume attempts. There is no automatic retry. A source 429 pauses the live object for the specified interval or 60 seconds by default. Local exhaustion returns HTTP 429 with `DAILY_LIMIT_REACHED` and the UTC reset. [Workers Free](https://developers.cloudflare.com/workers/platform/limits/) and [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/) have separate usage limits.

## Verification

Run the following from the repository root with Node.js 22.16.0. These commands do not call the RNC.

```sh
node --test rnc-public/quota.test.mjs
node rnc-public/verify-samples.mjs
node rnc-public/verify-contexts.mjs
node rnc-public/verify-live.mjs
```

The first command tests the quota logic using local SQLite. The second checks the recorded numeric outputs and denominators. The third checks the context evidence, citation counts and export coverage. The fourth reads the live pages, form, scripts, health response and MCP definitions. It does not measure remaining capacity.

With the patched Worker source and its dependencies available, run `node rnc-public/verify-headers.mjs /path/to/worker`. This offline check intercepted 35 outbound requests, including both batch items, continuations and export pages. It verified the headers and one reservation per request.

An optional `node rnc-public/verify-samples.mjs --live` replays the 24 examples. **This costs up to 24 RNC attempts** and stops on the first failure or difference. Source updates can change reference numbers. Never run this loop as a scheduled health check.

The release passed 44 Worker tests with simulated upstream responses and 3 independent quota tests. Version 14's live replay covered the original 20 tools in 24 cases. Eight earlier cases matched their previous results. Four count comparisons matched independent checks.

Version 16 passed 13 live observations with 10 RNC attempts. The filtered MAIN result was 428 hits in 154 documents. The Russian–English example gave 921 hits in 132 documents. Each returned 5 then 15 unique contexts with the requested credits. The three-page MAIN export for 2000–2009 contained 94 contexts, 98 hits and 24 documents. The single sampled PARA export page remained correctly marked partial. The [release record](release-state.json) separates this run from version 14's numeric replay and version 15's timeouts.


The concurrency test admitted exactly 64 of 80 simultaneous attempts after 936 had been spent. A separate mixed-batch test allowed exactly 14 more attempts after 986. Only local tests filled the budget.

## Source changes

The patches apply to the dedicated version 8 source tree in this order.

1. [Shared quota](quota-1000.patch) raised the allowance from 64 to 1,000 without resetting usage.
2. [Website](homepage.patch) added the repository link.
3. [Numeric statistics](public-statistics.patch) added three tools, fixed SYNTAX through the documented GET endpoint and handled missing counts and source backoff.
4. [Research tools](research-tools.patch) added 14 public operations, numeric response filters, quota tests, website documentation and a regression suite.
5. [Contexts and export](contexts.patch) adds the four new definitions, identification headers, website form, quota sharing, bounded response times and regression tests. The patch applies directly to the version 14 source tree and includes the version 15 changes.

The full Worker tests use this separate source tree. The public repository contains release patches, evidence and standalone checks. The repository root's `wrangler.jsonc`, OpenAPI files and deploy script belong to a separate MyGPT service. Do not use them to deploy RNC Public.
