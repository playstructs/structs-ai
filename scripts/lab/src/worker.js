// A hashing worker: searches nonces start, start+stride, … and reports often, so the
// page can show the search as it happens. The page stops a worker by terminating it.
import { search, searchBinary } from "./pow.js";

self.onmessage = (e) => {
  const { prefix, target, challenge, limit, start, stride } = e.data;
  let next = start, tried = 0, best = -1, bestNonce = 0, bestHex = "";
  const chunk = 20000;
  const t0 = performance.now();
  let lastReport = t0;
  for (;;) {
    const r = challenge ? searchBinary(challenge, limit, next, stride, chunk) : search(prefix, target, next, stride, chunk);
    tried += r.tried;
    if (r.best > best) { best = r.best; bestNonce = r.bestNonce; bestHex = r.bestHex; }
    if (r.found) { self.postMessage({ type: "found", nonce: r.nonce, hex: r.hex, zeros: r.zeros, tried, ms: performance.now() - t0 }); return; }
    next = r.next;
    const now = performance.now();
    if (now - lastReport > 250) {
      self.postMessage({ type: "progress", tried, ms: now - t0, best, bestNonce, bestHex, sample: r.sample });
      lastReport = now;
    }
  }
};
