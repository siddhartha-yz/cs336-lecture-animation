# L11 Gold Act 2 Review — R1 (APPROVED)

- **Branch / Commit**: `feat/l11-gold-act2` @ `5fd867e`
- **Render**: `local/renders/l11/l11-40m-act2-bgm.mp4` (`1920x1080 @ 60fps`, `22,037f / 367.283s`, `start_time=0.000000`, `AV Δ 0.33ms`)
- **Verdict**: **APPROVED (R1, 0 blocking defects)**

## 1. Static & Code Gates
- `check_palette.py`: **PASS**
- `.paper()` usage: **1** (`schedules.ts:155`, `s04 restart_from_the_plateau` — `Hu et al., 2024 · MiniCPM` WSD vs Cosine warm paper facsimile)
- `Math.(round|floor|ceil)` scan: **3** (strictly array index, percentage tick, and loss-grid lookup; 0 motion stepping)
- `frame_mismatches`: **0** (`22,037f` exact match to `voice-manifest.json` + `180f` question hold)
- `space_bugs`: **0**, `q_bugs`: **0**, Chinese word-split (`断词`): **0** across all 25 non-punctuation wraps

## 2. Audio & Dual Sync Verification
- Integrated loudness (`ebur128`): **`-16.7 LUFS`**, `LRA 3.5 LU`, `True Peak -2.2 dBFS`
- Question hold headroom (`s09 a_column_of_rates`): **`21.9 dB`** (`-19.8 dB` speech vs `-41.7 dB` hold)
- Dual sync audit: **`pause_flags = 0`**, **`prop_flags = 0`**
- Real-ear listened `4/4` act MP3 clips (`0–25s`, `125–150s`, `s09` question+hold, closing `25s`): crisp `Orus` TTS, restrained PR #184 plucked piano

## 3. Pixel-by-Pixel Multimodal Inspection (29/29 PNGs — 12/12 Scenes)
- `s01–s04`: Cosine 4M vs 8M mismatch, `O(k²)` cumulative restart cost `t·k(k+1)/2 = 15t`, WSD trapezoid schedule, authentic `Hu et al., 2024 · MiniCPM` warm paper facsimile dissolving cleanly into plateau branching checkpoints (`t..4t`, `~10%` decay tail).
- `s05–s08`: WSD vs Tuned cosine plateau lag and final 20% plunge, Chinchilla Methods 1 & 3 (`L(N,D) = E + A/N^α + B/D^β`), MiniCPM (`Freeze LR with μP`) vs DeepSeek LLM 2024 (`Let LR & batch drift` heatmap), and `ΔL/Lmin ≤ 0.25%` near-optimal band.
- `s09–s12`: `s09` question scene (`PREHOLD` **0 ring / 0 抢跑**, `HOLD` top bilingual question card + centered gold ring + frozen question subtitle), `s10` `C = M·D` hyperbola unraveling why fixed `C` mixes `(N_i, D_i)`, `s11` DeepSeek two-step decay (`31.6% @ 80%, 10% @ 90%`) & IsoFLOP valleys, `s12` `DeepSeek 7B & 67B (2T tokens)` gold stars hitting the extrapolated bits/byte line.
