#!/usr/bin/env python3
"""The Codex toolbox as a Model Context Protocol server (stdio, read-only).

Add to an MCP client, for example in Claude Code:
  claude mcp add structs-codex -- python3 /path/to/structs-ai/scripts/codex_mcp.py

Tools: codex_search, codex_get, codex_verify, codex_explain_error,
codex_power_budget, codex_preview_move. They read this repository only: no
network, no keys, no signing. Every answer names its source.
"""
import json
import os
import sys
import traceback

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "codex"))
import toolbox  # noqa: E402

SERVER = {"name": "structs-codex", "version": "0.1.0"}
TYPES = {"string": {"type": "string"}, "integer": {"type": "integer"},
         "array": {"type": "array", "items": {"type": ["string", "integer"]}}}


def tool_list():
    out = []
    for name, (_, desc, params) in toolbox.TOOLS.items():
        props, required = {}, []
        for p, t in params.items():
            props[p] = dict(TYPES[t.rstrip("?")])
            if not t.endswith("?"):
                required.append(p)
        out.append({"name": f"codex_{name}", "description": desc + " Read-only Structs documentation tool.",
                    "inputSchema": {"type": "object", "properties": props, "required": required,
                                    "additionalProperties": False},
                    "annotations": {"readOnlyHint": True, "openWorldHint": False}})
    return out


def call(name, args):
    key = name[len("codex_"):] if name.startswith("codex_") else name
    if key not in toolbox.TOOLS:
        raise ValueError(f"unknown tool {name}")
    fn = toolbox.TOOLS[key][0]
    result = fn(**(args or {}))
    text = result["markdown"] if key == "get" and result.get("found") else json.dumps(result, indent=2, ensure_ascii=False)
    return {"content": [{"type": "text", "text": text}], "isError": False}


def handle(msg):
    method, mid = msg.get("method"), msg.get("id")
    if method == "initialize":
        version = (msg.get("params") or {}).get("protocolVersion", "2025-06-18")
        return {"protocolVersion": version, "capabilities": {"tools": {}}, "serverInfo": SERVER,
                "instructions": "Read-only answers from the Structs docs (structs.ai). Prefer codex_verify for numbers "
                                "and rules, codex_explain_error for errors, codex_preview_move before signing. "
                                "Use the tools to find and check; before an irreversible decision, read the canonical "
                                "page they point to and honour every related rule. These tools never act on the game."}
    if method == "tools/list":
        return {"tools": tool_list()}
    if method == "tools/call":
        p = msg.get("params") or {}
        try:
            return call(p.get("name", ""), p.get("arguments"))
        except Exception as e:  # report tool errors in-band, per MCP
            return {"content": [{"type": "text", "text": f"error: {e}"}], "isError": True}
    if method == "ping":
        return {}
    if mid is not None:
        raise LookupError(method)
    return None


def main():
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except json.JSONDecodeError:
            continue
        mid = msg.get("id")
        try:
            result = handle(msg)
            if mid is not None and result is not None:
                reply = {"jsonrpc": "2.0", "id": mid, "result": result}
            else:
                continue
        except LookupError as e:
            reply = {"jsonrpc": "2.0", "id": mid, "error": {"code": -32601, "message": f"method not found: {e}"}}
        except Exception:
            reply = {"jsonrpc": "2.0", "id": mid, "error": {"code": -32603, "message": traceback.format_exc(limit=1)}}
        sys.stdout.write(json.dumps(reply) + "\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()
