// Power arithmetic against facts §5 and §8, and L11's board numbers: watts rounded down,
// the defuse limit and its 0.05 step, the smallest step that brings you online, and the
// Fixes list in FIX_RULE order. Also L1's headline, which counts what is left.
import test from "node:test";
import assert from "node:assert/strict";
import { mwToW, wattsDown, stakeProjection, generatorOutput, shareOf, reactorShareOf, defuseLimit, smallestStep, powerAfter, powerFixes, switchOffSet, fixCaption, toUalpha, alphaText, STEP_UALPHA } from "../src/chain/power.js";
import { headline, recommended } from "../src/ui/rules.js";

test("milliwatts show as whole watts, rounded down", () => {
  assert.equal(mwToW(1_575_999), 1575);
  assert.equal(mwToW(999), 0);
  assert.equal(mwToW(0), 0);
  assert.equal(mwToW(-227_500), -228, "a shortfall rounds down too, so it never looks smaller");
  assert.equal(wattsDown(388_888), "388 W");
  assert.equal(wattsDown(2_308_000), "2,308 W");
});

test("an infusion's owner share is power − round(4% × power); the reactor keeps the rest", () => {
  assert.equal(shareOf(1_000_000), 960_000, "1 Alpha is 960 W of your own");
  assert.equal(reactorShareOf(1_000_000), 40_000, "and 40 W for the reactor");
  assert.equal(shareOf(764_467), 733_888);
  assert.equal(shareOf(764_468), 733_889);
});

test("the defuse limit: facts §8's 0.7645 Alpha, the 0.75 step, and the 0.7 shortcut", () => {
  // 2 Alpha on Halcyon (1,920,000 mW), North Ring's 388,888 mW and a 1,575,000 mW draw: 733,888 mW of room.
  const room = 1_920_000 + 388_888 - 1_575_000;
  assert.equal(room, 733_888);
  const l = defuseLimit({ room, staked: 2_000_000 });
  assert.equal(l.max, 764_467, "the chain's own limit, about 0.7645 Alpha");
  assert.equal(l.stepMax, 750_000, "up to 0.75 Alpha keeps you online, in 0.05 steps");
  assert.equal(l.safe, 700_000, "the shortcut offers 0.7, one step under");
  assert.ok(shareOf(760_000) <= room, "0.76 Alpha still leaves you online (1,579,288 mW)");
  assert.equal(1_920_000 + 388_888 - shareOf(760_000), 1_579_288);
});

test("the defuse limit never passes the stake, and is 0 with no room", () => {
  assert.deepEqual(defuseLimit({ room: 10_000_000, staked: 300_000 }), { max: 300_000, stepMax: 300_000, safe: 250_000 });
  assert.deepEqual(defuseLimit({ room: -5, staked: 1_000_000 }), { max: 0, stepMax: 0, safe: 0 });
  assert.deepEqual(defuseLimit({ room: 0, staked: 0 }), { max: 0, stepMax: 0, safe: 0 });
  assert.equal(STEP_UALPHA, 50_000);
});

test("the smallest 0.05 step that covers a shortfall (L11's min_infuse)", () => {
  assert.equal(smallestStep(227_000, 3_000_000), 250_000, "0.25 Alpha, +240 W, covers 227 W");
  assert.equal(smallestStep(75_000, 400_000), 100_000, "0.1 Alpha, +96 W, covers a 75 W draw");
  assert.equal(smallestStep(75_000, 50_000), null, "a vault of 0.05 Alpha can't");
  assert.equal(smallestStep(0, 0), 0);
});

test("power after an act: one shape each way", () => {
  assert.equal(powerAfter(1_575_000, 1_588_000), "online at 1,575 of 1,588 W");
  assert.equal(powerAfter(1_575_000, 1_575_000), "online at 1,575 of 1,575 W", "equal still counts as online");
  assert.equal(powerAfter(1_575_000, 1_348_000), "offline, with 1,348 W of the 1,575 W you draw");
});

test("typed Alpha becomes ualpha exactly", () => {
  assert.equal(toUalpha("0.7"), 700_000);
  assert.equal(toUalpha("1"), 1_000_000);
  assert.equal(toUalpha(".05"), 50_000);
  assert.equal(toUalpha("0.0000001"), null, "past six decimals");
  assert.equal(toUalpha("0"), null);
  assert.equal(toUalpha("abc"), null);
  assert.equal(alphaText(750_000), "0.75 Alpha");
});

