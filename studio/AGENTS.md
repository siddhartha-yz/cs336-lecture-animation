# True 3B1B Studio — Agent Execution Protocol

You are building **True 3Blue1Brown v4** mathematical animations (`1920×1080 @ 60fps`) inside this self-contained `studio/` workspace. Follow this 6-step loop strictly — every quality rule is enforced by hard-blocking gates.

## 1. The 6-Step Workflow (Single-Agent Default for 3–15 min Videos)

Run all commands from `studio/` (use `./bin/studio ...`):

1. **Initialize from primary source**
   ```bash
   ./bin/studio init <slug> --source <path/to/source.md> --title "<Title>" --acts 1
   ```
2. **Author grounded intake** (`projects/<slug>/intake/narration.json` + `storyboard.md`)
   - **Strict Source Grounding**: Every theorem, matrix, equation, and number MUST trace directly to `intake/source.md`. Never fabricate formulas or filler metaphors.
   - `narration.json` is a JSON array of scene objects:
     ```json
     [
       {
         "id": "s01_geometric_transform",
         "act": 1,
         "kind": "body",
         "title": "Linear Transformations",
         "tts": "Natural spoken English with zero raw LaTeX backslashes and zero question marks unless kind is question.",
         "zh": "准确、自然的学术中文字幕（与英文口播逐句对应）。"
       }
     ]
     ```
   - `kind`: `"body"` or `"question"` (`kind: "question"` automatically gets a `180f / 3.0s` `#FFD43B` countdown hold; NEVER put `?` in non-question `tts`).
   - Plan at least: 1 `cinema3d` 3D mathematical stage, 1 archival 300gsm cotton-paper derivation plate (`g.paper`), and 1 `kind: "question"` pause scene (for >= 5 scenes).
3. **Lock 60fps clock & scaffold**
   ```bash
   ./bin/studio clock <slug> --mode synthetic     # Zero-cost deterministic 155 wpm clock (or web-export / web-import)
   ./bin/studio scaffold <slug>
   ```
   > **Pluggable Audio**: Use `--mode synthetic` for benchmarks and pure-visual iteration. For real narrated delivery, run `--mode web-export`, generate WAVs in AI Studio Speech (or any TTS), save `<scene_id>.wav` under `projects/<slug>/audio/web-tts/raw/`, optionally drop `projects/<slug>/audio/bgm.wav`, and run `--mode web-import`.
4. **Implement scenes** (`projects/<slug>/acts/act<k>/scenes.ts` + refine cue timings in `cut.json`)
   - **Read all 4 Golden Patterns first**: `patterns/01_3d_surface.ts`, `patterns/02_cotton_paper_plate.ts`, `patterns/03_question_hold.ts`, `patterns/04_phase_swap_derivation.ts`.
   - NEVER modify locked `id`, `kind`, `frames`, or `holdFrames` in `cut.json`. You MAY add/adjust named cue frames inside `cues: {}` aligned to `intake/word-timings.json` so visual reveals track spoken words.
5. **Run ALL Hard Gates & Mandatory Visual Self-Review**
   ```bash
   ./bin/studio check <slug>
   ./bin/studio preview <slug>
   ```
   - `check` hard-blocks on: intake contract, 16+1/`PAPER_INK` palette, v4 guardrails (0 CJK, 0 camera jitter, 0 clutter), `tsc --noEmit`, 60fps hard cuts, **0.25s `g.tex`/`g.text` collision X-ray**, **60f static shimmer = 0**, and **subtitle-band (`y=890..1080`) + question-timer (`880..1040, 770..885`) pixel clearance**.
   - **Mandatory Visual Review**: Open EVERY exported PNG from `preview` with your image-reading tool (`read_file`). Inspect composition, spacing, visual hierarchy, mathematical clarity, and 3B1B beauty. Fix any visual flaw, re-run `check` + `preview`, and re-inspect before rendering.
6. **Render 1080p60 MP4 + Offline Bilingual Subtitles + Final QA**
   ```bash
   ./bin/studio render <slug> --workers 1
   ./bin/studio qa <slug>
   ```
   - Open all 5 QA frames printed by `studio qa` to verify the final encoded MP4 before reporting completion.

