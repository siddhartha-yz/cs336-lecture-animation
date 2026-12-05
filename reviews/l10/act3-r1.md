# L10 Act 3/7 多模态审片报告（R1 · APPROVE）

- **讲次 / 幕号**：`l10` Act 3/7（为什么加一批用户也救不了注意力？· The Private History: Attention vs FFN Arithmetic Intensity）
- **分支 / 提交**：`feat/l10-40m-act3` @ `52744c1`
- **审片母片**：`local/renders/l10/l10-40m-act3.mp4`（`25M` · 1920×1080 @ 60fps · `24,352f` / `405.8667s` · `start_time=0.000000` · AV Δ `0.7ms`）
- **审片日期**：2026-12-03
- **裁决**：**R1 APPROVE**（0 Blocking / 0 Non-blocking；可立即合入 `feat/l10-40m-scaffold`）

---

## 1. 静态门禁与边界核验

| 检查项 | 结果 | 说明 |
| :--- | :---: | :--- |
| 零冲突文件边界 | **PASS** | `git diff --stat feat/l10-40m-scaffold...52744c1` 仅修改 `lectures/l10/src/acts/act3/` 内 9 文件，`intake/l10/` 0 改动 |
| 3B1B 配色宪法 | **PASS** | `pipeline/check_palette.py` 0 errors |
| 防回归 + 字幕全覆盖红线 | **PASS** | `pipeline/check_guardrails.py --strict-sub-coverage`（同时核验 `lectures/l10` 与 `intake/l10`）0 errors / 0 warnings |
| 60fps 帧钟锁死 | **PASS** | 12 镜（`s25..s36`）`sum(frames)=24,172 + holdFrames=180 = 24,352f`，与 `voice-manifest.json` 逐镜 100% 吻合 |
| 连续运动防跳格检查 | **PASS** | `act3/*.ts` 中 0 处 `Math.round`/`Math.floor`/`Math.ceil` |

---

## 2. 多模态像素实审（15 关键帧 · 覆盖全 12 镜 + `s34` 思考窗前后对比）

- **构图与艺术设计**：
  - `s25–s30` 清晰推进四类负载的 `(S, T)` 平面、SwiGLU 三投影 `6BTDF / (6DF + 4BTD + 4BTF)` → `I ≈ BT` 以及在线/离线批队列差异；
  - `s31–s33` 以 **Dao et al., 2022 FlashAttention 暖纸卡**（SRAM 分块计算 + HBM BF16 `2BTD / 2BSD` 流量条）自然约去 `B` 与 `D`，得出 `I = ST/(S+T)`；
  - `s34–s36` 以共享权重 `W` 对照私有历史 `K₁/V₁` 与 `K₂/V₂`，最后在 `s36` 四象限对比条（`T=S`: MLP `≈BS`、Attn `=S/2`；`T=1`: MLP `≈B`、Attn `=S/(S+1)`）收束全幕核心洞察。
- **提问思考窗与字幕验证**：
  - `s34 PREHOLD`（`f-15`）：倒计时圆弧未提前出现（0 抢跑）；
  - `s34 HOLD`（`f+90`）：金色倒计时圆弧居中推进，与上方序列块及单行问句 `到了普通注意力这里，强度却还停留在原处?` 净空充裕；
  - 全 12 镜底栏字幕清晰单行，0 折行、0 孤字、0 缺字。

## 3. 结论
**R1 APPROVE** — 放行合入 `feat/l10-40m-scaffold`。
