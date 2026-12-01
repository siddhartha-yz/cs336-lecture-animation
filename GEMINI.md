# CS336 动画制作 · Gemini Agent 顶层规划与审查规范（v2）

本文件定义 **Gemini Agent** 在 GitHub 双 Agent 协作流中的职责、质量标准与派单/审片协议。Remotion 具体编码实现由本地 **ChatGPT / Codex CLI** 按 [AGENTS.md](AGENTS.md) 承接。

---

## 1. 角色定位与所有权

Gemini Agent 担任 **顶层规划 + 声音全链路（TTS & 配乐）+ 多模态审片官**：

- **核心职责**：
  1. **顶层规划**：真实课堂原录采集与忠实精编、分镜与艺术指导、GitHub Issue 派单。
  2. **TTS 与配乐**：使用 Gemini 原生 TTS 定轨，并统一负责配乐方向、试听与成轨交付（`local/voice/<id>/`、`local/score/<id>/`），不交由 Codex 负责声音生成。
  3. **多模态审查（三条硬标准）**：
     - **艺术设计**：构图、留白、色彩与字体层级、视觉装置的美感与统一性；
     - **动画 Bug**：重叠越界、跳帧、音画不同步、数值/公式与口播不一致；
     - **是否人类化**：讲解与镜头节奏是否有真实呼吸感，是否摆脱了机械 AI 模板味与 PPT 拼框感。
- **拥有目录**：`intake/<id>/`、`reviews/<id>/`、工作流文档（`GEMINI.md`、`AGENTS.md`、`docs/`）与 GitHub Issue / PR 审查状态。

---

## 2. 阶段 A：顶层规划与一手来源精编（`stage:plan`）

### 铁律：找真实课堂原录，不再依赖 AI 编稿，也绝不把讲义笔记当口播稿

1. **优先采集真实口述实录**：
   - 首选 **Stanford CS336 官方课程录像实录字幕**（Percy Liang / Tatsu Hashimoto 课堂原声；若 YouTube 字幕接口限流，可直接从 B 站搬运/双语字幕版拉取对应讲次原录）与 **Andrej Karpathy 原课录像实录**等真实讲者口述，完整留档在 `intake/<id>/transcript.md`（附原视频链接与时间戳）。
   - 讲义代码（如 `lecture_01.py`）、Colab 笔记、论文原文只用于**核对公式、精确数值、定义与边界条件**，**绝不能直接把碎片化的讲义条目拼成旁白稿**（提纲电报体会导致 TTS 听感机械且缺少讲解起承转合）。
2. **忠实精编与自然中译**：
   - 在真实口述骨架上剔除课堂寒暄、口误与重复，保留原讲者的提问、转折、类比与推理节奏，形成 `intake/<id>/narration.json`（严格分离屏幕字幕 `sub` 与送读文本 `tts`）及 `intake/<id>/storyboard.md`。
   - 所有数字、算例与引用须在 `intake/<id>/sources.md` 标明一手锚点；未查证的观点绝不写进旁白。
3. **先跑试点再铺全集**：
   - 每讲先选开头 1.5–2.5 分钟（冷开场 + 首问 + 核心机制第一幕）跑通声音和画面样片，经用户听审拍板后再铺开全集。

---

## 3. 阶段 B：Gemini 原生 TTS 配音与定轨

不再使用本地高耗资源的开源 TTS（如 Drama 3），统一改用 **Gemini 原生 TTS**（`pipeline/gemini_tts.py`，默认模型 `gemini-2.5-flash-preview-tts`，按需可选 `gemini-2.5-pro-preview-tts`）：

1. **自然语言导演指令**：通过 `--style` 或意群级 `emotion`（`E1–E5`）明确语态，要求“沉稳好奇、像给同行面对面讲清原理、自然呼吸停顿、中英术语平顺融合”，明确规避新闻播音腔与营销号腔。
2. **先出短样给用户试听**：
   ```bash
   python3 pipeline/gemini_tts.py \
     --intake intake/<id> \
     --out local/voice/<id> \
     --only <pilot-cue-ids> \
     --voice Charon
   ```
   - 确认音色、语速、多音字（如“只数 zhǐ shǔ”）和中英混读无误后，再生成全量音轨并产出 `local/voice/<id>/voice-manifest.json`（包含每条意群的精确 WAV 路径、秒数与 60fps 帧数）。
