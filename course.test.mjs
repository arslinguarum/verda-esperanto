import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { words, lessons, units, grammar } from "./dist/course.js";
import { glossary, lemma } from "./dist/lexicon.js";
import {
  minute,
  day,
  newCard,
  schedule,
  dueWords,
  initialState,
  dateKey,
  streak,
} from "./dist/study.js";

test("readings have full text, translations, choice sets, art and audio", () => {
  assert.equal(lessons.length, units.length * 6);
  for (const [i, l] of lessons.entries()) {
    assert.ok(grammar[l.topic]);
    assert.equal(new Set(l.choices).size, 3);
    assert.ok(l.sentences.length >= 6);
    for (const [eo, en] of l.sentences) assert.ok(eo && en);
    assert.ok(fs.existsSync("dist/assets/scene-" + l.image + ".webp"));
    assert.ok(fs.statSync("dist/audio/lesson" + i + ".mp3").size > 25000);
  }
});
test("all tokens have glosses and non-empty recordings", () => {
  for (const w of words) {
    assert.ok(glossary[w], w);
    assert.ok(fs.statSync("dist/audio/" + w + ".mp3").size > 800, w);
  }
  assert.equal(lemma("arbojn"), "arbo");
  assert.equal(lemma("manĝu"), "manĝi");
  assert.equal(lemma("du"), "du");
  assert.equal(lemma("iris"), "iri");
});
test("starter deck is available immediately and ordered by due time", () => {
  const s = initialState();
  assert.equal(dueWords(s.cards).length, 6);
  assert.ok(dueWords(s.cards).every((w) => words.includes(w)));
  const a = newCard(10),
    b = newCard(5);
  assert.deepEqual(dueWords({ a, b }, 9), ["b"]);
  assert.deepEqual(dueWords({ a, b }, 10), ["b", "a"]);
});
test("success lengthens intervals and a lapse schedules a quick retry", () => {
  let card = newCard(0);
  const good = schedule(card, "Good", 0);
  assert.equal(good.due, day);
  assert.equal(schedule(card, "Hard", 0).due, 10 * minute);
  assert.equal(schedule(card, "Easy", 0).due, 4 * day);
  assert.equal(schedule(good, "Good", day).due, 4 * day);
  assert.equal(schedule(good, "Again", day).due, day + minute);
  for (let i = 0; i < 25; i++) card = schedule(card, "Again", 0);
  assert.equal(card.ease, 1.3);
  assert.equal(card.reviews, 25);
});
test("goals preserve yesterday’s streak until the end of today", () => {
  const log = { [dateKey(-1)]: 600, [dateKey(-2)]: 620 };
  assert.equal(streak(log, 10), 2);
  log[dateKey()] = 601;
  assert.equal(streak(log, 10), 3);
  assert.equal(streak(log, 15), 0);
});

import { spanish, glossaryES, grammarES } from "./dist/spanish.js";
import { timing } from "./dist/timing.js";
import { lineAt } from "./dist/playback.js";
import {
  practice,
  normalizeAnswer,
  isCorrect,
  choiceOrder,
} from "./dist/practice.js";
import { validateState, parseBackup } from "./dist/backup.js";
import { matchesWord } from "./dist/language.js";

test("every recording has Spanish, an ordered timeline and a playable exercise", () => {
  assert.equal(spanish.length, lessons.length);
  for (const w of words) assert.ok(glossaryES[w], w);
  for (const [i, l] of lessons.entries()) {
    const s = spanish[i];
    assert.ok(grammarES[l.topic]);
    assert.equal(s.lines.length, l.sentences.length);
    assert.equal(s.choices.length, 3);
    assert.equal(timing[i].length, l.sentences.length);
    for (const [n, sec] of timing[i].entries()) {
      assert.ok(s.lines[n]);
      assert.equal(lineAt(i, sec), n);
      if (n > 0) assert.equal(lineAt(i, sec - 0.01), n - 1);
    }
    const [sentence, a, b, c, target] = practice[i];
    assert.ok(sentence.includes("___"));
    assert.equal(new Set([a, b, c]).size, 3);
    assert.ok(
      l.sentences.some(([text]) =>
        text
          .toLowerCase()
          .match(/\p{L}+/gu)
          .includes(target),
      ),
      target,
    );
    assert.ok(isCorrect(i, target.toUpperCase()));
    assert.deepEqual(choiceOrder().sort(), [0, 1, 2]);
  }
});
test("dictation accepts Esperanto x-system spelling, and vocabulary supports three languages", () => {
  assert.equal(normalizeAnswer("  Cx Gx hx jx sx ux "), "ĉ ĝ ĥ ĵ ŝ ŭ");
  assert.ok(matchesWord("arbo", "arbol"));
  assert.ok(matchesWord("loĝas", "logxas"));
  assert.ok(matchesWord("loĝas", "live"));
  assert.ok(!isCorrect(0, "saluto"));
});
test("backup round-trip, legacy migration and invalid import protection", () => {
  const state = initialState();
  state.done.push(0);
  state.steps = { 1: 2 };
  state.contexts.saluton = [0, 0];
  const input = JSON.stringify({ format: "verda-1", progress: state });
  assert.deepEqual(parseBackup(input), validateState(state));
  assert.throws(() => parseBackup("{}"));
  assert.throws(() =>
    validateState({ ...state, cards: { unknown: state.cards.mi } }),
  );
  assert.throws(() => validateState({ ...state, contexts: { mi: [100, 20] } }));
  assert.throws(() => validateState({ ...state, steps: { 0: 3 } }));
  assert.throws(() => validateState({ ...state, goal: "10" }));
});
test("new goals never rewrite a successful previous day", () => {
  const yesterday = dateKey(-1);
  assert.equal(streak({ [yesterday]: 300 }, 20, { [yesterday]: 5 }), 1);
});

test("Marko introduces himself and earlier Ana cards retain a valid context", () => {
  for (const i of [0, 1]) {
    assert.match(lessons[i].sentences[0][0], /estas Marko/);
    assert.match(lessons[i].sentences[0][1], /Marko/);
    assert.match(spanish[i].lines[0], /Marko/);
    assert.match(practice[i][0], /Marko/);
  }
  for (const pair of [[0, 0], [1, 0], [2, 0], [2, 5]]) {
    const s = initialState();
    s.cards.ana = newCard(1);
    s.contexts.ana = pair;
    const updated = validateState(s);
    assert.deepEqual(updated.cards, s.cards);
    assert.deepEqual(updated.contexts.ana, [8, 1]);
    assert.deepEqual(validateState(updated), updated);
  }
});

test("each story has its own illustration and revised examples stay usable", () => {
  assert.equal(new Set(lessons.map(l => l.image)).size, lessons.length);
  for (const [w, i, j] of [
    ["mi", 8, 4], ["tri", 13, 2], ["estas", 16, 3], ["via", 16, 3],
    ["jes", 16, 4], ["mi", 16, 4], ["saluton", 17, 4], ["vi", 17, 4],
  ]) {
    const state = initialState();
    state.contexts[w] = [i, j];
    const updated = validateState(state);
    assert.deepEqual(validateState(updated), updated);
    assert.deepEqual(updated.cards, state.cards);
  }
  assert.ok(lessons[16].sentences.every(([line]) => !line.startsWith("—")));
  assert.match(lessons[14].title, /Ana/);
  assert.match(lessons[14].sentences.at(-1)[0], /Leo/);
});
