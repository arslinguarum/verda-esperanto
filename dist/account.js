// The optional account: its panel, its privacy notice and its status line.
import { createSync } from "./sync.js?v=mc7";
import { texts } from "./account-text.js?v=mc7";

const escape = (text) =>
  text.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);
const ready = (config) =>
  !!(config?.firebase?.apiKey && config.owner && config.contact);

export function createAccount({
  config,
  lang,
  app,
  validate,
  initial,
  click,
  showModal,
  load = () => import("./cloud.js?v=mc7"),
}) {
  // Nothing is shown, loaded or sent until the site owner sets up the service.
  if (!ready(config))
    return { summary: () => "", act() {}, changed() {} };
  const text = texts[lang];
  let status = "off",
    time = 0,
    cloud,
    loading,
    problem = "",
    busy = false,
    asking = false;
  const sync = createSync({
    app,
    validate,
    initial,
    onStatus(next, savedAt) {
      // "Gone" stays until the learner has seen it.
      if (status === "gone" && next === "off") return;
      status = next;
      time = savedAt;
      refresh();
    },
  });
  const button = (action, label, style = "outline") =>
    click("account:" + action, label, style);
  const user = () => (sync.linked() ? sync.user() : null);
  function line() {
    if (status === "gone") return text.gone;
    if (!sync.linked()) return text.local;
    if (!user()) return status === "pending" ? text.pending : text.connecting;
    if (status === "other") return text.otherShort;
    if (status === "saving") return text.saving;
    if (status === "pending") return text.pending;
    if (!time) return text.connecting;
    return (
      text.saved +
      " " +
      new Date(time).toLocaleTimeString(lang, { timeStyle: "short" })
    );
  }
  const notice = () =>
    `<details class="accountNotice"><summary>${text.privacy}</summary>${text
      .notice({ owner: escape(config.owner), contact: escape(config.contact) })
      .map(([title, body]) => `<h3>${title}</h3><p>${body}</p>`)
      .join("")}</details>`;
  function content() {
    const message = `<p class="accountStatus" role="status">${escape(problem || line())}</p>`;
    if (asking)
      return `<h2>${text.deleteTitle}</h2><p>${text.deleteBody}</p><p class="accountStatus" role="status">${escape(problem)}</p><div class="stack">${button("delete", text.deleteConfirm, "primary")}${button("open", text.cancel)}</div>`;
    if (sync.user() && status === "other")
      return `<h2>${text.otherTitle}</h2><p>${text.otherBody}</p><div class="stack">${click("download", text.download, "outline")}${button("replace", text.replace, "primary")}${button("leave", text.cancel)}</div>`;
    if (sync.linked())
      return `<h2>${text.title}</h2>${user() ? `<p>${text.signedIn} <b>${escape(user().email)}</b></p>` : ""}${message}<div class="stack">${button("sync", text.syncNow, "primary")}${button("signout", text.signOut)}<p class="muted">${text.signOutNote}</p>${button("ask", text.delete)}</div>${notice()}`;
    return `<h2>${text.title}</h2><p>${text.intro}</p><p>${text.join}</p><p>${text.short}</p>${notice()}${problem || status === "gone" ? message : ""}<div class="stack">${button("signin", text.signIn, "primary")}</div>`;
  }
  const open = () => document.querySelector("dialog[open] .account");
  function refresh() {
    for (const node of document.querySelectorAll(".accountLine"))
      node.textContent = line();
    const panel = open();
    if (!panel) return;
    const focused = panel.contains(document.activeElement)
      ? document.activeElement.dataset.action
      : null;
    const expanded = panel.querySelector("details")?.open;
    panel.innerHTML = content();
    for (const node of panel.querySelectorAll(".stack button"))
      node.disabled = busy;
    if (expanded && panel.querySelector("details"))
      panel.querySelector("details").open = true;
    if (focused)
      panel.querySelector(`[data-action="${focused}"]`)?.focus();
  }
  function connect() {
    return (loading ??= load().then(
      ({ connect }) => {
        cloud = connect(config, (next) => {
          // A session without a link was signed out here in another tab.
          if (next && !sync.linked()) return;
          sync.setUser(next);
        });
        sync.connect(cloud);
      },
      (error) => {
        loading = null;
        throw error;
      },
    ));
  }
  async function attempt(work) {
    if (busy) return;
    busy = true;
    problem = "";
    refresh();
    try {
      await work();
    } catch (error) {
      problem = /popup-closed|cancelled-popup/.test(error?.code)
        ? ""
        : error?.code === "auth/popup-blocked"
          ? text.blocked
          : error?.code === "auth/user-mismatch"
            ? text.mismatch
            : text.failed;
    }
    busy = false;
    refresh();
  }
  const actions = {
    open() {
      problem = "";
      asking = false;
      showModal(`<div class="account">${content()}</div>`);
      // Load ahead, because browsers block a popup that opens late.
      connect().catch(() => {
        problem = text.failed;
        refresh();
      });
    },
    signin: () =>
      attempt(async () => {
        if (!cloud) await connect();
        const { user } = await cloud.signIn();
        status = "off";
        await sync.link({ uid: user.uid, email: user.email ?? "" });
      }),
    sync: () =>
      attempt(async () => {
        await connect();
        // The session ended, for example after a password change.
        if (!sync.user()) return actions.renew();
        await sync.sync();
      }),
    async renew() {
      const { user } = await cloud.signIn();
      await sync.link({ uid: user.uid, email: user.email ?? "" });
    },
    signout: () =>
      attempt(async () => {
        if (!sync.user() || !(await sync.signOut())) problem = text.unsaved;
      }),
    replace: () => attempt(() => sync.takeOver()),
    leave: () => attempt(() => sync.leave()),
    ask() {
      asking = true;
      problem = "";
      refresh();
    },
    delete: () =>
      attempt(async () => {
        if (!sync.user()) await actions.renew();
        await sync.remove();
        asking = false;
        status = "off";
        problem = text.deleted;
      }),
  };
  if (sync.linked()) connect().catch(() => {
    status = "pending";
    refresh();
  });
  return {
    summary: () =>
      `<div class="accountSummary"><p class="accountLine">${line()}</p>${button("open", sync.linked() ? text.title : text.invite)}</div>`,
    act: (action) => actions[action]?.(),
    changed: sync.changed,
  };
}
