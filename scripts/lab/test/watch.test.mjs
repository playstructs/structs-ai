// M7: L4's replay steps, L14's fallbacks and L3's consent gate.
// - The replay steps through recorded events only, in the planet's order, with the board's
//   words ("countered anyway", "destroyed, so no counter", "raided · took 1 ore"); future
//   events stay hidden; Back is dashed at the start, Play at the end, where Next reads
//   Replay from start.
// - Standings never show a figure Guild Stack did not give: no answer, no complete count and
//   no contest each say so; a running contest shows its own numbers, provisional.
// - No key is made, nothing signed or sent, unless the answer is yes; a browser that already
//   holds a key is never asked.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { raidWindow, replaySteps, replayAt, summaryOf, detailOf, proofText } from "../src/chain/replay.js";
import { standingsView, guildSectors } from "../src/chain/standings.js";
import { consentGate, nameProblem, signupGuilds } from "../src/chain/consent.js";

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), "../src");
const RAIDER = "1-9", DEFENDER = "1-5", FLEET = "9-9";
// REST rows carry detail as a JSON string; seq is the planet's own counter.
const row = (seq, category, detail, block = 100 + seq) => ({ seq: String(seq), block_height: String(block), time: `2026-12-01T00:00:${String(seq).padStart(2, "0")}.000001Z`, planet_id: "2-7", category, detail: JSON.stringify(detail) });
const shot = (att, tgt, s) => ({ attackerPlayerId: att, attackerStructId: att === RAIDER ? "5-90" : "5-50", eventAttackShotDetail: [{ targetPlayerId: tgt, targetStructId: tgt === RAIDER ? "5-90" : "5-50", ...s }] });
// L4 2a's six steps, as the chain would record them.
const ROWS = [
  row(1, "raid_status", { status: "attackerRetreated", fleet_id: FLEET }), // an earlier raid by the same fleet
  row(2, "struct_health", { struct_id: "5-50" }),
  row(3, "raid_status", { status: "initiated", fleet_id: FLEET }),
  row(4, "struct_attack", shot(DEFENDER, RAIDER, { damage: "1", damageDealt: "1", targetCountered: true, targetCounteredDamage: "1" })),
  row(5, "struct_attack", shot(DEFENDER, RAIDER, { evaded: true, evadedCause: "defensiveManeuver", targetCountered: true, targetCounteredDamage: "1" })),
  row(6, "struct_attack", shot(RAIDER, DEFENDER, { damage: "1", damageDealt: "1", targetDestroyed: true })),
  row(7, "struct_block_ore_mine_start", {}),
  row(8, "raid_status", { status: "raidSuccessful", fleet_id: FLEET, seized_ore: 1 }),
  row(9, "raid_status", { status: "initiated", fleet_id: "9-2" }), // someone else, later
];

test("a raid's window runs from its start to the status that ended it", () => {
  const w = raidWindow([...ROWS].reverse(), { fleetId: FLEET }); // newest-first pages are put in order
  assert.deepEqual(w.rows.map((r) => r.seq), ["3", "4", "5", "6", "7", "8"]);
  assert.equal(w.complete, true);
  assert.equal(w.running, false);
  assert.equal(w.status, "raidSuccessful");
  const open = raidWindow(ROWS.slice(2, 6), { fleetId: FLEET });
  assert.equal(open.running, true, "no ending status read: still running, to the newest row");
  assert.deepEqual(open.rows.map((r) => r.seq), ["3", "4", "5", "6"]);
  const partial = raidWindow(ROWS.slice(3, 8), { fleetId: FLEET });
  assert.equal(partial.complete, false, "the start is on an older page");
  assert.equal(detailOf({ detail_json: { a: 1 } }).a, 1);
  assert.equal(detailOf({ detail: { a: 2 } }).a, 2, "GRASS frames carry it parsed");
});

