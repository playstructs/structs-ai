// Walkthroughs never sign, and the operator's batch follows the chain's caps (facts §0).
// - The revoke batch splits evenly under 40 a transaction: 48 → 24 + 24, 50 → 25 + 25.
// - The block cap: a batch of B is refused (2040, structs-ante) once the player's other keys
//   sent more than 40 − B in that block (17 or more for 24, 16 or more for 25); a primary
//   key's revokes are exempt.
// - Demo mode throws before any real signing path runs, and no walkthrough module imports
//   signing code or builds a message.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { splitEven, capCheck, MSG_CAP_BLOCK, MSG_CAP_TX, codeLabel } from "../src/chain/tx.js";
import { setDemo, inDemo, assertLive, DemoError, isDemoNode } from "../src/ui/demomode.js";

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), "../src");
const sizes = (n) => splitEven(Array.from({ length: n }, (_, i) => i)).map((b) => b.length);

test("a revoke batch splits evenly, at most 40 a transaction (L5 4, 4a)", () => {
  assert.equal(MSG_CAP_TX, 40);
  assert.deepEqual(sizes(48), [24, 24], "48 old keys: two transactions of 24");
  assert.deepEqual(sizes(50), [25, 25], "50: two of 25");
  assert.deepEqual(sizes(40), [40]);
  assert.deepEqual(sizes(41), [21, 20]);
  assert.deepEqual(sizes(81), [27, 27, 27]);
  assert.deepEqual(sizes(0), []);
  const items = Array.from({ length: 48 }, (_, i) => `k${i}`);
  assert.deepEqual(splitEven(items).flat(), items, "in order, nothing lost");
});

test("the 40-a-block cap: refused from 17 for 24, from 16 for 25 (facts §0, checked r14)", () => {
  assert.equal(MSG_CAP_BLOCK, 40);
  assert.equal(capCheck({ batch: 24 }).refusedFrom, 17);
  assert.equal(capCheck({ batch: 25 }).refusedFrom, 16);
  assert.equal(capCheck({ already: 16, batch: 24 }).ok, true, "16 + 24 = 40 fits");
  const r = capCheck({ already: 17, batch: 24 });
  assert.equal(r.ok, false, "L5 5d: 17 + 24 = 41 passes 40");
  assert.equal(r.total, 41);
  assert.equal(codeLabel(2040), "code 2040, codespace structs-ante", "said with its own codespace");
  assert.equal(capCheck({ already: 15, batch: 25 }).ok, true);
  assert.equal(capCheck({ already: 16, batch: 25 }).ok, false);
  const p = capCheck({ already: 40, batch: 24, exempt: true });
  assert.equal(p.ok, true, "L5 5f: a primary key's revokes are not counted");
  assert.equal(p.counted, 0);
  assert.equal(p.refusedFrom, null);
  assert.equal(capCheck({ already: 39, batch: 1 }).ok, true, "Fell's cancel counts 1: refused only when all 40 are spent");
  assert.equal(capCheck({ already: 40, batch: 1 }).ok, false);
});

test("demo mode throws DemoError before anything signs", () => {
  globalThis.document ??= { documentElement: { toggleAttribute() {} } };
  setDemo(false);
  assert.doesNotThrow(() => assertLive(null));
  setDemo(true);
  assert.equal(inDemo(), true);
  assert.throws(() => assertLive(null), (e) => e instanceof DemoError && e.demo === true);
  setDemo(false);
  const inFrame = { closest: (sel) => (sel === ".demo-frame" ? {} : null) };
  assert.equal(isDemoNode(inFrame), true);
  assert.throws(() => assertLive(inFrame), DemoError, "a node inside a sample frame never signs, even with demo mode off");
});

test("every real signing path asks assertLive first", () => {
  const sign = readFileSync(join(SRC, "ui/sign.js"), "utf8");
  for (const fn of ["signSheet", "signAndSend", "signTextSheet"]) {
    const body = sign.slice(sign.indexOf(`function ${fn}(`));
    const first = body.split("\n")[1].trim(); // the line after the signature
    assert.match(first, /^assertLive\(/, `${fn} calls assertLive before anything else`);
  }
  const send = readFileSync(join(SRC, "send.js"), "utf8");
  const body = send.slice(send.indexOf("export async function send("));
  assert.match(body.split("\n")[1], /assertLive\(/, "send() too");
});

// The walkthrough modules: sample data, the walkthrough wallet, and the boards drawn from them.
const DEMO_FILES = [
  ...readdirSync(join(SRC, "demo")).filter((f) => f.endsWith(".js")).map((f) => `demo/${f}`),
  ...readdirSync(join(SRC, "boards")).filter((f) => f.endsWith("-demo.js") || f === "demo-kit.js").map((f) => `boards/${f}`),
  "ui/demosign.js", "ui/demomode.js",
];
const SIGNING = /\b(signAndSend|signSheet|signStep|sigView|partialView|signTx|simulate|simulateFull|broadcast|broadcastNow|buildMsg|send|hold|enqueue)\b/;
const importsOf = (src) => [...src.matchAll(/import\s*(?:\{([^}]*)\}|\*\s+as\s+\w+|\w+)?\s*(?:from\s*)?["']([^"']+)["']/g)].map((m) => ({ names: (m[1] || "").split(",").map((s) => s.trim().split(/\s+as\s+/)[0]).filter(Boolean), from: m[2] }));

test("walkthrough modules import no signing code and build no message", () => {
  assert.ok(DEMO_FILES.length >= 9, `found ${DEMO_FILES.join(", ")}`);
  for (const f of DEMO_FILES) {
    const src = readFileSync(join(SRC, f), "utf8");
    for (const imp of importsOf(src)) {
      assert.ok(!/(^|\/)(sign|send|twosig)\.js$/.test(imp.from), `${f} imports ${imp.from}`);
      assert.ok(!/^\.\/(guildpower|keys|market|power|commander|agent|guild|bank|operator|ranks)\.js$/.test(imp.from), `${f} imports a live board, ${imp.from}`);
      for (const n of imp.names) assert.ok(!SIGNING.test(n), `${f} imports ${n} from ${imp.from}`);
    }
    assert.ok(!/\bmsgs\s*:/.test(src), `${f} gives an answer msgs: decision() would sign them`);
    assert.ok(!/\bbuildMsg\(|\bsignAndSend\(|\bsignSheet\(/.test(src), `${f} calls signing code`);
    if (f.startsWith("demo/")) assert.equal(importsOf(src).length, 0, `${f} is data only`);
  }
});

test("demo pages never link sample IDs into the Inspector", () => {
  for (const f of DEMO_FILES) {
    const src = readFileSync(join(SRC, f), "utf8");
    assert.ok(!/\b(idLink|linkify)\b/.test(src), `${f} uses idLink or linkify`);
  }
});
