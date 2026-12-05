# L16 Gold Act 1 — R1 Multimodal Pixel & Ear Audit (`feat/l16-gold-act1 @ 316ce9b`)

- **Verdict**: **REQUEST_CHANGES (2 surgical zero-Codex wire/bracket text collisions in `s02` & `s04`)**
- **Branch / Commit**: `feat/l16-gold-act1` @ `316ce9b`
- **Master Video**: `local/renders/l16/l16-40m-act1-bgm.mp4` (`22.73 MB`, `1920x1080 @ 60fps`, `22,791f / 379.850s`, `start_time=0.000000`, `AV Δ 10.00ms`, `-16.8 LUFS / LRA 3.5 LU / True Peak -2.6 dBFS`, `s11` hold headroom `33.7 dB`)

## 1. Automated Gate Audit (ALL PASS)
- `check_palette`: PASS
- `check_guardrails --strict-sub-coverage`: PASS (`0 errors, 0 warnings`)
- Clock (`12/12` vs `intake/l16/voice-manifest.json`): `frame_mismatches=0`, `space_bugs=0`, `0 断词`, `tail_gap=0`
- `.paper()`: `1` (`clipping.ts:8` PPO-Clip Schulman et al., 2017 — clean)
- `Math.floor`: `1` allowed grid-row index (`machinery.ts:10`)
- `#345`: `0` violations across 61 Chinese strings
- Audio (`4/4` MP3s): Crisp Orus voice, silky `bgm-act1-3.mp3` ducking, clean `s11` 3.0s hold.

## 2. Blocking Pixel Defects (`2` zero-Codex coordinate fixes)
1. **`s02` (`one_judge_many_updates`, `objectives.ts:67-68`) — Blue wire slices through `Delays`**:
   - Anchor `正则极限 · KL Only Delays` at `(1513, 694)` (`size=22`) has its right edge (`Delays`) cut directly by the vertical segment `x=1649` of `g.path([[1596,590],[1649,590],[1649,754],[1350,754],[1350,671]], ...)`.
   - **Fix**: Expand the outer loop right leg to `x=1690` (or shift anchor left to `x=1498` and widen loop to `[1340..1680]`) so `>= 20px` clearance exists around `正则极限 · KL Only Delays`.
   - `Screenshot: /home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l16_act1_r1_defect_s02_delays_wire.png | s02 blue wire slicing through letter s in Delays`
2. **`s04` (`reward_weights_the_logprob`, `updates.ts:37-39`) — Green U-bracket slices through `SFT` & touches red arrowhead**:
   - `g.path([[1286,623],[1286,781],[1598,781],[1598,620]], P.green, ...)` starts at `x=1286, y=623`, colliding with the red arrow tip ending at `[1293, 622]` (`updates.ts:30`), while its right leg `x=1598` cuts straight through the letter `T` of `加权微调 · Weighted SFT` (`x=1472, y=748`).
   - **Fix**: Start the green bracket at `y=665` (or below the lower axis `y=690`, e.g., `[[1315,695],[1315,785],[1625,785],[1625,695]]`) and center `加权微调 · Weighted SFT` at `x=1470, y=746`, guaranteeing `>= 20px` clearance from both the red arrow and the text.
   - `Screenshot: /home/yang-zhi/.gemini/antigravity/brain/2b5a9966-6572-48c1-a208-81d5be16c0c4/l16_act1_r1_defect_s04_sft_bracket.png | s04 green U-bracket slicing through SFT and touching red arrowhead`

## 3. Non-Blocking Polish (Optional while re-rendering)
- `s01` (`objectives.ts:36,40`): `验证器` (`x=1241`) and `离散几何反例 · Erdős Counterexample` (`x=1478`) sit ~8px apart; shifting `离散几何反例` to `x=1498` adds cleaner breathing room.
- `s12` (`preference.ts:88,90`): `工具错配 · Wrong Hammer` (`y=636`) sits close under the horizontal red rail (`y=591`); shifting rail `y=591 → 582` or text `y=636 → 642` gives extra air.
