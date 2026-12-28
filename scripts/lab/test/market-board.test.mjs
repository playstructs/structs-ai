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
    export { forget, el } from "../src/core.js";
    export { renderMarket } from "../src/boards/market.js";
    export { ECONOMY } from "../src/docs/economy.js";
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

function bankFixture() {
  net.reset();
  const token = { denom: "uguild.0-7", amount: "9000" };
  net.on("/structs/production/window", { window: { height: "100", chainId: "structstestnet-111" } })
    .on("/structs/guild/0-7", { Guild: { id: "0-7", name: "Seven", bankConvertInFee: "0", bankConvertOutFee: "0" } })
    .on("/structs/vault/1-2", { address: "mine" })
    .on("/balances/mine", { balances: [{ denom: "uguild.0-2", amount: "3000000" }], pagination: { next_key: "+/=" } })
    .on("/balances/mine?pagination.limit=1000&pagination.key=%2B%2F%3D", { balances: [token, { denom: "ualpha", amount: "12000000" }] })
    .on("/structs/guild_bank_collateral_address/0-7", { internalAddressAssociation: [{ address: "pool", objectId: "0-7" }] })
    .on("/spendable_balances/pool/by_denom?denom=ualpha", { balance: { denom: "ualpha", amount: "1000000" } })
    .on("/supply/by_denom?denom=uguild.0-7", { amount: { denom: token.denom, amount: "1000000" } });
  return token;
}
async function bankPage() {
  const route = lab.pageFor("#guild/bank/0-7"), page = new N("main");
  await route.render(page, route);
  return page;
}
const bankEvent = (kind, amountAlpha, amountToken, overrides) => ({
  type: "structs.structs.EventGuildBank" + kind,
  attributes: [{ key: `eventGuildBank${kind}Detail`, value: JSON.stringify({ guildId: "0-7", playerId: "1-2", amountAlpha, amountToken, fee: "0", ...overrides }) }],
});
const landed = async (...events) => (await lab.request.onLanded({ events, height: "101", txhash: "TEST" })).text;

test("a refreshed redemption keeps the selected guild, revalidates the balance and signs the exact minimum", async () => {
  const token = bankFixture(), page = await bankPage();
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
  const receipt = bankEvent("Redeem", "8945", "9000", { fee: "55" });
  // An unrelated vault delta after signing cannot change the receipt.
  net.on("/balances/mine", { balances: [{ denom: "ualpha", amount: "90000000" }] });
  assert.match(await landed(receipt), /0\.008945 Alpha paid into your vault in block 101.*0\.000055 Alpha in fees/);
  assert.match(await landed(bankEvent("Redeem", "8945", "9000", { fee: undefined })), /Could not verify/);
  for (const events of [[], [receipt, receipt], [bankEvent("Redeem", "8900", "9000")], [bankEvent("Redeem", "8945", "9000", { playerId: "1-3" })]]) {
    assert.match(await landed(...events), /Could not verify.*TEST/);
  }
});

test("bank purchases enforce the minimum and confirm minted tokens from the committed event", async () => {
  bankFixture();
  const page = await bankPage();
  nodes(page).find((n) => n.attrs?.role === "tab" && n.textContent === "Buy with Alpha").fire("click");
  const [amount, floor] = nodes(page).filter((n) => n.tag === "input");
  const buy = () => nodes(page).find((n) => n.tag === "button" && n.textContent === "Buy tokens");
  amount.value = "10.0000001";
  amount.fire("input");
  assert.equal(buy().getAttribute("aria-disabled"), "true");
  amount.value = "10";
  amount.fire("input");
  assert.equal(floor.value, "9.9");
  floor.value = "18446744073709.551616";
  floor.fire("input");
  assert.equal(buy().getAttribute("aria-disabled"), "true");
  floor.value = "9.900001";
  floor.fire("input");
  await buy().l.click[0]();
  assert.equal(lab.request.msgs[0].value.minAmountToken, "9900001");
  assert.match(await landed(bankEvent("Convert", "10000000", "9999987", { fee: "13" })), /9\.999987 tokens paid.*0\.000013 Alpha in fees/);
  assert.match(await landed(bankEvent("Convert", "10000000", "9999987", { guildId: "0-8" })), /Could not verify/);
});

