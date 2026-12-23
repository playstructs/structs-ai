// Sample operator for the walkthrough of running fifty players (L5 Operator), transcribed
// from the low-fi wireframes (specs.py). Every player, key and figure here is sample data,
// not on chain, and renders only inside a demoFrame. No imports: data only.

export const PLAYERS_TOTAL = 50;
/** The five that need you, as the board's table draws them. */
export const NEEDS = [
  { name: "Wren", hp: "2 of 6", gate: "up", ore: 2, power: "ok", needs: "raider in orbit", orders: "defend", kind: "raider" },
  { name: "Lark", hp: "6 of 6", gate: "down", ore: 1, power: "ok", needs: "shields down", orders: "defend", kind: "gate", record: "Player 1-205 · key 0x… · IDs live here only" },
  { name: "Fell", hp: "6 of 6", gate: "up", ore: 0, power: "offline", needs: "can't act", orders: "none", kind: "cant" },
  { name: "Sorrel", hp: "6 of 6", gate: "down", ore: 3, power: "ok", needs: "shields down", orders: "defend", kind: "gate" },
  { name: "Tansy", hp: "5 of 6", gate: "up", ore: 0, power: "ok", needs: "out of date", orders: "mine", kind: "stale" },
];
export const FILTERS = [
  { label: "Needs you", value: "needs", count: 5 }, { label: "Raider in orbit", value: "raider", count: 1 }, { label: "Shields down", value: "gate", count: 2 },
  { label: "Can't act", value: "cant", count: 1 }, { label: "Out of date", value: "stale", count: 1 }, { label: "All", value: "all", count: 50 },
];
export const GUARD = { q: "Guard Wren's Command Ship with Starfighter 2?", why: "Why it asks: Kestrin hit Wren's Command Ship overnight, and nothing guards it now.",
  ships: [{ label: "Starfighter 2 · undamaged", value: "Starfighter 2", hp: "undamaged" }, { label: "Starfighter 1 · 2 of 3 HP", value: "Starfighter 1", hp: "2 of 3 HP" }] };
export const guardCells = (ship, hp) => ({ costs: "Needs 1 charge: Wren's is full; guarding resets it", takes: `Wren's ${ship} (${hp}), which stays on guard`, others: "Anyone watching sees which Starfighter guards the Command Ship", undo: "Clear the guard: needs 1 charge again" });

/** Who can act on your players (L5 3): permission cards, most recently used first. */
export const CARDS = [
  { who: "Bracken · 1-460 · agent player", how: "granted by you at block N · used 2 min ago", edit: true },
  { who: "Rook · 1-461 · worker player", how: "granted by you at block N · used yesterday" },
  { who: "50 old keys", how: "not used in 90 days", old: true },
  { who: "API token", how: "ends at sign-out" },
];

/** The old keys: 50 players, two held by a delegation in flight. */
export const OLD_KEYS = 50;
export const HELD = [
  { name: "Lark", alpha: 0.25, why: "a redelegation in flight holds it", loses: 240, after: "stays online at 575 of 960 W", keeps: "keeps its old key, revocable with no loss once its redelegation clears (a date read from the chain)" },
  { name: "Fell", alpha: 0.5, why: "a 0.2 Alpha defusion in flight holds it", loses: 480, after: "stays offline", keeps: "keeps its old key, revocable with no loss once you cancel its defusion or it completes", cancel: true },
];
export const SIGNERS = [
  { label: "Your operator key · counts toward the 40-a-block cap", value: "operator" },
  { label: "Your primary key · exempt from the 40-a-block cap", value: "primary" },
];
/** In the walkthrough, what your other keys already sent in the second transaction's block. */
export const BUSY_BLOCK = 17;
export const STUCK_WARN = "Lark's and Fell's stakes stay on their old keys; once this lands, whoever holds a key can claim it. The 0.2 Alpha already defusing from Fell's old key returns to that address on date F, not to Fell's vault.";
export const REREG = "Register each key again, if you still hold it and no one has used it";
export const REREG_HELD = "Register each key again after its delegation clears (date F for Fell, the redelegation's date for Lark), if you still hold it and no one has used it; that sweeps its Alpha into the vault and its power comes back";

/** Fell's cancel and revoke in one transaction (L5 4c). */
export const FELL = {
  q: "Cancel Fell's defusion, then revoke its old key?",
  cells: { costs: "Free · one signature by your primary key (your operator key holds no infuse rights), two messages: the cancel, then the revoke; if either is refused, neither lands; refused only if your keys already sent all 40 in that block: only the cancel counts",
    takes: ["Message 1, the cancel: Fell's 0.2 Alpha goes back onto Halcyon (+192 W)", "Message 2, the revoke: the 0.7 Alpha moves into Fell's vault, still staked, with its 672 W · Fell online at 1,075 of 1,152 W"],
    others: "Halcyon's reactor regains 8 W, the fixed 4% its operator takes", undo: "Register it again, if you still hold the key and no one has used it" },
  lands: "Fell's old key revoked with its stake · Fell online · read back at block N",
};

/** Renames (L5 6). */
export const RENAMES = [["Lark", "Fieldmouse"], ["Wren", "Ostler"], ["Fell", "Gannet"], ["Sorrel", "Hayward"], ["Tansy", "Millrace"]];
export const RENAME_WHY = "One name pattern links your 50: anyone reading the chain can group players named alike and treat them as one operator.";
