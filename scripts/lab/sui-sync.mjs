#!/usr/bin/env node
// Copies SUI, the design system the game is built with, from a structs-webapp checkout
// into assets/sui/, so the Lab can load it from this site under its 'self'-only policy.
//
//   node sui-sync.mjs [path/to/structs-webapp]      (default: ../structs-webapp beside this repo)
//
// What it copies, keeping the webapp's own tree under assets/sui/:
// - css/sui/sui.css and css/structicons.css;
// - the SUI display fonts (fonts/sui/*.ttf) and fonts/Structicons.woff (not the eot, svg or ttf);
// - every img/sui/* file that sui.css references, and nothing else;
// - css/normalize.css, and the drawer and tooltip scripts from src/js/sui/ as js/, for the pages in develop/ui/examples/;
// - LICENSE (the webapp's Apache-2.0 licence, which covers all of the above);
// - develop/ui/examples/sui-patch.css from this repo, as assets/sui/sui-patch.css.
//
// SUI's url()s are root-absolute (/img/sui/..., /fonts/...). Each one is rebased to
// /assets/sui/..., the way Structs Desktop's rebase_css_urls does; relative, data: and
// scheme URLs are left alone (sui.css's relative font URLs still resolve inside the copied tree).
// Structicons' @font-face is cut down to the WOFF, so a browser never asks for a file we don't ship.
//
// Inter, SUI's ticker font, is loaded from a CDN by the webapp and is not copied: the Lab gives
// that role a system font stack. Running this script again replaces assets/sui/ completely.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, copyFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "../..");
const WEBAPP = resolve(process.argv[2] || join(REPO, "../structs-webapp"));
const PUBLIC = join(WEBAPP, "src/public");
const OUT = join(REPO, "assets/sui");
const PREFIX = "/assets/sui";
const EXPECTED = "b7ef5c5d"; // the webapp commit this copy was last checked against

const git = (...args) => execFileSync("git", ["-C", WEBAPP, ...args], { encoding: "utf8" }).trim();
if (!existsSync(join(PUBLIC, "css/sui/sui.css"))) throw new Error(`No structs-webapp checkout at ${WEBAPP}`);
const commit = git("rev-parse", "HEAD");
const commitDate = git("log", "-1", "--format=%cs");
if (git("status", "--porcelain", "--", "src/public")) throw new Error("structs-webapp has local changes under src/public: commit or stash them first, so the provenance is true.");
if (!commit.startsWith(EXPECTED)) console.warn(`Note: structs-webapp is at ${commit.slice(0, 8)}, not ${EXPECTED}. Look at the Lab and the example pages, then update EXPECTED.`);

rmSync(OUT, { recursive: true, force: true });
const written = [];
function write(rel, data, from) {
  const dest = join(OUT, rel);
  mkdirSync(dirname(dest), { recursive: true });
  if (data == null) copyFileSync(join(WEBAPP, from), dest); else writeFileSync(dest, data);
  const bytes = readFileSync(dest);
  written.push({ rel, from, size: bytes.length, sha: createHash("sha256").update(bytes).digest("hex") });
}

