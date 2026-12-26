// Render the Lab with two workers and different cached rates for text and binary proofs.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { net } from "./browser/env.js";

Object.defineProperty(navigator, "hardwareConcurrency", { value: 3 });
localStorage.setItem("structs-lab-rate-v1", "5000000");
localStorage.setItem("structs-lab-rate-v2", "500000");
const src = fileURLToPath(new URL("../src/", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "lab-estimates-")), outfile = join(dir, "views.mjs");
after(() => rmSync(dir, { recursive: true, force: true }));
// Run the actual views without starting the guest account or the network poller.
const main = readFileSync(join(src, "main.js"), "utf8").replace(/^boot\(\);$/m, "").replace(/^checkNetwork\(\);.*$/m, "");
await build({
  stdin: { resolveDir: src, contents: main + `
    export { alarm, el, jobCard, jobNow, renderSystem, situation, closes, redraw, follow, saveAccount };
    export { INSTRUMENTS } from "./docs/instruments.js";
    export { mount } from "./docs/tools.js";
    export { raidIn } from "./engine.js";
    export { renderIndustry } from "./boards/industry.js";
    export { S } from "./state.js";
    export function manual(jobs) { AUTO_ON = false; JOBS = jobs; S.jobs = Promise.resolve(jobs); }
  ` },
  bundle: true, platform: "node", format: "esm", target: "es2022", outfile, external: ["*signer.js", "ws"],
  plugins: [{ name: "snapshot", setup(b) {
    // Simulate a confirmed submission and a new chain snapshot. Rendering and refresh decisions stay real.
    b.onLoad({ filter: /src\/state\.js$/ }, ({ path }) => ({ contents: readFileSync(path, "utf8") + "\nS = {}; reread = () => globalThis.nextSnapshot(S);" }));
    b.onLoad({ filter: /src\/engine\.js$/ }, ({ path }) => ({ contents: readFileSync(path, "utf8") + "\nrunJob = async () => { globalThis.submissions++; return { code: 0, stage: 'block', height: '2000', txhash: 'AB12' }; };" }));
  } }],
});
const { alarm, el, jobCard, jobNow, renderSystem, situation, closes, INSTRUMENTS, renderIndustry, S, manual, redraw, follow, saveAccount, mount, raidIn } = await import(pathToFileURL(outfile));
const all = (n) => [n, ...n.kids.flatMap(all)];

test("System reports the binary rate across all Lab workers", async () => {
  const body = el("main");
  await renderSystem(body);
  assert.match(body.textContent, /2 threads · 1,000,000 hashes\/s/);
  assert.match(body.textContent, /fallback estimate/);
});

test("the production and work planners share one binary measurement from one core", async () => {
  const requests = [];
  let stopped = 0;
  globalThis.Worker = class {
    postMessage(data) {
      requests.push(data);
      this.onmessage({ data: { type: "progress", tried: 250000, ms: 500 } });
    }
    terminate() { stopped++; }
  };
  const body = el("main");
  const dispose = await INSTRUMENTS.production[1](body, { h: el });
  const measure = all(body).find((n) => n.tag === "button" && n.textContent === "Measure one core here");
  await measure.l.click[0]();
  assert.deepEqual(requests, [{ challenge: "00".repeat(32), limit: 0n, start: 0, stride: 1 }]);
  assert.equal(stopped, 1);
  dispose();
  assert.match(body.textContent, /20 min of hashing on average/); // one 600M step on a 500k/s core
  const picker = all(body).find((n) => n.getAttribute?.("data-k") === "production-day");
  picker.l.change[0]({ target: { value: "2" } });
  assert.match(body.textContent, /40 min of hashing on average/);

  net.on("/structs/struct_type", { StructType: [{ id: "18", type: "Test", buildDifficulty: "10" }] });
  await INSTRUMENTS.work[1](body, { h: el });
  assert.match(body.textContent, /Mean hashing time/);
  assert.match(body.textContent, /Ready to submit/);
  assert.match(body.textContent, /inclusion in a later block/);
  assert.match(body.textContent, /fallback estimate/);
  assert.match(body.textContent, /struct-build-compute -D 5 /);
  const sample = () => all(body).find((n) => n.tag === "button" && n.textContent === "One core here: 500 thousand");
  assert.equal(sample().getAttribute("aria-pressed"), "false");
  await sample().l.click[0]();
  assert.equal(sample().getAttribute("aria-pressed"), "true");
  assert.equal(requests.length, 1, "selecting a saved measurement must not launch another worker");
});

