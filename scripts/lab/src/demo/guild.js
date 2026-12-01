// Sample guild for the officer walkthroughs (L8 Running a guild, L9 Ranks), transcribed from
// the low-fi wireframes (specs.py, resolved in specs.json). Tidewright Union and everyone in
// it are sample data: none of it is on chain, and it renders only inside a demoFrame.
// No imports: this file is data only.

export const G = { name: "Tidewright Union", members: 42, entry: 101, entrySub: "North Ring", reactor: "Halcyon", joinMin: "0 Alpha", owner: "Marrow", reviewer: "Brannoc" };
export const VIEWERS = {
  owner: { key: "owner", name: "Marrow", rank: 1, label: "Marrow, the owner (rank 1)" },
  officer: { key: "officer", name: "Wenlock", rank: 3, label: "Wenlock, an officer (rank 3)" },
};

export const GET_IN = [
  "Direct join · minimum 0 Alpha · anyone can join",
  "Requests · people with membership rights approve",
  "Invites · people with membership rights invite",
  "Rank purchase · off · rank sales can let non-members buy in",
];

/** A sample of the 42 members: name, rank, substation. */
export const MEMBERS = [
  { name: "Marrow", rank: 1, sub: "North Ring", owner: true },
  { name: "Brannoc", rank: 2, sub: "North Ring" },
  { name: "Wenlock", rank: 3, sub: "North Ring" },
  { name: "Thistle", rank: 4, sub: "North Ring" },
  { name: "Linnet", rank: 5, sub: "North Ring" },
  { name: "Corrow", rank: 8, sub: "North Ring" },
  { name: "Saltglass", rank: 12, sub: "North Ring" },
  { name: "Vesk", rank: 14, sub: "North Ring" },
  { name: "Kestle", rank: 101, sub: "North Ring" },
  { name: "Tamsin", rank: 101, sub: "Dockside" },
  { name: "Oriel", rank: 101, sub: "Dockside" },
  { name: "Rook", rank: 101, sub: "North Ring" },
];
export const MEMBERS_SHOWN = 2; // Brannoc and Saltglass, as the board draws them

export const REQUESTS = [
  { name: "Orchardine", now: "now in Ferrovia Coop" },
  { name: "Pellam", now: "no guild" },
  { name: "Ysolde", now: "no guild" },
];
const CONTEST_JOIN = "While contest 1 runs, Guild Stack moves Orchardine's 300 points from Ferrovia Coop (1,400 → 1,100) to Tidewright Union (1,600 → 1,900): no member of Tidewright Union covers 2-63, and no other Ferrovia Coop member does; sector 44 and 1st place pass to Tidewright Union, then ahead by 2 sectors to 1";
export const ANSWER_ITEMS = [
  { label: "Approve · joins at rank 101 on North Ring", value: "approve" },
  { label: "Deny · the request is deleted; the denial is published", value: "deny" },
];
export const answerCells = (actor) => ({
  costs: "Free",
  takes: ["Approve: joins at rank 101 on North Ring, leaving their current substation", "Deny: the request row is deleted"],
  others: ["Approve: North Ring's shares fall from 388 W to 368 W (19 players); Orchardine draws 75 W, so online at 368 W", `Approve: ${CONTEST_JOIN}`, "Deny: Orchardine, and anyone reading chain events, sees the denial", `Guild log: ${actor} answered Orchardine's request; with Approve, North Ring's 18 are told their new share`],
  undo: ["Approve: only by removing them", "Deny: they can request again"],
});
export const approveCells = (actor) => ({
  costs: "Free",
  takes: "Orchardine leaves Ferrovia Coop and joins at rank 101 on North Ring",
  others: ["North Ring's shares fall from 388 W to 368 W (19 players); Orchardine draws 75 W, so online at 368 W; nobody offline", CONTEST_JOIN, `Guild log: ${actor} approved Orchardine; North Ring's 18 are told their new share`],
  undo: "Only by removing them",
});
export const DENY_CELLS = {
  costs: "Free", takes: "The request row is deleted",
  others: ["Orchardine, and anyone reading chain events, sees the denial", "Orchardine can still join directly at once while the join minimum is 0: denying deletes only their request"],
  undo: "They can request again, or join directly while the minimum is 0",
};
export const joinLands = (approver) => `Orchardine joined at rank 101 on North Ring${approver ? ` · approved by ${approver}` : ""} · 368 W each, Orchardine online · read back at block N`;
export const DENY_LANDS = "Orchardine's request denied · the row is gone, and the denial is public · 2 requests waiting · read back at block N";

