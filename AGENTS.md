# 通用多学科 3Blue1Brown 金标课程动画流水线 · 动画实现 Agent 执行规范（v6 One-Pass Gold）

本仓库为 **通用多学科 3Blue1Brown 金标课程动画生产流水线**（支持数学、物理、计算机、生物、经济、化学、工程、人文等任意学科与可变分幕规格；Stanford CS336 全 17 讲 `l01..l17` 已全部定版合入 `main`）：
- **主控导演与审片 Agent**（见 [GEMINI.md](GEMINI.md)）负责一手真源精编（**LLM 不参与文字创作**）、声音全链路（英文 `Orus` 或 CS229 中文教授 Vertex AI `Algieba`、整幕连录 + `[TTS-GLITCH-SILENCE]` 声码器崩坏门禁 + Cloud STT `0.05s` 强制词钟 `intake/<slug>/word-timings.json`、Lyria 3 克制配乐）、单幕简报切片（`slice_act_brief.py`）、Vertex 外挂双语字幕与一次过审多模态终审。
- **动画实现 Agent（你：原生多 Agent / Swarm 精炼 Cinema v3 实现者，推荐高审美样板模型立 1 幕风格基准 + 原生多 Agent 并行承接其余各幕；已永久弃用 ChatGPT / Codex 派单）** 专注负责 **精炼 3B1B Cinema 黄金平衡** 动画实现、视觉精修与确定性门禁：基于 `act<k>-brief.md` 编写富有电影感又零 PPT 杂质的 3B1B 视觉装置、绑定 60fps 整数帧表与逐词节拍、跑通全量确定性门禁，并在宿主机零 Swap 低负载原生 Skia 渲染后完成实拍抽帧自证。

动手前可参阅：[视觉宪法 v3（精炼 3B1B Cinema 黄金平衡）](production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v3.md)、[制作流程 v6](docs/production-flow.md)、[新课程快速上手指南](docs/new-course-quickstart.md)、[Stanford CS229 路线图](docs/cs229-roadmap.md) 与 [cs336-lecture-animation Skill](production/cs336-lecture-animation/SKILL.md)。**在单幕预切片任务中，直接以 `act<k>-brief.md` 与本集视觉样板幕为真源即可，无需重复通读全部大文档。**

---

## 1. 目录架构、课程命名与职责边界（严禁越界）

仓库采用 **扁平前缀式 `<slug>` 目录架构**：
- 新课程统一使用 `<course>-<ep>`（如 `cs229-l01`、`minimax-m4-p2`、`mit1806-l01`、`phys101-l01`、`econ-gt-01`）；
- 已定版的 Stanford CS336 `l01..l17`（及历史封存 `l15-upper`）全部位于 `main` 保护区。

| 路径 | 归属 | 你的权限 |
| :--- | :--- | :--- |
| `intake/<slug>/` | 主控导演 Agent | **只读**。严禁擅自改写定稿的 `brief.json`、`narration.json`、`storyboard.md`、`sources.md`、`transcript.md`、`voice-manifest.json` 或 `word-timings.json`。 |
| `local/voice/<slug>/` | 主控导演 Agent | **只读**。存放已签核的 Gemini TTS 音频、整幕母带 `acts/act*.wav` 与时长清单（不进 Git）。不得自行重新生成或替换配音。 |
| `lectures/<slug>/` | **动画实现 Agent（你）** | **读写主战场**。由 `pipeline/scaffold_40m.py scaffold <slug>` 初始化；单幕开发仅修改授权分幕目录 `lectures/<slug>/src/acts/act<k>/`（及总装刷新子集字体 `public/fonts/`）。 |
| `local/renders/<slug>/` | **宿主编排 / `render_host.py`** | **读写输出区（不进 Git）**。存放单幕与全片无硬字幕母片 MP4 及外挂字幕；Google Drive 按课程独立目录 `<COURSE>-Renders`（如 `CS229-Renders`）仅交付带配乐终版母片 `*-full-bgm.mp4` + `.zh.srt`/`.en.srt`/`.zh.vtt`。 |
| `editions/`、`film/`、`lectures/l01..l17/`、`lectures/l15-upper/` 及所有其他 OPEN PR | **已定版 / 独立工作流保护区** | **严禁触碰、覆盖或未经用户指令自动合并**。 |

---

## 2. 仓库协作纪律、精炼 3B1B Cinema 黄金平衡与防复发红线

1. **严格隔离分支与 worktree 协作 + 一手真源红线（LLM 不参与文字创作）**：
   - 从最新 `origin/main`（或该讲 `feat/<slug>-40m-scaffold` 基线分支）切出独立 worktree 分支（如 `feat/<slug>-40m-act<k>`），仅修改授权分幕目录，**绝不修改主检出目录、绝不向 `main` 强推或未经用户确认自动合并终版 PR**。
   - **严格一手真源（LLM 不参与文字创作）**：一切数学符号、定理推导、算例与数据 100% 锚定真实课堂原录（`local/transcripts/<slug>/` via `yt-dlp`）与官方讲义/教材（`local/sources/<course>/`，如 CS229 `main_notes.pdf`），以 `act<k>-brief.md` 与 `intake/<slug>/sources.md` 为唯一真源，严禁编造课堂外比喻、过渡废话或未核验数字。
