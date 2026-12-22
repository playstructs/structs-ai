// Struct sprites, as drawn in the game (scripts/generate-docs-art.py makes them from structs-webapp).
const NAMES = { 1: "command-ship", 2: "battleship", 3: "starfighter", 4: "frigate", 5: "pursuit-fighter", 6: "stealth-bomber", 7: "interceptor", 8: "mobile-artillery", 9: "tank", 10: "sam-launcher", 11: "cruiser", 12: "destroyer", 13: "submersible", 14: "ore-extractor", 15: "ore-refinery", 16: "orbital-shield", 17: "jamming-satellite", 18: "ore-bunker", 19: "defense-cannon", 20: "field-generator" };
/** The sprite for a struct type, or "" for the two big generators, which have none. */
export const art = (id) => (NAMES[id] ? `/assets/docs/img/struct-${id}-${NAMES[id]}.png` : "");
export const TYPE_NAMES = Object.fromEntries(Object.entries(NAMES).map(([id, s]) => [id, s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).replace(/^Sam/, "SAM")]));
