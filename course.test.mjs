import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { words, lessons, letters, units, grammar } from "./dist/course.js";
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
  for (const [, , example] of letters)
    assert.ok(fs.statSync("dist/audio/" + example + ".mp3").size > 800, example);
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

import { entryWords, formsOf, head } from "./dist/families.js";
import { starter } from "./dist/study.js";
import { timing } from "./dist/timing.js";
import { lineAt } from "./dist/playback.js";
import {
  practice,
  normalizeAnswer,
  isCorrect,
  choiceOrder,
} from "./dist/practice.js";
import { validateState, parseBackup } from "./dist/backup.js";
import { prepare, searchDictionary } from "./dist/dictionary.js";
import { companions, matchesWord, searchText } from "./dist/language.js";

test("every language covers the lessons, vocabulary, letters and interface", () => {
  const app = fs.readFileSync("dist/app.js", "utf8");
  const used = new Set(
    [...app.matchAll(/\bt\(\s*("(?:[^"\\]|\\.)*")/g)].map((m) => JSON.parse(m[1])),
  );
  assert.doesNotMatch(app, /\bt\((?!\s*")/);
  const latin = /[a-z]/i;
  for (const [code, c] of Object.entries(companions)) {
    assert.deepEqual(Object.keys(c.strings).sort(), [...used].sort(), code);
    assert.deepEqual(Object.keys(c.grammar), Object.keys(grammar));
    assert.deepEqual(Object.keys(c.glossary).sort(), Object.keys(glossary).sort(), code);
    assert.equal(c.units.length, units.length);
    assert.equal(c.letters.length, letters.length);
    assert.equal(c.weekdays.length, 7);
    assert.equal(c.readings.length, lessons.length);
    for (const w of words) assert.ok(c.glossary[w], code + " " + w);
    for (const [key, forms] of Object.entries(c.counts)) {
      assert.ok(forms.other, key);
      if (forms.one)
        for (const n of [0, 1, 2, 5, 11, 21, 22, 25, 1000])
          assert.ok(forms[new Intl.PluralRules(code).select(n)], code + key + n);
    }
    for (const [i, l] of lessons.entries()) {
      const r = c.readings[i];
      assert.ok(r.subtitle && r.tip && r.question);
      assert.equal(r.lines.length, l.sentences.length, code + i);
      assert.equal(new Set(r.choices).size, 3);
      // Dialogue stays dialogue and a question stays a question.
      for (const [n, [eo]] of l.sentences.entries()) {
        assert.equal(r.lines[n].startsWith("—"), eo.startsWith("—"), code + i + n);
        assert.equal(r.lines[n].includes("?"), eo.includes("?"), code + i + n);
      }
      if (code === "ru")
        for (const text of [r.subtitle, r.question, ...r.lines, ...r.choices])
          assert.doesNotMatch(text, latin);
    }
  }
  // French puts a no-break space inside « » and before ? ! : and ;
  const french = fs.readFileSync("dist/french.js", "utf8").replace(/^\/\/.*$/gm, "");
  assert.doesNotMatch(french, / [?!:;»]|« /);
});
test("every recording has an ordered timeline and a playable exercise", () => {
  for (const [i, l] of lessons.entries()) {
    assert.equal(timing[i].length, l.sentences.length);
    for (const [n, sec] of timing[i].entries()) {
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
test("dictation accepts Esperanto x-system spelling, and search finds translations", () => {
  assert.equal(normalizeAnswer("  Cx Gx hx jx sx ux "), "ĉ ĝ ĥ ĵ ŝ ŭ");
  assert.ok(matchesWord("arbo", "arbol"));
  assert.ok(matchesWord("loĝas", "logxas"));
  assert.ok(matchesWord("loĝas", "live"));
  assert.ok(!isCorrect(0, "saluto"));
  assert.equal(searchText("Йод, ёлка, l’été"), searchText("иод, елка, l'ete"));
});
test("the general dictionary finds words both ways and never mixes languages", () => {
  const load = (name) =>
    prepare(JSON.parse(fs.readFileSync(`dist/dictionary/${name}.json`, "utf8")));
  const first = (list, query) => searchDictionary(list, query)[0]?.word;
  for (const [code, house, minimum] of [
    ["en", "house", 25000], ["es", "casa", 15000],
    ["fr", "maison", 29000], ["ru", "дом", 20000],
  ]) {
    const list = load(code);
    assert.ok(list.filter((e) => e.meaning).length > minimum, code);
    assert.equal(first(list, house), "domo", code);
    assert.equal(first(list, "hundojn"), "hundo", code);
    assert.equal(first(list, "kuris"), "kuri", code);
    assert.equal(first(list, "sxipo"), "ŝipo", code);
    assert.deepEqual(searchDictionary(list, "x"), []);
    for (const { word, meaning, link } of list) {
      assert.ok(word && /^https:\/\/reta-vortaro\.de\/revo\/art\/\w+\.html$/.test(link), word);
      assert.doesNotMatch(word + meaning, /<\w|&\w+;|\n/);
    }
    const cyrillic = list.filter((e) => /\p{Script=Cyrillic}/u.test(e.meaning)).length;
    if (code === "ru") assert.ok(cyrillic > 20000);
    else assert.ok(cyrillic < 5, code + cyrillic);
  }
  const spanish = load("es");
  assert.equal(first(spanish, "año"), "jaro");
  assert.equal(first(spanish, "corazon"), "koro");
  assert.equal(first(load("fr"), "fenetre"), "fenestro");
  assert.equal(first(load("es-wiktionary"), "sana"), "sana");
  assert.equal(first(load("en-espdic"), "cobweb"), "aranereto");
  // A generated translation never covers or outranks one written by a person.
  assert.ok(spanish.every((e) => e.meaning && !e.generated));
  const human = new Set([...spanish, ...load("es-wiktionary")].map((e) => e.word + "|" + e.link));
  const rows = JSON.parse(fs.readFileSync("dist/dictionary/es-ai.json", "utf8"));
  const ai = prepare(rows, true);
  assert.ok(ai.length > 5800);
  for (const { word, meaning, link, generated } of ai) {
    assert.ok(word && meaning && generated && !human.has(word + "|" + link), word);
    assert.doesNotMatch(word + meaning, /<\w|&\w+;|\n|\p{Script=Cyrillic}/u);
  }
  const both = searchDictionary([...ai, ...spanish], "triste");
  assert.equal(both[0].generated, false);
  assert.ok(both.some((e) => e.word === "trista" && e.generated));
});
test("backup round-trip, legacy migration and invalid import protection", () => {
  const state = initialState();
  state.done.push(0);
  state.steps = { 1: 2 };
  state.contexts.saluton = [0, 0];
  const input = JSON.stringify({ format: "verda-1", progress: state });
  assert.deepEqual(parseBackup(input), validateState(state));
  assert.throws(() => parseBackup("{}"));
  assert.throws(() => validateState({ ...state, cards: { mi: { due: "x" } } }));
  assert.throws(() => validateState({ ...state, contexts: [] }));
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
    for (const c of Object.values(companions))
      assert.match(c.readings[i].lines[0], /Marko|Марко/);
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

test("forms of a word share one entry and every form reaches it", () => {
  assert.equal(new Set(entryWords).size, entryWords.length);
  assert.equal(entryWords.flatMap(formsOf).length, words.length);
  for (const w of starter) assert.equal(head(w), w);
  assert.equal(head("pomojn"), head("pomon"));
  assert.notEqual(head("kie"), head("kien"));
  assert.equal(head("unknown"), undefined);
});
test("progress saved per form merges without losing the best schedule", () => {
  const s = initialState();
  s.cards.pomojn = { due: 50, interval: 6 * day, ease: 2.5, reviews: 4 };
  s.cards.pomon = { due: 10, interval: day, ease: 2.3, reviews: 2 };
  s.contexts.pomojn = [4, 4];
  s.known = ["pomoj", "libron", "libroj"];
  const updated = validateState(s);
  const h = head("pomojn");
  assert.deepEqual(updated.cards[h], { ...s.cards.pomojn, reviews: 6 });
  assert.deepEqual(updated.contexts[h], [4, 4]);
  assert.deepEqual(updated.known, [head("libron")]);
  assert.deepEqual(validateState(updated), updated);
});
test("words and examples removed from the course leave other progress intact", () => {
  const s = initialState();
  s.done = [0, 1];
  s.cards.kolektas = newCard(1);
  s.known = ["retired", "libro"];
  s.contexts = { mi: [100, 20], kolektas: [9, 4] };
  const updated = validateState(s);
  assert.deepEqual(updated.cards, initialStateCards(s));
  assert.deepEqual(updated.known, ["libro"]);
  assert.deepEqual(updated.contexts, {});
  assert.deepEqual(updated.done, [0, 1]);
});
function initialStateCards({ cards }) {
  const { kolektas, ...rest } = cards;
  return rest;
}
