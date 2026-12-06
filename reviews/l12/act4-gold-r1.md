# L12 Gold · Act 4 Review (R1) — APPROVED

- **Branch / Commit**: `feat/l12-gold-act4` @ `9435b73` (Board `#329`)
- **Video**: `local/renders/l12/l12-40m-act4-bgm.mp4`
- **Verdict**: **APPROVED** (0 Blocking, 0 Non-blocking)

## 1. Static, Sync & Container Gates
- **Palette & Constitution**: `pipeline/check_palette.py` PASS; `.paper() = 0` (pure `#000000` dark-glass Act 4); `Math.round/floor/ceil = 0`.
- **Clock & Subtitle Integrity**: `frame_mismatches = 0`, `space_bugs = 0`, `q_bugs = 0`, `0 断词` (2 non-punctuation wraps both verified at clean syntactic/phrase boundaries).
- **Container & Loudness (`ffprobe` + `ebur128`)**:
  - `1920x1080 @ 60fps`, `23,703f / 395.050s`, `start_time = 0.000000`, `AV Δ = 21.00ms` (<= 30ms), `24.61 MB`.
  - Integrated loudness `-16.8 LUFS` / `LRA 3.2 LU` / `Peak -2.8 dBFS`.
  - Question `s05` (`preference_question`) hold headroom **`24.0 dB`** (`-20.5` vs `-44.5 dB`).

## 2. Multimodal Pixel & Ear Audit
- **Visual (27/27 PNGs verified, 12/12 scenes + PREHOLD/HOLD + end)**:
  - `s01–s04`: `Beet Salad Herb Prompt` vs `Exact match (reply == key)`, `Chatbot Arena` side-by-side blind duel, `Elo / Bradley–Terry` logistic sigmoid + ballot matrix, and `Open access` voter funnel + `Unknown voter mix / Spammers`.
  - `s05–s08`: `Chess Elo (Checkmate)` vs `Arena booth` (`05_PREHOLD` 0 ring / 0 抢跑; `05_HOLD` centered gold countdown ring + frozen question subtitle), `Binary preference` tipping scale (`Factually correct` vs `Formatted & flattering` + sycophancy loop), `Arena match graph` sparse matrix + connected graph, and `AlpacaEval 2023` (`805` instruction bank + GPT-4 Preview reference & judge).
  - `s09–s12` & `99_end`: `Raw AlpacaEval` length padding + `Length-controlled regression` (`Δlength = 0`, `Dubois et al., 2024`), `Spearman rank correlation r = 0.98` scatter plot (`Model-set rank correlation ≠ Per-item agreement`), `WildBench` (`1,000,000 → 1,024`) checklist judge, and `Pairwise vote / Triangulation / Explicit rubric` synthesis.
- **Audio (4/4 MP3 clips verified by ear)**: `Orus` TTS crystal clear, restrained PR #184 BGM, smooth hold ducking.

## 3. Showcase Artifacts
- `/home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l12_act4_s03_bradley_terry.png`
- `/home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l12_act4_s05_hold.png`
- `/home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l12_act4_s06_sycophancy_scale.png`
- `/home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l12_act4_s10_spearman_098.png`
