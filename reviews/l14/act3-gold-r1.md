# L14 Gold Act 3 · R1 Multimodal Review (REQUEST_CHANGES)

- **Branch / Commit**: `feat/l14-gold-act3` @ `8b0b240`
- **Artifact**: `local/renders/l14/l14-40m-act3-bgm.mp4` (`24.24 MB`, `23,933f / 398.883s`)
- **Verdict**: **REQUEST_CHANGES** (2 Blocking visual coordinate defects + 1 Non-blocking polish; zero-Codex 5-line coordinate tweak!)

## 1. Static, Container, Audio & Sync Gates (ALL PASS)
- **Static**: `check_palette` PASS, `.paper() = 0`, `Math.round/floor` 2 benign counter/grid hits (`copies.ts:74`, `probability.ts:48`), **`#345` Chinese-spelled numeral scan = 0**, `frame_mismatches = 0`, `space_bugs = 0`, `q_bugs = 0`, `0 断词`.
- **Container & Loudness**: `1920x1080 @ 60fps`, `23,933f / 398.883s`, `start_time=0.000000`, **AV Δ `14.33ms`**, **`-16.8 LUFS`**, LRA `3.4 LU`, Peak `-2.7 dBFS`.
- **Question Hold (`s08 seen_before`)**: `PREHOLD` 0 ring, `HOLD` centered gold ring + full frozen question subtitle `又为此主动接受了哪一种单边误差？`, audio hold headroom **`20.3 dB`** (`>= 18 dB`).
- **Real-Ear Listen (`4/4` MP3s)**: `0–25s`, `125–150s`, `s08` question+hold, and closing `25s` all crystal-clear narration + smooth BGM, zero clipping, zero drift.

## 2. Visual Audit (`27/27` PNGs Across All `12/12` Scenes)
10/12 scenes (`s01`, `s03`, `s04`, `s05`, `s06`, `s07`, `s09`, `s10`, `s11`, `s12`) are clean and 3B1B-grade (`s09` 8-bit Bloom Filter, `s10/s11` optimal $k^*$ curves, `s12` C4 3-sentence continuity scar all look fantastic).

### [Blocking 1] `s02 shared_passage` — 3-Way Bottom Anchor Collision (`copies.ts:57-59`)
- **Evidence**: `l14_act3_r1_defect_s02_overlap.png`
- **Symptom**: All 3 bottom anchors sit on the same row `y=690` (`x=463 / 960 / 1457`, sizes `26/25/26`):
  - Center `1 个逗号破坏相等 · A Comma Breaks Equality` **directly overlaps** right `模板换国名 · Ad Templates Swap Entities` (`Equalit模板换国名`)!
  - Left `跨页复用 · Shared Licenses & Footers` & center `1 个逗号破坏相等` gap is `< 6px`.
- **Exact Zero-Codex Fix** (`lectures/l14/src/acts/act3/copies.ts:57-59`):
  - Reduce font size `26/25/26 → 22` and widen outer column centers slightly (`463 → 395`, `1457 → 1525`), OR split each of the 3 column anchors into two short lines (`zh` at `y=674`, `en` at `y=708`, font `23`), guaranteeing `>= 40px` horizontal clearance between all 3 columns!

### [Blocking 2] `s08 seen_before` — Bottom Anchor Tight Run-On Gap `< 10px` (`membership.ts:67-69`)
- **Evidence**: `l14_act3_r1_defect_s08_anchor_gap.png`
- **Symptom**: On `y=748` (`size=28`), center `定长共享位表 · Tiny Shared Bit Array` (`x=967`) and right `单边误差？ · What One-Sided Tradeoff?` (`x=1482`) are only ~8px apart, visually merging into `Tiny Shared Bit Array 单边误差？`.
- **Exact Zero-Codex Fix** (`lectures/l14/src/acts/act3/membership.ts:67-69`):
  - Reduce font size `28 → 23` and spread x-centers `438 / 967 / 1482 → 390 / 950 / 1530` (or shorten right anchor to `单边误差 · One-Sided Tradeoff?`), ensuring `>= 36px` clearance between all 3 anchors (and staying well clear of the centered gold countdown ring below!).

### [Non-blocking Polish] `s04 reuse_and_leakage` (`decisions.ts:15`)
- At `y=733, size=28`, `Curb Verbatim Recall` and `清除评测题` are slightly snug (`~14px`). Since we are re-rendering Act 3 anyway, bumping `decisions.ts:15` size `28 → 25` (or widening `centers` from `[465, 960, 1455]` to `[430, 960, 1490]` for the bottom anchor only) will give comfortable `>= 35px` clearance.

## 3. Defect Evidence
- `Screenshot: /home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l14_act3_r1_defect_s02_overlap.png | L14 Act 3 R1 [Blocking 1] s02 copies.ts:57-59 3-way horizontal overlap (Equalit模板换国名)`
- `Screenshot: /home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l14_act3_r1_defect_s08_anchor_gap.png | L14 Act 3 R1 [Blocking 2] s08 membership.ts:67-69 Tiny Shared Bit Array vs 单边误差？ <10px gap`
