#!/usr/bin/env python3
"""Slice per-Act storyboard, narration, word-timings, and cut clock into a compact self-contained act<k>-brief.md (-75% Codex tokens)."""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import re
import sys

import lecture as lecture_mod
import scaffold_40m

ROOT = Path(__file__).resolve().parents[1]

CN_ACT_NUM = {
    1: "一", 2: "二", 3: "三", 4: "四", 5: "五", 6: "六", 7: "七", 8: "八", 9: "九", 10: "十",
    11: "十一", 12: "十二", 13: "十三", 14: "十四", 15: "十五", 16: "十六", 17: "十七", 18: "十八", 19: "十九", 20: "二十",
}

COMPACT_API_REFERENCE = """## 3B1B Canvas 2D API 极简速查（无需通读整套历史源码与大文档）
- **画布与安全区**：`1920 × 1080 @ 60fps`；主视觉区严格保持 `y <= 885`（底部 `y = 930..1060` 留给单行中文字幕）；`stableFrames` 处主装置占安全区 `62%–86%` 宽、`46%–72%` 高；一切相邻文字/公式/框线/箭尖净空 `>= 18px`，框内文字左右留白 `>= 18px`。
- **标准 16+1 色板（`PALETTE as P` + `PAPER_EDGE`）**：`P.bg` (`#000000`), `P.paper` (`#F2F1EC`, 边框 `PAPER_EDGE` `#C8C6BE`, 跨幕间距 `>= 5 分钟`), `P.white`, `P.axis` (`#666666`), `P.gloss` (`#B0B8C4`), `P.cyan`, `P.blue`, `P.lightCyan`, `P.gold`, `P.yellow`, `P.green`, `P.orange`, `P.coral`, `P.magenta`, `P.pink`, `P.purple`。禁止任何裸色值、阴影或背景渐变。
- **`Stage` 图元方法（`src/stage.ts`）**：
  - `g.rect([x, y, w, h], line=P.axis, width=2, a=1, main=false, dashed=false)`
  - `g.data([x, y, w, h], fill, a=1, glow=0)` / `g.glass([x, y, w, h], fill, a=1, glow=0)` / `g.gradRect([x, y, w, h], fill, fill2, {dir, line, st, a, glow, main})` / `g.paper([x, y, w, h], a=1)`
  - `g.line([x1, y1, x2, y2], color=P.axis, st=2, a=1, arrow=false, main=false, dashed=false, glow=0)` / `g.bezier(p0, c1, c2, p1, color, {st, a, t, arrow, dashed, glow})` / `g.zoomRibbon([x0, x1, y0], [X0, X1, y1], color, {fill2, line, st, a, fillAlpha, t, glow})`
  - `g.path([[x, y], ...], color, st=2, a=1, main=false, dashed=false, glow=0)` / `g.poly([[x, y], ...], {fill, fill2, line, st, a, fillAlpha, glow})` / `g.dot(x, y, r, color, a=1, main=false, glow=0)`
  - 3D 透视工具（`src/cinema3d.ts`）：`makeCam3D`、`drawGrid3D`、`drawAxes3D`、`drawSurface3D`、`drawSurfaces3D`、`drawCurve3D`（100% 合规 16+1 色板）
  - `g.text(value, x, y, size, role, {color, a, align, font, rise, weight})`（`role`: `'formula'|'number'|'anchor'|'sample'|'gloss'|'source'|'question'`，`size >= 20`，`source >= 18`；**严禁在非 `mono` 的 `g.text()` 中手写裸 ASCII 公式上下标如 `A_b`、`H_I`、`f^k`**）
  - `g.tex(latex, x, y, size, role='formula', {color, a, align, write})`（**凡数学公式、分数、上下标、求和、根号必须用 `g.tex()`**；支持 `\textcolor{${P.cyan}}{...}` 分色联动；核心主公式推荐用 `write: on(b, '<cue>', 48)` 触发 3B1B `Write` 书写动画；**严禁把中文塞进 `g.tex()`**）
  - `texWithGloss(g, gloss, latex, x, y, size, {texSize, align, glossColor, texColor, a, write, gap})` / `texRow(g, items, x, y, size, {align, a, gap})`（`src/instruments.ts`：中英/公式混排用精确 `measureTex` 排布，杜绝撞字）
  - `g.camera(scale, dx=0, dy=0, pivot=[960, 450])`；连续插值仅用浮点 `ease(x)` / `mix(a, b, t)` / `clamp(x)`（**平滑位移/扫描指针严禁 `Math.round`/`Math.floor`**）。
- **`Clock` 与导出签名**：`b.frame`, `b.intro(sec)`, `b.exit(sec)`, `b.fade(cueName, sec)`, `b.remaining`；在 `src/acts/act<k>/scenes.ts` 导出 `export const paintAct<k> = (g: Stage, b: Clock) => scenes[b.row.id](g, b);`。"""


