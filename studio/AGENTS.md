# True 3B1B Studio — Agent Execution Protocol (v5 · Zero-Oversight Edition)

**Before any course work, read [the editorial standard](EDITORIAL.md).** This is a personal reader first. Edit and translate the original author’s words lightly; never generate new narration from a summary.

**Recorded lectures default to the [original-audio reading edition](READING.md#原课原声与板书同步).** Lock the continuous recording before animation. Follow speech and actual board work. Keep natural chalk sounds in the denoised recording; never add them. Both the clean master and bilingual viewing copy need two tracks: the recording with music that yields to speech and writing, and the same recording without music.

**[跟教授的语气走](READING.md#跟教授的语气走)**：推导留住上一步，教授打趣才接笑点。少标题，用亮色和同一对象的变化讲清关系。用曲前核对[音乐授权范围与每集署名](MUSIC.md)。

You are building **True 3Blue1Brown v4** mathematical animations (`1920×1080 @ 60fps`) inside this self-contained `studio/` workspace. Follow this **7-step ironclad loop** strictly — every quality rule (including adaptive 2× text sharpness, explicit 1:1 subtitles, 50ms WAV RMS alignment, frame-locked `onAt()` animation sync, and **Mandatory Independent Read-Only Adversarial Reviewer Sign-Off**) is structurally enforced by hard-blocking CLI & GitHub CI gates.

## 1. Choose the clock before starting the seven steps

**Original lecture:** work from the source video, transcript and continuous audio in postproduction. Keep the source-to-frame map, paired captions, real word timings, 50 ms voice levels and a log of board actions during pauses. Use ordinary scenes with no extra holds. Do not run Web TTS, insert gaps, remove natural questions or trigger timers. The TTS-specific schema, punctuation, timing and command examples below are for dubbed projects, not an original-audio importer. Preserve the shared visual checks, independent review, sign-off and decoded QA. Check alignment against the continuous track instead of per-scene WAVs.

**Approved dubbing or benchmarks:** use the CLI sequence below. Never replace a missing recording with TTS without approval.

Run all commands from `studio/` (use `./bin/studio ...`):

1. **Initialize from grounded primary source (STRICT: 1 real lecture = 1 full episode)**
   ```bash
   ./bin/studio init <slug> --source <path/to/source.md> --title "<Title>" --acts <N>
   ```
2. **Author grounded intake WITH MANDATORY explicit 1:1 `segments`** (`projects/<slug>/intake/narration.json` + `storyboard.md`)
   - **Strict Source Grounding**: Every theorem, proof step, numerical example, and notation must be checked against the original lecture or text. Record timestamps or edition and pages, edits and visual extensions in `intake/source.md` or the storyboard. A generated summary is not evidence. Never fabricate filler metaphors or cram an entire textbook chapter into 15 minutes.
   - **MANDATORY Explicit 1:1 `"segments"` (`[SUB-SEGMENTS-MISSING]` / `[SUB-SEGMENTS-DRIFT]`)**: Every scene object in `narration.json` MUST author exact 1:1 `{"en": ..., "zh": ...}` subtitle cues from day one — NEVER rely on heuristic Gale–Church splitting!
     ```json
     [
       {
         "id": "s01_geometric_transform",
         "act": 1,
         "kind": "body",
         "title": "Linear Transformations",
         "tts": "Natural spoken English with zero raw LaTeX backslashes and zero question marks unless kind is question.",
         "zh": "准确、自然的学术中文字幕（与英文口播逐句对应）。",
         "segments": [
           {"en": "Natural spoken English with zero raw LaTeX backslashes", "zh": "自然口语化英文，不含原始 LaTeX 反斜杠，"},
           {"en": "and zero question marks unless kind is question.", "zh": "且非提问镜头严禁出现问号。"}
         ]
       }
     ]
     ```
   - **Segment rules**: Concatenating EN tokens (`[A-Za-z0-9']+`) across `segments` MUST match `tts` (and `word-timings.json`) 100% verbatim; keep each cue ~7–24 EN words / ~10–44 ZH chars; ZERO orphan `< 5`-char Chinese stubs paired with `>= 7` EN words (never split `"由定义，"` or `"确实，"` alone).
   - Legacy dubbed cuts only: `kind`: `"body"` or `"question"` (`kind: "question"` automatically gets a `180f / 3.0s` `#FFD43B` countdown hold; NEVER put `?` in non-question `tts`).
   - Use 3D when spatial structure matters and a paper plate when it helps compare a derivation. Do not impose a question quota.
3. **Lock 60fps Audio Clock (+ Natural Breathing Gaps) & Local `faster-whisper` 0.05s Word Alignment**
   ```bash
   # For real narrated episodes (Zero-GCP Web TTS + local faster-whisper):
   ./bin/studio clock <slug> --mode web-export
   # Or: ./bin/studio clock <slug> --mode web-zip  # manual Gemini voice-only ZIP, after source review
   # Drop WAVs into projects/<slug>/audio/web-tts/raw/ + optional audio/bgm.wav, then:
   ./bin/studio clock <slug> --mode web-import    # Adds +0.65s mid-act / +1.60s act / +1.50s finale breathing gaps!
   ./bin/studio align <slug>                      # Runs local faster-whisper + auto 50ms WAV-RMS collapse healer!
   ./bin/studio scaffold <slug>
   ```
   > Use `--mode synthetic` only for clean-room visual benchmarks. Align real audio before authoring scenes; use `studio align` for the Web TTS workflow.
4. **Implement Frame-Locked Scenes (`projects/<slug>/acts/act<k>/scenes.ts`)**
   - **Read all 4 Golden Patterns first**: `patterns/01_3d_surface.ts`, `patterns/02_cotton_paper_plate.ts`, `patterns/03_question_hold.ts`, `patterns/04_phase_swap_derivation.ts`.
   - **STRICT TIMING SYNC (`[V4-NO-BT-TIMING]` — NEVER ahead of narration!)**:
     - Normalized `b.t` and `b.frame / row.frames` triggers are **HARD-BANNED**.
     - Use `onAt(b, cueFrame, dur)` with actual word frames for spoken cues and observed source frames for writing, pointing or erasing. Never pre-reveal a result.
     - Only for added breath gaps in dubbed cuts, finish animation by `speechFrames - 15`. Silence in a recording may contain a full derivation.
     - For an already locked legacy `kind: "question"`, set `const freezeF = row.frames - 15;` (NEVER `row.frames - holdFrames`), finish final question reveal strictly before `freezeF`, and keep `(880..1040, 770..885)` spotless `#000000`.
     - On 300gsm paper plates, settle ALL animations strictly `< Math.floor(frames * 0.67)` (`60-frame static-shimmer = 0`).
   - NEVER modify locked `id`, `kind`, `frames`, or `holdFrames` in `cut.json`.
5. **Run ALL 6 Deterministic Hard Gates & Visual Preview Inspection**
   ```bash
   ./bin/studio check <slug>
   ./bin/studio preview <slug>
   ```
   - `check` hard-blocks on:
     - `[0/5]` Static intake (mandatory 1:1 `segments`, token parity vs `tts` + `word-timings.json`, zero `b.t`, zero `g.rect()` box-slop, 16+1/`PAPER_INK` palette, zero CJK, zero camera jitter, zero clutter);
     - `[1/5]` **Acoustic 50ms WAV-RMS Subtitle & Word-Clock Gate** (`0` Whisper collapses, `0` sentence transitions in loud speech near real silence valleys, `0` overlaps/outliers);
     - `[2/5]` Strict `tsc --noEmit`;
     - `[3/5]` Strict 60fps Hard-Cut (`>=1` label / `>=2400 px²` / `STEP_ALPHA=0.28`), bounds & `write:` stall gate;
     - `[4/5]` **0.25s Full-Film `g.tex`/`g.text` Collision X-Ray** (`0` overlaps);
     - `[5/5]` **Native Skia Pixel Gate** (spotless `y=890..1080` subtitle band, spotless question countdown zone, `60-frame static-shimmer = 0` on paper plates & question holds).
   - **Mandatory Visual Self-Review**: Open EVERY exported 1080p PNG from `preview` via `read_file`.
6. **MANDATORY Independent Read-Only Adversarial Reviewer Sign-Off (Structurally Enforced!)**
   - **NO SELF-APPROVAL**: Before rendering, spawn a fresh **read-only adversarial reviewer subagent** (must NOT edit files) that independently audits ALL 4 pillars:
     1. All subtitle cues vs. `narration.json`, `word-timings.json`, and 50ms RMS of the denoised lecture or each dubbed WAV;
     2. Animation triggers (`onAt`) in all acts vs. real spoken frames and the board-action log, including the start, middle and end of pauses (zero premature spoilers);
     3. Fresh 1080p preview PNGs + 3× zoomed English `g.text` sharpness crop across all acts;
     4. `draw.ts` (adaptive 2× text supersampling) & `render_native.mjs` (NVENC `p6 vbr cq 16 spatial-aq` + full cache salt).
   - Fix EVERY blocker returned (`HOLD`) and re-verify with the independent reviewer until it explicitly signs off **`PASS`**.
   - Record its tamper-evident cryptographic sign-off (binds 4 SHA-256 hashes of `acts/`, `narration.json`, `word-timings.json`, `draw.ts`; editing even 1 byte later auto-invalidates sign-off!):
     ```bash
     ./bin/studio signoff <slug> --record --reviewer-session <subagent-conversation-id> --notes "<summary>"
     ./bin/studio signoff <slug>
     ```
7. **Zero-Swap Render 1080p60 MP4 + Offline Bilingual Soft-Mux + Decoded-MP4 QA**
   ```bash
   ./bin/studio render <slug> --workers 1
   ./bin/studio qa <slug>
   ```
   - `render` runs inside Linux `systemd-run --user --scope` (`MemoryMax=4G`, `MemorySwapMax=0`, `CPUWeight=10`, `IOWeight=10`, `--workers 1`) with NVENC `p6 vbr cq 16 spatial-aq` and automatically refuses to start unless `check`, `preview`, AND cryptographic `signoff` all pass!
   - Open the decoded-MP4 QA frames from `studio qa` (plus a 3× English font crop & embedded `mov_text` spot-check) before delivering to the user.
   - For courses, finish the [reading copy and decoded bilingual QA](READING.md) after the master passes. Listen to both tracks across speech, writing pauses and music transitions. Never put the Chinese line into the scene painter.

## 2. True 3B1B v4 Non-Negotiable Visual & Engine Rules (Full spec in `VISUAL_CONSTITUTION.md`)

- **Adaptive 2× Text Supersampling (`core/draw.ts`)**: Never hardcode `TEXT_BAKE_SIZE = 128` (causes 6×–8× downscale aliasing on `16–22px` thin serif labels). Always bake at `~2×` target size (`sc = 0.50` for all even sizes).
- **High-Fidelity Constant-Quality Encoding (`core/render_native.mjs`)**: NVENC `-preset p6 -rc vbr -cq 16 -b:v 0 -maxrate 25M -bufsize 30M -profile:v high -spatial-aq 1` (CPU fallback `libx264 -crf 16`), with `engineSalt` hashing `draw.ts` + `tex.ts` + `paper-texture.ts`.
- **Pure-English Minimalist Canvas**: ZERO Chinese characters anywhere on canvas or inside paper plates.
- **Zero Camera Jitter & Zero PPT Clutter**: Locked 2D camera (`60f static-shimmer = 0`), zero `g.glass()`, zero `bilingualAnchor()`, zero `"Act N"`/`"Next:"` bumpers, zero flowchart `g.rect()` box-slop (`[V4-NO-BOX-SLOP]`, max 4 per act, prefer `0` using `core/visuals.ts` living metaphors!).
- **Zero Overlap & Safe Clearance**: Always use `const [outA, inA] = phaseSwap(t)` for same-spot replacements; keep all marks in `x ∈ [48, 1872]`, `y <= 880` (`y = 890..1080` spotless `#000000`).

## 3. Core API Cheat-Sheet (`import { ... } from '../../../../core'`)

- **Palette**: `PALETTE as P` (`bg, paper, white, axis, gloss, cyan, blue, lightCyan, gold, yellow, green, orange, coral, magenta, pink, purple`); inside `g.paper(...)` ONLY use `PAPER_INK as INK`.
- **Timing (Frame-Locked Only)**: `b.intro(sec)`, `onAt(b, startFrame, durFrames)`, `phaseSwap(t) -> [outA, inA]`, `crossfade(t)`, `ease(u)`, `mix(a, b, u)`, `clamp(u)`.
- **2D & 3D Primitives**: `createAxes2D`, `drawAxes2D`, `drawCurve2D`, `drawGlowDot`, `drawRing`, `safeText`, `g.tex`, `g.line`, `g.bezier`, `g.zoomRibbon`, `makeCam3D`, `drawGrid3D`, `drawAxes3D`, `drawSurface3D`, `drawCurve3D`.
- **3B1B Living Visual Metaphors (`core/visuals.ts`)**: `drawBrace`, `drawCalloutArc`, `drawMagneticPlatter`, `drawPlatterStack`, `drawSignalWave`, `drawChannelStream`, `drawHypercubeR3`, `drawBayesAreaSquare`, `drawBitMosaic`, `drawHistogram`, `drawCodewordConstellation`.
- **300gsm Archival Paper**: `g.paper`, `g.booktabsRule`, `g.watercolor`, `g.inkLine`, `g.inkBezier`.

## 4. Scaling to 45–60 min Multi-Act Lectures

Run Steps 1–3 once as Coordinator (share one locked audio timeline and board-action log across acts; Web TTS import only for approved dubbing), then build `acts/act<k>/` in batches of **at most 3 concurrent workers** (kill each batch immediately upon completion to protect host RAM), run Steps 5–6 (`studio check`, `studio preview`, and **Mandatory Independent Read-Only Adversarial Reviewer** + `studio signoff`), and finish with single-worker `studio render <slug> --workers 1` + `studio qa <slug>`.