## 2. True 3B1B v4 Non-Negotiable Visual Rules (Summary — full spec in `VISUAL_CONSTITUTION.md`)

- **Pure-English Minimalist Canvas**: ZERO Chinese characters anywhere on canvas (including inside cotton-paper plates). Chinese lives exclusively in external/soft-muxed subtitles.
- **Zero Camera Jitter**: Never pass non-zero `ampScale`/`ampY` to `breatheCam()` and never oscillate `g.camera()` with `Math.sin`/`Math.cos`. Settled plates & question holds must have `60-frame static-shimmer = 0`.
- **Zero PPT Clutter**: No top title banners, no bottom summary bars, no `bilingualAnchor()`, no `g.glass()`, no `"Act N"`/`"Next:"` bumpers, no prose sentences `> 48` chars outside citations. Let **large geometry, 3D surfaces, single color-coded `g.tex` equations, and 1–3 word English labels** carry the screen.
- **Zero Overlap**: Whenever two formulas or labels share a region sequentially, ALWAYS use `const [outA, inA] = phaseSwap(t)` so the first hits `0` before the second rises.
- **Safe Clearance**: Keep all elements in `x ∈ [48, 1872]`, `y <= 880` (`y = 890..1080` spotless `#000000` for subtitles). On `kind: "question"`, keep `(880..1040, 770..885)` spotless `#000000` and NEVER draw your own timer arc.

## 3. Core API Cheat-Sheet (`import { ... } from '../../../../core'`)

- **Palette**: `PALETTE as P` (`bg, paper, white, axis, gloss, cyan, blue, lightCyan, gold, yellow, green, orange, coral, magenta, pink, purple`); inside `g.paper(...)` ONLY use `PAPER_INK as INK` (`carbon, sepia, faintRule, prussian, vermilion, ochre, emerald, iris, prussianWash, ochreWash, vermilionWash, emeraldWash, irisWash, goldWash`).
- **Timing**: `b.intro(sec)`, `on(b, 'cueName', durFrames, offsetFrames?)`, `phaseSwap(t) -> [outA, inA]`, `ease(u)`, `mix(a, b, u)`, `clamp(u)`.
- **2D Primitives**: `createAxes2D({x0,y0,x1,y1,xRange,yRange})`, `drawAxes2D(g, ax, opts)`, `drawCurve2D(g, ax, fn, opts)`, `drawGlowDot(g, x, y, r, color, opts)`, `drawRing(g, x, y, r, color, opts)`, `safeText(g, str, x, y, size, role, opts)`, `g.tex(latex, x, y, size, 'formula', {a, write, align, color, glow})`, `g.line([x0,y0,x1,y1], color, st, a, arrow?, main?, dashed?, glow?)`, `g.bezier(p0, c1, c2, p1, color, opts)`, `g.zoomRibbon([x0,x1,y0], [X0,X1,y1], color, opts)`.
- **3D Primitives (`cinema3d`)**: `const cam = makeCam3D({cx, cy, scale, yaw, pitch})`, `cam.project([x,y,z]) -> {x, y, depth, visible}`, `drawGrid3D(g, cam, {xRange, yRange, z, stepX, stepY, a, color})`, `drawAxes3D(g, cam, {xRange, yRange, zRange, a, main})`, `drawSurface3D(g, cam, (u,v)=>z, uRange, vRange, {nu, nv, color, color2, wireColor, a, main})`, `drawCurve3D(g, cam, pts3D, color, {st, a, dashed, glow})`.
- **300gsm Archival Paper**: `g.paper([x, y, w, h], a)`, `g.booktabsRule(x0, x1, y, INK.carbon, {a, double})`, `g.watercolor([x, y, w, h], INK.goldWash, {a, seed})`, `g.inkLine([x0, y0, x1, y1], INK.prussian, {st, a, arrow})`.

## 4. Scaling to >15 min Multi-Act Courses (Optional)

For multi-act courses (`--acts 4..6`), run Steps 1–3 once as Coordinator, then assign each `acts/act<k>/` to a parallel worker (max 3 concurrent builders; each runs `check` + `preview` on its act and returns 4 PNGs for Coordinator review) before running a single host `studio render` + `studio qa`.
