// Search across every page, fact, rule and error string, in the browser. The index is what agents
// read too: /search.json, /facts.json, /rules.json and /errors.json. `rank` is tested in test/docs.test.mjs.

const plain = (s) => String(s || "").replace(/`/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
/** The id kramdown gives a heading. */
export const slug = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}_\- ]/gu, "").trim().replace(/ /g, "-");
/** The page a rule lives on. Skills are written in .cursor/skills and published under /skills. */
const homeUrl = (home) => {
  const h = String(home || "");
  if (h.startsWith(".cursor/skills/")) return h.replace(/^\.cursor/, "").replace(/\.md$/, ".html");
  return "/" + h.replace(/\.md$/, "").replace(/(^|\/)index$/, "$1");
};

/** Every source as one list of { type, title, text, url, id, find }. */
export function buildIndex({ pages = [], facts = [], rules = [], errors = [], words = {} }) {
  const list = [
    ...pages.map((p) => ({ type: "Page", title: p.title, text: p.text, url: p.url, find: p.find, body: new Map((words[p.url] || words[p.url.replace(/\.html$/, "")] || "").split(" ").filter(Boolean).map((w, i) => [stem(w), i])) })),
    ...pages.flatMap((p) => (p.heads || []).map(plain).map((t) => ({ type: "Section", title: t, text: `In ${p.title}`, url: `${p.url}#${slug(t)}` }))),
    ...pages.flatMap((p) => (p.terms || []).map(([t, d]) => ({ type: "Term", title: plain(t), text: plain(d), url: `${p.url}#${slug(plain(t))}` }))),
    ...facts.map((f) => ({ type: "Fact", title: `${f.value}${f.unit ? (f.unit === "%" ? "%" : ` ${f.unit}`) : ""}`, text: plain(f.text), url: `/reference/facts#:~:text=${f.id}`, id: f.id })),
    ...rules.map((r) => ({ type: "Rule", title: plain(r.statement).split(/(?<=[.:;]) /)[0].replace(/[;:]$/, ""), text: plain(r.statement), url: homeUrl(r.home), id: r.id })),
    ...errors.filter((e) => e.source === "play/errors.md").map((e) => ({ type: "Error", title: plain(e.match).replace(/\*\*/g, ""), text: `${plain(e.meaning)}. ${plain(e.fix)}`.replace(/\*\*/g, ""), url: "/play/errors" })),
  ];
  list.pages = pages.length;
  list.common = new Map(); // how many pages are about each word: a word on every page says little
  for (const it of list) if (it.body) for (const w of new Set([...it.body.keys(), ...subject(`${it.title} ${it.text} ${it.find || ""}`.toLowerCase())])) list.common.set(w, (list.common.get(w) || 0) + 1);
  return list;
}

// Words that carry no subject. A search made only of these keeps them.
const STOP = new Set("a an the i me my you your we our it its is are was were be been do does did can could should will to of in on at for from and or how what why when where which who get got has have had with this that there after give much many need needs mean means just now some someone somebody something im ive id if so but by as say says said please thanks really actually".split(" "));
// The few pairs of everyday words the pages spell another way.
const ALSO = { mine: ["mining"], mining: ["mine"], refine: ["refining"], refining: ["refine"], price: ["pricing", "cost"], buy: ["trading", "agreement"], sell: ["provider", "trading"], login: ["join", "key"], signup: ["join"], register: ["join"], defend: ["defense"], defence: ["defense"], dead: ["offline", "destroyed"], electricity: ["power", "energy"], validator: ["reactor"], pow: ["proof-of-work"], ship: ["fleet"],
  unstake: ["defuse", "defusion"], submarine: ["submersible"], sub: ["submersible"], plane: ["fighter"], server: ["network"], computer: ["device", "key"], steal: ["raid"], stole: ["raid"], stolen: ["raid"], rob: ["raid"], robbed: ["raid"], invade: ["raid"], kill: ["destroyed"], killed: ["destroyed"], died: ["destroyed"], blown: ["destroyed"], exploded: ["destroyed"], bot: ["agent"], ai: ["agent"], hacked: ["compromise"], hack: ["compromise"],
  cash: ["real money"], dollars: ["real money"], usd: ["real money"], electric: ["power"], earn: ["mine", "sell"], download: ["install"], sandbox: ["practice"], practise: ["practice"], quit: ["leave"], reward: ["alpha"], enemy: ["raider", "opponent"], broke: ["insufficient"], update: ["upgrade"] };
