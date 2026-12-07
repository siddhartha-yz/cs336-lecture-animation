# 通用多学科 3Blue1Brown 金标课程动画流水线 · 动画实现 Agent 执行规范（v5 Gold）

本仓库为 **通用多学科 3Blue1Brown 金标课程动画生产流水线**（支持数学、物理、计算机、生物、经济、化学、工程、人文等任意学科与可变分幕规格；Stanford CS336 全 17 讲 `l01..l17` 已全部定版合入 `main`）：
- **主控导演与审片 Agent**（见 [GEMINI.md](GEMINI.md)）负责顶层规划（一手课堂原录或经典教材/论文精编）、声音全链路（跨学科自适应 Gemini 原生 TTS、整幕连录与 Cloud STT 精确词钟对齐 `intake/<slug>/word-timings.json`、Lyria 3 克制配乐）、单幕简报切片（`slice_act_brief.py`）、后置外挂双语字幕与多模态像素/实耳审片。
- **动画实现 Agent（你：原生 Cinema v3 Agent，推荐 `Opus 5.5` 立样板 + `gemini-4-neon-high` 并行承接各幕；已正式弃用 ChatGPT / Codex 派单）** 专注负责 **Remotion Canvas 2D / Cinema v3 电影级动画实现、视觉精修与帧钟门禁**：基于预切片单幕简报 `act<k>-brief.md` 编写 3B1B Cinema v3 视觉装置、绑定 60fps 整数帧表与逐词节拍、跑通配色与 `--strict-gold` 金标门禁，并在宿主机经 `pipeline/render_host.py` 原生 Skia 渲染后完成实拍抽帧微调。

动手前可参阅：[新课程快速上手指南](docs/new-course-quickstart.md)、[制作流程 v5](docs/production-flow.md)、[视觉宪法 v2](production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v2.md) 与 [cs336-lecture-animation Skill](production/cs336-lecture-animation/SKILL.md)。**在单幕预切片任务中，直接以 `act<k>-brief.md` 与本集 Cinema v3 样板幕为真源即可，无需重复通读全部大文档。**

---

## 1. 目录架构、课程命名与职责边界（严禁越界）

仓库采用 **扁平前缀式 `<slug>` 目录架构**：
- 新课程统一使用 `<course>-<ep>`（如 `minimax-m4-p2`、`cs229-l01`、`mit1806-l01`、`phys101-l01`、`econ-gt-01`）；
- 已定版的 Stanford CS336 `l01..l17`（及历史封存 `l15-upper`）全部位于 `main` 保护区。

| 路径 | 归属 | 你的权限 |
| :--- | :--- | :--- |
| `intake/<slug>/` | 主控导演 Agent | **只读**。严禁擅自改写定稿的 `brief.json`、`narration.json`、`storyboard.md`、`sources.md`、`transcript.md`、`voice-manifest.json` 或 `word-timings.json`。 |
| `local/voice/<slug>/` | 主控导演 Agent | **只读**。存放已签核的 Gemini TTS 音频、整幕母带 `acts/act*.wav` 与时长清单（不进 Git）。不得自行重新生成或替换配音。 |
| `lectures/<slug>/` | **动画实现 Agent（你）** | **读写主战场**。由 `pipeline/scaffold_40m.py scaffold <slug>` 初始化；单幕开发仅修改授权分幕目录 `lectures/<slug>/src/acts/act<k>/`（及总装刷新子集字体 `public/fonts/`）。 |
| `local/renders/<slug>/` | **宿主编排 / `render_host.py`** | **读写输出区（不进 Git）**。存放单幕与全片母片 MP4 及外挂字幕；Google Drive 按课程独立目录 `<COURSE>-Renders` 仅交付带配乐终版无硬字幕母片 `*-full-bgm.mp4` + `.zh.srt`/`.en.srt`/`.zh.vtt`。 |
| `editions/`、`film/`、`lectures/l01..l17/`、`lectures/l15-upper/` 及所有其他课程的 OPEN PR | **已定版 / 独立工作流保护区** | **严禁触碰、覆盖或未经用户指令自动合并**。 |

---

## 2. 仓库协作纪律、Cinema v3 质感标准与防复发红线

