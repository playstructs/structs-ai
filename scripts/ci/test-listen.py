#!/usr/bin/env python3
"""scripts/listen.py against a small fake stream: split frames, a ping, a dropped line, a server that is not a stream."""
import json, os, socket, struct, subprocess, sys, threading

SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "listen.py")


def frame(data, opcode=2, fin=True):
    size = bytes([len(data)]) if len(data) < 126 else b"\x7e" + struct.pack(">H", len(data))
    return bytes([(0x80 if fin else 0) | opcode]) + size + data


def msg(subject, event):
    body = json.dumps(event).encode()
    return f"MSG {subject} 1 {len(body)}\r\n".encode() + body + b"\r\n"


def heard(conn):
    """The lines the client sent, unmasked."""
    head = conn.recv(2)
    size = head[1] & 0x7F
    mask, data = conn.recv(4), conn.recv(size)
    return bytes(b ^ mask[i % 4] for i, b in enumerate(data)).decode()


def serve(turns, log):
    srv = socket.create_server(("127.0.0.1", 0))

    def run():
        for turn in turns:
            conn, _ = srv.accept()
            conn.settimeout(5)
            while b"\r\n\r\n" not in conn.recv(4096):
                pass
            try:
                turn(conn, log)
            finally:
                conn.close()
        srv.close()

    threading.Thread(target=run, daemon=True).start()
    return f"ws://127.0.0.1:{srv.getsockname()[1]}"


def hello(conn, log):
    conn.sendall(b"HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\n\r\n" + frame(b'INFO {"server_id":"x"}\r\n'))
    log += [heard(conn), heard(conn)]


def first(conn, log):  # one event cut into two frames, inside its own text; then the line drops
    hello(conn, log)
    m = msg("structs.planet.2-1.1-1", {"category": "raid_status", "name": "Ünï" + "x" * 200})
    conn.sendall(frame(m[:50], fin=False) + frame(m[50:], opcode=0))


def second(conn, log):  # a NATS ping, a WebSocket ping, noise, then two events in one frame
    hello(conn, log)
    conn.sendall(frame(b"PING\r\n") + frame(b"hi", opcode=9))
    log += [heard(conn), heard(conn)]
    conn.sendall(frame(msg("a", {"category": "other"}) + msg("structs.planet.2-1.1-1", {"category": "raid_status", "n": 2})))


def plain(conn, log):
    conn.sendall(b"HTTP/1.1 200 OK\r\n\r\nhello")


def listen(url, *args):
    p = subprocess.run([sys.executable, SCRIPT, "structs.planet.2-1.>", "--stream", url, *args], capture_output=True, text=True, timeout=40)
    return p.returncode, [json.loads(l) for l in p.stdout.splitlines()], p.stderr


log = []
code, got, err = listen(serve([first, second], log), "--category", "raid_status", "--count", "2")
assert code == 0, (code, err)
assert got[0]["event"]["name"].startswith("Ünï") and got[1]["event"]["n"] == 2 and len(got) == 2, got
assert log[0].startswith("CONNECT ") and log[1] == "SUB structs.planet.2-1.> 1\r\n", log
assert log[4:] == ["PONG\r\n", "hi"], log
assert "Events in between are lost" in err

code, got, err = listen(serve([plain] * 4, []), "--count", "1", "--seconds", "2")
assert code == 1 and "could not reach" in err, (code, err)
code, got, err = listen(serve([lambda c, l: (hello(c, l), c.recv(1))], []), "--count", "1", "--seconds", "1")
assert code == 3, (code, err)
print("OK: listen.py reads split frames, answers pings, reconnects and reports a dead address")
