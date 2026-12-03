# CS336 动画制作 · Gemini Agent 顶层规划与审查规范（Cloud-First v3）

本文件定义 **Gemini Agent** 在 Cloud-First GitHub 双 Agent 协作流中的职责、质量标准与派单/审片协议。Remotion 具体编码实现默认由 **OpenAI Codex Cloud**（本地 Codex CLI 仅作 `--local` 兜底）按 [AGENTS.md](AGENTS.md) 与 [Codex Cloud 配置指南](docs/codex-cloud-setup.md) 承接。

---

## 1. 角色定位与所有权

Gemini Agent 担任 **顶层规划 + 声音全链路（TTS & 配乐）+ 多模态审片官**：

- **核心职责**：
  1. **顶层规划**：真实课堂原录采集与全深度忠实精编（7 幕 84 镜 · 40–48 分钟正片）、分镜与艺术指导、GitHub Issue 派单。
  2. **TTS 与配乐**：使用 Gemini 原生 TTS（默认英文 `Orus` 定轨）与 Gemini Lyria 3 多乐章配乐，统一负责试听与成轨交付（`local/voice/<id>/`、`local/music/<id>/`），不交由 Codex 负责声音生成。
  3. **多模态审查（三条硬标准）**：
     - **艺术设计**：构图、留白、色彩与字体层级、视觉装置的美感与统一性；
     - **动画 Bug**：重叠越界、缺字回退、跳帧、提问思考环提前抢跑、音画不同步、数值/公式与口播不一致；
     - **是否人类化**：讲解、3 秒提问静默思考窗与图元级平滑叠化是否有真实呼吸感，是否摆脱了机械 AI 模板味与 PPT 拼框感。
- **拥有目录**：`intake/<id>/`、`reviews/<id>/`、工作流文档（`GEMINI.md`、`AGENTS.md`、`docs/`）与 GitHub Issue / PR 审查状态。

---

## 2. 阶段 A：顶层规划与一手来源精编（`stage:plan`）

### 铁律：找真实课堂原录，不再依赖 AI 编稿，也绝不把讲义笔记当口播稿

1. **优先采集真实口述实录**：
   - 首选 **Stanford CS336 官方课程录像实录字幕**（Percy Liang / Tatsu Hashimoto 课堂原声）与 **Andrej Karpathy 原课录像实录**等真实讲者口述，完整逐字原录留存于 `local/transcripts/<id>/`，核心时间戳与分幕原话锚点整理入 `intake/<id>/transcript.md`。
   - 讲义代码（如 `lecture_01.py`）、Colab 笔记、论文原文只用于**核对公式、精确数值、定义与边界条件**，**绝不能直接把碎片化的讲义条目拼成旁白稿**。
2. **双语声画契约（英文原声 + 纯中文字幕 + 画面双语术语）**：
   - 默认采用 **`audio_language: "en"` + `subtitle_language: "zh"` + `on_screen_terms: "bilingual"`**：`narration.json` 的 `tts` 保留忠实精编的自然英文课堂讲授口吻（约 `145–170 wpm`，无分号、无括注、无公式源码），`sub` 编写地道流畅的纯中文字幕，画面关键结构锚点采用 `中文 · English` 双语对照。
   - **逐句完整度红线（防中段/尾句漏翻与拉伸冻结）**：每条意群的 `tts` 全部句子（**严禁意译省略英文片头、中段转折从句或独立尾句**）必须保持 1:1 忠实逐句译入 `sub`，严禁因漏翻导致成片出现尾空窗或上一条短字幕被强行拉伸冻结 5–10 秒（审片与新讲用 `python3 pipeline/check_guardrails.py --strict-sub-coverage lectures/<id>` 核验）。
   - 所有数字、算例与引用须在 `intake/<id>/sources.md` 标明一手锚点；`storyboard.md` 的意群 ID 列表须与 `narration.json` 100% 一一对齐。
