// L4 Watch: a raid's replay, built from the planet's recorded activity (Guild API
// /api/planet-activity/planet/{id}, or GRASS for a raid still running). No dependencies, so
// Node can test it. Spectators get sides, never "you" and "them": A is the defender, B the
// raider. Every step is a recorded event, in the planet's own order (seq); nothing is made up,
// and a step the record cannot say is left out rather than guessed.
//
// Shapes (api/integration-notes.md, api/streaming/event-schemas.md, proto events.proto):
// - raid_status detail: { status, fleet_id, planet_id, seized_ore }
// - struct_attack detail: { attackerPlayerId, attackerStructId, eventAttackShotDetail: [{
//     targetPlayerId, targetStructId, evaded, evadedByPlanetaryDefenses, blocked,
//     blockedByStructId, damageDealt, damage, targetDestroyed, targetCountered,
//     targetCounteredDamage, targetCounterDestroyedAttacker,
//     eventAttackDefenderCounterDetail: [{ counterByStructId, counterDamage, counterDestroyedAttacker }] }] }
// - REST rows carry detail as a JSON string (detail_json parsed on some routes); GRASS frames
//   carry it parsed; a large GRASS frame is a stub ({ stub: "true" }) to fetch by planet, seq, time.

export const SIDE = { A: "A (defender)", B: "B (raider)" };
/** Raid states that end a raid. */
export const TERMINAL = new Set(["raidSuccessful", "attackerDefeated", "attackerRetreated", "demilitarized"]);
/** Categories a replay shows; the rest (mine and refine clocks, health echoes) are left out. */
export const SHOWN = new Set(["raid_status", "struct_attack", "shield_change", "block_raid_start", "fleet_arrive", "fleet_depart", "struct_defense_add", "struct_defense_remove"]);

const num = (v) => Number(v ?? 0) || 0;
/** A row's detail, whichever way it came: parsed object, JSON string or detail_json. */
export function detailOf(row) {
  if (!row) return null;
  if (row.detail_json && typeof row.detail_json === "object") return row.detail_json;
  const d = row.detail ?? row.details;
  if (d && typeof d === "object") return d;
  if (typeof d === "string") { try { return JSON.parse(d); } catch { return null; } }
  return null;
}
export const isStub = (row) => row?.stub === true || row?.stub === "true" || (row?.detail == null && row?.detail_json == null && row?.seq != null && row?.category === "struct_attack");
const fleetOf = (d) => String(d?.fleet_id ?? d?.fleetId ?? d?.fleet ?? "");
/** The planet's order: its own event counter (seq), then block height. */
export const byOrder = (a, b) => (num(a.seq) - num(b.seq)) || (num(a.block_height) - num(b.block_height));

/**
 * The rows of one raid by one fleet: from its arrival (raid_status initiated, or the fleet's
 * arrival) to the status that ended it, or to the newest row while it still runs.
 * Returns { rows, complete, running, status }: complete is false when the start was not in
 * the rows read (an older page holds it).
 */
export function raidWindow(rows, { fleetId = "" } = {}) {
  const all = [...(rows || [])].filter(Boolean).sort(byOrder);
  const mine = (r) => !fleetId || fleetOf(detailOf(r)) === String(fleetId);
  let end = -1;
  for (let i = all.length - 1; i >= 0; i--) {
    const r = all[i], d = detailOf(r);
    if (r.category === "raid_status" && mine(r) && TERMINAL.has(d?.status)) { end = i; break; }
  }
  // No ending status read: the raid still runs (or ended past the rows read): run to the newest.
  const running = end < 0;
  if (running) end = all.length - 1;
  let start = -1;
  for (let i = end - (running ? 0 : 1); i >= 0; i--) {
    const r = all[i], d = detailOf(r);
    if (r.category === "raid_status" && mine(r) && TERMINAL.has(d?.status) && i !== end) break; // an earlier raid by this fleet
    if ((r.category === "raid_status" && mine(r) && d?.status === "initiated") || (r.category === "fleet_arrive" && mine(r))) { start = i; if (r.category === "fleet_arrive") break; }
  }
  const from = start < 0 ? 0 : start;
  const status = running ? (detailOf([...all.slice(0, end + 1)].reverse().find((r) => r.category === "raid_status" && mine(r)))?.status || "") : detailOf(all[end])?.status || "";
  return { rows: end < 0 ? [] : all.slice(from, end + 1), complete: start >= 0, running, status };
}

