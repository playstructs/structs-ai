#!/usr/bin/env python3
"""Copy the game's struct sprites and map tiles into assets/docs/img/ for the docs.

Each struct in structs-webapp is drawn as layers (a base, then weapons, drills or ripples).
The docs show them whole, so the layers are stacked here, unscaled and unretouched, in the
order the game draws them: bottom details, the base, top details.

    python3 scripts/generate-docs-art.py [path/to/structs-webapp]     # needs pillow
"""
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
WEBAPP = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / "structs-webapp"
IMG = WEBAPP / "src/public/img"
OUT = ROOT / "assets/docs/img"

# struct type id: (webapp art folder, docs file name)
TYPES = {
    1: ("cmd-ship", "command-ship"), 2: ("battleship", "battleship"), 3: ("starfighter", "starfighter"),
    4: ("frigate", "frigate"), 5: ("pursuit-fighter", "pursuit-fighter"), 6: ("stealth-bomber", "stealth-bomber"),
    7: ("interceptor", "interceptor"), 8: ("mobile-artillery", "mobile-artillery"), 9: ("tank", "tank"),
    10: ("sam-launcher", "sam-launcher"), 11: ("cruiser", "cruiser"), 12: ("destroyer", "destroyer"),
    13: ("submersible", "submersible"), 14: ("extractor", "ore-extractor"), 15: ("refinery", "ore-refinery"),
    16: ("orb-shield", "orbital-shield"), 17: ("jamming-sat", "jamming-satellite"), 18: ("ore-bunker", "ore-bunker"),
    19: ("pdc", "defense-cannon"), 20: ("generator", "field-generator"),
}
TILES = {
    "tile-space": "space/space-2-2-middle-middle.png", "tile-air": "air/air-2-2-middle-middle.png",
    "tile-land": "land/land-2-2-middle-middle.png", "tile-water": "water/water-2-2-middle-middle.png",
}
HORIZON = ["horizon-1-1-left", "horizon-1-2-middle", "horizon-1-3-right"]  # one strip, repeated across


def layers(slug: str) -> list[Path]:
    found = sorted((IMG / "structs").rglob(f"{slug}-*.png"))
    base = [p for p in found if p.name == f"{slug}-struct-base.png"]
    bottom = [p for p in found if f"{slug}-bottom-" in p.name]
    top = [p for p in found if f"{slug}-top-" in p.name]
    if not base:
        sys.exit(f"no base sprite for {slug} under {IMG / 'structs'}")
    return bottom + base + top


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for tid, (slug, name) in TYPES.items():
        out = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
        for path in layers(slug):
            out.alpha_composite(Image.open(path).convert("RGBA"))
        out.save(OUT / f"struct-{tid}-{name}.png", optimize=True)
    for name, src in TILES.items():
        (OUT / f"{name}.png").write_bytes((IMG / "tiles" / src).read_bytes())
    strip = Image.new("RGBA", (128 * len(HORIZON), 128), (0, 0, 0, 0))
    for i, name in enumerate(HORIZON):
        strip.paste(Image.open(IMG / f"tiles/horizon/{name}.png").convert("RGBA"), (i * 128, 0))
    strip.save(OUT / "tile-horizon.png", optimize=True)
    print(f"{len(TYPES)} structs and {len(TILES) + 1} tiles in {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
