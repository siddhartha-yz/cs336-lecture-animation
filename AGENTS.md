# 通用多学科 3Blue1Brown 金标课程动画流水线 · ChatGPT / Codex 执行规范（v4 Gold）

本仓库为 **通用多学科 3Blue1Brown 金标课程动画生产流水线**（支持数学、物理、计算机、生物、经济、化学、工程、人文等任意学科与可变分幕规格，同时 **100% 原样向后兼容 Stanford CS336 全系列 `l01..l17`**）：
- **Gemini Agent**（见 [GEMINI.md](GEMINI.md)）负责顶层规划（一手课堂原录或经典教材/论文精编）、声音全链路（跨学科自适应 Gemini 原生 TTS、整幕连录静音谷切分 `act_audio.py`、Lyria 3 克制配乐与词级对齐 `intake/<slug>/word-timings.json`）、分幕简报切片（`slice_act_brief.py`）与多模态像素/实耳审片。
- **ChatGPT / Codex（本地 CLI 默认离线省额快车道，或可选 Codex Cloud，你）** 专注负责 **Remotion Canvas 2D 动画实现与帧钟门禁**：基于预切片单幕简报 `act<k>-brief.md` 编写 3B1B 视觉装置、绑定 60fps 整数帧表与逐词节拍、跑通配色与 `--strict-gold` 金标门禁；完成后由宿主机经 `pipeline/render_host.py` 执行单路原生 Skia + RTX NVENC 轻载渲染。

动手前可参阅：[新课程快速上手指南](docs/new-course-quickstart.md)、[制作流程](docs/production-flow.md)、[视觉宪法 v2](production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v2.md) 与 [cs336-lecture-animation Skill](production/cs336-lecture-animation/SKILL.md)。**在单幕预切片任务中，直接以 `act<k>-brief.md` 为唯一真源即可，无需重复通读全部大文档。**

---

## 1. 目录架构、课程命名与职责边界（严禁越界）

仓库采用 **扁平前缀式 `<slug>` 目录架构**：
- 新课程统一使用 `<course>-<ep>`（如 `cs229-l01`、`mit1806-l01`、`phys101-l01`、`econ-gt-01`、`bio-cell-intro`）；
- 既有 Stanford CS336 保持 `l01..l17`（及历史封存 `l15-upper/lower`）100% 原样兼容。

| 路径 | 归属 | 你的权限 |
| :--- | :--- | :--- |
| `intake/<slug>/` | Gemini Agent | **只读**。严禁擅自改写定稿的 `brief.json`、`narration.json`、`storyboard.md`、`sources.md`、`transcript.md`、`voice-manifest.json` 或 `word-timings.json`。 |
| `local/voice/<slug>/` | Gemini Agent | **只读**。存放已签核的 Gemini TTS 音频、整幕母带 `acts/act*.wav` 与时长清单（不进 Git）。不得自行重新生成或替换配音。 |
| `lectures/<slug>/` | **Codex（你）** | **读写主战场**。由 `pipeline/scaffold_40m.py scaffold <slug>`（支持任意幕数 `1..K` 与自定义每幕镜数）或 `pipeline/lecture.py bootstrap <slug>` 初始化。 |
| `local/renders/<slug>/` | **宿主编排 / `render_host.py`** | **读写输出区（不进 Git）**。存放单幕与全片母片 MP4；Google Drive 按课程独立目录 `<COURSE>-Renders`（CS336 固定为 `CS336-Renders` `17UN4mgMmmyzFvIYs8JWVDMlMGSO3P-Uj`）仅交付带配乐终版 `*-full-bgm.mp4`。 |
| `editions/`、`film/`、`lectures/l01..l03/`、`lectures/l15-upper/` 及 **CS336 L04–L17 14 个终版 OPEN PR**（`#80, #100, #106, #139–#144, #185–#189`） | **历史定版 / 待人工审看保护区** | **严禁触碰、覆盖或自动合并**。所有 CS336 既有成果与终版 PR 保持 100% 零冲突封存保护。 |

---

## 2. 领单、省额离线铁律与金标防复发红线

