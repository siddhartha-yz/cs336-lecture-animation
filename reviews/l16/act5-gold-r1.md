# L16 Gold Act 5 Review — R1 (`feat/l16-gold-act5 @ 62fb70d`)

- **Verdict**: **REQUEST_CHANGES** (4 Blocking defects: 1 audio boundary split `#449/#450` + 3 real-pixel visual collisions — all 0-Codex fixes that can land together in R2!)
- **Branch / Commit**: `feat/l16-gold-act5 @ 62fb70d`
- **Render**: `local/renders/l16/l16-40m-act5-bgm.mp4` (`1920x1080 @ 60fps`, `22,788f / 379.80s`, `AV Δ 24.00ms`, `-16.8 LUFS / LRA 3.2 LU`)

## Gate Summary
- `check_palette.py`: PASS
- `.paper()`: `1` (`objective.ts:17`, `s04` Kimi k1.5 §2.3.2 Eq. 2, spaced `~12m` from Act 3 `s06`)
- `Math.round/floor/ceil`: `0`; `#345`: `0`
- `s07` Q-Hold (`geometry_without_a_second_chance`): visually clean (`07_PREHOLD` 0 ring, `07_HOLD` centered gold ring + frozen question) and `aud_03_q_hold.mp3` has clean hold boundary (`"...discover a correct proof?"` → 3.0s hold → `"No, it gets locked..."`).

## Blocking Defects

### 1. [BLOCKING · AUDIO — `#449/#450`] `s11 → s12` Pause-DP Mid-Sentence Split
- `equivalence_is_not_string_matching.wav` (`1548f`) chops off `"fooling strict regex checkers."` into the start of `a_model_inside_the_verifier.wav` (`2304f`).
- **Fix (authorized in `#450`, 0 TTS / 0 Codex)**: Re-slice `s11`/`s12` from `local/voice/l16/acts/act5.wav` at `340.700s` (`+2.300s / +138f` → `s11=1686f`, `s12=2166f`, total unchanged `3852f`), update `voice-manifest.json` + `word-timings.json` + `act5/cut.json`.

### 2. [BLOCKING · VISUAL] `s02` (`curation.ts:40,50`) — Downward Arrow Cuts Through `8 次直接作答`
- Arrow `g.line([1180,339,1180,388],...)` runs vertically right through centered text `ink(g,'8 次直接作答',1183,369,22,...)`.
- **Fix**: Offset `8 次直接作答` cleanly to the right of `x=1180` (`>= 18px` clearance).
- `Screenshot: /home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l16_act5_r1_defect_s02_arrow_text.png | s02 downward cyan arrow slicing through 8 次直接作答`

### 3. [BLOCKING · VISUAL] `s08` (`length.ts:74,76`) — Vertical Dashed Midpoint Line Cuts Through `区间中点，非样本均值`
- Dashed vertical axis `g.line([m,285,m,692],...)` passes directly through centered text `ink(g,'区间中点，非样本均值',m,641,21,...)`.
- **Fix**: Shift label cleanly off `x=m` (or break the dashed line across `y=620..662`) for `>= 18px` clearance.
- `Screenshot: /home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l16_act5_r1_defect_s08_dashed_line_text.png | s08 vertical dashed midpoint line slicing through 区间中点，非样本均值`

### 4. [BLOCKING · VISUAL] `s10` (`verifier.ts`) — 4 Green Squares Overlap Bottom Border of `参考提交 3`
- The 4 green squares on the return rail sit directly on top of the bottom border of the `参考提交 3` box.
- **Fix**: Lower the green return rail and 4 green squares by `~36–44px` so there is `>= 18px` clearance below `参考提交 3`.
- `Screenshot: /home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l16_act5_r1_defect_s10_squares_overlap.png | s10 four green squares overlapping bottom border of 参考提交 3`

## Clean Scenes Verified (`01`, `03`–`07`, `09`, `11`–`12` visual)
- All other 9 scenes (`s01` R1 & Kimi k1.5 towers, `s03` two-sided pruning, `s04` warm paper Eq. 2, `s05` Eq. 3, `s06` $200/month balance scale, `s07` geometry collapse Q-Hold, `s09` curriculum dial & `s_i` table, `s11` `a²-4=(a+2)(a-2)`, `s12` CoT judge verifier) are visually spotless.