/** One struct_attack as steps: each shot, then its counters. side(playerId) → "A" | "B". */
function attackSteps(d, side) {
  const att = side(d.attackerPlayerId);
  const out = [];
  for (const s of d.eventAttackShotDetail || []) {
    const tgt = side(s.targetPlayerId);
    const missed = !!(s.evaded || s.evadedByPlanetaryDefenses);
    const dmg = num(s.damage);
    let hit;
    if (missed) hit = "missed";
    else if (s.blocked) hit = `blocked by a defender of ${tgt}`;
    else if (dmg > 0) hit = `${tgt} −${dmg} HP`;
    else if (num(s.damageDealt) > 0) hit = "hit";
    else hit = "missed";
    const counters = [...(s.eventAttackDefenderCounterDetail || [])];
    const destroyed = !!s.targetDestroyed;
    const noCounter = destroyed && !s.targetCountered;
    out.push({ kind: "shot", text: `${SIDE[att]} shot ${SIDE[tgt]} · ${hit}${destroyed ? ` · ${tgt} destroyed${noCounter ? ", so no counter" : ""}` : ""}`,
      hp: { [tgt]: s.blocked || missed ? 0 : dmg }, structs: [d.attackerStructId, s.targetStructId].filter(Boolean) });
    const word = missed ? "countered anyway" : "countered";
    for (const c of counters) {
      out.push({ kind: "counter", text: `${SIDE[tgt]} ${word} · ${SIDE[att]} −${num(c.counterDamage)} HP${c.counterDestroyedAttacker ? ` · ${att} destroyed` : ""}`,
        hp: { [att]: num(c.counterDamage) }, structs: [c.counterByStructId].filter(Boolean) });
    }
    if (s.targetCountered) {
      out.push({ kind: "counter", text: `${SIDE[tgt]} ${word} · ${SIDE[att]} −${num(s.targetCounteredDamage)} HP${s.targetCounterDestroyedAttacker ? ` · ${att} destroyed` : ""}`,
        hp: { [att]: num(s.targetCounteredDamage) }, structs: [s.targetStructId].filter(Boolean) });
    }
  }
  return out;
}

const RAID_STEP = {
  initiated: () => `${SIDE.B} arrived · the raid began`,
  shieldsVulnerable: () => `${SIDE.A}'s shields are down`,
  ongoing: () => `${SIDE.A} restored shields`,
  raidSuccessful: (d, ore) => (ore > 0 ? `${SIDE.B} raided · took ${ore} ore` : `${SIDE.B} raided · took 0 ore: there was none stored`),
  attackerDefeated: () => `${SIDE.B} defeated · its fleet went home`,
  attackerRetreated: () => `${SIDE.B} withdrew`,
  demilitarized: () => "Planet completed; raider sent home",
};

/**
 * The replay's steps from a raid's rows. who: { raider, defender } player IDs; fleetId names
 * the raiding fleet; seized is the raid row's ore, used when the status row does not carry it.
 * Each step: { n, text, line, category, block, seq, hp: { A, B }, structs, unread }.
 */
