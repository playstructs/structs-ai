// The join flow against a mock guild API and chain on localhost. Creates nothing on the
// real network. Needs the script's dependency: npm ci --prefix .cursor/skills/structs-onboarding/scripts
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { cp, mkdir, mkdtemp, readFile, rm, stat, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { test, before, after, beforeEach } from "node:test";

const SCRIPTS = join(dirname(fileURLToPath(import.meta.url)), "../../.cursor/skills/structs-onboarding/scripts");
let root, home, server, base, posts, players, signupMode, station;

before(async () => {
  server = createServer(async (req, res) => {
    const json = (code, body) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };
    const path = req.url.split("?")[0];
    if (path === "/structs/guild/0-1") return json(200, { Guild: { id: "0-1", name: "Test Guild", endpoint: `${base}/guild.json`, entrySubstationId: "4-1" } });
    if (path === "/structs/guild/0-2") return json(200, { Guild: { id: "0-2", name: "", endpoint: `${base}/empty.json` } });
    if (path === "/structs/guild") return json(200, { Guild: [{ id: "0-2", endpoint: `${base}/empty.json` }, { id: "0-1", endpoint: `${base}/guild.json`, entrySubstationId: "4-1" }] });
    if (path === "/guild.json") return json(200, { guild: { id: "0-1", services: { guild_api: `${base}/api/` } } });
    if (path === "/empty.json") return json(200, { guild: { id: "0-2", services: { guildApi: "" } } });
    if (path === "/api/guild/this") return json(200, { data: { id: "0-1" } });
    if (path === "/structs/substation/4-1") return json(200, station);
    if (path === "/cosmos/base/tendermint/v1beta1/node_info") return json(200, { default_node_info: { network: "test-1" } });
    if (path === "/structs/player/1-42") return json(200, { Player: { id: "1-42" } });
    if (path.startsWith("/structs/address/")) {
      const address = path.split("/").pop();
      return json(200, { address, playerId: players.get(address) ?? "", permissions: "0", proofNonce: "0" });
    }
    if (path === "/api/auth/signup" && req.method === "POST") {
      let body = "";
      for await (const chunk of req) body += chunk;
      const payload = JSON.parse(body);
      posts.push(payload);
      if (signupMode === "html") { res.writeHead(404, { "Content-Type": "text/html" }); return res.end("<html>nope</html>"); }
      players.set(payload.primary_address, "1-42");
      return signupMode === "exists" ? json(409, { errors: { resource_already_exists: "yes" } }) : json(202, { success: true });
    }
    json(404, {});
  });
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

beforeEach(async () => {
  if (root) await rm(root, { recursive: true, force: true });
  root = await mkdtemp(join(tmpdir(), "structs-join-"));
  home = join(root, "home");
  for (const dir of ["home", "config", "memory", "s"]) await mkdir(join(root, dir));
  await writeFile(join(root, "config/operator.example.md"), "");
  for (const f of ["create-player.mjs", "delegate-key.mjs"]) await cp(join(SCRIPTS, f), join(root, "s", f));
  await symlink(join(SCRIPTS, "node_modules"), join(root, "s/node_modules"));
  posts = [];
  players = new Map();
  signupMode = "ok";
  station = {
    Substation: { id: "4-1" },
    gridAttributes: { capacity: "16358043", load: "0", connectionCount: "2", connectionCapacityMaximum: "0", connectionCapacity: "7361119" },
  };
});
after(() => rm(root, { recursive: true, force: true }));

const keyPath = () => join(home, ".structs/agent-keys/player.mnemonic");
const setChoice = value => writeFile(join(root, "config/operator.md"), `---\ncreate_player: ${value}   # note\n---\n`);

function run(...args) {
  return new Promise(done => {
    const env = { PATH: process.env.PATH, HOME: home };
    const child = spawn(process.execPath, [join(root, "s/create-player.mjs"), "--reactor-api", base, ...args], { env, cwd: root });
    let out = "", err = "";
    child.stdout.on("data", d => { out += d; });
    child.stderr.on("data", d => { err += d; });
    child.on("close", code => done({ code, json: JSON.parse(out), all: out + err }));
  });
}

test("without --yes it only plans: no key, no POST", async () => {
  const { code, json } = await run("--username", "ferro-7");
  assert.equal(code, 0);
  assert.equal(json.status, "plan");
  assert.match(json.ask_your_operator, /Test Guild \(0-1\).*"ferro-7"/);
  assert.equal(json.guild.power_per_member_watts, 7361);
  assert.equal(json.guild.power_if_joined_milliwatts, "4907412");
  assert.equal(posts.length, 0);
  await assert.rejects(stat(keyPath()));
});

test("--yes creates the player, with a valid signature and a private key file", async () => {
  const { code, json, all } = await run("--yes", "--username", "ferro-7");
  assert.equal(code, 0, all);
  assert.equal(json.status, "created");
  assert.ok(json.next.includes("structsd query structs player 1-42"));
  assert.doesNotMatch(json.next.join(" "), /planet-explore/);
  assert.equal(json.player_id, "1-42");

  const phrase = await readFile(keyPath(), "utf8");
  assert.equal(phrase.split(" ").length, 24);
  assert.ok(!phrase.endsWith("\n"), "structsd --source rejects a trailing newline");
  assert.equal((await stat(keyPath())).mode & 0o777, 0o600);
  assert.ok(!all.includes(phrase.split(" ").slice(0, 4).join(" ")), "the phrase must never be printed");

  const [post] = posts;
  assert.equal(post.username, "ferro-7");
  assert.match(post.pubkey, /^[0-9a-f]{66}$/);
  assert.match(post.signature, /^[0-9a-f]{128}$/);
  const { Secp256k1, Secp256k1Signature, sha256 } = createRequire(join(SCRIPTS, "package.json"))("@cosmjs/crypto");
  const digest = sha256(new TextEncoder().encode(`GUILD0-1ADDRESS${post.primary_address}NONCE0`));
  const signature = Secp256k1Signature.fromFixedLength(Buffer.from(post.signature, "hex"));
  assert.ok(await Secp256k1.verifySignature(signature, digest, Buffer.from(post.pubkey, "hex")));

  const saved = JSON.parse(await readFile(join(root, "memory/player.json"), "utf8"));
  assert.deepEqual(saved, { playerId: "1-42", primaryAddress: post.primary_address, keyName: "structs-agent", guildId: "0-1" });
});

test("running twice finds the same player instead of making another", async () => {
  await run("--yes");
  const { json } = await run("--yes");
  assert.equal(json.status, "already_joined");
  assert.equal(json.player_id, "1-42");
  assert.equal(posts.length, 1);
  // A home fleet and depleted active planet can make exploration destructive.
  assert.ok(json.next.includes("structsd query structs player 1-42"));
  assert.ok(json.next.includes("structsd query structs production-by-player 1-42"));
  assert.match(json.next.join(" "), /pending receipts/);
  assert.doesNotMatch(json.next.join(" "), /keys add|--recover|explore|structsd tx|join.sh/);
});

test("a saved player blocks replacement signup if the default key is missing", async () => {
  await writeFile(join(root, "memory/player.json"), JSON.stringify({ playerId: "1-42", planetId: "2-3" }));
  const { code, json } = await run("--yes");
  assert.equal(code, 1);
  assert.match(json.error, /memory\/player.json/);
  assert.equal(posts.length, 0);
  await assert.rejects(stat(keyPath()));
});

test("a malformed address binding cannot trigger another signup", async () => {
  signupMode = "html";
  await run("--yes");
  players.set(posts[0].primary_address, "invalid");
  assert.match((await run("--yes")).json.error, /Invalid address binding/);
  assert.equal(posts.length, 1);
});

test("a failed signup keeps the key, and the retry uses it", async () => {
  signupMode = "html";
  const failed = await run("--yes");
  assert.equal(failed.code, 1);
  assert.match(failed.json.resume, /same command/);
  signupMode = "exists";
  const { json } = await run("--yes");
  assert.equal(json.status, "created");
  assert.equal(posts[0].primary_address, posts[1].primary_address);
});

test("operator_only stops an agent and lets the operator through", async () => {
  await setChoice("operator_only");
  const blocked = await run("--yes");
  assert.equal(blocked.code, 1);
  assert.match(blocked.json.error, /operator_only/);
  assert.equal(posts.length, 0);
  await assert.rejects(stat(keyPath()));
  assert.equal((await run("--yes", "--operator")).json.status, "created");
});

test("pre_approved is reported, and still changes nothing until --yes", async () => {
  await setChoice("pre_approved");
  const { json } = await run();
  assert.equal(json.status, "plan");
  assert.equal(json.ask_your_operator, undefined);
  assert.equal(posts.length, 0);
});

test("ask_first requires a fresh signup decision even with standing approval", async () => {
  await writeFile(join(root, "config/operator.md"), '---\nautonomy: "ask_first" # every signature\ncreate_player: pre_approved\n---\n');
  const { json } = await run();
  assert.equal(json.status, "plan");
  assert.match(json.ask_your_operator, /Structs terms/);
  assert.match(json.next, /ask_first.*fresh approval/);
  assert.equal(posts.length, 0);
  await assert.rejects(stat(keyPath()));
});

test("bad input is refused before anything is sent", async () => {
  assert.match((await run("--yes", "--username", "no spaces")).json.error, /3-20 characters/);
  assert.match((await run("--yes", "--guild-id", "0-2")).json.error, /no automatic signup/);
  assert.match((await run("--yse")).json.error, /Unknown option/);
  await setChoice("sure");
  assert.match((await run()).json.error, /create_player: sure/);
  assert.equal(posts.length, 0);
});

test("--list-guilds puts guilds that sign players up first", async () => {
  const { json } = await run("--list-guilds");
  assert.deepEqual(json.guilds.map(g => [g.id, g.signup]), [["0-1", "yes"], ["0-2", "no"]]);
  assert.deepEqual(json.guilds.map(g => g.power_if_joined_milliwatts), ["4907412", null]);
});

test("guild lists and plans distinguish current share from power after joining", async () => {
  station.gridAttributes = { capacity: "1222223", connectionCount: "1", load: "0", connectionCapacityMaximum: "0", connectionCapacity: "1100000" };
  const { json } = await run("--list-guilds");
  assert.equal(json.guilds[0].power_per_member_watts, 1100);
  assert.equal(json.guilds[0].power_if_joined_milliwatts, "550000"); // below the 575 W starter budget
  const project = async fields => {
    Object.assign(station.gridAttributes, fields);
    return (await run()).json.guild.power_if_joined_milliwatts;
  };
  assert.equal(await project({ capacity: "2400000" }), "1080000");
  assert.equal(await project({ connectionCount: "2" }), "720000"); // one player and an empty depot
  assert.equal(await project({ load: "10001" }), "716666");
  assert.equal(await project({ connectionCapacityMaximum: "575001" }), "575001");
  assert.equal(await project({ load: "3000000" }), "0");
  assert.equal(await project({ capacity: "18446744073709551615", load: "0", connectionCount: "0", connectionCapacityMaximum: "0" }), "16602069666338596453");
  station.Substation.deletionPending = true;
  assert.equal(await project({}), "0");
  assert.equal(posts.length, 0);
});

test("unreadable or incomplete station data never promises supply", async () => {
  for (const field of Object.keys(station.gridAttributes)) {
    const previous = station.gridAttributes[field];
    delete station.gridAttributes[field];
    assert.equal((await run()).json.guild.power_if_joined_milliwatts, null, field);
    station.gridAttributes[field] = previous;
  }
  station.gridAttributes.load = "-1";
  assert.equal((await run()).json.guild.power_if_joined_milliwatts, null);
  station.gridAttributes.load = "0";
  station.Substation.id = "4-99";
  assert.equal((await run()).json.guild.power_if_joined_milliwatts, null);
});

/** Run delegate-key.mjs against the mock chain. */
const delegate = (...args) => new Promise((done) => {
  const child = spawn(process.execPath, [join(root, "s/delegate-key.mjs"), "--reactor-api", base, "--key-file", join(root, "delegate.mnemonic"), ...args], { env: { ...process.env, HOME: home } });
  let out = "";
  child.stdout.on("data", (d) => { out += d; });
  child.stderr.on("data", (d) => { out += d; });
  child.on("close", (code) => done({ code, out, json: JSON.parse(out) }));
});

test("delegate-key prepares a key whose proof verifies, sends nothing and never shows the phrase", async () => {
  const need = createRequire(join(SCRIPTS, "package.json"));
  const { Secp256k1, Secp256k1Signature, sha256 } = need("@cosmjs/crypto");
  const { code, out, json } = await delegate("--player-id", "1-42", "--permissions", "6291457");
  assert.equal(code, 0);
  assert.equal(json.sent, false);
  assert.equal(posts.length, 0);
  const file = join(root, "delegate.mnemonic"), phrase = await readFile(file, "utf8");
  assert.equal((await stat(file)).mode & 0o777, 0o600);
  assert.ok(!out.includes(phrase.split(" ").slice(0, 3).join(" ")), "the phrase stays in its file");
  assert.equal(json.signed_text, `CHAINtest-1|REGISTERADDRESSPLAYER1-42ADDRESS${json.address}NONCE0`);
  const [, player, address, pubkey, proof, bits] = json.register.match(/-- (\S+) (\S+) ([0-9a-f]{66}) ([0-9a-f]{128}) (\d+)$/);
  assert.deepEqual([player, address, bits], ["1-42", json.address, "6291457"]);
  const signature = Secp256k1Signature.fromFixedLength(Buffer.from(proof, "hex"));
  assert.ok(await Secp256k1.verifySignature(signature, sha256(Buffer.from(json.signed_text)), Buffer.from(pubkey, "hex")));
  const again = await delegate("--player-id", "1-42");
  assert.equal(again.json.address, json.address, "an existing key file is reused");
  assert.equal(again.json.key_file_created, false);
});

test("delegate-key refuses an unknown player, bad permissions and a key that already belongs to someone", async () => {
  assert.match((await delegate("--player-id", "1-99")).json.error, /no player 1-99/);
  assert.match((await delegate("--player-id", "1-42", "--permissions", "0")).json.error, /1 to 33554431/);
  await assert.rejects(stat(join(root, "delegate.mnemonic")), "no key is made for a refused request");
  const { json } = await delegate("--player-id", "1-42");
  players.set(json.address, "1-7");
  assert.match((await delegate("--player-id", "1-42")).json.error, /already belongs to player 1-7/);
});
