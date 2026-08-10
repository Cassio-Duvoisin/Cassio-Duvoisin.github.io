#!/usr/bin/env python3
"""
Compress large (scanned/image-heavy) PDFs by rasterizing each page at a target DPI and
re-encoding as JPEG. Intended for the oversized certificate scans so they fit comfortably
in the repo / GitHub Pages. Requires PyMuPDF (`pip install pymupdf`).

Usage:
    python scripts/compress-pdfs.py <input.pdf> <output.pdf> [dpi] [quality]

Defaults: dpi=130, quality=70. Lower them if a file is still too large.
"""
import sys
import fitz  # PyMuPDF


def compress(src: str, dst: str, dpi: int = 130, quality: int = 70) -> None:
    doc = fitz.open(src)
    out = fitz.open()
    for page in doc:
        pix = page.get_pixmap(dpi=dpi)
        img = pix.tobytes(output="jpeg", jpg_quality=quality)
        rect = page.rect
        newpage = out.new_page(width=rect.width, height=rect.height)
        newpage.insert_image(newpage.rect, stream=img)
    out.save(dst, deflate=True, garbage=4)
    out.close()
    doc.close()


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    src, dst = sys.argv[1], sys.argv[2]
    dpi = int(sys.argv[3]) if len(sys.argv) > 3 else 130
    quality = int(sys.argv[4]) if len(sys.argv) > 4 else 70
    compress(src, dst, dpi, quality)
    import os

    mb = os.path.getsize(dst) / 1_048_576
    print(f"OK {dst}: {mb:.2f} MB (dpi={dpi}, quality={quality})")
