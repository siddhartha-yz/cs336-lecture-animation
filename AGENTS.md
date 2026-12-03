# CS336 动画制作 · ChatGPT / Codex Cloud 执行规范（Cloud-First v3）

本仓库采用 **Cloud-First GitHub 双 Agent 协作流**（详见 [Codex Cloud 配置指南](docs/codex-cloud-setup.md)）：
- **Gemini Agent**（见 [GEMINI.md](GEMINI.md)）负责顶层规划（真实课堂原录采集与精编）、声音全链路（Gemini 原生 TTS、Lyria 3 配乐与云端/轻量词级对齐 `intake/<id>/word-timings.json`）、开具 GitHub Issue 派单，以及 PR 审查（艺术设计、动画 Bug、是否人类化）。
- **ChatGPT / Codex Cloud（默认云端容器；本地 CLI 仅作 `--local` 兜底，你）** 专注负责 **动画实现与帧钟门禁**：认领已派发的 Issue，使用 **Remotion** 完成工程实现、绑定 Gemini 交付的纯文本 60fps 帧表与逐词节拍表、运行 3B1B 配色合规校验与帧钟校验；完成后由宿主机通过 `codex cloud apply` 拉回并执行单路原生 Skia + RTX NVENC 轻载渲染。

动手前必读：[制作流程 v3](docs/production-flow.md)、[Codex Cloud 配置指南](docs/codex-cloud-setup.md)、[视觉宪法 v2](production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v2.md) 与 [cs336-lecture-animation Skill](production/cs336-lecture-animation/SKILL.md)。不要另起炉灶重写渲染器。

---

## 1. 职责与目录边界（严禁越界）

| 路径 | 归属 | 你的权限 |
| :--- | :--- | :--- |
| `intake/<id>/` | Gemini Agent | **只读**。严禁擅自改写定稿的 `transcript.md`、`narration.json`、`storyboard.md`、`sources.md` 或 `brief.json`。若发现事实/时间码冲突，在 Issue/PR 留言反馈给 Gemini。 |
| `local/voice/<id>/` | Gemini Agent | **只读**。存放已签核的 Gemini TTS 音频与时长清单（不进 Git）。不得自行重新生成或替换配音。 |
| `lectures/<id>/` | **Codex CLI（你）** | **读写主战场**。由 `pipeline/lecture.py bootstrap <id>` 初始化，在此编写 Remotion 场景、共享视觉组件、数据与时钟配置。 |
| `local/renders/<id>/` | **宿主编排 / Codex CLI** | **读写输出区（不进 Git）**。存放由宿主机独显（`pipeline/render_host.py`）渲染的带声审片母片 MP4，直接供本机 Gemini Agent 多模态审片。 |
| `editions/`、`film/`、`lectures/l15-upper/` | 历史定版 | **只读封存**。不得重排、覆盖或将新规则倒套到历史成片。 |

---

## 2. 领单与开发工作流

1. **只处理已放行任务**：只认领带有 `stage:ready-for-codex`（新建实现）或 `stage:changes-requested`（审查返工）标签的 GitHub Issue / PR。开工前把标签切到 `stage:in-progress`。
2. **创建特性分支**：从最新默认主干 `main` 切出特性分支（如 `feat/l01-40m-act1`），PR 统一向 `main` 提交，绝不直接向 `main` 强推。
3. **严格遵守声画帧钟契约与零本地 ASR 红线**：
   - 画面动作、转场、数值演化与字幕全部绑定到同一张 **60 fps 整数帧表**（单集 `src/data/cut.json` 或 7 幕分片 `src/acts/act<k>/cut.json`），以 `voice-manifest.json`（优先 `local/voice/<id>/`，云端自动回退 `intake/<id>/voice-manifest.json`）的实际时长为准，禁止写死拍脑袋的估算秒数。
   - **逐词/分句节拍与字幕切分直接读取纯文本 `intake/<id>/word-timings.json`**；**严禁运行、下载或加载任何本地 Whisper / PyTorch ASR 模型**（如 `whisper`、`faster-whisper`、`whisper-model`、`openai-whisper`），防止本机或容器内存爆炸。
   - `kind: "question"` 提问镜在口播结束前严禁提前旋转倒计时圆弧，口播结束后必须留出 `holdFrames: 180`（3.0 秒）静默思考窗并挂载金色倒计时圆弧；正文必须用真实物件与真实数值驱动，不拿标题卡或大段文字贴片糊弄画面。
   - 不得杜撰原讲以外的段子、数据或结论；所有数值须能在 `intake/<id>/sources.md` 核对。
