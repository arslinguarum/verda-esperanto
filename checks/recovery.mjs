// Saved progress that can't be read, blocked storage and a second open tab.
import { JSDOM } from "jsdom";
import fs from "node:fs";
import assert from "node:assert/strict";
import { initialState } from "../dist/study.js";

const html = fs.readFileSync("dist/index.html", "utf8");
let run = 0;
async function open(saved, { blocked = false, hash = "course" } = {}) {
  const { window } = new JSDOM(html, { url: "https://example.test/#" + hash });
  window.localStorage.setItem("verda.language", "en");
  if (saved) window.localStorage.setItem("verda.v1", saved);
  const { document, location, localStorage } = window;
  const denied = () => {
    throw new window.DOMException("denied", "SecurityError");
  };
  const storage = { getItem: denied, setItem: denied };
  Object.assign(globalThis, {
    window,
    document,
    location,
    localStorage: blocked ? storage : localStorage,
    Audio: window.Audio,
    matchMedia: () => ({ matches: false }),
    setInterval: () => {},
    cancelAnimationFrame: () => {},
  });
  window.HTMLMediaElement.prototype.pause = () => {};
  window.scrollTo = window.HTMLElement.prototype.scrollIntoView = () => {};
  await import("../dist/app.js?run=" + run++);
  return window;
}
const state = (changes) => JSON.stringify({ ...initialState(), ...changes });
const text = (window, selector) =>
  window.document.querySelector(selector)?.textContent ?? "";

{
  const window = await open(state({ done: [0, 1], known: ["retired"] }), {
    hash: "progress",
  });
  assert.match(text(window, ".stats"), /2 of 18/);
}
{
  const damaged = '{"cards":';
  const window = await open(damaged);
  assert.match(text(window, ".hero h1"), /Saluton/);
  assert.match(text(window, "#toast"), /copy/);
  assert.equal(window.localStorage.getItem("verda.v1.rescue"), damaged);
}
for (const hash of ["course", "lesson/1", "progress"]) {
  const window = await open(null, { blocked: true, hash });
  assert.ok(text(window, "main").length > 100);
  if (hash === "lesson/1") assert.ok(text(window, "#quiz").length > 20);
}
{
  const window = await open(state({}), { hash: "progress" });
  const newer = state({ done: [0] });
  window.localStorage.setItem("verda.v1", newer);
  window.dispatchEvent(new window.Event("pagehide"));
  assert.equal(window.localStorage.getItem("verda.v1"), newer);
  window.dispatchEvent(new window.StorageEvent("storage", { key: "verda.v1" }));
  assert.match(text(window, ".stats"), /1 of 18/);
}
console.log("Pass removed words, damaged progress, blocked storage and two tabs");
