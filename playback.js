import { timing } from "./timing.js?v=mc4";
export function lineAt(lesson, seconds) {
  return timing[lesson].findLastIndex((start) => start <= seconds);
}
export function createPlayer(onError) {
  const audio = new Audio();
  let active = null,
    frame,
    cachedId,
    cachedURL,
    pending,
    passage,
    clip,
    version = 0;
  function highlight(n) {
    const row = document.querySelector('[data-row="' + n + '"]');
    const old = document.querySelector(".speaking");
    if (row === old) return;
    old?.classList.remove("speaking");
    row?.classList.add("speaking");
  }
  function stop() {
    version++;
    cancelAnimationFrame(frame);
    pending?.abort();
    pending = undefined;
    audio.pause();
    active?.classList.remove("playing");
    active?.setAttribute("aria-pressed", "false");
    active = null;
    highlight(-1);
  }
  function sync() {
    if (passage === undefined || !active) return;
    const n = lineAt(passage, audio.currentTime);
    if (clip !== undefined && n > clip) {
      stop();
      return;
    }
    highlight(n);
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(sync);
  }
  audio.onended = stop;
  audio.ontimeupdate = () => {
    if (active && !audio.paused && !audio.seeking && passage !== undefined) sync();
  };
  async function play(id, btn, speed = 1, line) {
    const toggling = active === btn;
    stop();
    if (toggling) return;
    active = btn;
    const session = version;
    passage = id.startsWith("lesson") ? Number(id.slice(6)) : undefined;
    clip = line;
    active.classList.add("playing");
    active.setAttribute("aria-pressed", "true");
    const src = "audio/" + encodeURIComponent(id) + ".mp3?v=mc4";
    try {
      // A server without byte ranges may silently seek to zero on first play.
      // Keep just the most recent passage in a seekable local blob.
      if (line > 0 && cachedId !== id) {
        pending = new AbortController();
        const response = await fetch(src, { signal: pending.signal });
        if (!response.ok) throw Error("Audio unavailable");
        const blob = await response.blob();
        if (session !== version) return;
        pending = undefined;
        if (cachedURL) URL.revokeObjectURL(cachedURL);
        cachedURL = URL.createObjectURL(blob);
        cachedId = id;
      }
      audio.src = cachedId === id ? cachedURL : src;
      audio.playbackRate = speed;
      if (line !== undefined) audio.currentTime = timing[passage][line];
      await audio.play();
      if (session === version) sync();
    } catch {
      if (session === version) {
        stop();
        onError();
      }
    }
  }
  return {
    play,
    stop,
    speed(value) {
      if (passage !== undefined) audio.playbackRate = value;
    },
  };
}
