import { validateState, download, parseBackup, saveFile } from "./backup.js?v=mc8";
import { wordsIn } from "./course.js?v=mc8";
import { entryWords, formsOf, head } from "./families.js?v=mc8";
import { display, dictionaryLink, isName, lemma } from "./lexicon.js?v=mc8";
import {
  t,
  lang,
  languages,
  count,
  form,
  weekdays,
  units,
  grammar,
  glossary,
  lessons,
  letters,
  matchesWord,
  searchText,
} from "./language.js?v=mc8";
import {
  entries,
  loadDictionary,
  searchDictionary,
} from "./dictionary.js?v=mc8";
import { practice, isCorrect, choiceOrder } from "./practice.js?v=mc8";
import { createPlayer } from "./playback.js?v=mc8";
import {
  initialState,
  newCard,
  dueWords,
  dateKey,
  streak,
  ratings,
  schedule,
  minute,
  day,
} from "./study.js?v=mc8";
import { createAccount } from "./account.js?v=mc8";
import { accountConfig } from "./account-config.js?v=mc8";

const $ = (selector) => document.querySelector(selector);
const main = $("main"),
  modal = $("dialog"),
  player = createPlayer(() =>
    notify(
      t("Couldn’t play audio. Please try again."),
    ),
  );
document.documentElement.lang = lang;
$('meta[name="description"]').content = t(
  "Learn Esperanto with 18 illustrated stories, audio, exercises and spaced review.",
);
const stopAudio = player.stop;
const labels = {
  All: t("All"),
  New: t("New"),
  Learning: t("Learning"),
  Known: t("Known"),
};
const ratingNames = {
  Again: t("Again"),
  Hard: t("Hard"),
  Good: t("Good"),
  Easy: t("Easy"),
};
const storageKey = "verda.v1",
  rescueKey = "verda.v1.rescue";
let state = initialState(),
  dirty = false,
  canSave = true,
  toastTimer;
function notify(message, duration = 2400) {
  $("#toast").textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("#toast").textContent = ""), duration);
}
function parseState(text) {
  const data = validateState(JSON.parse(text));
  for (const key of Object.keys(data.activity)) data.goals[key] ??= data.goal;
  return data;
}
let saved = null;
try {
  saved = localStorage.getItem(storageKey);
  if (saved) state = parseState(saved);
} catch {
  // Set unreadable progress aside before anything can overwrite it.
  if (saved)
    try {
      const key = localStorage.getItem(rescueKey)
        ? rescueKey + "." + Date.now()
        : rescueKey;
      localStorage.setItem(key, saved);
    } catch {
      canSave = false;
    }
  notify(
    saved
      ? t("Couldn’t load saved progress. A copy is in Backup and restore.")
      : t("Storage unavailable. Progress will only last this session."),
    8000,
  );
}
function save() {
  persist();
  account.changed();
}
function persist() {
  dirty = false;
  if (!canSave) return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    notify(
      t("Storage unavailable. Progress will only last this session."),
    );
  }
}
// Everything except study time, which changes every few seconds.
const content = ({ activity, goals, ...rest }) => JSON.stringify(rest);
// Another tab may have saved newer progress. Adopt it and keep unsaved time.
function syncFromStorage() {
  let next;
  try {
    const text = localStorage.getItem(storageKey);
    if (!text || !canSave) return;
    next = parseState(text);
  } catch {
    return;
  }
  const key = dateKey(),
    time = Math.max(next.activity[key] || 0, state.activity[key] || 0);
  if (time) {
    next.activity[key] = time;
    next.goals[key] ??= next.goal;
  }
  const changed = content(next) !== content(state);
  const newStep = next.steps[current] !== state.steps[current];
  state = next;
  if (!changed) return;
  undo = null;
  redraw();
  if (page === "lesson") {
    refreshSelection();
    if (newStep) renderQuiz();
  }
}
function redraw() {
  header();
  if (page === "course") course();
  if (page === "vocabulary") vocabulary();
  if (page === "review") review();
  if (page === "progress") progress();
}
let page,
  unit = Math.floor(state.last / 6),
  current,
  selected,
  translation = false,
  filter = "All",
  query = "",
  reviewCount = 0,
  reviewWord,
  undo;
const icon = (name, size = 20) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" class="icon"><use href="assets/icons.svg#${name}"/></svg>`;
const click = (action, text, style = "", label = "") =>
  `<button type="button" class="${style}" data-action="${action}" ${label ? `aria-label="${label}" title="${label}"` : ""}>${text}</button>`;
const listen = (id) =>
  click(
    "listen:" + id,
    icon("volume-2"),
    "sound",
    t("Listen to pronunciation"),
  );
const picture = (n) =>
  `<img class="thumb" alt="" src="assets/scene-${n}.webp">`;
const link = (url, label) =>
  `<a class="external" href="${url}" target="_blank" rel="noreferrer">${label} ${icon("external-link", 14)}</a>`;
const status = (w) =>
  state.cards[head(w)]
    ? "Learning"
    : state.known.includes(head(w))
      ? "Known"
      : "New";
// Redrawing removes the focused button. Move focus to the first match left.
function refocus(...selectors) {
  for (const selector of selectors) {
    const node = $(selector);
    node?.focus({ preventScroll: true });
    if (node && document.activeElement === node) return;
  }
}
const grammarLink = (topic = "") =>
  "https://lernu.net/gramatiko" + (topic && "/" + topic) + "?hl=" + lang;
