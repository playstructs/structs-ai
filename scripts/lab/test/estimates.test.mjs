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
    export { alarm, el, jobCard, jobNow, renderSystem, situation, closes };
    export { INSTRUMENTS } from "./docs/instruments.js";
    export { renderIndustry } from "./boards/industry.js";
    export { S } from "./state.js";
    export function manual(jobs) { AUTO_ON = false; JOBS = jobs; S.jobs = Promise.resolve(jobs); }
  ` },
  bundle: true, platform: "node", format: "esm", target: "es2022", outfile, external: ["*signer.js", "ws"],
  plugins: [{ name: "snapshot", setup(b) {
    b.onLoad({ filter: /src\/state\.js$/ }, ({ path }) => ({ contents: readFileSync(path, "utf8") + "\nS = {};" }));
  } }],
});
const { alarm, el, jobCard, jobNow, renderSystem, situation, closes, INSTRUMENTS, renderIndustry, S, manual } = await import(pathToFileURL(outfile));
const all = (n) => [n, ...n.kids.flatMap(all)];

test("System reports the binary rate across all Lab workers", async () => {
  const body = el("main");
  await renderSystem(body);
  assert.match(body.textContent, /2 threads · 1,000,000 hashes\/s/);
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
  await INSTRUMENTS.production[1](body, { h: el });
  const measure = all(body).find((n) => n.tag === "button" && n.textContent === "Measure one core here");
  await measure.l.click[0]();
  assert.deepEqual(requests, [{ challenge: "00".repeat(32), limit: 0n, start: 0, stride: 1 }]);
  assert.equal(stopped, 1);
  assert.match(body.textContent, /40 min of work/); // two 600M steps on one 500k/s core

  net.on("/structs/struct_type", { StructType: [{ id: "18", type: "Test", buildDifficulty: "1000" }] });
  await INSTRUMENTS.work[1](body, { h: el });
  const sample = () => all(body).find((n) => n.tag === "button" && n.textContent === "One core here: 500 thousand");
  assert.equal(sample().getAttribute("aria-pressed"), "false");
  await sample().l.click[0]();
  assert.equal(sample().getAttribute("aria-pressed"), "true");
  assert.equal(requests.length, 1, "selecting a saved measurement must not launch another worker");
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
