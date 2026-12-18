---
name: true3b1b-studio
description: End-to-end True 3Blue1Brown v4 mathematical animation production framework (`1920x1080@60fps`, pure-English geometric canvas, adaptive 2x serif typography, 3D cinema surfaces, 300gsm archival cotton-paper plates, mandatory 1:1 subtitles + 50ms WAV-RMS gate, frame-locked word-clock sync, mandatory independent adversarial review sign-off, and zero-GCP rendering). Activate whenever creating, checking, reviewing, or rendering an educational math/science animation inside `studio/`.
---

# True 3B1B Studio Skill

**Before any course work, read [the editorial standard](EDITORIAL.md).** This is a personal reader first. Edit and translate the original author’s words lightly; never generate new narration from a summary.

For course work follow the [approved reading edition](READING.md): one focal action, cumulative derivations, then Chinese math above verbatim spoken English on a separate burned-in copy. Keep the clean master and its caption tracks.

Follow `AGENTS.md` in this `studio/` directory as the single source of truth.

## Quick 7-Step Zero-Oversight Sequence
1. Read `AGENTS.md`, `VISUAL_CONSTITUTION.md`, and all 4 golden examples in `patterns/` before writing scene code.
2. Initialize project: `./bin/studio init <slug> --source <source.md> --title "<Title>" --acts <N>`
3. Author grounded `projects/<slug>/intake/narration.json` (WITH mandatory explicit 1:1 `segments: [{en, zh}]`) and `storyboard.md` from the original passages indexed in `intake/source.md`, never from a generated synopsis.
4. Lock 60fps clock & 0.05s word-timings BEFORE coding scenes: `./bin/studio clock <slug> --mode web-export` -> `--mode web-import` (or `synthetic` for benchmarks), `./bin/studio align <slug>` (local `faster-whisper` + automatic 50ms WAV-RMS collapse healer), then `./bin/studio scaffold <slug>`.
5. Implement bespoke 3B1B visual storytelling in `projects/<slug>/acts/act<k>/scenes.ts` using frame-locked `onAt(b, exactWordFrame, dur)` (ZERO `b.t`, ZERO `g.rect()` box-slop, ZERO animations ahead of speech).
6. Run `./bin/studio check <slug>` (all 6 hard gates incl. 50ms WAV-RMS + 0 hard cuts + 0 collisions + 0 shimmer) and `./bin/studio preview <slug>`, visually inspect EVERY PNG, then spawn a **Mandatory Independent Read-Only Adversarial Reviewer Subagent** across all 4 audit pillars and record its PASS sign-off via `./bin/studio signoff <slug> --record --reviewer-session <id> --notes "..."`.
7. Render & verify: `./bin/studio render <slug> --workers 1` and `./bin/studio qa <slug>`, inspecting decoded-MP4 QA frames (incl. 3× font crop & embedded subtitles) before reporting done.