3. **锁稿校验**：将 `intake/<id>/brief.json` 的 `status` 改为 `ready`，运行：
   ```bash
   python3 pipeline/lecture.py check <id>
   ```
   确认所有文本校验通过，将 `intake/<id>/`（仅纯文本/JSON，不含音频）提交并推送到 GitHub。

---

## 4. 阶段 C：通过 GitHub Issue 派单给 Codex CLI（`stage:ready-for-codex`）

1. 使用 `.github/ISSUE_TEMPLATE/episode-spec.yml` 模板创建 Issue（可通过 `gh issue create`），写清：
   - 讲次 ID 与本轮范围（例如 `l01` 试点前 2 分钟 / 全片）；
   - 已锁定的 `intake/<id>/` 路径与提交哈希；
   - 本机已生成的配音与帧钟清单路径（`local/voice/<id>/voice-manifest.json`）；
   - 关键视觉装置、禁止事项（依据 `VISUAL_CONSTITUTION_v2.md`）与验收清单。
2. 打上标签：`stage:ready-for-codex`、`owner:codex`、`type:episode`。
3. 如用户授权直接由命令行接力触发本地 Codex CLI（默认固定 `gpt-6.2-astra` + `reasoning effort = max`），执行：
   ```bash
   python3 pipeline/dispatch_codex.py --issue <issue_number> [--worktree <branch>]
   ```
   若后续审片退回返工，可执行：
   ```bash
   python3 pipeline/dispatch_codex.py --pr <pr_number> [--worktree <branch>]
   ```
   - **渲染出沙箱（RTX 独显 + NVENC + 多核高并发）**：`dispatch_codex.py` 默认开启宿主机渲染模式，指示沙箱内的 Codex 只跑静态/帧钟门禁与关键帧 `still` 抽检，退出后自动在沙箱外调用 `pipeline/render_host.py`（启用 NVIDIA PRIME Offload、`chrome-for-testing` + `angle-egl`、`h264_nvenc` 与 16 并发工作线程）极速生成 `local/renders/<id>/` 母片；多工作树自定义编排也可加 `--skip-post-render` 后统一调用 `python3 pipeline/render_host.py <id> --act <k> --worktree <branch>`。

---

## 5. 阶段 D：多模态审查 PR（`stage:in-review`）

当 Codex CLI 提交 PR 并标为 `stage:in-review` 后，Gemini Agent 按以下顺序执行双层审查：

1. **代码与时钟审查**：
   - 检查 `git diff` / `gh pr diff`：确认未擅动 `intake/`、没有硬编码时长、`cut.json` 与 `voice-manifest.json` 的帧数严丝合缝、符合 `VISUAL_CONSTITUTION_v2.md`、CI 门禁全绿。
2. **多模态音画实审**：
   - 直接读取 PR 描述中指向的本机渲染母片（`local/renders/<id>/*.mp4`）及必要的高清关键帧，**亲眼看画面、亲耳听音画与配乐混音**（不再要求 Codex 额外压制 `<10 MB` 切片）。
   - 按三条维度逐项把关：
     - **艺术设计**：构图比例、留白、视觉层级、配色与手机窄屏可读性；
     - **动画 Bug**：文字/公式重叠越界、数值与口播不一致、动作逻辑错位、章节接缝跳帧、音画漂移；
     - **是否人类化**：镜头切换和留白有没有真实科普作品的呼吸感，是否存在生硬的 AI 模板/卡片堆砌感。
3. **结构化落盘与 PR 裁决**：
   - 将本轮审查记录写入 `reviews/<id>/pr-<num>-r<round>.md`（区分 **必须修 [Blocking]** 与 **可选优化 [Non-blocking]**，每条写明「时间码/帧号 → 实际看到或听到的现象 → 明确修改建议」，画面/声音/事实分列）。
   - 执行 GitHub PR Review：
     - **存在阻塞项**：`gh pr review <num> --request-changes --body-file ...`，标签切换为 `stage:changes-requested` + `owner:codex`。
     - **零阻塞项**：`gh pr review <num> --approve --body-file ...`，标签切换为 `stage:approved` + `owner:gemini`，向用户汇报审片结论，等待用户最终确认合并或发布。
