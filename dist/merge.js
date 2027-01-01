// Three-way merge of learner progress. `base` is the last state both sides
// shared, so a removal can be told apart from a word the other side never had.
// Without a base (first sync) nothing is removed and both sides add up.
const stable = (value) =>
  JSON.stringify(value, (_, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]]))
      : v,
  );
export const same = (a, b) => stable(a) === stable(b);
function pick(base, a, b, both) {
  if (same(a, b) || same(b, base)) return a;
  return same(a, base) ? b : both(a, b);
}
const keys = (...objects) => [...new Set(objects.flatMap(Object.keys))];
const defined = (pairs) =>
  Object.fromEntries(pairs.filter(([, value]) => value !== undefined));
const word = (state, w) =>
  state.cards[w]
    ? { card: state.cards[w], context: state.contexts[w] }
    : state.known.includes(w)
      ? "known"
      : undefined;
const reviewedAt = ({ card }) => card.due - card.interval;
function mergeWord(base, a, b) {
  // A card holds review history, so it outlives a removal or a "known" mark
  // made elsewhere without seeing those reviews.
  if (!a?.card || !b?.card) return a?.card ? a : b?.card ? b : (a ?? b);
  const [newer, older] = reviewedAt(a) >= reviewedAt(b) ? [a, b] : [b, a];
  const before = base?.card?.reviews;
  const counts = [a.card.reviews, b.card.reviews];
  return {
    card: {
      ...newer.card,
      reviews: Math.max(
        ...counts,
        before === undefined ? 0 : counts[0] + counts[1] - before,
      ),
    },
    context: newer.context ?? older.context,
  };
}
// `initial` is a validated new-learner state. Its cards are the starter deck.
export function merge(base, local, remote, initial) {
  const start = base ?? { ...initial, cards: {} };
  const untouched = (w, value) =>
    initial.cards[w] && value?.card && !value.card.reviews && !value.context;
  const words = {};
  for (const w of keys(
    local.cards,
    remote.cards,
    Object.fromEntries([...local.known, ...remote.known].map((w) => [w])),
  )) {
    const a = word(local, w),
      b = word(remote, w);
    // A new device deals the starter deck again. That isn't a learner's choice.
    const from = base
      ? word(base, w)
      : untouched(w, a)
        ? a
        : untouched(w, b)
          ? b
          : undefined;
    words[w] = pick(from, a, b, (x, y) => mergeWord(from, x, y));
  }
  const has = (state, i) => state.done.includes(i);
  const done = [...new Set([...local.done, ...remote.done])]
    .filter((i) => pick(has(start, i), has(local, i), has(remote, i)))
    .sort((a, b) => a - b);
  const finished = (state, i) =>
    has(state, i) && !has(start, i) && !state.steps[i];
  const steps = defined(
    keys(local.steps, remote.steps).map((i) => [
      i,
      finished(local, Number(i)) || finished(remote, Number(i))
        ? undefined
        : pick(start.steps[i], local.steps[i], remote.steps[i], (a, b) =>
            a && b ? Math.max(a, b) : undefined,
          ),
    ]),
  );
  const activity = defined(
    keys(local.activity, remote.activity).map((d) => [
      d,
      pick(start.activity[d], local.activity[d], remote.activity[d], (a, b) => {
        const [x, y] = [a ?? 0, b ?? 0];
        // Without a shared base the same minutes may be on both sides.
        const sum = base ? x + y - (start.activity[d] ?? 0) : 0;
        return Math.min(86400, Math.max(x, y, sum));
      }),
    ]),
  );
  const preferLocal = (a, b) => a ?? b;
  const goals = defined(
    keys(local.goals, remote.goals).map((d) => [
      d,
      pick(start.goals[d], local.goals[d], remote.goals[d], preferLocal),
    ]),
  );
  const single = (key) =>
    pick(start[key], local[key], remote[key], (a) => a);
  const entries = Object.entries(words);
  return {
    cards: defined(entries.map(([w, v]) => [w, v?.card])),
    known: entries.filter(([, v]) => v === "known").map(([w]) => w).sort(),
    contexts: defined(entries.map(([w, v]) => [w, v?.context])),
    done,
    last: single("last"),
    started: single("started"),
    goal: single("goal"),
    activity,
    steps,
    goals,
    speed: single("speed"),
  };
}
