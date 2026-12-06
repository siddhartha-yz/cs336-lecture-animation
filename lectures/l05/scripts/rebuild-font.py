#!/usr/bin/env python3
"""Subset Noto Serif CJK SC for the L05 narration, storyboard and scene sources."""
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
intake = ROOT.parents[1] / "intake" / "l05"
inputs = [intake / "narration.json", intake / "storyboard.md"]
inputs.extend(p for p in sorted(src.rglob("*")) if p.suffix in {".json", ".ts", ".tsx", ".mjs", ".js"})
text = "".join(p.read_text(encoding="utf-8") for p in inputs)
cmap = font.getBestCmap()
wanted = {ord(c) for c in text if c.isprintable() or c == "\u3000"} | set(range(32, 127))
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
covered = set(font.getBestCmap())
for name in ("latin-modern.otf", "mono.ttf", "emoji-mono.woff", "symbols-mono.woff"):
    with TTFont(out.parent / name) as fallback:
        covered.update(fallback.getBestCmap())
if missing := wanted - covered:
    raise ValueError("Bundled fonts lack: " + " ".join(f"U+{cp:04X}" for cp in sorted(missing)))
font.save(str(out))
print(f"{out.name}: {len(font.getBestCmap())} codepoints; stack covers all {len(wanted)} requested.")
