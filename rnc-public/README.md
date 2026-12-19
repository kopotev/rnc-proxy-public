# RNC Public for ChatGPT

[Overview](https://rnc-public-api-free.rnc-public-free.workers.dev/) · [Support](https://rnc-public-api-free.rnc-public-free.workers.dev/support) · [Privacy](https://rnc-public-api-free.rnc-public-free.workers.dev/privacy) · [Terms](https://rnc-public-api-free.rnc-public-free.workers.dev/terms)

RNC Public returns live aggregate numbers from the [Russian National Corpus API](https://ruscorpora.github.io/public-api/). It covers 24 corpus codes. For the parallel corpus (`PARA`), a request can also specify a supported three-letter language code. Available data depend on the corpus.

| MCP tool | Example input | Result when available |
| --- | --- | --- |
| `getCorpusStats` | `{"corpus":{"type":"MAIN"}}` | Totals for texts, sentences and word tokens |
| `countWordForm` | `{"corpus":{"type":"MAIN"},"word":"книги"}` | Occurrences of one word form, matching texts and frequency per million words |
| `countLemma` | `{"corpus":{"type":"MAIN"},"lemma":"книга"}` | Occurrences of one lemma, matching texts and frequency per million words |

| `getCorpusStatsDetails` | `{"corpus":{"type":"MAIN"}}` | Totals and any breakdown by disambiguation type. Groups can overlap. |
| `countByPartOfSpeech` | `{"corpus":{"type":"MAIN"},"term":"печь","match":"lemma","partOfSpeech":"S"}` | Counts for a lemma or form with an S, V, A or ADV restriction. MAIN only. |
| `getLemmaDateStats` | `{"corpus":{"type":"MAIN"},"lemma":"книга","partOfSpeech":"S","yearFrom":2000,"yearTo":2002}` | Creation-date counts from the RNC Word Portrait. MAIN only, up to 25 consecutive years. |

The date tool makes a single Word Portrait request. It selects the requested years locally. Each multi-year source group counts once in each overlapping year. **Never add those years together.** Where the source omits hit counts in part of a year, `groupsWithoutHits` gives the number of such groups and `minimumHits` is a lower bound. The tool omits a full count and IPM for incomplete years. Missing years remain unknown.

[Проверка с коллегами и обратная связь](PILOT_RU.md) includes sample prompts. Use public examples only in GitHub issues. The [support page](https://rnc-public-api-free.rnc-public-free.workers.dev/support) provides a private contact option.

The public endpoint is `https://rnc-public-api-free.rnc-public-free.workers.dev/mcp` (Streamable HTTP, POST). The tools return numbers only. Corpus examples, batch searches, stored jobs and downloads are outside this service. A missing statistic or a source error leaves the result unknown.

## Shared daily limit

**1,000 attempts per UTC day** cover all users and all six tools together. Each lookup that proceeds to the RNC reserves a single attempt. If the RNC returns HTTP 429 the active instance pauses new requests for the indicated interval, up to 24 hours, with a default of 60 seconds. Calls stopped by this pause use no further attempts. A source error or timeout uses the reservation. The Worker makes no automatic retries. Initialization, tool discovery and locally rejected inputs cost zero RNC attempts.

When the budget runs out, the Worker returns HTTP 429 with `DAILY_LIMIT_REACHED`, a UTC reset time and a `Retry-After` header. The next day begins at **00:00 UTC**. The first request of the new day starts a fresh count. The counter stores the day and usage, with no search terms or source results.

This project limit counts outbound RNC attempts. Incoming requests and the counter also have separate [Workers Free](https://developers.cloudflare.com/workers/platform/limits/) and [Durable Objects Free](https://developers.cloudflare.com/durable-objects/platform/pricing/) limits. A busy service or an upstream outage can make a lookup unavailable earlier.

## Release verified on 19 December 2026

The active Worker is **version 13**. OpenAI’s MCP scan listed all six tools as **Published** with no findings. The ChatGPT plugin package remains at 3.1.1. The input schemas, descriptions and annotations for the original three tools are unchanged. The [live results](release-state.json) cover eight checks across the six tools. All 21 Worker tests passed locally, including concurrency at the daily limit, missing statistics and a simulated upstream HTTP 429.

The [statistics patch](public-statistics.patch) applies after the [homepage link patch](homepage.patch) on top of the original [quota patch](quota-1000.patch). The privacy page now explains the part-of-speech option and how creation dates and SYNTAX queries are handled. Each of these changes runs in the same dedicated Workers Free account.

### Earlier changes on the same day

Worker version 10 replaced version 8. The only change in the executable bundle was the daily limit, raised from 64 to 1,000. The counter kept its namespace and identity, so earlier attempts on the same UTC day still count. The overview, support and terms pages now state the new limit. The ChatGPT package stayed at 3.1.1. The tool names, descriptions, annotations and schemas stayed the same.

At version 10, all 17 Worker tests passed with a simulated RNC endpoint. With 936 attempts already used, 80 concurrent calls resulted in 64 upstream requests and 16 HTTP 429 responses. The simulated upstream returned HTTP 500, so this also verified that failed attempts counted. The live checks compared the active code and static files against the tested build and used one post-release corpus statistics call. See [release-state.json](release-state.json) for the recorded checks and hashes.

Version 11 added the [project link](https://github.com/kopotev/rnc-proxy-public) to the homepage. The live check verifies this link.

**SYNTAX fixed in version 12.** Both lexical tools now use the documented GET query directly in SYNTAX. The earlier POST request returned HTTP 500. The live checks found 749 occurrences of the lemma *книга* in 189 texts and 207 occurrences of the surface form *книги* in 103 texts. The [ChatGPT listing](https://chatgpt.com/plugins/plugin_asdk_app_6b14725a92fc8191885b7e55d076f861) still carries the earlier warning until the package description is updated. The [support page](https://rnc-public-api-free.rnc-public-free.workers.dev/support) explains the change.

## Repeat the checks

Use Node.js 22.16.0 from the repository root. Both commands use built-in Node modules.

```sh
node --test rnc-public/quota.test.mjs
node rnc-public/verify-live.mjs
```

The first command runs three offline tests. It tests a [snapshot of the reservation and reset functions](quota.mjs) with an in-memory SQLite database. The second reads the overview, support and terms pages, the health endpoint and the MCP catalog. It never calls a corpus tool. It checks the advertised policy and tool list. It cannot measure the remaining shared quota.

The [release patch](quota-1000.patch) records the changes to the Worker source, its regression tests and the three pages relative to the version 8 source tree. The full Worker suite uses that separate tree and local fixtures. This directory contains release evidence and standalone checks. The repository's root `wrangler.jsonc` and deploy script target the separate MyGPT service.
