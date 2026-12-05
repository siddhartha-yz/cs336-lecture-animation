# L16 Gold Act 7 Review — R1 (`feat/l16-gold-act7 @ f143d0a`)

- **Verdict**: **REQUEST_CHANGES** (2 minor 1-line 0-Codex visual collisions; all gates, audio, Q-Hold, and other 10 scenes are spotless!)
- **Branch / Commit**: `feat/l16-gold-act7 @ f143d0a`
- **Render**: `local/renders/l16/l16-40m-act7-bgm.mp4` (`1920x1080 @ 60fps`, `24,738f / 412.300s`, `start_time=0.000000`, `AV Δ 12.00ms`, `25.80 MB`, `-16.8 LUFS / LRA 4.2 LU / True Peak -2.7 dBFS`)

## Gate Summary (All Green)
- `check_palette.py`: PASS
- `12/12` exact sync vs `intake/l16/voice-manifest.json`: PASS (`24,738f`, `0` mismatches, `0` space bugs, `0` 断词, `tail_gap=0`)
- `.paper()`: `0`; `Math.floor(cursor)`: `1` (piecewise-linear interpolation index `verification.ts:49`); `#345`: `0` (99 strings)
- `s07` Q-Hold (`what_does_the_switch_select`): `07_PREHOLD` 0 premature ring, `07_HOLD` centered gold ring + complete frozen question, `aud_03_q_hold.mp3` clean boundary, measured headroom **`20.4 dB`** (`-19.2 dB` speech vs `-39.6 dB` bed); all 4 MP3s spotless.

## Blocking Visual Defects (2 Quick 1-Line 0-Codex Fixes)

### 1. [BLOCKING · VISUAL] `s01` (`training.ts:21,24`) — Green PR Retrieval Wire Cuts Vertically Through `仓`
- **Observed**: `wire(g,[[356,712],[540,712],[540,648],[633,648],[633,548]],...)` runs straight up at `x=633` through the character `仓` of `anchor(g,'仓库串联 · ~600B Repo Tokens',865,605,38)`.
- **Fix (1 line)**: Route the vertical leg left of the anchor (e.g. `[[356,712],[490,712],[490,548]]`), keeping `>= 80px` clearance from `仓库串联`.
- `Screenshot: /home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l16_act7_r1_defect_s01_pr_wire_text.png | s01 green PR retrieval wire cutting straight through character 仓`

### 2. [BLOCKING · VISUAL] `s07` (`switch.ts:11,21-38`) — Early-Scene Text/Stack Overlap Between `RLVR 更平滑` and `API 分流至 2 套后端`
- **Observed**: In the first half of `s07` (`07a`, before `lift` rises), the 3 recap cards sit at `cardY=324, cardH=124` (`y=262..386`), while the bottom diagram is already rendered at `show=mix(.25,1,lift)` (`alpha=0.25`), causing `API 分流至 2 套后端` (`y ≈ 307`) and the two purple model stacks to collide directly on top of the `RLVR 更平滑` green card & text.
- **Fix (1 line)**: Fade the bottom diagram in smoothly only after the recap cards clear (`const show = Math.max(0, (lift - 0.35) / 0.65)` and pass `0` base alpha to `wire()` calls on lines 30–32, OR keep `cardY` above `y=260` from frame 0).
- `Screenshot: /home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l16_act7_r1_defect_s07_cards_overlap.png | s07 early-scene overlap of API 分流至 2 套后端 and purple stacks onto RLVR 更平滑 card`

## Clean Scenes Verified (`02`–`06`, `08`–`12`, `07_PREHOLD/HOLD`, `99_end`, `4/4` MP3s)
- All other 10 scenes and all 4 audio clips are museum-grade spotless (`Recorded Agent Traces`, `4 Domain Experts`, `~800K SWE Instances`, `Coder-Next Fig. 7 84.6 vs 75.1`, `Table 3 70.6%/71.1%/71.3%`, `Control in Prompt`, `SFT Bridge`, `Parallel vs Joint Loop`, `Long-CoT vs Long-Context Venn`, and `Qwen3 Practical 2-Bucket Split` finale).
