// Each target and distractor pair exercises a pattern from its reading.
export const practice = [
  ["Mi ___ Marko.", "estas", "esti", "estanta", "saluton"],
  ["___ nomo estas Marko.", "Mia", "Mi", "Min", "amiko"],
  ["Mi volas ___ kun lakto.", "kafon", "kafo", "kafoj", "teon"],
  ["La domo estas ___.", "blanka", "blanko", "blankan", "ĉambro"],
  ["Mi aĉetas tri ___ pomojn.", "ruĝajn", "ruĝaj", "ruĝan", "pomojn"],
  ["___ vi volas pomon? — Jes!", "Ĉu", "Kie", "Kiam", "arbo"],
  ["Ĉiumatene mi ___ je la sepa horo.", "vekiĝas", "vekiĝi", "vekiĝu", "horo"],
  ["___ vi iras? — Al la urbo.", "Kien", "Kiam", "Kiel", "trajno"],
  [
    "Ana serĉas ___ libron.",
    "interesan",
    "interesa",
    "interesaj",
    "biblioteko",
  ],
  ["La folioj estas ___.", "verdaj", "verda", "verdajn", "floroj"],
  ["Ni ___ supon!", "kuiru", "kuiri", "kuirado", "legomojn"],
  ["Tom legas ___ propran libron.", "sian", "sia", "sin", "hundo"],
  ["Hieraŭ ni ___ al la lago.", "iris", "iras", "iros", "hieraŭ"],
  ["Morgaŭ ni povos ___ la lagon.", "vidi", "vidos", "vidis", "montoj"],
  ["Kiam? — En majo. ___ ni povos promeni.", "Tiam", "Tie", "Tiu", "leterojn"],
  ["Se mi havus tempon, mi ___ pli.", "legus", "legi", "legu", "ĝardenon"],
  ["Jen la korbo, ___ ŝi perdis.", "kiun", "kiu", "kio", "korbo"],
  [
    "Hieraŭ mi lernis. Morgaŭ mi ___ pli.",
    "lernos",
    "lernis",
    "lerni",
    "vortojn",
  ],
];
export function normalizeAnswer(value) {
  const letters = { c: "ĉ", g: "ĝ", h: "ĥ", j: "ĵ", s: "ŝ", u: "ŭ" };
  return value
    .trim()
    .toLowerCase()
    .normalize("NFC")
    .replace(/([cghjsu])x/g, (_, c) => letters[c]);
}
export function isCorrect(index, input) {
  return normalizeAnswer(input) === practice[index][4];
}
export function choiceOrder() {
  const order = [0, 1, 2];
  for (let i = 2; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
