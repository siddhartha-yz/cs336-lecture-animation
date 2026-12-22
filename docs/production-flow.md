# 课程制作流程｜原声阅读版与 v6 配音流程

**所有课程先读 [个人文献阅读器 · 文案与制作规范](../studio/EDITORIAL.md)。** 以自己舒服地读原著、跟原课为先，发布合集其次。保留作者原话，只做可追溯的轻编辑和翻译；不由模型创作旁白。

**新课和重制默认走[原课原声与板书同步](../studio/READING.md#原课原声与板书同步)。** 有可用原录音就保留连续讲授，降噪时保留自然的粉笔声，复用已有配乐，让音乐为人声和板书让位，另留无配乐音轨。说话跟词，写字跟笔，等回答不加金环。下文的合成、分段和固定停顿只适用于另行批准的配音流程或旧版复现。

## 旧版 v6 流程（仅用于配音）

本流程将严格一手真源采集（**LLM 不参与文字创作**）、统一英文学者声音导演（Vertex AI `global` · `gemini-3.8-flash-tts` · `gemini:Orus` + `[TTS-GLITCH-SILENCE]` 崩坏拦截 + Cloud STT `0.05s` 词钟）、原生多 Agent / Swarm **True 3B1B v4**（纯英文零汉字画布 + 4× 超采样无 Hinting 文字引擎 + 锁定 2D 相机 + 300gsm 档案棉纸）、零 Swap 低负载原生 Skia 本地渲染（**严禁 GCS 上传**）、Vertex 零断档外挂字幕与 **“只审一遍就够（One-Pass Review Signoff）”** 闭环整合为统一生产线。已永久弃用 OpenAI Codex 派单（原 `dispatch_codex.py` / `orchestrate_40m.py` / [docs/codex-cloud-setup.md](codex-cloud-setup.md) 仅作历史归档与单测兼容保留）。

```text
[一手真源锁定]    真实课堂原录 (yt-dlp -> local/transcripts/<slug>/) + 官方讲义 (local/sources/<course>/)
        │  stage:plan  |  铁律：LLM 不参与文字创作；锁定 on_screen_terms="en" & subtitle_mode="external"
        ▼
[声音全链路]      Vertex AI global · gemini-3.8-flash-tts · gemini:Orus（配音版）
        │         act_audio.py verify-boundaries --verify-stt（永久拦截 [TTS-GLITCH-SILENCE]>=1.40s / Prompt-Leak / #449）
        │         lecture.py check + sync-manifest + cloud_align.py --mode stt（零本地 Whisper）+ Lyria 3 L08 配乐
        ▼
[v4 脚手架与切片] 独立 worktree: scaffold_40m.py 自动装配 pipeline/templates/true3b1b/ (4x 文字 + 300gsm 棉纸 + 锁定相机)
        │         自动注入 __skiaCreateCanvas + showCaps = ANIM_BURN_SUBTITLES !== '0' + slice_act_brief.py
        │  stage:ready-for-dev
        ▼
[原生 Swarm 实现] 1 幕高审美样板定调 → 其余各幕独立 worktree 并行实现（严格遵循 VISUAL_CONSTITUTION_v4.md）
        │         零画内中文 + 零底栏/长句 + 零闲置相机抖动 + 保留 cinema3d.ts / gradRect / 克制 glow / 300gsm 棉纸
        │         门禁：check_palette (含 PAPER_INK) + check_guardrails --strict-gold + rebuild-font + typecheck + check:frames
        ▼
[零 Swap 本地出片] render_host.py --engine native --low-priority --native-workers 3 --no-subtitles
        │         (systemd-run CPUWeight=15 IOWeight=15 MemorySwapMax=0 MemoryHigh=4G + nice 19 + ionice -c 3)
        │         subtitles.py build --backend vertex --workers 3 --soft-mux（0 覆盖断档 + 跨词扫雷 + 1s mov_text）
        │  开 OPEN PR (stage:in-review)
        ▼
[一次过审终审]    独立只读代码审计 + ffprobe (start_time=0, AV Δ<=1ms) + 1080p PNG 目视 + 60f 静态 0 抖动 + 实耳抽听
        │  (有阻塞项)──▶ 原 worktree 精准返工 + 增量重渲复核
        │  (0 阻塞项)
        ▼
[本地交付停审]    Local-Only Render Policy：母片与外挂字幕保留于 local/renders/<slug>/（严禁上传 GCS）
                  PR 标 stage:approved 并保持 OPEN ──▶ 等待用户最终拍板合并
```

---

## 1. GitHub 状态机与标签约定（已退役 `owner:codex` / `stage:ready-for-codex`）

| 标签 | 含义 | 责任角色 |
| :--- | :--- | :--- |
| `stage:plan` | 正在采集一手原录（`yt-dlp`）与官方讲义、编写零编造英文分镜与锁定 `Orus` 音色 | 主控导演 Agent |
| `stage:ready-for-dev` | `intake/<slug>/`、词钟 `word-timings.json`、音频质检与 `act<k>-brief.md` 已锁版，可并行启动分幕实现 | 原生多 Agent / Swarm |
| `stage:in-progress` | 各幕在独立 worktree 中按 `VISUAL_CONSTITUTION_v4.md` True 3B1B v4 标准实现并运行门禁 | 原生多 Agent / Swarm |
| `stage:in-review` | 整集 PR、无硬字幕 1080p60 母片与外挂字幕均已就绪，进入一次过审五步自证 | 独立审片 / 主控 Agent |
| `stage:changes-requested` | 实拍/实耳/字幕审片发现阻塞项，附精确时间码与帧号退回对应幕精修 | 原生多 Agent / Swarm |
| `stage:approved` | 五步签核全绿（0 阻塞项），**PR 保持 OPEN 等用户确认合并** | 用户最终拍板 |

---

## 2. 阶段细则

### 阶段 1：立项与严格一手真源定稿（LLM 不参与文字创作）

```bash
python3 pipeline/lecture.py new <slug> --course <course> --subject <subject> --title '<标题>' --format master --acts 6 --scenes-per-act 10
```

- `lecture.py new` 对所有非 CS336 新课自动写入 `"audio_language": "en"`, `"voice": "gemini:Orus"`, `"on_screen_terms": "en"`, `"subtitle_language": "zh"`, `"subtitle_mode": "external"`。
- 课堂录像课（`source_mode: "transcript"`，如 Stanford CS229）必须用 `yt-dlp` 拉取一手英文原录至 `local/transcripts/<slug>/`，并结合 `local/sources/<course>/` 官方讲义核准每一个公式与数字；严禁编造课堂外比喻与填充废话。
- 仅 `kind: "question"` 允许含 `?`；画面数字统一使用自然阿拉伯数字（`#345`）；CS229 60 镜正课锁定 `42–46 min`（~105–118 英文词/镜），40 镜 `l01` 锁定 `30–34 min`。

### 阶段 2：Vertex `Orus` TTS、`[TTS-GLITCH-SILENCE]` 质检、Cloud STT 词钟与 L08 配乐

```bash
python3 pipeline/act_audio.py synth-acts <slug> --voice Orus --model gemini-3.8-flash-tts --backend vertex --location global --use-stt
python3 pipeline/act_audio.py verify-boundaries <slug> --verify-stt
python3 pipeline/lecture.py check <slug>
python3 pipeline/lecture.py sync-manifest <slug>
python3 pipeline/cloud_align.py <slug> --mode stt --backend vertex
python3 pipeline/gemini_music.py --intake intake/<slug> --out local/music/<slug> --backend vertex
```

- `verify-boundaries --verify-stt` 永久拦截 `>= 1.40s` 镜内异常静音/声码器崩坏（`[TTS-GLITCH-SILENCE]`）、时长越界 Prompt-Leak 与 `#449` 边界错切；若整幕切点有轻微偏移，用 `act_audio.py reslice-boundary` 从整幕母带无损平移并实耳复听。
- 严禁加载任何本地 Whisper / PyTorch ASR 模型；配乐遵循 L08 克制配方（成片 `-16.7 LUFS`，提问 3s 思考窗净余量 `>= 18 dB`）。

### 阶段 3：独立 worktree True 3B1B v4 脚手架与原生多 Agent / Swarm 实现

```bash
git worktree add -b feat/<slug>-40m-scaffold local/worktrees/feat__<slug>-40m-scaffold origin/main
python3 pipeline/scaffold_40m.py scaffold <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold
python3 pipeline/slice_act_brief.py <slug> --worktree local/worktrees/feat__<slug>-40m-scaffold
```

- **样板先行 + Swarm 并行**：先由高审美模型精雕 1 幕样板，确认零画内中文（`[V4-NO-ON-SCREEN-CJK]`）、零底栏/长句（`[V4-TEXT-CLUTTER]`）、零闲置相机抖动（`[V4-BREATHE-JITTER]`）、4× 无 Hinting 顺滑文字与 300gsm 棉纸/`cinema3d.ts` 质感，再由原生多 Agent 在各自独立分幕 worktree 并行完成其余各幕。
- **全量确定性门禁**：
  ```bash
  export TMPDIR=/home/yang-zhi/cs336-lecture-animation/local/tmp
  python3 pipeline/check_palette.py local/worktrees/feat__<slug>-40m-scaffold/lectures/<slug>
  python3 pipeline/check_guardrails.py --strict-sub-coverage --strict-gold local/worktrees/feat__<slug>-40m-scaffold/lectures/<slug>
  python3 -m unittest discover -s pipeline/tests
  cd local/worktrees/feat__<slug>-40m-scaffold/lectures/<slug>
  python3 scripts/rebuild-font.py
  npm run typecheck
  npm run check:frames
  ```

### 阶段 4：零 Swap 本地无硬字幕出片、Vertex 外挂字幕与一次过审签核（Local-Only · NO GCS）

```bash
export TMPDIR=/home/yang-zhi/cs336-lecture-animation/local/tmp

# 1. 零 Swap 低负载原生 Skia 出片（不干扰前台桌面工作）
python3 pipeline/render_host.py <slug> --script render:full \
  --worktree local/worktrees/feat__<slug>-40m-scaffold \
  --engine native --low-priority --native-workers 3 --no-subtitles

# 2. Vertex 后置外挂双语字幕（--workers 3 + 重试 + 0 覆盖断档 + 跨词扫雷 + 1s mov_text）
python3 pipeline/subtitles.py build <slug> \
  --worktree local/worktrees/feat__<slug>-40m-scaffold \
  --backend vertex --workers 3 \
  --soft-mux local/renders/<slug>/<slug>-40m-full-bgm.mp4 \
  --soft-mux-out local/renders/<slug>/<slug>-40m-full-bgm.mp4
```

- **Local-Only Render Policy（严禁上传 GCS）**：所有成片 MP4 与外挂字幕保留在本地 `local/renders/<slug>/`，**严禁上传至任何 Google Cloud Storage (`gs://`) 存储桶**；仅在用户显式要求时才按需执行 `pipeline/drive_folder.py`。
- 复杂组合渲染脚本必须写成独立 `.sh` 后再交给 `systemd-run --user --scope -p CPUWeight=15 -p IOWeight=15 -p MemorySwapMax=0 -p MemoryHigh=4G -- nice -n 19 ionice -c 3`，**严禁**在 `bash -c "..."` 内直接塞 `$VAR`。
- 呈报用户前必须跑完 **One-Pass Signoff 五步闭环**：独立只读代码审计 + `ffprobe`（`start_time=0`, `AV Δ <= 1ms`）+ NVMe `local/tmp/` 1080p PNG 全幕目视核验与 `60-frame static-shimmer = 0` 验证（审毕即清）+ 终版 MP4 实耳抽听 + 字幕 0 断档核查，随后推送并保持 **OPEN PR**（`stage:approved`）等待用户确认合并。

---

## 3. 历史工程与归档脚本说明

- `lectures/l01..l17/`（Stanford CS336 全 17 讲已定版合入 `main`）、`editions/`、`film/`、`lectures/l15-upper/` 保持只读封存。
- `pipeline/dispatch_codex.py`、`pipeline/orchestrate_40m.py`、`docs/codex-cloud-setup.md`、`VISUAL_CONSTITUTION_v2.md` 与 `VISUAL_CONSTITUTION_v3.md` 仅作历史归档与单测兼容保留，所有新课程一律采用 True 3B1B v4 流水线与 `VISUAL_CONSTITUTION_v4.md`。
