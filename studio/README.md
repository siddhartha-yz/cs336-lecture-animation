# True 3B1B Studio (`studio/`)

A self-contained, **agent-agnostic** framework for producing **True 3Blue1Brown v4** mathematical & scientific animations (`1920×1080 @ 60fps`) — engineered so any fresh coding agent (Neon, Claude Code, Codex, Gemini CLI) can reliably reproduce museum-grade visual quality **zero-shot**, without relying on hidden chat history.

## Key Capabilities

- **Zero-Bloat Native Skia Renderer**: Runs directly on `@napi-rs/canvas` + `mathjax-full` + `esbuild` + `ffmpeg` (zero Remotion, zero headless Chromium). Installs in ~5 seconds.
- **True 3B1B v4 Visual Engine (`core/`)**:
  - **Pure-English Minimalist Canvas**: Velvet-black (`#000000`) stage, single color-coded `g.tex` equations, and sparse 1–3 word anchors — zero PPT banners or visual clutter.
  - **4× Supersampled Unhinted Text + Latin Modern Roman**: Smooth sub-pixel motion without Skia hinting snap.
  - **3D Mathematical Stage (`cinema3d.ts`)**: Orbiting perspective cameras, shaded parametric surfaces, contour slices, and 3D vector/curve rendering.
  - **300gsm Archival Cotton-Paper Plates (`paper-texture.ts` + `PAPER_INK`)**: Tactile cream paper, Prussian/vermilion/emerald fountain-pen inks, soft watercolor washes, and booktabs rules for formal derivations.
  - **Zero-Shimmer Locked Camera**: Settled reading plates and question holds are guaranteed `60-frame static-shimmer = 0`.
- **Hard-Blocking Quality Gates (`./bin/studio check`)**:
  - Static intake, palette, and v4 guardrails (0 on-screen CJK, 0 camera jitter, 0 clutter).
  - Strict `tsc --noEmit` + 60fps hard-cut continuity check.
  - **Full-Film 0.25s `g.tex`/`g.text` Bounding-Box Collision X-Ray** (0 overlaps).
  - **Native Skia Pixel Gate**: Spotless subtitle band (`y = 892..1080`), spotless question countdown zone (`880..1040, 770..885`), and 60-frame static shimmer verification.
  - **Mandatory Preview-Before-Render**: `./bin/studio render` refuses to execute unless `./bin/studio check` passes and `./bin/studio preview` was run after the latest scene edit.
- **Pluggable Audio & Zero-Cloud Offline Subtitles (`audio/`)**:
  - `--mode synthetic`: Deterministic 155 wpm 60fps word-clock + silent tracks (¥0, ideal for benchmarks and pure-visual iteration).
  - `--mode web-export` / `--mode web-import`: Export clean speech blocks for web TTS (e.g., Google AI Studio Speech) and import WAVs + optional `bgm.wav` into an exact 60fps clock.
  - **Offline Bilingual Subtitles**: Generates `.en/.zh.{srt,vtt,ass}` and losslessly soft-muxes `eng` + `zho` `mov_text` tracks with zero cloud API calls.
- **Host-Safe Rendering**: Linux `systemd-run --user --scope` hard memory guard (`MemoryMax=4G`, `MemorySwapMax=0`) + zero-copy `cv.data()` + `--workers 1` default.

## Quick Start

```bash
cd studio
npm ci
```

### 1. Run the Clean-Room Zero-Shot Benchmark
Open a fresh coding-agent session with workspace root set directly to `studio/` and paste the single prompt from [benchmarks/eigenvalues-geometry/PROMPT.md](benchmarks/eigenvalues-geometry/PROMPT.md).

### 2. Create Your Own Animation
```bash
# 1. Initialize a project from a grounded primary source
./bin/studio init my-topic --source path/to/source.md --title "My Topic" --acts 1

# 2. Author grounded projects/my-topic/intake/narration.json & storyboard.md
# 3. Lock 60fps clock & scaffold scenes
./bin/studio clock my-topic --mode synthetic   # or web-export / web-import
./bin/studio scaffold my-topic

# 4. Implement scenes in projects/my-topic/acts/act1/scenes.ts (read patterns/01..04 first!)
# 5. Run all hard gates & inspect 1080p PNG previews
./bin/studio check my-topic
./bin/studio preview my-topic

# 6. Render 1080p60 MP4 + offline EN/ZH soft-muxed subtitles + QA
./bin/studio render my-topic --workers 1
./bin/studio qa my-topic
```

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
