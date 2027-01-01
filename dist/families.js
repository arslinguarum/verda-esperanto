import { words } from "./course.js?v=mc6";
import { lemma } from "./lexicon.js?v=mc6";

// Kien and tien have their own meaning and lesson, so they stay separate.
const family = (w) => (["kien", "tien"].includes(w) ? w : lemma(w));
const groups = new Map();
for (const w of words) {
  const key = family(w);
  groups.set(key, [...(groups.get(key) ?? []), w]);
}
const heads = new Map();
for (const [key, list] of groups)
  heads.set(key, list.find((w) => w === key.toLowerCase()) ?? list[0]);

// One recorded form stands for each dictionary entry and its review card.
export const entryWords = [...heads.values()];
export const head = (w) => heads.get(family(w));
export const formsOf = (w) => groups.get(family(w)) ?? [];
