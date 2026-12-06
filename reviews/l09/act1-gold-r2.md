# L09 Act 1 Gold Benchmark Review (R1 → R2 APPROVED)

- **Branch / Commits**: `feat/l09-act1-gold` (`76a90dd` R1 → `dbdf470` R2)
- **Video**: `local/tmp/l09-act1-gold/l09-40m-act1-bgm.mp4` (`25.32 MB`, 1080p60, `21,353f / 355.883s`)
- **Google Drive**: `CS336-Renders/l09-act1-gold-r2-bgm.mp4` (`https://drive.google.com/file/d/1IQ-MPVSNlXgKZjFweee-bzHs7RW6Ixyh/view`)
- **Benchmark**: Direct side-by-side against `local/renders/l08/l08-40m-full-bgm.mp4` (L08 Act 1)
- **Verdict**: **APPROVED (0 Blocking, 0 Warnings, 12/12 Scenes L08-Grade PASS)**

## 1. Audio, BGM & Container Metrics (L08-Parity)
- **Voice**: Continuous 1-shot `gemini-3.8-flash-tts` (`Orus`, 48kHz, `-16.6 LUFS / LRA 3.9 LU`) cut at natural acoustic valleys (`0.61–1.31s`). Real-ear A/B vs L08 (`0–25s`, `125–147s`, `s03`, `s04`, `s08`, `s10`, `s11` hold): indistinguishable natural lecturer flow and breathing.
- **BGM (PR #184 Restraint Gate)**: Whisper-quiet plucked felt piano (`-14.3 LUFS / LRA 7.3 LU` raw → `-16.6 LUFS / LRA 4.0 LU` final mix); zero bowed cello, zero competing melody, zero pumping. `s11` hold headroom: **20.2 dB** (`-19.5 dB` voice+BGM vs `-39.7 dB` pure BGM).
- **Container & Clock**: `1920x1080 @ 60fps`, `21,353f` (`21,173f` voice + `180f` `s11` hold = 100% match to `voice-manifest.json`), `start_time=0.000000`, **AV Δ `0.33 ms`**.
- **Intra-Scene Caption Sync (R2)**: `0` sentence-boundary acoustic-pause deviations `> 0.20s` across all 12/12 scenes; `0` leading/trailing spaces; `0` premature `0f` starts (`first_cap` `5f–53f`); `tail_gap = 0f`.

## 2. R1 → R2 Blocking Fixes Verified Pixel-by-Pixel
1. **Caption Sync (`cut.json`, `s10/s05/s06` + stray spaces)**:
   - `s10 hestness_speed_accuracy`: Fixed all 3 late breaks (`+0.62s`, `+0.65s`, `+1.34s` caused by sparse 25-word `word-timings.json` skipping sentence-initial words `Long/They/Better`) to `f=530 (8.83s)`, `f=1032 (17.20s)`, `f=1369 (22.82s)`.
   - `s05` (`651→634`) & `s06` (`975→960`) tightened inside `<= 0.20s`; merged `s01 cap[7..8]` and `s10 cap[0..1]` to remove stray spaces with 0 wrapping.
2. **`s05` Formula Hat Collision (`learning.ts:92`)**: Replaced misaligned combining circumflex `\u0302` (`ε(̂ĥ)`) with explicit centered vector `^` above second `ε` (`ε(ĥ) ≤ ε̂(ĥ) + 2 √(log(2k/δ)/m)`). Verified crisp & zero collision in R2 PNG.
3. **`s06` Box Overflow (`learning.ts:190,198`)**: Adjusted label size (`29→25`) and widened maroon gap box (`+16px` to `x=790`, `79px` clear of vertical slider). `最坏情况天花板 · Worst-Case Ceiling` sits cleanly inside box in R2 PNG.
4. **`s09` Continuity Polish (`language.ts:76,125`)**: Unified right BLEU label `EN → DE` → `EN → FR` matching left French corpus card, and advanced `Pow4` fade-in by 18f so both `Pow3` & `Pow4` are crisp when spoken.

## 3. 12/12 Scene-by-Scene Visual Verification
- `s01–s04`: Top 3-lecture glass bar + `10,000 B200` grid timed to speech; 5-slider Transformer + budget wall; small-scale extrapolation horizon (`s04` audio verified by ear).
- `s05–s07`: Finite hypothesis class + fixed `ε̂(ĥ)` bound; fixed ceiling-vs-forecast maroon caliper; Bell Labs 1993 subsample extrapolation (`e(n) = e∞ + a · n⁻ᵅ`).
- `s08–s10`: Banko & Brill 2001 `"I would rather go [ ___ ] stay"` + `then/than` bars + 4 bright curves; Kolachina 2012 `EN → FR` + `Pow3`/`Pow4`; Hestness 2017 3 domains + smooth loss vs emergence.
- `s11–s12`: `s11` `PREHOLD` 0 ring / `HOLD` centered 3.0s golden countdown ring + complete question subtitle (`?`/`？` exclusive to `s11`); `s12` theory rates + physics limits cleanly bridging into Act 2.
