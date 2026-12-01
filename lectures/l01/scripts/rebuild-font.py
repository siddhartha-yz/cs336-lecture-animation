#!/usr/bin/env python3
"""Rebuild the local SC face from all current and historical on-screen copy."""
import argparse
from pathlib import Path
import subprocess
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--face", type=Path, help="Noto Serif CJK SC regular TTC")
args = parser.parse_args()
face, index = subprocess.check_output(
    ["fc-match", "-f", "%{file}\\n%{index}", "Noto Serif CJK SC:style=Regular"], text=True
).splitlines()
font = TTFont(str(args.face or face), fontNumber=int(index), recalcTimestamp=False)
src = ROOT / "src"
text = "".join(p.read_text() for p in sorted(src.rglob("*")) if p.suffix in {".json", ".ts", ".tsx", ".mjs"})
cmap = font.getBestCmap()
wanted = {ord(c) for c in text} | set(range(32, 127))
missing = {chr(v) for v in wanted if 0x3400 <= v <= 0x9fff and v not in cmap}
if missing:
    raise ValueError("SC face lacks: " + "".join(sorted(missing)))
options = subset.Options()
options.flavor = "woff"
sub = subset.Subsetter(options=options)
sub.populate(unicodes=wanted.intersection(cmap))
sub.subset(font)
font.flavor = "woff"
out = ROOT / "public/fonts/noto-serif-sc.woff"
font.save(str(out))
print(f"{len(font.getBestCmap())} glyph codepoints: {out.name}")
