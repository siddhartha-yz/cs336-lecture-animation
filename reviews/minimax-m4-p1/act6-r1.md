# MiniMax-M4 Part 1 (`minimax-m4-p1`) — Act 6 Review (R1 · APPROVED)

- **GitHub Issue**: `#196` (`feat/minimax-m4-p1-act6` @ `3ac2ae3`)
- **Artifact**: `local/renders/minimax-m4-p1/minimax-m4-p1-40m-act6-bgm.mp4` (`bgm-act6.mp3`)
- **Verdict**: **APPROVED (0 Blocking, 0 Warnings)**

## 1. Deterministic Gates & Technical Specs
- `npm run typecheck`: **PASS**
- `node scripts/lint-visuals.mjs --act 6`: **PASS** (`0 errors`, 16+1 palette)
- `node scripts/check-40m-act.mjs 6`: **PASS** (`12 scenes`, `27,098 frames`, `0 unexpected hard cuts`, `tail_gap=0`)
- `python3 pipeline/check_palette.py lectures/minimax-m4-p1`: **PASS**
- `python3 pipeline/check_guardrails.py --strict-sub-coverage --strict-gold lectures/minimax-m4-p1`: **0 Act 6 hits**
- Code audit (`src/acts/act6/`): exact `1` `.paper()` (`crossover.ts:21`, `#70/s10` Fig 12 warm paper card), `0` `\u0302`, `0` `Math.round/floor/ceil`, `0` hardcoded hex, `12/12` `sub` 1:1 exact match, `0` edge spaces.
- `ffprobe`: `1920x1080 @ 60fps`, `27,098 frames` (`451.633s`), `start_time=0.000000`, `AV Δ = 28.3ms`.
- `ebur128`: `I = -16.8 LUFS`, `LRA = 3.6 LU`, `True Peak = -2.3 dBFS`.

## 2. Multimodal Pixel Audit (29 Real Rendered PNGs)
- Inspected all 29 extracted frames across Scenes `#61–#72` (`s01–s12`), including `00_s01_open`, mid/late frames of all 12 scenes, and `s09` `PREHOLD_m30/m2` + `HOLD_p15/p90/p170`.
- **Visual quality**: Crisp 3B1B architecture across domestic supernodes (`Zhenwu M890 / Ascend 950DT`), speculative online Softmax, 2-layer lookahead indexer + fused TP QK/O GEMMs, Fig 11 `MFlashKV` hot/cold tiering + protected HBM slots + async SSD timeline, Eq 19 FFN arithmetic intensity (`n½`), Eq 20 AFD disaggregation, `s09` EP8/EP16/EP32 question, Fig 12 warm paper card (`#70/s10`) collapsing EP8/EP16/EP32 curves onto one per-expert curve, cross-micro-batch shared-expert fusion, and the TDP power-wall bridge into Act 7.
- **Question scene (`s09` / `#69`)**: Zero premature ring in `PREHOLD_m30/m2`; crisp `#FFD43B` countdown ring at `(960, 831)` across `HOLD_p15/p90/p170` with generous vertical clearance below `EP16`.
- **0 visual collisions, 0 arrow/line crossings, 0 caption wraps.**

## 3. Real-Ear Audio Audit (4 Extracted MP3s)
- `audio_1_opening.mp3`: Clean Orus narration and gentle warm BGM (`bgm-act6.mp3`).
- `audio_2_q_hold_reveal.mp3`: Question ends cleanly (`"...halve FFN time yet again?"`), exact `3.0s` silent thinking pause with gentle BGM, clean reveal (`"Figure 12, our third and final literature slice..."`); zero `#449` clipping.
- `audio_3_s06_to_s07_seam.mp3`: Clean seam from `s06` to `s07`, zero pops/clicks.
- `audio_4_ending.mp3`: Clean bridge into Act 7 (`136-kernel Fast MegaEngine` & `24k→1M`), smooth tail.