test("the production calendar advances at midnight and budgets only the selected day's proofs", async (t) => {
  let now = Date.UTC(2026, 11, 25, 23, 59, 30), tick;
  t.mock.method(Date, "now", () => now);
  t.mock.method(globalThis, "setInterval", (fn) => { tick = fn; });
  const body = el("main");
  const get = (key) => all(body).find((n) => n.getAttribute?.("data-k") === key);
  await INSTRUMENTS.production[1](body, { h: el });
  assert.match(body.textContent, /30 s left today/);
  assert.match(body.textContent, /no longer fit today/);
  assert.match(body.textContent, /10 min of hashing on average/);
  get("day0").fire("click");
  assert.match(body.textContent, /No proofs scheduled/);
  get("day0").fire("click");
  now += 60000;
  tick();
  assert.match(get("day0").getAttribute("aria-label"), /26 December/);
  assert.match(body.textContent, /Start by 23:20 UTC/);
  assert.match(body.textContent, /95% chance/);
  const picker = get("production-day");
  picker.l.change[0]({ target: { value: "1" } }); // day three of the original example
  assert.match(body.textContent, /20 min of hashing on average/);
  assert.match(body.textContent, /Start by 23:02 UTC/);
  now += 86400000;
  tick();
  assert.equal(get("production-day"), picker);
  assert.match(body.textContent, /20 min of hashing on average/);
  assert.match(body.textContent, /left today/);
});

test("daily warnings use exact job work, three mean search times and a 15 minute floor", (t) => {
  t.mock.method(Date, "now", () => 0);
  const tone = (work, seconds) => closes({ work, ends: seconds * 1000 }).tone;
  assert.equal(tone(600e6, 1800), "warn");
  assert.equal(tone(600e6, 1799), "bad");
  assert.equal(tone(60e6, 900), "warn");
  assert.equal(tone(60e6, 899), "bad");
  assert.equal(tone(600e6, 6 * 3600), "");
});

test("Home, Industry, the status strip and Hashing agree as each deadline approaches", async (t) => {
  const ticks = [];
  let now = Date.UTC(2026, 11, 25, 23, 29);
  t.mock.method(Date, "now", () => now);
  t.mock.method(globalThis, "setInterval", (fn) => ticks.push(fn));
  t.mock.method(N.prototype, "querySelector", function (tag) { return all(this).find((n) => n.tag === tag); });
  const jobs = ["mine", "refine"].map((kind, i) => ({
    kind, id: "5-" + (i + 1), v: 2, start: 100, type: { id: String(14 + i) },
    day: { work: i ? 600e6 : 60e6, ends: now + 31 * 60000, step: 2, done: 1, of: i ? 6 : 3, on: true },
  }));
  Object.assign(S, {
    account: { playerId: "1-1" }, at: now, height: 101, daily: true, workReady: true, types: {},
    effectivePower: { margin: 100, charge: 3 }, player: { Player: { planetId: "2-1" }, gridAttributes: { ore: 1 } },
    planet: { Planet: { id: "2-1" }, gridAttributes: { ore: 10 } }, fleet: { Fleet: { locationId: "2-1", commandStruct: "5-3" } },
    structs: [...jobs, { id: "5-3", type: { id: "1" } }].map(({ id, type }) => ({
      Struct: { id, owner: "1-1", type: type.id }, structAttributes: { isBuilt: true, isOnline: true },
    })),
  });
  manual(jobs);
  assert.deepEqual(jobs.map((j) => jobNow(j, S.height).expect), [60, 600]);
  const home = situation(jobs, {}), industry = el("main"), cards = el("main", {}, jobs.map((j) => jobCard(j, now, 20)));
  await renderIndustry(industry);
  const notes = (view) => all(view).filter((n) => n.tag === "small" && n.textContent.startsWith("Closes in"));
  for (const view of [home, industry, cards]) assert.deepEqual(notes(view).map((n) => n.className), ["warn", "warn"]);
  assert.equal(alarm().tone, "warn");
  now += 11 * 60000;
  ticks.forEach((tick) => tick());
  for (const view of [home, industry, cards]) {
    assert.deepEqual(notes(view).map((n) => n.className), ["warn", "bad"]);
    assert.match(notes(view)[1].textContent, /20 min/);
  }
  assert.equal(alarm().tone, "bad");
  const blocked = { ...jobs[1], blocked: "Waiting for ore" };
  assert.equal(notes(jobCard(blocked, now, 20))[0].className, "bad", "a blocked streak is still at risk");
  assert.equal(notes(jobCard({ ...blocked, day: { ...blocked.day, done: 0 } }, now, 20)).length, 0);
  S.effectivePower.margin = -1;
  const offline = jobCard(jobs[1], now, 20);
  ticks.forEach((tick) => tick());
  assert.match(offline.textContent, /It waits until you are online/);
  assert.equal(notes(offline).length, 0);
  S.effectivePower.margin = 100;
  jobs[1].day.solved = true;
  assert.equal(alarm().tone, "warn");
  assert.equal(notes(jobCard(jobs[1], jobs[1].day.ends, 20)).length, 0);
});

