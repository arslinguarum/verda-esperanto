import { timing } from "./timing.js?v=mc2";
export function lineAt(lesson, seconds) {
  return timing[lesson].findLastIndex((start) => start <= seconds);
}
export function createPlayer(onError) {
  const audio = new Audio();
  let active = null,
    frame,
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
    if (active && passage !== undefined) sync();
  };
  function play(id, btn, speed = 1, line) {
    const toggling = active === btn;
    stop();
    if (toggling) return;
    active = btn;
    const session = version;
    passage = id.startsWith("lesson") ? Number(id.slice(6)) : undefined;
    clip = line;
    active.classList.add("playing");
    active.setAttribute("aria-pressed", "true");
    audio.src = "audio/" + encodeURIComponent(id) + ".mp3?v=mc2";
    audio.playbackRate = speed;
    if (line !== undefined) audio.currentTime = timing[passage][line];
    audio
      .play()
      .then(() => {
        if (session === version) sync();
      })
      .catch(() => {
        if (session === version) {
          stop();
          onError();
        }
      });
  }
  return {
    play,
    stop,
    speed(value) {
      if (passage !== undefined) audio.playbackRate = value;
    },
  };
}