4. **动效平滑度、硬切检测与字幕完整度防复发红线（L02/L03 经验沉淀）**：
   - **严禁旧版 `story.ts` 误判硬切逻辑**：严禁使用 `Math.round(m.x / 24)` / `Math.round(m.y / 24)` 24px 网格分桶、`m.a >= 0.45` 硬阈值或 `|ΔsumA| >= 9.0` + 精确数字文本比对触发 `INTRA_DISSOLVE`（会导致平滑位移、渐变或动态数字误触 18 帧冻帧重影）。必须复用 `src/hard-cuts.ts`（模板见 `production/cs336-lecture-animation/assets/remotion-starter/src/hard-cuts.ts`）的相邻帧 `f-1 → f` 真硬切检测，并接入 `scripts/check-hard-cuts.ts` 自检。
   - **严禁对平滑移动/扫描元素使用 `Math.round` / `Math.floor` 导致离散跳格**：连续位移、扫描指针、焦点亮点与位置插值一律走连续浮点插值（`mix` / `ease`），仅在整数计数读数或离散数组下标处允许取整；同时避免淡入豁免区间与位移起点错位造成的单帧透明度闪烁。
   - **严禁字幕漏翻、拉伸冻结或尾空窗（`narration.json` 与 `cut.json` 覆盖红线）**：`narration.json` 中每条 `tts` 的全部句子（**严禁意译省略英文中段转折从句或独立尾句**，每镜须保持完整 1:1 逐句覆盖）须完整译入 `sub`；`cut.json` 末条字幕须覆盖至有效口播尾音（扣除 `black_tail` 与经典 `hold` 窗后 `tail_gap <= 60f / 1.0s`），且严禁靠把上一条短字幕拉长到 `5–10s` 掩盖漏翻（新讲与审片须通过 `python3 pipeline/check_guardrails.py --strict-sub-coverage lectures/<id>`）。7 幕并行开发期 `scripts/check-40m-all.mjs` 的 `clock` 仅比对 `{id, kind, frames, holdFrames}`（不锁 `captions`），但总装合片前须将 `src/data/cut.json` 与 `src/acts/act1..7/cut.json` 100% 同步。
   - **低负载原生渲染器约定**：`scripts/render-native-canvas.mjs` 须支持 `CS336_NATIVE_WORKERS` 环境变量限流与 `nice 19 / ionice -c 3` 后台低优先级；`pipeline/render_host.py` 默认使用 `--native-workers 2` 降低白班峰值占用（可显式 `--native-workers N` 覆盖）。
   - **`/tmp` 内存盘红线（防顶爆 RAM/Swap）**：本机 `/tmp` 为内存盘（tmpfs），**严禁在 `/tmp` 创建大体积抽帧/渲染临时目录**；必须使用 NVMe 磁盘 `local/tmp/`（`dispatch_codex.py`、`render_host.py`、`orchestrate_40m.py` 已默认将子进程 `TMPDIR` 导向 `local/tmp/`），并在脚本结束时及时清理。
5. **返工原则**：收到 Gemini 的 `REQUEST_CHANGES` 后，只修复被点名的坏镜与相邻接点（可用 `production/cs336-lecture-animation/scripts/locate_feedback.py` 将时间码反查到精确镜号和帧号），不无故重做已验收的镜头，也不改动已锁定的音轨。

---

## 3. 提交 PR 前的强制自检

提交或更新 PR 前，必须在本地依次跑通以下门禁：

```bash
# 1. 源稿、3B1B 配色宪法、防回归红线与工程基础校验
python3 pipeline/lecture.py check <id>
python3 pipeline/check_palette.py lectures/<id>
python3 pipeline/check_guardrails.py lectures/<id>
python3 -m unittest discover -s pipeline/tests

# 2. Remotion 工程类型、视觉与帧钟校验（check:frames 已内置 lint:visuals 与并行 7 幕校验）
cd lectures/<id>
npm run typecheck
npm run check:frames
```

### 云端编码 + 宿主机单路轻载渲染（原生 Skia + RTX NVENC）

- **在 Codex Cloud 容器或受限沙箱（`codex-linux-sandbox`）内严禁跑整幕/整片 MP4 长渲染，严禁启动本地 Whisper**：云端容器仅运行上述静态、配色与帧钟门禁（自动回退读取 `intake/<id>/voice-manifest.json` 与 `intake/<id>/word-timings.json`），本地沙箱最多用 `npm run still` 或 `--frames=...`（`<=120` 帧短片段）抽检构图与接点即可退出。
- **自动云端路由 + 宿主机单路原生 Skia 直渲**：只要仓库根目录 `.env`（或环境变量）配置了 `CODEX_CLOUD_ENV=env_xxx`，`pipeline/dispatch_codex.py` 与 `pipeline/orchestrate_40m.py` 会**默认自动派发至 OpenAI Codex Cloud**（`orchestrate_40m.py` 默认全幕云端并发 + 本机 `render_workers=1` 单路轻载出片，且带 `nice 19` + `ionice -c 3` 后台防卡顿；如需临时切回本地 Codex CLI 加 `--local`）。宿主机渲染通过 `pipeline/render_host.py <id> [--act <k> | --script render:full | --shots] [--worktree <branch>] --engine native` 走原生 Skia（`@napi-rs/canvas`）直送 `h264_nvenc`（约 `400 MB` 内存、~2 分钟/幕，避免 Headless Chrome 吃爆内存与 `/tmp`），输出至 `local/renders/<id>/`。
- 在 PR 描述中按 `.github/PULL_REQUEST_TEMPLATE.md` 填全自检结果、渲染版本与本地母片路径（如 `local/renders/<id>/<output>.mp4`），关联 `Closes #<issue>`，并将 PR 标签设为 `stage:in-review` + `owner:gemini`。

---

## 4. 安全与仓库卫生红线

- **大文件绝不进 Git**：禁止提交 `.mp4`、`.mp3`、`.wav`、`.flac`、`.zip`、模型权重、`.env` 或任何 API Key / SSH 配置。
- 公共 GitHub Actions 只跑源码静态检查、单元测试与不含私音的 Remotion 单帧实渲验证，不接入外部密钥或自托管 GPU。
- 最终合并与公开发布始终由用户本人最终确认。
