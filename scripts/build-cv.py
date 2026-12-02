#!/usr/bin/env python3
"""
Compile the LaTeX CV into the two PDFs the site serves.

The sources live in documents/Curriculum/ — a gitignored folder (it carries proprietary
fonts and personal data), so the CI can NOT build them. This script runs locally and the
owner commits the resulting PDFs, exactly like the Lattes and certificate pipelines.

Usage:
    python scripts/build-cv.py [--keep-phone]

Requires XeLaTeX on PATH (MiKTeX or TeX Live) and PyMuPDF (`pip install pymupdf`).
"""
import argparse
import os
import re
import shutil
import subprocess
import sys
import tempfile

import fitz  # PyMuPDF

SRC_DIR = "documents/Curriculum"
DST_DIR = "public/curriculo"

# source .tex -> published filename
BUILDS = {
    "main-pt.tex": "curriculo-pt.pdf",
    "main.tex": "curriculo-en.pdf",
}

MAX_MB = 2.0

# Any Brazilian mobile number in the extracted text. The sources omit the phone by
# default; this is the guard that keeps a re-added line from reaching the public site.
PHONE_RE = re.compile(r"\(?\+?55\)?[\s-]*\(?\d{2}\)?[\s-]*9?\d{4}[\s-]*-?\s*\d{4}")


def require_xelatex() -> str:
    exe = shutil.which("xelatex")
    if not exe:
        sys.exit(
            "xelatex not found on PATH.\n"
            "Install MiKTeX (https://miktex.org) or TeX Live, reopen the shell and retry."
        )
    return exe


def compile_tex(exe: str, tex_name: str, out_dir: str) -> str:
    """Run XeLaTeX twice from inside SRC_DIR (the .sty loads fonts via `Path=./Fonts/`)."""
    for _ in range(2):
        proc = subprocess.run(
            [
                exe,
                "-interaction=nonstopmode",
                "-halt-on-error",
                f"-output-directory={out_dir}",
                tex_name,
            ],
            cwd=SRC_DIR,
            capture_output=True,
            text=True,
            errors="replace",
        )
        if proc.returncode != 0:
            tail = "\n".join(proc.stdout.strip().splitlines()[-25:])
            sys.exit(f"xelatex failed on {tex_name}:\n{tail}")
    pdf = os.path.join(out_dir, tex_name.replace(".tex", ".pdf"))
    if not os.path.exists(pdf):
        sys.exit(f"xelatex reported success but produced no PDF for {tex_name}")
    return pdf


def verify(pdf_path: str, allow_phone: bool) -> tuple[int, str]:
    """Open the PDF, require at least one page, and refuse to publish a leaked phone."""
    doc = fitz.open(pdf_path)
    try:
        if doc.page_count < 1:
            sys.exit(f"{pdf_path} has no pages")
        text = "\n".join(page.get_text() for page in doc)
        if not allow_phone:
            hit = PHONE_RE.search(text)
            if hit:
                sys.exit(
                    f"refusing to publish {pdf_path}: it contains a phone number "
                    f"({hit.group(0)!r}). Remove it from the .tex, or pass --keep-phone "
                    "if publishing it is intentional."
                )
        return doc.page_count, text
    finally:
        doc.close()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--keep-phone",
        action="store_true",
        help="publish even if the PDF prints a phone number (off by default)",
    )
    args = parser.parse_args()

    exe = require_xelatex()
    os.makedirs(DST_DIR, exist_ok=True)

    for tex_name, out_name in BUILDS.items():
        src = os.path.join(SRC_DIR, tex_name)
        if not os.path.exists(src):
            print(f"MISSING  {src} — skipped")
            continue

        # Build in a temp dir so a failed run can never leave a partial PDF in public/.
        with tempfile.TemporaryDirectory(prefix="cv-build-") as tmp:
            built = compile_tex(exe, tex_name, tmp)
            pages, _ = verify(built, args.keep_phone)
            mb = os.path.getsize(built) / 1_048_576
            if mb > MAX_MB:
                sys.exit(f"{out_name} is {mb:.2f} MB (budget is {MAX_MB} MB)")
            shutil.copyfile(built, os.path.join(DST_DIR, out_name))

        print(f"built    {out_name:22} {mb:5.2f} MB  {pages} page(s)")


if __name__ == "__main__":
    main()