export const INVITE_PICK = [
  { label: "Fenwick · no guild · 1-208", value: "Fenwick", id: "1-208" },
  { label: "Fenwick Vale · in Ferrovia Coop · 1-311", value: "Fenwick Vale", id: "1-311" },
  { label: "Fenwickson · no guild · 1-412", value: "Fenwickson", id: "1-412" },
  { label: "Saltglass · in Tidewright Union · 1-77", value: "Saltglass", id: "1-77", member: true },
];

export const REASON = "Spamming the guild channel";
export const REASON_HINT = "sent to Saltglass as a message; the guild log shows who acted, on whom, what changed and the block, never the reason";
export const REMOVE_WARN = "They can rejoin at once while the join minimum is 0. It also unplugs them from North Ring, because you hold connection rights there.";
const CONTEST_LEAVE = "While contest 1 runs, Guild Stack moves Saltglass's 400 points out of Tidewright Union (1,600 → 1,200): no other member covers 2-14 or 2-77";
const NR_REST = "North Ring's other 17 rise from 388 W to 411 W each; nobody offline";
export const leaveCells = (actor) => ({
  costs: "Free", takes: "Saltglass becomes guildless at rank 101 and is disconnected from North Ring",
  others: [NR_REST, "Saltglass keeps a direct grant to connect players on North Ring: they can reconnect themself to North Ring", CONTEST_LEAVE, `Guild log: ${actor} removed Saltglass; Saltglass gets your reason as a message; North Ring's other 17 are told their new share`],
  undo: "Invite them back; they return at rank 101",
});
export const REVOKE_CELLS = {
  costs: "Free · one signature", takes: "Saltglass becomes guildless at rank 101 and is disconnected from North Ring, and their North Ring connect-players grant is revoked",
  others: [NR_REST, "Saltglass keeps no direct grant", CONTEST_LEAVE, "Guild log: Marrow removed Saltglass and revoked their North Ring connect grant; Saltglass is told both, with your reason; North Ring's other 17 are told their new share"],
  undo: "Invite them back; they return at rank 101",
};
export const removeLands = (by, revoke) => revoke
  ? "Saltglass removed, and their North Ring connect grant revoked · North Ring's other 17 at 411 W each · read back at block N"
  : `Saltglass removed${by ? ` by ${by} and disconnected from North Ring` : " from Tidewright Union"} · North Ring's other 17 at 411 W each · read back at block N`;
export const OFFICER_NO_REVOKE = "Leave their grants · needs ownership or a direct admin grant on North Ring; a rank can't give that";

