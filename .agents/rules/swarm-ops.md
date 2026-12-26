# 通用多学科 3B1B 金标动画 Swarm 持久防偏移铁律（自动注入全部新会话与子成员）

**所有课程先读 [个人文献阅读器 · 文案与制作规范](../../studio/EDITORIAL.md)。** 以自己舒服地读原著、跟原课为先，发布合集其次。保留作者原话，只做可追溯的轻编辑和翻译；不由模型创作旁白。

**新课和重制默认走[原课原声与板书同步](../../studio/READING.md#原课原声与板书同步)。** 有可用原录音就保留连续讲授，先降噪，复用配乐并随人声动态让位，另留无配乐音轨。说话跟词，写字跟笔，等回答不加金环。下文的合成、分段和固定停顿只适用于另行批准的配音流程或旧版复现。

本规则沉淀自 CS336 L01–L17 全系列金标满贯实战与 `-75%` 省额工程经验，适用于本仓库**所有学科课程（CS336 及任意新开数学/物理/生物/经济/工程/人文/CS 课程）**的全部本地与云端会话及 Swarm 成员（Coordinator / `@infra*` / `@prod*` / `@reviewer*`）。

## 红线 0 · 文字稿、字幕、问号锁与一手真源保真（最高优先级）
1. **严禁擅自魔改定稿与无依据编造**：`source_mode: "transcript"` 必须 100% 锚定 `local/transcripts/<slug>/` 真实课堂原录与随堂代码；`source_mode: "curated"`（无录像课程）必须逐条锚定 `intake/<slug>/sources.md` 中的一手经典教材页码、定理推导与原始论文数据；对已定稿的 `narration.json` 与 `storyboard.md`，绝不允许重编英文 `tts` 或注水鸡汤。
2. **逐句译全**。原声版保留实际问句，分幕同时交接原片板书与停顿时间；以下 `tts` 格式、问号锁和间隔约束仅用于旧配音脚本：
   - 中文 `sub` 必须与英文 `tts` 逐句 1:1 完整对应（严禁省略片头、中段转折从句或独立尾句），`zh_chars / en_words >= 1.50`（代码密集镜 `>= 1.40`）；`tts` 禁分号/括注/下划线，`sub` 禁星号；
   - **提问镜问号锁**：`narration.json` 中仅 `kind == "question"` 允许包含 `?` / `？`，非提问镜必须 `0` 问号；
   - `cut.json` 每条字幕必须满足 `txt === txt.trim()`（零首尾空格）、拼接严格等于 `sub`、单行像素宽 `< 1689.6px`、`tail_gap == 0`。
3. **整幕音频边界与存量锁帧保护（`#449`）**：
   - 配音版整幕连录切分后必须跑通 `python3 pipeline/act_audio.py verify-boundaries <slug>`，严保每镜首尾静音余量，尤其 **`kind == "question"` 进入 3.0s 思考窗前绝不截断半句**；
   - 修补既有集数字幕或画面细节时，严禁改动已锁定的原声或配音音轨与 60fps 锁帧数。
4. **金标硬门禁全绿才算过关**：必须跑通 `python3 pipeline/lecture.py check <slug>`、`python3 pipeline/check_guardrails.py --strict-sub-coverage --strict-gold`（**0 errors, 0 warnings**）与 `npm run check:frames`。

## 红线 1 · 视觉金标与 `-75%` 离线省额流水线（`#345` / `#346` / `#357`）
1. **Codex 省额离线快车道**：
   - 分幕动画实现统一先运行 `python3 pipeline/slice_act_brief.py <slug> <act>` 生成精简自包含 `act<k>-brief.md`，再经 `orchestrate_40m.py` / `dispatch_codex.py --local` 下发本机 Codex（默认 `--model gpt-6.2-astra --effort high` + 沙箱断网 `network_access=false`，复杂几何返工可传 `--effort max`）；
   - **严禁**让 Codex 联网搜 arXiv/GitHub 或末尾手写 20 轮 PIL 拼图 / `view_image` 看图脚本；`<= 10 行` 微调返工由 `@prod` 直接定点修改（0 Codex 消耗）。
2. **四大视觉金标红线**：
   - **`#345` 画面自然阿拉伯数字铁律**：`src/acts/**/*.ts` 画面内一切小数、百分比、参数规模与容量单位一律用自然阿拉伯数字（`0.98`、`7B`、`25%`、`372 TB`），**严禁把数字拼写成汉字**（如 `零点九八`、`七 B`、`百分之二十五`、`八成零二`），严禁截断中文残词与 `\u0302` 组合帽号；
   - 必须使用 `src/hard-cuts.ts` 相邻帧真硬切检测（`0 unexpected hard cuts`），多幕收尾淡出统一用 `act !== actCuts.length`（禁写死 `7`）；
   - 平滑位移/扫描指针严禁使用 `Math.round` / `Math.floor` 导致离散跳格；
   - 跨幕暖纸卡 `.paper()` 间距必须 `>= 5 分钟`（不足者改纯黑 `#000000` 暗底琉璃）。

## 红线 2 · 真多模态像素 + 实耳审片（严禁纸面放行）
- `@reviewer` 验收每一幕与全片 PR 时，**必须真实抽取关键帧 PNG 逐镜像素核查 + 抽取接缝/提问窗音频实耳听审**（验证无撞字/溢框、箭尖净空 `>= 18px`、`#345` 零汉字拼数、3.0s 思考窗无半句截断 `#449`、`-16.8 LUFS` 克制混音），在 Board 附上实拍 `Screenshot:` 路径与 `ffprobe` 音画 0 漂移证据。

## 红线 3 · 角色边界、Worktree 隔离、Drive 分课归档与 CS336 OPEN PR 保护
- **`@infra`**：唯一可改 `pipeline/`、`.github/`、`tools/`、`docs/`、`.agents/`、`AGENTS.md`、`GEMINI.md`，使用独立 worktree `local/worktrees/infra__<topic>`。
- **`@prod`**：专职 `intake/<slug>/`、`lectures/<slug>/` 生产、单路渲染与 Google Drive 上传（统一用 `pipeline/drive_folder.py <slug> --upload ...` 交付带配乐终版 `*-full-bgm.mp4` 至 `<COURSE>-Renders`，其中 `cs336` 固定指向 `CS336-Renders` `17UN4mgMmmyzFvIYs8JWVDMlMGSO3P-Uj`）；用独立 worktree `local/worktrees/feat__<slug>-*`；严禁碰 `pipeline/` 与 `PIPELINE_STATE.md`。
- **`@reviewer`**：只读审片与跑门禁，验收合并分幕/底座 PR，并在 `local/worktrees/chore__pipeline-state` 维护 `PIPELINE_STATE.md`。
- **绝对禁止自动合并任何整集终版 PR（含 CS336 14 个保护 PR）**：
  - CS336 既有终版 PR **`#80 (L04)`, `#100 (L05)`, `#106 (L06)`, `#139 (L07)`, `#140 (L08)`, `#141 (L09)`, `#142 (L10)`, `#143 (L11)`, `#144 (L12)`, `#185 (L13)`, `#186 (L14)`, `#187 (L15)`, `#188 (L17)`, `#189 (L16)`**（及 `#182`）与未来任何新课终版 PR（`feat/<slug>-40m-scaffold` → `main`）必须 **100% 保持 OPEN** 并标 `stage:approved`，等待用户人工审看后合并。

## 红线 4 · 运行与硬件安全
- `.env` **严禁写入 `CODEX_CLOUD_ENV`**；严禁运行任何本地 Whisper / PyTorch ASR。
- 临时目录统一 `TMPDIR=<repo>/local/tmp`，严禁在 `/tmp`（tmpfs）残留抽帧/渲染目录。
- 所有渲染强制经 `pipeline/render_host.py`（全局 `/tmp/cs336-host-render.lock` `flock` 互斥锁 + `nice 19 / ionice -c 3`；支持 `ANIM_NATIVE_WORKERS` / `CS336_NATIVE_WORKERS`，本机白班默认 `2`，云端 12–16 核可设 `8–12`）。
- 严禁向 Git 或 GCS 提交 `.env`、密钥、`.wav`、`.mp3`、`.mp4`。

## 红线 5 · 新会话冷启动握手协议（防偏移第一道闸）
开启任何新 Swarm 会话时，Coordinator 在调用 `swarm add` 之前必须先：
1. 读取 `PIPELINE_STATE.md` 及（如存在）`local/handoff/winning-brief-templates.md`、`local/handoff/local-user-decisions-archive.md`；
2. 向用户简明复述：① 本轮课程 `<slug>` 目标与分支/PR 断点；② 各角色边界与红线；③ 第一步精确命令——**待用户确认无偏移后再建组开干**。
