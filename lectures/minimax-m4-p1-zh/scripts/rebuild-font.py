#!/usr/bin/env python3
"""Subset the SC faces for the signed MINIMAX-M4-P1-ZH narration and the drawing surfaces."""
import argparse
from pathlib import Path
from subprocess import check_output
from unicodedata import name
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
INTAKE = ROOT.parents[1] / "intake/minimax-m4-p1-zh"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--face", type=Path, help="override the Noto Serif CJK SC regular face")
parser.add_argument("--sans-face", type=Path, help="override the Noto Sans CJK SC regular face")
args = parser.parse_args()
files = [INTAKE / "narration.json", INTAKE / "storyboard.md"]
files += sorted(p for p in (ROOT / "src").rglob("*") if p.suffix in {".json", ".ts", ".tsx", ".mjs"})
wanted = set(range(32, 127)) | {ord(c) for p in files for c in p.read_text(encoding="utf-8")}
han = {cp for cp in wanted if name(chr(cp), "").startswith(("CJK UNIFIED IDEOGRAPH", "CJK COMPATIBILITY IDEOGRAPH"))}

for family, override, output in [
    ("Noto Serif CJK SC", args.face, "noto-serif-sc.woff"),
    ("Noto Sans CJK SC", args.sans_face, "NotoSansSC-Regular.woff2"),
]:
    path, index, found = check_output(["fc-match", "-f", "%{file}\\n%{index}\\n%{family}",
                                      family + ":style=Regular"], text=True).splitlines()
    face = override or Path(path)
    if not override and family not in found:
        raise ValueError(f"Install {family} Regular or specify its face explicitly")
    font = TTFont(face, fontNumber=int(index) if face.suffix.lower() == ".ttc" else 0, recalcTimestamp=False)
    cmap = font.getBestCmap()
    if han - cmap.keys():
        raise ValueError(f"{face} missing: " + "".join(map(chr, sorted(han - cmap.keys()))))
    sub = subset.Subsetter()
    sub.populate(unicodes=wanted.intersection(cmap))
    sub.subset(font)
    font.flavor = output.rsplit(".", 1)[1]
    font.save(ROOT / "public/fonts" / output)
    print(f"{output}: {len(font.getBestCmap())} codepoints, {len(han)} Han characters")
