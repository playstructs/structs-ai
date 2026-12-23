// Inputs: a field (FLD_RULE), a picker (combobox), radio groups with greyed reasons,
// filter chips with a status count, and the meter (METER_OVER_RULE).

import { el, fmt } from "../core.js";

let SEQ = 0;
const uid = (p) => `${p}${++SEQ}`;

/**
 * field({ label, value, unit, hint, required, emptyError, validate, type, inputmode }) →
 * { node, input, value(), check(), invalid(msg) }.
 * aria-invalid marks a value the form refuses, and a refused value dashes its signing answer;
 * a required field opens empty and valid, and turns invalid, with its error, when it loses
 * focus empty or its dashed answer is pressed (FLD_RULE). validate(v) returns an error or "".
 */
export function field({ label, value = "", unit = "", hint = "", required = false, emptyError = "", validate, type = "text", inputmode = null, onInput } = {}) {
  const id = uid("f"), hid = uid("fh"), eid = uid("fe"), uidn = uid("fu");
  const input = el("input", { id, type, value, inputmode, "aria-required": required ? "true" : null, autocomplete: "off" });
  const error = el("span", { class: "part-fld-error", id: eid, hidden: true });
  const node = el("div", { class: "part-fld" },
    el("label", { for: id, class: "part-fld-label" }, label, required && !value ? el("span", { class: "part-fld-req" }, " · required") : null),
    el("span", { class: "part-fld-row" }, input, unit ? el("span", { class: "part-fld-unit", id: uidn }, unit) : null),
    error, hint ? el("span", { class: "part-fld-hint", id: hid }, hint) : null);
  const describe = () => input.setAttribute("aria-describedby", [unit ? uidn : "", error.hidden ? "" : eid, hint ? hid : ""].filter(Boolean).join(" "));
  function invalid(msg) {
    error.textContent = msg || ""; error.hidden = !msg;
    if (msg) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
    describe();
    return msg || "";
  }
  /** The value's error now ("" when fine). `strict` also refuses an empty required field. */
  function problem(strict = false) {
    const v = input.value.trim();
    if (!v) return required && strict ? emptyError || `Enter ${label.toLowerCase()}.` : "";
    return validate?.(v) || "";
  }
  input.addEventListener("input", () => { if (!error.hidden || validate) invalid(problem(false)); onInput?.(input.value); });
  input.addEventListener("blur", () => invalid(problem(true)));
  describe();
  if (value && validate) invalid(problem(false));
  return { node, input, value: () => input.value.trim(), problem, check: () => invalid(problem(true)), invalid };
}

/**
 * picker({ label, items: [{ label, value }], noun, onChoose }) → { node, input, value() }.
 * A field with a list: type to filter; arrows move the active option; Enter chooses; ✓ marks
 * the choice and the list closes; a polite count says how many match.
 */
export function picker({ label, items = [], noun = "item", hint = "", onChoose } = {}) {
  const id = uid("p"), lid = uid("pl"), cid = uid("pc"), hid = uid("ph");
  let chosen = null, active = -1, shown = [];
  const input = el("input", { id, type: "text", role: "combobox", "aria-autocomplete": "list", "aria-expanded": "false", "aria-controls": lid, autocomplete: "off", "aria-describedby": hint ? hid : null });
  const list = el("ul", { id: lid, role: "listbox", class: "part-pick-list", hidden: true, "aria-label": label });
  const count = el("span", { class: "part-pick-count", id: cid, role: "status" });
  const plural = (n) => (n === 1 ? `1 ${noun} matches` : `${n} ${/(s|sh|ch|x|z)$/.test(noun) ? `${noun}es` : `${noun}s`} match`);
  function draw() {
    const q = input.value.trim().toLowerCase();
    shown = items.filter((x) => !q || x.label.toLowerCase().includes(q));
    count.textContent = q ? plural(shown.length) : "";
    list.replaceChildren(...shown.map((x, i) => el("li", { id: `${lid}-${i}`, role: "option", "aria-selected": x === chosen ? "true" : "false", class: i === active ? "is-active" : "", onmousedown: (e) => { e.preventDefault(); choose(x); } },
      x === chosen ? el("span", { "aria-hidden": "true" }, "✓\u00a0") : null, x.label)));
    const open = !!q && shown.length > 0 && input.value !== chosen?.label;
    list.hidden = !open; input.setAttribute("aria-expanded", String(open));
    if (active >= 0 && open) input.setAttribute("aria-activedescendant", `${lid}-${active}`); else input.removeAttribute("aria-activedescendant");
  }
  function choose(x) { chosen = x; input.value = x.label; active = -1; draw(); list.hidden = true; input.setAttribute("aria-expanded", "false"); count.textContent = `Chosen: ${x.label}`; onChoose?.(x); }
  input.addEventListener("input", () => { active = -1; chosen = chosen && input.value === chosen.label ? chosen : null; draw(); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!shown.length) return; active = (active + (e.key === "ArrowDown" ? 1 : -1) + shown.length) % shown.length; draw(); list.hidden = false; input.setAttribute("aria-expanded", "true"); }
    else if (e.key === "Enter" && active >= 0 && shown[active]) { e.preventDefault(); choose(shown[active]); }
    else if (e.key === "Escape") { list.hidden = true; input.setAttribute("aria-expanded", "false"); }
  });
  input.addEventListener("blur", () => { list.hidden = true; input.setAttribute("aria-expanded", "false"); });
  const node = el("div", { class: "part-fld part-pick" }, el("label", { for: id, class: "part-fld-label" }, label), input, count, list, hint ? el("span", { class: "part-fld-hint", id: hid }, hint) : null);
  return { node, input, value: () => chosen?.value ?? null };
}

