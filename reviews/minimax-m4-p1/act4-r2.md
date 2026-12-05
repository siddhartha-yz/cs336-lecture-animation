# MiniMax-M4 Part 1 (`minimax-m4-p1`) — Act 4 Review (R2 · APPROVED)

- **GitHub Issue**: `#194` (`feat/minimax-m4-p1-act4` @ `586e670`)
- **Artifact**: `local/renders/minimax-m4-p1/minimax-m4-p1-40m-act4-bgm.mp4` (`bgm-act4-5.mp3`)
- **Verdict**: **APPROVED (0 Blocking, 0 Warnings)**

## 1. R1 → R2 Resolution Verified (Real Rendered PNGs)
- **[Fixed · Blocking] `s04` (`src/acts/act4/traversal.ts`)**: Widened center corridor to `190px` (`LEFT.x=115` → `865`, `RIGHT.x=1055` → `1805`), compacted balance scale (`dx=46`, pan half-width `14` → `35px` clearance on both sides) and `?` diamond (`±50`, `45px` clearance). Verified in `s04_mid`, `s04_PREHOLD_m2`, `s04_HOLD_p90`, and `s04_HOLD_p170`: zero collision with dashed borders, crisp `(960, 831)` countdown ring clearance, zero premature ring in PREHOLD.
- **[Fixed · Optional P2] `s02` (`src/acts/act4/cut.json`)**: Rebalanced captions `[05]/[06]` and `[13]/[14]` cleanly off dangling `的` (`12/12` exact `sub` 1:1 concat, `0` edge spaces), verified in `s02_cap05` and `s02_cap13`.

## 2. Deterministic Gates & Technical Specs
- `npm run typecheck`: **PASS**
- `node scripts/lint-visuals.mjs --act 4`: **PASS** (`0 errors`, 16+1 palette)
- `node scripts/check-40m-act.mjs 4`: **PASS** (`12 scenes`, `26,263 frames`, `0 unexpected hard cuts`, `tail_gap=0`)
- `python3 pipeline/check_palette.py lectures/minimax-m4-p1`: **PASS**
- `python3 pipeline/check_guardrails.py --strict-sub-coverage --strict-gold lectures/minimax-m4-p1`: **0 Act 4 hits**
- Code audit (`src/acts/act4/`): exact `1` `.paper()` (`bench.ts:17`, `#46/s10` Fig 6 warm paper card), `0` `\u0302`, `0` `Math.round/floor/ceil`, `0` hardcoded hex, `12/12` `sub` 1:1 exact match, `0` edge spaces.
- `ffprobe`: `1920x1080 @ 60fps`, `26,263 frames` (`437.717s`), `start_time=0.000000`, `AV Δ = 20.7ms`.
- `ebur128`: `I = -16.8 LUFS`, `LRA = 3.4 LU`, `True Peak = -2.8 dBFS`.

## 3. Multimodal Pixel & Real-Ear Audit (29 R1 + 6 R2 PNGs, 4 MP3s)
- All 12 scenes (`#37–#48`) visually verified across R1 + R2: roofline chart, Eq 11–12 & MMA tile `G=128`, Eq 13 & SFU `d_h=256`, `s04` backward traversal balance & 3.0s HOLD, Eq 14–16 `8×` reveal, Eq 17 Shared-KV `57.1%` atomic cut, logical vs MMA tile decoupling, `16×256×1B = 4,096 B` 4 KiB SSD alignment, 32-bit Native Key TopK, Fig 6 warm paper benchmark (`3.98× / 1.54× / 4.48× / 8.00×`), 4-knob co-design dashboard, and cluster MFU bridge to Act 5.
- All 4 MP3 clips ear-verified: clean Orus narration, gentle BGM balance, exact 3.0s HOLD silence window with zero `#449` clipping, smooth seams.
