# L15 Gold Act 6 Review (R1 — REQUEST_CHANGES: 3-Line Zero-Codex Fix in `s12`)

- **Branch / Commit**: `feat/l15-gold-act6 @ abc2df7`
- **Artifact**: `local/renders/l15/l15-40m-act6-bgm.mp4` (`24.73 MB`, `1920x1080@60fps`, `24,389f / 406.483s`)
- **Verdict**: **REQUEST_CHANGES** (11/12 scenes & all audio spotless; strictly 1 scene `s12` needs a 3-line zero-Codex fix in `src/acts/act6/derivation.ts`!)

## 1. Passing Gates (`s01–s11` + Audio 100% Clean)
- **`lectures/l15-upper/` protection**: `0` files touched.
- **`pipeline/check_palette.py`**: PASS; `.paper()=1` (`s11` Exponential Tilt warm paper, `>10 min` from Act 5 `s04`); `Math.round/floor/ceil=0`; `#345` Chinese strings (50) = **0** violations; `frame_mismatches=0, space_bugs=0`.
- **Container & Loudness**: `1920x1080@60fps`, `24,389f / 406.483s`, `start_time=0.000000`, **AV Δ `0.33ms`**, **`-16.7 LUFS / LRA 4.1 LU / True Peak -2.6 dBFS`**, `s09` hold headroom **`21.0 dB`**; `4/4` MP3s crystal clear.
- **Pixel Inspection (`s01–s11`, `09_PREHOLD`, `09_HOLD`)**: All 11 scenes spotless (bandit, Bradley–Terry, KL tether rope, REINFORCE, off-policy reuse, moving snapshot `π_old`, TRPO trust region, PPO-Clip, `s09` 3.0s gold hold, preference pair push/pull, `s11` Rafailov 2023 warm paper).

## 2. Blocking Defects (`s12 invert_for_implied_reward`, `lectures/l15/src/acts/act6/derivation.ts`)
1. **[Blocking] Histogram bars overlap directly behind the algebraic formula (`derivation.ts:53`)**:
   - `const histogram = (1 - log) * lift;` crossfades out at the exact same beat (`log`, frame 621, 1.35s) as the formula `a = ref * log` fades in, leaving 12 solid cyan/green bars overlapping `log [π*(y|x)/π_ref(y|x)] = r(x,y)/β - log Z(x)` for `>1s` (`12a`).
   - **Exact 1-line fix**: Fade the histogram out on the earlier `equation` beat (`wordFrame: 461`, 2.67s before `log`):
     `const histogram = (1 - b.fade('equation', 0.9)) * lift;`
2. **[Blocking] Cyan bracket misaligned from `策略隐含的奖励` & turns on 17.8s early (`derivation.ts:79-80`)**:
   - Currently `g.path([[250,721],[250,757],[623,757],[623,721]],P.cyan,2,a,true)` uses opacity `a` (turning on at frame 621 and touching `π_ref` at `x=635, y=721` in `12a`, then sitting empty for 17.8s!), while `text(g,'策略隐含的奖励',904,736,31,identify)` sits completely outside the bracket at `x=904` (`99_end`).
   - **Exact 2-line fix**: Align the bracket under `β log (π*(y|x)/π_ref(y|x))` (`x=[645..1160]`) with opacity `identify`, and center `策略隐含的奖励` beneath it:
     ```ts
     g.path([[645,672],[645,708],[1160,708],[1160,672]],P.cyan,2,identify,true);
     text(g,'策略隐含的奖励',902,756,31,identify);
     ```
3. **[Non-blocking Polish] `derivation.ts:74`**: Nudge `β` inside the purple box from `x=1334` to `x=1368` to tighten the gap in `β log Z(x)`.

## 3. Archived Defect PNGs
- `/home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l15_act6_r1_defect_s12a_bar_overlap.png`
- `/home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l15_act6_r1_defect_s12_bracket_mismatch.png`