test("Fixes run in FIX_RULE order: most online, then soonest, then least lost (L11 frame 4)", () => {
  const short = 1_575_000 - 1_348_000;
  const fixes = powerFixes({
    shortMw: short, vault: 3_000_000, waiting: [{ validator: "v", height: "10", balance: "1000000" }],
    online: [{ id: "5-2", name: "Ore Refinery", drawMw: 500_000, kind: "refinery" }, { id: "5-3", name: "Field Generator", drawMw: 500_000, kind: "generator" }],
  });
  assert.deepEqual(fixes.map((f) => f.label), [
    "Cancel 0.25 Alpha of your defusion", "Switch off the Field Generator", "Infuse 0.25 Alpha", "Switch off the Ore Refinery", "Buy power"]);
  assert.equal(fixes[0].gainMw, 240_000);
  assert.ok(fixes[0].says.includes("online again"));
  assert.equal(fixCaption(fixes), "Fixes · most players online · least lost first");
});

test("a fix that leaves you short sorts after the ones that bring you online", () => {
  const fixes = powerFixes({ shortMw: 600_000, vault: 0, online: [{ id: "5-1", name: "Starfighter", drawMw: 100_000, kind: "other" }, { id: "5-9", name: "Ore Extractor", drawMw: 700_000, kind: "extractor" }] });
  assert.deepEqual(fixes.map((f) => f.label), ["Switch off the Ore Extractor", "Switch off the Starfighter", "Infuse 0.65 Alpha", "Buy power"]);
  assert.ok(fixes[1].says.includes("still 500 W short"));
  assert.equal(fixes[2].unavailable, "your vault holds 0 Alpha");
});

test("switching off a generator counts the power it stops making", () => {
  const online = [{ id: "5-2", name: "Field Generator", drawMw: 500_000, makesMw: 4_000_000, kind: "generator" }, { id: "5-3", name: "Unfuelled Generator", drawMw: 500_000, makesMw: 0, kind: "generator" }];
  const fixes = powerFixes({ shortMw: 400_000, vault: 0, online });
  assert.deepEqual(fixes.filter((f) => f.kind === "switch").map((f) => f.label), ["Switch off the Unfuelled Generator"]);
});

test("L1's headline counts what is left, and never says done early", () => {
  assert.equal(headline({ seized: 0, waiting: 2 }), "Nothing taken while you were away · 2 choices waiting");
  assert.equal(headline({ seized: 3, waiting: 1 }), "3 ore taken while you were away · 1 choice waiting");
  assert.equal(headline({ seized: 0, waiting: 0 }), "Nothing is waiting for you");
  assert.equal(headline({ seized: null, waiting: 1 }), "What happened while you were away is unknown · 1 choice waiting");
  assert.equal(headline({ first: true, waiting: 2 }), "Your player is new · 2 choices waiting");
});

test("a choice for later recommends nothing until its own preview", () => {
  assert.equal(recommended("later", [{ label: "Ask me each time", notnow: true }, { label: "Allow at any hour", href: "#x" }]), null);
});

test("the set to switch off covers the shortfall with the least lost, and spares the Command Ship", () => {
  const on = [
    { id: "5-1", name: "Command Ship", drawMw: 50_000, kind: "command" },
    { id: "5-2", name: "Ore Extractor", drawMw: 500_000, kind: "extractor" },
    { id: "5-3", name: "Ore Bunker", drawMw: 750_000, kind: "other" },
    { id: "5-4", name: "Tank", drawMw: 75_000, kind: "other" },
  ];
  const ids = (mw) => switchOffSet(mw, on)?.map((x) => x.id) ?? null;
  assert.deepEqual(ids(0), []);
  assert.deepEqual(ids(60_000), ["5-4"]); // the smallest that does it
  assert.deepEqual(ids(800_000), ["5-3", "5-4"]); // two harmless ones before one rig
  assert.deepEqual(ids(1_300_000), ["5-3", "5-4", "5-2"]);
  assert.deepEqual(ids(1_370_000), ["5-3", "5-4", "5-2", "5-1"]); // the Command Ship only when nothing else will do
  assert.equal(ids(9_000_000), null);
});
test("a shortfall is rounded up, and a rig's cost follows the rules of its release", () => {
  const rig = [{ id: "5-2", name: "Ore Extractor", drawMw: 500_000, kind: "extractor" }];
  const says = (daily) => powerFixes({ shortMw: 806_500, online: rig, daily }).find((f) => f.kind === "switch").says.join(" ");
  assert.match(says(false), /progress is lost/);
  assert.match(says(true), /finished steps stay/);
  assert.match(says(true), /still 307 W short/);
});

