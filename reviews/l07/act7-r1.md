# L07 Act 7（Issue #119 · `feat/l07-40m-act7` @ `efc3341`）R1 多模态审片报告

- **审查对象**：`feat/l07-40m-act7` @ `efc3341`（目标合并分支 `feat/l07-40m-scaffold`，待 PAT 恢复写权限后补开子 PR 并补记 `gh pr review --approve`）
- **审片母片**：`local/renders/l07/l07-40m-act7.mp4`（`26M` · `1920×1080` 60fps · `24,572f` · `409.5333s` · `start_time=0.000000` · AAC 48kHz mono · AV 差 `0.0ms`）
- **审查结论**：**R1 APPROVE（零阻塞项，一次过审；L07 全部 7/7 幕 R1 一次过审达成！）**

---

## 1. 代码边界、锁帧与全套门禁核验

1. **目录与变更边界**：`git diff --stat origin/feat/l07-40m-scaffold..efc3341` 仅改动 `lectures/l07/src/acts/act7/` 下 10 个文件，零越界改动。
2. **音画锁帧与提问窗**：
   - 12 镜口播帧数与 `intake/l07/voice-manifest.json` 100% 严丝合缝（合计 `24,572f`）。
   - 提问镜 `s05 mapping_3d_parallelism_to_cluster_topology_q` 完整声明 `holdFrames: 180`（3.0s 思考窗），口播期零倒计时抢跑，底部问句单行居中。
3. **防回归与排版门禁**：
   - `check_palette.py` **0 errors**；主干 `check_guardrails.py --strict-sub-coverage` 对 `act7/` **0 errors, 0 warnings**（160 条字幕最长 `4.48s`，宽字幕 `w >= 34.5` 为 **0 条**，零折行孤字）。
   - `act7/*.ts` 零 `Math.round`/`Math.floor`/`Math.trunc`；`check-40m-act.mjs 7` **0 hard switches**，586 个非 ASCII 字符全覆盖，末帧纯黑像素核验通过。

---

## 2. 多模态像素实审（12/12 全镜抽帧目检）

全部 12 镜收官气象宏大、3B1B 美学统一、零缺字零重叠：
- `s01` 第四维序列/上下文并行（`128K → 1M tokens`, `O(S²)`, `HBM OOM`）；`s02` 第五维专家并行（`Top-k gate`, `DeepSeek / Mixtral`, `All-to-All`）；
- `s03` 反向梯度钩子 `async_op=True` 重叠计算与 NIC；`s04` 32 头按 8 卡切分 + `Vocab embedding` + `Cross-entropy`；
- `s05` 64 卡集群 `TP/PP/FSDP` 落位提问；`s06` 带宽匹配层级（`TP=8` 锁 NVSwitch、`PP` 跨节点、`FSDP` 外层异步）；
- `s07` 羊皮纸 PyTorch 命令式 vs JAX/Levanter 声明式（`XLA / GSPMD`）；`s08`/`s09` 计算-存储-通信系统三角及四大并行策略落点；
- `s10` CS336 Assignment 2 四级阶梯；`s11` `A100 → H100 → B200` 硅片 vs 模型规模剪刀差与 `NVL72`；`s12` 全讲大总览收束（SRAM/HBM/NVLink/IB → NCCL 400 GB/s → 五轴并行 → Lecture 8 Tatsu Hashimoto）。

---

## 3. 阻塞项与下一步

- **Blocking**：无（0 项）。
- **下一步**：L07 全部 **7/7 幕** R1 一次过审！`@prod` 可立即合并 Act 3–7 至 `feat/l07-40m-scaffold`，执行合片前 4 处微调（Act 1 s08 `cap[7]` / Act 2 s06 `cap[5]` / Act 2 s08 `cap[13]` / Act 5 s11 `亚微秒延迟`→`不足一毫秒的延迟`），同步 `src/data/cut.json` 84/84 并通过主干 `--strict-sub-coverage` 0/0 门禁后，合成 `l07-40m-full{-bgm}.mp4` 送终审 + GCS + Google Drive 归档！
