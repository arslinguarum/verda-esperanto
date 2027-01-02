# Verda · Learn Esperanto

Read **18 illustrated stories** with English, Spanish, French or Russian guidance. Select a word for its meaning, listen to the sentence, then save the word for spaced review. Each lesson ends with comprehension, grammar and dictation exercises.

![Verda’s illustrated lakeside village](dist/assets/lake.webp)

## Run locally

From the project root, start a static HTTP server with Python 3.

```sh
python3 -m http.server 3000 --bind 127.0.0.1 --directory dist
```

Visit [localhost:3000](http://localhost:3000). The editable source, fonts and recordings are in `dist/`. To host your own copy, publish that directory as a static site. The app runs without a build, account, API keys or a database. Unless [optional accounts](docs/accounts.md) are set up, progress stays in each browser. Export a backup before changing devices or domains.

## Languages

Choose EN, ES, FR or RU from the header. Progress is shared, so switching never resets it. The initial selection follows the browser language, or English if there is no match. Each of the 109 passage lines has an independent translation and audio control. The recordings and timestamps in `timing.js` use the same zero-based line numbers. Regenerate both together when changing the Esperanto text. Explanations, definitions and interface text live in `spanish.js`, `french.js` and `russian.js`, which share the same exports. Notes are written for speakers of each language and aren’t literal copies. Add grammar and dictation targets to `practice.js`.

Each lesson saves the last completed exercise. The dictionary groups inflected forms, so *pomoj* and *pomojn* share one entry and one review card. It searches Esperanto and the chosen language (English and Spanish are searched together), and accepts x-system input. Below the course words, the same search covers a general dictionary in the chosen language. Its words have no recording and can’t be added to review. During reviews, use Space to reveal the meaning and 1 through 4 to rate the card. A rating can be undone until you leave the session. Backups are available in settings and progress. Restore validates the file, then asks before replacing the local record.

## Development

Use Node.js 24. Run `node course.test.mjs` for the dependency-free checks, or run the full suite in all four languages with the commands below.

```sh
npm ci
npm test
```

The interaction checks simulate reading, completing all exercises, reviewing words, undoing ratings and restoring progress. They use jsdom with mocked playback and layout. Check sound and responsive layout in a real browser when changing the player or the UI.

See [Contributing](CONTRIBUTING.md) for instructions on updating vocabulary, translations and audio.

## Code and data

Following the [T3 Code project guidance](https://github.com/pingdotgg/t3code/blob/main/AGENTS.md) on simple systems and testing the main workflow, the browser handles navigation and playback. The scheduling logic is a separate module with explicit time inputs. Course data and the glossary live in separate modules. Only trusted, author-supplied course strings are used in HTML templates. User search text stays in the input value.

`dist/study.js` implements a four-rating scheduler inspired by spaced flashcard systems. It uses learning steps and a per-card ease factor, with a one-minute retry on a lapse. It does not implement Anki sync or FSRS. The app stores progress in browser local storage under `verda.v1`. Words that have left the course are skipped. Progress that can’t be read is set aside under `verda.v1.rescue` and can be downloaded from Backup and restore. Open tabs pick up each other’s changes. A study session counts time on reading, vocabulary and active review screens while visible and recently used. Daily goals use the device’s local calendar. `dist/vendor/` holds parts of the Firebase SDK under the Apache License 2.0, used only for optional accounts.

## General dictionary

`dist/dictionary/` holds one file per language, downloaded the first time someone uses the search. Languages never mix: a word without a translation says so and links to its definition in Esperanto.

| Language | Entries with a translation | Sources |
| --- | --- | --- |
| English | about 68,700 | Reta Vortaro, ESPDIC |
| French | about 30,000 | Reta Vortaro |
| Russian | about 21,300 | Reta Vortaro |
| Spanish | about 16,000, plus 5,900 generated | Reta Vortaro, Spanish Wiktionary, AI translation |

The translations come from the sources as they are, except `es-ai.json`. Claude, a model by Anthropic, wrote it for the words that English, French and Russian translate and Spanish doesn’t, based on the Esperanto word and its English and French translations. Each of those entries says “Traducción generada por IA” on the site, ranks after equal matches by people, and gives way when a source adds its own translation. The model checked a random sample of 120 against Reta Vortaro’s definitions and found one wrong and one incomplete. It also checked every word with two dictionary entries, about 70, and found three wrong. All five are corrected. No person has reviewed them. `node scripts/dictionary.mjs ../dictionary-sources` downloads the sources and rebuilds the files.

## Teaching sources

- [Lernu! grammar](https://lernu.net/gramatiko) by Bertilo Wennergren informs the sequence and examples. Each lesson cites a specific topic.
- [English Wiktionary’s basic glossary](https://en.wiktionary.org/wiki/Appendix:Basic_Esperanto_glossary) informed common expressions. Vocabulary explanations are contextual, with dictionary lookups at the word level. Wiktionary contributors publish under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- [Ivy Kellerman Reed, A Complete Grammar of Esperanto](https://www.gutenberg.org/ebooks/7787) inspired the graded reading approach and everyday scenes.

Original illustrations were generated for Verda. Recordings use [Voĉo](https://github.com/arslinguarum/voco) with the Polish MC Speech neural voice adapted for Esperanto. Pronunciation is approximate, particularly h and ĥ. The site serves pre-rendered MP3s and does not ship the model. See [voice credits](https://github.com/arslinguarum/voco/blob/83f6259/NOTICE.md) and [audio generation](CONTRIBUTING.md#generating-audio). The files in `dist/audio/` use the lowercase form for individual words and zero-based indices for lesson recordings. The Yeseva One, DM Sans and Onest font and Lucide icon licenses are in `dist/assets/`.

## Licensing

- Verda’s software, scripts, tests and documentation use the [MIT License](LICENSE).
- The lesson text, translations, exercises, vocabulary data, illustrations and synthesized recordings are available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) to the extent rights apply. This includes course data embedded in JavaScript files. Credit Verda contributors, preserve the source credits above, link the license, indicate changes and share adaptations under the same terms.
- The general dictionary keeps its sources’ terms, file by file. `en.json`, `es.json`, `fr.json` and `ru.json` in `dist/dictionary/` are adapted from [Reta Vortaro](https://reta-vortaro.de/) under the [GNU GPL 2.0](dist/dictionary/LICENSE-GPL-2.0.txt). `es-ai.json` derives from Reta Vortaro and has the same license. `es-wiktionary.json` is adapted from [Spanish Wiktionary](https://es.wiktionary.org/) through [Kaikki.org](https://kaikki.org/eswiktionary/Esperanto/) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). `en-espdic.json` is adapted from [ESPDIC](http://www.denisowski.org/Esperanto/ESPDIC/espdic_readme.html) by Paul Denisowski under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). See the [notice](dist/dictionary/NOTICE.txt) for the changes.
- Yeseva One, used for titles, has the [SIL Open Font License 1.1](dist/assets/yeseva-license.txt).
- DM Sans uses the [SIL Open Font License 1.1](dist/assets/font-license.txt). Onest, used for Cyrillic, has the [same license](dist/assets/onest-license.txt). The [Lucide and Feather notices](dist/assets/icons-license.txt) cover the icon set. External reference sites retain their own licenses.