test("the replay's steps use the board's words, sides not players", () => {
  const w = raidWindow(ROWS, { fleetId: FLEET });
  const steps = replaySteps(w.rows, { raider: RAIDER, fleetId: FLEET });
  assert.deepEqual(steps.map((s) => s.line), [
    "step 1 · B (raider) arrived · the raid began",
    "step 2 · A (defender) shot B (raider) · B −1 HP",
    "step 3 · B (raider) countered · A (defender) −1 HP",
    "step 4 · A (defender) shot B (raider) · missed",
    "step 5 · B (raider) countered anyway · A (defender) −1 HP",
    "step 6 · B (raider) shot A (defender) · A −1 HP · A destroyed, so no counter",
    "step 7 · B (raider) raided · took 1 ore",
  ]);
  assert.ok(!steps.some((s) => /you|them/i.test(s.text)), "spectators get sides, never you and them");
  const unread = replaySteps([{ seq: "1", category: "struct_attack", stub: "true" }], { raider: RAIDER });
  assert.equal(unread[0].unread, true, "a stub the API did not return is said, not guessed");
});

test("the replay hides future events and dashes what can't be pressed", () => {
  const steps = replaySteps(raidWindow(ROWS, { fleetId: FLEET }).rows, { raider: RAIDER, fleetId: FLEET });
  const start = replayAt(steps, 0);
  assert.equal(start.scene, "Step 0 of 7 · before the first recorded event");
  assert.equal(start.feed.length, 0);
  assert.equal(start.back.reason, "this is the first step");
  assert.equal(start.play.reason, "");
  assert.equal(start.next.label, "Next");
  const mid = replayAt(steps, 2);
  assert.equal(mid.feed.length, 2, "future events stay hidden");
  assert.equal(mid.scene, "Step 2 of 7 · A (defender) shot B (raider) · B −1 HP");
  assert.deepEqual(mid.lost, { A: 0, B: 1 });
  const end = replayAt(steps, 99);
  assert.equal(end.k, 7, "clamped to the last step");
  assert.equal(end.play.reason, "nothing left to play");
  assert.equal(end.next.label, "Replay from start");
  assert.equal(end.next.to, 0);
  assert.deepEqual(end.lost, { A: 3, B: 1 });
  assert.match(summaryOf(steps, { status: "raidSuccessful" }), /^7 recorded events: 3 shots and 2 counters\. .*It ended: B \(raider\) raided · took 1 ore\.$/);
  assert.equal(replayAt([], 0).atEnd, true, "no events: nothing to play");
  assert.equal(proofText({ chainId: "c", planetId: "2-7", fleetId: FLEET, address: "structs1x", height: "5" }), "STRUCTS-RAID-ACCOUNT|CHAINc|PLANET2-7|FLEET9-9|ADDRESSstructs1x|HEIGHT5");
});

test("standings never show figures Guild Stack did not give", () => {
  assert.equal(standingsView(null).state, "unreachable");
  assert.match(standingsView(null).say, /not zero/);
  assert.equal(standingsView({ available: false, phase: "active", contest: { contest_id: "1" } }).state, "unavailable");
  const none = standingsView({ phase: "none", available: true, contest: null, standings: [], guilds: [] });
  assert.equal(none.state, "none");
  assert.equal(none.title, "Sector Blitz · no contest running");
  assert.equal(none.rows, undefined, "no rows at all, never sample ones");
  assert.equal(standingsView({}).state, "none", "an empty answer is no contest, not zero points");
  assert.equal(guildSectors(null, "0-1"), null);
});

test("a running contest is provisional, ranked by sectors then points, ties shared", () => {
  const pub = {
    phase: "active", available: true, contest: { contest_id: "1", start_height: "100", end_height: "3957791", height: "3856744" },
    standings: [
      { guild_id: "0-5", sector: 44, points: "600", sector_rank: "1", unique_planets: "3", held_planets: "2" },
      { guild_id: "0-3", sector: 44, points: "300", sector_rank: "2", unique_planets: "1", held_planets: "1" },
      { guild_id: "0-3", sector: 127, points: "1200", sector_rank: "1", unique_planets: "4", held_planets: "4" },
      { guild_id: "0-5", sector: 999, points: "500", sector_rank: "1", tied_for_lead: true },
      { guild_id: "0-3", sector: 999, points: "500", sector_rank: "1", tied_for_lead: true },
    ],
    guilds: [{ guild_id: "0-3", rank: "2", points: "2000", sectors_controlled: 2, profile: { name: "Tidewright Union" } }, { guild_id: "0-5", rank: "1", points: "1100", sectors_controlled: 2, profile: { name: "Ferrovia Coop" } }],
  };
  const v = standingsView(pub, { you: "0-3", now: Date.UTC(2026, 11, 1), blockSeconds: 6 });
  assert.equal(v.state, "active");
  assert.match(v.line, /^Provisional · counted at block 3,856,744 · final after block 3,957,791, about \d+ December/);
  assert.deepEqual(v.sectors.map((s) => s.text), [
    "Sector 44: held by Ferrovia Coop, 600 sector points",
    "Sector 127: held by Tidewright Union, 1,200 sector points",
    "Sector 999: shared, 500 each, Ferrovia Coop and Tidewright Union tied on sector and total points",
  ]);
  assert.deepEqual(v.rows.map((r) => [r.name, r.place, r.sectors, r.pointsText, r.yours]), [["Ferrovia Coop", "1st", 2, "1,100", false], ["Tidewright Union", "2nd", 2, "2,000", true]], "more points can rank lower");
  const g = guildSectors(pub, "0-3");
  assert.deepEqual(g.rows.map((r) => [r.sector, r.covered, r.held, r.points, r.holder]), [[44, 1, 1, 300, "Ferrovia Coop"], [127, 4, 4, 1200, "Tidewright Union"], [999, 0, 0, 500, "Ferrovia Coop and Tidewright Union"]]);
  const fin = standingsView({ ...pub, phase: "results" });
  assert.equal(fin.line, "Final · contest 1 ended at block 3,957,791");
});

