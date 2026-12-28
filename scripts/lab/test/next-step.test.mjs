// Exercise the standalone CLI in a fresh process with only in-memory, read-only LCD responses.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

const script = new URL("../../next-step.mjs", import.meta.url).href;
const h = "4800000";
function snapshot() {
  const window = { height: h, version: 1, chainId: "structstestnet-111", deadline: "1798156800", day: "20811", work: "600000000" };
  const production = (kind, structId) => ({
    playerId: "1-1", structId, planetId: "2-1", kind, progress: 0, required: kind === 1 ? 3 : 6, hasOre: true,
    activationBlocker: "", submissionBlocker: "inactive", online: false,
  });
  const mine = production(1, "5-2"), refine = production(2, "5-3");
  const rig = (id, type) => ({ Struct: { id, type, owner: "1-1" }, structAttributes: { isBuilt: true, isOnline: type === "1" } });
  const type = (id, draw = "500000") => ({ id, buildDraw: draw, passiveDraw: draw, activateCharge: "2", buildCharge: "1" });
  return {
    "/cosmos/base/tendermint/v1beta1/blocks/latest": { block: { header: { height: h, chain_id: window.chainId, time: "2026-12-24T10:00:00Z" } } },
    "/cosmos/base/tendermint/v1beta1/node_info": { application_version: { version: "0.24.0" } },
    "/structs/player/1-1": { Player: { id: "1-1", fleetId: "9-1", planetId: "2-1", substationId: "4-1" },
      gridAttributes: { capacity: "2000000", load: "0", structsLoad: "50000", ore: "1", lastAction: "4799998" } },
    "/structs/owner/1-1/reactor-diversity": { stored: { ownerId: "1-1" }, storedCapacity: "2000000", usablePrimaryCapacity: "0", infusionInventoryComplete: true },
    "/structs/substation/4-1": { Substation: { id: "4-1" }, gridAttributes: { connectionCapacity: "550000" } },
    "/structs/struct_type?pagination.limit=100": { StructType: [type("1", "50000"), type("14"), type("15")] },
    "/structs/fleet/9-1": { Fleet: { id: "9-1", status: "onStation", locationId: "2-1", commandStruct: "5-1" } },
    "/structs/planet/2-1": { Planet: { id: "2-1", land: ["5-2", "5-3", "", ""] }, gridAttributes: { ore: "1" } },
    "/structs/struct/5-1": rig("5-1", "1"),
    "/structs/struct/5-2": rig("5-2", "14"),
    "/structs/struct/5-3": rig("5-3", "15"),
    "/structs/production/player/1-1": { window, mine, refine },
    "/structs/production/struct/5-2": { window, production: mine },
    "/structs/production/struct/5-3": { window, production: refine },
  };
}
function run(data, fails = false) {
  const result = spawnSync(process.execPath, ["--input-type=module", "--eval", `
    const data = ${JSON.stringify(data)};
    globalThis.fetch = async (url, options) => {
      const path = url.replace("https://fake.test", "");
      if (!data[path] || (path.startsWith("/structs/") && options.headers["x-cosmos-block-height"] !== "${h}")) {
        return Response.json({message: "Unexpected read " + path}, {status: 400});
      }
      return Response.json(data[path], {headers: {"x-cosmos-block-height":"${h}"}});
    };
    process.argv = ["node", "next-step.mjs", "1-1", "--json"];
    await import("${script}");
  `], { encoding: "utf8", env: { ...process.env, STRUCTS_LCD: "https://fake.test" } });
  assert.equal(result.status, fails ? 1 : 0, result.stderr || result.stdout);
  if (fails) return result.stderr;
  const advice = JSON.parse(result.stdout);
  return { ...advice, commands: advice.steps.flatMap((s) => s.run || []).join("\n") };
}
test("one height and one budget across both rigs, the Command Ship and new builds", () => {
  const s = snapshot();
  const a = run(s);
  assert.equal(a.headroomMilliwatts, "500000");
  assert.match(a.commands, /struct-activate .* 5-3$/);
  assert.doesNotMatch(a.commands, /5-2/);
  s["/structs/owner/1-1/reactor-diversity"].usablePrimaryCapacity = "2000000";
  const b = run(s);
  assert.match(b.commands, /struct-activate .* 5-3$/);
  assert.doesNotMatch(b.commands, /5-2/);
  s["/structs/planet/2-1"].Planet.land[1] = "";
  assert.match(run(s).commands, /^structsd tx structs struct-build-initiate .* 15 land 1$/);
  s["/structs/struct/5-1"].structAttributes.isOnline = false;
  assert.match(run(s).commands, /^structsd tx structs struct-activate .* 5-1$/);
  s["/structs/player/1-1"].gridAttributes.lastAction = "4799999";
  assert.equal(run(s).commands, "");
});
test("an unfinished build offers only a local proof and leaves signing for review", () => {
  const s = snapshot();
  s["/structs/struct/5-3"].structAttributes.isBuilt = false;
  s["/structs/work/build/5-3"] = {
    height: h, proofVersion: 1, category: "build", objectId: "5-3",
    status: "waiting", firstLegalHeight: "4800002",
  };
  const advice = run(s);
  assert.match(advice.commands, /struct-build-compute --proof-only -- 5-3/);
  assert.ok(advice.steps.some(({ why }) => why.includes("approval before signing struct-build-complete")));
  s["/structs/work/build/5-3"].status = "closed";
  assert.doesNotMatch(run(s).commands, /struct-build-compute/);
});
test("display string draw and BigInt headroom without rounding away a one mW deficit", () => {
  const s = snapshot();
  s["/structs/substation/4-1"].gridAttributes.connectionCapacity = "549999";
  const advice = run(s);
  assert.equal(advice.commands, "");
  assert.ok(advice.steps.some(({ why }) => why.includes("500 W") && why.includes("499.999 W")));
});
test("depletion advice holds exploration for ore, a streak, an away fleet or a power deficit", () => {
  const s = snapshot();
  s["/structs/planet/2-1"].gridAttributes.ore = "0";
  assert.doesNotMatch(run(s).commands, /explore/);
  s["/structs/player/1-1"].gridAttributes.ore = "0";
  s["/structs/production/player/1-1"].refine.progress = 2;
  const held = run(s);
  assert.doesNotMatch(held.commands, /explore/);
  assert.ok(held.steps.some((a) => a.why.includes("streak")));
  s["/structs/production/player/1-1"].refine.progress = 0;
  assert.match(run(s).commands, /planet-explore/);
  s["/structs/fleet/9-1"].Fleet.status = "away";
  assert.doesNotMatch(run(s).commands, /explore/);
  s["/structs/fleet/9-1"].Fleet.status = "onStation";
  s["/structs/substation/4-1"].gridAttributes.connectionCapacity = "0";
  assert.doesNotMatch(run(s).commands, /explore|struct-activate/);
});
test("incomplete, mismatched or stale LCD data fails closed", () => {
  const s = snapshot();
  const d = s["/structs/owner/1-1/reactor-diversity"];
  d.infusionInventoryComplete = false;
  assert.match(run(s, true), /Incomplete power/);
  d.infusionInventoryComplete = true;
  s["/structs/production/struct/5-2"].window = { ...s["/structs/production/player/1-1"].window, height: "4799999" };
  assert.match(run(s, true), /Inconsistent rig/);
});
test("rig blockers control activation and proof advice independently of the player slot", () => {
  const s = snapshot();
  const view = s["/structs/production/struct/5-3"];
  view.production = { ...view.production, activationBlocker: "bound_elsewhere" };
  assert.doesNotMatch(run(s).commands, /5-3/);
  s["/structs/struct/5-3"].structAttributes.isOnline = true;
  Object.assign(view.production, { online: true, activationBlocker: "active", attempt: "2", firstLegalHeight: h,
    job: { startHeight: "4799999", version: 1, challenge: Buffer.alloc(32, 1).toString("base64"), day: view.window.day, work: view.window.work } });
  for (const blocker of ["no_ore", "invalid_challenge", "unknown"]) {
    view.production.submissionBlocker = blocker;
    assert.doesNotMatch(run(s).commands, /5-3/);
  }
  view.production.submissionBlocker = "under_raid";
  const a = run(s);
  assert.match(a.commands, /--proof-only -- 5-3/);
  assert.ok(a.steps.some((v) => v.why.includes("visitor to leave")));
});
