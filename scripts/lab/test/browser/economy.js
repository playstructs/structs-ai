// Render a real read-only docs tool in the same browser fixture as the signing tests.
import { after } from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import "./env.js";

const dir = mkdtempSync(join(tmpdir(), "lab-tools-")), outfile = join(dir, "tools.mjs");
after(() => rmSync(dir, { recursive: true, force: true }));
await build({
  stdin: { resolveDir: fileURLToPath(new URL("../../src/", import.meta.url)), contents: `
    export { el } from "./core.js";
    export { ECONOMY } from "./docs/economy.js";
    export { INSTRUMENTS } from "./docs/instruments.js";
  ` },
  bundle: true, platform: "node", format: "esm", target: "es2022", outfile, external: ["*signer.js"],
});
const { el, ECONOMY, INSTRUMENTS } = await import(pathToFileURL(outfile));

export const nodes = (n) => [n, ...n.kids.flatMap(nodes)];
export async function tool(name, player = null, dataset = { guild: "0-20" }) {
  const body = new N("div"), [, draw] = ECONOMY[name] || INSTRUMENTS[name];
  await draw(body, { h: el, snap: () => player, onChange: () => {}, art: () => "", me: () => player?.player.Player }, { dataset });
  return body;
}
