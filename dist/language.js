import {
  lessons as original,
  letters as originalLetters,
  units as unitNames,
  grammar as topics,
} from "./course.js?v=mc5";
import { glossary as glossaryEN } from "./lexicon.js?v=mc5";
import { spanish, unitsES, grammarES, glossaryES, lettersES } from "./spanish.js?v=mc5";

let choice;
try {
  choice = localStorage.getItem("verda.language");
} catch {}
export const es = choice
  ? choice === "es"
  : navigator.language.startsWith("es");
export const t = (en, spanish) => (es ? spanish : en);
export const units = t(unitNames, unitsES),
  grammar = t(topics, grammarES),
  glossary = t(glossaryEN, glossaryES);
export const lessons = original.map((l, i) =>
  es
    ? {
        ...l,
        ...spanish[i],
        sentences: l.sentences.map(([eo], n) => [eo, spanish[i].lines[n]]),
      }
    : l,
);
export const letters = originalLetters.map(([letter, sound, example], i) => [
  letter,
  t(sound, lettersES[i]),
  example,
]);
export function searchText(value) {
  return value
    .toLowerCase()
    .replace(/([cghjsu])x/g, "$1")
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}
export function matchesWord(w, query) {
  const text = [w, glossaryEN[w], glossaryES[w]].join(" ");
  return searchText(text).includes(searchText(query));
}
