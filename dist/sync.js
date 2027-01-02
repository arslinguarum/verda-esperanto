// Keeps this browser's progress and the learner's cloud copy the same.
// Progress always lives in the browser first, so studying never waits for this.
import { merge, same } from "./merge.js?v=mc8";

const metaKey = "verda.v1.sync";
const every = 120000,
  retry = 300000,
  limit = 25000;

// `app` reads, writes and replaces the browser's progress. See app.js.
export function createSync({ app, validate, initial, onStatus }) {
  let cloud,
    user = null,
    timer,
    running,
    unsent = false,
    lastTime = 0;
  const report = (name) => onStatus(name, lastTime);
  function readMeta() {
    try {
      const meta = JSON.parse(localStorage.getItem(metaKey));
      if (typeof meta?.uid !== "string") return null;
      const state = (x) => x && validate(x);
      return {
        uid: meta.uid,
        base: state(meta.base),
        sent: meta.sent && { id: meta.sent.id, state: state(meta.sent.state) },
      };
    } catch {
      return null;
    }
  }
  const writeMeta = (meta) =>
    localStorage.setItem(metaKey, JSON.stringify(meta));
  const clearMeta = () => localStorage.removeItem(metaKey);
  // One tab at a time, or both would merge from the same base.
  const alone = (work) =>
    navigator.locks
      ? navigator.locks.request("verda.sync", work)
      : Promise.resolve().then(work);

  async function exchange() {
    const meta = readMeta();
    // Another tab signed out. Its progress must not come back here.
    if (!user || !meta) return "off";
    if (meta.uid !== user.uid) return "other";
    const { uid } = meta;
    const start = app.read();
    let merged,
      expired = false;
    const work = cloud.exchange(uid, (doc) => {
      if (expired) throw Error("Timed out");
      // The account was deleted on another device. Don't create it again.
      if (!doc && meta.base) throw Object.assign(Error(), { gone: true });
      let base = meta.base,
        remote = null;
      merged = start;
      if (doc) {
        remote = validate(JSON.parse(doc.progress));
        // The last write arrived, although its confirmation never did.
        if (meta.sent && meta.sent.id === doc.id) base = meta.sent.state;
        merged = merge(base, start, remote, initial());
        if (same(merged, remote)) return null;
      }
      const id = crypto.randomUUID();
      writeMeta({ uid, base, sent: { id, state: merged } });
      return { id, progress: JSON.stringify(merged) };
    });
    let clock;
    await Promise.race([
      work,
      new Promise((_, reject) => {
        clock = setTimeout(() => {
          expired = true;
          reject(Error("Timed out"));
        }, limit);
      }),
    ]).finally(() => clearTimeout(clock));
    if (readMeta()?.uid !== uid) return "off";
    // Keep whatever was studied while the request was on its way.
    const now = app.read();
    const next = merge(start, now, merged, initial());
    if (!same(next, now)) app.write(next);
    writeMeta({ uid, base: merged });
    unsent = !same(next, merged);
    return "saved";
  }
  function sync() {
    clearTimeout(timer);
    timer = null;
    if (!user) return Promise.resolve("off");
    return (running ??= (async () => {
      report("saving");
      let result;
      try {
        result = await alone(exchange);
        if (result === "saved") lastTime = Date.now();
      } catch (error) {
        if (error.gone) {
          clearMeta();
          await cloud.signOut();
          result = "gone";
        } else {
          result = "pending";
          unsent = true;
          plan(retry);
        }
      }
      running = null;
      report(result);
      if (result === "saved" && unsent) plan(every);
      return result;
    })());
  }
  function plan(delay) {
    timer ??= setTimeout(sync, delay);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden ? unsent : Date.now() - lastTime > 60000) sync();
  });
  window.addEventListener("online", () => sync());
  return {
    linked: () => readMeta() !== null,
    connect: (service) => (cloud = service),
    user: () => user,
    // Called with null after signing out, here or in another tab.
    setUser(next) {
      user = next;
      if (!user) {
        clearTimeout(timer);
        timer = null;
        report("off");
        return;
      }
      sync();
    },
    // Only an explicit sign-in links this browser's progress to an account.
    async link(next) {
      if (running) await running;
      user = next;
      if (!readMeta()) writeMeta({ uid: user.uid, base: null });
      return sync();
    },
    changed() {
      if (!user) return;
      unsent = true;
      plan(every);
    },
    sync,
    // This browser holds another account's progress. Start from the cloud copy.
    async takeOver() {
      await alone(() => {
        app.replace(initial());
        writeMeta({ uid: user.uid, base: null });
      });
      return sync();
    },
    // Leave nothing behind for the next person, but only once it is all saved.
    async signOut() {
      if (running) await running;
      const result = await sync();
      if (result !== "saved" && result !== "gone") return false;
      if (result === "saved") {
        await alone(clearMeta);
        await cloud.signOut();
        app.replace(initial());
      }
      return true;
    },
    // Signs out of an account that was never linked to this browser.
    leave: () => cloud.signOut(),
    async remove() {
      if (running) await running;
      await cloud.remove();
      clearMeta();
    },
  };
}
