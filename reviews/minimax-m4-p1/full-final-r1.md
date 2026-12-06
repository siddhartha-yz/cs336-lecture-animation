# MiniMax-M4 Part 1 (`minimax-m4-p1`) — Full-Film Final Review (FINAL APPROVED)

- **Tracking PR**: **PR #198** (`feat/minimax-m4-p1-40m-scaffold` @ `387b654` → `main`, **KEPT OPEN** per gold-standard review policy)
- **Full Master (BGM)**: `local/renders/minimax-m4-p1/minimax-m4-p1-40m-full-bgm.mp4` (`192 MB`)
- **Full Master (Dry)**: `local/renders/minimax-m4-p1/minimax-m4-p1-40m-full.mp4` (`184 MB`)
- **Verdict**: **FINAL APPROVED (0 Blocking, 0 Warnings)**

## 1. Per-Act Approved Ledger (All 7 Acts · 84 Scenes)
| Act | Issue | Branch / Commit | Frames | Duration | Loudness | Warm Paper | Verdict |
| :--- | :--- | :--- | ---: | ---: | :--- | :--- | :--- |
| Act 1 | `#191` | `5711950` | `25,101` | `418.35s` | `-16.8 LUFS` | `0` | R2 APPROVED |
| Act 2 | `#192` | `b736d39` | `24,566` | `409.43s` | `-16.8 LUFS` | `1` (`#17/s05`) | R1 APPROVED |
| Act 3 | `#193` | `2c112c1` | `25,836` | `430.60s` | `-16.8 LUFS` | `0` | R1 APPROVED |
| Act 4 | `#194` | `586e670` | `26,263` | `437.72s` | `-16.8 LUFS` | `1` (`#46/s10`) | R2 APPROVED |
| Act 5 | `#195` | `388475d` | `26,594` | `443.23s` | `-16.8 LUFS` | `0` | R1 APPROVED |
| Act 6 | `#196` | `3ac2ae3` | `27,098` | `451.63s` | `-16.8 LUFS` | `1` (`#70/s10`) | R1 APPROVED |
| Act 7 | `#197` | `150b476` | `28,309` | `471.82s` | `-16.7 LUFS` | `0` (+`90f` tail) | R1 APPROVED |
| **Full** | **PR `#198`** | **`387b654`** | **`183,767`** | **`3062.783s` (`51.05m`)** | **`-16.7 LUFS`** | **`3` (`17.08m` / `14.99m` gaps)** | **FINAL APPROVED** |

## 2. Full-Repo Deterministic Gates (`feat/minimax-m4-p1-40m-scaffold @ 387b654`)
- `python3 pipeline/lecture.py check minimax-m4-p1`: **PASS** (`144` verified candidates, `84` scenes)
- `python3 pipeline/check_palette.py lectures/minimax-m4-p1`: **PASS** (`16+1` palette strict compliance)
- `python3 pipeline/check_guardrails.py --strict-sub-coverage --strict-gold lectures/minimax-m4-p1`: **PASS (`0 errors, 0 warnings`)**
- `python3 pipeline/act_audio.py verify-boundaries minimax-m4-p1`: **PASS** (`7 acts checked, 0 boundary clips, #449 clean`)
- `python3 -m unittest discover -s pipeline/tests`: **PASS (`Ran 43 tests, OK`)**
- `npm run typecheck`: **PASS**
- `npm run check:frames`: **PASS** (`lint:visuals: 0 errors`; all 7 acts verified: `84 scenes`, `183,767 frames`, `51.05 min @ 60fps`, `0 unexpected hard cuts`, `tail_gap=0`)
- `src/data/cut.json` vs `src/acts/act1..7/cut.json` sync: **100% identical** (`84/84` scenes, `183,767f`)
- Warm paper spacing audit: exact `3` `.paper()` calls (`#17 @ 562.7s`, `#46 @ 1587.2s`, `#70 @ 2486.8s`; cross-act gaps `17.08 min` and `14.99 min`, both `>> 5 min`).

## 3. Full-Film Media Specs & Real Multimodal Audit (`minimax-m4-p1-40m-full-bgm.mp4`)
- `ffprobe`: `h264 1920x1080 @ 60fps`, `183,767 frames` (`3062.783333s`), `aac 2ch 48kHz` (`3062.783000s`), `start_time=0.000000`, **`AV Δ = 0.33ms`**.
- `ebur128`: **`I = -16.7 LUFS`**, **`LRA = 3.4 LU`**, **`True Peak = -2.1 dBFS`**.
- **22 Full-Film Real Rendered PNGs inspected**: All 7 act title openings, all 7 question HOLD frames (`Act 1 s04`, `Act 2 s04`, `Act 3 s08`, `Act 4 s04` R2-fixed corridor, `Act 5 s06`, `Act 6 s09`, `Act 7 s03`), all 3 warm paper cards (`#17`, `#46`, `#70`), dense Han-glyph scenes, and Act 7 `s12` closing hold (`f183722` pure `#000000`). Confirmed **0 missing glyphs** after unified font subsetting (`1,450 codepoints / 1,302 Han chars`), **0 collisions**, and exact `(960, 831)` countdown ring clearance across all 7 question scenes.
- **7 Full-Film Real-Ear MP3 Clips inspected**: All 6 cross-act transitions (`Act 1→2`, `2→3`, `3→4`, `4→5`, `5→6`, `6→7`) plus final `18s` ending fade-out. Confirmed silky-smooth BGM movement crossfades, crisp Orus voice clarity, zero pops/clicks, zero `#449` clipping, and graceful final piano fade across the `90f` closing hold.
