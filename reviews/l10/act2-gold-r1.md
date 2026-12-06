# L10 Gold Act 2 Review (R1 — REQUEST_CHANGES)

- **Branch / Commit**: `feat/l10-gold-act2` @ `46607f7`
- **Render**: `local/renders/l10/l10-40m-act2-bgm.mp4` (`1920x1080 @ 60fps`, `22,280 frames` / `371.333s`, exact match to `voice-manifest.json`, `start_time=0.000000`)
- **AV Sync & Audio**:
  - `AV Δ = 27.33ms` (clean AAC end-padding, zero drift)
  - Loudness: `-16.8 LUFS`, `LRA = 3.4 LU`
  - Question Hold (`s09`, `which_prefix_entries_change`): headroom **`21.5 dB`** (`-19.8 dB` speech vs `-41.3 dB` hold window)
  - Real-ear audit (`4/4` act MP3s + `3/3` cue MP3s for `prop_flags`): crystal-clear `Orus` TTS + whisper-quiet PR #184 plucked piano, all 3 `prop_flags` (`s02`, `s08`, `s09`) ear-verified 100% spot-on (`pause_flags(>0.20s) = 0`)
- **Static & Visual Inspection (`28/28` PNGs across all `12/12` scenes + `05p` H100 SXM paper + `09_PREHOLD` + `09_HOLD` + `99_end`)**:
  - `check_palette.py`: PASS; `Math.(round|floor|ceil) = 0`; `space_bugs = 0`; `q_bugs = 0`
  - All 12/12 scenes are museum-grade 3B1B quality (zero collisions, zero clipping, zero hard-cut ghosting; `s05` `NVIDIA · H100 SXM` warm paper card with cancelled `s^-1` and 295.22 line is gorgeous; `s09` `PREHOLD` 0 ring / `HOLD` centered gold ring verified; `s10–s12` KV Cache progression spotless).

## Blocking Defects (Must Fix Before Approval)
1. **Mid-word Chinese subtitle split (`断词`) in `s09` (`which_prefix_entries_change`) `cap[2]` / `cap[3]`**:
   - Current:
     - `[2]` `233–509`: `另一次是把 up 拼到 Never going to give you 末`
     - `[3]` `509–590`: `尾后的下一步。`
   - Splits `末尾` into `末 | 尾` (violates `0 断词` red line).
   - **Fix**: Keep `末尾` intact — e.g. `[2]` `另一次是把 up 拼到 Never going to give you` / `[3]` `末尾后的下一步。` (shift split frame slightly earlier ~`494` proportional to char count, do NOT alter audio or scene `frames`).
2. **Mid-word Chinese subtitle split (`断词`) in `s10` (`causal_prefix_is_immutable`) `cap[8]` / `cap[9]`**:
   - Current:
     - `[8]` `1570–1704`: `只需把这些永不改变的键向量与值`
     - `[9]` `1704–1811`: `向量稳稳存进 GPU 的 HBM 显存里，`
   - Splits `值向量` into `值 | 向量` (violates `0 断词` red line).
   - **Fix**: Keep `值向量` intact — e.g. `[8]` `只需把这些永不改变的键向量与值向量` / `[9]` `稳稳存进 GPU 的 HBM 显存里，` (shift split frame slightly later ~`1720`, or split before `与值向量`, do NOT alter audio or scene `frames`).

- **Verdict**: **REQUEST_CHANGES (R1)** — Visuals & audio are 10/10 APPROVED; fix ONLY the 2 caption word-splits in `lectures/l10/src/acts/act2/cut.json` and re-render `l10-40m-act2-bgm.mp4` for a fast R2 sign-off.