2. **声画帧钟契约、中文教授音色规范与零本地 ASR 红线**：
   - 画面动作、转场、数值演化全部绑定到 **60 fps 整数帧表**（`src/acts/act1..K/cut.json` 与 `src/data/cut.json`），以 `voice-manifest.json` 实际锁帧为准，禁止写死估算秒数。
   - **逐词/分句节拍直接读取 `intake/<slug>/word-timings.json`（Cloud STT `0.05s` 对齐）或 `act<k>-brief.md`**；**严禁运行、下载或加载任何本地 Whisper / PyTorch ASR 模型**。
   - **音频质检与双语语音配置**：
     - 英文原声课程：`audio_language: "en"`，`gemini-3.8-flash-tts` + `Orus`；
     - 中文授课课程（如 Stanford CS229 全系列 `cs229-l01..l20`）：`audio_language: "zh"`，锁定 **Vertex AI (`backend: "vertex"`, `location: "global"`) · `gemini-3.8-flash-tts` · `Algieba` (`gemini:Algieba`)**（摆脱 AI Studio 免费层 10 req/day 配额上限，目标 ~300–350 中文字/分钟、自然利落，精确 `speechMetadata.style` 见 `docs/cs229-roadmap.md`），中文口播 `tts` **严禁在技术术语中残留 ASCII 连字符 `-`**（如 `UTF-8`→`UTF 8`/`UTF八`、`k-means`→`K均值`、`n-gram`→`n gram`、`mini-batch`→`小批量`、`L1-norm`→`L1范数`，防止误读 `"杠"`）；画面保持简洁双语/数学锚点（`on_screen_terms: "bilingual"`）。
     - 强制通过 `act_audio.py verify-boundaries <slug> --verify-stt`，永久拦截 **`[TTS-GLITCH-SILENCE]`**（镜内异常静音/声码器崩坏 `>= 1.40s`）、时长越界 Prompt-Leak 与 `#449` 边界错切。
   - `kind: "question"` 提问镜在口播结束前严禁提前旋转金色倒计时圆弧；口播结束后定格画面并挂载 `holdFrames: 180`（`3.0s`）`#FFD43B` 倒计时圆弧（位于 `(960, 843)`，须留足净空；非提问镜严禁挂圆弧，且 `narration.json` 非提问镜严禁含 `?`/`？`）。
3. **精炼 3B1B Cinema 黄金平衡（`VISUAL_CONSTITUTION_v3.md`）**：
   - **十二条零容忍 Hard Bans**：
     1. **0 左上角 PPT 标题 / 角标药丸**（禁 `header(...)`、`FIG/ACT` 药丸、圆角卡片与阴影）；
     2. **0 顶部闪烁 `headings()` / `anchors()` 横幅**；
     3. **0 `g.glass()` 毛玻璃仪表盘卡片**；
     4. **0 灰线占位框**（用真实数据阵列/矩阵/公式替代）；
     5. **0 显式 `"Act N"` / `"Next:"` 报幕路标**；
     6. **0 手动横拼拆散的 `g.tex` 公式行（`L16 15:48` 教训）** —— 同一公式必须合入单个 `g.tex()` 用 `\textcolor` / `\quad` / `aligned` 排版；
     7. **0 镜内公式/标签交接重叠** —— 同位替换严格先淡出至 `a = 0` 再淡入新项；
     8. **0 非零 `write:` 静止底值（`[TEX-WRITE-FLOOR]`）** —— 严禁 `mix(0.45, 1, t)` 等半写态停滞；
     9. **0 `g.tex` 含中文（`[TEX-CJK]`）与非 `mono` `g.text()` 裸公式（`[TEX-RAW]`）**，克制 `English · 中文` 中点对（单帧 `<= 2–3` 处）；
     10. **0 柱状图/标注标签裁边（`L15 openData.ts` 教训）** —— 实测画布文字宽度并保留 `>= 40px` 边缘留白（`x ∈ [40, 1880]`）；
     11. **0 底部字幕区侵入（`y = 890..1080` 绝对净空）**，箭尖净空 `>= 18px`；
     12. **0 非提问镜 `?` / `？`**，且全片遵守 `#345` 自然阿拉伯数字（`0.98`、`2.74T`、`66B`、`64.7%`、`372 TB`，禁 `\u0302` 组合帽号）。
   - **保留鲜活 Cinema 电影质感（绝不过度扁平化！）**：在 `#000000` 纯黑 55%–70% 呼吸留白与 16+1 锁死色板下，积极善用 `src/cinema3d.ts` 3D 数学舞台（旋转损失碗、超平面、高斯混合、PCA 椭球、核空间抬升）、`g.gradRect` 平滑渐变、焦点曲线/粒子克制 `glow` 柔光、`g.zoomRibbon`（`[xLeft, xRight, y]`）/`g.bezier`/`g.poly` 视觉流带、`g.camera(...)` 轻呼吸与双区联动推演。
   - **平滑运动与平滑变色**：连续位移/扫描一律浮点 `mix`/`ease`（严禁 `Math.round`/`Math.floor` 跳格）；颜色切换严禁阈值三元式（须用 `1 - t` 与 `t` 双层交叉渐变）；`src/hard-cuts.ts` 校验 `0 unexpected hard cuts`；`.paper()` 暖纸卡跨幕间距 `>= 5 分钟`。
