import { JSDOM } from "jsdom";
import fs from "node:fs";
import assert from "node:assert/strict";
import { entryWords } from "../dist/families.js";
import { practice } from "../dist/practice.js";
import { initialState } from "../dist/study.js";
const { window } = new JSDOM(fs.readFileSync("dist/index.html", "utf8"), {
  url: "https://example.test/",
});
const { document, location, localStorage } = window;
const lang = process.argv[2] ?? "en";
const expected = {
  en: {
    gloss: /live, reside/, town: /small town/, retry: /Try again/,
    caughtUp: /All caught up/, one: /1 of 18/, all: /18 of 18/,
  },
  es: {
    gloss: /vivir, residir/, town: /pequeña ciudad/, retry: /Vuelve/,
    caughtUp: /al día/, one: /1 de 18/, all: /18 de 18/,
  },
  fr: {
    gloss: /habiter/, town: /petite ville/, retry: /Relisez/,
    caughtUp: /à jour/, one: /1 sur 18/, all: /18 sur 18/,
  },
  ru: {
    gloss: /жить, проживать/, town: /маленьком городе/, retry: /Перечитайте/,
    caughtUp: /Всё повторено/, one: /1 из 18/, all: /18 из 18/,
  },
}[lang];
localStorage.setItem("verda.language", lang);
let offline = true;
const previous = initialState();
localStorage.setItem("verda.v1", JSON.stringify(previous));
Object.assign(globalThis, {
  window,
  document,
  localStorage,
  location,
  Audio: window.Audio,
  fetch: async (src) => {
    const file = new URL(src, location.href).pathname;
    const bytes = fs.readFileSync("dist" + file);
    if (file.endsWith(".json")) {
      if (offline) return { ok: false, status: 503 };
      return { ok: true, json: async () => JSON.parse(bytes) };
    }
    return { ok: true, blob: async () => new Blob([bytes], { type: "audio/mpeg" }) };
  },
  matchMedia: () => ({ matches: lang !== "en" }),
  setInterval: () => {},
  cancelAnimationFrame: () => {},
  requestAnimationFrame: () => {},
});
window.HTMLMediaElement.prototype.pause = () => {};
window.HTMLMediaElement.prototype.play = async () => {};
window.scrollTo = window.HTMLElement.prototype.scrollIntoView = () => {};
window.HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
window.HTMLDialogElement.prototype.close = function () {
  this.open = false;
};
await import("../dist/app.js");
const $ = (selector) => document.querySelector(selector);
const click = (action) => {
  const node = $('[data-action="' + action + '"]');
  assert.ok(node, action);
  node.click();
};
const go = (hash) => {
  location.hash = hash;
  window.dispatchEvent(new window.Event("hashchange"));
};
const complete = (i) => {
  click("answer:0");
  click("advance");
  click("answer:0");
  click("advance");
  const field = $("#spelling");
  field.value = "wrong";
  $("#dictation").dispatchEvent(
    new window.Event("submit", { bubbles: true, cancelable: true }),
  );
  assert.ok(field.classList.contains("wrong"));
  field.value = practice[i][4].replaceAll("ĝ", "gx").replaceAll("ĉ", "cx");
  $("#dictation").dispatchEvent(
    new window.Event("submit", { bubbles: true, cancelable: true }),
  );
  assert.ok(field.disabled);
};
assert.equal(document.documentElement.lang, lang);
assert.equal($("#language").value, lang);
assert.equal(document.querySelectorAll(".lesson").length, 6);
click("unit:1");
assert.match($(".lesson").textContent, /Bona mateno/);
assert.equal($(".units [aria-pressed=true]").dataset.action, "unit:1");
click("unit:0");
assert.equal(document.querySelectorAll(".earned").length, 0);
assert.equal($(".badge").textContent, "6");
click("goal");
click("setGoal:15");
assert.match($(".goal").textContent, /15 (min|мин)/);
go("lesson/1");
click("word:loĝas:1");
assert.match(
  $(".definition").textContent,
  expected.gloss,
);
click("card:loĝas");
assert.equal($(".badge").textContent, "7");
click("line:2");
for (let i = 0; i < 6 && !$(".speaking"); i++) await Promise.resolve();
assert.equal($(".speaking").dataset.row, "2");
click("reveal:2");
assert.ok(!$(".speaking .meaning").hidden);
click("translation");
assert.match($(".passage").textContent, expected.town);
click("answer:2");
assert.match($("#feedback").textContent, expected.retry);
complete(0);
go("course");
assert.match($(".hero h1").textContent, /Nova amiko/);
go("vocabulary");
assert.equal(document.querySelectorAll(".entry").length, entryWords.length);
$("input").value = "logxas";
$("input").dispatchEvent(new window.Event("input"));
assert.equal(document.querySelectorAll(".entry").length, 1);
if (["fr", "ru"].includes(lang)) {
  // Each language searches only its own meanings.
  $("input").value = "window";
  $("input").dispatchEvent(new window.Event("input"));
  assert.equal(document.querySelectorAll(".entry").length, 0);
  $("input").value = "logxas";
  $("input").dispatchEvent(new window.Event("input"));
}
// The general dictionary loads on demand and leaves saved progress alone.
const progressBefore = localStorage.getItem("verda.v1");
const settle = () => new Promise((done) => setTimeout(done, 400));
const search = (text) => {
  $("input").value = text;
  $("input").dispatchEvent(new window.Event("input"));
};
await settle();
assert.ok($('[data-action="retry"]'), "a failed download can be retried");
offline = false;
click("retry");
await settle();
assert.match($(".term").textContent, /^loĝi/);
search({ en: "elephant", es: "elefante", fr: "éléphant", ru: "слон" }[lang]);
assert.match($(".term").textContent, /^elefanto/);
assert.equal(document.querySelectorAll(".entry").length, 0);
// Only Spanish has generated translations, and each one says so.
search("trista");
assert.match($(".term").textContent, /^trista/);
if (lang === "es")
  assert.match($(".term small").textContent, /generada por IA/);
else assert.equal($(".term small"), null);
search("<b>zz");
assert.equal(document.querySelectorAll(".term").length, 0);
search("");
assert.equal($("#general").textContent, "");
click("word:loĝas");
click("find:loĝi");
assert.equal($("input").value, "loĝi");
assert.match($(".term").textContent, /^loĝi/);
assert.equal(localStorage.getItem("verda.v1"), progressBefore);
click("word:loĝas");
assert.match($("dialog").textContent, expected.town);
click("close");
go("review");
click("flip");
click("rate:Easy");
click("undo");
assert.equal($(".badge").textContent, "7");
for (let i = 0; i < 7; i++) {
  click("flip");
  click("rate:Good");
}
assert.match($(".flash").textContent, expected.caughtUp);
go("progress");
assert.match($(".stats").textContent, expected.one);
assert.equal(document.querySelectorAll(".stamps .earned").length, 1);
for (let i = 1; i <= 18; i++) {
  go("lesson/" + i);
  complete(i - 1);
}
go("progress");
assert.match($(".stats").textContent, expected.all);
click("backup");
const input = $("#restore");
Object.defineProperty(input, "files", {
  value: [
    {
      size: 100,
      text: async () =>
        JSON.stringify({ format: "verda-1", progress: previous }),
    },
  ],
});
input.dispatchEvent(new window.Event("change", { bubbles: true }));
await Promise.resolve();
click("restore");
assert.equal(JSON.parse(localStorage.getItem("verda.v1")).done.length, 0);
console.log(
  "Pass",
  lang,
  "54 exercises, review ratings, undo, saved state, x-system, translation, sentence player, goals and navigation",
);
window.close();
