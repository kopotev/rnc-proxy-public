# RNC Public for ChatGPT

[Use in ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6b14725a92fc8191885b7e55d076f861) · [Website](https://rnc-public-api-free.rnc-public-free.workers.dev/) · [Support](https://rnc-public-api-free.rnc-public-free.workers.dev/support) · [Privacy](https://rnc-public-api-free.rnc-public-free.workers.dev/privacy) · [Terms](https://rnc-public-api-free.rnc-public-free.workers.dev/terms)

[Инструменты и выгрузка](TOOLS_RU.md) · [Проверка с коллегами и обратная связь](PILOT_RU.md) · [Verified requests and results](release-state.json)

RNC Public is an independent integration with the [Russian National Corpus API](https://ruscorpora.ru/api/v1/openapi.json). The public endpoint is `https://rnc-public-api-free.rnc-public-free.workers.dev/mcp` (Streamable HTTP, POST). No user key or login is required. The source lists 24 corpus codes. Available data vary by corpus. Use an assigned ISO 639-3 code for the foreign language of PARA, such as `eng`. Other corpora do not take a language code.

## Release of 19 December 2026

**Worker version 19** serves all Public traffic on Workers Free. The OpenAI publisher overview listed 26 active tools at 17:16 UTC. The previous 23 tool definitions remain unchanged. The new CSV actions `exportContexts`, `exportStatistics` and `getCsvExport` are published. The separate server instructions have one finding and are not published. No manual review or package resubmission was requested. See [OpenAI’s review process](https://developers.openai.com/plugins/deploy/app-review) and the [release record](release-state.json).

On 19 December, the ChatGPT card in version 18 opened a URL with an extra return parameter and the download route returned HTTP 404. The text link worked. Version 19 uses [OpenAI's `redirectUrl: false` option](https://developers.openai.com/plugins/reference) for new cards. For earlier cards the download route accepts a single ChatGPT conversation return parameter and discards it before accessing storage. It never follows the address. Downloading the same 94-row file from the original card succeeded after the fix. In a new statistics card all 21 rows downloaded correctly. The years, counts and rounded IPM values matched the table in chat.

The ChatGPT package remains 3.1.1. The updated logo, copy and research skill are outside this server release. The existing listing's SYNTAX warning and statistics-only description predate the current functionality. See the [support page](https://rnc-public-api-free.rnc-public-free.workers.dev/support).

Every outbound RNC request uses `X-RNC-Client: rnc-proxy-chatgpt-public` and `User-Agent: rnc-proxy-chatgpt-public/0.1.0`. These identify the integration. No end-user identity is required. Header tests inspect outgoing requests. They do not rely on access to RNC logs. The Worker name, account, endpoint, credentials, daily counter and auth settings are unchanged.

### Contexts and combined filters

| Tool | Purpose and availability |
| --- | --- |
| `countFiltered` | Counts and available denominators for structured grammar, distance and bibliographic constraints |
| `getContexts` | Up to five monolingual examples, with up to 15 more on explicit continuation |
| `getParallelContexts` | The same sequence for PARA, keeping both sides of each aligned group together |
| `exportContexts` | Creates a CSV of matching passages or aligned pairs. Set `maxRows` to the requested sample size. Omit it for all available results. |
| `exportStatistics` | Creates a CSV from one of 21 supported sources, including annual series and counts. Use the original `sourceTool` and validated `parameters`. |
| `getCsvExport` | Reads the same job’s progress, coverage, preview, link and exact UTC expiry. No fresh search. |

Use 1–5 positions in `words` and, for PARA, a separate `foreignWords` array. Use a literal lemma or form in at least one position on each side. All tags in `grammar` must hold, while `anyGrammar` specifies alternatives. Subsequent positions take signed `distanceFrom` and `distanceTo` in the range −100 to 100. Combine `metadata` fields such as author, title, creation years, category, genre, text type, translator and region where the corpus supports them. See the [Russian examples](TOOLS_RU.md).

Keep the conditions unchanged and pass the first response's `next` as `after` for one continuation. If the returned prefix changes, `CONTEXTS_CHANGED` prevents an unverified continuation. Cite author, title, year or date range, and any translation credits as supplied. A preview may mark shortened passages with ellipses. Several hits can share one context. A missing credit or count remains unknown.

### CSV in the same conversation

Ask all questions with RNC Public connected. A request for five examples stays in chat. For 6–20 use the initial page and one continuation for the remaining rows. The number requested by the user governs the choice. A count of 10,000 hits is still a count. A request for more than 20 rows, all rows or a file of any size calls for a CSV. Tool selection is made by the client. A live ChatGPT check returned 5 examples, then 15 more, and displayed 20 in chat. Asking for 21 without mentioning CSV produced a five-row preview and a 21-row download. An explicit five-row export and a request for all rows also produced files. This is one observed conversation. Use the [colleague checklist](PILOT_RU.md) to check other clients.

The CSV actions start fresh queries. The response includes up to five preview rows. A slow job can return `preparing`. The chat component checks the same job with `getCsvExport`. A status button and the original conversation provide a way to ask again without starting another job. A ready or partial result includes an attachment link in the text and structured result. The MCP Apps component is optional. No web form is part of this flow.

**Anyone with the URL or job identifier can access the file until its UTC expiry, 24 hours after readiness.** The link contains a random identifier. Keep it private. The Worker serves the file as UTF-8 CSV with a BOM and protects formula-like text. Ready files are read without a new RNC request. Expiration does not affect a copy saved on the user’s device or material already shown in chat. See the [privacy policy](https://rnc-public-api-free.rnc-public-free.workers.dev/privacy).

Verify `rows`, `totalHits` and `totalDocuments` separately. Multiple hits may share a passage. A numbered sample can be ready and satisfy the requested size while `complete` remains false. Source coverage warnings still apply. Use `complete` to check a request for all available results. A partial CSV indicates missing rows. A failed job provides no link. Missing years and lower bounds remain distinguishable in a time series.

The existing SQLite Durable Object stores temporary files in chunks. It processes context pages sequentially, with ten documents requested per page and a 13-second interval. The service stops on source limits, a quota or an error. It also limits preparation to 24 hours, each file to 128 MiB, total file data to 384 MiB, in-progress jobs to eight and stored jobs to 2,048. Expiry is enforced on every read. A scheduled alarm removes expired data even if the user leaves the chat. The earlier website workflow still supports local CSV and JSONL exports from saved searches and browser storage.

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

All users and tools share **1,000 RNC API attempts per UTC day**. Discovery, local health checks, rejected arguments and requests blocked during a source cooldown use no RNC attempts. Downloading a ready file and reading its status cost no RNC requests. An export uses the usual allowance of the source operation. An export of the local service status uses none. Each preview, continuation or export page uses one attempt when sent. Batch comparisons charge each item immediately before sending it, up to three. A failure stops the sequence. `completed` can contain the earlier results and `failedIndex` is zero-based. Do not retry completed items.

Failed and timed-out upstream requests consume attempts. There is no automatic retry. A source 429 pauses the live object for the specified interval or 60 seconds by default. New searches after exhaustion receive HTTP 429 with `DAILY_LIMIT_REACHED` and the UTC reset. A job interrupted by this limit returns a partial file if rows are available. [Workers Free](https://developers.cloudflare.com/workers/platform/limits/) and [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/) have separate usage limits.

## Verification

Run the following from the repository root with Node.js 22.16.0. These commands do not call the RNC.

```sh
node --test rnc-public/quota.test.mjs
node rnc-public/verify-samples.mjs
node rnc-public/verify-contexts.mjs
node rnc-public/verify-live.mjs
node rnc-public/verify-chat-csv.mjs
```

The checks cover the SQLite budget, recorded numerical cases, historical and current coverage, the published website, MCP discovery, tool annotations and the UI resource. Discovery alone creates no files. The server catalog and the publication status in the OpenAI portal are different observations.

With the patched source and dependencies available, run `node rnc-public/verify-headers.mjs /path/to/rnc-public-api-free`. It checks 42 routes and intercepts 41 outbound requests locally. It uses a fixture credential.

An optional `node rnc-public/verify-chat-csv.mjs --run=health` creates a temporary local-status CSV without corpus calls. To repeat the production pilot, add `--run=parallel,years,numbers,sample,all,chat,count,small` instead. **This creates temporary files and spends real RNC attempts.** The recorded run used 11. The script checks the page estimate before the all-results case and stops on a failure. Keep the optional `--show-sample-link` flag out of shared logs. The older statistical replay with `node rnc-public/verify-samples.mjs --live` can spend 24 attempts.

Node.js 22.16.0 passed 58 Worker tests plus three independent quota tests. The release patch replay matched all 41 files. Tests include timeouts, expired links, matching requested quantities, duplicate or reordered source pages, restart handling and data that spans several chunks. Expiry was checked with a controlled SQLite clock. A simulated host tested the inline card at 320 pixels in two languages. The current checks also exercise the ChatGPT download call and the previously rendered card through expiry.

The production MCP replay checked seven CSV files with GET and HEAD. The filtered MAIN query for genitive plural «книга» in science fiction during 2000–2009 returned 98 hits in 24 documents. The three-page file contained 94 passages. The same conditions produced a 21-row CSV, a 5-row CSV and 5 + 15 inline examples. A bilingual sample delivered five pairs and preserved a warning about source coverage. A 21-year table, a SYNTAX count and the local health file also passed. No passage, job identifier or download URL is stored in this repository.


The concurrency test admitted exactly 64 of 80 simultaneous attempts after 936 had been spent. A separate mixed-batch test allowed exactly 14 more attempts after 986. Only local tests filled the budget.

## Source changes

The patches apply to the dedicated version 8 source tree in this order.

1. [Shared quota](quota-1000.patch) raised the allowance from 64 to 1,000 without resetting usage.
2. [Website](homepage.patch) added the repository link.
3. [Numeric statistics](public-statistics.patch) added three tools, fixed SYNTAX through the documented GET endpoint and handled missing counts and source backoff.
4. [Research tools](research-tools.patch) added 14 public operations, numeric response filters, quota tests, website documentation and a regression suite.
5. [Contexts and export](contexts.patch) added filtered counts, citations, bilingual examples, identification headers and the earlier browser export through version 16.
6. [Chat CSV](chat-csv.patch) applies to version 16 and includes all server changes through version 18, the inline component, storage, documentation pages and regression tests.
7. [CSV button fix](csv-download.patch) applies to version 18. It changes the button, the download route and the regression tests for version 19.

The full Worker tests use this separate source tree. The public repository contains release patches, evidence and standalone checks. The repository root's `wrangler.jsonc`, OpenAPI files and deploy script belong to a separate MyGPT service. Do not use them to deploy RNC Public.
