import { lessons, words, wordsIn } from "./course.js?v=mc4";

const number = (value) => Number.isFinite(value) && value >= 0;
const index = (n) => Number.isInteger(n) && n >= 0 && n < lessons.length;
const object = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const validGoal = (g) => [5, 10, 15, 20, 30].includes(g);
const word = (w) => words.includes(w);
const entries = (data, check) =>
  object(data) &&
  Object.entries(data).every(([key, value]) => check(key, value));
const date = (s) => /^\d{4}-\d{1,2}-\d{1,2}$/.test(s);
const unique = (list, check) =>
  Array.isArray(list) &&
  list.length === new Set(list).size &&
  list.every(check);
function context(w, pair) {
  if (!word(w) || !Array.isArray(pair) || pair.length !== 2) return false;
  const [i, j] = pair;
  return (
    index(i) &&
    Number.isInteger(j) &&
    !!lessons[i].sentences[j] &&
    wordsIn(lessons[i].sentences[j][0]).includes(w)
  );
}
// Move examples from revised sentences without changing review intervals.
const revisedContexts = [
  ["mi", 8, 4, 0, 0],
  ["tri", 13, 2, 4, 4],
  ["estas", 16, 3, 0, 0],
  ["via", 16, 3, 14, 5],
  ["jes", 16, 4, 5, 5],
  ["mi", 16, 4, 0, 0],
  ["saluton", 17, 4, 0, 0],
  ["vi", 17, 4, 0, 3],
];
export function validateState(data) {
  if (object(data?.contexts)) {
    const contexts = { ...data.contexts };
    for (const [w, i, j, next, line] of revisedContexts) {
      const pair = contexts[w];
      if (Array.isArray(pair) && pair.length === 2 && pair[0] === i && pair[1] === j)
        contexts[w] = [next, line];
    }
    data = { ...data, contexts };
  }
  // Ana's older cards now use the library passage, where she still appears.
  const ana = data?.contexts?.ana;
  if (object(data?.contexts) && Array.isArray(ana) && ana.length === 2 &&
      [[0, 0], [1, 0], [2, 0], [2, 5]].some(([i, j]) => ana[0] === i && ana[1] === j)) {
    data = { ...data, contexts: { ...data.contexts, ana: [8, 1] } };
  }
  if (
    !object(data) ||
    !index(data.last) ||
    !validGoal(data.goal) ||
    (data.started != null && !index(data.started)) ||
    !unique(data.done, index) ||
    !unique(data.known, word) ||
    !entries(
      data.cards,
      (w, c) =>
        word(w) &&
        !data.known.includes(w) &&
        object(c) &&
        number(c.due) &&
        c.due <= 8.64e15 &&
        number(c.ease) &&
        c.ease >= 1 &&
        c.ease <= 3 &&
        number(c.interval) &&
        number(c.reviews),
    ) ||
    !entries(data.contexts, context) ||
    !entries(data.activity, (k, v) => date(k) && number(v)) ||
    !entries(
      data.steps ?? {},
      (k, v) => /^\d+$/.test(k) && index(Number(k)) && [1, 2].includes(v),
    ) ||
    !entries(data.goals ?? {}, (k, v) => date(k) && validGoal(v)) ||
    ![0.65, 0.8, 1, 1.2].includes(data.speed ?? 1)
  )
    throw Error("Invalid progress data");
  const {
    cards,
    known,
    done,
    last,
    started,
    goal,
    activity,
    contexts,
    steps,
    goals,
    speed,
  } = data;
  return {
    cards,
    known,
    done,
    last,
    started,
    goal,
    activity,
    contexts,
    steps: steps ?? {},
    goals: goals ?? {},
    speed: speed ?? 1,
  };
}
export function parseBackup(text) {
  const file = JSON.parse(text);
  if (file?.format !== "verda-1") throw Error("Invalid backup");
  return validateState(file.progress);
}
export function download(state) {
  const data = JSON.stringify({ format: "verda-1", progress: state });
  const url = URL.createObjectURL(
    new Blob([data], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "Verda-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
