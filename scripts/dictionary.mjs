// Builds dist/dictionary/*.json from Reta Vortaro's language indexes. ESPDIC
// fills gaps in English and Spanish Wiktionary fills gaps in Spanish.
// Downloads are kept in the given folder, so a second run works offline.
// Usage: node scripts/dictionary.mjs ../dictionary-sources
import fs from "node:fs";
import path from "node:path";

const cache = process.argv[2];
if (!cache) throw Error("Give a folder for the downloaded sources.");
fs.mkdirSync(cache, { recursive: true });
const revo = "https://reta-vortaro.de/revo/";
const wiktionary =
  "https://kaikki.org/eswiktionary/Esperanto/kaikki.org-dictionary-Esperanto.jsonl";
const espdic = "http://www.denisowski.org/Esperanto/ESPDIC/espdic.txt";
const languages = ["en", "es", "fr", "ru"];

async function source(url) {
  const file = path.join(cache, path.basename(url));
  if (!fs.existsSync(file)) {
    const response = await fetch(url);
    if (!response.ok) throw Error(response.status + " " + url);
    fs.writeFileSync(file, await response.text());
    await new Promise((done) => setTimeout(done, 400));
  }
  return fs.readFileSync(file, "utf8");
}
const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const plain = (html) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => {
      if (name) {
        if (!(name in entities)) throw Error("Unknown entity " + all);
        return entities[name];
      }
      return String.fromCodePoint(hex ? parseInt(hex, 16) : Number(dec));
    })
    .replace(/\s+/g, " ")
    .trim();

// Each index line links a translation to Esperanto words. Turn it around.
async function readIndex(lang) {
  const words = new Map();
  const first = await source(`${revo}inx/lx_${lang}_a.html`);
  // The page for the letter a links to every other letter.
  const pages = [
    ...new Set([
      `lx_${lang}_a.html`,
      ...first.match(new RegExp(`lx_${lang}_\\w+\\.html`, "g")),
    ]),
  ].sort();
  for (const page of pages) {
    const html = await source(`${revo}inx/${page}`);
    for (const [, text, links] of html.matchAll(
      /<span lang="\w+">(.*?)<\/span>:\s*(.*?)<br>/gs,
    )) {
      const gloss = plain(text);
      if (!/\p{L}|\d/u.test(gloss)) continue;
      for (const [, article, mark, label] of links.matchAll(
        /href="\/revo\/art\/(\w+)\.html#([^"]+)">(.*?)<\/a>/gs,
      )) {
        const word = plain(label);
        if (!word) continue;
        const key = word + "|" + article;
        if (!words.has(key)) words.set(key, { word, article, senses: new Map() });
        const { senses } = words.get(key);
        senses.set(mark, (senses.get(mark) ?? new Set()).add(gloss));
      }
    }
  }
  return words;
}
// The general sense comes first, then the specialised ones.
const rank = (mark) => {
  const sense = mark.split(".").slice(2).join(".");
  return !sense ? 0 : sense === "KOMUNE" ? 1 : /^[A-Z0-9]+$/.test(sense) ? 3 : 2;
};
function meaning(senses) {
  const seen = new Set();
  return [...senses]
    .sort(([a], [b]) => rank(a) - rank(b) || (a < b ? -1 : 1))
    .map(([, glosses]) =>
      [...glosses].filter((g) => !seen.has(g) && seen.add(g)).join(", "),
    )
    .filter(Boolean)
    .join("; ");
}
const collator = new Intl.Collator("eo");
const byWord = (a, b) => collator.compare(a[0], b[0]) || (a[1] < b[1] ? -1 : 1);
const write = (name, list) => {
  // Two articles can list the same phrase with the same meaning.
  const seen = new Set();
  const entries = list.filter((e) => {
    const key = e[0] + "|" + e.at(-1);
    return !seen.has(key) && seen.add(key);
  });
  fs.writeFileSync(
    `dist/dictionary/${name}.json`,
    "[\n" + entries.sort(byWord).map((e) => JSON.stringify(e)).join(",\n") + "\n]\n",
  );
  console.log(name, entries.filter((e) => e.at(-1)).length, "of", entries.length);
};

const indexes = Object.fromEntries(
  await Promise.all(languages.map(async (l) => [l, await readIndex(l)])),
);

// Spanish Wiktionary fills gaps in Spanish. Inflected forms are left out.
const known = (lang) =>
  new Set([...indexes[lang].values()].map(({ word }) => word.toLowerCase()));
const spanish = known("es");
const inflected =
  /^(forma|plural|acusativo|imperativo|volitivo|participio|presente|pasado|pretérito|futuro|condicional|infinitivo|nominativo|variante|grafía)\b|\b(acusativo|nominativo|plural de)\b/i;
const extra = new Map();
for (const line of (await source(wiktionary)).split("\n")) {
  if (!line) continue;
  const { word, senses = [] } = JSON.parse(line);
  if (spanish.has(word.toLowerCase()) || /^-|-$/.test(word)) continue;
  for (const { glosses } of senses) {
    const text = glosses?.at(-1).replace(/\s+/g, " ").replace(/\.$/, "").trim();
    if (!text || inflected.test(text)) continue;
    const proper = word[0] !== word[0].toLowerCase();
    const gloss = proper ? text : text[0].toLowerCase() + text.slice(1);
    extra.set(word, (extra.get(word) ?? new Set()).add(gloss));
  }
}

const english = known("en");
const more = new Map();
for (const line of (await source(espdic)).split(/\r?\n/)) {
  const [word, meaning] = line.split(/ : (.*)/s).map((part) => part.trim());
  if (meaning && !line.startsWith("#") && !/^-|-$/.test(word))
    if (!english.has(word.toLowerCase())) more.set(word, new Set([meaning]));
}
const extras = { en: more, es: extra };
// Spanish translations written by an AI model, edited by hand in es-ai.json.
// A person's translation replaces them as soon as a source has one.
const aiFile = "dist/dictionary/es-ai.json";
const generated = JSON.parse(fs.readFileSync(aiFile, "utf8")).filter(
  ([word, article]) => !indexes.es.has(word + "|" + article) && !extra.has(word),
);
const covered = new Set(generated.map(([word, article]) => word + "|" + article));

for (const lang of languages) {
  const entries = [...indexes[lang].values()].map(({ word, article, senses }) => [
    word,
    article,
    meaning(senses),
  ]);
  // A word that the other three languages translate is listed without a
  // meaning, so a search can say that the translation is missing.
  const others = languages.filter((l) => l !== lang).map((l) => indexes[l]);
  for (const [key, { word, article }] of others[0])
    if (
      !indexes[lang].has(key) &&
      others.every((index) => index.has(key)) &&
      !extras[lang]?.has(word) &&
      !(lang === "es" && covered.has(key))
    )
      entries.push([word, article, ""]);
  write(lang, entries);
}
const rows = (words) =>
  [...words].map(([word, glosses]) => [word, [...glosses].join("; ")]);
write("es-wiktionary", rows(extra));
write("es-ai", generated);
write("en-espdic", rows(more));
fs.writeFileSync(
  "dist/dictionary/LICENSE-GPL-2.0.txt",
  await source(revo + "dok/copying.txt"),
);