test("what defends you is switched off last while you hold ore a raid could take", () => {
  const on = [{ id: "a", drawMw: 600, kind: "shield" }, { id: "b", drawMw: 500, kind: "extractor" }, { id: "c", drawMw: 50, kind: "command" }];
  assert.deepEqual(switchOffSet(400, on, { ore: 2 }).map((s) => s.id), ["b"]);
  assert.deepEqual(switchOffSet(400, on).map((s) => s.id), ["a"]);
  assert.deepEqual(switchOffSet(550, on, { ore: 2 }).map((s) => s.id), ["a"]);
  assert.equal(switchOffSet(5000, on), null);
});

test("defusion, infusion and cancellation reprice the entire reactor portfolio", () => {
  const stakes = ["v1", "v2"].map((validator) => ({ validator, ualpha: 1_000_000, dark: false }));
  const d = { initialized: true, livePortfolioComplete: true, infusionInventoryComplete: true,
    maxBonusBps: "5000", targetExtraReactors: "9", liveBonus: "106666", usableBonus: "106666",
    stored: { power: "1920000", squaredPower: "1843200000000", appliedBonus: "106666" } };
  const project = stakeProjection(stakes, d), change = (delta) => project("v1", delta);
  assert.equal(2_026_666 + change(-1_000_000), 960_000);
  const room = 1_026_666, { max, stepMax } = defuseLimit({ room, staked: 1_000_000, change });
  assert.equal(stepMax, 950_000);
  assert.ok(room + change(-max) >= 0);
  assert.ok(room + change(-max - 1) < 0);
  const one = { ...d, liveBonus: "0", usableBonus: "0", stored: { power: "960000", squaredPower: "921600000000", appliedBonus: "0" } };
  const restore = stakeProjection(stakes.slice(0, 1), one), gain = (u) => restore("v2", u);
  assert.equal(gain(1_000_000), 1_066_666);
  const fixes = powerFixes({ shortMw: 1_066_666, waiting: [{ balance: 1_000_000, gain }], vault: 1_000_000, gain });
  assert.equal(fixes.filter((f) => f.online && f.gainMw === 1_066_666).length, 2);
  assert.equal(stakeProjection(stakes, one), null, "owner totals must agree");
  assert.equal(stakeProjection(stakes, { ...d, livePortfolioComplete: false }), null);
  assert.equal(stakeProjection(stakes, { ...d, liveBonus: "0" }), null);
  assert.equal(stakeProjection([{ ...stakes[0], dark: null }], one), null);
  assert.deepEqual(powerFixes({ shortMw: 20, gain: null, waiting: [{ balance: 50, gain: null }] }).map((f) => f.kind), ["buy"]);
});

test("switching off a shared generator subtracts only the player's output and skips unverified inventory", () => {
  const row = { destinationId: "5-3", commission: "0.000000000000000000", playerId: "1-4", power: "100000" };
  const Infusion = [row, { ...row, power: "500000", ownerId: "0-2" }, { ...row, ownerId: "1-4", power: "50000" }, { ...row, generatorDisabled: true, power: "0" }];
  const makesMw = generatorOutput({ Infusion }, "5-3", "1-4");
  assert.equal(makesMw, 150000);
  assert.equal(generatorOutput({ Infusion, pagination: { next_key: "more" } }, "5-3", "1-4"), null);
  assert.equal(generatorOutput(null, "5-3", "1-4"), null);
  const online = [{ drawMw: 500000, makesMw, kind: "generator" }];
  assert.equal(switchOffSet(350000, online)?.length, 1);
  assert.equal(switchOffSet(350001, online), null);
  assert.equal(switchOffSet(10, [{ ...online[0], makesMw: null }]), null);
});