def _act_heading_pattern(act_no: int) -> re.Pattern[str]:
    cn = CN_ACT_NUM.get(act_no)
    if cn:
        return re.compile(rf"(?m)^##+\s*(?:第{cn}幕|Act\s*0*{act_no}\b)")
    return re.compile(rf"(?m)^##+\s*Act\s*0*{act_no}\b")


def extract_act_storyboard(
    sb_text: str,
    act_no: int,
    *,
    total_acts: int = 7,
    scene_ids: list[str] | None = None,
    next_act_first_id: str | None = None,
) -> str:
    """Extract only Act k from storyboard.md (supports ## 第k幕 / ## Act k headings, cue-ID ranges, or compact fallback)."""
    first_heading = _act_heading_pattern(1).search(sb_text)
    preamble = sb_text[: first_heading.start()].strip() if first_heading else ""

    m_start = _act_heading_pattern(act_no).search(sb_text)
    if m_start:
        rest = sb_text[m_start.start() :]
        if act_no < total_acts:
            m_end = _act_heading_pattern(act_no + 1).search(rest[1:])
            body = rest[: m_end.start() + 1].strip() if m_end else rest.strip()
        else:
            body = rest.strip()
        return (preamble + "\n\n---\n\n" + body).strip() if preamble else body

    # Fallback 1: slice by numbered cue IDs `N. **`cue_id`**` when no Act headings exist
    if scene_ids:
        first_id = re.escape(scene_ids[0])
        m_cue_start = re.search(rf"(?m)^\s*\d+\.\s+\*\*`{first_id}`\*\*", sb_text)
        if m_cue_start:
            head_doc = sb_text[: m_cue_start.start()].strip()
            # Keep only top-level preamble before cue #1
            m_any_cue = re.search(r"(?m)^\s*1\.\s+\*\*`", sb_text)
            top_pre = sb_text[: m_any_cue.start()].strip() if m_any_cue else head_doc
            rest = sb_text[m_cue_start.start() :]
            if next_act_first_id:
                nxt_esc = re.escape(next_act_first_id)
                m_cue_end = re.search(rf"(?m)^\s*\d+\.\s+\*\*`{nxt_esc}`\*\*", rest[1:])
                body = rest[: m_cue_end.start() + 1].strip() if m_cue_end else rest.strip()
            else:
                body = rest.strip()
            return (top_pre + "\n\n---\n\n" + body).strip() if top_pre else body

    return sb_text.strip()


def _resolve_act_scenes_and_meta(
    wt: Path,
    slug: str,
    act_no: int,
) -> tuple[dict, list[dict], int, list[str], str | None]:
    intake_dir = wt / "intake" / slug
    brief = json.loads((intake_dir / "brief.json").read_text(encoding="utf-8"))
    narration = json.loads((intake_dir / "narration.json").read_text(encoding="utf-8"))
    act_counts = scaffold_40m.resolve_act_scene_counts(brief, len(narration))
    total_acts = len(act_counts)
    s0, s1 = scaffold_40m.act_slice_bounds(act_counts, act_no)
    scene_ids = [c["id"] for c in narration[s0:s1]]
    next_first_id = narration[s1]["id"] if s1 < len(narration) else None

    cut_path = wt / "lectures" / slug / "src" / "acts" / f"act{act_no}" / "cut.json"
    if cut_path.is_file():
        cut = json.loads(cut_path.read_text(encoding="utf-8"))
        return brief, cut["scenes"], total_acts, scene_ids, next_first_id

    # Fallback when called before scaffold_40m.py scaffold: synthesize exact scene clock from intake manifests
    _, act_cuts, _ = scaffold_40m._build_act_cuts(slug, intake_dir)
    return brief, act_cuts[act_no - 1]["scenes"], total_acts, scene_ids, next_first_id