const currentDue = () => dueWords(state.cards);
// Each lesson takes a colour from its illustration. The key is the scene number.
const sceneColors = {
  0: "#a9ead0", 6: "#a9dcee", 9: "#ffd9a0", 10: "#f8c3d2", 11: "#f4cda9",
  12: "#ffd76f", 13: "#f6ba97", 14: "#a8dcf2", 15: "#bfe0b4", 16: "#d3ea98",
  17: "#b3cdf4", 18: "#ffdc8f", 19: "#97dae7", 20: "#bfdaf6", 21: "#f7c1cf",
  22: "#bde5a6", 23: "#f5c49d", 24: "#93dae0",
};
const pageColors = {
  course: "#b9f0cc",
  vocabulary: "#a8dcf2",
  review: "#f9c6d3",
  progress: "#ffd766",
};
// A finished lesson's stamp carries this seal.
const seal = `<svg class="seal" role="img" aria-label="${t("Completed")}" viewBox="0 0 100 100"><circle cx="50" cy="50" r="49" fill="#c93a1f"/><circle cx="50" cy="50" r="43" fill="none" stroke="#fff" stroke-width="2"/><path fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" d="m29 52 15 15 28-32"/></svg>`;
const stamp = (i) =>
  `<span class="stamp ${state.done.includes(i) ? "earned" : ""}">${picture(lessons[i].image)}${state.done.includes(i) ? seal : ""}</span>`;
const lessonIndex = (i) =>
  `${t("Unit")} ${Math.floor(i / 6) + 1} · ${t("Lesson")} ${(i % 6) + 1}`;
const lessonTime = (i) =>
  Math.ceil(lessons[i].sentences.flatMap(([eo]) => wordsIn(eo)).length / 12) +
  1;
