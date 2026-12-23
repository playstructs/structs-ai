// Moving the Command Ship: shown under War and in Your fleet.

import { el, AMBITS, AMBIT_ORDER } from "../core.js";
import { S } from "../state.js";
import { btn } from "../ui/base.js";
import { send } from "../send.js";
import { HOST } from "../host.js";

/** Move the Command Ship to another ambit: the only struct that can. */
export function commandMoveRow(cs) {
  if (!cs?.structAttributes?.isBuilt || cs.structAttributes?.isDestroyed) return null;
  const now = cs.Struct.operatingAmbit, cost = Number(S.types["1"]?.moveCharge || 0), out = el("div", { class: "result" });
  const pick = el("select", { "aria-label": "New ambit for the Command Ship" }, AMBIT_ORDER.filter((a) => a !== now).map((a) => el("option", { value: a }, a)));
  const move = () => ({ structId: cs.Struct.id, locationType: 9, ambit: AMBITS[pick.value], slot: "0" });
  return el("div", {}, el("div", { class: "row" }, `Your Command Ship stands in ${now}. Move it to `, pick,
    btn("Move it", () => send("/structs.structs.MsgStructMove", move(), out, { title: `Move your Command Ship to ${pick.value}?`, summary: `It leaves ${now}. Costs ${cost} charge.`, says: `Your Command Ship is in ${pick.value}.`, after: () => HOST.redraw() }))),
    el("p", { class: "hint" }, `It shoots only where it stands, and only guards in the same ambit take hits for it. Moving costs ${cost} charge.`), out);
}
