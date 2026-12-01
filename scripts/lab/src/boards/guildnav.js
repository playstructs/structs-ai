// The guild's local nav (L8–L12): Members, Ranks, Bank, Guild power, Settings, with Guild
// first. Its own module, so walkthrough pages can draw it without importing a live board.
import { localNav } from "../ui/nav.js";

/** cur is the href of the section the page sits in. */
export const GUILD_NAV = (cur) => localNav("Guild", [{ label: "Guild", href: "#guild" }, { label: "Members", href: "#guild/members" }, { label: "Ranks", href: "#guild/ranks" }, { label: "Bank", href: "#guild/bank" }, { label: "Guild power", href: "#guild/power" }, { label: "Settings", href: "#guild/settings" }], cur);
