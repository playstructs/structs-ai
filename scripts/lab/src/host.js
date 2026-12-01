// What the boards need from the shell in main.js (redraw the status strip, redraw the page,
// open an area, read the autopilot's log), registered by main.js so modules don't import it.
export const HOST = {
  chrome: () => {},
  redraw: () => {},
  go: () => {},
  /** The autopilot's log: [{ at, height, kind, id, ok, txhash, why }], newest first. */
  autoLog: () => [],
};
export const setHost = (h) => Object.assign(HOST, h);
