// Every struct you power, heaviest first, each with its switch: the one list of what draws your power.
import { el, watts } from "../core.js";
import { S, commandShip, typeName, flipSays } from "../state.js";
import { idLink, btn } from "../ui/base.js";
import { art } from "../ui/art.js";
import { gauge } from "../ui/board.js";
import { send } from "../send.js";
import { HOST } from "../host.js";

const BASE_DRAW = 25_000; // every player draws 25 W (types/keys.go)
const STATE = (a) => (a.isDestroyed ? "destroyed" : !a.isBuilt ? "building" : a.isOnline ? "on" : "off");
export function draws() {
  const out = el("div", { class: "result" }), cs = commandShip()?.Struct.id;
  const rows = S.structs.filter((s) => !s.structAttributes?.isDestroyed).map((s) => ({ s, a: s.structAttributes || {}, w: Number(S.types[s.Struct.type]?.passiveDraw || 0), now: s.structAttributes?.isOnline ? Number(S.types[s.Struct.type]?.passiveDraw || 0) : s.structAttributes?.isBuilt ? 0 : Number(S.types[s.Struct.type]?.buildDraw || 0) }))
    .sort((x, y) => y.now - x.now || y.w - x.w);
  const top = Math.max(1, ...rows.map((r) => r.w));
  const cancel = ({ s, now }) => btn("Cancel it", () => send("/structs.structs.MsgStructBuildCancel", { structId: s.Struct.id }, out, { title: `Cancel the unfinished ${typeName(s)}?`, summary: `Destroys the unfinished ${typeName(s)} and frees ${watts(now)}. Its progress is lost.`, says: `${typeName(s)} cancelled.`, after: () => HOST.redraw() }), "quiet danger");
  const flip = ({ s, a }) => a.isOnline && Number(S.types[s.Struct.type]?.generatingRate) > 0
    ? el("a", { href: `#power/switch-off/${s.Struct.id}` }, "Switch off")
    : btn(a.isOnline ? "Switch off" : "Switch on", () => send(a.isOnline ? "/structs.structs.MsgStructDeactivate" : "/structs.structs.MsgStructActivate", { structId: s.Struct.id }, out, { ...flipSays(s.Struct.id, !!a.isOnline, HOST.jobs()), after: () => HOST.redraw() }), "quiet");
  return [rows.length ? el("ul", { class: "draws" }, rows.map((r) => el("li", { class: `is-${STATE(r.a)}` }, el("span", { class: "draw-pic" }, art(r.s.Struct.type) ? el("img", { src: art(r.s.Struct.type), alt: "", width: "64", height: "64" }) : null),
    el("span", {}, el("strong", {}, typeName(r.s)), el("small", {}, idLink(r.s.Struct.id), ` ${!r.a.isBuilt ? "still building, " : ""}${r.s.Struct.id === cs ? "leads your fleet" : r.s.Struct.locationType === "fleet" ? `fleet, ${r.s.Struct.operatingAmbit}` : `planet, ${r.s.Struct.operatingAmbit}`}`)),
    gauge(r.now / top), el("b", {}, r.a.isOnline ? watts(r.w) : r.a.isBuilt ? `Off (${watts(r.w)})` : watts(r.now)), r.a.isBuilt ? flip(r) : cancel(r))),
    el("li", { class: "is-on" }, el("span", { class: "draw-pic" }), el("span", {}, el("strong", {}, "You"), el("small", {}, "Every player draws this")), gauge(BASE_DRAW / top), el("b", {}, watts(BASE_DRAW)), el("span"))) : el("p", { class: "hint" }, "You have no structs yet."), out];
}
