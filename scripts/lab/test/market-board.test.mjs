// Render the market against the same browser and LCD fixture as money.test.mjs.
// Capture the signing request before the wallet, then change chain state and run its landing callback.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { net, J, HTML } from "./browser/env.js";

const here = dirname(fileURLToPath(import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "lab-market-")), outfile = join(dir, "board.mjs");
after(() => rmSync(dir, { recursive: true, force: true }));
await build({
  stdin: { resolveDir: here, contents: `
    import { registerPower } from "../src/boards/power.js";
    import { registerBank } from "../src/boards/bank.js";
    import { registerMarket } from "../src/boards/market.js";
    import { saveAccount } from "../src/core.js";
    export { pageFor } from "../src/ui/nav.js";
    export { request } from "../src/ui/sign.js";
    export { S } from "../src/state.js";
    registerPower(); registerBank(); registerMarket(); saveAccount({ address: "test" });
  ` },
  bundle: true, platform: "node", format: "esm", target: "es2022", outfile, external: ["*signer.js"],
  plugins: [{ name: "market", setup(b) {
    b.onLoad({ filter: /src\/state\.js$/ }, () => ({ contents: `
      export const S = { account: { playerId: "1-2", address: "test" }, height: 100,
        player: { Player: { id: "1-2", guildId: "0-2" }, gridAttributes: { capacity: "1000000", load: "0", structsLoad: "1000000" } },
        effectivePower: { usablePrimaryCapacity: 800000, load: 1000000, source: 0 } };
      export const fresh = async () => S, refresh = fresh, reread = fresh;
      export const powerNumbers = () => S.effectivePower, vaultUalpha = () => 1000000, storedOre = () => 0;
      export const commandShip = () => null, typeName = () => "", flipSays = () => ({});
    ` }));
    b.onLoad({ filter: /src\/ui\/sign\.js$/ }, () => ({ contents: `
      export let request;
      export function signAndSend(opts) { request = opts; }
      export const signSheet = signAndSend;
    ` }));
  } }],
});

const lab = await import(pathToFileURL(outfile));
Object.defineProperty(N.prototype, "value", { get() { return this.attrs.value || ""; }, set(v) { this.attrs.value = v; } });
const nodes = (n) => [n, ...n.kids.flatMap(nodes)];
const button = (main) => nodes(main).find((n) => n.tag === "button" && n.textContent.includes("Review and sign"));
async function visit(path) {
  const route = lab.pageFor("#market/" + path), main = new N("main");
  await route.render(main, route);
  return main;
}
async function request(main, type) {
  const previous = lab.request;
  button(main).fire("click");
  await Promise.resolve();
  assert.notEqual(lab.request, previous, main.textContent);
  assert.equal(lab.request.msgs[0].typeUrl, "/structs.structs.Msg" + type);
  return lab.request;
}

const id = "10-5", offer = "/structs/provider/" + id, recovery = "/structs/provider-recovery/" + id;
const sweep = "/structs/sweep-preview/earn";
const missing = () => J({ code: 2, message: "codespace structs code 1050: object not found" }, 500);
function provider(flags = {}) {
  const Provider = { id, owner: "1-2", substationId: "4-1", rate: { amount: "1", denom: "ualpha" }, rateCapacity: "1000",
    consumerCancellationPenalty: "0.25", providerCancellationPenalty: "0.5", accessPolicy: "openMarket",
    capacityMinimum: "1000", capacityMaximum: "10000", durationMinimum: "1", durationMaximum: "100",
    collateralReserve: "10", pendingEarnings: "3", ...flags };
  net.reset();
  net.on("/blocks/latest", { block: { header: { height: "100" } } }).on(offer, { Provider, gridAttributes: { load: "1000", checkpointBlock: "99" } })
    .on("/structs/agreement_by_provider/" + id, { Agreement: [] })
    .on("/structs/provider_earnings_address/" + id, { internalAddressAssociation: [{ address: "earn" }] })
    .on(sweep, { providerId: id, coins: [], incomplete: false });
  return Provider;
}

test("33 agreements need another signed batch, then a verified recovery check", async () => {
  const p = provider(), agreements = Array.from({ length: 33 }, () => ({ capacity: "1000", startBlock: "90", endBlock: "110" }));
  net.on("/structs/agreement_by_provider/" + id, { Agreement: agreements });
  const first = await visit("offer/10-5/delete");
  assert.match(first.textContent, /33 agreements/);
  assert.match(first.textContent, /up to 32 agreements/);
  const a = await request(first, "ProviderDelete");
  p.closing = true;
  agreements.splice(0, 32);
  assert.match((await a.onLanded({ height: "100" })).text, /still closing/);
  assert.match((await visit("offer/10-5")).textContent, /Continue closing/);
  const b = await request(await visit("offer/10-5/delete"), "ProviderDelete");
  net.on(offer, missing).on(recovery, { recovery: { ownerId: "1-2", providerId: id } });
  assert.match((await b.onLanded({ height: "100" })).text, /provider-recover-balance 10-5/);
  assert.match((await visit("offer/10-5")).textContent, /payout to 1-2 is pending/);
  net.on(recovery, () => J({ code: 5, message: "no pending provider payout" }, 404));
  assert.match((await b.onLanded({ height: "100" })).text, /No recovery remains/);
});