const flame = `<svg aria-hidden="true" viewBox="0 0 24 28" width="22" height="26"><path d="M10 1c-1 8-9 10-9 17a11 10 0 0022 0c0-4-2-9-5-11 0 3-1 4-2 5C17 7 14 3 10 1" fill="#ff833b"/><path d="M12 14c0 3-6 5-5 9a5 5 0 0010-1q0-4-5-8" fill="#ffd069"/></svg>`;
const nav = [
  ["course", "book-open", t("Course")],
  ["vocabulary", "library", t("Vocabulary")],
  ["review", "layers", t("Review")],
  ["progress", "chart-column", t("Progress")],
];
function header() {
  const due = currentDue().length;
  $("header").innerHTML = `<div class="wrap bar">
 <a href="#course" class="brand"><img src="assets/star.svg" alt="">Verda</a>
 <nav aria-label="${t("Main")}">${nav.map(([key, glyph, label]) => `<a href="#${key}" ${key === page || (key === "course" && page === "lesson") ? 'aria-current="page"' : ""}>${icon(glyph, 20)}${label}${key === "review" && due ? `<b class="badge">${due}</b>` : ""}</a>`).join("")}</nav>
 <div class="profile"><label class="language">${icon("languages", 18)}<select id="language" aria-label="${t("Language")}">${languages.map((code) => `<option value="${code}" ${code === lang ? "selected" : ""}>${code.toUpperCase()}</option>`).join("")}</select></label><a href="#progress" class="streak" title="${t("Day streak")}" aria-label="${count(streak(state.activity, state.goal, state.goals), "streak")}">${flame}${streak(state.activity, state.goal, state.goals)}</a>
 ${click("settings", icon("settings", 22), "gear", t("Study settings"))}</div></div>`;
}
function goalCard() {
  const elapsed = state.activity[dateKey()] || 0;
  const ratio = Math.min(1, elapsed / (60 * state.goal));
  const today = (new Date().getDay() + 6) % 7;
  return `<section class="box goal">
 <div class="between"><h2>${t("Daily goal")}</h2>${click("goal", icon("pencil", 17), "subtle", t("Edit daily goal"))}</div>
 <div class="goalMain"><strong>${Math.floor(elapsed / 60)} <span>/ ${state.goal} ${t("min")}</span></strong><p>${ratio === 1 ? t("Goal reached!") : elapsed ? t("Keep going!") : t("Study time today")}</p></div>
 <div class="meter"><i style="width:${ratio * 100}%"></i></div>
 <div class="week">${weekdays
   .map((label, i) => {
     const hit =
       state.activity[dateKey(i - today)] >=
       (state.goals[dateKey(i - today)] ?? state.goal) * 60;
     return `<span class="${today === i ? "today" : ""} ${hit ? "hit" : ""}"><i>${hit ? icon("check", 16) : ""}</i>${label}</span>`;
   })
   .join("")}</div></section>`;
}
function course() {
  const base = unit * 6,
    items = lessons.slice(base, base + 6);
  const next = items.findIndex((_, n) => !state.done.includes(base + n));
  const index =
    state.last >= base &&
    state.last < base + 6 &&
    !state.done.includes(state.last)
      ? state.last
      : base + Math.max(0, next);
  const l = lessons[index],
    due = currentDue().length;
  const started = state.started === index,
    finished = state.done.includes(index);
  const complete = (n) => state.done.includes(n);
  main.innerHTML = `<section class="hero">
 <div class="eyebrow">${lessonIndex(index)}</div>
 <h1 lang="eo">${l.title}</h1><p>${l.subtitle}</p>
 <div class="facts">${icon("clock", 18)} ${lessonTime(index)} ${t("min")} <i></i>${icon("book-open", 18)} ${count(l.sentences.flatMap(([text]) => wordsIn(text)).length, "words")}</div>
 <a href="#lesson/${index + 1}" class="primary">${icon("play", 17)}${finished ? t("Reread lesson") : started ? t("Continue lesson") : t("Start lesson")}</a>
 </section>
 <section class="album"><h2>${t("Course lessons")}</h2>
 <div class="units" role="group" aria-label="${t("Choose a unit")}">${units
   .map((name, n) => {
     const number = state.done.filter((i) => Math.floor(i / 6) === n).length;
     return `<button type="button" data-action="unit:${n}" aria-pressed="${n === unit}"><small>${t("Unit")} ${n + 1} <span>${number}/6</span></small>${name}</button>`;
   })
   .join("")}</div>
 <div class="lessonList">${items
   .map((lesson, n) => {
     const i = base + n,
       active = i === index && !complete(i);
     return `<a href="#lesson/${i + 1}" class="lesson ${active ? "active" : ""}">${stamp(i)}
 <span class="lessonText"><small>${t("Lesson")} ${n + 1}</small><strong lang="eo">${lesson.title}</strong><span>${lesson.subtitle}</span></span>
 <span class="duration">${active ? icon("play", 14) : icon("clock", 15)}${lessonTime(i)} ${t("min")}</span></a>`;
   })
   .join("")}</div></section>
 <div class="daily">${goalCard()}
 <section class="reviewPromo"><img alt="" src="assets/book.webp"><h2>${t("Vocabulary review")}</h2><p>${due ? `<b>${count(due, "words")}</b> ${form(due, "due")}` : t("All caught up!")}</p>
 <a class="primary" href="#${due ? "review" : "vocabulary"}">${icon(due ? "layers" : "library", 18)}${due ? t("Review now") : t("Add words")}</a></section></div>`;
}
function renderReader() {
  const lesson = lessons[current];
  state.speed ??= 1;
  main.innerHTML = `<div class="lessonHead">${stamp(current)}<div><a href="#course" class="back">${icon("arrow-left", 18)}${t("Course")}</a>
 <p class="eyebrow">${lessonIndex(current)}</p><h1 lang="eo">${lesson.title}</h1><p>${lesson.subtitle}</p></div></div>
 <div class="layout reader"><article>
 <div class="tools">${click("listen:lesson" + current, icon("play", 15) + '<span class="idle">' + t("Listen") + '</span><span class="busy">' + t("Stop") + "</span>", "primary compact")}
 <select id="speed" aria-label="${t("Playback speed")}">${[0.65, 0.8, 1, 1.2].map((rate) => `<option value="${rate}" ${rate === state.speed ? "selected" : ""}>${rate}×</option>`).join("")}</select>
 ${click("translation", icon("languages", 18) + t("English"), "outline", t("English: toggle all translations"))}</div>
 <div class="legend"></div>
 <div class="passage">${lesson.sentences.map(([eo, en], n) => `<div class="line" data-row="${n}">${click("line:" + n, icon("volume-2", 17), "lineAction", t("Play line ") + (n + 1))}<div><div class="sentence" lang="eo">${eo.replace(/(\p{L}+)([^\p{L}\s]*)/gu, (_, token, mark) => `<span class="nowrap">${click("word:" + token.toLowerCase() + ":" + n, token, "token")}${mark}</span>`)}</div><p class="meaning" hidden>${en}</p></div>${click("reveal:" + n, icon("languages", 17), "lineAction", t("Translate line ") + (n + 1))}</div>`).join("")}</div>
 <div class="tip"><h2>${icon("lightbulb")}${t("Grammar note")}</h2><p>${lesson.tip}</p>${current === 0 ? letterTable() : ""}${link(grammarLink(lesson.topic), "Lernu! · " + grammar[lesson.topic])}</div>
 <div id="quiz" tabindex="-1"></div></article><aside><div class="box lookup"></div></aside></div>`;
  refreshSelection();
  renderQuiz();
}
function letterTable() {
  return `<h3>${t("Esperanto letters")}</h3><ul class="letters">${letters
    .map(
      ([letter, sound, example]) =>
        `<li><b lang="eo">${letter}</b><span>${sound}</span><span lang="eo">${example}</span>${click("listen:" + example, icon("volume-2"), "sound", t("Listen to ") + example)}</li>`,
    )
    .join("")}</ul>`;
}
function refreshSelection() {
  const unique = new Set();
  for (const token of document.querySelectorAll(".token")) {
    const [, word, n] = token.dataset.action.split(":");
    token.className = "token " + status(word).toLowerCase();
    token.classList.toggle(
      "selected",
      selected?.word === word && selected.line === Number(n),
    );
    unique.add(head(word));
  }
  const group = ["New", "Learning", "Known"];
  $(".legend").innerHTML = group
    .map(
      (k) =>
        `<span class="${k.toLowerCase()}">${labels[k]} · ${[...unique].filter((w) => status(w) === k).length}</span>`,
    )
    .join("");
  $(".lookup").innerHTML = selected
    ? wordInfo(selected.word)
    : `<div class="lookupIntro">${icon("book-open-text", 32)}<h2>${t("Word lookup")}</h2><p>${t("Select any word to see its meaning, hear it and add it to your reviews.")}</p></div>`;
}
function renderQuiz() {
  const stage = state.steps[current] ?? 0;
  const l = lessons[current];
  const [phrase, right, b, c, target] = practice[current];
  const titles = [
    t("Reading"),
    t("Grammar"),
    t("Dictation"),
  ];
  const choices = stage === 0 ? l.choices : [right, b, c];
  const order = choiceOrder();
  const options = order
    .map((k) => click("answer:" + k, choices[k], "answer"))
    .join("");
  const dictation = `<p>${t("Listen and type the word you hear.")}</p>
 <form id="dictation">${listen(target)}<input id="spelling" aria-label="${t("Your answer")}" lang="eo" autocapitalize="off" autocomplete="off" spellcheck="false" required placeholder="Esperanto…"><button class="primary">${t("Check")}</button></form>
 <p class="support">${t("You can type cx for ĉ, gx for ĝ and ux for ŭ.")}</p>
 ${click("hint", t("Show hint"), "back")}<p id="hint" hidden>${glossary[target]} · ${target[0]} ${"_ ".repeat(target.length - 1)}</p>`;
  $("#quiz").innerHTML =
    `<div class="between"><h2>${titles[stage]}</h2><small>${stage + 1} / 3</small></div>
 <div class="segments">${titles.map((_, i) => `<i class="${i <= stage ? "complete" : ""}"></i>`).join("")}</div>
 ${stage === 2 ? dictation : `<p>${stage === 0 ? l.question : phrase}</p>${options}`}<div id="feedback" role="status"></div>`;
}
function answer(k, btn) {
  const stage = state.steps[current] ?? 0;
  const feedback = $("#feedback");
  if (k !== 0) {
    if (stage === 2 && btn.classList.contains("wrong")) {
      $("#hint").hidden = false;
      $("#hint").textContent =
        practice[current][4] + " · " + glossary[practice[current][4]];
    }
    btn.classList.add("wrong");
    feedback.textContent = [
      t("Try again. Look back at the passage for a clue."),
      t("Try again after reading the grammar note."),
      t("Listen again or reveal a hint."),
    ][stage];
    return;
  }
  btn.classList.remove("wrong");
  btn.classList.add("correct");
  document
    .querySelectorAll(".answer")
    .forEach((node) => (node.disabled = true));
  if (stage !== 2) {
    const solution =
      stage === 0
        ? lessons[current].choices[0]
        : practice[current][0].replace("___", practice[current][1]);
    state.steps[current] = stage + 1;
    feedback.innerHTML = `<p>Prave! · ${solution}</p>${click("advance", stage === 0 ? t("Practice grammar") : t("Start dictation"), "primary")}`;
    save();
  } else {
    $("#spelling").disabled = true;
    $("#dictation .primary").disabled = true;
    delete state.steps[current];
    if (!state.done.includes(current)) state.done.push(current);
    state.started = null;
    let next = lessons.findIndex(
      (_, i) => i > current && !state.done.includes(i),
    );
    if (next < 0) next = lessons.findIndex((_, i) => !state.done.includes(i));
    state.last = next < 0 ? current : next;
    unit = Math.floor(state.last / 6);
    save();
    feedback.innerHTML = `<div class="award">${stamp(current)}</div><p>${t("Prave! Lesson complete.")}</p>${next < 0 ? `<a class="primary" href="#progress">${t("See progress")}</a>` : `<a class="primary" href="#lesson/${next + 1}">${t("Next lesson")}</a>`} <a class="outline" href="#course">${t("Back to course")}</a>`;
  }
  feedback.scrollIntoView({ block: "nearest" });
}
function advance() {
  stopAudio();
  renderQuiz();
  $("#quiz").focus({ preventScroll: true });
  $("#quiz").scrollIntoView({ block: "nearest" });
}
document.addEventListener("submit", (e) => {
  if (e.target.id !== "dictation") return;
  e.preventDefault();
  const input = $("#spelling");
  if (!input.disabled) answer(isCorrect(current, input.value) ? 0 : 1, input);
});
document.addEventListener("keydown", (e) => {
  if (
    page !== "review" ||
    modal.open ||
    e.repeat ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.target.closest("input,select,summary")
  )
    return;
  // Space keeps its usual job on a focused button or link.
  if (e.code === "Space" && e.target.closest("button,a")) return;
  const action =
    e.code === "Space"
      ? "flip"
      : ["1", "2", "3", "4"].includes(e.key)
        ? "rate:" + ratings[Number(e.key) - 1]
        : null;
  if (!action) return;
  const button = document.querySelector('[data-action="' + action + '"]');
  if (button) {
    e.preventDefault();
    button.click();
  }
});
function wordInfo(w) {
  const h = head(w),
    saved = !!state.cards[h],
    known = state.known.includes(h),
    forms = formsOf(w).map(display);
  return `<div class="definition"><small>${labels[status(w)]}</small><h2 lang="eo">${display(w)} ${listen(w)}</h2><p>${glossary[w]}</p>
 ${lemma(w) !== display(w) ? `<p class="muted">${t("Base form")} · ${lemma(w)}</p>` : ""}
 ${forms.length > 1 ? `<p class="muted">${t("Forms in the course")} · <span lang="eo">${forms.join(", ")}</span></p>` : ""}
 ${isName(w) ? "" : click("find:" + lemma(w), icon("search", 16) + t("Look up in the dictionary"), "external")}
 ${isName(w) || lang !== "en" ? "" : link(dictionaryLink(w), t("English Wiktionary"))}
 <div class="stack">${click("card:" + w, icon(saved ? "minus" : "plus", 18) + (saved ? t("Remove from review") : t("Add to review")), saved ? "outline" : "primary")}
 ${click("known:" + w, icon(known ? "rotate-ccw" : "check", 18) + (known ? t("Mark as new") : t("Mark as known")), "outline")}</div></div>`;
}
function sentenceFor(w) {
  if (page === "lesson" && selected && head(selected.word) === head(w))
    return lessons[current].sentences[selected.line];
  if (state.contexts[w]) {
    const [i, n] = state.contexts[w];
    return lessons[i].sentences[n];
  }
  return lessons
    .flatMap((l) => l.sentences)
    .find(([eo]) => wordsIn(eo).includes(w));
}
function wordModal(w) {
  const [eo, en] = sentenceFor(w);
  showModal(
    wordInfo(w) +
      `<div class="example"><p lang="eo">${eo}</p><p>${en}</p></div>`,
  );
}
function vocabulary() {
  main.innerHTML = `<div class="heading"><h1>${t("Vocabulary")}</h1><p>${t("Choose course words to review, or look up any word in the general dictionary.")}</p></div>
 <div class="box vocabulary"><label class="search">${icon("search")}<input type="search" aria-label="${t("Search words")}" placeholder="${t("Search Esperanto or English…")}"></label>
 <div class="filters">${["All", "New", "Learning", "Known"].map((f) => click("filter:" + f, labels[f] + " · " + (f === "All" ? entryWords.length : entryWords.filter((w) => status(w) === f).length), f === filter ? "chosen" : "")).join("")}</div><div id="results"></div><div id="general"></div></div>`;
  $("input").value = query;
  // Start the download early, so results are ready sooner.
  $("input").onfocus = () => loadDictionary().catch(() => {});
  $("input").oninput = (e) => {
    query = e.target.value;
    showResults();
  };
  showResults();
}
function showResults() {
  const search = query.trim().toLowerCase();
  const filtered = entryWords.filter(
    (w) =>
      (filter === "All" || status(w) === filter) &&
      (formsOf(w).some((form) => matchesWord(form, search)) ||
        searchText(lemma(w)).includes(searchText(search))),
  );
  const general = search.length > 1;
  $("#results").innerHTML =
    (general && filtered.length ? `<h2>${t("In the course")}</h2>` : "") +
    (filtered
      .map(
        (
          w,
        ) => `<div class="entry">${listen(w)}${click("word:" + w, `<strong lang="eo">${display(w)}</strong><span>${glossary[w]}</span><small class="${status(w).toLowerCase()}">${labels[status(w)]}</small>`, "wordRow")}
 ${click("card:" + w, icon(state.cards[w] ? "check" : "plus", 19), "subtle", state.cards[w] ? t("Remove from review") : t("Add to review"))}</div>`,
      )
      .join("") ||
    (general ? "" : `<p class="empty">${search ? t("No matching words.") : t("No words in this group yet.")}</p>`));
  showGeneral();
}
// Dictionary text comes from outside the project, so it is always escaped.
const escape = (text) =>
  text.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);