/** Join rules on Settings: setting, now, exception, and its edit (▲ when it takes something away). */
export const JOIN_ROWS = [
  { name: "Direct join minimum", now: "0 Alpha", exc: "", edit: "minimum" },
  { name: "Requests", now: "with permission", exc: "", edit: "requests", danger: true },
  { name: "Invites", now: "with permission", exc: "", edit: "invites" },
  { name: "Entry rank", now: "101", exc: "never a rank", edit: "entry" },
  { name: "Entry substation", now: "North Ring", exc: "plus connection rights", edit: "entrysub" },
  { name: "Primary reactor", now: "Halcyon", exc: "never a rank", edit: "reactor" },
  { name: "Name rules", now: "3 rules, kept by structs.ai, not on chain", exc: "ranks 1–10", edit: "names" },
];
export const JOIN_COMMON = "The owner or a direct grant changes these; no rank holds them yet.";
export const DIRECT_OPEN = "While the join minimum is 0, anyone can join directly, whoever approves requests.";
export const WHO_APPROVES = [
  { label: "Closed · no one can request", value: "closed" },
  { label: "With permission · players with membership rights: ranks 1–5 and Halden; a direct grant counts from outside the guild", value: "permissioned" },
  { label: "Any member", value: "member" },
];
export const ANY_MEMBER_CELLS = {
  costs: "Free", takes: "Who may approve requests: players with membership rights → any member",
  others: ["Any member can approve or deny requests, if the key they sign with allows membership actions; primary keys do", "A direct grant no longer approves from outside the guild", "Guild log: Marrow let any member approve requests; every member is told they can now answer requests"],
  undo: "Set Who approves back to With permission",
};
export const CLOSED_CELLS = {
  costs: "Free", takes: "Who may approve requests: players with membership rights → no one; requests close",
  others: ["Players can't file a request. The 3 already waiting can't be approved or denied until requests reopen; each player can still withdraw", "Guild log: Marrow closed requests; every member is told"],
  undo: "Set Who approves back to With permission",
};
export const entryCells = (to) => ({
  costs: "Free", takes: `Entry rank: 101 → ${to}`,
  others: [`Today's 42 members keep their ranks; anyone who joins from now on starts at ${to}`, to === 102 ? "Newcomers would join at 102, one below the 26 members at 101, so a permission given to rank 101 or better reaches every member and no newcomer" : `Newcomers would join at ${to}`, `Guild log: Marrow made newcomers join at rank ${to}; every member is told the new entry rank`],
  undo: "Set the entry rank back to 101",
});
export const OWNER_PICK = [
  { label: "Brannoc · rank 2 · 1-12", value: "Brannoc" },
  { label: "Brannack · no guild · 1-640", value: "Brannack" },
];
export const BRANNOC_ADMIN = "Brannoc already holds direct admin: they could make themself owner, and set your rank, without you.";
export const HANDOVER_CELLS = {
  costs: "Free",
  takes: ["Brannoc gets every permission on the guild", "You keep rank 1 and what it reaches: invite, approve, remove, spend the guild vault, mint, allocate guild power, names and connect players on North Ring; your direct permissions go"],
  others: ["Every member is told Brannoc now owns Tidewright Union and decides ranks and settings", "Guild log: Marrow made Brannoc owner; every member is told"],
  undo: "Only Brannoc, or another direct admin, can hand it back",
};

/** As Saltglass, after the removal (L8 12). */
export const REMOVED = {
  by: "Marrow", role: "owner", reason: REASON, reviewer: "Brannoc",
  ask: "I was removed from Tidewright Union for spamming the guild channel. Could you review it and, if you agree, invite me back?",
  rejoinCells: { costs: "Free", takes: "You join Tidewright Union at rank 101 on North Ring", others: "Tidewright Union's members see you rejoin; North Ring's shares fall a little", undo: "Join or found another guild" },
};

