# L14 Act 2 多模态审片报告（R1）

- **对象**：`feat/l14-40m-act2` @ `f25e205`
- **审片母片**：`local/renders/l14/l14-40m-act2.mp4`（`23M`, `1920x1080`, `60fps`, `25,318` 帧 / `421.97s`）
- **审片结论**：**APPROVE（0 Blocking / 0 Non-blocking）**

## 1. 静态门禁、边界与帧钟校验
- **Diff 边界**：`git show --stat f25e205` 仅改动 `lectures/l14/src/acts/act2/` 下 8 个文件（`budget.ts`, `cut.json`, `examples.ts`, `experiment.ts`, `filters.ts`, `ink.ts`, `runs.ts`, `scenes.ts`），未触碰 `intake/`、`pipeline/` 或其他幕。
- **配色宪法**：`python3 pipeline/check_palette.py lectures/l14` → **PASS（0 errors）**。
- **防回归红线**：`python3 pipeline/check_guardrails.py --strict-sub-coverage lectures/l14`（及 `intake/l14`）→ **PASS（0 errors, 0 warnings）**。
- **平滑位移静态扫描**：`lectures/l14/src/acts/act2/` 无 `Math.round`/`Math.floor`/`Math.ceil` 离散跳格隐患。
- **音画与帧钟锁定**：
  - 12 镜（`01_language_gate` – `12_confidence_and_c`）逐镜帧数与 `intake/l14/voice-manifest.json` 100% 精确一致：`25,138` 口播帧 + `180` 提问静默帧（`09_one_cutoff` `holdFrames=180`）= **`25,318` 帧**。
  - `ffprobe`：video `421.9667s` / AAC `421.9660s`，`start_time=0.000000`，**AV Δ = `0.7ms`**。

## 2. 多模态逐帧像素实审（15 帧）
抽取全部 12 镜代表帧 + `09_one_cutoff` `PREHOLD`/`HOLD` 对比帧 + 末帧共 15 张 1080p PNG（全部位于 `local/tmp/review-l14-act2/`，审毕已清理）：
- **01–04（语言门控与数学域筛选）**：`fastText lid.176` 语言分类门控、中英/西英语码转换实例（`Feliz Navidad ... Merry Christmas`）、OpenWebMath（LaTeX/KenLM/fastText）三阶段滤网与阈值刻度（`0.17` / `0.8` → `14.7B tokens`）层次清晰，标签与边框留白充足。
- **05–08（质量与毒性分类器）**：GPT-3 词级分类器 `P(keep)` 帕累托采样曲线、Phi-1 教育价值筛网、HumanEval 基准对比（`96K → 12.19%`）与 Dolma fastText Jigsaw 毒性门控构图利落，无重叠截断。
- **09（提问镜 `one_cutoff`）**：`Short run` vs `Long run` 阈值线（`0.9`）对比清楚；`PREHOLD` 帧无提前抢跑倒计时圆弧，`HOLD` 帧金色倒计时圆弧居中悬停于单行中文问题（`面对相同的网页和分数，这两个人为什么有理由把线画在不同的地方?`）上方，留白与呼吸感极佳。
- **10–12（算力预算与实验复现）**：`d512 · 157M` / `100 WARCs` / `eval/lima/loss`（Michael Ryan · Stanford CS336）多轮 epoch 损失曲线、DCLM（`97.6M/pass`）vs Resiliparse（`4.42B/pass`）语料池尺度对比，以及单次训练复现（`one training run` vs `unrun`）收束清晰；末帧平滑淡出，无残影。

## 3. 阻塞项与建议
- **Blocking**：无。
- **Non-blocking**：无。
- 可直接合并 `feat/l14-40m-act2` 至 `feat/l14-40m-scaffold`。
