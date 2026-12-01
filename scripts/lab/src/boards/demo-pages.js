// The walkthrough pages (sample data only, demo mode on while one is on screen). Listed here,
// apart from the boards that draw them, so the shell knows a page is a walkthrough before its
// chunk has loaded.

export const GUILD_DEMO_PAGES = ["guild/officer", "guild/officer-settings", "guild/removed", "guild/officer-ranks"];
export const BANK_DEMO_PAGES = ["guild/bank-officer"];
export const POWER_DEMO_PAGES = ["guild/power-officer"];
export const OPERATOR_DEMO_PAGES = ["operator/players", "operator/who-can-act", "operator/rename"];
export const DEMO_PAGES = [...GUILD_DEMO_PAGES, ...BANK_DEMO_PAGES, ...POWER_DEMO_PAGES, ...OPERATOR_DEMO_PAGES];