test("moving a key balance checks the committed transfer even when vault balances are unavailable", async () => {
  bankFixture();
  net.on("/spendable_balances/test", { balance: { denom: "uguild.0-7", amount: "42" } })
    .on("/balances/mine?pagination.limit=1000&", {});
  const page = await bankPage();
  assert.match(page.textContent, /Your tokensunknown/);
  await nodes(page).find((n) => n.tag === "button" && n.textContent === "Move them").l.click[0]();
  const transfer = (recipient) => ({ type: "transfer", attributes: [
    { key: "sender", value: "test" }, { key: "recipient", value: recipient }, { key: "amount", value: "42uguild.0-7" },
  ] });
  assert.match(await landed(transfer("mine")), /0\.000042 tokens paid/);
  assert.match(await landed(transfer("other")), /Could not verify/);
});

test("an unavailable supply or fee never produces a free trade or a zero payout", async () => {
  for (const [path, val] of [["/supply/by_denom", {}], ["/structs/guild/0-7", { Guild: { id: "0-7" } }]]) {
    bankFixture();
    net.on(path, val);
    const page = await bankPage();
    assert.match(page.textContent, /Quote unavailable/);
    assert.doesNotMatch(page.textContent, /redeem for 0 Alpha|charges no fee/);
    const redeem = nodes(page).find((n) => n.tag === "button" && n.attrs.role !== "tab" && n.textContent === "Redeem");
    assert.equal(redeem.getAttribute("aria-disabled"), "true");
  }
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

const voucher = "ibc/" + "AB".repeat(32);
const edit = (input, value) => { input.value = value; input.fire("input"); };
function station(id, grid = {}) {
  net.on("/structs/substation/" + id, { Substation: { id, owner: "1-2" },
    gridAttributes: { capacity: "2000000", load: "0", connectionCount: "0", ...grid } });
}

test("unpriced voucher matches keep exact bundles, duration, totals and forecasts through signing", async () => {
  lab.forget();
  const p = provider({ rateCapacity: "1500", capacityMinimum: "1500", capacityMaximum: "1550",
    rate: { amount: "9007199254740993", denom: voucher } });
  station("4-1");
  station("4-7", { capacity: "500000", connectionCount: "2", connectionCapacity: "225000", connectionCapacityMaximum: "225100" });
  net.on("/structs/provider?", { Provider: [p] })
    .on("/structs/vault/1-2", { address: "mine" })
    .on("/balances/mine", { balances: [{ denom: voucher, amount: "63050394783186951" }] });
  lab.S.player.Player.substationId = "4-7";
  try {
    const list = new N("main");
    await lab.renderMarket(list);
    const [w, b] = nodes(list).filter((n) => n.tag === "input");
    edit(w, "1.35"); edit(b, "7");
    assert.match(list.textContent, /Alpha value unknown/);
    assert.doesNotMatch(list.textContent, /No offer|from that guild/);
    assert.match(list.textContent, /1\.5 W gross → 1\.35 W usable/);
    assert.ok(list.textContent.includes("63,050,394,783,186,951 " + voucher));
    const href = nodes(list).find((n) => n.attrs?.href?.startsWith("#market/buy/")).attrs.href;
    assert.equal(href, "#market/buy/10-5/1.5/7");
    const page = await visit(href.slice("#market/".length));
    assert.match(page.textContent, /1\.35 W usable.*801\.35 W total.*offline/);
    assert.match(page.textContent, /225 W to 225\.1 W.*online/);
    assert.match(page.textContent, /full voucher trace/);
    const a = await request(page, "AgreementOpen");
    assert.equal(String(a.msgs[0].value.capacity), "1500");
    assert.equal(String(a.msgs[0].value.duration), "7");
    assert.ok(a.summary.includes("63,050,394,783,186,951 " + voucher));
    const [capacity, blocks] = nodes(page).filter((n) => n.tag === "input");
    edit(capacity, "1.5001");
    assert.equal(button(page).getAttribute("aria-disabled"), "true");
    edit(capacity, "1.5"); edit(blocks, "7.5");
    assert.equal(button(page).getAttribute("aria-disabled"), "true");
  } finally { delete lab.S.player.Player.substationId; lab.forget(); }
});

test("a free offer needs no balance or conversion and the source cannot be a destination", async () => {
  provider({ rate: { amount: "0", denom: "uguild.0-4" } });
  station("4-1");
  net.on("/structs/vault/1-2", { address: "mine" }).on("/balances/mine", { balances: [] });
  lab.S.player.Player.substationId = "4-1";
  try {
    const page = await visit("buy/10-5/1/1");
    assert.match(page.textContent, /Free/);
    assert.match(page.textContent, /cannot send this power back/);
    assert.doesNotMatch(page.textContent, /under 0\.001|Buy some with Alpha/);
    await request(page, "AgreementOpen");
    net.on("/structs/agreement/11-1", { Agreement: { id: "11-1", owner: "1-2", providerId: id, capacity: "1000", allocationId: "6-1", endBlock: "101" } })
      .on("/structs/allocation/6-1", { Allocation: { id: "6-1", sourceObjectId: "4-1" } });
    assert.equal(nodes(await visit("connect/11-1")).some((n) => n.value === "into:4-1"), false);
  } finally { delete lab.S.player.Player.substationId; lab.forget(); }
});

test("sell signs the chosen currency, exact base price and fractional-watt bundle", async () => {
  provider(); station("4-1");
  net.on("/substation/owner/", { success: true, data: [{ id: "4-1" }] });
  const page = await visit("sell");
  const inputs = nodes(page).filter((n) => n.tag === "input");
  inputs.find((n) => n.value === "custom").fire("change");
  const [asset, bundle, price, min, max] = inputs.filter((n) => n.attrs.type === "text");
  edit(asset, "ibc/ABC");
  assert.equal(button(page).getAttribute("aria-disabled"), "true");
  edit(asset, voucher); edit(bundle, "1.5"); edit(price, "9007199254740993"); edit(min, "1.5"); edit(max, "3");
  assert.doesNotMatch(page.textContent, /millionth|Guild 0-2 controls/);
  const a = await request(page, "ProviderCreate");
  assert.equal(a.msgs[0].value.rate.denom, voucher);
  assert.equal(a.msgs[0].value.rate.amount, "9007199254740993");
  assert.equal(String(a.msgs[0].value.rateCapacity), "1500");
  assert.equal(String(a.msgs[0].value.capacityMinimum), "1500");
  edit(asset, "uguild.0-7"); edit(price, "0");
  assert.match(page.textContent, /Guild 0-7 controls/);
  const b = await request(page, "ProviderCreate");
  assert.equal(b.msgs[0].value.rate.denom, "uguild.0-7");
  assert.equal(b.msgs[0].value.rate.amount, "0");
  lab.forget();
});

test("rent tool compares usable output at exact blocks and handles a free or invalid price", async () => {
  net.reset();
  const body = new N("div");
  await lab.ECONOMY.rent[1](body, { h: lab.el });
  assert.match(body.textContent, /1,800,000 mW usable.*0\.1 Alpha.*1\.875 Alpha/);
  const [power, blocks, bundle, price] = nodes(body).filter((n) => n.tag === "input");
  edit(price, "0");
  assert.match(body.textContent, /Free/);
  assert.doesNotMatch(body.textContent, /Infinity|ten years|rent totals/);
  edit(price, "9007199254740993"); edit(blocks, "7");
  assert.match(body.textContent, /126,100,789,566\.373902 Alpha/);
  edit(power, "0.0000001");
  assert.match(body.textContent, /Enter positive whole mW/);
  edit(bundle, "0.000001"); edit(power, "0.000001");
  assert.match(body.textContent, /delivers no usable power/);
});

test("missing prices never become free, mixed offers distinguish gross quotes from unknown rates", async () => {
  lab.forget();
  const missing = provider({ rate: { denom: "ualpha" } });
  assert.match((await visit("buy/10-5")).textContent, /Price unavailable/);
  lab.forget();
  const rates = [{ denom: voucher, amount: "5" }, { denom: "uguild.0-9", amount: "3" }, { denom: "ualpha", amount: "1" }];
  net.on("/structs/provider?", { Provider: rates.map((rate, i) => ({ ...missing, rate, id: "10-" + (i + 1) })) })
    .on("/guild-bank", { success: true, data: [{ guild_id: "0-9", denom: "uguild.0-9", supply: "20", collateral: "10" }] });
  const list = new N("main");
  await lab.renderMarket(list);
  const [w, b] = nodes(list).filter((n) => n.tag === "input");
  edit(w, "1"); edit(b, "5");
  assert.match(list.textContent, /3 matches\. 2 comparable/);
  assert.match(list.textContent, /Alpha value unknown/);
  assert.match(list.textContent, /0\.00003 guild 0-9 tokens/);
  assert.match(list.textContent, /0\.00001 Alpha/);
  assert.ok(list.textContent.includes("50 " + voucher));
  lab.forget();
});