export function replaySteps(rows, { raider = "", fleetId = "", seized = null } = {}) {
  const side = (pid) => (pid && String(pid) === String(raider) ? "B" : "A");
  const steps = [];
  for (const r of [...(rows || [])].sort(byOrder)) {
    if (!SHOWN.has(r.category)) continue;
    const d = detailOf(r);
    const base = { category: r.category, block: num(r.block_height), seq: num(r.seq), time: r.time || "" };
    if (!d || d.stub === true || d.stub === "true") {
      steps.push({ ...base, text: "a large event the Guild API did not return in full", hp: {}, structs: [], unread: true });
      continue;
    }
    if (r.category === "struct_attack") { for (const s of attackSteps(d, side)) steps.push({ ...base, ...s }); continue; }
    if (r.category === "raid_status") {
      if (fleetId && fleetOf(d) && fleetOf(d) !== String(fleetId)) continue; // another fleet's raid on the same planet
      const f = RAID_STEP[d.status];
      const ore = num(d.seized_ore ?? d.seizedOre ?? (d.status === "raidSuccessful" ? seized : 0));
      steps.push({ ...base, text: f ? f(d, ore) : `the raid's state became ${d.status}`, hp: {}, structs: [] });
      continue;
    }
    const mine = !fleetId || fleetOf(d) === String(fleetId);
    const start = d.block_start_raid ?? d.blockStartRaid;
    const text = {
      shield_change: `${SIDE.A}'s shield changed`,
      block_raid_start: start == null ? "The raid clock changed" : Number(start) === 0 ? "The raid clock cleared" : "The raid clock started",
      fleet_arrive: mine ? `${SIDE.B} arrived` : "Another fleet arrived",
      fleet_depart: mine ? `${SIDE.B} left` : "Another fleet left",
      struct_defense_add: `${SIDE.A} set a defender`,
      struct_defense_remove: `${SIDE.A} removed a defender`,
    }[r.category];
    steps.push({ ...base, text, hp: {}, structs: [] });
  }
  return steps.map((s, i) => ({ ...s, n: i + 1, hp: { A: num(s.hp?.A), B: num(s.hp?.B) }, line: `step ${i + 1} · ${s.text}` }));
}

/**
 * The replay at step k of n (0 is before the first event). Future events stay hidden: the feed
 * is steps 1..k. At the start Back is dashed; at the end Play is dashed and Next reads Replay
 * from start (L4 2, 2a).
 */
export function replayAt(steps, k) {
  const n = steps.length;
  const at = Math.max(0, Math.min(n, Math.floor(Number(k) || 0)));
  const seen = steps.slice(0, at);
  const lost = { A: 0, B: 0 };
  for (const s of seen) { lost.A += s.hp.A; lost.B += s.hp.B; }
  const last = seen[seen.length - 1];
  const lostWords = [lost.A ? `side A (defender) lost ${lost.A} HP` : "", lost.B ? `side B (raider) lost ${lost.B} HP` : ""].filter(Boolean).join(" · ");
  return {
    k: at, n, feed: seen, atStart: at === 0, atEnd: at === n,
    scene: at === 0 ? `Step 0 of ${n} · before the first recorded event` : `Step ${at} of ${n} · ${last.text}`,
    lost, lostWords,
    back: { label: "Back", reason: at === 0 ? "this is the first step" : "" },
    play: { label: "Play", reason: at === n ? "nothing left to play" : "" },
    next: { label: at === n ? "Replay from start" : "Next", to: at === n ? 0 : at + 1 },
  };
}

/** A generated summary of the recorded steps: machine prose, labelled as such where it is shown. */
export function summaryOf(steps, { status = "", running = false } = {}) {
  const shots = steps.filter((s) => s.kind === "shot").length;
  const counters = steps.filter((s) => s.kind === "counter").length;
  const lost = replayAt(steps, steps.length).lost;
  const last = [...steps].reverse().find((s) => s.category === "raid_status");
  const end = running ? "The raid had not ended when this was read." : TERMINAL.has(status) && last ? `It ended: ${last.text}.` : "";
  return [`${steps.length} recorded event${steps.length === 1 ? "" : "s"}: ${shots} shot${shots === 1 ? "" : "s"} and ${counters} counter${counters === 1 ? "" : "s"}.`,
    `Side A (defender) lost ${lost.A} HP; side B (raider) lost ${lost.B} HP.`, end].filter(Boolean).join(" ");
}

/** The text a raider signs to prove a key flew a raid. A signature, not a transaction. */
export const proofText = ({ chainId, planetId, fleetId, address, height }) => `STRUCTS-RAID-ACCOUNT|CHAIN${chainId}|PLANET${planetId}|FLEET${fleetId}|ADDRESS${address}|HEIGHT${height}`;
