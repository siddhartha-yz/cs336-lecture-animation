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
# Archival fountain-pen & watercolor swatches locked in src/paper-texture.ts (True 3B1B v4)
PAPER_INK_SWATCHES = {
    "carbon": "#1E1B17",
    "sepia": "#5B5246",
    "faintRule": "#8C7F6B",
    "prussian": "#165E83",
    "vermilion": "#B03A2E",
    "ochre": "#B3571E",
    "emerald": "#1F6E56",
    "iris": "#5E3E8C",
    "prussianWash": "#4CA6C8",
    "ochreWash": "#E5944E",
    "vermilionWash": "#DD6E66",
    "emeraldWash": "#48A889",
    "irisWash": "#8E6FC7",
    "goldWash": "#E2BA50",
}
ALLOWED_HEX = {v.upper() for v in CANONICAL_PALETTE.values()} | ALLOWED_EXTRA_SWATCHES
ALLOWED_PAPER_INK_HEX = {v.upper() for v in PAPER_INK_SWATCHES.values()}

FORBIDDEN_BG_HEX = {
    "#09090B", "#0F172A", "#111827", "#18181B", "#1E293B",
}

HEX_RE = re.compile(r"#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b")
CSS_COLOR_FUNC_RE = re.compile(r"\b(?:rgba?|hsla?|oklch|oklab|color-mix)\s*\([^)]*\)", re.I)
GRADIENT_RE = re.compile(r"\b(?:linear|radial|conic)-gradient\s*\(", re.I)
PALETTE_ENTRY_RE = re.compile(r"\b([a-zA-Z_][a-zA-Z0-9_]*)\s*:\s*['\"](#[0-9a-fA-F]{3,8})['\"]")

SCAN_EXTS = {".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css"}


def normalize_hex(code):
    c = code.upper()
    if len(c) == 4:
        return "#" + "".join(ch * 2 for ch in c[1:])
    if len(c) == 5:
        return "#" + "".join(ch * 2 for ch in c[1:4])
    if len(c) == 9:
        return c[:7]
    return c


def strip_comments_preserve_lines(text):
    # Replace block comments while preserving line breaks so error line numbers remain exact.
    text = re.sub(r"/\*.*?\*/", lambda m: "".join("\n" if ch == "\n" else " " for ch in m.group(0)), text, flags=re.S)
    # Strip line comments without truncating URLs like "https://..." inside string literals.
    text = re.sub(r"(?<!:)//[^\n]*", "", text)
    return text


LEGACY_EXEMPT_LECTURES = {"l15-upper"}


def check_palette_file(palette_path, legacy=False):
    errors = []
    if not palette_path.is_file():
        return [f"{palette_path}: 缺少唯一合法色板 src/theme/palette.ts"]
    raw = strip_comments_preserve_lines(palette_path.read_text(encoding="utf-8"))
    if legacy:
        return []
    raw_entries = dict(PALETTE_ENTRY_RE.findall(raw))
    for key, expected in CANONICAL_PALETTE.items():
        actual_raw = raw_entries.get(key)
        actual = actual_raw.upper() if actual_raw else None
        if actual != expected:
            errors.append(f"{palette_path}: PALETTE.{key} 须严格为 {expected}（当前 {actual_raw!r}）")
    for m in HEX_RE.finditer(raw):
        token = m.group(0).upper()
        if len(token) != 7 or token not in ALLOWED_HEX:
            errors.append(f"{palette_path}: 出现非标准或带透明度的色板颜色 {m.group(0)}")
    return errors


def check_source_file(path):
    errors = []
    text = strip_comments_preserve_lines(path.read_text(encoding="utf-8"))
    lines = text.splitlines()
    for lineno, line in enumerate(lines, 1):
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
            if re.search(r"\(\s*(?:\d|\.\d)", snippet) or snippet.lower().startswith(("oklch", "oklab", "color-mix")):
                errors.append(f"{path}:{lineno}: 禁止硬编码数值色 {snippet}（请改用 PALETTE 常量 + 透明度参数）")
    return errors


def check_paper_texture_file(paper_path):
    """Validate locked archival PAPER_INK swatches in src/paper-texture.ts (True 3B1B v4)."""
    errors = []
    if not paper_path.is_file():
        return errors
    raw = strip_comments_preserve_lines(paper_path.read_text(encoding="utf-8"))
    block_m = re.search(r"\bPAPER_INK\s*=\s*Object\.freeze\s*\(\s*\{(.*?)\}\s*(?:as\s+const)?\s*\)", raw, flags=re.S)
    if not block_m:
        return [f"{paper_path}: 缺少 Object.freeze 锁定的 PAPER_INK 档案墨水色板定义"]
    raw_entries = dict(PALETTE_ENTRY_RE.findall(block_m.group(1)))
    for key, expected in PAPER_INK_SWATCHES.items():
        actual_raw = raw_entries.get(key)
        actual = actual_raw.upper() if actual_raw else None
        if actual != expected:
            errors.append(f"{paper_path}: PAPER_INK.{key} 须严格为 {expected}（当前 {actual_raw!r}）")
    for key, actual_raw in raw_entries.items():
        if key not in PAPER_INK_SWATCHES:
            errors.append(f"{paper_path}: PAPER_INK 出现未授权色板项 {key}: {actual_raw}")
    return errors


def check_lecture_dir(lecture_dir):
    src_dir = lecture_dir / "src"
    if not src_dir.is_dir():
        return []
    legacy = lecture_dir.name in LEGACY_EXEMPT_LECTURES
    palette_path = src_dir / "theme" / "palette.ts"
    paper_path = src_dir / "paper-texture.ts"
    errors = check_palette_file(palette_path, legacy=legacy)
    if paper_path.is_file():
        errors.extend(check_paper_texture_file(paper_path))
    for path in sorted(src_dir.rglob("*")):
        if not path.is_file() or path.suffix not in SCAN_EXTS:
            continue
        resolved = path.resolve()
        if resolved == palette_path.resolve():
            continue
        if paper_path.is_file() and resolved == paper_path.resolve():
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
        elif a.dirs:
            all_errors.append(f"{d}: 未找到有效的讲次工程目录（缺少 src/ 子目录）")
    if scanned == 0 and not all_errors:
        all_errors.append("未找到任何可扫描的讲次工程目录")
    if all_errors:
        print("3B1B 配色宪法静态扫描未通过：", file=sys.stderr)
        for err in all_errors:
            print(f"  - {err}", file=sys.stderr)
        sys.exit(1)
    print(f"3B1B 配色宪法静态扫描通过（已扫描 {scanned} 个工程，16+1 色板严格合规）")


if __name__ == "__main__":
    main()