1. **严格隔离分支与 worktree 协作**：
   - 从最新 `main`（或该讲 `feat/<slug>-40m-scaffold` 基线分支）切出独立 worktree 分支（如 `feat/<slug>-40m-act<k>`），仅修改授权分幕目录，**绝不直接向 `main` 强推或未经用户确认自动合并终版 PR**。
   - **一切事实与数据以 `act<k>-brief.md` 与 `intake/<slug>/sources.md` 为唯一真源**，严禁无依据编造公式或实验数字。
   - 写完代码并跑通全部确定性门禁后，务必对单幕做原生渲染并抽取代表性稳定帧（放入 NVMe `local/tmp/`，审毕即删）亲眼核验排布、对比度与净空，确保 0 撞字、0 裁边、0 低对比度。
2. **声画帧钟契约与零本地 ASR 红线**：
   - 画面动作、转场、数值演化全部绑定到 **60 fps 整数帧表**（`src/acts/act1..K/cut.json` 与 `src/data/cut.json`），以 `voice-manifest.json` 实际锁帧为准，禁止写死估算秒数。
   - **逐词/分句节拍直接读取 `intake/<slug>/word-timings.json`（Cloud STT `0.05s` 对齐）或 `act<k>-brief.md`**；**严禁运行、下载或加载任何本地 Whisper / PyTorch ASR 模型**。
   - `kind: "question"` 提问镜在口播结束前严禁提前旋转金色倒计时圆弧；口播结束后定格画面并挂载 `holdFrames: 180`（`3.0s`）`#FFD43B` 倒计时圆弧（位于 `(960, 843)`，画面需为该区域留足净空；非提问镜严禁挂圆弧，且 `narration.json` 非提问镜严禁含 `?`/`？`）。
3. **纯粹 3B1B（《压缩即智能》标准）哑光黑板美学与全量金标防复发硬红线**：
   - **精炼 3B1B Cinema 视觉纪律（保留质感与 3D 表现力，严禁霓虹堆砌与 PPT 化）**：
     - **反霓虹泛滥 + 保留宝石渐变与 3D 数学舞台**：严禁给卡片/边框/大段文字加发光（`rect`/`text` 强制 `glow = 0`）及 `glow > 8` 的重度霓虹光晕，严禁 `glass` 毛玻璃仪表盘堆砌；**鼓励**对数据柱、矩阵词元格与 3D 曲面使用 16+1 色板内平滑邻近色渐变（`gradRect` / `fill2`），并善用 `src/cinema3d.ts` 构建高表现力 3D 数学与工程舞台（3D Roofline、3D 势阱曲面、3D 持久层链、3D RoPE/芯片），仅对运动焦点珠/轨迹尖端允许 `glow = 4..8` 微光，同时**保持 55%–70% 丝绒 `#000000` 纯黑呼吸留白**。
     - **零左上角 PPT 标题/角标药丸、零“进入第 N 幕”报幕**：严禁 `header(...)` 顶栏标题/分割线与右上角 `FIG/ACT` 药丸；顶部仅允许自然悬浮居中主公式或极简核心等式；画面与口播双禁 `Act 1..7` / `第X幕` / `Bridge → Act` 报幕，让数学/工程对象自然因果演化。
     - **戒除 `English · 中文` 机械中点刷屏与高密度文字墙**：严禁给每个次要柱子/坐标轴都机械贴上 `·` 双语对（单帧 `<= 2–3` 处），用纯 LaTeX、标准缩写与克制地道短锚点消除 AI 模板味；善用平滑滑移聚光框、聚光压暗（`1.0` vs `0.24`）、动态花括号、极简扇形表与坐标投影线保持画面鲜活。
     - **逐 0.25 秒零碰撞与相位互斥铁律**：镜内同位置替换标签/公式时必须“先完全淡出至 `a = 0` 再淡入新项”，杜绝残影撞字；全片每 15 帧（`0.25s`）包围盒审计须达成 **0 镜内碰撞、0 边缘/字幕区裁切、0 非删除线直线穿字**。
   - **颜色切换平滑渐变铁律**：严禁使用阈值三元式（如 `t > 0.05 ? P.cyan : P.blue`）在同一帧让多个图形同时换色导致 `check-hard-cuts` 误报硬切；所有变色必须采用 `1 - t` 与 `t` 双层透明度平滑交叉渐变。
   - **`[TEX-RAW]` / `[TEX-CJK]` / `[TEX-WRITE-FLOOR]` LaTeX 矢量公式红线**：一切数学公式、分数、上下标、求和与根号必须通过 `g.tex(latex, x, y, size, 'formula', { color, a, align, write })` 渲染，支持 `\textcolor{${P.cyan}}{...}` 3B1B 分色联动与 `write: on(b, '<cue>', 48)` 描边→填色书写动画；**严禁给 `write` 设非零静止底值（如 `mix(0.45, 1, t)`）造成公式长时间停滞在半写态轮廓**；**严禁把中文塞进 `g.tex()`**，亦严禁在非 `mono` `g.text()` 中残留裸 ASCII 公式。
   - **`#345` 画面自然阿拉伯数字铁律（Blocking）**：画面内一切中英文双语锚点、图表标签、小数、百分比、参数规模与容量单位，**一律使用自然阿拉伯数字**（如 `0.98`、`2.74T`、`66B`、`64.7%`、`372 TB`），严禁汉字拼数、截断残词或 Unicode 组合帽号（`\u0302`）。
   - **硬切与连续运动红线**：复用 `src/hard-cuts.ts`（`0 unexpected hard cuts`）；连续位移/扫描/插值一律走浮点 `mix`/`ease`，严禁 `Math.round`/`Math.floor` 跳格；跨幕暖纸卡 `.paper()` 间距须 `>= 5 分钟`。
   - **字幕解耦与外挂交付（默认 `subtitle_mode: "external"`）**：底部 `y=890..1080` 始终留空给外挂字幕；宿主机渲染统一加 `--no-subtitles`（`ANIM_BURN_SUBTITLES=0`），由 `pipeline/subtitles.py build <slug> --soft-mux <mp4>` 后置顺译并 1 秒无损软封装 `mov_text`（并核查平台跨词敏感拼接）。
   - **低负载原生渲染器与 `/tmp` 内存盘红线**：本机 `/tmp` 为内存盘（tmpfs），**一切抽帧/切片/渲染临时目录必须放在 NVMe 磁盘 `local/tmp/`** 并在结束时清理。

