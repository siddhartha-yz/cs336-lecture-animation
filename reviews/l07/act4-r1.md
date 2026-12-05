# L07 Act 4（Issue #116 · `feat/l07-40m-act4` @ `09c73cd`）R1 多模态审片报告

- **审查对象**：`feat/l07-40m-act4` @ `09c73cd`（目标合并分支 `feat/l07-40m-scaffold`，待 PAT 恢复写权限后补开子 PR 并补记 `gh pr review --approve`）
- **审片母片**：`local/renders/l07/l07-40m-act4.mp4`（`25M` · `1920×1080` 60fps · `24,266f` · `404.4333s` · `start_time=0.000000` · AAC 48kHz mono · AV 差 `0.0ms`）
- **审查结论**：**R1 APPROVE（零阻塞项，一次过审）**

---

## 1. 代码边界、锁帧与全套门禁核验

1. **目录与变更边界**：`git diff --stat origin/feat/l07-40m-scaffold..09c73cd` 仅改动 `lectures/l07/src/acts/act4/` 下 9 个文件，零越界改动。
2. **音画锁帧与提问窗**：
   - 12 镜全部与 `intake/l07/voice-manifest.json` 严格逐镜锁帧（合计 `24,266f`）。
   - 提问镜 `s07 sharding_optimizer_via_decomposition_q` 声明 `holdFrames: 180`（3.0s 静默思考窗），口播期零倒计时抢跑。
3. **防回归与排版门禁**：
   - `check_palette.py` **0 errors**；主干 `check_guardrails.py --strict-sub-coverage` 对 `act4/` **0 errors, 0 warnings**（155 条字幕最长 `4.82s`，全幕宽字幕 `w >= 34.5` 为 **0 条**，零折行孤字）。
   - `act4/*.ts` 零 `Math.round`/`Math.floor`/`Math.trunc`；`check-40m-act.mjs 4` **0 hard switches**，520 个非 ASCII 字符全覆盖。

---

## 2. 多模态像素实审（12/12 全镜抽帧目检）

全部 12 镜均达 3B1B 一流水准，零重叠、零越界、零缺字：
- `s01` 四层 MLP 实验台 + `B / D / L` 三轴切分；`s02` 128×1024 批次 4 卡切分；`s03` 4 卡独立前反传 + AdamW `m, v`；
- `s04` `dist.all_reduce(param.grad, AVG)` 环形求均 `ḡ = (g₀+g₁+g₂+g₃)/4`；`s05` `B ≥ W` 与 Transformer 梯度接口；
- `s06` 70B 静态显存复制墙 `1,120 GB / GPU`；`s07` 拆开 All-Reduce（`Reduce-Scatter + All-Gather`, `1/W ? Δ bytes = 0 ?`）提问单行居中；
- `s08` ZeRO-1/2 局部分片更新流；`s09` ZeRO-3 / FSDP 按层临时 All-Gather 拼权重；
- `s10` 羊皮纸静态账本（`70B on 64 × H100`：DDP `1,120` → ZeRO-2 `155.3` → ZeRO-3/FSDP `17.5 GB`）；
- `s11` 手写 FSDP 反向循环与 `W_full / del W_full / param_shard` 联动；`s12` 临界批大小 `B_crit → 2B_crit` 收敛加速曲线收尾利落。

---

## 3. 阻塞项与建议

- **Blocking**：无（0 项）。
- **Non-blocking**：无。可直接本地合入 `feat/l07-40m-scaffold`（待 PAT 放开后补开子 PR 合并）。
