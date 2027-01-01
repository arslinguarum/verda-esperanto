import test from "node:test";
import assert from "node:assert/strict";
import { merge, same } from "./dist/merge.js";
import { validateState } from "./dist/backup.js";
import { initialState, newCard, schedule, day } from "./dist/study.js";
import { texts } from "./dist/account-text.js";

const fresh = (now = 1e12) => {
  const s = initialState();
  for (const w of Object.keys(s.cards)) s.cards[w] = newCard(now);
  return validateState(s);
};
const initial = fresh();
const edit = (state, change) => {
  const next = structuredClone(state);
  change(next);
  return validateState(next);
};
const join = (base, a, b) => merge(base, a, b, initial);

test("the first sync adds both sides up", () => {
  const phone = edit(fresh(1e12 + 5), (s) => {
    s.done = [0, 1];
    s.activity = { "2027-1-1": 300 };
    s.cards.lago = { due: 2 * day, interval: day, ease: 2.5, reviews: 2 };
    s.goal = 20;
  });
  const laptop = edit(fresh(), (s) => {
    s.done = [1, 2];
    s.activity = { "2027-1-1": 200, "2026-12-31": 60 };
    s.known = ["tri"];
    s.cards.mondo = schedule(s.cards.mondo, "Good", 1e12);
  });
  const all = join(null, laptop, phone);
  assert.deepEqual(all.done, [0, 1, 2]);
  assert.deepEqual(all.activity, { "2027-1-1": 300, "2026-12-31": 60 });
  assert.equal(all.cards.lago.reviews, 2);
  assert.equal(all.cards.mondo.reviews, 1);
  assert.deepEqual(all.known, ["tri"]);
  assert.equal(all.goal, 20);
  validateState(structuredClone(all));
});
test("a new device doesn’t bring back removed starter words", () => {
  const cloud = edit(fresh(), (s) => {
    delete s.cards.mondo;
    delete s.cards.amiko;
    s.known = ["amiko"];
  });
  for (const all of [join(null, fresh(2e12), cloud), join(null, cloud, fresh(2e12))]) {
    assert.ok(!all.cards.mondo && !all.cards.amiko);
    assert.deepEqual(all.known, ["amiko"]);
  }
});
test("separate study on two devices adds up without duplicates", () => {
  const base = edit(fresh(), (s) => {
    s.activity = { "2027-1-1": 100 };
    s.cards.lago = { due: 1e12 + day, interval: day, ease: 2.5, reviews: 3 };
  });
  const study = (now, seconds, rating) =>
    edit(base, (s) => {
      s.activity["2027-1-1"] += seconds;
      s.cards.lago = schedule(s.cards.lago, rating, now);
    });
  const a = study(1e12 + day, 50, "Good"),
    b = study(1e12 + day + 9000, 70, "Again");
  const all = join(base, a, b);
  assert.equal(all.activity["2027-1-1"], 220);
  assert.equal(all.cards.lago.reviews, 5);
  assert.equal(all.cards.lago.due, b.cards.lago.due);
  // Syncing again changes nothing, and the order doesn’t matter.
  assert.ok(same(join(all, all, all), all));
  assert.ok(same(join(base, b, a), all));
  assert.ok(same(join(base, base, a), a) && same(join(base, a, base), a));
});
test("removals travel, but never erase newer study", () => {
  const base = edit(fresh(), (s) => {
    s.cards.lago = { due: 1, interval: 0, ease: 2.5, reviews: 0 };
    s.contexts.lago = [0, 1];
  });
  const removed = edit(base, (s) => {
    delete s.cards.lago;
    delete s.contexts.lago;
  });
  const studied = edit(base, (s) => {
    s.cards.lago = schedule(s.cards.lago, "Good", 1e12);
  });
  assert.ok(!join(base, removed, base).cards.lago);
  assert.ok(!join(base, base, removed).contexts.lago);
  assert.equal(join(base, removed, studied).cards.lago.reviews, 1);
});
test("a finished lesson isn’t reopened by an older exercise step", () => {
  const base = edit(fresh(), (s) => (s.steps = { 0: 1 }));
  const finished = edit(base, (s) => {
    s.steps = {};
    s.done = [0];
  });
  const halfway = edit(base, (s) => (s.steps = { 0: 2 }));
  for (const from of [base, null]) {
    const all = join(from, halfway, finished);
    assert.deepEqual([all.done, all.steps], [[0], {}]);
  }
});