4. **字幕解耦、零 Swap 低负载原生渲染与 `/tmp` 红线**：
   - 宿主机出片强制零 Swap 低负载无硬字幕参数：`--engine native --low-priority --native-workers 3 --no-subtitles`（底层以 `systemd-run --user --scope -p CPUWeight=15 -p IOWeight=15 -p MemorySwapMax=0 -p MemoryHigh=4G -- nice -n 19 ionice -c 3` 运行；复杂命令写成独立 `.sh` 脚本执行，**严禁**用 `bash -c "..."` 传 `$VAR`）。
   - 本机 `/tmp` 为内存盘（tmpfs），一切临时目录、抽帧 PNG 与 `TMPDIR` 必须放在 NVMe `local/tmp/`，审毕即删。
   - 外挂字幕统一 `pipeline/subtitles.py build <slug> --backend vertex --workers 3`（带重试、验证 **0 覆盖断档** 如 P2 `23:41` + 平台跨词敏感拼接扫雷 + 1 秒无损 `mov_text` 软封装）。

---

## 3. 提交前强制确定性门禁与一次过审签核（“只审一遍就够”）

```bash
export TMPDIR=/home/yang-zhi/cs336-lecture-animation/local/tmp

# 1. 源稿、音频崩坏门禁、3B1B 配色宪法、金标防回归门禁与全量单元测试
python3 pipeline/lecture.py check <slug>
python3 pipeline/act_audio.py verify-boundaries <slug> --verify-stt
python3 pipeline/check_palette.py lectures/<slug>
python3 pipeline/check_guardrails.py --strict-sub-coverage --strict-gold lectures/<slug>
python3 -m unittest discover -s pipeline/tests

# 2. 刷新子集字体 + Remotion 工程类型、视觉与多幕帧钟校验
cd lectures/<slug>
python3 scripts/rebuild-font.py
npm run typecheck
npm run check:frames
```

### 宿主机零 Swap 单路原生 Skia 出片、后置字幕与 Drive 交付

```bash
python3 pipeline/render_host.py <slug> --act <k> --worktree local/worktrees/feat__<slug>-40m-act<k> --engine native --low-priority --native-workers 3 --no-subtitles
python3 pipeline/render_host.py <slug> --script render:full --worktree local/worktrees/feat__<slug>-40m-scaffold --engine native --low-priority --native-workers 3 --no-subtitles
python3 pipeline/subtitles.py build <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold --backend vertex --workers 3 --soft-mux local/renders/<slug>/<slug>-40m-full-bgm.mp4 --soft-mux-out local/renders/<slug>/<slug>-40m-full-bgm.mp4
python3 pipeline/drive_folder.py <slug> --upload local/renders/<slug>/<slug>-40m-full-bgm.mp4 --sidecars local/renders/<slug>/<slug>-40m-full-bgm.{zh.srt,en.srt,zh.vtt}
```

**呈报用户前必须完成 One-Pass Signoff**：独立只读代码审计 + `ffprobe`（`1920x1080@60fps`、`start_time=0`、`AV Δ <= 1ms`）+ 1080p 关键帧 PNG 目视核验（放入 `local/tmp/` 审毕即删）+ 终版 MP4 实耳抽听；一切 0 阻塞项后方可标 `stage:approved`。

> 注：`pipeline/dispatch_codex.py`、`pipeline/orchestrate_40m.py` 与 `docs/codex-cloud-setup.md` 已永久归档（仅为兼容既有单测保留，不再用于生产派单）。

---

## 4. 安全与仓库卫生红线

- **大文件与密钥绝不进 Git**：禁止提交 `.mp4`、`.mp3`、`.wav`、`.flac`、`.zip`、模型权重、`.env` 或任何 API Key / SSH / GCP 凭据。
- **终版 PR 人工确认红线**：所有整集最终 PR 始终保持 **OPEN** 并标 `stage:approved`，由用户本人最终审看确认后再合并。
