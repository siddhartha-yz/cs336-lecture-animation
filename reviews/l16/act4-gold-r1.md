# L16 Gold Act 4 Review — R1 (`feat/l16-gold-act4 @ 2dba6f7`)

- **Verdict**: **REQUEST_CHANGES** (3 Blocking defects: 2 real-pixel visual collisions + 1 critical real-ear Pause-DP audio boundary split at the `s11 → s12` 3.0s Q-Hold!)
- **Branch / Commit**: `feat/l16-gold-act4 @ 2dba6f7`
- **Render**: `local/renders/l16/act4.mp4` (`1920x1080 @ 60fps`, `23,338f / 388.967s`, `AV Δ 17.67ms`, `23.43 MB`, `-16.8 LUFS / LRA 3.9 LU / True Peak -2.7 dBFS`)

## Automated Gate Summary (All Passed — Showing Why Real-Pixel + Real-Ear Audit Matters)
- `check_palette.py`: PASS
- `12/12` clock sync vs current `voice-manifest.json`: PASS (`23,338f`, `0` mismatches, `0` space bugs)
- `.paper()`: `0`; `Math.floor`: `1` (allowed tree parent index `search.ts:29`); `#345`: `0` (89 strings)
- `s11` Q-Hold visual frames (`11_PREHOLD` / `11_HOLD`): visually clean (0 premature ring, centered gold ring + complete frozen question), measured hold headroom `30.4 dB`

## Blocking Defects

### 1. [BLOCKING · AUDIO] Pause-DP Split Chopped `s11` Question Mid-Sentence Across the 3.0s Hold (`s11 → s12`)
- **What we heard in `aud_03_q_hold.mp3` and verified in source WAVs**:
  - `local/voice/l16/cues/which_lengths_drive_the_mean.wav` (`1538f / 25.633s`, `trail_sil=0.00s`) cuts off early at `"...which group actually drives the steadily rising mean response length"`.
  - The 3.0s silent gold thinking ring plays right in the middle of the question.
  - `local/voice/l16/cues/split_correct_from_incorrect.wav` (`1789f / 29.817s`, `lead_sil=0.00s`) then starts **after** the hold with **`"seen in GRPO training curves? That question nails how to read RL plots rigorously."`**
- **Exact Root Cause & Zero-TTS Fix** (`local/voice/l16/acts/act4.wav` has the intact audio):
  - Current split in `act4.wav`: `356.150s` (`s11=1538f`, `s12=1789f`).
  - True sentence-ending silence in `act4.wav`: `357.976s..358.714s` (`0.738s` silence, midpoint **`358.350s`**, delta **`+2.200s / +132f`** → `s11=1670f`, `s12=1657f`, sum unchanged `3327f`).
  - Re-slice `which_lengths_drive_the_mean.wav` & `split_correct_from_incorrect.wav` from `act4.wav` at `358.350s`, update `voice-manifest.json` + `word-timings.json` + `act4/cut.json` captions/frames for `s11`/`s12`, and re-render Act 4.
- **Proactive Heads-Up for L16 Act 5 (`s11 → s12`)**:
  - Full 48-cue boundary scan of L16 Acts 4–7 found **one and only one** other mid-sentence Pause-DP split: `Act5 s11 equivalence_is_not_string_matching` (`1548f`, `trail_sil=0.00s`) cuts off `"fooling strict regex checkers."` into `Act5 s12 a_model_inside_the_verifier` (`2304f`, `lead_sil=0.00s`, true silence `1.860s..2.739s` into `s12`, midpoint delta **`+2.300s / +138f`** → `340.700s` in `act5.wav`, `s11=1686f`, `s12=2166f`). All other 46 boundaries in Acts 4–7 have clean silence margins.

### 2. [BLOCKING · VISUAL] `s06` (`the_base_can_already_reconsider`) — Horizontal Stream Wire Strikes Straight Through `Wait` Text
- **File**: `lectures/l16/src/acts/act4/evidence.ts:82`
- **Observed**: `g.line([999,stream,1648,stream],P.gloss,2);` (`y=443`) runs continuously through the translucent green `Wait` box (`[1261,410,109,65]`) and cuts directly through the middle of the word `Wait` (`text(g,'Wait',1316,443,27,P.green)`).
- **Fix (2-line split, 0 Codex)**: Break the horizontal wire at the box edges: `[999, stream, 1261, stream]` and `[1370, stream, 1648, stream]`.
- `Screenshot: /home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l16_act4_r1_defect_s06_wait_strike.png | s06 horizontal stream wire striking straight through the text Wait`

### 3. [BLOCKING · VISUAL] `s01` (`what_made_r_one_reproducible`) — Blue Housing Lid Bar Cuts Across Top Teeth of `r=75` Cyan Gear
- **File**: `lectures/l16/src/acts/act4/recipe.ts:26-30`
- **Observed**: The `r=75` cyan gear centered at `(1050, 492)` reaches `y ≈ 404` at its top teeth, while the lid bar (`y = 430 - 28*open` = `402` even when fully lifted, and `430` at rest) slices directly across the top teeth of the rotating gear.
- **Fix (0 Codex)**: Keep `>= 18px` clearance between the lid bar, gear top teeth, and the `可复现配方 · Reproducible GRPO` anchor (`y=366`)—e.g. lower gear center slightly / scale radii to `66/50/38` and raise lifted lid cleanly above the gear teeth.
- `Screenshot: /home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l16_act4_r1_defect_s01_gear_lid.png | s01 cyan housing lid bar cutting across top teeth of large rotating cyan gear`

## Clean Scenes Verified (`02`–`05`, `07`–`12` visual)
- All other 10 scenes (`s02` outcome reward, `s03` two rules on V3-Base, `s04` Table 2 pass@1 vs cons@64, `s05` Fig 3 + Table 3 Wait proof, `s07` 4-stage R1 + s1 1,000, `s08` 800K back to V3-Base 79.8% vs 79.2%, `s09` 800K distillation 72.6%/70.0%, `s10` PRM vs MCTS, `s11` visual Q-Hold, `s12` R1-Zero Fig 3 vs Dr. GRPO Fig 6) are visually spotless.
