# L12 Gold · Act 5 Review (R1) — REQUEST_CHANGES

- **Branch / Commit**: `feat/l12-gold-act5` @ `9fb273f` (Board `#337`)
- **Video**: `local/renders/l12/l12-40m-act5-bgm.mp4`
- **Verdict**: **REQUEST_CHANGES** (1 Blocking, 1 Non-blocking polish)

## 1. Blocking Defect (Must Fix)
1. **Truncated Chinese anchor word in `s12 memory_and_system` (`lectures/l12/src/acts/act5/scaffold.ts:64`)**:
   - Observed in `12a_memory_and_system.png` (top-left bilingual anchor): `磁盘文件充当外部持久记 · Persistent File Memory` — missing the character **`忆`** (`持久记` instead of `持久记忆`).
   - **Fix**: Update `scaffold.ts:64` to `'磁盘文件充当持久记忆'` (or `'磁盘文件充当外部持久记忆'`), re-run `rebuild-font.py` so `忆` is included in the subset font if not already present, and re-render Act 5 (keep `cut.json`, frames, and audio untouched).

## 2. Non-Blocking Polish (Optional while re-rendering)
- `scaffold.ts:118` (`s12`): `'智能体评测评的是整套系统'` has an awkward repeated `评` (`评测评`); suggest `'智能体评测考的是整套系统'`.

## 3. Verified Passing Items (Do NOT Regress)
- `check_palette` PASS, `.paper() = 0`, `Math.round/floor/ceil = 0`, `frame_mismatches = 0`, `space_bugs = 0`, `q_bugs = 0`, `0 断词`.
- `1920x1080 @ 60fps`, `22,935f / 382.250s`, `start_time = 0.000000`, `AV Δ = 21.00ms`, `-17.2 LUFS / LRA 3.4 LU / Peak -2.1 dBFS`, `s06` hold headroom **`24.1 dB`** (`06_PREHOLD` 0 抢跑, `06_HOLD` clean gold ring + frozen question subtitle).
- Real-ear audit of 5/5 MP3s (including `verified_time_series` cue) and visual inspection of `s01–s11` all 100% clean.

## 4. Evidence Artifacts
- `/home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l12_act5_r1_defect_s12_typo.png`
- `/home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l12_act5_r1_s06_hold.png`