// Two browsers and one cloud document. Pending syncs don’t keep Node running.
const { setTimeout: wait } = globalThis;
globalThis.setTimeout = (...args) => wait(...args).unref();
globalThis.document = { addEventListener() {} };
globalThis.window = { addEventListener() {} };
const { createSync } = await import("./dist/sync.js");
function cloudOf() {
  const docs = {};
  const service = {
    docs,
    writes: 0,
    during: null,
    fail: null,
    async exchange(uid, update) {
      if (service.fail === "offline") throw Error("offline");
      const next = update(docs[uid] ?? null);
      if (next) {
        docs[uid] = next;
        service.writes++;
      }
      service.during?.();
      if (service.fail === "lost reply") throw Error("lost reply");
    },
    async signOut() {},
  };
  return service;
}
function browser(cloud, state = fresh()) {
  const storage = new Map();
  const device = { state, status: "" };
  const here = () => {
    globalThis.localStorage = {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, v),
      removeItem: (k) => storage.delete(k),
    };
  };
  const sync = createSync({
    app: {
      read: () => validateState(structuredClone(device.state)),
      write: (next) => (device.state = validateState(structuredClone(next))),
      replace: (next) => (device.state = structuredClone(next)),
    },
    validate: validateState,
    initial: () => fresh(),
    onStatus: (name) => (device.status = name),
  });
  sync.connect(cloud);
  const wrap = (name) => (...args) => (here(), sync[name](...args));
  for (const name of ["link", "sync", "signOut", "takeOver", "setUser"])
    device[name] = wrap(name);
  return device;
}
const ana = { uid: "ana", email: "" },
  beto = { uid: "beto", email: "" };
const study = (device, seconds, lesson) => {
  device.state.activity["2027-1-1"] =
    (device.state.activity["2027-1-1"] ?? 0) + seconds;
  if (lesson !== undefined) device.state.done.push(lesson);
};
test("two browsers converge, and idle syncs don’t write", async () => {
  const cloud = cloudOf(),
    a = browser(cloud),
    b = browser(cloud);
  study(a, 10, 0);
  await a.link(ana);
  await b.link(ana);
  study(a, 10, 1);
  study(b, 5, 2);
  await a.sync();
  await b.sync();
  await a.sync();
  assert.ok(same(a.state, b.state));
  assert.deepEqual(a.state.done, [0, 1, 2]);
  assert.equal(a.state.activity["2027-1-1"], 25);
  const { writes } = cloud;
  await a.sync();
  await b.sync();
  assert.equal(cloud.writes, writes);
});
test("a lost reply doesn’t count study time twice", async () => {
  const cloud = cloudOf(),
    a = browser(cloud);
  await a.link(ana);
  study(a, 30);
  cloud.fail = "lost reply";
  await a.sync();
  assert.equal(a.status, "pending");
  cloud.fail = null;
  study(a, 5);
  await a.sync();
  assert.equal(a.state.activity["2027-1-1"], 35);
  assert.equal(JSON.parse(cloud.docs.ana.progress).activity["2027-1-1"], 35);
});
test("study during a request is kept", async () => {
  const cloud = cloudOf(),
    a = browser(cloud);
  cloud.during = () => study(a, 7, 3);
  await a.link(ana);
  cloud.during = null;
  assert.deepEqual(a.state.done, [3]);
  await a.sync();
  assert.deepEqual(JSON.parse(cloud.docs.ana.progress).done, [3]);
});
test("accounts sharing a browser never mix", async () => {
  const cloud = cloudOf(),
    a = browser(cloud);
  study(a, 60, 4);
  await a.link(ana);
  await a.link(beto);
  assert.equal(a.status, "other");
  assert.equal(cloud.docs.beto, undefined);
  await a.takeOver();
  assert.deepEqual(a.state.done, []);
  assert.deepEqual(JSON.parse(cloud.docs.beto.progress).done, []);
  assert.deepEqual(JSON.parse(cloud.docs.ana.progress).done, [4]);
});
test("signing out clears this browser only after saving", async () => {
  const cloud = cloudOf(),
    a = browser(cloud);
  await a.link(ana);
  study(a, 60, 5);
  cloud.fail = "offline";
  assert.equal(await a.signOut(), false);
  assert.deepEqual(a.state.done, [5]);
  cloud.fail = null;
  assert.equal(await a.signOut(), true);
  assert.deepEqual(a.state.done, []);
  assert.deepEqual(JSON.parse(cloud.docs.ana.progress).done, [5]);
});
test("an account deleted elsewhere isn’t created again", async () => {
  const cloud = cloudOf(),
    a = browser(cloud);
  study(a, 60, 6);
  await a.link(ana);
  delete cloud.docs.ana;
  study(a, 5);
  await a.sync();
  assert.equal(a.status, "gone");
  assert.equal(cloud.docs.ana, undefined);
  assert.deepEqual(a.state.done, [6]);
});
test("unreadable cloud progress is never overwritten", async () => {
  const cloud = cloudOf(),
    a = browser(cloud);
  cloud.docs.ana = { id: "x", progress: '{"done":[99]}' };
  await a.link(ana);
  assert.equal(a.status, "pending");
  assert.equal(cloud.docs.ana.id, "x");
});
test("account text is complete in every language", () => {
  const shape = (x) => Object.keys(x).sort();
  const data = { owner: "Owner", contact: "contact" };
  for (const [code, x] of Object.entries(texts)) {
    assert.deepEqual(shape(x), shape(texts.en), code);
    const notice = x.notice(data);
    assert.equal(notice.length, texts.en.notice(data).length);
    assert.match(notice.flat().join(" "), /Owner.*contact/);
  }
});