test("failed provider or recovery reads after a landed delete never confirm completion", async () => {
  provider();
  const a = await request(await visit("offer/10-5/delete"), "ProviderDelete");
  assert.match((await a.onLanded({ height: "101" })).text, /could not be verified/);
  net.on(offer, () => HTML(502));
  assert.match((await a.onLanded({ height: "100" })).text, /could not be verified/);
  net.on(offer, missing).on(recovery, () => HTML(503));
  assert.match((await a.onLanded({ height: "100" })).text, /could not be verified/);
});

test("withdrawal previews the bounded sweep and checks both outstanding collateral and remaining coins", async () => {
  const p = provider();
  net.on(sweep, { providerId: id, coins: [{ denom: "ibc/ABC", amount: "44" }], incomplete: true });
  const page = await visit("offer/10-5/withdraw");
  assert.match(page.textContent, /44 ibc\/ABC/);
  assert.match(page.textContent, /sweep is incomplete/);
  assert.match(page.textContent, /0\.000003 Alpha unpaid/);
  const a = await request(page, "ProviderWithdrawBalance");
  assert.match((await a.onLanded({ height: "100" })).text, /More coins.*remains unpaid/);
  p.pendingEarnings = "";
  net.on(sweep, { providerId: id, coins: [], incomplete: true });
  assert.match((await a.onLanded({ height: "100" })).text, /incomplete/);
  net.on(sweep, () => HTML(502));
  assert.match((await a.onLanded({ height: "100" })).text, /could not be verified/);
  assert.equal(button(await visit("offer/10-5/withdraw")).getAttribute("aria-disabled"), "true");
});

test("a set-aside blocks new commitments and earnings release but permits existing pool withdrawals", async () => {
  provider({ reserveSetAside: true });
  assert.match((await visit("buy/10-5")).textContent, /reserve is set aside/);
  assert.equal(button(await visit("offer/10-5/withdraw")).getAttribute("aria-disabled"), "true");
  net.on(sweep, { providerId: id, coins: [{ denom: "ualpha", amount: "1" }], incomplete: false });
  const page = await visit("offer/10-5/withdraw");
  assert.match(page.textContent, /Checkpoints release nothing/);
  await request(page, "ProviderWithdrawBalance");
});

test("resize previews cancelled principal, fee and refund, and a closing seller pays the buyer", async () => {
  const p = provider();
  net.on("/structs/agreement/11-1", { Agreement: { id: "11-1", providerId: id, owner: "1-2", capacity: "1000", startBlock: "93", endBlock: "119" } });
  const page = await visit("agreement/11-1/power");
  const input = nodes(page).find((n) => n.tag === "input");
  input.value = "9"; input.fire("input");
  assert.match(page.textContent, /0\.000009 Alpha cancelled.*0\.000003 Alpha.*0\.000006 Alpha/);
  const req = await request(page, "AgreementCapacityIncrease");
  assert.match(req.summary, /settlement block/);
  input.value = "10"; input.fire("input");
  assert.equal(button(page).getAttribute("aria-disabled"), "true");
  p.closing = true;
  assert.equal(button(await visit("agreement/11-1/power")), undefined);
  const close = await visit("agreement/11-1/close");
  assert.match(close.textContent, /no buyer fee/);
  assert.match(close.textContent, /0\.000022 Alpha.*0\.000003 Alpha/);
});

test("a refreshed redemption keeps the selected guild, revalidates the balance and signs the exact minimum", async () => {
  net.reset();
  const token = { denom: "uguild.0-7", amount: "9000" };
  net.on("/blocks/latest", { block: { header: { height: "100" } } })
    .on("/structs/guild/0-7", { Guild: { id: "0-7", name: "Seven" } })
    .on("/structs/vault/1-2", { address: "mine" })
    .on("/balances/mine", { balances: [token, { denom: "uguild.0-2", amount: "3000000" }] })
    .on("/structs/guild_bank_collateral_address/0-7", { internalAddressAssociation: [{ address: "pool" }] })
    .on("/balances/pool", { balances: [{ denom: "ualpha", amount: "1000000" }] })
    .on("/supply/by_denom?denom=uguild.0-7", { amount: { denom: token.denom, amount: "1000000" } });
  const route = lab.pageFor("#guild/bank/0-7"), page = new N("main");
  await route.render(page, route);
  const refresh = nodes(page).find((n) => n.tag === "button" && n.textContent === "Get a new quote");
  const redeem = () => nodes(page).find((n) => n.tag === "button" && n.attrs.role !== "tab" && n.textContent === "Redeem");
  token.amount = "7000";
  await refresh.l.click[0]();
  assert.match(page.textContent, /You hold 0.007/);
  assert.equal(redeem().getAttribute("aria-disabled"), "true");
  token.amount = "9000";
  await refresh.l.click[0]();
  await redeem().l.click[0]();
  assert.match(lab.request.summary, /0.009 tokens.*uguild.0-7.*0.00891 Alpha/);
  assert.deepEqual(lab.request.msgs[0].value.amountToken, token);
  assert.equal(lab.request.msgs[0].value.minAmountAlpha, "8910");
});

