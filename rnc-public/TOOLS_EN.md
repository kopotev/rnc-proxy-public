# RNC Public · Choosing the right tool

Open the [plugin in ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6b14725a92fc8191885b7e55d076f861) and ask a question in everyday language. To make the results reproducible, specify the corpus, the search method and, where relevant, the date range. Keep a record of the raw counts, the date of access and the units of measurement. The [reference queries and results](release-state.json) date from 19 December 2026. Figures may change as the Russian National Corpus (RNC) is updated.

## Contexts and advanced search

OpenAI’s review on 19 December 2026 listed 26 active tools. All three CSV actions have been published. The general server instructions were still under further review. The current listing for version 3.1.1 still describes the earlier set of features.

| Task | Tool | Example prompt or description |
| --- | --- | --- |
| Combine filters | `countFiltered` | Посчитай в MAIN существительное «книга» в родительном падеже множественного числа в фантастике. Укажи число текстов, объём подкорпуса и IPM. |
| Show contexts | `getContexts` | Приведи пять контекстов по этому запросу с автором, названием произведения и годом. |
| Compare languages | `getParallelContexts` | Дай пять выровненных примеров для «кот» и cat в англо-русском PARA. Сохрани обе стороны, укажи автора и переводчика. |
| Save examples or aligned pairs | `exportContexts` | Limits the sample to the requested number of rows or collects all available pages. |
| Save statistics | `exportStatistics` | Creates a CSV file using the original parameters of any of 21 tools, even for a single value. |
| Check whether a file is ready | `getCsvExport` | Shows progress, completeness, the download link and its expiry time. You do not need to repeat the search. |

To see the next batch, type “Ещё 15 контекстов без изменения условий” in the same chat. The first batch contains up to five examples and the next up to fifteen. If fewer examples are available, do not invent additional ones. If you change the sort order, request the first batch again. Ellipses mark omissions in shortened excerpts. Bibliographic details and dates come from the source. A text may have been written in a different year from the one in which it was published or translated.

The reference query for «книга» returned 428 hits in 154 texts. The subcorpus contained 11,125,843 tokens, giving a frequency of 38.47 instances per million words (IPM). The parallel query for «кот» and *cat* returned 921 hits in 132 documents. Examples 1–5 and 6–20 were checked for both queries. Alignment alone does not establish that one word is a direct translation of the other.

### Setting search criteria

In chat, simply ask a question. In the search form, you can specify up to five positions per language. Choose a lemma or word form for one position. For subsequent positions, you can specify features and distance alone. Each side must contain at least one word. Select “all features” to require all conditions or “any feature” to allow alternatives. For a noun in the genitive plural, use `S, gen, pl`. Set both distance limits to 1 for the word immediately to the right or to −1 for the word immediately to the left. To leave one intervening word on the right, set both limits to 2. Advanced search supports distances from −100 to 100.

To select texts, combine filters for author, title, start and end years, category, genre, sphere of use or other available attributes. In MAIN, use the category field for text type. For a single year, enter the same year in both fields. By default, the search includes texts whose date ranges overlap the specified period. The available fields and their exact values vary by corpus.

#### Example search parameters for developers

```json
{
  "corpus": {"type": "MAIN"},
  "words": [{"lemma": "книга", "grammar": ["S", "gen", "pl"]}],
  "metadata": {"category": "художественная", "genre": "фантастика"}
}
```

For a parallel search, use `{"type":"PARA","lang":"eng"}`, put «кот» in `words` and *cat* in `foreignWords`. To retrieve the next batch, pass the returned value of `next` as `after` and leave all other parameters unchanged.

### Getting a CSV file in chat

| What to type | What you will see in the same chat |
| --- | --- |
| «Сколько раз встречается слово?» | The count and its units. Even thousands of matches do not require a file. |
| «Покажи пять примеров» | Up to five examples with sources. Ask for more to continue. |
| «Покажи 20 примеров» | Up to five examples in the first batch and up to fifteen in the second. |
| «Покажи 21 контекст» | A brief answer, the first few rows and a link to a 21-row CSV if enough contexts are available. |
| «Сохрани эти пять примеров в CSV» | A file even for a small sample. The search runs again, so the order may change. |
| «Выгрузи все контексты» | The server collects all available pages and checks whether the export is complete. |
| «Сохрани статистику по годам в CSV» | A file with annual figures. Missing values are marked `unavailable` and lower bounds are marked `lower_bound`. |

**The download link is valid for 24 hours from the time the file is ready.** The chat shows the exact expiry date and time in UTC. Anyone with the link can download the file. Keep the link and job ID private. Any copy you save stays on your device.

Click **Download CSV** on the card or use the direct link in the message. If ChatGPT displays a table in a side panel, click **Download** there. If no link appears, ask “Проверь готовность этой выгрузки и покажи ссылку со сроком действия” in the same chat. You do not need to enter the search criteria again.

Enter the criteria once in the chat. While the server prepares the file, click **Refresh status** or ask “Готова ли выгрузка?” Checking the status and downloading the file do not count towards the RNC query limit. Once the link expires, request a new export. If the actions are unavailable, check that RNC Public is connected to this chat.

To reproduce the test, search the main corpus for the lemma «книга» in the genitive plural, with the genre set to «фантастика» and the date range set to 2000–2009. The reference query returned 98 hits in 24 documents and produced 94 CSV rows. A single row can contain several hits. Exports of the first 5 and the first 21 rows were also checked for this query.

If you requested a specific number of rows, check the sample size. If you requested all results, check the completeness status, any warnings and the number of pages processed. If a source limitation, a quota or an error interrupts the export, download the partial file marked as incomplete. If there are no data to export, no link is provided.

