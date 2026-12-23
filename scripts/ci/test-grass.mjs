// scripts/lib/grass.mjs against a small fake stream: split frames, a ping, a dropped line, a dead address.
import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createHash } from "node:crypto";
import { events } from "../lib/grass.mjs";

// Node had no WebSocket of its own before 22.
const skip = typeof WebSocket === "undefined" ? "needs Node 22" : false;

const frame = (data, { opcode = 2, fin = true } = {}) => {
  const b = Buffer.from(data), size = b.length < 126 ? Buffer.from([b.length]) : Buffer.from([126, b.length >> 8, b.length & 255]);
  return Buffer.concat([Buffer.from([(fin ? 0x80 : 0) | opcode]), size, b]);
};
const msg = (subject, event) => { const b = Buffer.from(JSON.stringify(event)); return Buffer.concat([Buffer.from(`MSG ${subject} 1 ${b.length}\r\n`), b, Buffer.from("\r\n")]); };
const unmask = (b) => { let at = 0, out = ""; while (at < b.length) { let n = b[at + 1] & 127, k = at + 2; if (n === 126) { n = b.readUInt16BE(k); k += 2; } const mask = b.subarray(k, k + 4); out += Buffer.from(b.subarray(k + 4, k + 4 + n)).map((x, i) => x ^ mask[i % 4]).toString(); at = k + 4 + n; } return out; };

function stream(turns) {
  const heard = [], open = new Set(), server = http.createServer();
  server.on("upgrade", (req, socket) => {
    const turn = turns.shift(); if (!turn) { socket.destroy(); return; }
    const accept = createHash("sha1").update(`${req.headers["sec-websocket-key"]}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest("base64");
    open.add(socket);
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
    socket.write(frame('INFO {"server_id":"x"}\r\n'));
    let n = 0; socket.on("data", (d) => { const text = unmask(d); heard.push(text); turn(socket, n++, text); }); socket.on("error", () => {});
  });
  return new Promise((r) => server.listen(0, "127.0.0.1", () => r({ url: `ws://127.0.0.1:${server.address().port}`, heard, close: () => { for (const x of open) x.destroy(); server.close(); } })));
}

test("reads split messages, answers a ping, and says when it had to connect again", { skip }, async () => {
  const cut = msg("structs.planet.2-1.1-1", { category: "raid_status", name: "Ünï" + "x".repeat(200) });
  const s = await stream([
    (socket) => { socket.write(frame(cut.subarray(0, 60), { fin: false })); socket.write(frame(cut.subarray(60), { opcode: 0 })); socket.write(frame(Buffer.alloc(0), { opcode: 8 })); socket.end(); },
    (socket, n) => { if (n === 0) socket.write(frame("PING\r\n")); else if (n === 1) socket.write(frame(Buffer.concat([msg("a", { n: 1 }), msg("b", { n: 2 })]))); },
  ]);
  const got = [];
  for await (const item of events(["structs.planet.2-1.>"], { url: s.url, log() {}, retryMs: 5 })) { got.push(item); if (got.length === 4) break; }
  s.close();
  assert.ok(got[0].event.name.startsWith("Ünï"));
  assert.deepEqual(got.slice(1), [{ reconnected: true }, { subject: "a", event: { n: 1 } }, { subject: "b", event: { n: 2 } }]);
  assert.match(s.heard[0], /^CONNECT .*\r\nSUB structs\.planet\.2-1\.> 1\r\n$/);
  assert.equal(s.heard.at(-1), "PONG\r\n");
});

test("gives up on an address that never answers, and refuses a bad subject", { skip }, async () => {
  const s = await stream([]); s.close();
  await assert.rejects(async () => { for await (const _ of events(["x"], { url: s.url, log() {}, retryMs: 1 })); }, /could not reach/);
  await assert.rejects(async () => { for await (const _ of events(["a b"], { url: s.url })); }, /no spaces/);
});

test("stops when told to", { skip }, async () => {
  const s = await stream([() => {}]), stop = new AbortController();
  setTimeout(() => stop.abort(), 100);
  for await (const _ of events(["x"], { url: s.url, log() {}, signal: stop.signal }));
  s.close();
});
