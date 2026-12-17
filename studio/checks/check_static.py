#!/usr/bin/env python3
"""Static Hard Gate for True 3B1B Studio:
1. Intake contract check (brief.json, narration.json, storyboard.md, voice-manifest.json, word-timings.json)
2. 16+1 Palette + PAPER_INK hex audit
3. True 3B1B v4 Guardrails ([V4-NO-ON-SCREEN-CJK], [V4-BREATHE-JITTER], [V4-TEXT-CLUTTER], [TEX-WRITE-FLOOR], etc.)
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ALLOWED_PALETTE = {
    "#000000", "#F2F1EC", "#FFFFFF", "#666666", "#B0B8C4",
    "#19B5FE", "#29ABCA", "#58C4DD", "#FFD43B", "#FFFF00",
    "#2EC492", "#F25C3B", "#E84C5C", "#DF5296", "#F462C0", "#B87BFF",
    "#C8C6BE",
}
PAPER_INK = {
    "#1E1B17", "#5B5246", "#8C7F6B", "#165E83", "#B03A2E", "#B3571E",
    "#1F6E56", "#5E3E8C", "#4CA6C8", "#E5944E", "#DD6E66", "#48A889",
    "#8E6FC7", "#E2BA50",
}
ALL_ALLOWED = ALLOWED_PALETTE | PAPER_INK

HEX_RE = re.compile(r"#([0-9a-fA-F]{6})\b")
HAN_RE = re.compile(r"[\u4e00-\u9fff]")
WORD_TOK_RE = re.compile(r"[A-Za-z0-9']+")
LATEX_RAW_RE = re.compile(r"\\(?:frac|sum|int|alpha|beta|gamma|theta|lambda|nabla|partial|mathbf|mathbb)")


def strip_comments(src: str) -> str:
    src = re.sub(r"/\*[\s\S]*?\*/", "", src)
    src = re.sub(r"//[^\n]*", "", src)
    return src


def check_narration(narration: list, word_timings: dict | None = None) -> list[str]:
    """The same bilingual intake check before TTS and after audio alignment."""
    errors: list[str] = []
    word_timings = word_timings or {}
    if not isinstance(narration, list) or len(narration) == 0:
        errors.append("[INTAKE-EMPTY] narration.json must be a non-empty list")
        return errors

    seen_ids = set()
    for i, item in enumerate(narration):
        cid = item.get("id", "")
        kind = item.get("kind", "body")
        tts = item.get("tts", "").strip()
        zh = item.get("zh", "").strip()
        if not cid or cid in seen_ids:
            errors.append(f"[INTAKE-ID] Invalid or duplicate scene id at index {i}: {cid!r}")
        seen_ids.add(cid)
        if not tts:
            errors.append(f"[INTAKE-TTS] Empty English tts in scene {cid}")
        if not zh:
            errors.append(f"[INTAKE-ZH] Missing offline Chinese subtitle field 'zh' in scene {cid}")
        if kind != "question" and ("?" in tts or "？" in tts):
            errors.append(f"[INTAKE-QMARK] Non-question scene '{cid}' (kind={kind}) must NOT contain '?' in tts")
        if LATEX_RAW_RE.search(tts):
            errors.append(f"[INTAKE-LATEX] Raw LaTeX command found in spoken tts of '{cid}' — write natural spoken English")
        if HAN_RE.search(tts):
            errors.append(f"[INTAKE-CJK-TTS] Chinese characters found in English tts of '{cid}'")
        # Mandatory explicit 1:1 EN/ZH subtitle segments (eliminates Gale-Church / clause-split drift!)
        segs = item.get("segments")
        if not isinstance(segs, list) or len(segs) == 0:
            errors.append(
                f"[SUB-SEGMENTS-MISSING] '{cid}': explicit 1:1 'segments': [{{'en': ..., 'zh': ...}}] "
                "is mandatory to prevent EN/ZH subtitle drift"
            )
        else:
            seg_en_toks: list[str] = []
            for s_idx, seg in enumerate(segs):
                s_en = str(seg.get("en", "")).strip() if isinstance(seg, dict) else ""
                s_zh = str(seg.get("zh", "")).strip() if isinstance(seg, dict) else ""
                if not s_en or not s_zh:
                    errors.append(f"[SUB-SEGMENTS-EMPTY] '{cid}' seg[{s_idx}]: both en and zh must be non-empty")
                    continue
                en_toks = WORD_TOK_RE.findall(s_en)
                seg_en_toks.extend(en_toks)
                zh_core = len(re.findall(r"[\u4e00-\u9fffA-Za-z0-9]", s_zh))
                if len(en_toks) >= 7 and zh_core < 5:
                    errors.append(
                        f"[SUB-SEGMENTS-ORPHAN] '{cid}' seg[{s_idx}]: {len(en_toks)} EN words paired with tiny ZH ({s_zh!r})"
                    )
                if len(en_toks) > 30:
                    errors.append(
                        f"[SUB-SEGMENTS-LONG] '{cid}' seg[{s_idx}]: EN cue too long ({len(en_toks)} words; max 30)"
                    )
                if len(s_zh) > 54:
                    errors.append(
                        f"[SUB-SEGMENTS-LONG] '{cid}' seg[{s_idx}]: ZH cue too long ({len(s_zh)} chars; max 54)"
                    )
            tts_toks = WORD_TOK_RE.findall(tts)
            if [t.lower() for t in seg_en_toks] != [t.lower() for t in tts_toks]:
                errors.append(
                    f"[SUB-SEGMENTS-DRIFT] '{cid}': concatenated segments EN tokens ({len(seg_en_toks)}) "
                    f"do not match tts tokens ({len(tts_toks)}) 1:1"
                )
            wt_words = word_timings.get(cid, {}).get("words", [])
            if wt_words:
                wt_toks = [str(w.get("word", "")).lower() for w in wt_words]
                if [t.lower() for t in seg_en_toks] != wt_toks:
                    errors.append(
                        f"[SUB-SEGMENTS-WT-DRIFT] '{cid}': segments tokens ({len(seg_en_toks)}) "
                        f"do not match word-timings.json tokens ({len(wt_toks)})"
                    )

    return errors


def check_project_static(project_dir: Path) -> list[str]:
    errors: list[str] = []
    intake = project_dir / "intake"

    # 1. Intake schema & narration hygiene
    for req in ("brief.json", "narration.json", "storyboard.md", "voice-manifest.json", "word-timings.json"):
        if not (intake / req).exists():
            errors.append(f"[INTAKE-MISSING] Missing {intake / req}")
    if errors:
        return errors

    brief = json.loads((intake / "brief.json").read_text(encoding="utf-8"))
    narration = json.loads((intake / "narration.json").read_text(encoding="utf-8"))
    manifest = json.loads((intake / "voice-manifest.json").read_text(encoding="utf-8"))
    word_timings = json.loads((intake / "word-timings.json").read_text(encoding="utf-8"))
    errors.extend(check_narration(narration, word_timings))
    if not isinstance(narration, list) or not narration:
        return errors

    if len(manifest.get("cues", [])) != len(narration):
        errors.append(
            f"[CLOCK-DRIFT] voice-manifest.json has {len(manifest.get('cues', []))} cues, "
            f"narration.json has {len(narration)}. Re-run `studio clock`."
        )

    # 2. Scan act TypeScript sources
    acts_dir = project_dir / "acts"
    ts_files = sorted(acts_dir.glob("act*/*.ts"))
    if not ts_files:
        errors.append(f"[ACTS-MISSING] No act scene files found under {acts_dir}")
        return errors

    for ts in ts_files:
        raw = ts.read_text(encoding="utf-8")
        code = strip_comments(raw)
        rel = ts.relative_to(project_dir)

        # Palette hex audit
        for m in HEX_RE.finditer(code):
            hx = "#" + m.group(1).upper()
            if hx not in ALL_ALLOWED:
                errors.append(f"[PALETTE] {rel}: Non-palette hex color {hx}")

        # [V4-NO-ON-SCREEN-CJK]: no Chinese characters in non-comment code strings
        if HAN_RE.search(code):
            errors.append(f"[V4-NO-ON-SCREEN-CJK] {rel}: Chinese characters forbidden on True 3B1B v4 canvas")

        # [V4-BANNED-APIS]: no g.glass(), no bilingualAnchor()
        if re.search(r"\bg\.glass\s*\(", code):
            errors.append(f"[V4-HARD-BAN] {rel}: g.glass() is banned in True 3B1B v4")
        if re.search(r"\bbilingualAnchor\s*\(", code):
            errors.append(f"[V4-TEXT-CLUTTER] {rel}: bilingualAnchor() is deprecated and banned")

        # [V4-BREATHE-JITTER]: no non-zero breatheCam or sinusoidal g.camera
        for m in re.finditer(r"\bbreatheCam\s*\(([^)]*)\)", code):
            args = m.group(1)
            if re.search(r"amp(?:Scale|Y)\s*:\s*(?!0(?:\.0+)?\b)[0-9.]+", args):
                errors.append(f"[V4-BREATHE-JITTER] {rel}: Non-zero breatheCam amplitude forbidden")
        if re.search(r"g\.camera\s*\([^)]*Math\.(?:sin|cos)\s*\(", code):
            errors.append(f"[V4-BREATHE-JITTER] {rel}: Sinusoidal idle oscillation on g.camera() forbidden")

        # [V4-NO-BUMPERS]: no "Act N" / "Next:" bumpers
        if re.search(r"['\"](?:Act\s+\d+|Next\s*:)", code):
            errors.append(f"[V4-HARD-BAN] {rel}: 'Act N' / 'Next:' bumper text is banned")

        # [TEX-WRITE-FLOOR]: no non-zero floor on write: e.g. write: 0.15 + ...
        if re.search(r"write\s*:\s*0\.[1-9]\d*\s*\+", code):
            errors.append(f"[TEX-WRITE-FLOOR] {rel}: g.tex write: must start from 0 (no non-zero floor)")

        # [V4-NO-BT-TIMING]: ban normalized b.t / b.frame/row.frames triggers (causes animations ahead of spoken words!)
        if re.search(r"\bb\.t\b", code) or re.search(r"\bb\.frame\s*/\s*(?:row|shot)\.frames\b", code):
            errors.append(
                f"[V4-NO-BT-TIMING] {rel}: Normalized b.t / b.frame/row.frames triggers are banned. "
                "Use frame-locked onAt(b, exactWordFrame, dur) anchored to intake/word-timings.json."
            )

        # [V4-NO-BOX-SLOP]: prevent monotonous flowchart-box overuse in act scenes (use core/visuals.ts living metaphors!)
        rect_calls = len(re.findall(r"\bg\.rect\s*\(", code))
        if rect_calls > 4:
            errors.append(
                f"[V4-NO-BOX-SLOP] {rel}: Excessive raw g.rect() boxes ({rect_calls} calls; max 4 per act). "
                "Replace flowchart/equation boxes with living 3B1B metaphors from core/visuals.ts "
                "(drawBrace, drawCalloutArc, drawHypercubeR3, drawBayesAreaSquare, drawMagneticPlatter, drawBitMosaic, drawHistogram)."
            )

        # [V4-TEXT-CLUTTER]: non-paper g.text / safeText string literals > 52 chars (unless role === 'source')
        for m in re.finditer(r"(?:g\.text|safeText)\s*\(\s*(?:g\s*,\s*)?(['\"])([^'\"\n]{53,})\1", code):
            snippet = m.group(2)
            # Allow long citations only if explicitly role 'source' nearby
            ctx = code[m.end() : m.end() + 80]
            if "'source'" not in ctx and '"source"' not in ctx:
                errors.append(
                    f"[V4-TEXT-CLUTTER] {rel}: On-screen prose exceeds 52 chars ({len(snippet)} chars): {snippet[:45]}..."
                )

    return errors


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: check_static.py <project_dir>", file=sys.stderr)
        sys.exit(2)
    errs = check_project_static(Path(sys.argv[1]).resolve())
    if errs:
        print(f"STATIC CHECK FAILED ({len(errs)} error(s)):")
        for e in errs:
            print("  -", e)
        sys.exit(1)
    print("STATIC CHECK PASS (intake, palette, True 3B1B v4 guardrails: 0 errors).")
