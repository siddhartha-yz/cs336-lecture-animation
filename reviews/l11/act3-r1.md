# L11 Act 3 多模态审片报告（Round 1）

- **讲次 / 幕号**：`l11` · Act 3（`s25_qwen_reuses_a_setup` – `s36_coverage_is_an_open_question`）
- **审查分支 / 提交**：`feat/l11-40m-act3` @ `ddf4741`
- **审片母片**：`local/renders/l11/l11-40m-act3.mp4`（`26M`，1080p60，`24,459f`，`407.6500s` video / `407.6500s` AAC，`start_time=0.000000`，AV Δ `0.0ms`）
- **审查结论**：**APPROVE（0 Blocking / 0 Non-blocking）**

## 1. 静态门禁与时钟核验

- **Diff 边界**：仅改动 `lectures/l11/src/acts/act3/` 下 9 个文件，零越界修改 `intake/`、`pipeline/` 或其他幕代码。
- **3B1B 配色宪法**：`python3 pipeline/check_palette.py lectures/l11` — **0 errors**。
- **防回归红线**：`python3 pipeline/check_guardrails.py --strict-sub-coverage lectures/l11` 与 `intake/l11` — **0 errors, 0 warnings**。
- **时钟锁帧**：12 镜（`s25..s36`）与 `voice-manifest.json` 100% 精确对齐，`24,279 + 180 (s35 hold) = 24,459f`，与 MP4 实测总帧数零偏差。
- **连续浮点运动审计**：`experts.ts:61,168,169` 检出 3 处 `Math.floor`，均用于离散网格行列下标（`completeColumns`、`id/24`、`i/4`），运动坐标零取整跳格。

## 2. 多模态像素实审（15 关键帧）

抽帧覆盖 `s25`–`s36` 全部 12 镜、`s35` `PREHOLD`/`HOLD` 及幕尾帧，逐帧核验：
- **艺术设计与视觉装置**：`s25` Qwen2.5 Dense → MoE `(η, B)` 迁移、`s26` `E=64 / k=8` 专家池激活网格、`s27` Kimi K2 等损失 `L=1.5` 稀疏比曲线（`E/k = 8, 16, 32, 48, 64`）、`s28` `384 / 8 = 48` 路由专家 + 1 共享专家矩阵、`s29` Hunyuan-Large `5.6T / 58.1B` 激活参数缩放、`s30–s31` Llama 3 IsoFLOP 与 ARC-Challenge 正确答案 NLL/char、`s32` Dubey et al. 2024 暖纸卡双联图（含高亮圆环与标尺十字准线）、`s33–s34` MiniMax-01 Softmax / Lightning / Hybrid 双面板对比及 `7+1` 混合层架构、`s36` 数据覆盖与多样性双分支均构图精炼、信息密度适中。
- **提问镜 `s35_what_about_posttraining` 思考窗**：`PREHOLD` 零抢跑，进入 3.0s `HOLD` 后金色倒计时圆弧居中出现，与上方曲线/虚线及下方单行问题字幕留白充足，无遮挡。
- **字幕与收尾**：全部中文字幕单行完整清晰，幕尾平滑淡出。

## 3. 问题清单

- **Blocking**：无。
- **Non-blocking**：无。
