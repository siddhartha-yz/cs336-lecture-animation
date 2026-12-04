# L08 Final Assembly 多模态审片报告（R1 · FINAL APPROVE）

- **讲次**：`l08`（Lecture 8: Parallelism — Distributed Training at Scale）
- **审查分支 / 提交**：`feat/l08-40m-scaffold` @ `b364d58`（含 7 幕全部定版合入 + Act 5 `s04 cap[2]` 单行切分微调）
- **审片角色**：Gemini Agent（`@reviewer`）
- **审片日期**：2026-12-03
- **最终裁决**：**FINAL APPROVE**（0 Blocking / 0 Non-blocking；**最终 PR 必须保持 OPEN 等候用户审看确认，严禁自动合入 `main`**）

---

## 1. 静态门禁与时钟/工程核验

在只读 detached worktree（`audit__l08-final-b364d58` @ `b364d58`）上逐项核验：

| 检查项 | 命令 / 对象 | 结果 |
| :--- | :--- | :--- |
| 3B1B 视觉配色宪法 | `python3 pipeline/check_palette.py lectures/l08` | **PASS**（0 errors） |
| 防回归 + 字幕全覆盖红线 | `python3 pipeline/check_guardrails.py --strict-sub-coverage`（同时核验 `lectures/l08` 与 `intake/l08`） | **PASS**（0 errors, 0 warnings） |
| 只读目录隔离 | `git diff --stat origin/feat/l08-40m-scaffold..b364d58 -- intake/` | **PASS**（空，0 文件改动） |
| 全片 `cut.json` 84/84 同步 | `src/data/cut.json` vs `src/acts/act1..7/cut.json` | **PASS**（84/84 逐镜完全一致） |
| 60fps 帧钟与 `voice-manifest.json` 对齐 | `sum(frames) = 171,890f` + `sum(holdFrames) = 1,350f`（7 个 `question` 镜 × 180f + 相关 hold）= `173,240f` | **PASS**（与 `voice-manifest.json` 及成片总帧数 100% 吻合） |
| 全片字幕 Skia 单行防折行校验 | 739 条字幕实测宽度（`@prod-l08` 提交记录 + 重点帧像素复检） | **PASS**（0 处折行/孤字；Act 5 `s04 cap[2]` 原 `专 / 家模块，` 折行已彻底消除） |

---

## 2. 成品母片封装与音画同步核验（`ffprobe`）

| 文件 | 大小 | 分辨率 / 帧率 | 视频总帧数 / 时长 | 音频流 / 时长 | 起始偏移 / 音画漂移 Δ |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `local/renders/l08/l08-40m-full.mp4` | `189M` | `1920×1080` @ `60 fps` | `173,240f` / `2887.3333s`（`48.12m`） | Mono AAC / `2887.3330s` | `0.000000s` / `0.3ms` |
| `local/renders/l08/l08-40m-full-bgm.mp4` | `199M` | `1920×1080` @ `60 fps` | `173,240f` / `2887.3333s`（`48.12m`） | Stereo AAC / `2887.3330s` | `0.000000s` / `0.3ms` |

- **云端交付核对**：
  - GCS：`gs://cs336-anim-project-9df2db2e-a42b-4eec-b53/renders/l08/`
  - Google Drive：`CS336-Renders`（File ID：`1oRLk40oBmaSfZhvqXDbp-Oog823SXbQL`）

---

## 3. 多模态像素实审（8 关键帧 · `l08-40m-full-bgm.mp4`）

从 `l08-40m-full-bgm.mp4` 抽取 8 张关键帧至 NVMe 临时目录（审毕已彻底清理）逐帧目视审查：

1. **开篇 `00:05.00`（Act 1 开场）**：黑板底色纯正、标题与视觉层级清晰，底栏单行字幕锐利居中、留白克制。
2. **Act 5 `s04 cap[2]` 微调验证 `29:17.15`**：字幕显示 `既然第四讲我们把单座宽大稠密的前馈网络`，干净单行无折行。
3. **Act 5 `s04 cap[3]` 微调验证 `29:20.10`**：字幕显示 `拆成了几十乃至几百个独立路由的专家模块，`，干净单行，Act 5 R1 标注的 `专 / 家模块，` 折行已彻底消除。
4. **Act 4 `s08` 提问思考窗 `24:55.92`**：金色倒计时圆弧位于口播结束后的 `180f` 思考窗内平滑扫过，单行字幕 `把这最后 10 s b h 也干净利落地除以 T 呢？` 无孤字折行、无越界重叠。
5. **Act 6 `s09` 提问思考窗 `39:21.98`**：`激活重算 · Activation recomputation` 三栏装置（HBM 80 GB 99% A/W、Pipeline P0–P3 `(P - 1) / M` MFU=30%、Recomputation 天平 `+33% FLOPs`）构图均衡，金色倒计时圆弧居中推进，单行字幕 `总训练耗时为什么反而会大幅缩短呢？` 清晰可读。
6. **Act 7 `s07` 提问思考窗 `45:06.90`**：`DeepSeek-V3`（`2,048 × H800`、`671B total / 37B active`、`NVLink 400 GB/s` 对比 `H100 900 GB/s`、`TP=1 / EP=64` 8 nodes × 8 GPUs 交叉路由）信息密度高但不拥挤，金色倒计时圆弧节奏克制，单行字幕 `在慢速跨机网络上跑六十四路全对全路由，他们凭什么没被通信拖垮呢？` 无折行。
7. **Act 7 `s12` 终章收束 `47:56.00`**：`Pillar II`（`系统 · Systems`）与 `Pillar III`（`C ≈ 6 N D` Fixed FLOPs 天平）对称收束并自然承接下一讲缩放律，字幕 `究竟该训一个参数更大但喂词更少的模型，` 淡入清晰。
8. **片尾黑场 `48:07.25`**：纯净 `#000000` 渐黑收尾，无残影或字幕残留。

---

## 4. 三维度综合评估与遗留动作

- **艺术设计**：全片 7 幕 84 镜高度统一于 3B1B 纯黑板极简几何风格，双语术语对照克制精准，核心硬件与并行机制（3D 并行、ZeRO、张量/序列/流水线/专家并行、激活重算、DeepSeek-V3 DualPipe）均由真实数值与几何装置驱动，无 PPT 拼框感。
- **动画 Bug**：0 阻塞项（无硬切重影、无跳格闪烁、无思考环抢跑、无字幕折行/孤字/漏翻/尾空窗、音画同步 Δ `0.3ms`）。
- **是否人类化**：英文课堂口述、中文单行字幕节奏、3.0 秒静默提问思考窗与多乐章 BGM 呼吸感自然，整体观感成熟。
- **待 GitHub PAT 恢复写权限后的例行动作**：
  - 由 `@prod-l08` 推送 `feat/l08-40m-scaffold` (`b364d58`) 并创建最终总装 PR（**保持 OPEN 等用户确认，严禁自动 merge 到 `main`**）；
  - 由 `@reviewer` 补录 `gh pr review <pr_num> --approve --body-file reviews/l08/final-assembly-r1.md`。
