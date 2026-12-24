// The built files in assets/lab/ (the Lab, and the docs pages' own script): each entry stays inside its budget, every chunk an output
// imports exists and none is left over, the heavy code stays out of the entry, and every
// message the builder offers has a codec. CI runs this, then rebuilds and diffs assets/lab/.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const lab = resolve(here, "..");
const out = resolve(lab, "../../assets/lab");
const src = join(lab, "src");

/** The entry's budget. It was 1,077 KB as one file; split, it is about 130 KB. */
const ENTRY_BUDGET = 200 * 1024;
/** The docs entry loads on every page, so it stays small; the chain, the signer and the tools are chunks. */
const DOCS_BUDGET = 24 * 1024;
/** Everything the Lab can ever load, chunks included. Nobody downloads it all: it guards against a second copy of a library. */
const TOTAL_BUDGET = 1330 * 1024;

const chunkFiles = () => readdirSync(join(out, "chunks")).filter((f) => f.endsWith(".js"));
const importsOf = (code) => [...code.matchAll(/(?:from|import)\s*\(?\s*"(\.\/[^"]+\.js)"/g)].map((m) => m[1]);

test("the entry is inside its budget", () => {
  const size = statSync(join(out, "lab.js")).size;
  assert.ok(size <= ENTRY_BUDGET, `assets/lab/lab.js is ${(size / 1024).toFixed(1)} KB; the budget is ${ENTRY_BUDGET / 1024} KB. Load the new code with import() (see BOARDS in src/main.js).`);
  const docs = statSync(join(out, "docs.js")).size;
  assert.ok(docs <= DOCS_BUDGET, `assets/lab/docs.js is ${(docs / 1024).toFixed(1)} KB; the budget is ${DOCS_BUDGET / 1024} KB. Load the new code with import().`);
  const total = size + docs + chunkFiles().reduce((n, f) => n + statSync(join(out, "chunks", f)).size, 0);
  assert.ok(total <= TOTAL_BUDGET, `the Lab is ${(total / 1024).toFixed(1)} KB in all; the budget is ${TOTAL_BUDGET / 1024} KB`);
});

test("every chunk an output imports exists, and none is left over", () => {
  const files = ["lab.js", "docs.js", ...chunkFiles().map((f) => `chunks/${f}`)];
  const reached = new Set(["lab.js", "docs.js"]);
  const queue = ["lab.js", "docs.js"];
  while (queue.length) {
    const f = queue.shift();
    const code = readFileSync(join(out, f), "utf8");
    for (const spec of importsOf(code)) {
      const target = join(dirname(f), spec).replace(/^\.\//, "");
      assert.ok(files.includes(target), `${f} imports ${spec}, which is not in assets/lab/`);
      if (!reached.has(target)) { reached.add(target); queue.push(target); }
    }
  }
  assert.deepEqual(files.filter((f) => !reached.has(f)), [], "chunks no output imports (a stale build): run npm run build");
});

test("chunk names are stable: a module's name and a content hash", () => {
  for (const f of chunkFiles()) assert.match(f, /^[a-z][a-z-]*-[A-Z0-9]{8}\.js$/, f);
  for (const name of ["signer", "watch", "codex", "newcomer", "market", "guild", "guild-demo", "operator-demo", "parts", "power", "guest-run", "tools", "search", "state"]) {
    assert.ok(chunkFiles().some((f) => f.startsWith(`${name}-`)), `no ${name} chunk: is it still loaded with import()?`);
  }
});

test("the signing stack, the NATS client and the boards stay out of the entry", () => {
  const imports = (file) => [...readFileSync(join(src, file), "utf8").matchAll(/^import [^;]*? from "([^"]+)";/gms)].map((m) => m[1]);
  for (const f of ["main.js", "core.js", "state.js", "send.js", "engine.js"]) {
    for (const spec of imports(f)) assert.doesNotMatch(spec, /^(@cosmjs|cosmjs-types|@nats-io)|registry\.js$|signer\.js$/, `${f} imports ${spec} statically`);
  }
  const lazy = ["parts", "power", "keys", "market", "guild", "ranks", "bank", "guildpower", "guild-demo", "bank-demo", "power-demo", "operator", "operator-demo", "watch", "standings", "codex", "newcomer"];
  for (const spec of imports("main.js")) assert.ok(!lazy.some((b) => spec === `./boards/${b}.js`), `main.js imports ${spec} statically; open it through BOARDS`);
});

test("every message the builder offers has a codec to sign it", () => {
  const schemas = JSON.parse(readFileSync(join(lab, "vendor/structs.structs/message-schemas.json"), "utf8"));
  const tx = readFileSync(join(lab, "vendor/structs.structs/types/structs/structs/tx.ts"), "utf8");
  const codecs = new Set([...tx.matchAll(/^export const (Msg\w+)\b/gm)].map((m) => m[1]));
  const offered = Object.keys(schemas).filter((t) => t.startsWith("/structs.structs.Msg"));
  assert.ok(offered.length > 90);
  assert.deepEqual(offered.filter((t) => !codecs.has(t.slice("/structs.structs.".length))), []);
  const registry = readFileSync(join(src, "registry.js"), "utf8");
  const entries = [...registry.matchAll(/\["([^"]+)", tx\.(Msg\w+)\]/g)].map(([, url, name]) => [url, name]);
  assert.deepEqual(entries, offered.sort().map((url) => [url, url.split(".").at(-1)]), "rebuild the request codec registry with npm run build");
});

test("each walkthrough board registers exactly the pages the shell lists as walkthroughs", async () => {
  const { GUILD_DEMO_PAGES, BANK_DEMO_PAGES, POWER_DEMO_PAGES, OPERATOR_DEMO_PAGES } = await import("../src/boards/demo-pages.js");
  const pagesIn = (file) => [...readFileSync(join(src, "boards", file), "utf8").matchAll(/\bpage\("(\w+)", "([\w-]+)"/g)].map((m) => `${m[1]}/${m[2]}`).sort();
  assert.deepEqual(pagesIn("guild-demo.js"), [...GUILD_DEMO_PAGES].sort());
  assert.deepEqual(pagesIn("bank-demo.js"), [...BANK_DEMO_PAGES].sort());
  assert.deepEqual(pagesIn("power-demo.js"), [...POWER_DEMO_PAGES].sort());
  assert.deepEqual(pagesIn("operator-demo.js"), [...OPERATOR_DEMO_PAGES].sort());
});

test("the Codex board only references published facts and rules", () => {
  const data = (name) => JSON.parse(readFileSync(resolve(lab, "../../_data", name + ".json"), "utf8"))[name];
  const known = new Set([...data("facts"), ...data("rules")].map(({ id }) => id));
  const board = readFileSync(join(src, "boards/codex.js"), "utf8");
  const ids = [...board.matchAll(/["']([FR]\.[\w.-]+)["']/g)].map((m) => m[1]);
  assert.ok(ids.length > 0);
  assert.deepEqual(ids.filter((id) => !known.has(id)), []);
});
