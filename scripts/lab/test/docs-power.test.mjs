// Live power tools, through the same LCD and UI paths as the documentation.
import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { net } from "./browser/env.js";
import { tool, nodes } from "./browser/economy.js";

const button = (body, key) => nodes(body).find((n) => n.attrs?.["data-k"] === key);
const guild = { id: "0-20", entrySubstationId: "4-31", joinInfusionMinimum: "1" };
const station = { Substation: { id: "4-31" }, gridAttributes: {
  capacity: "91747200", load: "0", connectionCapacity: "7000000", connectionCount: "5", connectionCapacityMaximum: "7000000",
} };
beforeEach(() => {
  net.reset();
  net.on("/structs/production/window", { window: { chainId: "structstestnet-111", height: "5044380" } });
  net.on("/structs/substation/4-31", station).on("/structs/guild/0-20", { Guild: guild });
  document.querySelectorAll = () => [];
  location.pathname = "/guilds/";
});

function reactor(fields) {
  net.on("/structs/reactor?", { Reactor: [{ id: "3-12", validator: "operator" }, { id: "3-14", validator: "closed" }] });
  net.on("/cosmos/staking/v1beta1/validators?", { validators: [{ operator_address: "operator", jailed: false, status: "BOND_STATUS_BONDED", tokens: "7500000" }] });
  net.on("/structs/reactor/3-12/stake-share", {
    reactorId: "3-12", validatorAddress: "operator", validatorTokens: "7500000", stakeDenominator: "30269648039", capBps: "3000", capActive: true,
    externalDepositHeadroom: "12961992017", bondedRedelegationHeadroom: "9073394411",
    commissionRepairPending: true, slashRevision: "3", reconciledSlashRevision: "2", ...fields,
  });
}

test("reactor room stays exact under the persistent cap and pending repair leaves stake admission separate", async () => {
  reactor();
  const body = await tool("reactors");
  assert.match(body.textContent, /12,961\.992017/);
  assert.match(body.textContent, /9,073\.394411/);
  assert.match(body.textContent, /stake cap is 30%/);
  assert.match(body.textContent, /commission repair pending/);
  assert.match(body.textContent, /4,800 W/);
  const alpha = nodes(body).find((n) => n.tag === "input");
  alpha.value = "12961.992018";
  alpha.fire("input");
  assert.doesNotMatch(body.textContent, /Estimated power/);
});

test("zero and unbounded deposit room differ and a mismatched validator cannot produce a quote", async () => {
  reactor({ externalDepositHeadroom: "0", bondedRedelegationHeadroom: "0" });
  assert.doesNotMatch((await tool("reactors")).textContent, /Estimated power|No cap/);
  reactor({ capActive: false, externalDepositHeadroom: "", bondedRedelegationHeadroom: "" });
  assert.match((await tool("reactors")).textContent, /No cap.*Estimated power/);
  reactor({ validatorAddress: "another" });
  assert.doesNotMatch((await tool("reactors")).textContent, /Estimated power|No cap/);
});

test("a guild member on another station gets the new connection estimate, independent of their current share", async () => {
  const player = { player: { Player: { guildId: guild.id, substationId: "4-1" }, gridAttributes: { load: "1", structsLoad: "7000000" } },
    effectivePower: { source: 1_000_000, diversity: { usablePrimaryCapacity: "0" } } };
  const body = await tool("guild", player);
  assert.match(body.textContent, /7,000 W for a new connection/);
  assert.match(body.textContent, /0\.000001 Alpha/);
  assert.match(body.textContent, /7,000 W against 7,000\.001 W of load\. Offline/);
});

test("guild totals count each entry station once and never substitute connections for members", async () => {
  net.on("/structs/guild?", { Guild: [guild, { ...guild, id: "0-21" }] });
  net.on("/guild/directory", { data: [{ guild_id: guild.id, members: 29 }] });
  const body = await tool("galaxy");
  assert.match(body.textContent, /Connections5Power shared35,000 W/);
  assert.match(body.textContent, /5 connections29/);
  assert.match(body.textContent, /5 connections—/);
});

test("switching off a generator subtracts only this player's output and leaves external power alone", async () => {
  net.on("/structs/struct_type?", { StructType: ["1", "14", "15", "20"].map((id) => ({
    id, type: id === "20" ? "FieldGenerator" : id, passiveDraw: id === "1" ? "50000" : "500000",
    buildLimit: "1", generatingRate: id === "20" ? "2" : "0",
  })) });
  net.on("/structs/infusion_by_destination/5-1?", { Infusion: ["1-1", "1-2"].map((ownerId) => ({
    ownerId, destinationId: "5-1", power: "2000000", commission: "0",
  })) });
  const player = {
    player: { Player: { id: "1-1" }, gridAttributes: { load: "0" } },
    structs: [{ Struct: { type: "20", owner: "1-1", id: "5-1" }, structAttributes: { isOnline: true } }],
    effectivePower: { usablePrimaryCapacity: 2_100_000, source: 0, load: 525_000 },
  };
  const body = await tool("power", player);
  assert.match(body.textContent, /0\.25 g covers its draw\. 1,500 W net to you/);
  button(body, "t20-").fire("click");
  assert.match(body.textContent, /Your own100.*Load25.*Free75 W/);
  button(body, "t20+").fire("click");
  button(body, "f20+").fire("click");
  assert.match(body.textContent, /Your own4,100.*Load525.*Free3,575 W/);
  net.on("/structs/infusion_by_destination/5-1?", {});
  const unknown = await tool("power", player);
  assert.match(unknown.textContent, /current output is unknown/);
  assert.ok(button(unknown, "t20-").getAttribute("disabled") != null);
});