const shown = 40;
// Only Spanish has generated translations.
const generatedLabel = "Traducción generada por IA";
function showGeneral() {
  const box = $("#general");
  if (!box) return;
  const title = `<h2>${t("General dictionary")}</h2>`;
  if (query.trim().length < 2) {
    box.innerHTML = "";
    return;
  }
  if (!entries) {
    box.innerHTML = title + `<p class="muted">${t("Loading the dictionary…")}</p>`;
    loadDictionary().then(showGeneral, () => {
      if (box.isConnected && query.trim().length > 1)
        box.innerHTML =
          title +
          `<p class="muted">${t("Couldn’t load the dictionary.")}</p>${click("retry", icon("rotate-ccw", 16) + t("Load again"), "outline")}`;
    });
    return;
  }
  const found = searchDictionary(entries, query);
  box.innerHTML =
    title +
    (found
      .slice(0, shown)
      .map(
        ({ word, meaning, generated, link: url }) =>
          `<div class="term"><strong lang="eo">${escape(word)}</strong><span>${meaning ? escape(meaning) : `<i>${t("No translation yet. The link has a definition in Esperanto.")}</i>`}${generated ? `<small>${generatedLabel}</small>` : ""}</span>${url ? `<a class="subtle" href="${escape(url)}" target="_blank" rel="noreferrer" aria-label="${t("Full entry")} · ${escape(word)}" title="${t("Full entry")}">${icon("external-link", 17)}</a>` : ""}</div>`,
      )
      .join("") || `<p class="empty">${t("No matching words.")}</p>`) +
    (found.length > shown
      ? `<p class="muted">${t("There are more results. Keep typing to narrow them down.")}</p>`
      : "");
}
function review() {
  const due = currentDue();
  reviewWord = due[0];
  const next = Math.min(...Object.values(state.cards).map((c) => c.due));
  main.innerHTML = `<div class="study heading"><h1>${t("Vocabulary review")}</h1><p>${count(due.length, "due")} · ${count(reviewCount, "reviewed")}</p>
 <section class="box flash">${!reviewWord ? `<img alt="" src="assets/book.webp"><h2>${t("All caught up!")}</h2><p>${Number.isFinite(next) ? t("Next review ") + new Date(next).toLocaleString(lang, { dateStyle: "medium", timeStyle: "short" }) : t("Add words from a lesson or the dictionary.")}</p><a class="primary" href="#course">${t("Back to course")}</a>` : flashFront(reviewWord)}</section>
 ${undo ? click("undo", icon("rotate-ccw", 16) + t("Undo rating"), "undo") : ""}
 <details class="help"><summary>${t("How reviews work")}</summary><p>${t("Your deck begins with six common words. Select a word in a lesson and choose Add to review to keep its sentence. Recall the meaning, reveal the answer and rate your memory. Each button shows when you’ll see the word again.")}</p><p>${t("Press Space to reveal the answer. Rate with 1, 2, 3 or 4, from Again to Easy.")}</p></details></div>`;
}
function flashFront(w) {
  const [eo] = sentenceFor(w);
  return `<small>${t("What does this mean?")}</small><h1 lang="eo">${display(w)} ${listen(w)}</h1><p class="prompt" lang="eo">${eo}</p><div id="reverse">${click("flip", t("Show answer"), "primary")}</div>`;
}
function flip() {
  const w = reviewWord;
  if (!w) return;
  $("#reverse").innerHTML =
    `<h2 tabindex="-1">${glossary[w]}</h2><p>${sentenceFor(w)[1]}</p><div class="ratings">${ratings
      .map((r) => {
        const { interval } = schedule(state.cards[w], r);
        return click(
          "rate:" + r,
          `${ratingNames[r]}<span>${interval < day ? interval / minute + " " + t("min") : count(interval / day, "days")}</span>`,
          r.toLowerCase(),
        );
      })
      .join("")}</div>`;
  refocus("#reverse h2");
}
function progress() {
  const total = Object.values(state.cards).reduce(
    (sum, c) => sum + c.reviews,
    0,
  );
  main.innerHTML = `<div class="heading"><h1>${t("Your progress")}</h1><p>${t("Reach your daily study goal to keep your streak going.")}</p>${account.summary()}</div>
 <div class="layout"><section class="box stats"><h2>${t("Course progress")}</h2>
 <p class="total"><strong>${state.done.length}</strong> ${t("of 18 lessons completed")}</p>
 ${units
   .map(
     (name, n) =>
       `<div class="unitProgress"><h3>${t("Unit")} ${n + 1} · ${name}</h3><div class="stamps">${lessons
         .slice(n * 6, n * 6 + 6)
         .map(
           ({ title }, i) =>
             `<a href="#lesson/${n * 6 + i + 1}" title="${title}"><span class="name" lang="eo">${title}</span>${stamp(n * 6 + i)}</a>`,
         )
         .join("")}</div></div>`,
   )
   .join("")}
 <h2>${t("Vocabulary")}</h2><div class="numbers"><div>${Object.keys(state.cards).length}<p>${labels.Learning}</p></div><div>${state.known.length}<p>${labels.Known}</p></div><div>${total}<p>${t("Active card reviews")}</p></div></div></section>
 <aside>${goalCard()}<section class="box flameBox"><h3>${flame} ${count(streak(state.activity, state.goal, state.goals), "streak")}</h3><p>${count(Math.floor(Object.values(state.activity).reduce((a, b) => a + b, 0) / 60), "studied")}</p></section>${click("backup", icon("folder-open") + t("Backup and restore"), "outline")}</aside></div>`;
}
function showModal(contents) {
  modal.innerHTML =
    click("close", icon("x"), "close subtle", t("Close")) + contents;
  const title = modal.querySelector("h2");
  title.id = "dialogTitle";
  modal.setAttribute("aria-labelledby", title.id);
  if (!modal.open) modal.showModal();
}
// Only these two languages have a second source, so each names its own.
const supplement =
  {
    en: `<p>ESPDIC by Paul Denisowski adds more English words, under CC BY 3.0. ${link("http://www.denisowski.org/Esperanto/ESPDIC/espdic_readme.html", "ESPDIC")}</p>`,
    es: `<p>El Wikcionario en español completa algunas palabras, con licencia CC BY-SA 4.0. ${link("https://es.wiktionary.org/wiki/Categor%C3%ADa:Esperanto", "Wikcionario")}</p><p>Unas 5.900 palabras más llevan la marca «${generatedLabel}». Las tradujo Claude, un modelo de Anthropic, a partir del esperanto y de las traducciones al inglés y al francés de Reta Vortaro. Solo se revisó una muestra, así que pueden tener errores. ${link("https://github.com/arslinguarum/verda-esperanto/issues", "Avisar de un error")}</p>`,
  }[lang] ?? "";