/**
 * radios({ name, legend, items: [{ label, value, unavailable }], value, onChange }) → { node, value() }.
 * One answer from a few: ● chosen; an unavailable item is greyed ○ with its reason under it.
 */
export function radios({ name = uid("r"), legend, items = [], value, onChange } = {}) {
  const node = el("fieldset", { class: "part-radios" }, el("legend", { class: "part-fld-label" }, legend),
    items.map((x) => {
      const id = uid("ri"), wid = x.unavailable ? uid("rw") : null;
      return el("div", { class: `part-radio ${x.unavailable ? "is-unavailable" : ""}` },
        el("div", { class: "sui-radio-container" },
          el("input", { type: "radio", class: "sui-radio", id, name, value: x.value, checked: x.value === value, disabled: !!x.unavailable, "aria-describedby": wid, onchange: () => onChange?.(x.value) }),
          el("span", { class: "sui-radio-display" }), el("label", { for: id }, x.label)),
        x.unavailable ? el("span", { class: "part-why", id: wid }, x.unavailable) : null);
    }));
  return { node, value: () => node.querySelector("input:checked")?.value ?? null };
}

/**
 * checks({ legend, items: [{ label, value, checked, was, unavailable }], onChange }) →
 * { node, values() }. Several answers from a list, SUI's checkbox. When an item says what
 * it was (`was`: true or false), its line says the change: "on → off", "off → on" or "on".
 */
export function checks({ legend, items = [], onChange } = {}) {
  const state = (x, on) => (x.was == null ? "" : x.was === on ? (on ? " · on" : " · off") : on ? " · off → on" : " · on → off");
  const node = el("fieldset", { class: "part-radios part-checks" }, legend ? el("legend", { class: "part-fld-label" }, legend) : null,
    items.map((x) => {
      const id = uid("ck"), wid = x.unavailable ? uid("cw") : null;
      const said = el("span", { class: "part-check-was" }, state(x, !!x.checked));
      const box = el("input", { type: "checkbox", class: "sui-checkbox", id, value: x.value, checked: !!x.checked, disabled: !!x.unavailable, "aria-describedby": wid,
        onchange: () => { said.textContent = state(x, box.checked); onChange?.(values()); } });
      return el("div", { class: `part-radio ${x.unavailable ? "is-unavailable" : ""}` },
        el("div", { class: "sui-checkbox-container" }, box, el("span", { class: "sui-checkbox-display" }), el("label", { for: id }, x.label, said)),
        x.unavailable ? el("span", { class: "part-why", id: wid }, x.unavailable) : null);
    }));
  const values = () => [...node.querySelectorAll("input:checked")].map((i) => i.value);
  return { node, values };
}

/**
 * chips({ items: [{ label, value, count }], value, total, noun, onChange }) → { node, set(value) }.
 * One choice, a radio group named Show: the chosen chip has ✓ and a heavy underline, and a
 * polite status says how many rows show.
 */
export function chips({ items = [], value, total, noun = "row", onChange } = {}) {
  const name = uid("chip");
  const status = el("p", { class: "part-chip-count", role: "status" });
  const group = el("div", { class: "part-chips", role: "radiogroup", "aria-label": "Show" });
  function set(v) {
    value = v;
    const it = items.find((x) => x.value === v);
    group.replaceChildren(...items.map((x) => {
      const on = x.value === v;
      return el("label", { class: `part-chip ${on ? "is-on" : ""}` },
        el("input", { type: "radio", name, value: x.value, checked: on, class: "sr-only", onchange: () => { set(x.value); onChange?.(x.value); } }),
        on ? el("span", { "aria-hidden": "true" }, "✓\u00a0") : null, x.label, x.count != null ? ` ${fmt(x.count)}` : "");
    }));
    status.textContent = it?.count != null ? `Showing ${fmt(it.count)} of ${fmt(total ?? it.count)} ${noun}${(total ?? it.count) === 1 ? "" : "s"}` : "";
  }
  set(value ?? items[0]?.value);
  return { node: el("div", { class: "part-chip-wrap" }, group, status), set };
}

/**
 * meter({ label, used, cap, unit, words }) → node. "Draw against capacity": a fill, a tick at
 * capacity, and both numbers in text. Past capacity the overflow is hatched past the tick,
 * and the bar has no meter role: its words are read as text (METER_OVER_RULE).
 */
export function meter({ label = "Draw against capacity", used, cap, unit = "W", words } = {}) {
  const over = used > cap;
  const max = Math.max(used, cap, 1);
  const text = words || (over ? `draws ${fmt(used)} ${unit} of ${fmt(cap)} ${unit}: ${fmt(used - cap)} ${unit} over` : `draws ${fmt(used)} ${unit} of ${fmt(cap)} ${unit}`);
  const lid = uid("ml"), tid = uid("mt");
  const bar = el("div", over
    ? { class: "part-meter-bar is-over", "aria-hidden": "true" }
    : { class: "part-meter-bar", role: "meter", "aria-valuemin": "0", "aria-valuemax": String(cap), "aria-valuenow": String(used), "aria-labelledby": lid, "aria-describedby": tid, "aria-valuetext": text },
    el("span", { class: "part-meter-fill", style: `width:${(Math.min(used, cap) / max) * 100}%` }),
    over ? el("span", { class: "part-meter-over", style: `left:${(cap / max) * 100}%;width:${((used - cap) / max) * 100}%` }) : null,
    el("span", { class: "part-meter-tick", style: `left:calc(${(cap / max) * 100}% - 1px)` }));
  return el("div", { class: "part-meter" }, el("p", { class: "part-fld-label", id: lid }, label), bar, el("p", { class: "part-meter-words", id: tid }, text));
}
