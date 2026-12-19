# RNC Public for ChatGPT

[Overview](https://rnc-public-api-free.rnc-public-free.workers.dev/) · [Support](https://rnc-public-api-free.rnc-public-free.workers.dev/support) · [Privacy](https://rnc-public-api-free.rnc-public-free.workers.dev/privacy) · [Terms](https://rnc-public-api-free.rnc-public-free.workers.dev/terms)

RNC Public returns live aggregate numbers from the [Russian National Corpus API](https://ruscorpora.github.io/public-api/). It covers 24 corpus codes. For the parallel corpus (`PARA`), a request can also specify a supported three-letter language code. Available data depend on the corpus.

| MCP tool | Example input | Result when available |
| --- | --- | --- |
| `getCorpusStats` | `{"corpus":{"type":"MAIN"}}` | Totals for texts, sentences and word tokens |
| `countWordForm` | `{"corpus":{"type":"MAIN"},"word":"книги"}` | Occurrences of one word form, matching texts and frequency per million words |
| `countLemma` | `{"corpus":{"type":"MAIN"},"lemma":"книга"}` | Occurrences of one lemma, matching texts and frequency per million words |

The public endpoint is `https://rnc-public-api-free.rnc-public-free.workers.dev/mcp` (Streamable HTTP, POST). The tools return numbers only. Corpus examples, batch searches, stored jobs and downloads are outside this service. A missing statistic or a source error leaves the result unknown.

## Shared daily limit

**1,000 attempts per UTC day** cover all users and all three tools together. Each valid lookup reserves one attempt before the Worker contacts the RNC. A source error or timeout uses the reservation. The Worker makes no automatic retries. Initialization, tool discovery and locally rejected inputs cost zero RNC attempts.

When the budget runs out, the Worker returns HTTP 429 with `DAILY_LIMIT_REACHED`, a UTC reset time and a `Retry-After` header. The next day begins at **00:00 UTC**. The first request of the new day starts a fresh count. The counter stores the day and usage, with no search terms or source results.

This project limit counts outbound RNC attempts. Incoming requests and the counter also have separate [Workers Free](https://developers.cloudflare.com/workers/platform/limits/) and [Durable Objects Free](https://developers.cloudflare.com/durable-objects/platform/pricing/) limits. A busy service or an upstream outage can make a lookup unavailable earlier.

## Release verified on 19 December 2026

Worker version 10 replaced version 8. The only change in the executable bundle was the daily limit, raised from 64 to 1,000. The counter kept its namespace and identity, so earlier attempts on the same UTC day still count. The overview, support and terms pages now state the new limit. The ChatGPT package stayed at 3.1.1. The tool names, descriptions, annotations and schemas stayed the same.

All 17 Worker tests passed with a simulated RNC endpoint. With 936 attempts already used, 80 concurrent calls resulted in 64 upstream requests and 16 HTTP 429 responses. The simulated upstream returned HTTP 500, so this also verified that failed attempts counted. The live checks compared the active code and static files against the tested build and used one post-release corpus statistics call. See [release-state.json](release-state.json) for the recorded checks and hashes.

**Known limitation.** In the live check, `getCorpusStats` worked for `SYNTAX`. The current lexical search path returned `SOURCE_HTTP_ERROR` with upstream status 500 for both `countLemma` and `countWordForm` in that corpus. The quota change preserves this behavior.

## Repeat the checks

Use Node.js 22.16.0 from the repository root. Both commands use built-in Node modules.

```sh
node --test rnc-public/quota.test.mjs
node rnc-public/verify-live.mjs
```

The first command runs offline. It tests a [snapshot of the reservation and reset functions](quota.mjs) with an in-memory SQLite database. The second reads the three public pages, the health endpoint and the MCP catalog. It never calls a corpus tool. It checks the advertised policy and tool list. It cannot measure the remaining shared quota.

The [release patch](quota-1000.patch) records the changes to the Worker source, its regression tests and the three pages relative to the version 8 source tree. The full Worker suite uses that separate tree and local fixtures. This directory contains release evidence and standalone checks. The repository's root `wrangler.jsonc` and deploy script target the separate MyGPT service.
