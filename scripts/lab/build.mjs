// Build the Lab and the docs pages' script into assets/lab/: two entries (lab.js for /lab/, docs.js
// for every other page), the chunks they share, lazily loaded chunks
// (chunks/<name>-<hash>.js) and the hashing worker (hash-worker.js).
//
// Stale output is deleted first, so the folder holds exactly what this source builds and CI's
// "rebuild and diff assets/lab/" check stays exact. Chunk names come from esbuild's content
// hash, so the same source always gives the same files. assets/lab/parts.css is hand-written
// and left alone.

import { build } from "esbuild";
import { rmSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, "../../assets/lab");

/** Everything this script writes; nothing else in assets/lab/ is touched. */
for (const f of readdirSync(out)) {
  if (f === "chunks" || /^(lab|docs|hash-worker)\.js(\.LEGAL\.txt|\.map)?$/.test(f)) rmSync(join(out, f), { recursive: true, force: true });
}

const empty = "./src/empty.js";
await build({
  absWorkingDir: here,
  entryPoints: { lab: "src/main.js", docs: "src/docs/main.js" },
  bundle: true,
  splitting: true,
  charset: "utf8", // Both HTML layouts declare UTF-8. Keep display text compact.
  format: "esm",
  target: "es2022",
  minify: true,
  outdir: out,
  entryNames: "[name]",
  chunkNames: "chunks/[name]-[hash]",
  define: { global: "globalThis" },
  alias: { crypto: empty, stream: empty, buffer: empty, "libsodium-wrappers-sumo": empty },
  legalComments: "eof", // the noble licence notices stay at the end of the chunk that carries noble
  logLevel: "warning",
});
await build({
  absWorkingDir: here,
  entryPoints: ["src/worker.js"],
  bundle: true,
  format: "esm",
  target: "es2022",
  minify: true,
  outfile: join(out, "hash-worker.js"),
  logLevel: "warning",
});

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const files = [join(out, "lab.js"), join(out, "docs.js"), ...readdirSync(join(out, "chunks")).filter((f) => f.endsWith(".js")).map((f) => join(out, "chunks", f)), join(out, "hash-worker.js")];
for (const f of files) console.log(`${kb(statSync(f).size).padStart(10)}  ${f.slice(out.length + 1)}`);