function sources() {
  showModal(`<h2>${t("Course resources")}</h2>
 <p>${t("Verda’s original stories and exercises draw on these guides. Each lesson links to its grammar topic.")}</p>
 <h3>${t("Grammar")}</h3>${link(grammarLink(), "Lernu! · " + t("Esperanto grammar"))}<p>${t("Bertilo Wennergren’s guide informs our lessons on pronunciation, endings, agreement and questions.")}</p>
 <h3>${t("Readings")}</h3>${link("https://www.gutenberg.org/ebooks/7787", "A Complete Grammar of Esperanto")}<p>${t("Ivy Kellerman Reed’s graded readings inspired the descriptions of homes, gardens and everyday scenes.")}</p>
 <h3>${t("Vocabulary")}</h3>${link("https://en.wiktionary.org/wiki/Appendix:Basic_Esperanto_glossary", "English Wiktionary · Basic Esperanto glossary")}<p>${t("Greetings and common phrases were checked against the glossary by Wiktionary contributors. See")} ${link("https://creativecommons.org/licenses/by-sa/4.0/", "CC BY-SA 4.0")}. </p>
 <p>${t("The general dictionary uses translations by the volunteers of Reta Vortaro, under the GPL 2.0 license.")} ${link("https://reta-vortaro.de/", "Reta Vortaro")}</p>${supplement}
 <h3>${t("Pronunciation")}</h3><p>${t("Voĉo reads the lessons and words using MC Speech, a Polish neural voice adapted for Esperanto. Some sounds, especially h and ĥ, may sound alike.")}</p>`);
}
let pendingImport = null;
function rescued() {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(rescueKey))
      .map((key) => localStorage.getItem(key));
  } catch {
    return [];
  }
}
function backupPanel() {
  showModal(`<h2>${t("Your progress")}</h2><p>${t("Download your lessons, goals and scheduled reviews. To continue on another device, open Verda there and import the file.")}</p>
 <div class="stack">${click("download", t("Download backup"), "primary")}
 ${click("chooseFile", t("Import backup"), "outline")}</div>
 ${rescued().length ? `<p>${t("Some saved progress couldn’t be loaded. Download the file to keep it.")}</p>${click("rescue", t("Download unreadable progress"), "outline")}` : ""}
 <input type="file" accept=".json,application/json" id="restore" hidden>
 <p id="fileError" role="alert"></p>`);
}
async function checkFile(input) {
  const file = input.files[0];
  if (!file) return;
  try {
    if (file.size > 2000000) throw Error();
    const data = parseBackup(await file.text());
    if (!modal.open || !input.isConnected) return;
    pendingImport = data;
    showModal(
      `<h2>${t("Restore progress?")}</h2><p>${count(data.done.length, "lessons")} · ${count(Object.keys(data.cards).length, "cards")}</p><p>${t("This replaces the progress in this browser. Save a copy first if you want to keep it.")}</p><div class="stack">${click("download", t("Save current progress"), "outline")}${click("restore", t("Replace progress"), "primary")}${click("close", t("Cancel"), "outline")}</div>`,
    );
  } catch {
    input.value = "";
    if (input.isConnected)
      $("#fileError").textContent = t("Choose a valid Verda backup (.json).");
  }
}