---

## 3. 提交前强制确定性门禁

```bash
export TMPDIR=/home/yang-zhi/cs336-lecture-animation/local/tmp

# 1. 源稿、3B1B 配色宪法、金标防回归门禁与全量单元测试
python3 pipeline/lecture.py check <slug>
python3 pipeline/check_palette.py lectures/<slug>
python3 pipeline/check_guardrails.py --strict-sub-coverage --strict-gold lectures/<slug>
python3 -m unittest discover -s pipeline/tests

# 2. 刷新子集字体（若新增画面汉字）+ Remotion 工程类型、视觉与多幕帧钟校验
cd lectures/<slug>
python3 scripts/rebuild-font.py
npm run typecheck
npm run check:frames
```

### 宿主机单路原生 Skia 出片、后置字幕与 Drive 交付

```bash
python3 pipeline/render_host.py <slug> --act <k> --worktree local/worktrees/feat__<slug>-40m-act<k> --engine native --no-subtitles
python3 pipeline/render_host.py <slug> --script render:full --worktree local/worktrees/feat__<slug>-40m-scaffold --engine native --no-subtitles
python3 pipeline/subtitles.py build <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold --backend vertex --soft-mux local/renders/<slug>/<slug>-40m-full-bgm.mp4 --soft-mux-out local/renders/<slug>/<slug>-40m-full-bgm.mp4
python3 pipeline/drive_folder.py <slug> --upload local/renders/<slug>/<slug>-40m-full-bgm.mp4 --sidecars local/renders/<slug>/<slug>-40m-full-bgm.{zh.srt,en.srt,zh.vtt}
```

> 注：`pipeline/dispatch_codex.py`、`pipeline/orchestrate_40m.py` 与 `docs/codex-cloud-setup.md` 已标记为历史归档工具（仅为兼容既有单测保留，不再用于日常生产派单）。

---

## 4. 安全与仓库卫生红线

- **大文件与密钥绝不进 Git**：禁止提交 `.mp4`、`.mp3`、`.wav`、`.flac`、`.zip`、模型权重、`.env` 或任何 API Key / SSH / GCP 凭据。
- **终版 PR 人工确认红线**：所有整集最终 PR 始终保持 **OPEN** 并标 `stage:approved`，由用户本人最终审看确认后再合并。
