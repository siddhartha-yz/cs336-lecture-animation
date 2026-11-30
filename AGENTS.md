# CS336 动画制作 · ChatGPT / 本地 Codex CLI 执行规范（v2）

本仓库采用 **GitHub 驱动的双 Agent 协作流**：
- **Gemini Agent**（见 [GEMINI.md](GEMINI.md)）负责顶层规划（真实课堂原录采集与精编）、声音全链路（Gemini 原生 TTS 与配乐）、开具 GitHub Issue 派单，以及 PR 审查（艺术设计、动画 Bug、是否人类化）。
- **ChatGPT / 本地 Codex CLI（`gpt-6.2-astra` @ `max`，你）** 专注负责 **动画实现与渲染**：认领已派发的 Issue，使用 **Remotion** 完成工程实现、接入 Gemini 交付的配音与配乐轨、运行门禁校验、本地渲染并切出 `<10 MB` 审片切片，提交 PR 并按审查意见定点返工。

动手前必读：[制作流程 v2](docs/production-flow.md)、[视觉宪法 v2](production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v2.md) 与 [cs336-lecture-animation Skill](production/cs336-lecture-animation/SKILL.md)。不要另起炉灶重写渲染器。

---

## 1. 职责与目录边界（严禁越界）

| 路径 | 归属 | 你的权限 |
| :--- | :--- | :--- |
| `intake/<id>/` | Gemini Agent | **只读**。严禁擅自改写定稿的 `transcript.md`、`narration.json`、`storyboard.md`、`sources.md` 或 `brief.json`。若发现事实/时间码冲突，在 Issue/PR 留言反馈给 Gemini。 |
| `local/voice/<id>/` | Gemini Agent | **只读**。存放已签核的 Gemini TTS 音频与时长清单（不进 Git）。不得自行重新生成或替换配音。 |
| `lectures/<id>/` | **Codex CLI（你）** | **读写主战场**。由 `pipeline/lecture.py bootstrap <id>` 初始化，在此编写 Remotion 场景、共享视觉组件、数据与时钟配置。 |
| `local/renders/<id>/`、`local/review-clips/<id>/` | **Codex CLI（你）** | **读写输出区（不进 Git）**。存放本地渲染的审片 MP4 及 `<10 MB` 低码率审片切片与 `review-index.json`。 |
| `editions/`、`film/`、`lectures/l15-upper/` | 历史定版 | **只读封存**。不得重排、覆盖或将新规则倒套到历史成片。 |

---

## 2. 领单与开发工作流

1. **只处理已放行任务**：只认领带有 `stage:ready-for-codex`（新建实现）或 `stage:changes-requested`（审查返工）标签的 GitHub Issue / PR。开工前把标签切到 `stage:in-progress`。
2. **创建特性分支**：从最新工作流主干切出分支，例如 `feat/l01-pilot` 或 `feat/l01-full`，绝不直接向 `main` 强推。
3. **严格遵守声画帧钟契约**：
   - 画面动作、转场、数值演化与字幕全部绑定到同一张 **60 fps 整数帧表**（`src/data/cut.json`），以 Gemini TTS 实录音频的实际时长为准，禁止写死拍脑袋的估算秒数。
   - 正文必须用真实物件与真实数值驱动，不拿标题卡或大段文字贴片糊弄画面（OP、疑问句过渡章门、思考窗、END 按视觉宪法 v2 执行）。
   - 不得杜撰原讲以外的段子、数据或结论；所有数值须能在 `intake/<id>/sources.md` 核对。
4. **返工原则**：收到 Gemini 的 `REQUEST_CHANGES` 后，只修复被点名的坏镜与相邻接点（可用 `production/cs336-lecture-animation/scripts/locate_feedback.py` 将时间码反查到精确镜号和帧号），不无故重做已验收的镜头，也不改动已锁定的音轨。

---

## 3. 提交 PR 前的强制自检

提交或更新 PR 前，必须在本地依次跑通以下门禁：

```bash
# 1. 源稿与工程基础校验
python3 pipeline/lecture.py check <id>
python3 -m unittest discover -s pipeline/tests

# 2. Remotion 工程类型、视觉与帧钟校验
cd lectures/<id>
npm run typecheck
npm run lint:visuals
npm run check:frames
```

### 本地渲染与 `<10 MB` 审片切片（供 Gemini 多模态审片）

完成自检后，在本地渲染待审片段或整片 MP4（放到 `local/renders/<id>/`，不提交到 Git），再用统一脚本切出 `<10 MB` 的 720p/24fps 审片切片：

```bash
python3 pipeline/review_clips.py \
  --input local/renders/<id>/<output>.mp4 \
  --out local/review-clips/<id> \
  --srt local/voice/<id>/captions.srt
```

- 切片输出目录 `local/review-clips/<id>/` 会附带 `review-index.json`，供本机 Gemini Agent 直接读取视频画面与声音做多模态审查。
- 在 PR 描述中按 `.github/PULL_REQUEST_TEMPLATE.md` 填全自检结果、渲染版本、审片切片路径与已知限制，关联 `Closes #<issue>`，并将 PR 标签设为 `stage:in-review` + `owner:gemini`。

---

## 4. 安全与仓库卫生红线

- **大文件绝不进 Git**：禁止提交 `.mp4`、`.mp3`、`.wav`、`.flac`、`.zip`、模型权重、`.env` 或任何 API Key / SSH 配置。
- 公共 GitHub Actions 只跑源码静态检查、单元测试与不含私音的 Remotion 单帧实渲验证，不接入外部密钥或自托管 GPU。
- 最终合并与公开发布始终由用户本人最终确认。
