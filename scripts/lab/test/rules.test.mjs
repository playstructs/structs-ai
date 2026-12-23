// The wireframes' rules as the shared parts draw them: cell order and packing, ▲ wording
// and order, the recommended answer, the tracker, and #area/page routes.
import test from "node:test";
import assert from "node:assert/strict";
import { chargeWait, CELL_ORDER, cellPlan, dzName, orderAnswers, recommended, signWords, trackState, showTracker, messageLines, parseHash, hashFor, sortFixes, TRACK_X } from "../src/ui/rules.js";

const keys = (plan) => plan.map((c) => c.keys.join("+"));
test("cells read Costs, What changes, Other players, Undo, whatever order they are given in", () => {
  assert.deepEqual(CELL_ORDER, ["costs", "takes", "others", "undo"]);
  const plan = cellPlan({ undo: "None", others: "Ann pays less", takes: "the thing", costs: "Free" });
  assert.deepEqual(keys(plan), ["costs", "takes", "others", "undo"]);
  assert.deepEqual(plan.map((c) => c.span), ["half", "half", "half", "half"]);
  assert.deepEqual(plan.map((c) => c.name), ["Costs", "What changes", "Other players", "Undo"]);
  assert.deepEqual(keys(cellPlan({ undo: "None", others: "Nothing new", takes: "the thing", costs: "Free" })), ["costs", "takes", "undo"], "nobody affected, no cell");
});
test("a long cell takes its row; a short one with no short neighbour spans it", () => {
  const long = "x".repeat(80);
  const plan = cellPlan({ costs: "Free", takes: long, others: "Ann", undo: "None" });
  assert.deepEqual(keys(plan), ["costs", "takes", "others", "undo"], "no cell ever moves ahead of another");
  assert.deepEqual(plan.map((c) => c.span), ["row", "wide", "half", "half"]);
  assert.deepEqual(cellPlan({ costs: "Free", takes: "a", others: ["a", "b", "c"] }).map((c) => c.span), ["half", "half", "wide"]);
});
test('a quiet act that affects nobody says so under Costs, on one line', () => {
  const plan = cellPlan({ costs: "Free", takes: "1 g", others: "nobody else", undo: "Defuse it" }, { quiet: true });
  assert.equal(plan[0].name, "Costs");
  assert.equal(plan[0].value, "Free");
  assert.deepEqual(keys(plan), ["costs+others", "takes", "undo"]);
});

test("▲ is said in words, last in its name", () => {
  assert.equal(dzName("Review and sign", { danger: true, signs: true, undoNone: true }), "Review and sign, cannot be undone");
  assert.equal(dzName("Review and sign", { danger: true, signs: true }), "Review and sign, destructive");
  assert.equal(dzName("Revoke", { danger: true, opens: "decision" }), "Revoke, opens a destructive decision");
  assert.equal(dzName("Edit access", { danger: true, opens: "dialog" }), "Edit access, opens a destructive decision");
  assert.equal(dzName("Infuse", { signs: true }), "Infuse", "no ▲, no suffix");
});
test("the answer that signs nothing comes first; ▲ sits last, after a divider", () => {
  const a = { label: "▲ Delete", danger: true, signs: true }, b = { label: "Keep it" }, c = { label: "Save", signs: true };
  const { main, groups } = orderAnswers([a, c, b]);
  assert.deepEqual(main.map((x) => (x === "divider" ? "—" : x.label)), ["Keep it", "Save"], "signs nothing first; the ▲ answer leaves the main row");
  assert.equal(groups.length, 1, "two signed answers: the ▲ one gets its own group");
  assert.equal(groups[0].title, "▲ Delete");
  const one = orderAnswers([{ label: "Delete", danger: true, signs: true }, { label: "Keep it" }]);
  assert.deepEqual(one.main.map((x) => (x === "divider" ? "—" : x.label)), ["Keep it", "—", "Delete"]);
  assert.equal(one.groups.length, 0);
});
test("the recommended answer follows the decision's kind", () => {
  const ans = [{ label: "Not now" }, { label: "Infuse", signs: true }];
  assert.equal(recommended("safe", ans).label, "Infuse");
  for (const k of ["grant", "destructive", "policy", "undo-none", "agent"]) assert.equal(recommended(k, ans).label, "Not now", k);
  assert.equal(recommended("withdraw-own", ans).label, "Infuse");
  assert.equal(recommended("safe", [{ label: "Back" }, { label: "Delete", danger: true, signs: true }]).label, "Back", "▲ is never recommended");
  const fixes = [{ label: "Not now" }, { label: "Half fix", signs: true, leavesOffline: true }, { label: "Full fix", signs: true, allOnline: true }];
  assert.notEqual(recommended("safe", fixes)?.label, "Half fix", "a fix that leaves players offline is never recommended while another brings them all online");
  assert.equal(signWords("destructive", "Delete"), "Review and sign");
  assert.equal(signWords("safe", "Infuse"), "Infuse");
});