def slice_act_brief(
    lecture_id: str,
    act_no: int,
    *,
    worktree_root: Path = ROOT,
    out_path: Path | None = None,
) -> Path:
    """Generate a compact self-contained act<k>-brief.md for <lecture_id> Act <act_no>."""
    slug = lecture_id.strip().lower()
    lecture_mod.parse_slug(slug)
    wt = Path(worktree_root).resolve()
    intake_dir = wt / "intake" / slug
    if not intake_dir.is_dir():
        raise FileNotFoundError(f"未找到 intake 目录：{intake_dir}")

    brief, cut_scenes, total_acts, scene_ids, next_first_id = _resolve_act_scenes_and_meta(wt, slug, act_no)
    narration = json.loads((intake_dir / "narration.json").read_text(encoding="utf-8"))
    narr_map = {c["id"]: c for c in narration}
    wt_path = intake_dir / "word-timings.json"
    wtim_map: dict[str, dict] = {}
    if wt_path.is_file():
        wtim_raw = json.loads(wt_path.read_text(encoding="utf-8"))
        wtim_cues = wtim_raw.get("cues", []) if isinstance(wtim_raw, dict) else wtim_raw
        wtim_map = {c["id"]: c for c in wtim_cues if isinstance(c, dict) and "id" in c}

    sb_text = (intake_dir / "storyboard.md").read_text(encoding="utf-8")
    sb_slice = extract_act_storyboard(
        sb_text,
        act_no,
        total_acts=total_acts,
        scene_ids=scene_ids,
        next_act_first_id=next_first_id,
    )

    if out_path is not None:
        dest = Path(out_path).resolve()
    else:
        env_tmp = os.environ.get("TMPDIR", "").strip()
        base_tmp = Path(env_tmp) if env_tmp else (wt / "local" / "tmp")
        dest = (base_tmp / f"{slug}-briefs" / f"act{act_no}-brief.md").resolve()
    dest.parent.mkdir(parents=True, exist_ok=True)

    course = lecture_mod.course_code(slug, brief.get("course"))
    subject = str(brief.get("subject") or ("computer_science" if course == "cs336" else "academic"))
    speech_frames = sum(int(s["frames"]) for s in cut_scenes)
    hold_frames = sum(int(s.get("holdFrames") or 0) for s in cut_scenes)
    total_frames = speech_frames + hold_frames
    q_scenes = [
        f"s{i:02d} `{s['id']}` (frames={s['frames']}, holdFrames={s.get('holdFrames', 180)})"
        for i, s in enumerate(cut_scenes, 1)
        if s.get("kind") == "question"
    ]
    q_summary = ", ".join(q_scenes) if q_scenes else "本幕无提问镜"

    lines = [
        f"# {course.upper()} `{slug}` · Act {act_no}/{total_acts} 自包含切片简报（唯一真源 · 严禁联网搜论文）",
        "",
        f"- **课程 / 学科 / 标题**：`{course}` · `{subject}` · {brief.get('title', slug)}",
        f"- **本幕规模与锁帧**：共 **{len(cut_scenes)} 镜**，`{speech_frames}f` 口播 + `{hold_frames}f` 静默留白 = **`{total_frames}f` ({total_frames / 3600:.2f} min @ 60fps)**",
        f"- **本幕提问镜**：{q_summary}",
        f"- **唯一允许改动目录**：`lectures/{slug}/src/acts/act{act_no}/`（严禁改 `id` / `kind` / `frames` / `holdFrames` 或触碰其他幕与 `intake/`）",
        "",
    ]
    if slug.startswith("cs229-s26-"):
        lines += [
            "## Spring 2026 · E08-motion 视觉基准（优先于下方通用 API 示例）",
            "先看 `pipeline/examples/cs229-e08/README.md` 与 20 秒重放：共享量拆合、矩阵行列与边联动。",
            "纯黑底、明亮连续色面、英文画布；同一量从图中移入整式。禁用辉光、沿线光点、全组压暗和公式划线翻页。",
            "所有教学文字、数字、公式和算例须能定位到实录或教材，禁止 LLM 补写。先对照片段审运动与停帧，再铺开。",
            "",
        ]
    lines += [
        COMPACT_API_REFERENCE,
        "",
        "## 金标零返工硬红线（`#345` / `#346` / `#449`）",
        "1. **彻底离线禁搜 + 零 PIL 看图循环**：严禁调用任何 web / arXiv / GitHub 工具；严禁手写 PIL 拼图或 `view_image` 循环看图自审；一切事实以本简报与 `intake/"
        + slug
        + "/sources.md` 为准。",
        "2. **`#345` 画面自然阿拉伯数字铁律**：画面 `.ts` 内一切小数、百分比、参数规模、容量与单位**必须使用自然阿拉伯数字**（如 `0.98`、`7B`、`67B`、`25%`、`80.2%`、`372 TB`、`10⁻²`），**严禁把数字拼写成汉字**（如 `零点九八`、`七 B`、`百分之二十五`、`八成零二`，即使分镜草稿写了汉字拼数也必须转成阿拉伯数字！）；严禁截断中文残词，严禁使用 Unicode 组合帽号（`\\u0302`）。",
        "3. **LaTeX 矢量公式与 3B1B `Write` 铁律（`[TEX-RAW]` / `[TEX-CJK]`）**：一切数学公式、分数、上下标、求和与根号必须走 `g.tex(latex, ...)`（中英混排走 `texWithGloss`），严禁在非 `mono` `g.text()` 中残留裸 ASCII 上下标（如 `N_exp`、`H_I = 16`、`f^κ`），且 `g.tex()` 内严禁含汉字；核心主展示方程推荐配 `write: on(b, '<cue>', 48)` 触发 3B1B 书写动画。",
        "4. **提问镜与字幕铁律**：`kind === 'question'` 口播期严禁提前旋转金色圆弧，口播结束后定格画面并挂载 `180f`（`3.0s`）金色倒计时圆弧；每条字幕 `txt === txt.trim()`（零首尾空格），拼接后与 `sub` 100% 一致，单行宽度 `< 1689.6px`，`tail_gap = 0`。",
        "",
        f"## 1. 分镜切片（Act {act_no}/{total_acts}）",
        sb_slice,
        "",
        f"## 2. 逐镜锁帧表、定稿 `sub`/`tts` 与逐词帧点（Act {act_no}/{total_acts}）",
    ]

    for i, sc in enumerate(cut_scenes, 1):
        sid = sc["id"]
        n = narr_map[sid]
        wt_cue = wtim_map.get(sid, {})
        words_compact = " ".join(f"{w['word']}@{w['frame']}" for w in (wt_cue.get("words") or []))
        sub_wins = wt_cue.get("sub_windows") or sc.get("captions") or []
        win_compact = " | ".join(f"[{w[0]}..{w[1]}] {w[2]}" for w in sub_wins if len(w) >= 3)
        lines += [
            f"### s{i:02d} `{sid}` (kind={sc['kind']}, frames={sc['frames']}, holdFrames={sc.get('holdFrames', 0)}, black_tail={sc.get('black_tail', 0)}, speech_start={wt_cue.get('speech_start_frame', 0)})",
            f"- **sub (逐字严格一致)**: {n['sub']}",
            f"- **tts**: {n['tts']}",
            f"- **words (word@frame)**: {words_compact or '(none)'}",
        ]
        if win_compact:
            lines.append(f"- **initial_sub_windows**: {win_compact}")
        lines.append("")

    tmp_dir_str = str((wt / "local" / "tmp").resolve())
    lines += [
        "## 3. 退出前唯一必跑确定性门禁（单次全绿即退出）",
        "```bash",
        f"export TMPDIR={tmp_dir_str}",
        f"python3 {ROOT}/pipeline/lecture.py check --root {wt} {slug}",
        f"python3 {ROOT}/pipeline/check_palette.py {wt}/lectures/{slug}",
        f"python3 {ROOT}/pipeline/check_guardrails.py --strict-sub-coverage --strict-gold {wt}/lectures/{slug}",
        f"cd {wt}/lectures/{slug}",
        "npm run typecheck",
        f"node scripts/lint-visuals.mjs --act {act_no}",
        f"node scripts/check-40m-act.mjs {act_no}",
        "```",
        "",
    ]

    dest.write_text("\n".join(lines), encoding="utf-8")
    return dest


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("lecture", help="讲次 slug（如 l17、mit1806-l01、phys101-l01）")
    p.add_argument("act_pos", nargs="?", type=int, default=None, help="可选位置参数：幕号 1..K（不传则默认切出全部幕）")
    p.add_argument("--act", type=int, default=None, help="可选：单幕编号 1..K")
    p.add_argument("--acts", type=int, nargs="+", default=None, help="可选：多幕编号列表")
    p.add_argument("--worktree", "--root", dest="worktree", type=Path, default=None, help="目标 worktree / 仓库根目录")
    p.add_argument("--out", type=Path, default=None, help="单幕输出文件路径（仅切单幕时生效）")
    p.add_argument("--out-dir", type=Path, default=None, help="输出目录（默认 $TMPDIR/<slug>-briefs 或 local/tmp/<slug>-briefs）")
    a = p.parse_args(argv)

    wt = lecture_mod._resolve_repo_root(a.worktree)
    slug = a.lecture.strip().lower()
    intake_dir = wt / "intake" / slug
    brief = json.loads((intake_dir / "brief.json").read_text(encoding="utf-8"))
    narration = json.loads((intake_dir / "narration.json").read_text(encoding="utf-8"))
    act_counts = scaffold_40m.resolve_act_scene_counts(brief, len(narration))
    total_acts = len(act_counts)

    if a.acts:
        target_acts = list(a.acts)
    elif a.act is not None:
        target_acts = [a.act]
    elif a.act_pos is not None:
        target_acts = [a.act_pos]
    else:
        target_acts = list(range(1, total_acts + 1))

    if a.out is not None and len(target_acts) != 1:
        p.error("--out 仅在切分单个幕号时可用；多幕请使用 --out-dir")

    for act_no in target_acts:
        dest = a.out
        if dest is None and a.out_dir is not None:
            dest = Path(a.out_dir) / f"act{act_no}-brief.md"
        written = slice_act_brief(slug, act_no, worktree_root=wt, out_path=dest)
        print(written)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
