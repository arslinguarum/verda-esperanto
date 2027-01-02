import * as course from "./course.js?v=mc8";
import { glossary as glossaryEN } from "./lexicon.js?v=mc8";
import * as es from "./spanish.js?v=mc8";
import * as fr from "./french.js?v=mc8";
import * as ru from "./russian.js?v=mc8";

// English is the source text. Every other language has the same exports.
export const companions = { es, fr, ru };
export const languages = ["en", ...Object.keys(companions)];
const english = {
  counts: {
    words: { one: "word", other: "words" },
    due: { other: "due now" },
    streak: { other: "day streak" },
    reviewed: { other: "reviewed this session" },
    days: { one: "day", other: "days" },
    minutes: { one: "minute", other: "minutes" },
    studied: {
      one: "minute of study in total",
      other: "minutes of study in total",
    },
    lessons: { one: "lesson completed", other: "lessons completed" },
    cards: { one: "card", other: "cards" },
  },
  weekdays: ["M", "T", "W", "T", "F", "S", "S"],
};

let choice;
try {
  choice = localStorage.getItem("verda.language");
} catch {}
choice ||= navigator.language.slice(0, 2).toLowerCase();
export const lang = languages.includes(choice) ? choice : "en";
const companion = companions[lang];
export const t = (text) => companion?.strings[text] ?? text;

const { counts } = companion ?? english;
const rules = new Intl.PluralRules(lang);
export const form = (n, key) => counts[key][rules.select(n)] ?? counts[key].other;
export const count = (n, key) => n + " " + form(n, key);

export const { weekdays } = companion ?? english;
export const { units, grammar } = companion ?? course;
export const glossary = companion?.glossary ?? glossaryEN;
export const lessons = course.lessons.map((l, i) => {
  if (!companion) return l;
  const { lines, ...text } = companion.readings[i];
  return {
    ...l,
    ...text,
    sentences: l.sentences.map(([eo], n) => [eo, lines[n]]),
  };
});
export const letters = course.letters.map(([letter, sound, example], i) => [
  letter,
  companion?.letters[i] ?? sound,
  example,
]);
export function searchText(value) {
  return value
    .toLowerCase()
    .replace(/([cghjsu])x/g, "$1")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/’/g, "'");
}
// English and Spanish share a search. Other languages only search their own.
const searched = ["en", "es"].includes(lang)
  ? [glossaryEN, es.glossary]
  : [glossary];
export function matchesWord(w, query) {
  const text = [w, ...searched.map((meanings) => meanings[w])].join(" ");
  return searchText(text).includes(searchText(query));
}