test("tracker marks and when it is drawn", () => {
  assert.deepEqual(trackState(["Choose", "Sign", "Lands"], 2).map((s) => s.state), ["done", "now", "next"]);
  assert.deepEqual(trackState(["Choose", "Sign", "Lands"], 2, true).map((s) => s.state), ["done", TRACK_X, "next"]);
  assert.equal(showTracker(["Choose", "Sign", "Lands"], 1), false, "a one-transaction preview draws no tracker");
  assert.equal(showTracker(["Choose", "Sign", "Lands"], 2), true);
  assert.equal(showTracker(["Choose", "Sign 1", "Sign 2", "Lands"], 1), true, "two signatures draw it from the first step");
});
test("the wallet names each message type with a count", () => {
  assert.deepEqual(messageLines(["/structs.structs.MsgReactorInfuse"]), ["Message · reactor infuse"]);
  assert.deepEqual(messageLines(Array(24).fill("/structs.structs.MsgAddressRevoke").concat(["/structs.structs.MsgReactorCancelDefusion"])), ["Message ×24 · address revoke", "Message · reactor cancel defusion"]);
});
test("a Fixes list orders by most online, then soonest, then least lost, then the one you can start", () => {
  const out = sortFixes([{ label: "c", online: 2, soonest: 5 }, { label: "a", online: 3, soonest: 9 }, { label: "b", online: 2, soonest: 1, lost: 4 }, { label: "d", online: 2, soonest: 1, lost: 1 }]);
  assert.deepEqual(out.map((x) => x.label), ["a", "d", "b", "c"]);
});
test("#area/page routes keep the old #area links working", () => {
  assert.deepEqual(parseHash("#economy"), { area: "economy", page: "", rest: [] });
  assert.deepEqual(parseHash("#system/parts"), { area: "system", page: "parts", rest: [] });
  assert.deepEqual(parseHash("watch/raid/2-10"), { area: "watch", page: "raid", rest: ["2-10"] });
  assert.deepEqual(parseHash(""), { area: "", page: "", rest: [] });
  assert.equal(hashFor("system", "parts"), "#system/parts");
  assert.equal(hashFor("economy"), "#economy");
});

test("every ▲ name written out by hand ends with its suffix, as dzName says it", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  const dir = new URL("../src/", import.meta.url);
  const files = ["main.js", ...["boards", "ui"].flatMap((d) => readdirSync(new URL(`${d}/`, dir)).filter((f) => f.endsWith(".js")).map((f) => `${d}/${f}`))];
  const bad = [];
  for (const f of files) {
    const src = readFileSync(new URL(f, dir), "utf8");
    // A hand-written accessible name that says it is destructive must stop right there.
    for (const m of src.matchAll(/(?:"aria-label"|\bname):\s*(["`])((?:(?!\1).)*?, (?:cannot be undone|destructive|opens a destructive decision)(?:(?!\1).)*)\1/g)) {
      if (!/, (cannot be undone|destructive|opens a destructive decision)$/.test(m[2])) bad.push(`${f}: ${m[2]}`);
    }
  }
  assert.deepEqual(bad, []);
});

test("a refusal for want of charge gives its two numbers", () => {
  assert.deepEqual(chargeWait("rpc error: action attack required charge of 3, but player (1-2) only had 1: insufficient charge"), { need: 3, have: 1 });
  assert.deepEqual(chargeWait("struct type (14) required charge of 2 for activate, but player (1-2) only had 0"), { need: 2, have: 0 });
  assert.equal(chargeWait("player (1-2) is offline"), null);
});
