// Every name a source file uses must be imported, declared or a browser global. Two screens once went
// blank because a helper was used without its import, and nothing in the build says so.
//
// esbuild's `define` replaces only names a file never declares, so define every name in the file and
// see which ones were replaced.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { transform } from "esbuild";

const SRC = new URL("../src/", import.meta.url).pathname;
const files = readdirSync(SRC, { recursive: true }).filter((f) => f.endsWith(".js"));
const BROWSER = new Set(("window document location history navigator localStorage sessionStorage indexedDB crypto performance fetch self postMessage onmessage "
  + "requestAnimationFrame cancelAnimationFrame requestIdleCallback matchMedia getComputedStyle getSelection innerWidth innerHeight scrollTo scrollBy scrollY addEventListener removeEventListener dispatchEvent "
  + "Image Node NodeFilter HTMLElement Element Event CustomEvent KeyboardEvent MouseEvent WebSocket Worker SharedWorker Blob FormData FileReader Notification IntersectionObserver ResizeObserver MutationObserver "
  + "CSS confirm alert prompt visualViewport caches name importScripts BroadcastChannel DOMParser XMLSerializer CSSStyleSheet isSecureContext devicePixelRatio HTMLInputElement HTMLDetailsElement HTMLDialogElement Option gtag").split(" "));
const KEYWORDS = new Set("await break case catch class const continue debugger default delete do else enum export extends false finally for function if import in instanceof let new null return static super switch this throw true try typeof var void while with yield async of get set from as arguments undefined NaN Infinity".split(" "));

test("no source file uses a name it never defines", async () => {
  const bad = [];
  await Promise.all(files.map(async (f) => {
    const src = readFileSync(SRC + f, "utf8");
    const names = [...new Set(src.match(/[A-Za-z_$][\w$]*/g))].filter((n) => !KEYWORDS.has(n) && !BROWSER.has(n) && !(n in globalThis));
    const { code } = await transform(src, { format: "esm", define: Object.fromEntries(names.map((n) => [n, `__missing_${n}`])) });
    for (const m of new Set(code.match(/__missing_[\w$]+/g))) bad.push(`${f}: ${m.slice(10)}`);
  }));
  assert.deepEqual(bad.sort(), []);
});
