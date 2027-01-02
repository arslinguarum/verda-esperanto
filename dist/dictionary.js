// The general dictionary. Each language loads only its own file, on demand.
import { lang, searchText } from "./language.js?v=mc8";

const files =
  { en: ["en", "en-espdic"], es: ["es", "es-wiktionary", "es-ai"] }[lang] ?? [lang];
let loading;
export let entries = null;
export function loadDictionary() {
  loading ??= Promise.all(
    files.map(async (name) => {
      const response = await fetch(`dictionary/${name}.json?v=mc8`);
      if (!response.ok) throw Error(response.status);
      return prepare(await response.json(), name.endsWith("-ai"));
    }),
  ).then(
    (lists) => (entries = lists.flat()),
    (error) => {
      loading = null;
      throw error;
    },
  );
  return loading;
}

const fold = (text) =>
  searchText(text).replace(/œ/g, "oe").replace(/æ/g, "ae");
// Saluton! is found as saluton.
const bare = (text) => text.replace(/[!?]$/, "");
const hats = { c: "ĉ", g: "ĝ", h: "ĥ", j: "ĵ", s: "ŝ", u: "ŭ" };
const esperanto = (text) =>
  text.toLowerCase().replace(/([cghjsu])x/g, (_, letter) => hats[letter]);
// Rows are [word, Reta Vortaro article, meaning], or [word, meaning] when the
// word comes from a supplement. ESPDIC has no page per word to link. An empty
// meaning is a missing translation. Translations written by an AI model are
// marked as generated.
export function prepare(rows, generated = false) {
  return rows.map((row) => {
    const word = row[0],
      meaning = row.at(-1),
      article = row.length === 3 ? row[1] : null;
    // A semicolon separates senses, a comma separates words of one sense.
    const parts = [],
      senses = [],
      remarks = [];
    // Commas and semicolons inside brackets don't separate anything.
    const marked = meaning
      .toLowerCase()
      .replace(/\s*\([^)]*\)/g, "\u0001");
    for (const [n, sense] of marked.split(/;\s*/).entries())
      for (const text of sense.split(/,\s*/)) {
        const part = text.replaceAll("\u0001", "").trim();
        parts.push(lang === "en" ? part.replace(/^to (?=.)/, "") : part);
        senses.push(n);
        remarks.push(text.includes("\u0001"));
      }
    return {
      word,
      meaning,
      generated,
      link: article
        ? `https://reta-vortaro.de/revo/art/${article}.html`
        : lang === "es"
          ? `https://es.wiktionary.org/wiki/${encodeURIComponent(word)}#Esperanto`
          : null,
      exact: bare(word.toLowerCase()),
      proper: word[0] !== word[0].toLowerCase(),
      key: bare(fold(word)),
      parts,
      senses,
      remarks,
      keys: parts.map(fold),
    };
  });
}
// Dictionary forms an inflected word could come from.
function baseForms(word) {
  const singular = word.replace(/n$/, "").replace(/j$/, "");
  return [singular, word.replace(/(as|is|os|us|u)$/, "i")].filter(
    (form) => form !== word && form.length > 1,
  );
}
// Lower tiers come first, then earlier senses. Exact accents beat loose ones,
// so año finds jaro before ano.
function score(entry, text, word, key, bases) {
  if (entry.exact === word) return { tier: 0 };
  const match = (tier, at) => ({ tier, at, sense: entry.senses[at] });
  let at = entry.parts.indexOf(text);
  if (at >= 0) return match(1, at);
  if (bases.includes(entry.exact)) return { tier: 2 };
  if (entry.key === key) return { tier: 3 };
  if (!entry.meaning) return null;
  at = entry.keys.indexOf(key);
  if (at >= 0) return match(4, at);
  if (entry.key.startsWith(key)) return { tier: 5 };
  at = entry.keys.findIndex((part) => ` ${part} `.includes(` ${key} `));
  if (at >= 0) return match(6, at);
  at = entry.keys.findIndex((part) => ` ${part}`.includes(` ${key}`));
  return at >= 0 ? match(7, at) : null;
}
// Basic words tend to be short, have few meanings and need no remark in
// brackets. This only orders words that match equally well.
const weight = ({ entry, rank }) =>
  entry.word.length +
  0.4 * entry.parts.length +
  (entry.remarks[rank.at] ? 1.1 : 0);
export function searchDictionary(list, query) {
  let text = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (lang === "en") text = text.replace(/^to (?=.)/, "");
  const key = fold(text);
  if (key.length < 2) return [];
  const word = esperanto(text),
    bases = baseForms(word);
  return list
    .map((entry) => ({ entry, rank: score(entry, text, word, key, bases) }))
    .filter(({ rank }) => rank)
    .sort(
      (a, b) =>
        a.rank.tier - b.rank.tier ||
        (a.rank.sense ?? 0) - (b.rank.sense ?? 0) ||
        a.entry.generated - b.entry.generated ||
        a.entry.proper - b.entry.proper ||
        weight(a) - weight(b),
    )
    .map(({ entry }) => entry);
}
