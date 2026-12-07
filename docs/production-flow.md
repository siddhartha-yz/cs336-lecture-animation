# 制作流程 v5 Gold：一手真源 + 全原生多 Agent Cinema v3 + 解耦外挂字幕 + 单路原生 Skia

本流程将顶层策划、声音导演、Cloud STT `0.05s` 词钟对齐、多 Agent 编排与实拍多模态审片统一整合在 **原生多 Agent Cinema v3 协作体系**内（已正式弃用 OpenAI Codex 派单；原 `dispatch_codex.py` / `orchestrate_40m.py` / [docs/codex-cloud-setup.md](codex-cloud-setup.md) 仅作历史归档保留），本地宿主机统一采用 **单路原生 Skia (`@napi-rs/canvas`) + NVENC/x264 低负载渲染（`nice 19` + `ionice -c 3`）**，彻底杜绝本地 Whisper 与多路 Headless Chrome 吃爆内存，同时 **100% 严格保留仓库分支隔离、worktree、确定性硬门禁与 OPEN PR 人工确认机制**。

```text
[主控导演 Agent]  一手课堂原录或经典论文/教材精编 (intake/<slug>/)
        │  stage:plan
        ▼
[声音全链路]      Vertex Gemini 3.8 Flash TTS 整幕连录 + Cloud STT 0.05s 强制对齐 + #449 边界核验
        │         Lyria 3 L08 克制配乐 (local/voice/<slug>/, local/music/<slug>/)
        │         lecture.py check + sync-manifest + cloud_align.py --mode stt（零本地 Whisper）
        ▼
[脚手架与切片]    独立 worktree: scaffold_40m.py + slice_act_brief.py（切出 act1..K-brief.md）
        │  stage:ready-for-dev
        ▼
[原生多 Agent]    1 幕高审美样板定调（Opus 5.5）→ 其余各幕独立 worktree 并行实现（gemini-4-neon-high）
        │         精炼 3B1B Cinema 宪法 v3（邻近色渐变 + 3D 数学舞台 / 反霓虹泛滥 / 零 PPT 标题与报幕 / 分色 LaTeX Write）
        │         门禁：check_palette + check_guardrails --strict-gold + 0.25s 逐帧零碰撞审计 + typecheck + check:frames
        ▼
[宿主机单路出片]  render_host.py --engine native --no-subtitles（干净无硬字幕 1080p60 母片）
        │         subtitles.py build --soft-mux（Cloud STT 词钟顺译 .zh.srt/.en.srt/.zh.vtt + 1s mov_text）
        │  开 OPEN PR (stage:in-review)
        ▼
[多模态实拍终审]  亲眼看实拍 PNG（0 撞字/溢框/半写态/低对比）+ 亲耳听接缝与 3s 思考窗（0 截断）
        │  (有阻塞项)──▶ 原 worktree 精准返工 + 增量重渲复核
        │  (0 阻塞项)
        ▼
[Drive 交付停审]  drive_folder.py 原地更新 <COURSE>-Renders + 同步 GCS
                  PR 标 stage:approved 并保持 OPEN ──▶ 等待用户最终拍板合并
```

---

## 1. GitHub 状态机与标签约定

| 标签 | 含义 | 责任角色 |
| :--- | :--- | :--- |
| `stage:plan` | 正在采集一手原录或精编原著论文、编写全深度分镜与调试 TTS 样音 | 主控导演 Agent |
| `stage:ready-for-dev` | `intake/<slug>/`、词钟 `word-timings.json` 与 `act<k>-brief.md` 已锁版，可并行启动分幕实现 | 动画实现 Agent |
| `stage:in-progress` | 各幕在独立 worktree 中按 Cinema v3 标准实现并运行确定性门禁与实拍抽帧微调 | 动画实现 Agent |
| `stage:in-review` | 整集 PR 与无硬字幕母片、外挂字幕均已就绪，等待实拍多模态终审 | 主控审片 Agent |
| `stage:changes-requested` | 实拍/实耳审片发现阻塞项，附精确时间码与帧号退回对应幕精修 | 动画实现 Agent |
| `stage:approved` | 确定性门禁 + 实拍 PNG + 实耳审片全绿（0 阻塞项），**PR 保持 OPEN 等用户确认合并** | 用户最终拍板 |

---

## 2. 阶段细则

### 阶段 1：立项与一手真源定稿

```bash
python3 pipeline/lecture.py new <slug> --course <course> --subject <subject> --title '<标题>' --format master --acts 7 --scenes-per-act 12
```