function goal() {
  showModal(
    `<h2>${t("Daily goal")}</h2><p>${t("Choose how many minutes you want to spend studying each day.")}</p><div class="stack">${[5, 10, 15, 20, 30].map((n) => click("setGoal:" + n, count(n, "minutes") + (n === state.goal ? " ✓" : ""), "outline " + (n === state.goal ? "chosen" : ""))).join("")}</div>`,
  );
}
function changeWord(form, action) {
  const w = head(form);
  const wasKnown = state.known.includes(w);
  state.known = state.known.filter((word) => word !== w);
  if (action === "card" && !state.cards[w]) {
    state.cards[w] = newCard();
    if (selected && head(selected.word) === w) state.contexts[w] = [current, selected.line];
  } else {
    delete state.cards[w];
    delete state.contexts[w];
    if (action === "known" && !wasKnown) state.known.push(w);
  }
  save();
  header();
  if (page === "lesson") refreshSelection();
  else vocabulary();
  if (modal.open) modal.close();
  // The closed dialog can briefly keep the focus, so look for it there too.
  const focused = document.activeElement;
  if (!focused || focused === document.body || modal.contains(focused))
    refocus(
      `main [data-action="${action}:${form}"]`,
      `main [data-action="${action}:${w}"]`,
      `main [data-action="word:${w}"]`,
      ".filters .chosen",
    );
  notify(
    status(w) === "Learning"
      ? t("Added to review")
      : status(w) === "Known"
        ? t("Marked as known")
        : t("Marked as new"),
  );
}
modal.addEventListener("click", (e) => {
  if (e.target === modal) {
    const rect = modal.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    )
      modal.close();
  }
});
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const [action, arg, line] = btn.dataset.action.split(":");
  switch (action) {
    case "unit":
      unit = Number(arg);
      course();
      refocus('.units [aria-pressed="true"]');
      break;
    case "backup":
      backupPanel();
      break;
    case "download":
      download(state);
      break;
    case "rescue":
      saveFile(JSON.stringify(rescued()), "Verda-rescue-");
      break;
    case "chooseFile":
      $("#restore").click();
      break;
    case "restore":
      if (pendingImport) {
        state = pendingImport;
        pendingImport = null;
        unit = Math.floor(state.last / 6);
        modal.close();
        save();
        if (location.hash === "#course") route();
        else location.hash = "course";
        notify(t("Progress restored"));
      }
      break;
    case "settings":
      showModal(
        `<h2>${t("Study settings")}</h2>${account.summary() || `<p>${t("Your progress is saved in this browser.")}</p>`}<div class="stack">${click("goal", icon("target") + " " + t("Daily goal") + " · " + state.goal + " " + t("min"), "outline")}${click("backup", icon("folder-open") + " " + t("Backup and restore"), "outline")}${click("sources", icon("book-open") + " " + t("Course resources"), "outline")}</div>`,
      );
      break;
    case "account":
      account.act(arg);
      break;
    case "sources":
      sources();
      break;
    case "goal":
      goal();
      break;
    case "setGoal":
      state.goal = Number(arg);
      state.goals[dateKey()] = state.goal;
      save();
      modal.close();
      header();
      if ($(".goal")) $(".goal").outerHTML = goalCard();
      if (page === "progress") progress();
      break;
    case "close":
      modal.close();
      break;
    case "find":
      query = arg;
      filter = "All";
      if (page === "vocabulary") {
        modal.close();
        vocabulary();
        window.scrollTo(0, 0);
      } else location.hash = "vocabulary";
      break;
    case "retry":
      showGeneral();
      refocus('input[type="search"]');
      break;
    case "word":
      if (page === "lesson") {
        selected = { word: arg, line: Number(line) };
        refreshSelection();
        if (matchMedia("(max-width: 800px)").matches) wordModal(arg);
      } else wordModal(arg);
      break;
    case "card":
    case "known":
      if (state.cards[head(arg)]?.reviews) {
        showModal(
          `<h2>${arg.charAt(0).toUpperCase() + arg.slice(1)}</h2><p>${t("This will remove the card and its review schedule.")}</p>${click("confirm:" + arg + ":" + action, action === "known" ? t("Mark as known") : t("Remove card"), "primary")} ${click("close", t("Cancel"), "outline")}`,
        );
      } else changeWord(arg, action);
      break;
    case "confirm":
      changeWord(arg, line);
      break;
    case "translation":
      translation = !translation;
      btn.classList.toggle("chosen", translation);
      btn.setAttribute("aria-pressed", String(translation));
      document
        .querySelectorAll(".meaning")
        .forEach((el) => (el.hidden = !translation));
      document
        .querySelectorAll(".lineAction[data-action^=reveal]")
        .forEach((el) => el.setAttribute("aria-expanded", String(translation)));
      break;
    case "line":
      player.play("lesson" + current, btn, state.speed, Number(arg));
      break;
    case "reveal": {
      const p = btn.closest(".line").querySelector(".meaning");
      p.hidden = !p.hidden;
      btn.setAttribute("aria-expanded", String(!p.hidden));
      break;
    }
    case "advance":
      advance();
      break;
    case "hint":
      $("#hint").hidden = false;
      break;
    case "undo":
      if (!undo) break;
      stopAudio();
      state.cards[undo.word] = undo.card;
      undo = null;
      reviewCount--;
      save();
      header();
      review();
      refocus('[data-action="flip"]');
      break;
    case "answer":
      answer(Number(arg), btn);
      break;
    case "listen":
      player.play(arg, btn, arg.startsWith("lesson") ? state.speed : 1);
      break;
    case "filter":
      filter = arg;
      vocabulary();
      refocus(".filters .chosen");
      break;
    case "flip":
      flip();
      break;
    case "rate":
      stopAudio();
      undo = { word: reviewWord, card: state.cards[reviewWord] };
      state.cards[reviewWord] = schedule(state.cards[reviewWord], arg);
      reviewCount++;
      save();
      header();
      review();
      refocus('[data-action="flip"]', ".flash .primary");
      break;
  }
});
document.addEventListener("change", (e) => {
  if (e.target.id === "restore") checkFile(e.target);
  if (e.target.id === "speed") {
    state.speed = Number(e.target.value);
    player.speed(state.speed);
    save();
  }
  if (e.target.id === "language") {
    save();
    try {
      localStorage.setItem("verda.language", e.target.value);
      location.reload();
    } catch {
      notify(
        t("Allow browser storage to switch languages."),
      );
    }
  }
});
const copy = (data) => JSON.parse(JSON.stringify(data));
const account = createAccount({
  config: canSave ? accountConfig : null,
  lang,
  validate: validateState,
  initial: () => validateState(initialState()),
  click,
  showModal,
  app: {
    // The newest progress from any tab, with this tab's unsaved study time.
    read() {
      syncFromStorage();
      persist();
      return validateState(copy(state));
    },
    write(next) {
      const searching = document.activeElement?.type === "search";
      localStorage.setItem(storageKey, JSON.stringify(next));
      syncFromStorage();
      if (searching) $('input[type="search"]')?.focus();
    },
    replace(next) {
      state = copy(next);
      unit = Math.floor(state.last / 6);
      persist();
      // Redraw behind the open dialog.
      undo = null;
      if (page === "lesson") location.hash = "course";
      else redraw();
    },
  },
});
function route() {
  const [name, id] = location.hash.slice(1).split("/");
  page = nav.some(([key]) => key === name) ? name : "course";
  if (name === "lesson" && lessons[Number(id) - 1]) {
    page = "lesson";
    current = Number(id) - 1;
    state.last = state.started = current;
    unit = Math.floor(current / 6);
    save();
  }
  stopAudio();
  selected = null;
  translation = false;
  if (modal.open) modal.close();
  reviewCount = 0;
  undo = null;
  document.body.dataset.page = page;
  const color =
    page === "lesson" ? sceneColors[lessons[current].image] : pageColors[page];
  document.body.style.setProperty("--field", color);
  $('meta[name="theme-color"]').content = color;
  header();
  const pages = { course, vocabulary, progress, review, lesson: renderReader };
  pages[page]();
  $("footer").innerHTML =
    t("Verda · Learn Esperanto ") +
    click("sources", t("Resources"));
  document.title =
    (page === "lesson"
      ? lessons[current].title
      : nav.find(([k]) => k === page)[2]) + " · Verda";
  window.scrollTo(0, 0);
}
// The lesson's picture travels between the album and the lesson page.
const scene = () => $(`.lesson[href="#lesson/${current + 1}"] .thumb`);
window.addEventListener("hashchange", () => {
  if (
    !document.startViewTransition ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return route();
  const [name, id] = location.hash.slice(1).split("/");
  if (page === "course" && name === "lesson") {
    const thumb = $(`.lesson[href="#lesson/${Number(id)}"] .thumb`);
    if (thumb) thumb.style.viewTransitionName = "scene";
  }
  const back = page === "lesson";
  const transition = document.startViewTransition(() => {
    route();
    if (back && page === "course" && scene())
      scene().style.viewTransitionName = "scene";
  });
  transition.ready.catch(() => {});
  transition.finished.then(() => scene()?.style.removeProperty("view-transition-name"));
});
route();
// Only active time in study views counts toward the goal.
let lastInteraction = Date.now(),
  lastDue = currentDue().length;
for (const event of ["pointerdown", "keydown", "scroll", "visibilitychange"])
  document.addEventListener(
    event,
    () => {
      lastInteraction = Date.now();
    },
    { passive: true },
  );
setInterval(() => {
  if (document.hidden) return;
  if (
    ["lesson", "vocabulary", "review"].includes(page) &&
    Date.now() - lastInteraction < 90000 &&
    !modal.open &&
    !$(".empty") &&
    (page !== "review" || reviewWord)
  ) {
    const key = dateKey();
    state.goals[key] ??= state.goal;
    state.activity[key] = (state.activity[key] || 0) + 1;
    dirty = true;
    if (state.activity[key] % 5 === 0) save();
    if (state.activity[key] === state.goal * 60) {
      header();
      notify(t("Daily goal reached!"));
    }
  }
  const due = currentDue().length;
  if (lastDue !== due) {
    header();
    if (page === "review" && !reviewWord) review();
    if (page === "course") course();
    lastDue = due;
  }
}, 1000);
// A tab without changes of its own must not overwrite another tab's progress.
const saveChanges = () => dirty && save();
window.addEventListener("pagehide", saveChanges);
window.addEventListener("pageshow", (e) => e.persisted && syncFromStorage());
window.addEventListener("storage", (e) => {
  if (e.key === storageKey) syncFromStorage();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) saveChanges();
  else syncFromStorage();
});