## Counts and searches

| Task | Tool | Example prompt |
| --- | --- | --- |
| Corpus size | `getCorpusStats` | Сколько в SYNTAX текстов, предложений и словоупотреблений? |
| Annotation | `getCorpusStatsDetails` | Сколько словоупотреблений в MAIN имеют ручное снятие омонимии? |
| Word form | `countWordForm` | Сколько раз в SYNTAX встречается именно форма «книги»? |
| Lemma | `countLemma` | Сколько вхождений у леммы «книга» в SYNTAX? |
| Part of speech | `countByPartOfSpeech` | Как часто «печь» размечена как глагол в MAIN? |
| Comparison | `batchCount` | Сравни одним пакетом лемму «книга» и словоформу «книги» в SYNTAX. |
| Grammar and distance | `searchLexGramm` | Посчитай в MAIN лемму «кот» с глаголом слева или справа на расстоянии одного слова. |
| Parallel texts | `searchParallel` | В англо-русском PARA посчитай совпадения лемм cat и кот в выровненных фрагментах. |
| Subcorpus | `getQueryStatistics` | Посчитай в MAIN лемму «книга» в текстах с датировкой, пересекающей 2000–2002 годы. Каков объём подкорпуса? |

In SYNTAX, the lemma «книга» returned 749 hits in 189 texts and the word form «книги» returned 207 hits in 103 texts. In MAIN, restricting the lemma search to 2000–2002 yielded 13,939 hits in 1,891 texts. Dividing by the subcorpus size of 30,239,321 tokens and multiplying by one million gives 460.96 IPM. Always use the size of the selected subcorpus as the denominator. Using the size of the entire MAIN corpus would give an incorrect frequency.

For a quick count, `searchLexGramm` accepts one position with a feature or two positions with a distance between −10 and 10 words. Each lexical position accepts a single word. The second position may contain just a grammatical or syntactic feature and the distance limits. Set the limits to 1 and 1 to search to the right, or −1 and 1 to search in both directions. In PARA, specify the foreign language using a three-letter code such as `eng`. A match in an aligned segment does not by itself establish translation equivalence.

## Word Portrait in the main corpus (MAIN)

| Task | Tool | Example prompt |
| --- | --- | --- |
| Short time series | `getLemmaDateStats` | Покажи датировки для существительного «книга» в MAIN с 2000 по 2002 год с учётом пересечений. |
| Time series with a choice of dating rules | `getYearlyDistribution` | Для того же слова и периода оставь только тексты с датировкой одним годом. |
| Word Portrait frequency | `getWordPortrait` | Какую частоту на миллион и частотную категорию даёт «Портрет слова» для «книга» как существительного? |
| Text categories | `getWordPortraitDetails` | Сравни показатели портрета «книга» в художественных и нехудожественных текстах. |
| Compare word sketches | `compareWordSketches` | Сравни эскизы существительных «книга» и «газета». Что есть в выборке для прилагательного «толстый»? |

The short series covers up to 25 years. The extended series covers up to 250 years per API call. Both use Word Portrait data. The example below shows how the treatment of dates affects the results for the noun «книга».

| Year | Texts dated to a single year, `exact` | Including overlapping date ranges, `intersect` |
| --- | ---: | ---: |
| 2000 | 2,327 | at least 4,300 |
| 2001 | 3,995 | at least 5,344 |
| 2002 | 5,516 | at least 6,548 |

Some groups in the right-hand column came without counts. The `minimumHits` field gives a lower bound. A text dated to a range of years may appear in several annual totals. Do not add these figures together. To obtain a total for the whole period, run a count in the corresponding subcorpus.

Word Portrait and standard searches may report different frequencies. In a word sketch, the values in `sketchHits` and `joint` follow the order of the two input lemmas. For «книга» and «газета», the counts for the adjective «толстый» in the `amod_S_A` relation were 852 and 13 respectively. A word’s absence from the sample does not establish that the corpus contains no examples.

## Reference tools

| Tool | What you can check |
| --- | --- |
| `getCorpusConfig` | Which known fields and Word Portrait features the corpus lists as available |
| `listCorpusAttributes` | Which fields appear in the corpus description and which are flagged as having statistics |
| `getCorpusAttribute` | Which codes MAIN uses for grammar `gr`, syntax `syntax`, genre `genre_fi` or category `pri_cat` |
| `getLexGrammSearchForm` | Which fields and distance limits the original lexical and grammatical search form offers |
| `getParallelSearchForm` | Which fields are available on each side of the selected language pair in PARA |
| `getHealth` | Whether RNC Public is responding and what the shared limit is. This check uses no RNC queries and does not show the remaining quota. |

A value of 1 beside a code means that the code appears in the reference list. It does not indicate the number of hits. Only known public fields are shown. The original RNC form may offer additional settings.

## Query limits

All users share a limit of 1,000 requests to the RNC per UTC day. A batch may contain two or three distinct queries. Each item sent counts as one attempt. Processing stops on the first error. Earlier results may be available in `completed`. The index in `failedIndex` starts at zero. Do not repeat successful queries. If the RNC imposes a rate limit, wait for the specified interval before trying again.

## Scope of public access

RNC Public provides statistics, field labels and requested examples with sources. The server can prepare a requested CSV file in the background. The plugin does not supply complete works, make arbitrary API calls or disclose the owner’s account details. The research instructions for a future version have yet to be published.

[Scenarios for colleagues (in Russian)](PILOT_RU.md) · [Help and feedback](https://rnc-public-api-free.rnc-public-free.workers.dev/support)