test("the join page's gate never makes a player without a yes", async () => {
  let made = 0;
  const create = async () => { made++; return { playerId: "1-1" }; };
  for (const answer of [false, undefined, null, "yes", 1]) {
    const r = await consentGate({ account: null, ask: async () => answer, create });
    assert.equal(r.created, false, `answer ${String(answer)} is not a yes`);
  }
  assert.equal(made, 0, "createAccount never ran");
  const kept = await consentGate({ account: { address: "structs1a", playerId: "1-2" }, ask: async () => { throw new Error("asked"); }, create });
  assert.equal(kept.asked, false, "a browser with a key is never asked");
  assert.equal(made, 0, "and nothing new is made for it");
  const yes = await consentGate({ account: null, ask: async () => true, create });
  assert.equal(yes.created, true);
  assert.equal(made, 1);
});

test("first visits get a guest through one gate; the join page asks; only the host guild signs up", () => {
  const main = readFileSync(join(SRC, "main.js"), "utf8");
  const boot = main.slice(main.indexOf("async function boot()"));
  assert.match(boot, /await startGuest\(\{ prefix: "Lab"/, "boot goes through guest-run.js, which respects the opt-out");
  assert.doesNotMatch(boot, /createAccount|ensurePlayer|makePlayer/, "and makes a player no other way");
  assert.match(main, /forgetAccount\(\); location\.reload\(\)/, "forgetting a player also stops the next one");
  assert.equal((main.match(/\bcreateAccount\(/g) || []).length, 1, "createAccount runs from ensurePlayer only");
  const nc = readFileSync(join(SRC, "boards/newcomer.js"), "utf8");
  assert.equal((nc.match(/HOST\.makePlayer\(/g) || []).length, 1);
  assert.match(nc, /create: \(\) => HOST\.makePlayer\(/, "makePlayer runs only as consentGate's create");
  assert.equal(nameProblem(""), "Required: type a player name");
  assert.equal(nameProblem("LabSbjct202612011200"), "");
  assert.equal(nameProblem("ab"), "3 to 20 characters");
  assert.equal(nameProblem("1-23"), "It can't look like an ID such as 1-23");
  assert.equal(nameProblem("has space"), "Letters, digits, - and _ only; no spaces");
  assert.equal(nameProblem("Wren"), "");
  const dir = [{ guild_id: "0-5", name: "SN Corp", members: 9911 }, { guild_id: "0-1", name: "Orbital Hydro", members: 5057 }];
  assert.deepEqual(signupGuilds(dir, { id: "0-5", name: "SN Corp" }).offers, [{ id: "0-5", name: "SN Corp", members: 9911 }]);
  assert.deepEqual(signupGuilds(dir, null).offers, [], "no host guild read: no guild offers signup");
});

test("a cleared raid clock is distinct from a new opening", () => {
  const details = [{ block_start_raid: "923" }, { blockStartRaid: 0 }, { block_start_raid: "0" }, {}];
  const rows = details.map((detail, seq) => ({ seq, category: "block_raid_start", detail }));
  assert.deepEqual(replaySteps(rows).map((s) => s.text), ["The raid clock started", "The raid clock cleared", "The raid clock cleared", "The raid clock changed"]);
});