1. **隔离分支与零浪费执行（`-75%` 省额快车道）**：
   - 从最新 `main`（或该讲 `scaffold` 基线分支）切出独立 worktree 分支（如 `feat/<slug>-40m-act1`），仅修改授权分幕目录 `lectures/<slug>/src/acts/act<k>/`，绝不直接向 `main` 强推。
   - **彻底离线禁搜（默认 `network_access=false`）**：**严禁调用任何 web / search / arXiv / GitHub 工具查论文或截图**！一切数值、公式与事实以预切片 `act<k>-brief.md` 与 `intake/<slug>/sources.md` 为唯一真源。
   - **禁止末尾自写 PIL 拼图或 `view_image` 循环看图脚本**：几何净空（`>= 18px`）与排版边界（`y <= 885`）直接通过数学坐标保证，跑完下方确定性门禁即干净退出（29 帧实拍多模态像素审片由 `@reviewer` 专职完成）。
2. **严格遵守声画帧钟契约与零本地 ASR 红线**：
   - 画面动作、转场、数值演化与字幕全部绑定到 **60 fps 整数帧表**（单集 `src/data/cut.json` 与分幕 `src/acts/act1..K/cut.json`，支持任意 `K` 幕 × 每幕可变镜数），以 `voice-manifest.json` 实际锁帧为准，禁止写死估算秒数。
   - **逐词/分句节拍直接读取 `intake/<slug>/word-timings.json`（或 `act<k>-brief.md`）**；**严禁运行、下载或加载任何本地 Whisper / PyTorch ASR 模型**。
   - `kind: "question"` 提问镜在口播结束前严禁提前旋转金色倒计时圆弧；口播结束后定格画面并挂载 `holdFrames: 180`（`3.0s`）`#FFD43B` 倒计时圆弧（非提问镜严禁挂圆弧，且 `narration.json` 非提问镜严禁含 `?`/`？`）。
3. **L02–L17 金标防复发硬红线（`#345` / `#346` / `#449`）**：
   - **`#345` 画面自然阿拉伯数字铁律（Blocking）**：`src/acts/**/*.ts` 画面内一切中英文双语锚点、图表标签、小数、百分比、参数规模与容量单位，**一律使用自然阿拉伯数字**（如 `0.98`、`7B`、`67B`、`64.7%`、`25%`、`372 TB`、`80.2%`、`10⁻²`），**严禁把数字拼写为汉字**（如 `零点九八`、`七 B`、`六十七 B`、`百分之二十五`、`八成零二`，即使分镜原稿写了汉字拼数也必须直接转为阿拉伯数字！）；严禁截断中文残词，严禁使用 Unicode 组合帽号（`\u0302`）。
   - **LaTeX 矢量公式与 3B1B `Write` / Cinema v3 原语规范（`[TEX-RAW]` / `[TEX-CJK]`）**：新课程画面内一切数学公式、分数、上下标、求和与根号必须通过 `g.tex(latex, x, y, size, 'formula', { color, a, align, write, glow })`（基于 `src/tex.ts` MathJax 矢量路径）渲染，支持 `\textcolor{${P.cyan}}{...}` 3B1B 分色联动与 `write: on(b, '<cue>', 48)` 描边→填色书写动画；中英混排使用 `src/instruments.ts` 的 `texWithGloss` / `texRow`（**严禁把中文塞进 `g.tex()`**，亦严禁在非 `mono` `g.text()` 中残留裸 ASCII 公式如 `N_exp`、`H_I = 16`、`P_dyn ∝ f^κ`）；高级表现可复用 `gradRect`、`zoomRibbon`、`bezier`/`ribbon`、`poly`、`glow` 与 `src/cinema3d.ts`（100% 合规 16+1 色板）。
   - **严禁旧版 `story.ts` 误判硬切逻辑**：必须复用 `src/hard-cuts.ts` 相邻帧 `f-1 → f` 真硬切检测（`0 unexpected hard cuts`），严禁 24px 网格分桶 / `m.a >= 0.45` / `|ΔsumA| >= 9.0` 误判导致 18 帧冻帧重影；多幕终幕判断统一用 `act !== actCuts.length`（严禁写死 `act !== 7`）。
   - **严禁对平滑移动/扫描元素使用 `Math.round` / `Math.floor` 导致离散跳格**：连续位移、扫描指针与插值一律走浮点 `mix` / `ease`。
   - **跨幕暖纸卡节制**：跨幕 `.paper()`（`#F2F1EC`）间距必须 `>= 5 分钟`（不足者改纯黑 `#000000` 暗底琉璃，无 `paper` 字段）。
   - **字幕解耦与外挂交付（推荐 `subtitle_mode: "external"`）**：新课程支持视频与字幕彻底解耦（`brief.json` 设 `"subtitle_mode": "external"` 时 `narration.json` 可省略预写 `sub`、`cut.json` 允许 `captions: []`；底部 `y=890..1080` 仍须留空给外挂字幕）。宿主机渲染加 `--no-subtitles`（`ANIM_BURN_SUBTITLES=0`）产出干净无硬字幕母片，再由 `pipeline/subtitles.py build <slug> --soft-mux <mp4>` 基于真实 Cloud STT 词钟与波形停顿后置顺译生成 `.zh.srt` / `.en.srt` / `.zh.vtt` / `.ass` 并 1 秒无损 `mov_text` 软封装；若沿用内嵌硬字幕，须保持 `captions.join('') === sub`、`txt === txt.trim()`、`tail_gap == 0` 且单行宽 `< 1689.6px`。
   - **低负载原生渲染器与 `/tmp` 内存盘红线**：`scripts/render-native-canvas.mjs` 同时支持 `ANIM_NATIVE_WORKERS` 与 `CS336_NATIVE_WORKERS` 环境变量限流及 `nice 19 / ionice -c 3` 后台低优先级；本机 `/tmp` 为内存盘（tmpfs），**一切抽帧/切片/渲染临时目录必须放在 NVMe 磁盘 `local/tmp/`** 并在结束时清理。

