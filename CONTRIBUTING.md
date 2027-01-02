# Contributing to Verda

Esperanto corrections, clearer explanations and accessibility improvements are welcome. Include the lesson title and a short example when reporting a translation or pronunciation issue. Keep personal progress backups out of issue reports and commits.

## Editing a lesson

1. Edit the Esperanto sentences and English glosses in `dist/course.js`. Keep existing lesson indices stable because learner progress refers to them. Put the correct answer first in each choice set. The app shuffles answers at runtime.
2. Match each translation and question in `dist/spanish.js`, `dist/french.js` and `dist/russian.js` by lesson and line. Add new words to `dist/lexicon.js` and to the glossary in each of those files. Adapt grammar notes to what speakers of that language already know. Check the dictionary link for inflected forms.
3. In `dist/practice.js`, use a dictation target that appears in the lesson and three distinct options for the grammar exercise.
4. For changed Esperanto text, follow [Generating audio](#generating-audio). This rewrites the selected MP3s and the matching `dist/timing.js`. Check the diff for unrelated changes, especially across FFmpeg versions. Listen to the edited lines at normal and reduced speed.
5. Run `npm test` and try the lesson in every language. Include the relevant tests, recordings and timestamp changes in the same pull request.

## Adding or editing a language

Interface text in `dist/app.js` is written in English as `t("…")`. Each language file translates it under `strings`, with the English text as the key. Use `count(n, "words")` for text that follows a number, and list the plural forms under `counts`. To add a language, copy a file with its exports and add it to `companions` in `dist/language.js`. The tests report missing or unused text. In French, use no-break spaces before ? ! : ; and inside « ». Check that the fonts in `dist/style.css` cover the new letters.

## Updating the general dictionary

Run `node scripts/dictionary.mjs ../dictionary-sources` with an empty folder to fetch the current sources. Don’t edit the files in `dist/dictionary/` by hand, because the next build replaces them. The exception is `es-ai.json`, the generated Spanish translations: correct them there, and the build keeps them until a source translates the word. Send translation corrections to Reta Vortaro, Wiktionary or ESPDIC. After a rebuild, update the date in `dist/dictionary/NOTICE.txt`, the counts in the README and the cache version.

## Generating audio

Use Node.js 24 and FFmpeg with MP3 encoding. From the Verda root, fetch Voĉo once into a new sibling directory, then run the offline build.

```sh
git clone https://github.com/arslinguarum/voco.git ../voco
git -C ../voco checkout 83f6259d91c8333e053f92f01a29bd5476727b35
npm run audio -- lesson0 mondo
```

Use zero-based lesson IDs and lowercase words without extensions. The example replaces only the first reading and the word mondo. Use `lesson9:4` to replace only the fifth line of the tenth reading. The other lines keep their current take, including manual edits. A full rebuild with `npm run audio -- --all` discards manual pronunciation edits, including the final consonants of sed, apud and sub. Check sed in lessons 4 and 13 after any new takes.

For an existing checkout, run `VOCO_DIR=/path/to/voco npm run audio -- lesson0 mondo`. The JavaScript API keeps MC Speech loaded across requests. The script uses 0.94× for passages and 0.88× for word practice. It measures PCM sample counts before encoding each lesson, so keep timing.js and MP3s together. Neural inference can vary slightly across builds. When publishing a replacement set, update the matching cache versions in index.html, app.js and playback.js.

## Submitting changes

Keep changes focused. Describe the problem, the change and how you tested it. Cite sources for language corrections. Use original writing or compatible material with attribution. See the [licensing section](README.md#licensing) for the terms covering code and educational material.
