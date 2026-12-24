"""structsd usage shared by the offline preview and documentation lint."""
import json
from pathlib import Path
import re

GENERATED = Path(__file__).resolve().parents[2] / "generated"

# Cosmos SDK flags, AutoCLI fields and hand-written worker options with values.
FLAGS_WITH_VALUE = {
    "--from", "--from-owner-id", "--gas", "--gas-adjustment", "--fees", "--gas-prices", "--chain-id",
    "--node", "--grpc-addr", "--keyring-backend", "--keyring-dir", "--output", "-o", "--broadcast-mode", "-b",
    "--home", "--sequence", "-s", "--account-number", "-a", "--note", "--log_format", "--log_level",
    "--sign-mode", "--timeout-duration", "--timeout-height", "--tip",
    "--allocation-type", "--controller", "--fee-granter", "--fee-payer",
    "-D", "--difficulty_target_start", "--owner-id", "--delegator-address", "--substation-id",
    "--rate-capacity", "--recipient-depot-id", "--quantity", "--slot", "--operating-ambit",
    "--player-id", "-I", "--struct-id", "--batch-size", "--priority-denoms", "--packet-memo", "--height",
    "--packet-timeout-height", "--packet-timeout-timestamp", "--packet-timeout-revision",
    "--page-key", "--limit", "--offset", "--address", "-A", "--guild-id", "--expected-guild-id",
    "--reference-height", "--nonce-start", "--nonce-stride",
}


def load_signatures():
    signatures = {}
    for line in (GENERATED / "structsd-signatures.txt").read_text().splitlines():
        if line.startswith(("tx\t", "query\t")):
            kind, name, *args = line.split("\t")
            signatures[kind, name] = re.findall(r"\[([^\]]+)\]", args[0]) if args else []
    return signatures


def optional_args():
    # The binary lists all positional arguments in brackets. AutoCLI records
    # which trailing ones may be omitted. player-me is a hand-written query.
    commands = json.loads((GENERATED / "command-source.json").read_text())["commands"]
    return {("query", "player-me"): 1, **{
        (c["kind"], c["name"]): sum(c["optional"]) for c in commands if c.get("optional")
    }}


SCOPED_FLAGS = {
    "--reference-height": {"fleet-depot-sell-work", "fleet-depot-sell-compute"},
    "--nonce-start": {"fleet-depot-sell-compute"},
    "--nonce-stride": {"fleet-depot-sell-compute"},
    "--expected-guild-id": {"guild-membership-join-by-rank-purchase"},
}


def parse_args(cmd, tokens):
    """Return positionals, flags and syntax errors without running a command."""
    positional, flags, problems = [], {}, []
    i = 0
    while i < len(tokens):
        token = tokens[i]
        if token == "--":
            positional.extend(tokens[i + 1:])
            if any(p.startswith("-") for p in tokens[i + 1:]):
                problems.append("flags must precede `--`")
            break
        if token.startswith("-"):
            name, sep, value = token.partition("=")
            if name in SCOPED_FLAGS and cmd not in SCOPED_FLAGS[name]:
                problems.append(f"unsupported {name}")
            if name in FLAGS_WITH_VALUE:
                if not sep and i + 1 < len(tokens) and not tokens[i + 1].startswith("-"):
                    i += 1
                    value = tokens[i]
                    sep = " "
                # An explicitly empty expected ID means the player has no guild.
                if not sep or (not value and name != "--expected-guild-id"):
                    problems.append(f"missing value for {name}")
            flags[name] = value if sep or name in FLAGS_WITH_VALUE else True
        else:
            positional.append(token)
        i += 1
    if flags.get("--nonce-stride") == "0":
        problems.append("--nonce-stride must be positive")
    return positional, flags, problems
