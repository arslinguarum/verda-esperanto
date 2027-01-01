export const minute = 60000,
  day = 1440 * minute;
export const ratings = ["Again", "Hard", "Good", "Easy"];
export const starter = ["saluton", "mondo", "mi", "estas", "dankon", "amiko"];
export function newCard(now = Date.now()) {
  return { due: now, interval: 0, ease: 2.5, reviews: 0 };
}
export function initialState() {
  return {
    cards: Object.fromEntries(starter.map((w) => [w, newCard()])),
    known: [],
    done: [],
    goal: 10,
    activity: {},
    last: 0,
    contexts: {},
    steps: {},
    goals: {},
  };
}
// A learning lapse reappears after a minute. Graduated cards use whole days.
export function schedule(card, rating, now = Date.now()) {
  const { interval, ease, reviews } = card;
  const days = interval / day;
  let next,
    change = 0;
  switch (rating) {
    case "Again":
      next = minute;
      change = -0.2;
      break;
    case "Hard":
      next = days < 1 ? 10 * minute : Math.ceil(days * 1.2) * day;
      change = -0.15;
      break;
    case "Good":
      next = days < 1 ? day : Math.max(days + 1, Math.round(days * ease)) * day;
      break;
    case "Easy":
      next =
        days < 1
          ? 4 * day
          : Math.max(days + 2, Math.round(days * ease * 1.35)) * day;
      change = 0.15;
      break;
    default:
      throw Error("Unknown rating");
  }
  const delay = Math.min(next, 3650 * day);
  return {
    due: now + delay,
    interval: delay,
    ease: Math.min(3, Math.max(1.3, ease + change)),
    reviews: reviews + 1,
  };
}
export function dueWords(cards, now = Date.now()) {
  return Object.keys(cards)
    .filter((w) => cards[w].due <= now)
    .sort((a, b) => cards[a].due - cards[b].due);
}
export function dateKey(offset = 0, now = new Date()) {
  const d = new Date(now);
  d.setDate(d.getDate() + offset);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");
}
export function streak(activity, goal, goals = {}) {
  const hit = (day) => activity[day] >= (goals[day] ?? goal) * 60;
  let count = 0,
    offset = hit(dateKey()) ? 0 : -1;
  while (hit(dateKey(offset--))) count++;
  return count;
}