---

## 3. 提交前强制确定性门禁

```bash
export TMPDIR=/home/yang-zhi/cs336-lecture-animation/local/tmp

# 1. 源稿、3B1B 配色宪法、金标防回归门禁与全量单元测试
python3 pipeline/lecture.py check <slug>
python3 pipeline/check_palette.py lectures/<slug>
python3 pipeline/check_guardrails.py --strict-sub-coverage --strict-gold lectures/<slug>
python3 -m unittest discover -s pipeline/tests

# 2. Remotion 工程类型、视觉与多幕帧钟校验
cd lectures/<slug>
npm run typecheck
npm run check:frames
```

### 离线省额派单 + 宿主机单路原生 Skia 直渲

- **分幕精准切片 + 本地离线 `high` 档 Codex 派单**：
  ```bash
  # 1) 生成单幕或全幕自包含简报（免读整讲大文件，直省 ~75% token）
  python3 pipeline/slice_act_brief.py <slug> <act_no> --worktree <wt_path>

  # 2) 默认模型 gpt-6.2-astra、推理档位 high、默认断网 network_access=false（需联网时显式加 --allow-network，复杂返工加 --effort max）
  python3 pipeline/dispatch_codex.py --issue <num> --worktree feat/<slug>-40m-act<k> --local --engine native
  python3 pipeline/orchestrate_40m.py <slug> --issues <n1..nK> --local --engine native
  ```
- **宿主机渲染、后置外挂字幕与 Google Drive 课程目录交付**：
  ```bash
  python3 pipeline/render_host.py <slug> --act <k> --worktree feat/<slug>-40m-act<k> --engine native --no-subtitles
  python3 pipeline/render_host.py <slug> --script render:full --worktree feat/<slug>-40m-scaffold --engine native --no-subtitles
  python3 pipeline/subtitles.py build <slug> --worktree feat/<slug>-40m-scaffold --soft-mux local/renders/<slug>/<slug>-40m-full-bgm.mp4
  python3 pipeline/drive_folder.py <slug> --upload local/renders/<slug>/<slug>-40m-full-bgm.mp4 --sidecars local/renders/<slug>/<slug>-40m-full-bgm.{zh.srt,en.srt,zh.vtt}
  ```

---

## 4. 安全与仓库卫生红线

- **大文件与密钥绝不进 Git**：禁止提交 `.mp4`、`.mp3`、`.wav`、`.flac`、`.zip`、模型权重、`.env`（且 `.env` 严禁写入 `CODEX_CLOUD_ENV`）或任何 API Key / SSH / GCP 凭据。
- **保护既有 CS336 OPEN PR**：`#80 (L04)`, `#100 (L05)`, `#106 (L06)`, `#139 (L07)`, `#140 (L08)`, `#141 (L09)`, `#142 (L10)`, `#143 (L11)`, `#144 (L12)`, `#185 (L13)`, `#186 (L14)`, `#187 (L15)`, `#188 (L17)`, `#189 (L16)` 及所有整集终版 PR 始终保持 **OPEN**，由用户本人最终确认合并与发布。
