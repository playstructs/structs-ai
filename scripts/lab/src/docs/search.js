// Search across every page, fact, rule and error string, in the browser. The index is what agents
// read too: /search.json, /facts.json, /rules.json and /errors.json. `rank` is tested in test/docs.test.mjs.

const plain = (s) => String(s || "").replace(/`/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
/** The id kramdown gives a heading. */
export const slug = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}_\- ]/gu, "").trim().replace(/ /g, "-");
const homeUrl = (home) => "/" + String(home || "").replace(/\.md$/, "").replace(/(^|\/)index$/, "$1");

/** Four sources as one list of { type, title, text, url, id }. */
export function buildIndex({ pages = [], facts = [], rules = [], errors = [] }) {
  return [
    ...pages.map((p) => ({ type: "Page", title: p.title, text: p.text, url: p.url })),
    ...pages.flatMap((p) => (p.heads || []).map(plain).map((t) => ({ type: "Section", title: t, text: `In ${p.title}`, url: `${p.url}#${slug(t)}` }))),
    ...facts.map((f) => ({ type: "Fact", title: `${f.value}${f.unit ? (f.unit === "%" ? "%" : ` ${f.unit}`) : ""}`, text: plain(f.text), url: homeUrl(f.home), id: f.id })),
    ...rules.map((r) => ({ type: "Rule", title: plain(r.statement).split(/(?<=[.:;]) /)[0], text: plain(r.statement), url: homeUrl(r.home), id: r.id })),
    ...errors.filter((e) => e.source === "play/errors.md").map((e) => ({ type: "Error", title: plain(e.match), text: `${plain(e.meaning)}. ${plain(e.fix)}`, url: "/play/errors" })),
  ];
}

/** Every word must appear; words in the title, and whole-word hits, count most. */
export function rank(index, query, limit = 30) {
  const q = String(query || "").toLowerCase().trim();
  const ws = q.split(/\s+/).filter(Boolean);
  if (!ws.length) return [];
  const out = [];
  for (const it of index) {
    const title = it.title.toLowerCase(), text = `${it.text} ${it.id || ""} ${it.url}`.toLowerCase();
    let score = 0;
    for (const w of ws) {
      const inTitle = title.includes(w), inText = text.includes(w);
      if (!inTitle && !inText) { score = 0; break; }
      const whole = new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`);
      score += (inTitle ? 8 : 0) + (whole.test(title) ? 6 : 0) + (inText ? 2 : 0) + (whole.test(text) ? 1 : 0);
    }
    if (!score) continue;
    if (title.startsWith(q)) score += 10;
    if (it.type === "Page") score += 5 - Math.min(4, it.url.split("/").length - 2); // nearer the top of the site first
    if (it.type === "Section") score -= 3; // the page itself comes before a part of it
    if (/^\/(examples|schemas|patterns|visuals)\//.test(it.url)) score -= 4;
    out.push({ ...it, score });
  }
  return out.sort((a, b) => b.score - a.score || a.title.length - b.title.length).slice(0, limit);
}

let INDEX = null;
const json = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);
export const loadIndex = () => (INDEX ||= Promise.all(["/search.json", "/facts.json", "/rules.json", "/errors.json"].map(json))
  .then(([p, f, r, e]) => buildIndex({ pages: p || [], facts: f?.facts, rules: r?.rules, errors: e?.errors })));

let DIALOG = null;
export async function openSearch(h, initial = "") {
  if (!DIALOG) {
    const list = h("ol", { role: "listbox", id: "search-results", "aria-label": "Results" });
    const status = h("p", { class: "cx-device-note", role: "status" }, "Pages, facts, rules and error strings.");
    const input = h("input", { type: "search", autocomplete: "off", spellcheck: "false", "aria-label": "Search the documentation", placeholder: "Search, or paste an error", role: "combobox", "aria-controls": "search-results", "aria-expanded": "true" });
    DIALOG = h("dialog", { class: "cx-search cx-panel", "aria-label": "Search" }, h("div", { class: "cx-screen" }, h("div", { class: "cx-screen-body" }, input, status, list)));
    let on = 0;
    const mark = () => [...list.querySelectorAll("a")].forEach((a, i) => { a.classList.toggle("is-on", i === on); a.setAttribute("aria-selected", String(i === on)); if (i === on) { input.setAttribute("aria-activedescendant", a.id); a.scrollIntoView({ block: "nearest" }); } });
    const draw = async () => {
      const q = input.value;
      const found = rank(await loadIndex(), q);
      if (q !== input.value) return;
      on = 0;
      list.replaceChildren(...found.map((r, i) => h("li", { role: "presentation" }, h("a", { href: r.url, id: `search-${i}`, role: "option", "aria-selected": "false" }, h("b", {}, r.title), h("small", {}, r.id || r.type), r.text ? h("p", {}, r.text) : null))));
      status.textContent = !q.trim() ? "Pages, facts, rules and error strings." : found.length ? `${found.length === 1 ? "1 result" : found.length === 30 ? "30 or more results" : `${found.length} results`}. Enter opens the first.` : "Nothing found. Try one word from the error, or look an ID up under Help.";
      mark();
    };
    input.addEventListener("input", draw);
    input.addEventListener("keydown", (e) => {
      const links = list.querySelectorAll("a");
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (links.length) { on = (on + (e.key === "ArrowDown" ? 1 : links.length - 1)) % links.length; mark(); } }
      if (e.key === "Enter" && links[on]) { e.preventDefault(); links[on].click(); }
    });
    DIALOG.addEventListener("click", (e) => { if (e.target === DIALOG || e.target.closest("a")) DIALOG.close(); });
    document.body.append(DIALOG);
    DIALOG.draw = draw; DIALOG.input = input;
  }
  if (initial) DIALOG.input.value = initial;
  if (!DIALOG.open) DIALOG.showModal();
  DIALOG.input.focus(); DIALOG.input.select();
  DIALOG.draw();
}
