# L07 Act 5（Issue #117 · `feat/l07-40m-act5` @ `67d4276`）R1 多模态审片报告

- **审查对象**：`feat/l07-40m-act5` @ `67d4276`（目标合并分支 `feat/l07-40m-scaffold`，待 PAT 恢复写权限后补开子 PR 并补记 `gh pr review --approve`）
- **审片母片**：`local/renders/l07/l07-40m-act5.mp4`（`25M` · `1920×1080` 60fps · `24,089f` · `401.4833s` · `start_time=0.000000` · AAC 48kHz mono · AV 差 `0.0ms`）
- **审查结论**：**R1 APPROVE（零阻塞项，一次过审；附 1 项合片微调建议）**

---

## 1. 代码边界、锁帧与全套门禁核验

1. **目录与变更边界**：`git diff --stat origin/feat/l07-40m-scaffold..67d4276` 仅改动 `lectures/l07/src/acts/act5/` 下 7 个文件，零越界改动。
2. **音画锁帧与提问窗**：
   - 12 镜口播帧数与 `intake/l07/voice-manifest.json` 100% 严丝合缝（合计 `24,089f`）。
   - 提问镜 `s08 megatron_mlp_halving_collectives_q` 完整声明 `holdFrames: 180`（3.0s 思考窗），口播期零倒计时抢跑，底部问句单行居中。
3. **防回归与排版门禁**：
   - `check_palette.py` **0 errors**；主干 `check_guardrails.py --strict-sub-coverage` 对 `act5/` **0 errors, 0 warnings**（134 条字幕最长 `4.77s`，全幕宽字幕 `w >= 34.5` 为 **0 条**，零折行孤字）。
   - `act5/*.ts` 零 `Math.round`/`Math.floor`/`Math.trunc`；`check-40m-act.mjs 5` **0 hard switches**。

---

## 2. 多模态像素实审（12/12 全镜抽帧目检）

全部 12 镜构图、留白、色彩与信息层级均为标杆级表现，零缺字零重叠：
- `s01` 隐藏宽度切分 3 轴示意图；`s02` 列分片 `local_num_dim = 1024 / 4 = 256`；`s03` 局部矩阵乘与 4 卡零通信逐元素 GELU 曲线；
- `s04` NVLink 环形 All-Gather 与 `torch.cat(..., dim=1)`；`s05` DDP 非侵入式 vs TP 层内改造对照；`s06` 前反向通信算子对偶（`Replicate ↔ All-Reduce` / `All-Gather ↔ Reduce-Scatter`）；
- `s07` 行并行内维缩并产出 4 份部分和；`s08` 两层 MLP 通信次数减半提问；`s09` 羊皮纸 Megatron-LM 先列后行（中间 `0 B`，出口 `1 All-Reduce`）；
- `s10` 80 层 `80 × 2 × 2 = 320` 次串行关键路径通信对比 DDP 异步掩蔽；`s11` NVL72 / H100 `900 GB/s` / B200 `1.8 TB/s` `< 1 ms` vs 跨机柜 InfiniBand 红色停顿；`s12` `400B–1T` 跨多节点按深度切片过渡至第六幕。

---

## 3. 阻塞项与合片微调建议

- **Blocking**：无（0 项）。可直接本地合入 `feat/l07-40m-scaffold`（待 PAT 放开后补开子 PR 合并）。
- **Non-blocking（建议在 L07 最终总装微调步骤中顺手校准）**：
  1. **第 59 镜（`s11 why_tp_must_stay_inside_nvlink_domain`）**：英文 `tts` 说激活交换耗时 `fractions of a millisecond`（画面已严谨标 `< 1 ms`），而 `intake/l07/narration.json["sub"]` 误写为「亚微秒延迟」（量级差 1000 倍）。建议合片微调时（连同 Act 1/Act 2 的 3 处字幕匀切）顺手把该镜 `sub` 与 `act5/cut.json` 中的「亚微秒延迟」校准为「不足一毫秒的延迟」（**严禁改动 `tts`/音频/锁帧**）。
  2. **第 60 镜（`s12 beyond_single_node_need_for_depth_sharding`）**：画面已补出 `Global batch B = const.`，字幕可选顺手补上「且全局批大小已顶到上限」（非阻塞）。
