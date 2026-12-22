// Bundles test/browser/cases.js with the Lab's real modules and runs it: see the note at its top.
import { build } from "esbuild";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { after } from "node:test";

const here = dirname(fileURLToPath(import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "lab-money-")), outfile = join(dir, "cases.mjs");
after(() => rmSync(dir, { recursive: true, force: true }));
await build({
  entryPoints: [join(here, "browser/cases.js")], bundle: true, platform: "node", format: "esm", target: "es2022", outfile, logLevel: "error", external: ["ws", "node:*"],
  banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url), __dirname = "/", __filename = "/x";' },
  plugins: [{ name: "sheet", setup(b) { // the signing sheet, with someone who always approves
    b.onLoad({ filter: /src\/ui\/dialog\.js$/ }, () => ({ contents: `
      const flat = (n) => [n, ...(n.kids || []).flatMap(flat)];
      export function openDialog({ body }) { const yes = body.filter(Boolean).flatMap(flat).find((x) => x.tag === "button" && x.textContent === "Approve and sign"); queueMicrotask(() => yes.fire("click")); return { close() {} }; }
      export const ask = async () => true, closeDialog = () => {};` }));
  } }],
});
await import(pathToFileURL(outfile));
