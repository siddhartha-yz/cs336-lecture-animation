---
name: true3b1b-studio
description: End-to-end True 3Blue1Brown v4 mathematical animation production framework (`1920x1080@60fps`, pure-English geometric canvas, 3D cinema surfaces, 300gsm archival cotton-paper plates, hard collision/shimmer gates, and zero-cost offline bilingual soft-muxed subtitles). Activate whenever creating, checking, previewing, or rendering an educational math/science animation inside `studio/`.
---

# True 3B1B Studio Skill

Follow `AGENTS.md` in this `studio/` directory as the single source of truth.

## Quick Execution Sequence
1. Read `AGENTS.md`, `VISUAL_CONSTITUTION.md`, and all 4 golden examples in `patterns/` before writing scene code.
2. Initialize project: `./bin/studio init <slug> --source <source.md> --title "<Title>" --acts <N>`
3. Author grounded `projects/<slug>/intake/narration.json` and `storyboard.md` strictly from `intake/source.md`.
4. Build 60fps clock & scaffold: `./bin/studio clock <slug> --mode synthetic` (or `web-export` / `web-import`), then `./bin/studio scaffold <slug>`.
5. Implement bespoke 3B1B visual storytelling in `projects/<slug>/acts/act<k>/scenes.ts` synced to `intake/word-timings.json`.
6. Run `./bin/studio check <slug>` until 0 errors, run `./bin/studio preview <slug>`, visually inspect EVERY exported PNG, and polish any visual flaws.
7. Render & verify: `./bin/studio render <slug> --workers 1` and `./bin/studio qa <slug>`, inspecting the final MP4 QA frames before reporting done.