test("the second substation signature rechecks power and requires review of a changed forecast", async () => {
  provider();
  const allocation = { id: "6-1", destinationId: "" };
  net.on("/structs/agreement/11-1", { Agreement: { id: "11-1", providerId: id, owner: "1-2", capacity: "100000", allocationId: "6-1", endBlock: "119" } })
    .on("/structs/allocation/6-1", { Allocation: allocation, gridAttributes: { power: "100000" } })
    .on("/structs/production/window", { window: { height: "100", chainId: "structstestnet-111" } })
    .on("/structs/player/1-2", { Player: { id: "1-2" }, gridAttributes: { capacity: "1000000", load: "0", structsLoad: "1000000", lastAction: "90" } })
    .on("/structs/owner/1-2/reactor-diversity", { stored: { ownerId: "1-2" }, usablePrimaryCapacity: "800000", infusionInventoryComplete: true, storedCapacity: "1000000" })
    .on("/structs/substation/4-7", { Substation: { id: "4-7", owner: "1-2" }, gridAttributes: { capacity: "100000", load: "0", connectionCount: "0", connectionCapacityMaximum: "20000" } });
  const page = await visit("connect/11-1");
  globalThis.CSS ||= { escape: (s) => s };
  nodes(page).find((n) => n.tag === "input" && n.value === "new").fire("change");
  assert.match(page.textContent, /offline, with 890 W/);
  const req = await request(page, "SubstationCreate");
  allocation.destinationId = "4-7";
  await req.onLanded({ events: [{ type: "structs.structs.EventSubstation", attributes: [{ value: JSON.stringify({ id: "4-7" }) }] }] });
  req.dec.landed();
  const move = () => nodes(page).find((n) => n.tag === "button" && n.textContent.includes("Connect me")).l.click[0]();
  await move();
  assert.equal(lab.request, req);
  assert.match(page.textContent, /forecast changed/);
  assert.match(page.textContent, /offline, with 820 W/);
  await move();
  assert.equal(lab.request.msgs[0].typeUrl, "/structs.structs.MsgSubstationPlayerConnect");
  assert.match(lab.request.summary, /offline, with 820 W/);
});

test("power forms show the diversity loss and refresh owner and amount on a copied infusion", async () => {
  const previous = lab.S.effectivePower;
  lab.S.effectivePower = { capacity: 2026666, load: 1000000, margin: 1026666, diversity: {
    initialized: true, livePortfolioComplete: true, infusionInventoryComplete: true, liveBonus: "106666", usableBonus: "106666",
    maxBonusBps: "5000", targetExtraReactors: "9", stored: { power: "1920000", squaredPower: "1843200000000", appliedBonus: "106666" } } };
  net.reset();
  net.on("/structs/vault/1-2", { address: "mine" })
    .on("/structs/guild/0-2", { Guild: { primaryReactorId: "3-1" } })
    .on("/structs/reactor/3-1", { Reactor: { id: "3-1", validator: "v1", defaultCommission: "0.04" } })
    .on("/params", { params: { unbonding_time: "86400s" } })
    .on("/delegations/mine", { delegation_responses: ["v1", "v2"].map((v) => ({ delegation: { validator_address: v }, balance: { amount: "1000000" } })) })
    .on("/unbonding_delegations", { unbonding_responses: [] })
    .on("/validators/", { validator: { status: "BOND_STATUS_BONDED", jailed: false } });
  const render = async (action) => {
    const route = lab.pageFor("#power/" + action), page = new N("main");
    await route.render(page, route);
    return page;
  };
  const input = (n, v) => { n.value = v; n.fire("input"); };
  try {
    const page = await render("defuse");
    input(nodes(page).find((n) => n.tag === "input" && n.attrs.type === "text"), "1");
    assert.match(page.textContent, /offline, with 960 W/);
    const req = await request(page, "ReactorDefuse");
    assert.match(req.summary, /offline, with 960 W/);
    const infuse = await render("infuse");
    const [amount, owner] = nodes(infuse).filter((n) => n.tag === "input" && n.attrs.type === "text");
    nodes(infuse).find((n) => n.tag === "input" && n.value === "other").fire("change");
    input(owner, "0-7");
    input(amount, "0.000003");
    assert.match(infuse.textContent, /reactor-infuse --owner-id 0-7.*v1 3ualpha/);
    input(amount, "");
    assert.doesNotMatch(infuse.textContent, /reactor-infuse/);
  } finally {
    lab.S.effectivePower = previous;
  }
});
