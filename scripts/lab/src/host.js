// What the boards need from the shell in main.js (redraw the status strip, redraw the page,
// open an area, read the autopilot's log), registered by main.js so modules don't import it.
export const HOST = {
  chrome: () => {},
  redraw: () => {},
  go: () => {},
  /** The jobs as last read. */
  jobs: () => [],
  /** The line that says what to do about a raider, for the top of War: null when nothing is wrong. */
  warLine: () => null,
  /** The ship a War visit should fire from, when the Inspector chose one. */
  ship: null,
  /** The struct a War visit should aim at, when the map chose one. */
  target: null,
  /** The autopilot's log: [{ at, height, kind, id, ok, txhash, why }], newest first. */
  autoLog: () => [],
};
export const setHost = (h) => Object.assign(HOST, h);