// ---------------------------------------------------------------- L9 ranks (officer flows)
export const LADDER = [
  ["1", 1, "invite, approve, remove, spend the guild vault, mint, allocate guild power, names, connect players on North Ring"],
  ["2", 1, "invite, approve, remove, spend the guild vault, allocate guild power, names, connect players on North Ring"],
  ["3–5", 3, "invite, approve, remove, allocate guild power, names, connect players on North Ring"],
  ["6–10", 5, "names, connect players on North Ring"],
  ["11–20", 6, "connect players on North Ring"],
  ["101", 26, "nothing by rank"],
];
/** What each rank can do, per object: [permission, ranks, slot]. */
export const RANK_TABS = [
  { label: "The guild", on: "the guild", rows: [
    ["Invite, approve, remove (one chain permission)", "1–5", 5, "membership"], ["Spend the guild vault", "1–2", 2, "vault"], ["Mint tokens (also needs Spend the guild vault)", "1", 1, "mint"],
    ["Burn tokens", "none", 0, "burn"], ["Allocate guild power", "1–5", 5, "allocate"], ["Edit names and pictures", "1–10", 10, "names"], ["Change join rules", "none", 0, "join"],
    ["Change the entry substation (also needs connection rights on it)", "none", 0, "entrysub"]] },
  { label: "North Ring", on: "North Ring", rows: [["Connect players (also needs connection rights on each player)", "1–20", 20, "connect"], ["Sell or allocate its power", "none", 0, "sell"]] },
  { label: "Provider", on: "offer 10-12", rows: [["Buy from offer 10-12", "none", 0, "buy"]] },
];
/** Members at or better than a rank, from the ladder (ranks 3–5 hold 3, so a band counts whole). */
export const MEMBERS_UP_TO = { 1: 1, 2: 2, 5: 5, 10: 10, 20: 16, 101: 42 };
export const RANK_EDITS = {
  membership: { what: "invite, approve and remove", from: 5, to: 10, more: "5 more members (ranks 6–10) can invite, approve requests and remove anyone ranked below them" },
  vault: { what: "spend the guild vault", from: 2, to: 10, more: "8 more members (ranks 3–10) can spend the guild vault's 150 Alpha and 3,000 tokens: send them to any vault, or buy power on the market for the guild with them", warn: "8 more members can send the guild's 150 Alpha and 3,000 tokens to any vault; only the receiver can send it back." },
};
export const CHANGE_RANK = {
  pick: [{ label: "Saltglass · 1-77 · rank 12", value: "Saltglass" }],
  cells: { costs: "Free", takes: "Gains invite, approve, remove (one chain permission); allocate guild power; edit names and pictures",
    others: ["Saltglass can remove members at ranks 6–101 and resize or delete the guild's allocations, including the 10,000 W to North Ring that powers 24 players", "Guild log: Marrow moved Saltglass to rank 5; Saltglass is told: rank 5; can now remove members ranked 6 to 101"], undo: "Change it back" },
  officerWhy: "needs ownership or a direct admin grant; rank permissions can't give that",
};
export const DIRECT_GRANTS = [
  { who: "Brannoc", id: "1-12", grant: "admin: can make themself owner", by: "admin: Marrow, block N" },
  { who: "Halden", id: "1-64", grant: "membership: outside the guild, can invite, approve and remove anyone but the owner", by: "membership: Marrow, block N" },
  { who: "Thistle", id: "1-71", grant: "mint + spend the guild vault", by: "mint: Marrow, block N; vault: Brannoc, block M" },
];
export const BRANNOC_CAN = "Brannoc can make themself owner, set any member's rank (yours too), grant others the permissions they hold, take guild power under their own control and change the entry rank, rank sales, primary reactor and bank fees, without you.";
export const REVOKE_ADMIN_CELLS = { costs: "Free", takes: "Brannoc's direct admin grant on the guild; rank 2's permissions stay",
  others: ["Until this lands, Brannoc can still make themself owner", "Then Brannoc can't grant it back; only the owner or another direct admin can", "Guild log: Marrow took away Brannoc's direct admin; Brannoc is told"], undo: "Grant it again" };
export const GRANT_CELLS = { costs: "Free", takes: "A direct grant: it survives rank changes and removal",
  others: ["While Corrow is a member, Corrow can invite, approve requests and remove members ranked below them", "If Corrow leaves or is removed, the grant stays. While requests and invites are With permission, Corrow can still invite players, approve requests and remove any member but the owner", "Guild log: Marrow let Corrow invite, approve and remove members; Corrow is told what they can now do"], undo: "Revoke it here" };
export const RULES = [
  { label: "No slurs or hate speech", value: "No slurs or hate speech" },
  { label: "No impersonating a player or guild", value: "No impersonating a player or guild" },
  { label: "No real names or contact details", value: "No real names or contact details" },
];
export const MODERATE = { who: "Player 1-344 · rank 101", subject: "player 1-344", hidden: "The reported name, as plain text" };
/** Rank sales: ladder bands and what each reaches, for the price list. */
export const SALE_BANDS = [[5, 5, "invite, approve, remove, allocate guild power, names, connect players on North Ring"], [6, 10, "names, connect players on North Ring"], [11, 20, "connect players on North Ring"], [21, 100, "nothing by rank"]];