// The same mounted board is redrawn by both the receipt handler and the regular snapshot poll.
function hashingView(t, jobs, at) {
  let now = at;
  const ticks = [], root = el("main");
  document.querySelectorAll = () => [];
  globalThis.submissions = 0;
  t.mock.method(Date, "now", () => now);
  t.mock.method(globalThis, "setInterval", (fn) => ticks.push(fn));
  t.mock.method(document, "querySelector", (s) => s === "#lab-main" ? root : null);
  t.mock.method(N.prototype, "querySelector", function (tag) { return all(this).find((n) => n.tag === tag); });
  Object.assign(S, { account: { playerId: "1-1" }, player: {}, structs: [], planet: null, fleet: null, at, height: 1999,
    daily: true, workReady: true, effectivePower: { margin: 500000, charge: 3 } });
  saveAccount(S.account);
  location.hash = "#hashing";
  manual(jobs);
  return {
    root, get: (tag, text) => all(root).find((n) => n.tag === tag && (text == null || n.textContent === text)),
    advance(ms) { now += ms; S.at = now; ticks.forEach((tick) => tick()); },
  };
}

test("an accepted manual step keeps its receipt, drops its action and opens the next day's job", async (t) => {
  const at = Date.UTC(2026, 11, 25, 23, 40), ends = at + 20 * 60000;
  const mine = { v: 2, kind: "mine", start: 1998, id: "5-100", type: { id: "14", type: "Ore Extractor" },
    day: { work: 600e6, step: 2, of: 3, done: 1, solved: false, ends, on: true } };
  const { root, get, advance } = hashingView(t, [mine], at);
  // A message in another card must not freeze this card at midnight.
  root.querySelector = (selector) => selector === ".result:not(:empty)" ? el("div", {}, "Check this job") : null;
  globalThis.nextSnapshot = (snapshot) => {
    snapshot.height++;
    snapshot.jobs = Promise.resolve([{ ...mine, day: { ...mine.day, solved: true, done: 2 } }]);
  };
  await redraw();
  assert.match(root.textContent, /Closes in/);
  const submit = get("button", "Do today's step");
  await submit.l.click[0]({ currentTarget: { parentNode: el("div") } });
  advance(60000);
  assert.match(root.textContent, /Accepted in block 2,000/);
  assert.match(root.textContent, /Step 2 of 3 is done/);
  assert.doesNotMatch(root.textContent, /Do today's step|Closes in/);
  advance(20 * 60000);
  assert.match(root.textContent, /Waiting for the next production window/);
  manual([{ ...mine, day: { ...mine.day, step: 3, done: 2, ends: ends + 86400000 } }]);
  await follow();
  assert.ok(get("button", "Do today's step"));
  assert.match(root.textContent, /Step 3 of 3/);
  assert.match(root.textContent, /Accepted in block 2,000/);
  assert.doesNotMatch(root.textContent, /Waiting for the next production window/);
});

test("manual bits drive the countdown and the copied CLI uses a stated safe multiple of four", async (t) => {
  const bunker = { v: 2, kind: "build", id: "5-200", start: 0, range: 3600, type: { id: "18", type: "Ore Bunker" } };
  const { root, get } = hashingView(t, [bunker], Date.UTC(2026, 11, 26));
  S.height = 2100; bunker.start = 50; // age 2050 meets the default 22 bits, but not 12
  await redraw();
  assert.match(root.textContent, /-D 5 /);
  assert.match(root.textContent, /CLI accepts multiples of four/);
  assert.ok(get("button", "Hash and submit"));
  const change = async (value) => { const input = get("input"); input.value = String(value); await input.onchange(); };
  await change(12);
  assert.match(root.textContent, /-D 3 /);
  assert.doesNotMatch(root.textContent, /CLI accepts multiples of four/);
  assert.ok(get("button", "Wait, then hash and submit"));
  assert.match(root.textContent, /18 min 09 s/); // (2776 - 2050) blocks at 1.5s
  await change(3);
  assert.equal(get("input").value, "3");
  const first = get("button", "Wait, then hash and submit");
  await first.l.click[0]({ currentTarget: { parentNode: el("div") } });
  assert.equal(globalThis.submissions, 0, "blurring an invalid input and clicking Hash must not start a job");
  assert.match(root.textContent, /whole number of bits/);
  await change(31);
  assert.match(root.textContent, /-D 7 /);
  assert.match(root.textContent, /28 bits or less/);
  assert.ok(get("button", "Hash and submit"));
});

test("scouting distinguishes an exposed planet, a cleared clock and an inherited raid opening", async () => {
  const host = el("div");
  host.dataset.tool = "gate";
  S.height = 200;
  S.daily = true;
  S.player = { Player: { planetId: "2-5" }, gridAttributes: { ore: 3 } };
  S.fleet = null;
  S.planet = { Planet: { id: "2-5" }, planetAttributes: { planetaryShield: "25", blockStartRaid: "0" } };
  let refresh;
  await mount(host, { h: el, onChange: (fn) => { refresh = fn; }, snap: () => S });
  assert.match(host.textContent, /Exposed with no visitor/);
  assert.equal(raidIn(S, true), null);
  S.planet.Planet.locationListStart = "9-42";
  refresh();
  assert.match(host.textContent, /Check raid-work for 9-42/);
  assert.equal(raidIn(S, true), null);
  S.planet.planetAttributes.blockStartRaid = "190";
  assert.equal(raidIn(S, true), 12);
  S.planet.Planet.locationListStart = "9-43";
  S.height += 8;
  assert.equal(raidIn(S, true), 0);
  assert.equal(raidIn(S, false), null);
});
