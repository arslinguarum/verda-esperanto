import { validateState, download, parseBackup, saveFile } from "./backup.js?v=mc5";
import { wordsIn } from "./course.js?v=mc5";
import { entryWords, formsOf, head } from "./families.js?v=mc5";
import { display, dictionaryLink, isName, lemma } from "./lexicon.js?v=mc5";
import {
  t,
  es,
  units,
  grammar,
  glossary,
  lessons,
  letters,
  matchesWord,
  searchText,
} from "./language.js?v=mc5";
import { practice, isCorrect, choiceOrder } from "./practice.js?v=mc5";
import { createPlayer } from "./playback.js?v=mc5";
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
} from "./study.js?v=mc5";

const $ = (selector) => document.querySelector(selector);
const main = $("main"),
  modal = $("dialog"),
  player = createPlayer(() =>
    notify(
      t(
        "Couldn’t play audio. Please try again.",
        "No se pudo reproducir el audio. Inténtalo otra vez.",
      ),
    ),
  );
document.documentElement.lang = t("en", "es");
const stopAudio = player.stop;
const labels = {
  All: t("All", "Todas"),
  New: t("New", "Nuevas"),
  Learning: t("Learning", "En estudio"),
  Known: t("Known", "Aprendidas"),
};
const ratingNames = {
  Again: t("Again", "Otra vez"),
  Hard: t("Hard", "Difícil"),
  Good: t("Good", "Bien"),
  Easy: t("Easy", "Fácil"),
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
      ? t(
          "Couldn’t load saved progress. A copy is in Backup and restore.",
          "No se pudo cargar el progreso. Hay una copia en Copia de seguridad.",
        )
      : t(
          "Storage unavailable. Progress will only last this session.",
          "Sin almacenamiento. El progreso solo durará esta sesión.",
        ),
    8000,
  );
}
function save() {
  dirty = false;
  if (!canSave) return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    notify(
      t(
        "Storage unavailable. Progress will only last this session.",
        "Sin almacenamiento. El progreso solo durará esta sesión.",
      ),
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
  header();
  if (page === "course") course();
  if (page === "vocabulary") vocabulary();
  if (page === "review") review();
  if (page === "progress") progress();
  if (page === "lesson") {
    refreshSelection();
    if (newStep) renderQuiz();
  }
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
    t("Listen to pronunciation", "Escuchar pronunciación"),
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
  "https://lernu.net/gramatiko" + (topic && "/" + topic) + t("?hl=en", "?hl=es");
const currentDue = () => dueWords(state.cards);
const lessonIndex = (i) =>
  `${t("Unit", "Unidad")} ${Math.floor(i / 6) + 1} <span>•</span> ${t("Lesson", "Lección")} ${(i % 6) + 1}`;
const lessonTime = (i) =>
  Math.ceil(lessons[i].sentences.flatMap(([eo]) => wordsIn(eo)).length / 12) +
  1;
const flame = `<svg aria-hidden="true" viewBox="0 0 24 28" width="22" height="26"><path d="M10 1c-1 8-9 10-9 17a11 10 0 0022 0c0-4-2-9-5-11 0 3-1 4-2 5C17 7 14 3 10 1" fill="#ff833b"/><path d="M12 14c0 3-6 5-5 9a5 5 0 0010-1q0-4-5-8" fill="#ffd069"/></svg>`;
const nav = [
  ["course", "book-open", t("Course", "Curso")],
  ["vocabulary", "library", t("Vocabulary", "Vocabulario")],
  ["review", "layers", t("Review", "Repaso")],
  ["progress", "chart-column", t("Progress", "Progreso")],
];
function header() {
  const count = currentDue().length;
  $("header").innerHTML = `<div class="wrap bar">
 <a href="#course" class="brand"><img src="assets/star.svg" alt="">Verda</a>
 <nav aria-label="${t("Main", "Principal")}">${nav.map(([key, glyph, label]) => `<a href="#${key}" ${key === page || (key === "course" && page === "lesson") ? 'aria-current="page"' : ""}>${icon(glyph, 20)}${label}${key === "review" && count ? `<b class="badge">${count}</b>` : ""}</a>`).join("")}</nav>
 <div class="profile"><label class="language">${icon("languages", 18)}<select id="language" aria-label="${t("Language", "Idioma")}"><option value="en" ${es ? "" : "selected"}>EN</option><option value="es" ${es ? "selected" : ""}>ES</option></select></label><a href="#progress" class="streak" title="${t("Day streak", "Racha de estudio")}" aria-label="${streak(state.activity, state.goal, state.goals)} ${t("day streak", "días de racha")}">${flame}${streak(state.activity, state.goal, state.goals)}</a>
 ${click("settings", picture(8) + icon("chevron-down", 16), "avatar", t("Study settings", "Ajustes"))}</div></div>`;
}
function goalCard() {
  const elapsed = state.activity[dateKey()] || 0;
  const ratio = Math.min(1, elapsed / (60 * state.goal));
  const today = (new Date().getDay() + 6) % 7;
  return `<section class="box goal">
 <div class="between"><h3>${t("Daily goal", "Meta diaria")}</h3>${click("goal", icon("pencil", 17), "subtle", t("Edit daily goal", "Editar meta diaria"))}</div>
 <div class="goalMain"><div class="meter" style="--percent:${ratio * 360}deg"><div>${icon(ratio === 1 ? "check" : "target", 32)}</div></div>
 <div><strong>${Math.floor(elapsed / 60)} <span>/ ${state.goal} min</span></strong><p>${ratio === 1 ? t("Goal reached!", "¡Meta cumplida!") : elapsed ? t("Keep going!", "¡Sigue así!") : t("Study time today", "Tiempo de estudio hoy")}</p></div></div>
 <div class="week">${t(
   ["M", "T", "W", "T", "F", "S", "S"],
   ["L", "M", "X", "J", "V", "S", "D"],
 )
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
  main.innerHTML = `<section class="hero${l.image ? ' illustrated' : ''}" style="--scene:url(assets/scene-${l.image}.webp)">
 <div class="eyebrow">${lessonIndex(index)}</div>
 <h1 lang="eo">${l.title}</h1><p>${l.subtitle}</p>
 <div class="facts">${icon("clock", 17)} ${lessonTime(index)} min <i></i>${icon("book-open", 18)} ${l.sentences.flatMap(([text]) => wordsIn(text)).length} ${t("words", "palabras")}</div>
 <a href="#lesson/${index + 1}" class="primary">${icon("play", 17)}${finished ? t("Reread lesson", "Volver a leer") : started ? t("Continue lesson", "Continuar lección") : t("Start lesson", "Empezar lección")}</a>
 </section>
 <div class="layout"><section>
 <div class="between lessons-title"><h2>${t("Course lessons", "Lecciones")}</h2>
 <div class="switcher"><select aria-label="${t("Choose a unit", "Elegir unidad")}" id="unit">${units.map((name, n) => `<option value="${n}" ${n === unit ? "selected" : ""}>${t("Unit", "Unidad")} ${n + 1} · ${name}</option>`).join("")}</select>${icon("chevron-down", 17)}</div></div>
 <div class="unitSummary"><div class="segments">${items.map((_, n) => `<i class="${state.done.includes(base + n) ? "complete" : ""}"></i>`).join("")}</div><span>${items.filter((_, n) => state.done.includes(base + n)).length} / 6</span></div>
 <div class="lessonList">${items
   .map((lesson, n) => {
     const i = base + n,
       done = state.done.includes(i),
       active = i === index && !done;
     return `<a href="#lesson/${i + 1}" class="lesson ${active ? "active" : ""}">
 ${picture(lesson.image)}
 <div class="lessonText"><small>${t("Lesson", "Lección")} ${n + 1}</small><strong lang="eo">${lesson.title}</strong><span>${lesson.subtitle}</span></div>
 <span class="duration">${icon("clock", 16)}${lessonTime(i)} min</span>
 <span class="circle ${done ? "done" : ""}">${icon(done ? "check" : active ? "play" : "chevron-right", active ? 16 : 20)}</span></a>`;
   })
   .join("")}</div></section>
 <aside>${goalCard()}
 <section class="reviewPromo"><img alt="" src="assets/book.webp"><h3>${t("Vocabulary review", "Repaso de vocabulario")}</h3><p>${due ? `<b>${due} ${due === 1 ? t("word", "palabra") : t("words", "palabras")}</b> ${t("due now", due === 1 ? "pendiente" : "pendientes")}` : t("All caught up!", "¡Estás al día!")}</p>
 <a class="primary purple" href="#${due ? "review" : "vocabulary"}">${icon(due ? "layers" : "library", 18)}${due ? t("Review now", "Repasar") : t("Add words", "Añadir palabras")}</a></section>
 <button class="sourcesLink" data-action="sources">${icon("book-marked", 17)} ${t("Course resources", "Recursos del curso")}</button>
 </aside></div>`;
}
function renderReader() {
  const lesson = lessons[current];
  state.speed ??= 1;
  main.innerHTML = `<a href="#course" class="back">${t("Course", "Curso")} / ${t("Unit", "Unidad")} ${unit + 1}</a>
 <div class="layout reader"><article class="box">
 <div class="intro">${picture(lesson.image)}<div><small>${t("Lesson", "Lección")} ${(current % 6) + 1}</small><h1 lang="eo">${lesson.title}</h1><p>${lesson.subtitle}</p></div></div>
 <div class="tools">${click("listen:lesson" + current, icon("play", 15) + '<span class="idle">' + t("Listen", "Escuchar") + '</span><span class="busy">' + t("Stop", "Parar") + "</span>", "primary compact")}
 <select id="speed" aria-label="${t("Playback speed", "Velocidad de audio")}">${[0.65, 0.8, 1, 1.2].map((rate) => `<option value="${rate}" ${rate === state.speed ? "selected" : ""}>${rate}×</option>`).join("")}</select>
 ${click("translation", icon("languages", 18) + t("English", "Español"), "outline", t("English: toggle all translations", "Español: mostrar u ocultar traducciones"))}</div>
 <div class="legend"></div>
 <div class="passage">${lesson.sentences.map(([eo, en], n) => `<div class="line" data-row="${n}">${click("line:" + n, icon("volume-2", 17), "lineAction", t("Play line ", "Escuchar frase ") + (n + 1))}<div><div class="sentence" lang="eo">${eo.replace(/\p{L}+/gu, (token) => click("word:" + token.toLowerCase() + ":" + n, token, "token"))}</div><p class="meaning" hidden>${en}</p></div>${click("reveal:" + n, icon("languages", 17), "lineAction", t("Translate line ", "Traducir frase ") + (n + 1))}</div>`).join("")}</div>
 <div class="tip"><h3>${icon("lightbulb")}${t("Grammar note", "Gramática")}</h3><p>${lesson.tip}</p>${current === 0 ? letterTable() : ""}${link(grammarLink(lesson.topic), "Lernu! · " + grammar[lesson.topic])}</div>
 <div id="quiz" tabindex="-1"></div></article><aside><div class="box lookup"></div></aside></div>`;
  refreshSelection();
  renderQuiz();
}
function letterTable() {
  return `<h3>${t("Esperanto letters", "Letras del esperanto")}</h3><ul class="letters">${letters
    .map(
      ([letter, sound, example]) =>
        `<li><b lang="eo">${letter}</b><span>${sound}</span><span lang="eo">${example}</span>${click("listen:" + example, icon("volume-2"), "sound", t("Listen to ", "Escuchar ") + example)}</li>`,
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
    : `<div class="lookupIntro">${icon("book-open-text", 32)}<h3>${t("Word lookup", "Consulta de palabras")}</h3><p>${t("Select any word to see its meaning, hear it and add it to your reviews.", "Selecciona una palabra para ver su significado, escucharla y añadirla al repaso.")}</p></div>`;
}
function renderQuiz() {
  const stage = state.steps[current] ?? 0;
  const l = lessons[current];
  const [phrase, right, b, c, target] = practice[current];
  const titles = [
    t("Reading", "Comprensión"),
    t("Grammar", "Gramática"),
    t("Dictation", "Dictado"),
  ];
  const choices = stage === 0 ? l.choices : [right, b, c];
  const order = choiceOrder();
  const options = order
    .map((k) => click("answer:" + k, choices[k], "answer"))
    .join("");
  const dictation = `<p>${t("Listen and type the word you hear.", "Escucha y escribe la palabra.")}</p>
 <form id="dictation">${listen(target)}<input id="spelling" aria-label="${t("Your answer", "Tu respuesta")}" lang="eo" autocapitalize="off" autocomplete="off" spellcheck="false" required placeholder="Esperanto…"><button class="primary">${t("Check", "Comprobar")}</button></form>
 <p class="support">${t("You can type cx for ĉ, gx for ĝ and ux for ŭ.", "Puedes escribir cx por ĉ, gx por ĝ y ux por ŭ.")}</p>
 ${click("hint", t("Show hint", "Ver pista"), "back")}<p id="hint" hidden>${glossary[target]} · ${target[0]} ${"_ ".repeat(target.length - 1)}</p>`;
  $("#quiz").innerHTML =
    `<div class="between"><h3>${titles[stage]}</h3><small>${stage + 1} / 3</small></div>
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
      t(
        "Try again. Look back at the passage for a clue.",
        "Vuelve a leer el texto e inténtalo otra vez.",
      ),
      t(
        "Try again after reading the grammar note.",
        "Lee la nota de gramática e inténtalo otra vez.",
      ),
      t(
        "Listen again or reveal a hint.",
        "Escucha otra vez o consulta la pista.",
      ),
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
    feedback.innerHTML = `<p>Prave! · ${solution}</p>${click("advance", stage === 0 ? t("Practice grammar", "Practicar gramática") : t("Start dictation", "Empezar dictado"), "primary")}`;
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
    feedback.innerHTML = `<p>${t("Prave! Lesson complete.", "Prave! Lección completada.")}</p>${next < 0 ? `<a class="primary" href="#progress">${t("See progress", "Ver progreso")}</a>` : `<a class="primary" href="#lesson/${next + 1}">${t("Next lesson", "Siguiente lección")}</a>`} <a class="outline" href="#course">${t("Back to course", "Volver al curso")}</a>`;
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
 ${lemma(w) !== display(w) ? `<p class="muted">${t("Base form", "Forma base")} · ${lemma(w)}</p>` : ""}
 ${forms.length > 1 ? `<p class="muted">${t("Forms in the course", "Formas en el curso")} · <span lang="eo">${forms.join(", ")}</span></p>` : ""}
 ${isName(w) ? "" : link(dictionaryLink(w), t("English Wiktionary", "Wikcionario en inglés"))}
 <div class="stack">${click("card:" + w, icon(saved ? "minus" : "plus", 18) + (saved ? t("Remove from review", "Quitar del repaso") : t("Add to review", "Añadir al repaso")), saved ? "outline" : "primary")}
 ${click("known:" + w, icon(known ? "rotate-ccw" : "check", 18) + (known ? t("Mark as new", "Marcar como nueva") : t("Mark as known", "Marcar como aprendida")), "outline")}</div></div>`;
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
  main.innerHTML = `<div class="heading"><h1>${t("Vocabulary", "Vocabulario")}</h1><p>${t("Explore the course dictionary or choose words to review.", "Explora el diccionario o elige palabras para repasar.")}</p></div>
 <div class="box vocabulary"><label class="search">${icon("search")}<input type="search" aria-label="${t("Search words", "Buscar palabras")}" placeholder="${t("Search Esperanto or English…", "Buscar en esperanto, español o inglés…")}"></label>
 <div class="filters">${["All", "New", "Learning", "Known"].map((f) => click("filter:" + f, labels[f] + " · " + (f === "All" ? entryWords.length : entryWords.filter((w) => status(w) === f).length), f === filter ? "chosen" : "")).join("")}</div><div id="results"></div></div>`;
  $("input").value = query;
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
  $("#results").innerHTML =
    filtered
      .map(
        (
          w,
        ) => `<div class="entry">${listen(w)}${click("word:" + w, `<strong lang="eo">${display(w)}</strong><span>${glossary[w]}</span><small class="${status(w).toLowerCase()}">${labels[status(w)]}</small>`, "wordRow")}
 ${click("card:" + w, icon(state.cards[w] ? "check" : "plus", 19), "subtle", state.cards[w] ? t("Remove from review", "Quitar del repaso") : t("Add to review", "Añadir al repaso"))}</div>`,
      )
      .join("") ||
    `<p class="empty">${search ? t("No matching words.", "No hay coincidencias.") : t("No words in this group yet.", "Aún no hay palabras en este grupo.")}</p>`;
}
function review() {
  const due = currentDue();
  reviewWord = due[0];
  const next = Math.min(...Object.values(state.cards).map((c) => c.due));
  main.innerHTML = `<div class="study heading"><h1>${t("Vocabulary review", "Repaso de vocabulario")}</h1><p>${due.length} ${t("due now ·", "pendientes ·")} ${reviewCount} ${t("reviewed this session", "repasos en esta sesión")}</p>
 <section class="box flash">${!reviewWord ? `<img alt="" src="assets/book.webp"><h2>${t("All caught up!", "¡Estás al día!")}</h2><p>${Number.isFinite(next) ? t("Next review ", "Próximo repaso ") + new Date(next).toLocaleString(t("en", "es"), { dateStyle: "medium", timeStyle: "short" }) : t("Add words from a lesson or the dictionary.", "Añade palabras desde una lección o el diccionario.")}</p><a class="primary" href="#course">${t("Back to course", "Volver al curso")}</a>` : flashFront(reviewWord)}</section>
 ${undo ? click("undo", icon("rotate-ccw", 16) + t("Undo rating", "Deshacer valoración"), "undo") : ""}
 <details class="help"><summary>${t("How reviews work", "Cómo funciona el repaso")}</summary><p>${t("Your deck begins with six common words. Select a word in a lesson and choose Add to review to keep its sentence. Recall the meaning, reveal the answer and rate your memory. Each button shows when you’ll see the word again.", "Empiezas con seis palabras frecuentes. Elige una palabra de una lectura y pulsa Añadir al repaso para conservar su frase. Recuerda el significado, revela la respuesta y evalúa cuánto recuerdas. Cada botón indica cuándo volverás a ver la palabra.")}</p><p>${t("Press Space to reveal the answer. Rate with 1, 2, 3 or 4, from Again to Easy.", "Pulsa Espacio para ver la respuesta. Puntúa con 1, 2, 3 o 4, desde Otra vez hasta Fácil.")}</p></details></div>`;
}
function flashFront(w) {
  const [eo] = sentenceFor(w);
  return `<small>${t("What does this mean?", "¿Qué significa?")}</small><h1 lang="eo">${display(w)} ${listen(w)}</h1><p class="prompt" lang="eo">${eo}</p><div id="reverse">${click("flip", t("Show answer", "Ver respuesta"), "primary")}</div>`;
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
          `${ratingNames[r]}<span>${interval < day ? interval / minute + " min" : interval / day + (interval === day ? t(" day", " día") : t(" days", " días"))}</span>`,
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
  main.innerHTML = `<div class="heading"><h1>${t("Your progress", "Tu progreso")}</h1><p>${t("Reach your daily study goal to keep your streak going.", "Cumple tu meta diaria para mantener la racha.")}</p></div>
 <div class="layout"><section class="box stats"><h2>${t("Course progress", "Progreso del curso")}</h2>
 <p>${state.done.length} ${t("of 18 lessons completed", "de 18 lecciones completadas")}</p>
 ${units
   .map((name, i) => {
     const number = state.done.filter(
       (index) => Math.floor(index / 6) === i,
     ).length;
     return `<div class="unitProgress"><div class="between"><b>${t("Unit", "Unidad")} ${i + 1} · ${name}</b> ${number}/6</div><progress value="${number}" max="6"></progress></div>`;
   })
   .join("")}
 <h2>${t("Vocabulary", "Vocabulario")}</h2><div class="numbers"><div>${Object.keys(state.cards).length}<p>${labels.Learning}</p></div><div>${state.known.length}<p>${labels.Known}</p></div><div>${total}<p>${t("Active card reviews", "Repasos de tarjetas activas")}</p></div></div></section>
 <aside>${goalCard()}<section class="box"><h3>${flame} ${streak(state.activity, state.goal, state.goals)} ${t("day streak", "días de racha")}</h3><p>${Math.floor(Object.values(state.activity).reduce((a, b) => a + b, 0) / 60)} ${t("minutes of study in total", "minutos de estudio en total")}</p></section>${click("backup", icon("folder-open") + t("Backup and restore", "Copia de seguridad"), "outline")}</aside></div>`;
}
function showModal(contents) {
  modal.innerHTML =
    click("close", icon("x"), "close subtle", t("Close", "Cerrar")) + contents;
  const title = modal.querySelector("h2");
  title.id = "dialogTitle";
  modal.setAttribute("aria-labelledby", title.id);
  if (!modal.open) modal.showModal();
}
function sources() {
  showModal(`<h2>${t("Course resources", "Recursos del curso")}</h2>
 <p>${t("Verda’s original stories and exercises draw on these guides. Each lesson links to its grammar topic.", "Estas fuentes orientan los relatos y ejercicios de Verda. Cada lección enlaza con su tema de gramática.")}</p>
 <h3>${t("Grammar", "Gramática")}</h3>${link(grammarLink(), "Lernu! · Esperanto grammar")}<p>${t("Bertilo Wennergren’s guide informs our lessons on pronunciation, endings, agreement and questions.", "La guía de Bertilo Wennergren fundamenta las lecciones de pronunciación, terminaciones, concordancia y preguntas.")}</p>
 <h3>${t("Reading", "Lectura")}</h3>${link("https://www.gutenberg.org/ebooks/7787", "A Complete Grammar of Esperanto")}<p>${t("Ivy Kellerman Reed’s graded readings inspired the descriptions of homes, gardens and everyday scenes.", "Las lecturas graduadas de Ivy Kellerman Reed inspiraron las descripciones de hogares, jardines y escenas cotidianas.")}</p>
 <h3>${t("Vocabulary", "Vocabulario")}</h3>${link("https://en.wiktionary.org/wiki/Appendix:Basic_Esperanto_glossary", "English Wiktionary · Basic Esperanto glossary")}<p>${t("Greetings and common phrases were checked against the glossary by Wiktionary contributors. See", "Los saludos y las expresiones frecuentes se contrastaron con el glosario de Wikcionario. Consulta")} ${link("https://creativecommons.org/licenses/by-sa/4.0/", "CC BY-SA 4.0")}. ${t("Each word has a dictionary lookup link.", "Cada palabra incluye un enlace al diccionario.")}</p>
 <h3>${t("Pronunciation", "Pronunciación")}</h3><p>${t("Voĉo reads the lessons and words using MC Speech, a Polish neural voice adapted for Esperanto. Some sounds, especially h and ĥ, may sound alike.", "Voĉo lee las lecciones y palabras con MC Speech, una voz neuronal polaca adaptada al esperanto. Algunos sonidos, en especial h y ĥ, pueden sonar parecidos.")}</p>`);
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
  showModal(`<h2>${t("Your progress", "Tu progreso")}</h2><p>${t("Download your lessons, goals and scheduled reviews. To continue on another device, open Verda there and import the file.", "Descarga tus lecciones, metas y repasos programados. Para continuar en otro dispositivo, abre Verda allí e importa el archivo.")}</p>
 <div class="stack">${click("download", t("Download backup", "Descargar copia"), "primary")}
 ${click("chooseFile", t("Import backup", "Importar copia"), "outline")}</div>
 ${rescued().length ? `<p>${t("Some saved progress couldn’t be loaded. Download the file to keep it.", "Una parte del progreso guardado no se pudo cargar. Descarga el archivo para conservarlo.")}</p>${click("rescue", t("Download unreadable progress", "Descargar progreso no cargado"), "outline")}` : ""}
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
      `<h2>${t("Restore progress?", "¿Restaurar progreso?")}</h2><p>${data.done.length} ${t("lessons completed", "lecciones completadas")} · ${Object.keys(data.cards).length} ${t("cards", "tarjetas")}</p><p>${t("This replaces the progress in this browser. Save a copy first if you want to keep it.", "Esto sustituirá el progreso de este navegador. Descarga una copia antes si quieres conservarlo.")}</p><div class="stack">${click("download", t("Save current progress", "Guardar progreso actual"), "outline")}${click("restore", t("Replace progress", "Sustituir progreso"), "primary")}${click("close", t("Cancel", "Cancelar"), "outline")}</div>`,
    );
  } catch {
    input.value = "";
    if (input.isConnected)
      $("#fileError").textContent = t(
        "Choose a valid Verda backup (.json).",
        "Selecciona una copia válida de Verda (.json).",
      );
  }
}

function goal() {
  showModal(
    `<h2>${t("Daily goal", "Meta diaria")}</h2><p>${t("Choose how many minutes you want to spend studying each day.", "Elige cuántos minutos quieres estudiar al día.")}</p><div class="stack">${[5, 10, 15, 20, 30].map((n) => click("setGoal:" + n, n + t(" minutes", " minutos") + (n === state.goal ? " ✓" : ""), "outline " + (n === state.goal ? "chosen" : ""))).join("")}</div>`,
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
      ? t("Added to review", "Añadida al repaso")
      : status(w) === "Known"
        ? t("Marked as known", "Marcada como aprendida")
        : t("Marked as new", "Marcada como nueva"),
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
        notify(t("Progress restored", "Progreso restaurado"));
      }
      break;
    case "settings":
      showModal(
        `<h2>${t("Study settings", "Ajustes de estudio")}</h2><p>${t("Your progress is saved in this browser.", "El progreso se guarda en este navegador.")}</p><div class="stack">${click("goal", icon("target") + t(" Daily goal · ", " Meta diaria · ") + state.goal + " min", "outline")}${click("backup", icon("folder-open") + t(" Backup and restore", " Copia de seguridad"), "outline")}${click("sources", icon("book-open") + t(" Course resources", " Recursos del curso"), "outline")}</div>`,
      );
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
          `<h2>${arg.charAt(0).toUpperCase() + arg.slice(1)}</h2><p>${t("This will remove the card and its review schedule.", "Se quitará la tarjeta y se borrará su calendario de repasos.")}</p>${click("confirm:" + arg + ":" + action, action === "known" ? t("Mark as known", "Marcar como aprendida") : t("Remove card", "Quitar tarjeta"), "primary")} ${click("close", t("Cancel", "Cancelar"), "outline")}`,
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
        t(
          "Allow browser storage to switch languages.",
          "Activa el almacenamiento del navegador para cambiar de idioma.",
        ),
      );
    }
  }
  if (e.target.id === "unit") {
    unit = Number(e.target.value);
    course();
  }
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
  header();
  const pages = { course, vocabulary, progress, review, lesson: renderReader };
  pages[page]();
  $("footer").innerHTML =
    t("Verda · Learn Esperanto ", "Verda · Aprende esperanto ") +
    click("sources", t("Resources", "Recursos"));
  document.title =
    (page === "lesson"
      ? lessons[current].title
      : nav.find(([k]) => k === page)[2]) + " · Verda";
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);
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
      notify(t("Daily goal reached!", "¡Meta diaria cumplida!"));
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
