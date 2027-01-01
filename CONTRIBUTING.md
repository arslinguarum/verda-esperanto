# Contributing to Verda

Esperanto corrections, clearer explanations and accessibility improvements are welcome. Include the lesson title and a short example when reporting a translation or pronunciation issue. Keep personal progress backups out of issue reports and commits.

## Editing a lesson

1. Edit the Esperanto sentences and English glosses in `dist/course.js`. Keep existing lesson indices stable because learner progress refers to them. Put the correct answer first in each choice set. The app shuffles answers at runtime.
2. Match each translation and question in `dist/spanish.js` by lesson and line. Add new words to both `dist/lexicon.js` and the Spanish glossary. Check the dictionary link for inflected forms.
3. In `dist/practice.js`, use a dictation target that appears in the lesson and three distinct options for the grammar exercise.
4. For changed Esperanto text, run `npm ci` with Node.js 24, then `npm run audio` with FFmpeg on your PATH. This rewrites all lesson and word MP3s and the matching `dist/timing.js`. Check the diff for unrelated changes, especially across FFmpeg versions. Listen to the edited lines at normal and reduced speed.
5. Run `npm test` and try the lesson in both languages. Include the relevant tests, recordings and timestamp changes in the same pull request.

## Submitting changes

Keep changes focused. Describe the problem, the change and how you tested it. Cite sources for language corrections. Use original writing or compatible material with attribution. See the [licensing section](README.md#licensing) for the terms covering code and educational material.