3. **先跑试点或首幕再铺全集**：
   - 新讲可先选试点样音确认音色与语速，或按 7 幕无冲突分片（`src/acts/act1..7`）并行派单。

---

## 3. 阶段 B：Gemini 原生 TTS 配音与定轨

统一使用 **Gemini 原生 TTS**（API 直连 `pipeline/gemini_tts.py` 或 AI Studio 批量分块导出/回灌 `pipeline/ingest_web_tts.py`，默认英文音色 `Orus`）：

1. **自然语言导演指令**：脚本按 `audio_language` 自动注入对应语种导演指令（英文要求“沉稳好奇、像 Stanford 教授在白板前向同行抽丝剥茧推导原理、自然呼吸停顿”，严禁播音腔与营销腔）。
2. **试听与全量定轨**：
   ```bash
   # API 逐镜合成（局部补录加 --only <cue-ids>，自动合并更新既有清单而不抹除其他意群）
   python3 pipeline/gemini_tts.py \
     --intake intake/<id> \
     --out local/voice/<id> \
     --voice Orus

   # 或导出 AI Studio Web TTS 分块并回灌生成 48kHz WAV + 逐镜帧表
   python3 pipeline/ingest_web_tts.py export --intake intake/<id> --out local/voice/<id>
   python3 pipeline/ingest_web_tts.py ingest --intake intake/<id> --out local/voice/<id> --voice Orus
   ```
   - 产出 `local/voice/<id>/voice-manifest.json`（含每条意群的精确 WAV 路径、秒数与 60fps 帧数；`--single-shot` 仅限单条短样试听，严禁用于整讲锁轨）。
3. **锁稿校验、纯帧表同步与零 Whisper 词级节拍生成**：将 `intake/<id>/brief.json` 的 `status` 改为 `ready`，运行：
   ```bash
   python3 pipeline/lecture.py check <id>
   # 1) 同步不含本机绝对路径与音频的纯帧表到 intake/<id>/voice-manifest.json（供 Codex Cloud 与 CI 直接校帧）
   python3 pipeline/lecture.py sync-manifest <id>
   # 2) 生成纯文本逐词/分句帧点表 intake/<id>/word-timings.json（零本地 Whisper；支持 --mode energy 或 --mode gemini）
   python3 pipeline/cloud_align.py <id> --mode energy
   ```
   确认意群对齐、预算与文本规则全部通过后，将 `intake/<id>/`（仅纯文本/JSON，含 `voice-manifest.json` 与 `word-timings.json`，不含音频）提交并推送到 GitHub 主干 `main`。

---

## 4. 阶段 C：通过 GitHub Issue 派单给 Codex CLI（`stage:ready-for-codex`）

1. 使用 `.github/ISSUE_TEMPLATE/episode-spec.yml` 模板创建 Issue（可通过 `gh issue create`），写清：
   - 讲次 ID 与本轮范围（例如 `l01` 试点前 2 分钟 / 全片）；
   - 已锁定的 `intake/<id>/` 路径与提交哈希；
   - 本机已生成的配音与帧钟清单路径（`local/voice/<id>/voice-manifest.json`）；
   - 关键视觉装置、禁止事项（依据 `VISUAL_CONSTITUTION_v2.md`）与验收清单。
