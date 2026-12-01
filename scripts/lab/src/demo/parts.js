// Sample content for the parts gallery (#system/parts), transcribed from L0 of the low-fi
// wireframes (specs.py). It renders only inside a demoFrame. None of it is on chain.

export const OVERNIGHT = [
  { who: "Kestrin", what: "hit your Command Ship", record: "Kestrin's Raider fired twice at block N: your Command Ship went from 6 to 4 HP. Its gate held." },
  { who: "Agent", what: "shot back", why: "Your agent's standing order: answer any shot at the Command Ship with Starfighter 2." },
];
export const FIXES = [
  { label: "Switch off a struct", online: 1, soonest: 1, lost: 0, self: true },
  { label: "Buy power", online: 1, soonest: 3, lost: 0, self: true },
  { label: "Infuse", online: 1, soonest: 1, lost: 0, self: true, unavailable: "Your vault is empty" },
];
export const PLAYERS = [
  { label: "Fenwick · 1-208", value: "1-208" },
  { label: "Fenwick Vale · 1-311", value: "1-311" },
  { label: "Saltglass · 1-77", value: "1-77" },
  { label: "Brannoc · 1-12", value: "1-12" },
];
export const ROWS = [
  ["First row", "ok", "1"],
  ["Second row", "off", "2"],
];
export const CELLS = { costs: "fee or charge", takes: "what it moves or changes for you", others: "who else it affects", undo: "how to take it back" };
export const QUIET_CELLS = { costs: "Free", others: "nobody else", takes: "1 g of Alpha from your vault into reactor 3-N, about 960 W for you", undo: "Defuse it; the Alpha returns after the cooldown" };
export const DESTROY_CELLS = { costs: "Free", takes: "the thing", others: "Nothing new", undo: "None" };
export const TWO_SIG = ["Choose", "Wallet 1", "Wallet 2", "Lands"];
