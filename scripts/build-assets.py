#!/usr/bin/env python3
"""
Generate the static image assets the site serves.

Two jobs, both re-runnable and idempotent:

  thumbs — render page 1 of every published certificate PDF as a small WebP, so the
           certificate cards show the real document instead of a generic icon. Doing this
           at build time keeps pdf.js (and 5+ MB of PDFs) out of the grid page.

  media  — optimise project images (KiCad renders, PCB photos) from documents/media/ into
           two WebP widths: one for the card cover, one for the gallery.

Sources for `thumbs` are the ALREADY PUBLISHED PDFs in public/certificates/ — never the
originals in documents/ — so the CPF redaction applied by ingest-certificates.py is
inherited automatically.

Usage:
    python scripts/build-assets.py [--force] [--only thumbs|media]

Requires PyMuPDF and Pillow (`pip install pymupdf pillow`).
"""
import argparse
import io
import os
import sys

import fitz  # PyMuPDF
from PIL import Image, features

CERT_DIR = "public/certificates"
THUMB_DIR = "public/certificates/thumbs"
MEDIA_SRC = "documents/media"
MEDIA_DST = "public/media"

# Certificate preview: long edge in px, and the JPEG-ish quality for the WebP encoder.
THUMB_EDGE = 640
THUMB_QUALITY = 72
THUMB_MAX_KB = 80

# Project media: (suffix, long edge) — card cover and gallery view.
MEDIA_WIDTHS = [("card", 800), ("full", 1600)]
MEDIA_QUALITY = 80
MEDIA_MAX_KB = 400

SOURCE_IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff"}


def encoder() -> tuple[str, str]:
    """WebP where available, JPEG as a fallback so the script never hard-fails."""
    if features.check("webp"):
        return "WEBP", ".webp"
    print("WARNING: Pillow has no WebP encoder; falling back to JPEG", file=sys.stderr)
    return "JPEG", ".jpg"


def is_stale(src: str, dst: str, force: bool) -> bool:
    """Skip work whose source has not changed — makes repeat runs cheap and idempotent."""
    if force or not os.path.exists(dst):
        return True
    return os.path.getmtime(src) > os.path.getmtime(dst)


def save(img: Image.Image, dst: str, fmt: str, quality: int) -> float:
    img.save(dst, fmt, quality=quality, method=6 if fmt == "WEBP" else None)
    return os.path.getsize(dst) / 1024


def fit(img: Image.Image, edge: int) -> Image.Image:
    """Downscale to fit `edge` on the long side, preserving aspect ratio. Never upscales."""
    if max(img.size) <= edge:
        return img
    img = img.copy()
    img.thumbnail((edge, edge), Image.LANCZOS)
    return img


def build_thumbs(fmt: str, ext: str, force: bool) -> list[str]:
    os.makedirs(THUMB_DIR, exist_ok=True)
    problems: list[str] = []
    pdfs = sorted(f for f in os.listdir(CERT_DIR) if f.lower().endswith(".pdf"))
    total_kb = 0.0

    for name in pdfs:
        src = os.path.join(CERT_DIR, name)
        dst = os.path.join(THUMB_DIR, os.path.splitext(name)[0] + ext)
        if not is_stale(src, dst, force):
            total_kb += os.path.getsize(dst) / 1024
            print(f"skip     {os.path.basename(dst):40} up to date")
            continue
        try:
            doc = fitz.open(src)
            if doc.page_count < 1:
                raise ValueError("no pages")
            # PyMuPDF cannot write WebP, so bridge through PNG bytes into Pillow.
            pix = doc[0].get_pixmap(dpi=110)
            doc.close()
            img = Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")
        except Exception as exc:  # a broken PDF must not abort the whole run
            problems.append(f"{name}: {exc}")
            print(f"SKIP     {name:40} unreadable ({exc})", file=sys.stderr)
            continue

        kb = save(fit(img, THUMB_EDGE), dst, fmt, THUMB_QUALITY)
        total_kb += kb
        flag = "  OVER BUDGET" if kb > THUMB_MAX_KB else ""
        print(f"thumb    {os.path.basename(dst):40} {kb:6.1f} KB{flag}")

    print(f"--- {len(pdfs)} certificates, thumbnails total {total_kb:.1f} KB")
    return problems


def build_media(fmt: str, ext: str, force: bool) -> list[str]:
    if not os.path.isdir(MEDIA_SRC):
        print(f"note     {MEDIA_SRC}/ not present — no project media to build")
        return []
    os.makedirs(MEDIA_DST, exist_ok=True)
    problems: list[str] = []

    for name in sorted(os.listdir(MEDIA_SRC)):
        stem, srcext = os.path.splitext(name)
        if srcext.lower() not in SOURCE_IMAGE_EXT:
            continue
        src = os.path.join(MEDIA_SRC, name)
        try:
            original = Image.open(src)
            original.load()
            original = original.convert("RGB")
        except Exception as exc:
            problems.append(f"{name}: {exc}")
            print(f"SKIP     {name:40} unreadable ({exc})", file=sys.stderr)
            continue

        for suffix, edge in MEDIA_WIDTHS:
            dst = os.path.join(MEDIA_DST, f"{stem}-{suffix}{ext}")
            if not is_stale(src, dst, force):
                print(f"skip     {os.path.basename(dst):40} up to date")
                continue
            kb = save(fit(original, edge), dst, fmt, MEDIA_QUALITY)
            flag = "  OVER BUDGET" if kb > MEDIA_MAX_KB else ""
            print(f"media    {os.path.basename(dst):40} {kb:6.1f} KB{flag}")

    return problems


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--force", action="store_true", help="rebuild even if up to date")
    parser.add_argument("--only", choices=["thumbs", "media"], help="run a single job")
    args = parser.parse_args()

    fmt, ext = encoder()
    problems: list[str] = []
    if args.only != "media":
        problems += build_thumbs(fmt, ext, args.force)
    if args.only != "thumbs":
        problems += build_media(fmt, ext, args.force)

    if problems:
        print(f"\n{len(problems)} source(s) skipped:", file=sys.stderr)
        for p in problems:
            print(f"  - {p}", file=sys.stderr)


if __name__ == "__main__":
    main()
