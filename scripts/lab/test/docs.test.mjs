// The docs pages' own logic: which commands get a Run button, ID lookup, and search order.
import test from "node:test";
import assert from "node:assert/strict";
import { toRead, readsIn, lookup, fieldsOf, fits } from "../src/docs/read.js";
import { buildIndex, rank, slug } from "../src/docs/search.js";

const me = { playerId: "1-42", fleetId: "9-42", address: "structs1abc" };
const path = (line, who = me) => { const r = toRead(line, who); return r && new URL(r.url).pathname; };

test("documented reads map to their REST paths", () => {
  assert.equal(path("structsd query structs player [player-id]"), "/structs/player/1-42");
  assert.equal(path("structsd query structs struct-type 14"), "/structs/struct_type/14");
  assert.equal(path("structsd query structs fleet --output json -- 9-7  # its fleet"), "/structs/fleet/9-7");
  assert.equal(path("structsd query structs guild-all"), "/structs/guild");
  assert.equal(path('curl -s "$API/structs/planet/2-1"        # any planet'), "/structs/planet/2-1");
  assert.equal(path('curl --fail --silent --show-error "$GUILD_API_BASE/api/guild/this"'), "/api/guild/this");
  assert.equal(path("curl -s https://public.testnet.structs.network/structs/player/1-1 | jq"), "/structs/player/1-1");
});

test("nothing that writes, chains commands or leaves these hosts can run", () => {
  for (const l of [
    "structsd tx structs planet-explore --from a -- [player-id]", "structsd query structs player 1-1 && rm -rf /", "structsd query bank balances x",
    "curl -X POST https://beta.playstructs.com/api/auth/signup", "curl -s -d '{}' https://beta.playstructs.com/api/x", "curl https://evil.example/structs/player/1-1",
    "curl https://public.testnet.structs.network.evil.example/x", "curl -O https://public.testnet.structs.network/structs/guild", "structsd query structs player ../../x",
    "structsd query structs production 5-1", "echo $(structsd query structs player 1-1)", "# structsd query structs player 1-1", "",
  ]) assert.equal(toRead(l, me), null, l);
});

test("a placeholder with no value is named, not sent", () => {
  assert.deepEqual(toRead("structsd query structs player [player-id]", {}).missing, ["player-id"]);
  assert.deepEqual(toRead("structsd query structs reactor [reactor-id]", me).missing, ["reactor-id"]);
  assert.equal(readsIn("structsd query structs player 1-1\nstructsd tx structs x\nstructsd query structs planet 2-1", me).length, 2);
});

test("a bare [id] is the ID of the thing asked for", () => {
  const who = { playerId: "1-42", planetId: "2-7" };
  assert.equal(path("structsd query structs player [id]", who), "/structs/player/1-42");
  assert.equal(path("structsd query structs planet [id]", who), "/structs/planet/2-7");
  assert.equal(path("structsd query structs vault [id]", who), "/structs/vault/1-42");
  assert.deepEqual(toRead("structsd query structs reactor [id]", who).missing, ["id"]);
});

test("IDs name their own kind", () => {
  assert.equal(lookup("2-15").kind, "planet");
  assert.equal(lookup(" 11-3 ").kind, "agreement");
  assert.equal(lookup("structs1ul8sd7nk573aw2gyzzwn2ahxqzrq0qg70en5e9").kind, "address");
  for (const bad of ["7-1", "1-", "hello", "1-2-3"]) assert.equal(lookup(bad), null, bad);
  assert.deepEqual(fieldsOf({ Planet: { id: "2-1", name: "", space: ["", ""] }, gridAttributes: { ore: "5" } }), [["id", "2-1"], ["ore", "5"]]);
});

test("power fits on exact milliwatts", () => {
  assert.equal(fits({ capacity: 1100000, load: 600000, draw: 500000 }).ok, true);
  assert.equal(fits({ capacity: 1100000, load: 600001, draw: 500000 }).ok, false);
});

