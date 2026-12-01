// Demo mode, with no dependencies (so Node can test it): on while a page drawn from sample
// data is on screen. Nothing signs while it is on: sign.js calls assertLive() before it
// simulates or opens the wallet, and a node inside a sample frame never signs either.

export class DemoError extends Error { constructor() { super("Sample data: nothing signs here."); this.demo = true; } }

let DEMO = 0;
/** Demo mode: on while a page drawn from sample data is on screen. */
export const inDemo = () => DEMO > 0;
export function setDemo(on) {
  DEMO = on ? 1 : 0;
  if (typeof document !== "undefined") document.documentElement.toggleAttribute("data-lab-demo", !!on);
}
/** True when a node sits inside a sample frame. */
export const isDemoNode = (n) => !!n?.closest?.(".demo-frame");
/** Throws DemoError when demo mode is on or `node` sits in a sample frame. Every real signing path calls it first. */
export function assertLive(node) {
  if (inDemo() || isDemoNode(node)) throw new DemoError();
}
