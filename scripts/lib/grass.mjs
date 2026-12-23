// Read a guild's live event stream (GRASS) with nothing installed. Needs Node 22 or newer. Reads only.
//
//   import { events } from "./scripts/lib/grass.mjs";
//   for await (const { subject, event } of events(["structs.planet.2-1.>"])) console.log(subject, event);
//
// It connects again by itself, with a growing pause. Whatever happened in between is not sent again, so
// it yields { reconnected: true } at each new connection after the first: read the current state there.

export const STREAM = "wss://crew.oh.energy:1443";
const SILENT_MS = 300_000; // the server pings every couple of minutes, so five silent minutes is a dead line

/** One connection. Calls `on` for each message until the line drops, then resolves with the reason. */
function listen(url, subjects, on, signal) {
  return new Promise((resolve) => {
    const socket = new WebSocket(url);
    socket.binaryType = "arraybuffer";
    let buffer = Buffer.alloc(0), asked = false, timer, over = false;
    const end = (why) => { if (over) return; over = true; clearTimeout(timer); signal?.removeEventListener("abort", stop); socket.close(); resolve({ why, asked }); };
    const stop = () => end("stopped");
    const alive = () => { clearTimeout(timer); timer = setTimeout(() => end("the stream went silent"), SILENT_MS); };
    signal?.addEventListener("abort", stop);
    alive();
    socket.onerror = () => end("could not reach the stream");
    socket.onclose = () => end("the stream closed");
    socket.onmessage = ({ data }) => {
      alive();
      buffer = Buffer.concat([buffer, Buffer.from(data)]); // one message can arrive in pieces
      for (let at; !over && (at = buffer.indexOf("\r\n")) >= 0;) {
        const line = buffer.toString("utf8", 0, at), words = line.split(" ");
        if (words[0] === "MSG") { // MSG subject id [reply] size
          const from = at + 2, size = Number(words.at(-1));
          if (buffer.length < from + size + 2) return;
          const text = buffer.toString("utf8", from, from + size);
          buffer = buffer.subarray(from + size + 2);
          let event; try { event = JSON.parse(text); } catch { event = { text }; }
          on({ subject: words[1], event });
          continue;
        }
        buffer = buffer.subarray(at + 2);
        if (words[0] === "PING") socket.send("PONG\r\n");
        else if (words[0] === "-ERR") end(line);
        else if (words[0] === "INFO" && !asked) {
          asked = true;
          socket.send(`CONNECT {"verbose":false}\r\n${subjects.map((s, i) => `SUB ${s} ${i + 1}\r\n`).join("")}`);
          on({ connected: true });
        }
      }
    };
  });
}

/**
 * Every message on these subjects, for as long as you keep reading.
 * @param {string[]} subjects such as "structs.planet.2-1.>"
 * @param {{ url?: string, signal?: AbortSignal, log?: (line: string) => void, retryMs?: number }} [options]
 */
export async function* events(subjects, { url = STREAM, signal, log = (line) => console.error(line), retryMs = 1000 } = {}) {
  if (!subjects.length || subjects.some((s) => !s || /\s/.test(s))) throw new Error("Pass at least one subject, with no spaces in it.");
  const queue = [], inner = new AbortController();
  let wake = () => {}, reached = false, failed = 0, dead = null, first = true;
  signal?.addEventListener("abort", () => inner.abort());
  if (signal?.aborted) return;
  const on = (item) => {
    if (item.connected) {
      failed = 0; reached = true; log(`connected to ${url}`);
      if (first) { first = false; return; }
      item = { reconnected: true };
    }
    queue.push(item); wake();
  };
  (async () => {
    while (!inner.signal.aborted) {
      const { why } = await listen(url, subjects, on, inner.signal);
      if (inner.signal.aborted) break;
      failed += 1;
      if (!reached && failed >= 4) { dead = new Error(`${url}: ${why}`); break; }
      const pause = Math.min(retryMs * 2 ** (failed - 1), 60_000);
      log(`${why}; connecting again in ${pause / 1000} s. Events in between are lost.`);
      await new Promise((r) => { const t = setTimeout(r, pause); inner.signal.addEventListener("abort", () => { clearTimeout(t); r(); }, { once: true }); });
    }
    inner.abort(); wake();
  })();
  try {
    for (;;) {
      while (queue.length) yield queue.shift();
      if (inner.signal.aborted) { if (dead) throw dead; return; }
      await new Promise((r) => { wake = r; });
    }
  } finally { inner.abort(); }
}
