// Sample guild grid for the officer walkthroughs of guild power (L12): setting guild power
// aside, moving players and asking the guild's admin, transcribed from the low-fi wireframes
// (specs.py). Every substation, allocation and player here is sample data, not on chain, and
// renders only inside a demoFrame. No imports: data only.

export const GRID = {
  sentence: "12.5 Alpha of guild stake makes 12,000 W; 10,000 W goes to North Ring (18 players, 388 W each), which sends 2,000 W on to Dockside (6 players, 300 W each); 2,000 W stays free.",
  subs: [["North Ring", "10,000", "9,000", "2,000", "18 of 18", "388"], ["Dockside", "2,000", "1,800", "0", "4 of 6", "300"]],
  allocs: [["6-1", "Guild", "North Ring", "10,000", "dynamic"], ["6-2", "North Ring", "Dockside", "2,000", "dynamic"]],
  free: 2000,
};
export const OFFLINE = [["Tamsin", "575", "0", "300", "275"], ["Oriel", "575", "0", "300", "275"]];
export const OFFLINE_NOTE = "Each draws 575 W (player 25, Command Ship 50, Ore Extractor 500) and has no power of their own.";
export const EXTRACTORS = "Ask Tamsin and Oriel to switch off their Extractors · 575 → 75 W each; mining stops, and switching it back on restarts the mining clock if it is the planet's only Extractor";

export const TYPES = [
  { label: "Dynamic · you or ranks 1–5 can resize or delete it", value: "dynamic" },
  { label: "Static · fixed size; no one can shrink it; only the owner or a direct admin (Brannoc) can delete it", value: "static" },
  { label: "Automated · takes all the guild's power", value: "automated", unavailable: "only for a source with no allocations yet; the guild already sends 10,000 W" },
];
export const SET_STEPS = ["Choose", "Set aside", "Connect", "Lands"];
export const setAsideCells = (actor, officer) => ({
  costs: officer ? "Free · two signatures: this one, then Marrow's to connect it" : "Free · two signatures, the second after the first lands",
  takes: "2,000 W of guild power, set aside and not connected yet",
  others: ["The guild's free power: 2,000 → 0 W", ...(officer ? ["It stays set aside and unconnected until Marrow connects it; you can ask Marrow when it lands"] : []), "Ranks 1–5 can shrink or delete the 2,000 W at any time", `Guild log: ${actor} set aside 2,000 W of guild power · allocation 6-N, not connected`],
  undo: "Dynamic: change it or delete it",
});
export const OFFICER_SET_WARN = "You can set it aside, but only Marrow, the owner, or someone Marrow gives rights on that allocation, can connect it.";
export const SEND_TO = [{ label: "Dockside · 6 players", value: "Dockside" }, { label: "North Ring · 18 players", value: "North Ring" }];
export const CONNECT_CELLS = {
  costs: "Free", takes: "The 2,000 W allocation, pointed at Dockside",
  others: ["Dockside: 2,000 → 4,000 W in, 300 → 600 W each for its 6 players; Tamsin and Oriel online; nobody offline", "Guild log: Marrow connected 2,000 W of guild power to Dockside; Dockside's 6 are told their new share"],
  undo: "Point the allocation elsewhere",
};
export const CONNECT_NR_CELLS = {
  costs: "Free", takes: "The 2,000 W allocation, pointed at North Ring",
  others: ["North Ring: 10,000 → 12,000 W in; Dockside's Tamsin and Oriel stay offline", "Guild log: Marrow connected 2,000 W of guild power to North Ring"],
  undo: "Point the allocation elsewhere",
};
export const CONNECT_LANDS = "Dockside gets 4,000 W · 600 W each · nobody offline · read back at block N";
export const GIVE_BACK_CELLS = {
  costs: "Free", takes: "The 2,000 W allocation is deleted",
  others: ["The guild's free power: 0 → 2,000 W", "Tamsin and Oriel stay offline; nothing is set aside for Dockside any more", "Your ask to Marrow, if any, is withdrawn too", "Guild log: Wenlock gave back the 2,000 W set aside; Marrow is told"],
  undo: "Set the 2,000 W aside again, if it is still free",
};
export const BRANNOC_ASK = "Tamsin and Oriel are offline on Dockside: each draws 575 W against a 300 W share. Could you set aside all 2,000 W the guild has free and connect it to Dockside? Each share: 300 → 600 W, so both come online. You sign twice; I sign nothing.";
export const MARROW_ASK = "I set aside 2,000 W of guild power as 6-N for Dockside. Could you connect it? Tamsin and Oriel come online when it lands.";

/** After a cut (L12 1a, 1b): North Ring browned out and Dockside lost its power. */
export const CUT = {
  head: "Dockside lost its power at 03:10 · 5 offline",
  why: "North Ring's input fell from 10,000 W to 2,000 W when the guild allocation to North Ring was lowered at 03:10, by Brannoc · rank 2.",
  lost: ["Dockside · 6 players · 300 → 0 W each · 5 offline: Tamsin, Oriel, Mallow, Juniper, Halloway", "North Ring · 18 players · 388 → 100 W each"],
  fixes: ["Set aside and connect 4,000 W for Dockside · 10,000 W free · 600 W each · all 5 online · two signatures", "Recreate the allocation to Dockside · up to 1,800 W · 270 W each · Mallow, Juniper and Halloway online · North Ring's 18 drop to 0 W each, online on their own power · two signatures", "Move players to North Ring · Mallow and Juniper online · North Ring's 18 go from 100 to 90 W", "Restore North Ring only · 10,000 W · North Ring's 18 rise to 500 W each · Dockside stays at 0 W"],
};
export const MOVE_PICKS = [
  { label: "Mallow · 0 → 90 W", value: "Mallow", checked: true },
  { label: "Juniper · 0 → 90 W", value: "Juniper", checked: true },
  { label: "Halloway · would stay 30 W short", value: "Halloway" },
  { label: "Sedge · online on their own power", value: "Sedge", unavailable: "a move would only lower everyone's share" },
  { label: "Tamsin", value: "Tamsin", unavailable: "hasn't given you connection rights" },
  { label: "Oriel", value: "Oriel", unavailable: "hasn't given you connection rights" },
];
export const moveCells = (names) => ({
  costs: "Free", takes: `${names.join(" and ")} moved to North Ring`,
  others: [`North Ring's 18: 100 → ${100 - 5 * names.length} W each; ${names.join(" and ")} back online; Tamsin, Oriel and Halloway stay offline on Dockside`, `Guild log: Marrow moved ${names.join(" and ")} to North Ring; each is told`],
  undo: "Move them back",
});
