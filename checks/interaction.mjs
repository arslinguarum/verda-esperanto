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
const es = process.argv[2] === "es";
localStorage.setItem("verda.language", es ? "es" : "en");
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
    return { ok: true, blob: async () => new Blob([bytes], { type: "audio/mpeg" }) };
  },
  matchMedia: () => ({ matches: es }),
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
assert.equal(document.querySelectorAll(".lesson").length, 6);
assert.equal($(".badge").textContent, "6");
click("goal");
click("setGoal:15");
assert.match($(".goal").textContent, /15 min/);
go("lesson/1");
click("word:loĝas:1");
assert.match(
  $(".definition").textContent,
  es ? /vivir, residir/ : /live, reside/,
);
click("card:loĝas");
assert.equal($(".badge").textContent, "7");
click("line:2");
for (let i = 0; i < 6 && !$(".speaking"); i++) await Promise.resolve();
assert.equal($(".speaking").dataset.row, "2");
click("reveal:2");
assert.ok(!$(".speaking .meaning").hidden);
click("translation");
assert.match($(".passage").textContent, es ? /pequeña ciudad/ : /small town/);
click("answer:2");
assert.match($("#feedback").textContent, es ? /Vuelve/ : /Try again/);
complete(0);
go("course");
assert.match($(".hero h1").textContent, /Nova amiko/);
go("vocabulary");
assert.equal(document.querySelectorAll(".entry").length, entryWords.length);
$("input").value = "logxas";
$("input").dispatchEvent(new window.Event("input"));
assert.equal(document.querySelectorAll(".entry").length, 1);
click("word:loĝas");
assert.match($("dialog").textContent, es ? /pequeña ciudad/ : /small town/);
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
assert.match($(".flash").textContent, es ? /al día/ : /All caught up/);
go("progress");
assert.match($(".stats").textContent, es ? /1 de 18/ : /1 of 18/);
for (let i = 1; i <= 18; i++) {
  go("lesson/" + i);
  complete(i - 1);
}
go("progress");
assert.match($(".stats").textContent, es ? /18 de 18/ : /18 of 18/);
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
  es ? "Spanish" : "English",
  "54 exercises, review ratings, undo, saved state, x-system, translation, sentence player, goals and navigation",
);
window.close();