/** Plurals and tenses off, so "raided" finds Raid. Short words are left whole. */
const stem = (w) => (w.length > 5 && /(ed|ing)$/.test(w) && !/(eed|thing)$/.test(w) ? w.replace(/(ed|ing)$/, "") : w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w);
/** The words of a phrase that carry its subject, in their plain form. */
const subject = (t) => t.replace(/["']/g, "").split(/[\s,;:!?"`()]+/).filter((w) => w && !STOP.has(w)).map(stem);
/** One of the page's own phrases is in the question: word for word, or by its subject in any order ("stop my agent" for "stop agent"). */
const asked = (find, q, said) => find.split(", ").some((f) => f.includes(" ") && (` ${q} `.includes(` ${f.replace(/["']/g, "")} `) || (subject(f).length > 1 && subject(f).every((w) => said.has(w)))));
/** A pasted error holds each fixed part of the row's message, in order. */
const quoted = (title, q) => title.split(" / ").some((alt) => {
  const flat = (t) => t.replace(/[()]/g, " ").replace(/\s+/g, " "), parts = flat(alt.replace(/\(\d{4}\)/g, "")).split(/\b[nmxy]\b|…/).map((s) => s.trim()).filter((s) => s.length >= 9);
  let at = 0;
  return parts.length > 0 && parts.every((s) => { const i = flat(q).indexOf(s, at); at = i + s.length; return i >= 0; });
});
/** A rare word counts for more than a common one: 0.5 to 1.6. */
const weigh = (index, w) => (index.pages > 50 && index.common?.has(w) ? Math.min(1.6, Math.max(0.5, Math.log(index.pages / index.common.get(w)) / 2.4)) : 1);
const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const DEEP = /^\/(examples|schemas|patterns|api|protocols|develop)\/|^\/CHANGELOG/;

/** Best first. Results with every word come first; with none of those, the ones with the most words. */
export function rank(index, query, limit = 30) {
  const q = String(query || "").toLowerCase().trim();
  const all = q.split(/[\s,;:!?"'`()]+/).filter(Boolean);
  if (!all.length) return [];
  const kept = all.filter((w) => !STOP.has(w));
  const words = (kept.length ? kept : all).map((w) => {
    const forms = [...new Set([w, stem(w), ...(ALSO[w] || ALSO[stem(w)] || [])])].map(esc).join("|");
    return { start: new RegExp(`(^|[^a-z0-9])(${forms})`), whole: new RegExp(`(^|[^a-z0-9])(${forms})(s|es|ed|ing)?([^a-z0-9]|$)`), raw: w, plain: [...new Set([stem(w), ...(ALSO[w] || ALSO[stem(w)] || []).map(stem)])], weight: weigh(index, stem(w)) };
  });
  const technical = /\b(api|schema|example|endpoint|query|queries|sui|css|websocket|nats)\b/.test(q);
  const said = new Set(subject(q)), spoken = q.replace(/["'?!.,]/g, "");
  const out = [];
  for (const it of index) {
    const title = it.title.toLowerCase(), text = `${it.text} ${it.id || ""} ${it.find || ""} ${it.url}`.toLowerCase();
    let score = 0, hits = 0;
    for (const w of words) {
      const at = it.body ? Math.min(...w.plain.map((f) => it.body.get(f) ?? Infinity)) : Infinity, inBody = at < Infinity;
      // Inside a word counts only for something longer, or a number: "tank" is not in "substantial".
      const inTitle = w.start.test(title) || (w.raw.length > 4 && title.includes(w.raw)), inText = w.start.test(text) || ((w.raw.length > 4 || /\d/.test(w.raw)) && text.includes(w.raw));
      if (!inTitle && !inText && !inBody) continue;
      hits++;
      score += w.weight * ((inTitle ? 8 : 0) + (w.whole.test(title) ? 6 : 0) + (inText ? 2 : 0) + (w.whole.test(text) ? 1 : 0) + (inBody ? (at < 12 ? 6 : 3) : 0));
    }
    if (it.find && asked(it.find, spoken, said)) { score += 30; hits = words.length; }
    if (it.type === "Error" && quoted(title, q)) { score += 60; hits = words.length; }
    if (!hits) continue;
    const name = title.split(/[:(]/)[0].trim();
    if (title.startsWith(q)) score += 10;
    if (it.type !== "Section" && (name === q || stem(name) === stem(q))) score += 12;
    if (it.id && it.id.toLowerCase() === q) score += 40;
    if (it.find && it.find.split(", ").includes(q)) score += 30; // the page asked for these exact words
    if (it.type === "Page") score += 9 - Math.min(4, it.url.split("/").length - 2); // nearer the top of the site first
    if (it.type === "Term") score -= 1; // a page that answers beats a definition
    if (it.type === "Section") score -= 3; // the page itself comes before a part of it
    if (it.type === "Fact" || it.type === "Rule") score -= 2;
    if (DEEP.test(it.url) && !technical) score -= 14;
    out.push({ ...it, score, hits });
  }
  // Pages with every word first. When those are few, the ones missing a word follow them.
  const tiers = [...new Set(out.map((r) => r.hits))].sort((a, b) => b - a);
  const found = [];
  for (const t of tiers) {
    if (found.length >= 8) break;
    found.push(...out.filter((r) => r.hits === t).sort((a, b) => b.score - a.score || a.title.length - b.title.length));
  }
  return found.slice(0, limit);
}

let INDEX = null;
const json = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);
export const loadIndex = () => (INDEX ||= Promise.all(["/search.json", "/facts.json", "/rules.json", "/errors.json", "/search-words.json"].map(json))
  .then(([p, f, r, e, w]) => buildIndex({ pages: p || [], facts: f?.facts, rules: r?.rules, errors: e?.errors, words: w || {} })));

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
      if (e.key === "Escape") { e.preventDefault(); DIALOG.close(); } // a search field would only clear itself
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
