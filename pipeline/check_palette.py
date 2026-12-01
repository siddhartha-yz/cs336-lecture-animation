#!/usr/bin/env python3
"""Static CI scanner enforcing the canonical 3Blue1Brown palette from VISUAL_CONSTITUTION_v2.md."""
import argparse
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]

# Canonical 3B1B palette locked in VISUAL_CONSTITUTION_v2.md
CANONICAL_PALETTE = {
    "bg": "#000000",
    "paper": "#F2F1EC",
    "white": "#FFFFFF",
    "axis": "#666666",
    "gloss": "#B0B8C4",
    "cyan": "#19B5FE",
    "blue": "#29ABCA",
    "lightCyan": "#58C4DD",
    "gold": "#FFD43B",
    "yellow": "#FFFF00",
    "green": "#2EC492",
    "orange": "#F25C3B",
    "coral": "#E84C5C",
    "magenta": "#DF5296",
    "pink": "#F462C0",
    "purple": "#B87BFF",
}
ALLOWED_EXTRA_SWATCHES = {
    "#C8C6BE",  # PAPER_EDGE (1px border for #F2F1EC paper plate)
}
ALLOWED_HEX = {v.upper() for v in CANONICAL_PALETTE.values()} | ALLOWED_EXTRA_SWATCHES

FORBIDDEN_BG_HEX = {
    "#09090B", "#0F172A", "#111827", "#18181B", "#1E293B",
}

HEX_RE = re.compile(r"#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b")
CSS_COLOR_FUNC_RE = re.compile(r"\b(?:rgba?|hsla?)\s*\([^)]*\)", re.I)
GRADIENT_RE = re.compile(r"\b(?:linear|radial|conic)-gradient\s*\(", re.I)
PALETTE_ENTRY_RE = re.compile(r"\b([a-zA-Z_][a-zA-Z0-9_]*)\s*:\s*['\"](#[0-9a-fA-F]{3,8})['\"]")

SCAN_EXTS = {".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css"}


def normalize_hex(code):
    c = code.upper()
    if len(c) == 4:
        return "#" + "".join(ch * 2 for ch in c[1:])
    if len(c) == 9:
        return c[:7]
    return c


def strip_comments(text):
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    text = re.sub(r"//[^\n]*", "", text)
    return text


LEGACY_EXEMPT_LECTURES = {"l15-upper"}


def check_palette_file(palette_path, legacy=False):
    errors = []
    if not palette_path.is_file():
        return [f"{palette_path}: 缺少唯一合法色板 src/theme/palette.ts"]
    raw = strip_comments(palette_path.read_text(encoding="utf-8"))
    if legacy:
        return []
    found_map = {k: normalize_hex(v) for k, v in PALETTE_ENTRY_RE.findall(raw)}
    for key, expected in CANONICAL_PALETTE.items():
        actual = found_map.get(key)
        if actual != expected:
            errors.append(f"{palette_path}: PALETTE.{key} 须为 {expected}（当前 {actual!r}）")
    for m in HEX_RE.finditer(raw):
        norm = normalize_hex(m.group(0))
        if norm not in ALLOWED_HEX:
            errors.append(f"{palette_path}: 出现非 3B1B 宪法色板颜色 {m.group(0)}")
    return errors


def check_source_file(path):
    errors = []
    text = path.read_text(encoding="utf-8")
    lines = text.splitlines()
    for lineno, raw_line in enumerate(lines, 1):
        line = re.sub(r"//.*$", "", raw_line)
        if GRADIENT_RE.search(line):
            errors.append(f"{path}:{lineno}: 禁止使用 CSS 渐变背景（须纯黑 #000000 底）")
        for m in HEX_RE.finditer(line):
            norm = normalize_hex(m.group(0))
            if norm in FORBIDDEN_BG_HEX:
                errors.append(f"{path}:{lineno}: 命中禁用深灰/藏青底色 {m.group(0)}")
            elif norm not in ALLOWED_HEX:
                errors.append(f"{path}:{lineno}: 禁止硬编码非 3B1B 色板颜色 {m.group(0)}（请从 src/theme/palette.ts 引用）")
            else:
                errors.append(f"{path}:{lineno}: 禁止在场景/组件中直接硬编码十六进制颜色 {m.group(0)}（请改用 PALETTE 常量）")
        for m in CSS_COLOR_FUNC_RE.finditer(line):
            snippet = m.group(0)
            # Allow helper function calls like rgb(a) or rgba(hex, alpha) taking identifiers, forbid numeric literals.
            if re.search(r"\(\s*\d", snippet):
                errors.append(f"{path}:{lineno}: 禁止硬编码数值色 {snippet}（请改用 PALETTE 常量 + 透明度参数）")
    return errors


def check_lecture_dir(lecture_dir):
    src_dir = lecture_dir / "src"
    if not src_dir.is_dir():
        return []
    legacy = lecture_dir.name in LEGACY_EXEMPT_LECTURES
    palette_path = src_dir / "theme" / "palette.ts"
    errors = check_palette_file(palette_path, legacy=legacy)
    for path in sorted(src_dir.rglob("*")):
        if not path.is_file() or path.suffix not in SCAN_EXTS:
            continue
        if path.resolve() == palette_path.resolve():
            continue
        errors.extend(check_source_file(path))
    return errors


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("dirs", nargs="*", type=Path, help="指定要扫描的 lecture 目录（默认扫描 lectures/*）")
    a = p.parse_args()
    targets = list(a.dirs) if a.dirs else sorted(d for d in (ROOT / "lectures").iterdir() if d.is_dir())
    all_errors = []
    scanned = 0
    for d in targets:
        if (d / "src").is_dir():
            scanned += 1
            all_errors.extend(check_lecture_dir(d))
    if all_errors:
        print("3B1B 配色宪法静态扫描未通过：", file=sys.stderr)
        for err in all_errors:
            print(f"  - {err}", file=sys.stderr)
        sys.exit(1)
    print(f"3B1B 配色宪法静态扫描通过（已扫描 {scanned} 个工程，16+1 色板严格合规）")


if __name__ == "__main__":
    main()
