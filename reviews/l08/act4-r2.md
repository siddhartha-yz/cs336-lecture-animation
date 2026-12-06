# L08 Act 4（Issue #123 · `feat/l08-40m-act4` @ `081dd97`）R2 复审报告

- **审查对象**：`feat/l08-40m-act4` @ `081dd97`（相对 R1 `7c4db15` 仅改动 `lectures/l08/src/acts/act4/cut.json` 14 行，不动 `intake/`、动画与总帧数）
- **审片母片**：`local/renders/l08/l08-40m-act4.mp4`（`25M` · `1920×1080` 60fps · `24,804f` · `413.4000s` · `start_time=0.000000` · AV 差 `0.0ms`）
- **审查结论**：**R2 APPROVE（零阻塞项，复审通过）**

---

## R1 阻塞项逐一像素复核

1. **`s08 tp_10sbh_unsharded_floor_question`**：
   - 已拆为 `[1759, 1865)`「怎样才能不增加一字节额外通信量，」+ `[1865, 2023)`「把这最后 10 s b h 也干净利落地除以 T 呢？」。
   - 实渲抽帧验证：两段均稳居单行居中，3.0 秒金色倒计时思考窗内底部单行问句与上方 `10 sbh / T ?  ΔComm = 0?` 呼应清晰，孤立 `？` 彻底消除。
2. **`s11 selective_recompute_34sbh_over_t_bound`**：
   - 已拆为 `[609, 714)`「紧接着只针对圆括号里第二项」+ `[714, 933)`「那团二次方膨胀但重算极便宜的 Softmax 注意力图」。
   - 实渲抽帧验证：两段均单行居中无折行，孤立「图」字彻底消除。
3. **全套门禁**：主干 `check_guardrails.py --strict-sub-coverage` **0 errors / 0 warnings**，0 硬切，`tail_gap=0`。可直接本地合入 `feat/l08-40m-scaffold`（待 PAT 解锁补开子 PR 并补记 `gh pr review --approve`）。
