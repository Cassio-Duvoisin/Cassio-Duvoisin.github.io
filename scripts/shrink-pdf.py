#!/usr/bin/env python3
"""
Shrink a PDF by downsampling its embedded images, keeping the text layer intact.

Different from compress-pdfs.py: that one rasterizes every page (fine for scanned
certificates, destroys selectable text). This one replaces only the oversized *images*
inside the file, so a thesis stays searchable, selectable and crisp.

Typical use: an academic work exported with full-resolution phone photos (12 MP) embedded
page after page. Downsampling those to screen resolution routinely cuts 90%+ of the size.

Usage:
    python scripts/shrink-pdf.py <input.pdf> <output.pdf> [max_edge] [quality]

Defaults: max_edge=1400 px, quality=76. Requires PyMuPDF and Pillow.
"""
import io
import os
import sys

import fitz  # PyMuPDF
from PIL import Image


# A single embedded image heavier than this is re-encoded even when its pixel dimensions
# are already modest — typically a screenshot stored as a bloated lossless PNG.
HEAVY_BYTES = 250_000


def shrink(src: str, dst: str, max_edge: int = 1400, quality: int = 76) -> None:
    doc = fitz.open(src)
    replaced = 0
    seen: set[int] = set()

    for page in doc:
        for img in page.get_images(full=True):
            xref, smask = img[0], img[1]
            if xref in seen:
                continue
            seen.add(xref)

            # An image with a soft mask carries transparency; JPEG would drop it.
            if smask != 0:
                continue

            info = doc.extract_image(xref)
            oversized = max(info["width"], info["height"]) > max_edge
            heavy = len(info["image"]) > HEAVY_BYTES
            if not (oversized or heavy):
                continue

            try:
                pil = Image.open(io.BytesIO(info["image"]))
                pil.load()
                pil = pil.convert("RGB")
            except Exception as exc:
                print(f"  skip xref {xref}: {exc}", file=sys.stderr)
                continue

            pil.thumbnail((max_edge, max_edge), Image.LANCZOS)
            buf = io.BytesIO()
            pil.save(buf, "JPEG", quality=quality, optimize=True)

            # Only swap in the new bytes if they are actually smaller.
            if buf.tell() < len(info["image"]):
                page.replace_image(xref, stream=buf.getvalue())
                replaced += 1

    doc.save(dst, deflate=True, garbage=4)
    doc.close()

    before = os.path.getsize(src) / 1_048_576
    after = os.path.getsize(dst) / 1_048_576
    print(
        f"{os.path.basename(dst)}: {before:.2f} MB -> {after:.2f} MB "
        f"({replaced} image(s) downsampled, max_edge={max_edge}, quality={quality})"
    )


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    shrink(
        sys.argv[1],
        sys.argv[2],
        int(sys.argv[3]) if len(sys.argv) > 3 else 1400,
        int(sys.argv[4]) if len(sys.argv) > 4 else 76,
    )
