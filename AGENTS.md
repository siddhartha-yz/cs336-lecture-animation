# CS336 动画制作 · ChatGPT / 本地 Codex CLI 执行规范（v2）

本仓库采用 **GitHub 驱动的双 Agent 协作流**：
- **Gemini Agent**（见 [GEMINI.md](GEMINI.md)）负责顶层规划（真实课堂原录采集与精编）、声音全链路（Gemini 原生 TTS 与配乐）、开具 GitHub Issue 派单，以及 PR 审查（艺术设计、动画 Bug、是否人类化）。
- **ChatGPT / 本地 Codex CLI（`gpt-6.2-astra` @ `max`，你）** 专注负责 **动画实现与帧钟门禁**：认领已派发的 Issue，使用 **Remotion** 完成工程实现、绑定 Gemini 交付的 60fps 帧表、运行 3B1B 配色合规校验与关键帧 `still` 抽检，退出沙箱后由宿主机独显渲染审片母片，提交 PR 并按审查意见定点返工。

动手前必读：[制作流程 v2](docs/production-flow.md)、[视觉宪法 v2](production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v2.md) 与 [cs336-lecture-animation Skill](production/cs336-lecture-animation/SKILL.md)。不要另起炉灶重写渲染器。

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
3. **严格遵守声画帧钟契约**：
   - 画面动作、转场、数值演化与字幕全部绑定到同一张 **60 fps 整数帧表**（单集 `src/data/cut.json` 或 7 幕分片 `src/acts/act<k>/cut.json`），以 Gemini TTS 实录音频的实际时长为准，禁止写死拍脑袋的估算秒数。
   - `kind: "question"` 提问镜在口播结束前严禁提前旋转倒计时圆弧，口播结束后必须留出 `holdFrames: 180`（3.0 秒）静默思考窗并挂载金色倒计时圆弧；正文必须用真实物件与真实数值驱动，不拿标题卡或大段文字贴片糊弄画面。
   - 不得杜撰原讲以外的段子、数据或结论；所有数值须能在 `intake/<id>/sources.md` 核对。
4. **返工原则**：收到 Gemini 的 `REQUEST_CHANGES` 后，只修复被点名的坏镜与相邻接点（可用 `production/cs336-lecture-animation/scripts/locate_feedback.py` 将时间码反查到精确镜号和帧号），不无故重做已验收的镜头，也不改动已锁定的音轨。

---

## 3. 提交 PR 前的强制自检

提交或更新 PR 前，必须在本地依次跑通以下门禁：

```bash
# 1. 源稿、3B1B 配色宪法与工程基础校验
python3 pipeline/lecture.py check <id>
python3 pipeline/check_palette.py lectures/<id>
python3 -m unittest discover -s pipeline/tests

# 2. Remotion 工程类型、视觉与帧钟校验（check:frames 已内置 lint:visuals 与并行 7 幕校验）
cd lectures/<id>
npm run typecheck
npm run check:frames
```

### 抽检与宿主机高速渲染审片母片（原生 Skia 快车道 / Vulkan 分片 + 镜头哈希缓存）

- **在受限沙箱（`codex-linux-sandbox`）或 Codex Cloud 容器内严禁跑整幕/整片全量 MP4 渲染**：沙箱内仅运行上述静态/帧钟门禁（云端无 `local/voice/` 时自动回退校验 `intake/<id>/voice-manifest.json`），本地沙箱可用 `npm run still` 或 `--frames=...`（`<=120` 帧短片段）抽检关键帧构图与镜头接点即可退出。
- **整幕/整片 1080p60 母片统一在沙箱外由宿主机渲染**：通过 `python3 pipeline/dispatch_codex.py`（支持 `--cloud --cloud-env <ENV_ID> [--attempts 1..4]` 云端编码 + 自动 `codex cloud apply` 接力宿主机渲染；本地默认 `--issue` 用 `max` 推理、`--pr` 局部返工用 `high` 推理）、`python3 pipeline/orchestrate_40m.py`（本地 `codex_sem=4` + `render_sem=2`，`--cloud` 模式默认全幕云端并发 + 本机 `render_sem=1` 轻载出片）或直接执行 `python3 pipeline/render_host.py <id> [--act <k> | --script render:full | --shots] [--worktree <branch>]`。默认优先走原生 Skia（`@napi-rs/canvas`）多核直渲快车道，无原生依赖时自动回退单次打包 + Vulkan (`--gl=vulkan`) + `h264_nvenc` 多进程分片，并按镜头内容哈希缓存复用未改镜头，输出至 `local/renders/<id>/`。
- 在 PR 描述中按 `.github/PULL_REQUEST_TEMPLATE.md` 填全自检结果、渲染版本与本地母片路径（如 `local/renders/<id>/<output>.mp4`），关联 `Closes #<issue>`，并将 PR 标签设为 `stage:in-review` + `owner:gemini`。

---

## 4. 安全与仓库卫生红线

- **大文件绝不进 Git**：禁止提交 `.mp4`、`.mp3`、`.wav`、`.flac`、`.zip`、模型权重、`.env` 或任何 API Key / SSH 配置。
- 公共 GitHub Actions 只跑源码静态检查、单元测试与不含私音的 Remotion 单帧实渲验证，不接入外部密钥或自托管 GPU。
- 最终合并与公开发布始终由用户本人最终确认。
