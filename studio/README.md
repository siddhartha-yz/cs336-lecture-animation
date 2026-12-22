# True 3B1B Studio (`studio/`)

**Before any course work, read [the editorial standard](EDITORIAL.md).** This is a personal reader first. Edit and translate the original author’s words lightly; never generate new narration from a summary.

**Recorded lectures default to the [original-audio reading edition](READING.md#原课原声与板书同步).** Lock the continuous recording before animation. Follow speech and actual board work. Keep natural chalk sounds in the denoised recording; never add them. Both the clean master and bilingual viewing copy need two tracks: the recording with music that yields to speech and writing, and the same recording without music.

A self-contained, **agent-agnostic** framework for producing **True 3Blue1Brown v4** mathematical & scientific animations (`1920×1080 @ 60fps`) — engineered so any fresh coding agent (Neon, Claude Code, Codex, Gemini CLI) can reliably reproduce museum-grade visual quality **zero-shot**, without relying on hidden chat history.

## Key Capabilities

- **Zero-Bloat Native Skia Renderer**: Runs directly on `@napi-rs/canvas` + `mathjax-full` + `esbuild` + `ffmpeg` (zero Remotion, zero headless Chromium). Installs in ~5 seconds.
- **True 3B1B v4 Visual Engine (`core/`)**:
  - **Pure-English Minimalist Canvas**: Velvet-black (`#000000`) stage, aligned color-coded `g.tex` steps, living visual metaphors (`core/visuals.ts`, zero flowchart box-slop), and sparse 1–3 word anchors — zero PPT banners or visual clutter.
  - **Adaptive 2× Supersampled Unhinted Text + Latin Modern Roman**: Exact `0.5×` downscale (`pickTextBakeSize`) eliminates thin-serif hairline breakage while keeping sub-pixel motion silky smooth, paired with NVENC `p6 vbr cq 16 spatial-aq` constant-quality encoding.
  - **3D Mathematical Stage (`cinema3d.ts`)**: Orbiting perspective cameras, shaded parametric surfaces, contour slices, and 3D vector/curve rendering.
  - **300gsm Archival Cotton-Paper Plates (`paper-texture.ts` + `PAPER_INK`)**: Tactile cream paper, Prussian/vermilion/emerald fountain-pen inks, soft watercolor washes, and booktabs rules for formal derivations.
  - **Zero-Shimmer Locked Camera**: Settled reading plates and question holds are guaranteed `60-frame static-shimmer = 0`.
- **Hard-Blocking Quality & Independent Review Gates (`./bin/studio check`, `signoff`, GitHub CI)**:
  - Static intake (mandatory explicit 1:1 `segments`, zero `b.t` triggers, zero `g.rect()` box-slop), palette, and v4 guardrails (0 on-screen CJK, 0 camera jitter, 0 clutter).
  - **Acoustic 50ms WAV-RMS Subtitle & Word-Clock Gate** (`check_subtitles_wav.py`): Catches Whisper word-clock collapses and sentence-boundary drift against real audio waveforms (`align_local.py` also auto-heals collapses!).
  - Strict `tsc --noEmit` + strict 60fps single-frame hard-cut continuity check (`>=1` label / `>=2400 px²`).
  - **Full-Film 0.25s `g.tex`/`g.text` Bounding-Box Collision X-Ray** (0 overlaps).
  - **Native Skia Pixel Gate**: Spotless subtitle band (`y = 890..1080`), spotless question countdown zone (`880..1040, 770..885`), and 60-frame static shimmer verification.
  - **Mandatory Preview + Cryptographic Independent Adversarial Review Sign-Off (`intake/review-signoff.json`)**: `./bin/studio render` AND `.github/workflows/studio-strict-gates.yml` refuse to pass unless an independent read-only reviewer subagent audited all 4 pillars and its 4 SHA-256 hashes match the current files on disk.
- **Zero-GCP Pluggable Audio, Natural Breathing Gaps & 1:1 Offline Subtitles (`audio/`)**:
  - `--mode web-export` / `--mode web-import` (with automatic `+0.65s` mid-act / `+1.60s` act / `+1.50s` finale breathing gaps & `-41 dB` L08 sidechain BGM) + local `faster-whisper` (`./bin/studio align`, zero PyTorch, zero GCP).
  - **Explicit 1:1 Offline Bilingual Subtitles**: Maps authored `(en, zh)` segments directly onto exact `0.05s` word indices into `.en/.zh.{srt,vtt,ass}` and lossless `eng` + `zho` `mov_text` tracks with zero cloud API calls.
- **Host-Safe Rendering**: Linux `systemd-run --user --scope` hard memory guard (`MemoryMax=4G`, `MemorySwapMax=0`) + zero-copy `cv.data()` + `--workers 1` default.

## Quick Start

```bash
cd studio
npm ci
```

### 1. Run the Clean-Room Zero-Shot Benchmark
Open a fresh coding-agent session with workspace root set directly to `studio/` and paste the single prompt from [benchmarks/eigenvalues-geometry/PROMPT.md](benchmarks/eigenvalues-geometry/PROMPT.md).

### 2. Adapt a recorded lecture

Use [the continuous recording workflow](AGENTS.md#1-choose-the-clock-before-starting-the-seven-steps). The commands below build a synthetic or dubbed clock. Do not feed a classroom recording to `web-import`: it adds silence and moves board cues.

### 3. Create a separately approved dubbed animation
```bash
# 1. Initialize a project from a grounded primary source
./bin/studio init my-topic --source path/to/source.md --title "My Topic" --acts 1

# 2. Author grounded projects/my-topic/intake/narration.json (with explicit 1:1 segments) & storyboard.md
# 3. Lock 60fps clock, align 0.05s local word-clock & scaffold scenes
./bin/studio clock my-topic --mode web-export    # then web-import (or synthetic for benchmarks)
./bin/studio align my-topic                      # local faster-whisper + 50ms WAV-RMS collapse healer
./bin/studio scaffold my-topic

# 4. Implement frame-locked scenes in projects/my-topic/acts/act1/scenes.ts (read patterns/01..04 first!)
# 5. Run all 6 hard gates, inspect 1080p PNG previews & complete Mandatory Independent Adversarial Review
./bin/studio check my-topic
./bin/studio preview my-topic
./bin/studio signoff my-topic --record --reviewer-session <independent-subagent-id> --notes "4/4 audits PASS"

# 6. Render 1080p60 MP4 + offline EN/ZH soft-muxed subtitles + QA
./bin/studio render my-topic --workers 1
./bin/studio qa my-topic
```

### Voice-only ZIP for Gemini web

After checking the script against the original passages per [EDITORIAL.md](EDITORIAL.md), run
`./bin/studio clock <slug> --mode web-zip` instead of `web-export` if you prefer a single upload.
It checks the bilingual segments and writes `projects/<slug>/audio/web-tts/<slug>-web-audio-pack.zip`
locally. Each run replaces that export. Only the two prompts and verbatim English scene texts are
included. Source verification is editorial, not automatic.

Upload it yourself if appropriate and ask Gemini to follow `GEMINI_TASK_MODE_PROMPT.txt`.
Check the returned filenames and audition the WAVs before placing them in
`projects/<slug>/audio/web-tts/raw/`. Keep BGM separate. Import as above in the **new version**:
`web-import` rebuilds the clock and may run local alignment. Do not import over a locked cut.

## Directory Layout

| Path | Purpose |
| :--- | :--- |
| [AGENTS.md](AGENTS.md) | Single-source 6-step execution protocol for coding agents |
| [SKILL.md](SKILL.md) | Agent skill entry point (`true3b1b-studio`) |
| [VISUAL_CONSTITUTION.md](VISUAL_CONSTITUTION.md) | True 3B1B v4 aesthetic rules & hard bans |
| [bin/studio](bin/studio) | Unified CLI (`init`, `clock`, `scaffold`, `check`, `preview`, `render`, `qa`) |
| `core/` | Purified True 3B1B v4 Skia engine (`draw`, `tex`, `cinema3d`, `paper-texture`, `kit`, `render_native`) |
| `patterns/` | 4 strict-TS-verified golden reference patterns (`01_3d_surface` .. `04_phase_swap_derivation`) |
| `checks/` | Static v4 guardrails + runtime TS / collision X-ray / Skia pixel & shimmer gates |
| `audio/` | Pluggable 60fps word-clock (`synthetic` / Web TTS) & offline EN/ZH soft-muxed subtitles |
| `benchmarks/` | Clean-room zero-shot benchmark (`eigenvalues-geometry`: `source.md`, `PROMPT.md`, `RUBRIC.md`) |
| `projects/` | Local project workspace (gitignored for clean-room reproducibility) |
