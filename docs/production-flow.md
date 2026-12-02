# 制作流程 v3（Cloud-First）：真实原录 + Gemini Cloud + Codex Cloud + 单路本地 NVENC

本流程将顶层策划、声音导演、逐词对齐与成片审查交给 **Gemini Cloud / Gemini Agent**，将 7 幕 Remotion 并发编码与静态/帧钟校验全量交给 **OpenAI Codex Cloud**（详见 [Codex Cloud 配置指南](codex-cloud-setup.md)），本地宿主机仅在最终出片时跑 **单路原生 Skia (`@napi-rs/canvas`) + RTX NVENC（`nice 19` + `ionice -c 3`）**，彻底杜绝本地 Whisper 与多路 Headless Chrome 吃爆内存。

```text
[Gemini Cloud]  真实课堂原录采集与精编 (intake/<id>/)
        │  stage:plan
        ▼
[Gemini Cloud]  Gemini 原生 TTS 定轨 + Lyria 3 配乐 (local/voice/<id>/, local/music/<id>/)
        │  lecture.py sync-manifest <id> + cloud_align.py <id>（零本地 Whisper）
        │  提交 intake/<id>/voice-manifest.json + word-timings.json → 开 GitHub Issue
        ▼
[Codex Cloud]   7 幕云端容器并行编码 (lectures/<id>/) + typecheck / check:frames 门禁
        │  stage:in-progress（本机 0 内存 / 0 CPU 占用）
        ▼
[宿主机单路]    codex cloud apply → render_host.py --engine native（单路 Skia + RTX NVENC，~400 MB）
        │  开 PR (stage:in-review)
        ▼
[Gemini Agent]  代码 diff + 本地母片多模态审查（艺术设计 / 动画 Bug / 是否人类化）
        │  (有阻塞项)──▶ stage:changes-requested ──▶ Codex Cloud 返工
        │  (0 阻塞项)
        ▼
[Gemini Agent]  PR Approve (stage:approved) ──▶ 用户最终确认合并与发布
```

---

## 1. GitHub 状态机与标签约定

| 标签 | 含义 | 当前负责人 |
| :--- | :--- | :--- |
| `stage:plan` | Gemini 正在采集真实课堂原录、编写全深度分镜并调试 Gemini TTS（`Orus`）样音 | `owner:gemini` |
| `stage:ready-for-codex` | 源稿与配音帧表已锁定，等待本地 Codex CLI 认领开发 | `owner:codex` |
| `stage:in-progress` | Codex CLI 正在实现 Remotion 场景、运行门禁与关键帧抽检 | `owner:codex` |
| `stage:in-review` | PR 与宿主机 `local/renders/<id>/` 审片母片已就绪，等待 Gemini 多模态审查 | `owner:gemini` |
| `stage:changes-requested` | 审查发现阻塞项，附时间码与现象，退回 Codex CLI 返工 | `owner:codex` |
| `stage:approved` | Gemini 审查通过（0 阻塞项），等待用户最终拍板合并 | `owner:gemini` |

---

## 2. 阶段细则

### 阶段 1：立项与真实原录定源（Gemini Agent）

```bash
python3 pipeline/lecture.py new l01 --title '为什么 AI 数不清 strawberry 的 r？' --format master --no-music
```

新立项默认使用 `tts_engine: "gemini"`、`voice: "gemini:Orus"`、`audio_language: "en"`、`subtitle_language: "zh"`、`on_screen_terms: "bilingual"`、`source_mode: "transcript"`，并在 `intake/<id>/` 生成：
- `brief.json`：讲次、片名、时长类型（`master` 40–48m 7 幕全集 / `engineering` / `derivation`）、60fps、Gemini TTS 音色（默认 `gemini:Orus`）与状态（`draft` → `ready`）。
- `transcript.md`：**真实课堂原录锚点与原话摘录**（附视频 URL 与原片时间码；完整逐字原录存于 `local/transcripts/<id>/`），禁止用 AI 凭空编稿，也禁止把碎片化的代码笔记直接拼成旁白。
- `sources.md`：原视频、讲义、论文与算例锚点核对表。
- `narration.json`：从原录忠实精编的逐意群中文字幕 `sub` 与英文送读文本 `tts`（附情绪档位 `E1–E5`）。
- `storyboard.md`：与 `narration.json` 意群 ID 一一对应的视觉装置描述（哪一个量在动、什么始终不动、提问后 3 秒思考窗与平滑叠化切点），严格遵循 [视觉宪法 v2](../production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v2.md)。
- `music.json`：默认支持 `"mode": "lyria"`（`local/music/<id>/` 四乐章侧链混音）或 `"mode": "none"`。

