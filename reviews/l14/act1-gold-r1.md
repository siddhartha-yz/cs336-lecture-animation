# L14 Gold Act 1 Review (Round 1 — REQUEST_CHANGES, 1-line 0-Codex coordinate fix)

- **Branch / Commit**: `feat/l14-gold-act1` @ `2bd1c61` (board `#366`, first `#345/#346/#357` offline `high`-effort act!)
- **Render Master**: `local/renders/l14/l14-40m-act1-bgm.mp4` (`25.91 MB`, 1080p60, `25,174f / 419.567s`, `start_time=0.000000`, `AV Δ 25.67ms`, `-16.8 LUFS / LRA 3.0 LU / Peak -2.7 dBFS`, `s03` hold headroom `21.7 dB`)
- **Verdict**: **REQUEST_CHANGES** (1 Blocking layout overlap; 1-line 0-Codex fix)

## 1. Passing Checks
- `check_palette`: PASS; `.paper()=1` (`scoring.ts:9` `s10` warm parchment); `Math.round/floor/ceil=0`; `#345` Chinese-spelled numeral scan across all 37 Chinese anchors: **0 violations** (`步骤 1/2`, `约 100T`, `< 10%`, `大于 1`, `5 段数据管道`, `5-Gram / 3-Gram`), 0 truncated characters.
- Clock/subtitles: `frame_mismatches=0`, `space_bugs=0`, `q_bugs=0`, `0 断词`, `pause_flags=0`.
- Audio: 4/4 MP3s verified by real ear — crystal clear, smooth BGM, `21.7 dB` hold headroom.
- Visuals: 11/12 scenes (27/29 PNGs) are museum-grade (including `s03` `nested_table` 0-pretrigger question hold, `s07` pixel-grid PDF layout, `s10` `y = softmax(U(W(x).mean(dim=0)))` warm parchment + `524,288` vs `132,096` factorization, `s11` DSIR `p/q`, `s12` compute scale).

## 2. Blocking Defect (`[Blocking]`)
- **`s04 lossy_order` (`lectures/l14/src/acts/act1/web-pages.ts:141`)**: Centered label `极速规则解析 · Fast Rule-Based Parsing` at `(938, 677, size=31)` extends into `x ~ 1188..1225`, directly overlapping the left border and waveform inside the red `Billions of pages` box (`04a_lossy_order.png` / `04b_lossy_order.png`).
  - **Fix (1-line, 0 Codex)**: Move `label(g,'极速规则解析 · Fast Rule-Based Parsing', ...)` down to clear space below the red box (`y=775` centered at `x=960`) or shift left (`x=650, y=677` or `size=27`) with `>= 24px` clearance from the red box border, re-render Act 1, and resend for R2 spot-check.
  - Defect screenshot: `/home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l14_act1_r1_defect_s04_overlap.png`
