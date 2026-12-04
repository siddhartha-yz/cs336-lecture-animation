# L08 Act 5（Issue #124 · `feat/l08-40m-act5` @ `933c3a9`）R1 多模态审片报告

- **审查对象**：`feat/l08-40m-act5` @ `933c3a9`（目标合并分支 `feat/l08-40m-scaffold`，待 PAT 恢复写权限后补开子 PR 并补记 `gh pr review --approve`）
- **审片母片**：`local/renders/l08/l08-40m-act5.mp4`（`31M` · `1920×1080` 60fps · `25,491f` = `25,311f` 口播 + `180f` 思考窗 · `424.8500s` · `start_time=0.000000` · AAC 48kHz mono · AV 差 `0.0ms`）
- **审查结论**：**R1 APPROVE（0 阻塞项；1 条 Non-blocking 顺手合片前切分优化）**

---

## 1. 代码边界、锁帧与全套门禁核验

1. **目录与变更边界**：`git diff --stat origin/feat/l08-40m-scaffold..933c3a9` 仅改动 `lectures/l08/src/acts/act5/` 下 10 个文件，零越界改动。
2. **音画锁帧与提问窗**：
   - 12 镜口播帧数与 `intake/l08/voice-manifest.json` 100% 一致（`25,311f`）；提问镜 `s08 asymmetric_moe_attention_conflict_question` 完整声明 `holdFrames: 180`（3.0s 静默思考窗，实渲金色倒计时圆弧准时挂载且底部问句稳居单行居中）。
3. **防回归门禁**：
   - `check_palette.py` **0 errors**；主干 `check_guardrails.py --strict-sub-coverage` **0 errors, 0 warnings**；`check-40m-act.mjs 5` **0 unexpected hard cuts** / `tail_gap=0`。
   - `act5/*.ts` 中 3 处 `Math.trunc` 均用于离散整数编号（邻居索引/2 列网格行号/配对块属主），非平滑位移量化，合规。

---

## 2. 多模态像素实审（12/12 全镜抽帧目检）

12 镜视觉装置与信息密度极为出彩，零重叠越界、零缺字：
- `s01` SP vs CP 序列切分对比（`s = 1M`）；`s02` 4 卡 Ring Attention 环状 KV 传递与在线 FlashAttention 统计量更新；
- `s03` Contiguous (`3/7/11/15`) vs Zig-zag (`9/9/9/9`) 因果掩码负载均衡对比；`s04` MoE Top-k 路由与 4 卡 16 专家分布；
- `s05` `MoE / TP=8` 细条低效 vs `MoE / EP=8` 完整肥厚矩阵喂满张量核；`s06` 全对全 Dispatch / Combine 拓扑；
- `s07` DeepEP / HybridEP 通信 SM 绕过 L2 直通 RDMA 与未公开 PTX；`s08` 不对称子层（Attention `TP=8` vs MoE `EP=64`）提问与 3.0s 金色思考环；
- `s09` 64 GPU 解耦并行折叠；`s10` DeepSeekMoE 共享专家本地计算与跨卡路由 Overlap；`s11` 五大并行维度全景图标（DP/FSDP、PP、TP+SP、CP、EP）；`s12` 16,384 H100 集群拓扑衔接第六幕 4D Playbook。

---

## 3. 阻塞项与可选优化

- **Blocking**：无（0 项）。
- **Non-blocking（合片总装前顺手切分 1 条字幕，无需单独重渲单幕）**：
  - `s04 expert_parallelism_moe_foundation` `cap[2]`（`既然第四讲我们把单座宽大稠密的前馈网络拆成了几十乃至几百个独立路由的专家模块，` 39 个全角汉字）：实渲在「专 / 家模块，」处断词折行。合片同步 `cut.json` 前顺手按语义拆成两条单行（如 `既然第四讲我们把单座宽大稠密的前馈网络` + `拆成了几十乃至几百个独立路由的专家模块，`），即可消除该处断词折行。（其余最宽字幕 `s02 cap[5]` 单行、`s06 cap[3]` 在 `All-to-All」` 空格处自然换行，观感良好。）
