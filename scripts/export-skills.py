#!/usr/bin/env python3
"""Export portable Agent Skills from a structs-ai checkout, without site metadata."""
import argparse
import json
import re
import shutil
from pathlib import Path

SOURCE = Path(__file__).resolve().parents[1] / ".cursor" / "skills"
# Explicit allowlist. Never copy installed dependencies, operator settings or keys.
RESOURCES = {
    "structs-onboarding": (
        "scripts/create-player.mjs", "scripts/delegate-key.mjs",
        "scripts/package.json", "scripts/package-lock.json",
    ),
}


def render(path):
    # The two discovery fields are deliberately single-line scalars in this catalog.
    start, front, body = path.read_text(encoding="utf-8").split("---\n", 2)
    if start or path.is_symlink() or path.parent.is_symlink():
        raise ValueError(f"Invalid skill source: {path}")
    name, = re.findall(r"^name: ([a-z0-9-]+)$", front, re.M)
    description, = re.findall(r"^description: (.+)$", front, re.M)
    if description.startswith('"'):
        description = json.loads(description)
    if name != path.parent.name or len(name) > 64 or not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", name):
        raise ValueError(f"Invalid skill name: {path}")
    if not description.strip() or len(description) > 1024 or re.search(r"[<>\r\n]", description):
        raise ValueError(f"Invalid skill description: {path}")

    header = f"---\nname: {name}\ndescription: {json.dumps(description, ensure_ascii=False)}\n---\n"
    body = re.sub(r"\]\(/(?!/)", "](https://structs.ai/", body)
    note = ("\nUse the [structs-ai checkout](https://github.com/playstructs/structs-ai) "
            "for shared scripts, config and memory. Follow "
            "[Safety and approval](https://structs.ai/SAFETY) before acting.\n")
    return header + note + body


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path, help="new directory, outside the source tree")
    out = parser.parse_args().destination
    if SOURCE in out.resolve().parents or out.is_symlink() or out.exists():
        parser.error("Choose a new directory outside .cursor/skills. Existing paths are never replaced.")
    skills = {path.parent.name: render(path) for path in sorted(SOURCE.glob("*/SKILL.md"))}
    if not skills:
        parser.error("No source skills found.")
    out.mkdir()
    for name, text in skills.items():
        folder = out / name
        folder.mkdir()
        (folder / "SKILL.md").write_text(text, encoding="utf-8")
        for rel in RESOURCES.get(name, ()):
            source = SOURCE / name / rel
            if source.is_symlink() or source.parent.is_symlink():
                raise ValueError(f"Refusing to export a linked resource: {source}")
            (folder / rel).parent.mkdir(exist_ok=True)
            shutil.copyfile(source, folder / rel)
    print(f"Exported {len(skills)} skills to {out}")


if __name__ == "__main__":
    main()