/** Rebase root-absolute url() targets; collect them so the files can be copied. */
function rebase(css, used) {
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (whole, q, target) => {
    if (!target.startsWith("/") || target.startsWith("//")) return whole; // relative, data:, scheme
    used.add(target.replace(/[?#].*$/, ""));
    return `url(${q}${PREFIX}${target}${q})`;
  });
}
const NOTE = (name) => `/* ${name} from playstructs/structs-webapp@${commit.slice(0, 8)} (Apache-2.0, see /assets/sui/LICENSE).\n   Modified by structs-ai scripts/lab/sui-sync.mjs: root-absolute url() targets rebased to ${PREFIX}/.${name === "structicons.css" ? " @font-face cut to the WOFF." : ""} */\n`;

// sui.css: rebase, then copy every image it names.
const used = new Set();
const sui = rebase(readFileSync(join(PUBLIC, "css/sui/sui.css"), "utf8"), used);
write("css/sui/sui.css", NOTE("sui.css") + sui, "src/public/css/sui/sui.css");
const missing = [];
for (const target of [...used].sort()) {
  if (!target.startsWith("/img/sui/")) throw new Error(`sui.css references ${target}, which this script does not expect`);
  const from = join(PUBLIC, target);
  if (existsSync(from)) write(target.slice(1), null, `src/public${target}`); else missing.push(target);
}

// sui.css loads its display fonts by relative URL (../../fonts/sui/...).
const fontRefs = [...sui.matchAll(/url\(\s*['"]?(\.\.\/\.\.\/fonts\/sui\/[^'")]+)['"]?\s*\)/g)].map((m) => m[1].replace("../../", ""));
for (const rel of fontRefs) write(rel, null, `src/public/${rel}`);

// structicons.css: one @font-face source, the WOFF.
if (existsSync(join(PUBLIC, "css/structicons.css"))) {
  let css = readFileSync(join(PUBLIC, "css/structicons.css"), "utf8");
  const woff = css.match(/url\(\s*['"]?(\/fonts\/Structicons\.woff[^'")]*)['"]?\s*\)\s*format\(['"]woff['"]\)/);
  if (!woff) throw new Error("structicons.css has no WOFF source");
  css = css.replace(/(@font-face\s*\{[^}]*?)src:[^;]*;\s*src:[^;]*;/, `$1src: url('${woff[1]}') format('woff');`);
  const icons = new Set();
  css = rebase(css, icons);
  if ([...icons].some((u) => u !== "/fonts/Structicons.woff")) throw new Error(`structicons.css still references ${[...icons]}`);
  write("css/structicons.css", NOTE("structicons.css") + css, "src/public/css/structicons.css");
  write("fonts/Structicons.woff", null, "src/public/fonts/Structicons.woff");
}

write("css/normalize.css", null, "src/public/css/normalize.css");
for (const f of ["SUIFeature", "SUINotImplementedError", "SUIUtil", "SUITooltip", "SUIOffcanvas"]) write(`js/${f}.js`, null, `src/js/sui/${f}.js`);

write("LICENSE", null, "LICENSE");
write("sui-patch.css", readFileSync(join(REPO, "develop/ui/examples/sui-patch.css")), "structs-ai develop/ui/examples/sui-patch.css");

// PROVENANCE.md
const rows = written.map((f) => `| \`${f.rel}\` | ${f.from.startsWith("structs-ai") ? f.from : `\`${f.from}\``} | ${f.size} | \`${f.sha.slice(0, 16)}\` |`).join("\n");
const md = `# SUI assets for the Lab and the example pages

Generated by \`scripts/lab/sui-sync.mjs\`; do not edit by hand. Run \`node scripts/lab/sui-sync.mjs\` again to refresh.

Source: [playstructs/structs-webapp](https://github.com/playstructs/structs-webapp) at commit \`${commit}\` (${commitDate}), paths under \`src/public/\` unless noted. The webapp is licensed under the Apache License 2.0; a copy is in [\`LICENSE\`](LICENSE).

## Changes from the source

- \`css/sui/sui.css\` and \`css/structicons.css\`: root-absolute \`url()\` targets are rebased from \`/…\` to \`${PREFIX}/…\`, and a header comment says so. Nothing else in sui.css changes.
- \`css/structicons.css\`: the \`@font-face\` lists only \`Structicons.woff\`. The eot, svg and ttf are not copied.
- Only the \`img/sui/\` files that sui.css references are copied.${missing.length ? `\n- sui.css references ${missing.length} file(s) the webapp does not have, so they are absent here too: ${missing.map((m) => `\`${m}\``).join(", ")}.` : ""}
- \`sui-patch.css\` is this repo's \`develop/ui/examples/sui-patch.css\`, copied unchanged.

## Licences

| Files | Licence and evidence |
|---|---|
| sui.css, structicons.css, \`img/sui/*\` | Apache-2.0, from the webapp's \`LICENSE\`. No separate notice; the webapp has no NOTICE file. |
| \`fonts/Structicons.woff\` | Apache-2.0 via the webapp's \`LICENSE\`. The font's own name table says "© 2025 Copyright Slow Ninja Incorporated" (an IcoMoon build, "Structs Icon Font"); Slow Ninja publishes the webapp. |
| \`fonts/sui/ExtremeHazard.ttf\`, \`fonts/sui/DirectiveZeroWid.ttf\` | Apache-2.0 via the webapp's \`LICENSE\`. No licence file sits beside them and their name tables carry no copyright or designer (ExtremeHazard's vendor field reads only "JPEG"). They came into the webapp with SUI itself (\`895567ed\`, "Added SUI", by a Slow Ninja developer) and ship in Slow Ninja's Apache-2.0 \`structs-design-system\` too. A web search found no third-party font of either name. The owner should confirm these two before a release. |
| \`js/*.js\` | Apache-2.0, from the webapp's \`LICENSE\`. Copied unchanged from \`src/js/sui/\`. |
| \`css/normalize.css\` | MIT, normalize.css v8.0.1. Its notice is in the file. |
| Inter | Not copied. The webapp loads it from a CDN; the Lab uses a system font stack (\`system-ui\`, \`-apple-system\`, \`Segoe UI\`, \`Roboto\`, sans-serif) for \`.sui-text-ticker\`. |
| \`sui-patch.css\` | This repository's licence. |

## Files

| File | Source | Bytes | SHA-256 (first 16) |
|---|---|---|---|
${rows}
`;
writeFileSync(join(OUT, "PROVENANCE.md"), md);
console.log(`assets/sui: ${written.length} files from structs-webapp@${commit.slice(0, 8)}${missing.length ? `; ${missing.length} referenced but missing: ${missing.join(", ")}` : ""}`);