2. 打上标签：`stage:ready-for-codex`、`owner:codex`、`type:episode`。
3. **Cloud-First 自动云端派单 + 宿主机单路轻载渲染**（只要仓库 `.env` 配置了 `CODEX_CLOUD_ENV=env_xxx`，以下脚本自动将编码路由至 OpenAI Codex Cloud，本机零编码、零 Whisper，拉回 diff 后仅跑单路原生 Skia + RTX NVENC 低优先级直渲；临时回退本地 CLI 加 `--local`）：
   ```bash
   # 单幕新建 / PR 返工（自动走 Codex Cloud → codex cloud apply → 本机单路原生 Skia 渲染）
   python3 pipeline/dispatch_codex.py --issue <issue_number> --worktree <branch> --engine native
   python3 pipeline/dispatch_codex.py --pr <pr_number> --worktree <branch> --engine native

   # 7 幕云端全并发编码 + 本机单路（render_workers=1）轻载渲染
   python3 pipeline/orchestrate_40m.py <id> --acts 1 2 3 4 5 6 7 --issues <n1..n7> --engine native
   ```
   - 详见 [docs/codex-cloud-setup.md](docs/codex-cloud-setup.md)。**严禁**在本机并发运行多个本地 Whisper 模型或 Headless Chrome 长渲染进程。

---

## 5. 阶段 D：多模态审查 PR（`stage:in-review`）

当 Codex CLI 提交 PR 并标为 `stage:in-review` 后，Gemini Agent 按以下顺序执行双层审查：

1. **代码与时钟审查**：
   - 检查 `git diff` / `gh pr diff`：确认未擅动 `intake/`、没有硬编码时长、`cut.json` 与 `voice-manifest.json` 的帧数严丝合缝、符合 `VISUAL_CONSTITUTION_v2.md`、CI 门禁全绿（含 `python3 pipeline/check_guardrails.py`）。
   - **防复发专项核查（L02/L03 经验沉淀）**：
     - 确认 `src/story.ts` 走相邻帧真硬切检测（`src/hard-cuts.ts` + `check-hard-cuts.ts`），无旧版 24px 网格分桶 / `m.a >= 0.45` / `|ΔsumA| >= 9.0` 误判导致的 18 帧冻帧重影；
     - 确认 `src/acts/` 中平滑位移/扫描元素未误用 `Math.round`/`Math.floor` 造成离散跳格，且无淡入与位移交界 1 帧透明度闪烁；
     - 确认 `narration.json` 无 `tts` 尾句漏翻入 `sub`、`cut.json` 末条字幕无提前消失尾空窗（`tail_gap <= 60f`），且总装 PR 前 `src/data/cut.json` 与 `src/acts/act1..7/cut.json` 已 100% 同步。
2. **多模态音画实审**：
   - 直接读取 PR 描述中指向的本机渲染母片（`local/renders/<id>/*.mp4`）及必要的高清关键帧，**亲眼看画面、亲耳听音画与配乐混音**（不再要求 Codex 额外压制 `<10 MB` 切片）。
   - **审片临时文件红线**：本机 `/tmp` 为内存盘（tmpfs），**严禁在 `/tmp` 创建大体积抽帧/渲染临时目录**，所有抽帧与审片临时文件必须放在 NVMe 磁盘 `local/tmp/` 或审片 artifact 目录，并在脚本结束时及时清理。
   - 按三条维度逐项把关：
     - **艺术设计**：构图比例、留白、视觉层级、配色与手机窄屏可读性；
     - **动画 Bug**：文字/公式重叠越界、数值与口播不一致、动作逻辑错位、章节接缝跳帧、音画漂移；
     - **是否人类化**：镜头切换和留白有没有真实科普作品的呼吸感，是否存在生硬的 AI 模板/卡片堆砌感。
3. **结构化落盘与 PR 裁决**：
   - 将本轮审查记录写入 `reviews/<id>/pr-<num>-r<round>.md`（区分 **必须修 [Blocking]** 与 **可选优化 [Non-blocking]**，每条写明「时间码/帧号 → 实际看到或听到的现象 → 明确修改建议」，画面/声音/事实分列）。
   - 执行 GitHub PR Review：
     - **存在阻塞项**：`gh pr review <num> --request-changes --body-file ...`，标签切换为 `stage:changes-requested` + `owner:codex`。
     - **零阻塞项**：`gh pr review <num> --approve --body-file ...`，标签切换为 `stage:approved` + `owner:gemini`，向用户汇报审片结论，等待用户最终确认合并或发布。