test("search finds pages, facts, rules and errors, best first", () => {
  const ix = buildIndex({
    pages: [{ title: "Combat mechanics", text: "Damage and raids", url: "/knowledge/mechanics/combat.html", heads: ["Counter-attacks (`5-`)"] }, { title: "Raid", text: "Raids at every depth", url: "/raid/" }, { title: "Raid workflow example", text: "", url: "/examples/raid.html" }],
    facts: [{ id: "F.mine.steps", value: "3", unit: "consecutive windows", text: "Mining steps", home: "knowledge/mechanics/building.md" }],
    rules: [{ id: "R.raid.loot", statement: "A raid takes only stored ore. Nothing else.", home: "raid/index.md" }],
    errors: [{ source: "play/errors.md", match: "`cannot build while away` (1453)", meaning: "Fleet is away", fix: "Move home" }, { source: "api/error-codes.md", match: "x", meaning: "y", fix: "z" }],
  });
  assert.equal(ix.length, 7);
  assert.equal(rank(ix, "counter-attacks")[0].url, "/knowledge/mechanics/combat.html#counter-attacks-5-");
  assert.equal(slug("3. Explore your first planet (1 transaction)"), "3-explore-your-first-planet-1-transaction");
  assert.equal(rank(ix, "raid")[0].url, "/raid/");
  assert.equal(rank(ix, "while away")[0].type, "Error");
  assert.equal(rank(ix, "1453")[0].type, "Error");
  assert.equal(rank(ix, "f.mine.steps")[0].id, "F.mine.steps");
  assert.equal(rank(ix, "r.raid.loot")[0].url, "/raid/");
  assert.deepEqual(rank(ix, "zebra"), []);
  assert.deepEqual(rank(ix, "  "), []);
});

test("search answers the words people type", () => {
  const ix = buildIndex({
    pages: [
      { title: "Struct types: IDs, stats, and costs", text: "Every buildable struct", url: "/knowledge/entities/struct-types.html", find: "command ship, tank" },
      { title: "Glossary", text: "Look up a term", url: "/reference/glossary.html", terms: [["Ambit", "One of four combat layers"]] },
      { title: "Raid", text: "Take a planet's stored ore", url: "/raid/", heads: ["Substantial losses"] },
      { title: "Guild Query Endpoints", text: "", url: "/api/queries/guild.html" }, { title: "Guild banking", text: "", url: "/knowledge/economy/guild-banking.html" },
    ],
    facts: [{ id: "F.mine.steps", value: "3", unit: "consecutive windows", text: "How long mining takes" }],
    rules: [{ id: "R.x", statement: "Skills are mirrored.", home: ".cursor/skills/structs-guild/SKILL.md" }],
  });
  assert.equal(rank(ix, "my planet was raided")[0].url, "/raid/");
  assert.equal(rank(ix, "ambits")[0].url, "/reference/glossary.html#ambit");
  assert.deepEqual(rank(ix, "tank").map((r) => r.url), ["/knowledge/entities/struct-types.html"]); // not "Substantial"
  assert.equal(rank(ix, "guild")[0].url, "/knowledge/economy/guild-banking.html"); // the game before its API
  assert.equal(rank(ix, "guild api")[0].url, "/api/queries/guild.html");
  assert.equal(rank(ix, "how to mine")[0].id, "F.mine.steps");
  assert.equal(rank(ix, "f.mine.steps")[0].url, "/reference/facts#:~:text=F.mine.steps");
  assert.equal(rank(ix, "mirrored")[0].url, "/skills/structs-guild/SKILL.html");
});

test("a plain jq path narrows the answer, and anything cleverer does not", () => {
  assert.deepEqual(toRead("curl -s https://public.testnet.structs.network/cosmos/base/tendermint/v1beta1/node_info | jq -r .application_version.version", {}).pick, ["application_version", "version"]);
  assert.equal(toRead("structsd query structs player 1-1 -o json | jq '.Player | keys'", {})?.pick, undefined);
});

test("search understands a question: the page's own phrases, everyday words, body words and pasted errors", () => {
  const ix = buildIndex({
    pages: [
      { title: "Your operator's guide", url: "/COMMANDER", text: "What your agent does.", find: "stop agent, lose money" },
      { title: "Agents", url: "/agents", text: "Every agent." },
      { title: "Raid", url: "/raid/", text: "Take stored ore." },
      { title: "The network", url: "/network", text: "Validators." },
    ],
    errors: [
      { source: "play/errors.md", match: "`account … not found` / `key not found`", meaning: "Never used", fix: "Join" },
      { source: "play/errors.md", match: "`404 not found`", meaning: "No page", fix: "Look" },
    ],
    words: { "/network": "genesis block pace", "/raid/": "siege loot" },
  });
  assert.equal(rank(ix, "how do i stop my agent")[0].url, "/COMMANDER"); // the phrase, with a word in between
  assert.equal(rank(ix, "someone stole my ore")[0].url, "/raid/");
  assert.equal(rank(ix, "genesis")[0].url, "/network"); // only the body says it
  assert.match(rank(ix, "rpc error: desc = account structs1abc not found: key not found")[0].title, /^account/);
});