### 阶段 2：Gemini 原生 TTS 生成与锁帧（Gemini Agent）

使用 `pipeline/gemini_tts.py`（REST API 直连）或 `pipeline/ingest_web_tts.py`（AI Studio Web TTS 分块回灌）：

```bash
export GEMINI_API_KEY="你的密钥"
python3 pipeline/gemini_tts.py \
  --intake intake/l01 \
  --out local/voice/l01 \
  --only cold_open token_atom \
  --voice Orus
```

- 脚本输出 WAV 与 `local/voice/<id>/voice-manifest.json`（含每条意群的精确时长秒数与 60 fps 帧数；`--only` 局部补录会自动合并保留既有其他意群记录）。
- 用户确认音色与节奏后补跑全量意群，将 `brief.json` 的 `status` 改为 `ready`，依次运行：
  1. `python3 pipeline/lecture.py check <id>`
  2. `python3 pipeline/lecture.py sync-manifest <id>`（导出不含绝对路径的纯帧表 `intake/<id>/voice-manifest.json`）
  3. `python3 pipeline/cloud_align.py <id> --mode energy`（或 `--mode gemini`，零本地 Whisper 输出 `intake/<id>/word-timings.json`）
  随后提交并推送 `intake/<id>/` 后开 Issue 派单。

### 阶段 3：Remotion 实现与自检（OpenAI Codex Cloud 默认）

在仓库根目录 `.env` 配置 `CODEX_CLOUD_ENV=env_xxx` 后（见 [docs/codex-cloud-setup.md](codex-cloud-setup.md)），`dispatch_codex.py` 与 `orchestrate_40m.py` 会**自动将编码任务派发到 OpenAI Codex Cloud**（本机零编码、零 Whisper）：

```bash
# 7 幕全并发云端编码 + 自动拉回 diff + 本机单路原生 Skia NVENC 渲染
python3 pipeline/orchestrate_40m.py <id> --acts 1 2 3 4 5 6 7 --issues <n1..n7> --engine native
```

云端容器内执行门禁：
```bash
cd lectures/<id>
npm run typecheck
npm run check:frames
```

- 严格按 `intake/<id>/voice-manifest.json` 与 `intake/<id>/word-timings.json` 写入 `src/acts/act<k>/cut.json` 帧数与节拍，**严禁加载任何本地 Whisper 模型**。
- 提交 PR 前必须通过 `python3 pipeline/check_palette.py lectures/<id>`（CI 也会自动扫描全仓 3B1B 色板合规性）。
- **宿主机单路轻载出片**：云端任务完成后由编排器自动 `codex cloud apply` 到受管 worktree，再由 `pipeline/render_host.py --engine native` 以单路（`render_workers=1`）+ 后台低优先级（`nice 19` + `ionice -c 3`）调用 `@napi-rs/canvas` 原生 Skia 直送 RTX `h264_nvenc` 输出审片母片至 `local/renders/<id>/`（仅 ~400 MB 内存，避免多路 Headless Chrome）。

### 阶段 4：多模态审查与返工闭环（Gemini Agent）

- Gemini Agent 同时检查 **PR 代码 diff** 与 **本机 `local/renders/<id>/*.mp4` 审片母片**，按 **艺术设计 / 动画 Bug / 是否人类化** 三维度严格把关。
- 发现问题时，用 `production/cs336-lecture-animation/scripts/locate_feedback.py` 将时间码定位到精确镜号和帧号，在 PR Review 中分列「必须修」与「可选」，退回 Codex CLI 精确返工；0 阻塞项时 `APPROVE` 并交由用户最终确认合并。

---

## 3. 历史工程说明（L12 / L15 上）

- `editions/`、`film/`（Lecture 12 Cairo 工程）及 `lectures/l15-upper/`（旧版 Drama 3 / Stable Audio 3 流程）保持只读兼容。
- `pipeline/lecture.py` 与 `pipeline/score.py` 仍向后兼容旧版 `brief.json`（`voice: "科普声音"`）与既有单元测试，不破坏已有 CI。
