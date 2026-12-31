import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
const source = await readFile(new URL("../analytics.js", import.meta.url), "utf8");

/** Opens a page in a pretend browser and returns what it sent. */
function visit({ day = "2027-01-05", store = new Map(), host = "santhoshbalaji.cloud", page = "/about.html", referrer = "", nav = {}, blocked = false, search = "" } = {}) {
  const sent = [], on = {};
  class Day extends Date { constructor(...a) { super(...(a.length ? a : [`${day}T06:00:00Z`])); } }
  const window = { location: { hostname: host, search } };
  vm.runInNewContext(source, {
    window, URL, URLSearchParams, Date: Day, screen: { width: 390, height: 844 }, navigator: { language: "en-IN", ...nav },
    document: { referrer, visibilityState: "visible", addEventListener: (type, run) => { on[type] = run; }, querySelector: () => page && { href: `https://santhoshbalaji.cloud${page}` } },
    localStorage: { getItem: (k) => { if (blocked) throw new Error("blocked"); return store.get(k) ?? null; }, setItem: (k, v) => store.set(k, v) },
    fetch: (url, init) => { sent.push({ url, init, ...JSON.parse(init.body) }); return Promise.resolve(); },
  });
  return { sent, store, click: (href) => on.click?.({ target: { closest: () => (href ? { href } : null) } }) };
}

test("sends only what the privacy page names", () => {
  const { sent: [s] } = visit({ referrer: "https://www.google.com/search?q=my+name" });
  assert.equal(s.url, "https://stats.nammatn.in/api/send");
  assert.equal(s.init.credentials, "omit");
  assert.equal(s.init.referrerPolicy, "no-referrer");
  assert.deepEqual(s.payload, { website: "3844b12d-5282-4a8a-9987-3c5b1ebdf7ab", hostname: "santhoshbalaji.cloud", url: "/about.html", referrer: "https://www.google.com/", language: "en-IN", screen: "390x844", tag: "new" });
  assert.equal(visit({ referrer: "https://santhoshbalaji.cloud/" }).sent[0].payload.referrer, undefined);
  assert.equal(visit({ referrer: "android-app://com.google.android.gm/" }).sent[0].payload.referrer, undefined);
});

test("says new all through the first day, and back from another day on", () => {
  const { store } = visit();
  assert.deepEqual([...store], [["last-visit", "2027-01-05 new"]]);
  assert.equal(visit({ store }).sent[0].payload.tag, "new");
  assert.equal(visit({ store, day: "2027-02-01" }).sent[0].payload.tag, "back");
  assert.equal(visit({ store, day: "2027-02-01" }).sent[0].payload.tag, "back");
  assert.deepEqual([...store], [["last-visit", "2027-02-01 back"]]);
});

test("blocked storage still counts the visit", () => {
  const { sent } = visit({ blocked: true });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].payload.tag, undefined);
});

test("nothing is sent or kept after an opt-out, on other hosts, in automated browsers or without a page address", () => {
  for (const o of [{ nav: { globalPrivacyControl: true } }, { nav: { doNotTrack: "1" } }, { nav: { webdriver: true } }, { host: "localhost" }, { page: "" }]) {
    const { sent, store } = visit(o);
    assert.deepEqual([sent.length, store.size], [0, 0], JSON.stringify(o));
  }
});

test("passes on our own link labels and nothing else after the question mark", () => {
  const url = (search) => visit({ search }).sent[0].payload.url;
  assert.equal(url("?utm_source=youtube&utm_campaign=oriv-launch&email=a@b.c&fbclid=123"), "/about.html?utm_source=youtube&utm_campaign=oriv-launch");
  assert.equal(url("?utm_campaign=someone%40example.com"), "/about.html");
});

test("counts clicks to our projects and profiles, never the email link or other links", () => {
  const { sent, click } = visit();
  click("https://jurisfield.com/");
  assert.equal(sent[1].payload.name, "Open Jurisfield");
  assert.equal(sent[1].payload.referrer, undefined);
  for (const href of ["mailto:contact@santhoshbalaji.cloud", "https://santhoshbalaji.cloud/work-with-me.html", null]) click(href);
  assert.equal(sent.length, 2);
});
