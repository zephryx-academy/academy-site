#!/usr/bin/env python3
"""Make the picture on each cheatsheet's card: the top of the PDF's real first page.

Run it after adding or changing a PDF. Needs pdftoppm (poppler) and Pillow.

    python3 scripts/cheatsheet-covers.py
"""
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

PDFS = Path(__file__).resolve().parent.parent / "public" / "cheatsheets"
W, H = 800, 400

for pdf in sorted(PDFS.glob("*.pdf")):
    with tempfile.TemporaryDirectory() as tmp:
        page = Path(tmp) / "page"
        subprocess.run(["pdftoppm", "-f", "1", "-l", "1", "-singlefile", "-png", "-scale-to-x", str(W), "-scale-to-y", "-1", pdf, page], check=True)
        out = pdf.with_suffix(".webp")
        Image.open(page.with_suffix(".png")).convert("RGB").crop((0, 0, W, H)).save(out, quality=82, method=6)
    print(out.name, out.stat().st_size)
