// A planet drawn small, as the situation board draws it: what flies on top, what stands on the ground below.
import { art } from "./art.js";
import { el } from "../core.js";
export function scene(label, state, sky = [1], ground = [], foes = []) {
  const pic = (id, foe) => el("img", { class: foe ? "is-foe" : "", src: art(id), alt: "", width: "96", height: "96" });
  const row = (tile, ids, bad = []) => el("div", { class: `newcomer-tile is-${tile}` }, ids.map((id) => pic(id)), bad.map((id) => pic(id, true)));
  return el("div", { class: "watch-scene newcomer-scene", role: "img", "aria-label": state ? `${label} · ${state}` : label },
    el("div", { class: "newcomer-tiles", "aria-hidden": "true" }, row("space", sky, foes), row("land", ground)),
    el("p", { class: "watch-scene-state" }, label), state ? el("p", { class: "hint" }, state) : null);
}
