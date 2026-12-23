#!/usr/bin/env python3
"""Print live game events, one JSON object a line. Needs only Python 3.8 or newer: no packages, no key.

  python3 scripts/listen.py "structs.planet.2-1.>"                     events on one planet
  python3 scripts/listen.py "structs.planet.*.*" --category raid_status --count 1
  python3 scripts/listen.py ">" --seconds 60                           everything, for a minute

It reads only. After "connected" on stderr, anything you missed while away is not sent again:
read the current state, then act on what follows.

Exit codes: 0 done · 1 never reached the stream · 2 bad arguments · 3 time ran out before --count events.
"""
import argparse, base64, json, os, socket, ssl, struct, sys, time
from urllib.parse import urlsplit

STREAM = "wss://crew.oh.energy:1443"


class Stream:
    """The few parts of WebSocket and NATS that listening needs."""

    def __init__(self, url, timeout=15):
        u = urlsplit(url)
        host, port = u.hostname, u.port or (443 if u.scheme == "wss" else 80)
        self.sock = socket.create_connection((host, port), timeout)
        if u.scheme == "wss":
            self.sock = ssl.create_default_context().wrap_socket(self.sock, server_hostname=host)
        self.raw, self.text = b"", b""
        key = base64.b64encode(os.urandom(16)).decode()
        self.sock.sendall((f"GET {u.path or '/'} HTTP/1.1\r\nHost: {host}:{port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                           f"Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n").encode())
        while b"\r\n\r\n" not in self.raw:
            self._fill()
        head, self.raw = self.raw.split(b"\r\n\r\n", 1)
        status = head.split(b"\r\n")[0].decode("latin-1")
        if " 101 " not in status + " ":
            raise ConnectionError(f"the server did not open a stream: {status}")

    def _fill(self):
        got = self.sock.recv(65536)
        if not got:
            raise ConnectionError("the server closed the connection")
        self.raw += got

    def _take(self, n):
        while len(self.raw) < n:
            self._fill()
        out, self.raw = self.raw[:n], self.raw[n:]
        return out

    def _frame(self, opcode, data):
        size = bytes([0x80 | len(data)]) if len(data) < 126 else b"\xfe" + struct.pack(">H", len(data))
        mask = os.urandom(4)
        self.sock.sendall(bytes([0x80 | opcode]) + size + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(data)))

    def send(self, line):
        self._frame(2, line.encode() + b"\r\n")

    def _read(self):
        """One WebSocket frame. Its contents are added to self.text."""
        first, second = self._take(2)
        size = second & 0x7F
        if size == 126:
            size = struct.unpack(">H", self._take(2))[0]
        elif size == 127:
            size = struct.unpack(">Q", self._take(8))[0]
        data, opcode = self._take(size), first & 0x0F
        if opcode == 8:
            raise ConnectionError("the server closed the stream")
        if opcode == 9:
            self._frame(10, data)
        elif opcode in (0, 1, 2):
            self.text += data

    def line(self):
        while b"\r\n" not in self.text:
            self._read()
        out, self.text = self.text.split(b"\r\n", 1)
        return out.decode("utf-8", "replace")

    def body(self, size):
        while len(self.text) < size + 2:
            self._read()
        out, self.text = self.text[:size], self.text[size + 2:]
        return out


def events(url, subjects, deadline):
    """Yield ("", None) once connected, then (subject, event) until the connection drops or the deadline passes."""
    s = Stream(url)
    try:
        asked = False
        while True:
            left = deadline - time.monotonic()
            if left <= 0:
                raise TimeoutError
            # The server pings every couple of minutes, so five silent minutes means a dead connection.
            s.sock.settimeout(min(left, 300))
            words = s.line().split(" ")
            if words[0] == "INFO" and not asked:
                asked = True
                s.send('CONNECT {"verbose":false}')
                for n, subject in enumerate(subjects, 1):
                    s.send(f"SUB {subject} {n}")
                print(f"connected to {url}", file=sys.stderr, flush=True)
                yield "", None
            elif words[0] == "PING":
                s.send("PONG")
            elif words[0] == "-ERR":
                raise ConnectionError(" ".join(words))
            elif words[0] == "MSG":  # MSG subject id [reply] size
                raw = s.body(int(words[-1]))
                try:
                    yield words[1], json.loads(raw)
                except ValueError:
                    yield words[1], {"text": raw.decode("utf-8", "replace")}
    finally:
        s.sock.close()


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("subject", nargs="+", help='what to hear, quoted: "structs.planet.2-1.>"')
    p.add_argument("--category", action="append", help="only this kind of event; repeat for more")
    p.add_argument("--count", type=int, help="stop after this many events")
    p.add_argument("--seconds", type=float, help="stop after this long")
    p.add_argument("--stream", default=STREAM, help=f"a guild's stream (default {STREAM})")
    a = p.parse_args()
    for subject in a.subject:
        if not subject or any(c.isspace() for c in subject):
            p.error(f"a subject has no spaces: {subject!r}")
    if (a.count is not None and a.count < 1) or (a.seconds is not None and a.seconds <= 0):
        p.error("--count and --seconds must be above zero")

    deadline = time.monotonic() + a.seconds if a.seconds else float("inf")
    seen, wait, reached, tries = 0, 1, False, 0
    while True:
        try:
            tries += 1
            for subject, event in events(a.stream, a.subject, deadline):
                if event is None:
                    reached, wait = True, 1
                    continue
                if a.category and not (isinstance(event, dict) and event.get("category") in a.category):
                    continue
                print(json.dumps({"subject": subject, "event": event}, ensure_ascii=False), flush=True)
                seen += 1
                if a.count and seen >= a.count:
                    return 0
        except (OSError, ValueError) as e:  # a dropped line, a timeout or a refused connection
            left = deadline - time.monotonic()
            if not reached and (left <= 0 or tries >= 4):
                print(f"could not reach {a.stream}: {e or 'timed out'}", file=sys.stderr)
                return 1
            if left <= 0:
                return 3 if a.count else 0
            pause = min(wait, left)
            print(f"{e or 'timed out'}; connecting again in {pause:.0f} s. Events in between are lost.", file=sys.stderr, flush=True)
            time.sleep(pause)
            wait = min(wait * 2, 60)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        sys.exit(0)
