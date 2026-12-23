"""Makes small, fast WebP copies of the artwork in images/ for the site to show.

Your originals in images/ are only read, never changed. Run this after adding artwork:

    pip install pillow
    python tools/build_images.py

It writes the copies to assets/img/work/ and their sizes to data/images.js.
Copies that are already up to date are skipped.
"""

import json
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "images"
OUTPUT = ROOT / "assets" / "img" / "work"
MANIFEST = ROOT / "data" / "images.js"

FOLDERS = ["2D/large", "3D/large", "GraphicDesign/large", "Websites/thumb", "Work"]
EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp"}
WIDTHS = [480, 960]
QUALITY = 80


def slugify(path):
    name = path.relative_to(SOURCE).with_suffix("").as_posix()
    name = name.replace("/large/", "/").replace("/thumb/", "/")
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def build(path):
    slug = slugify(path)
    with Image.open(path) as image:
        width, height = image.size
        # Never enlarge: small originals get one copy at their real size.
        widths = [w for w in WIDTHS if w < width] or [width]
        if len(widths) < len(WIDTHS) and width not in widths:
            widths.append(width)

        for target in widths:
            copy = OUTPUT / f"{slug}-{target}.webp"
            if copy.exists() and copy.stat().st_mtime >= path.stat().st_mtime:
                continue
            has_alpha = image.mode in ("RGBA", "LA") or "transparency" in image.info
            resized = image.convert("RGBA" if has_alpha else "RGB")
            if target != width:
                resized = resized.resize((target, round(height * target / width)), Image.LANCZOS)
            resized.save(copy, "WEBP", quality=QUALITY, method=5)

    key = path.relative_to(SOURCE).as_posix()
    return key, {"slug": slug, "width": width, "height": height, "copies": widths}


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    files = [
        file
        for folder in FOLDERS
        for file in sorted((SOURCE / folder).iterdir())
        if file.suffix.lower() in EXTENSIONS
    ]

    with ThreadPoolExecutor(max_workers=6) as pool:
        manifest = dict(pool.map(build, files))

    slugs = [entry["slug"] for entry in manifest.values()]
    clashes = {slug for slug in slugs if slugs.count(slug) > 1}
    if clashes:
        raise SystemExit(f"These images need more distinct file names: {sorted(clashes)}")

    lines = ",\n".join(f"  {json.dumps(key)}: {json.dumps(value)}" for key, value in manifest.items())
    MANIFEST.write_text(
        "/* Written by tools/build_images.py. Don't edit by hand. */\n"
        f"window.IMAGE_SIZES = {{\n{lines},\n}};\n",
        encoding="utf-8",
        newline="\n",
    )
    print(f"{len(manifest)} images ready in {OUTPUT.relative_to(ROOT).as_posix()}")


if __name__ == "__main__":
    main()