- 支持 `source_mode: "transcript"`（真实课堂录像）与 `source_mode: "curated"`（无录像：经典教材/奠基论文/技术报告），严禁无依据空泛编造。
- 推荐设置 `"subtitle_mode": "external"`（视频与字幕解耦，翻译后置），底部 `y=890..1080` 始终保留净空。
- 提问镜问号锁：仅 `kind: "question"` 允许出现 `?`/`？`，非提问镜必须 `0` 问号；画面一切数字统一使用自然阿拉伯数字（`#345`）。

### 阶段 2：跨学科自适应 TTS、Cloud STT 精确词钟与克制配乐

```bash
python3 pipeline/act_audio.py synth-acts <slug> --voice Orus --model gemini-3.8-flash-tts --backend vertex --use-stt
python3 pipeline/act_audio.py verify-boundaries <slug> --verify-stt
python3 pipeline/lecture.py check <slug>
python3 pipeline/lecture.py sync-manifest <slug>
python3 pipeline/cloud_align.py <slug> --mode stt --backend vertex
python3 pipeline/gemini_music.py --intake intake/<slug> --out local/music/<slug> --backend vertex
```

- 严禁加载任何本地 Whisper / PyTorch ASR 模型；若整幕切点有半句截断，用 `act_audio.py reslice-boundary` 从整幕母带无损平移切点。
- 配乐严格遵循 L08 克制配方（纯器乐毛毡钢琴/马林巴/温暖竖琴，成片约 `-16.7 LUFS`，3 秒思考窗净余量 `>= 18 dB`）。

### 阶段 3：独立 worktree 脚手架与原生多 Agent Cinema v3 实现

```bash
git worktree add -b feat/<slug>-40m-scaffold local/worktrees/feat__<slug>-40m-scaffold origin/main
python3 pipeline/scaffold_40m.py scaffold <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold
python3 pipeline/slice_act_brief.py <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold
```

- **样板先行 + 并行铺开**：先由高审美模型（如 `Opus 5.5`）完成 1 幕纯粹 3B1B 视觉样板并实拍定调，再由 `gemini-4-neon-high`（或主控模型）在独立分幕 worktree 中并行完成其余各幕，严格对齐同一套 `kit.ts`、哑光黑板（`glow = 0`、55%–75% 纯黑留白、零 PPT 标题/报幕）、灵动数学隐喻与分色 LaTeX `Write` 质感。
- **全量确定性门禁**：
  ```bash
  export TMPDIR=/home/yang-zhi/cs336-lecture-animation/local/tmp
  python3 pipeline/check_palette.py local/worktrees/feat__<slug>-40m-scaffold/lectures/<slug>
  python3 pipeline/check_guardrails.py --strict-sub-coverage --strict-gold local/worktrees/feat__<slug>-40m-scaffold/lectures/<slug>
  cd local/worktrees/feat__<slug>-40m-scaffold/lectures/<slug>
  python3 scripts/rebuild-font.py
  npm run typecheck
  npm run check:frames
  ```

### 阶段 4：无硬字幕出片、后置字幕、多模态实拍终审与 Drive 交付

```bash
python3 pipeline/render_host.py <slug> --script render:full --worktree local/worktrees/feat__<slug>-40m-scaffold --engine native --no-subtitles
python3 pipeline/subtitles.py build <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold --backend vertex --soft-mux local/renders/<slug>/<slug>-40m-full-bgm.mp4 --soft-mux-out local/renders/<slug>/<slug>-40m-full-bgm.mp4
python3 pipeline/drive_folder.py <slug> --upload local/renders/<slug>/<slug>-40m-full-bgm.mp4 --sidecars local/renders/<slug>/<slug>-40m-full-bgm.{zh.srt,en.srt,zh.vtt}
```

- 所有抽帧与临时切片统一写入 NVMe 磁盘 `local/tmp/`（严禁写 `/tmp` 内存盘），审毕立即清理。
- 实拍 PNG 逐幕核验 0 撞字/0 溢框/0 半写态停滞 + 实耳抽听接缝与思考窗无截断 + 核查中文字幕平台跨词敏感拼接后，推送 `feat/<slug>-40m-scaffold` 并保持 **OPEN PR** 等用户最终确认合并。

---

## 3. 历史工程与归档脚本说明

- `lectures/l01..l17/`（Stanford CS336 全 17 讲已定版合入 `main`）、`editions/`、`film/`、`lectures/l15-upper/` 保持只读封存。
- `pipeline/dispatch_codex.py`、`pipeline/orchestrate_40m.py` 与 `docs/codex-cloud-setup.md` 已停止用于新集生产，仅保留向后兼容既有单元测试。
