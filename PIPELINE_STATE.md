# CS336 动画流水线状态快照（PIPELINE_STATE · 云端交接基线）

> 更新时间：2026-12-03 17:46 (UTC+8) · **本机已全面进入 Drain-Only 冻结收尾，后续全链路迁移至 GCP 云开发机 `cs336-cloud` 续跑**

## 1. 唯一主干分支与底座升级（全部合入 `main`）
- **唯一主干**：`main`（当前最新基线：**`ac28218`**；仅推 `origin/main`）。
- **底座与门禁 PR（全链路闭环）**：

| PR | 分支 | 状态 | Merge Commit | 交付摘要 |
| :--- | :--- | :--- | :--- | :--- |
| **#131** | `feat/infra-gcp-workstation` → `main` | **MERGED** | `5d30c26` | GCP Spot 云开发机一键工具链：`pipeline/gcp_vm.py`、`docs/gcp-workstation-setup.md`、`pipeline/tests/test_gcp_vm.py`（`trial`/`turbo` 两档、`CLOUDSDK_METRICS_ENVIRONMENT=datacloud.antigravity`、45 分钟空闲自动 `poweroff`、UBLA/PAP 私有 GCS 双端对称同步且双重硬拦 `.env`/密钥，单测 **34/34 OK**） |
| **#128** | `chore/infra-tmpfs-hygiene` → `main` | **MERGED** | `fd2afb8` | `/tmp` tmpfs 防爆（全子进程 `TMPDIR/TMP/TEMP` 默认导向 NVMe `local/tmp/`，保留 `/tmp/cs336-host-render.lock`）、白班渲染默认 `DEFAULT_NATIVE_WORKERS=2`、`pipeline/check_guardrails.py` 接入单条字幕超长冻结/漏翻拉伸检测与 `--strict-sub-coverage` 硬门禁，永久写入 `AGENTS.md`/`GEMINI.md`/`dispatch_codex.py` |
| **#111** | `chore/infra-hard-cut-guardrails` → `main` | **MERGED** | `612428c` | `remotion-starter` 内置 `src/hard-cuts.ts` + `check-hard-cuts.ts` + `CS336_NATIVE_WORKERS`/`nice 19` + `<=60f` 尾空窗校验；新增 `pipeline/check_guardrails.py` 接入 CI |

---

## 2. GCP 云开发机（`cs336-cloud`）就绪状态
- **GCP 项目**：`project-9df2db2e-a42b-4eec-b53`（已启用 `compute` / `storage` API）
- **实例规格**：`cs336-workstation` · `us-central1-a`（爱荷华）· `34.16.117.99` · Spot（`STOP` 保盘）· **`n2-custom-12-65536`（12 vCPU / 64 GiB RAM + 150 GB `pd-balanced` SSD）**
  - *配额说明*：受新项目初始全局 `CPUS_ALL_REGIONS = 12` 限制先落 12c64g 立即开工；后续在 Console 提额至 32 后可三步无损升配 `c2d-standard-16` / `n2-standard-16`。
- **同区私有 GCS Bucket**：`gs://cs336-anim-project-9df2db2e-a42b-4eec-b53`（`us-central1`，UBLA + Public Access Prevention，同区 0 流量费）
- **环境与素材验收**：本机 `~/.ssh/config` 已写入 `Host cs336-cloud`（可直接用于 **Antigravity Remote-SSH**）；云机已装 `node v22.23.5`、`ffmpeg 6.1.1`、`codex-cli 0.173.0`、`gh 2.106.0`、33 款中文字体、`TMPDIR=~/cs336-lecture-animation/local/tmp`、`cs336-idle-shutdown.timer`（45 分钟空闲自动 `poweroff`）；已拉齐 **13.6 GiB** 本地素材（`voice`/`music`/`transcripts`/`human-queue/incoming`，**0 `.env`/密钥**）。
- **云端首次开工前用户仅需补做 3 项认证**：
  1. `gh auth login`
  2. `codex login`
  3. 按需在云机 `~/cs336-lecture-animation/.env` 填入 `GEMINI_API_KEY=...`（**严禁写 `CODEX_CLOUD_ENV`**），并 `git pull --ff-only` 同步最新 `main`（含 L09–L17 与本快照）以及从 GCS 增量补传新产生的 `local/voice/l09..l17-40m-en/`（如需要）。

---

## 3. 已合入 `main` 终版正片（L01–L03）

| 讲次 | 最新合入 PR | Merge Commit | 成片规格（1920×1080 60fps） | 质量与字幕覆盖状态 |
| :--- | :--- | :--- | :--- | :--- |
| **L02** | **#108** (`fix/l02-polish`) | `0190755` | `162,212f` · `45.06m` · AV Δ `0.3ms` (`l02-40m-full{-bgm}.mp4`, 158M/167M) | 硬切 `209 → 1`、动效平滑、`cut.json` 84/84 同步；*远期云端可补*：跨讲扫描 `#112` 提示 6 处偏长切分（含 1 处真漏句，非紧急） |
| **L03** | **#133** (`fix/l03-sub-coverage`)<br>**#109** (`fix/l03-polish`) | **`151ccd5`**<br>`b878b66` | **`168,252f` · `46.74m` · AV Δ `0.0ms`** (`l03-40m-full{-bgm}.mp4`, 178M/187M) | **全片 100% 终版绿灯**：硬切 `268 → 0`；**PR #133 已补全全部 15 处中段/尾段漏翻与冻结字幕（含用户反馈 `29:04`/`32:54`/`33:44`）**，`--strict-sub-coverage lectures/l03` **0 errors / 0 warnings**，84/84 `cut.json` 100% 同步，CI 2/2 SUCCESS |

---

## 4. 待人工审看的 OPEN 终版正片 PR（L04 / L05 / L06 · 严禁自动合入 `main`）

| 讲次 | OPEN PR | 分支 / HEAD | 母片规格（精修重渲版） | 现状与待办（云端/夜间按需补齐） |
| :--- | :--- | :--- | :--- | :--- |
| **L04** | **PR #80** | `feat/l04-40m-scaffold`<br>`692458c` | `172,657f` · `47.96m` · AV Δ `0.7ms`<br>`l04-40m-full{-bgm}.mp4` (190M/200M) | **OPEN / MERGEABLE / CI 2/2 全绿**：`hardSwitches 222→0`、`cut.json` 84/84 同步；*云端待补字幕债（#112）*：**5 处**偏长/疑似漏翻 |
| **L05** | **PR #100** | `feat/l05-40m-scaffold`<br>`5d7855f` | `168,384f` · `46.77m` · AV Δ `0.0ms`<br>`l05-40m-full{-bgm}.mp4` (182M/192M) | **OPEN / MERGEABLE / CI 2/2 全绿**：`hardSwitches 233→0`、补齐 Act 2 s07/s12 漏字幕、`cut.json` 84/84 同步；*云端待补字幕债（#112）*：**23 处**中/尾段漏翻拉伸（建议云端批量热修重渲） |
| **L06** | **PR #106** | `feat/l06-40m-scaffold`<br>`03bd590` | `164,105f` · `45.58m` · AV Δ `0.3ms`<br>`l06-40m-full{-bgm}.mp4` (162M/172M) | **OPEN / MERGEABLE / CI 2/2 全绿**：`hardSwitches 214→0`、补齐 Act 3 s01 尾字幕、`cut.json` 84/84 同步；*云端待补字幕债（#112）*：**39 处**中/尾段漏翻拉伸（建议云端批量热修重渲） |

---

## 5. 云端续跑中的在制讲次（L07 / L08 · 本机已干净停机）

### L07（远端基线：`origin/feat/l07-40m-scaffold` @ **`6e98f38`**）
- **已完成并 R1 合入脚手架（2/7 幕）**：
  - **Act 1/7**：**PR #127** → MERGED（`2218a26`，`Closes #113`，12 镜 / `23,478f` / `391.30s` / 0 硬切，母片 `l07-40m-act1.mp4` 59M）
  - **Act 2/7**：**PR #132** → MERGED（`6e98f38`，`Closes #114`，12 镜 / `23,693f` / `394.88s` / 0 硬切，母片 `l07-40m-act2.mp4` 53M）
- **待在 `cs336-cloud` 续跑（5/7 幕）**：
  - **Act 3–7**：Issues **#115, #116, #117, #118, #119**（全部未开工，可在云机开 `CS336_NATIVE_WORKERS=10..12` 并行完稿）
  - **终版总装前非阻塞顺手补匀（3 处 `--strict-sub-coverage`）**：`act1 s08 cap[7]`（8.25s）、`act2 s06 cap[5]`（5.72s）、`act2 s08 cap[13]`（5.10s），合片前统一补匀并同步 `src/data/cut.json` 84/84。

### L08（远端基线：`origin/feat/l08-40m-scaffold` @ **`e37a606`**）
- **音轨与脚手架锁帧**：84 镜 / `171,890f` 口播 + `1,350f` 停顿 = `173,240f`（`48.12m` @ 60fps），714 条能量对齐字幕 `0` 断词 / `0` 滞留 / `tail_gap=0`。
- **已完成并 R1 合入脚手架（3/7 幕）**：
  - **Act 1/7**：**PR #129** → MERGED（`403053d`，`Closes #120`，12 镜 / `24,913f` / `415.22s` / 0 硬切，母片 `l08-40m-act1.mp4` 36M）
  - **Act 2/7**：**PR #130** → MERGED（`3a96ead`，`Closes #121`，12 镜 / `24,477f` / `407.95s` / 0 硬切，母片 `l08-40m-act2.mp4` 24M）
  - **Act 3/7**：**PR #135** → MERGED（`e37a606`，`Closes #122`，12 镜 / `23,412f` / `390.20s` / 0 硬切 / `--strict-sub-coverage` **0/0**，母片 `l08-40m-act3.mp4` 25M）
- **待在 `cs336-cloud` 续跑（4/7 幕）**：
  - **Act 4–7**：Issues **#123, #124, #125, #126** → 全合入 `feat/l08-40m-scaffold` 后执行 `sync:master`、合成 `l08-40m-full{-bgm}.mp4` 并开最终 PR 至 `main`（保留 OPEN 等人工审看）。

---

## 6. L09–L17 前期筹备总览（**9/9 讲 100% 完稿并合入 `main`**）

> `python3 pipeline/lecture.py check-all` 全仓 **L01–L17 全部 17/17 讲 `源稿准备完成`**，`--strict-sub-coverage` 全 **0 errors / 0 warnings**，`score.py check` 全部 4 乐章通过，全部严守 1:1 逐句覆盖（0 漏句 / 0 分号 / 0 星号）。

| 批次 / PR | Merge Commit | 覆盖讲次 | 关键指标（每讲 84 镜 / 7 幕 / 完整 6 件套） | 下一步（云端阶段） |
| :--- | :--- | :--- | :--- | :--- |
| **分片 1 · PR #134** | `c435057` | **L09, L10, L11** | L09 `6,994w` (`min zh/en 1.45`) / L10 `7,007w` (`1.57`) / L11 `7,026w` (`1.53`)；本地送读包 `local/voice/l09..l11-40m-en/` 就绪 | 云端批量生成 Gemini TTS + Lyria BGM + 能量对齐，建 7 幕脚手架进入生产 |
| **分片 2 · PR #136** | `bdd9ca9` | **L12, L13, L14** | L12 `6,971w` (`min zh/en 1.41`) / L13 `7,042w` (`1.49`) / L14 `7,049w` (`1.51`)；本地送读包 `local/voice/l12..l14-40m-en/` 就绪 | 同上 |
| **分片 3 · PR #137** | `ac28218` | **L15, L16, L17** | L15 `7,094w` (`min zh/en 1.79`) / L16 `7,026w` (`1.71`) / L17 `7,066w` (`1.72`，已于 `sources.md` 锚定 Spring 2026 多模态 `lecture_17.py` 58 处行号)；本地送读包 `local/voice/l15..l17-40m-en/` 就绪 | 同上 |

---

## 7. 本地 Worktree 状态
- **主仓**：`cs336-lecture-animation` (`main`)
- **已清理**：L02/L03 全部热修 worktree（含 `fix__l03-sub-coverage`）、`infra__tmpfs-hygiene`、`infra__gcp-workstation`、`intake__l09-l11`、`intake__l12-l14`、`intake__l15-l17`、L07 `act1..7`、L08 `act1..7` 均已清理完毕。
- **暂保留（均已停机无进程）**：
  - `local/worktrees/feat__l04-40m-{scaffold,act1..7}`（待 PR #80 人工审看合并后清理）
  - `local/worktrees/feat__l05-40m-{scaffold,act1..7}`（待 PR #100 人工审看合并后清理）
  - `local/worktrees/feat__l06-40m-{scaffold,act1..7}`（待 PR #106 人工审看合并后清理）
  - `local/worktrees/feat__l07-40m-scaffold`（`6e98f38`）、`local/worktrees/feat__l08-40m-scaffold`（`e37a606`）

---

## 8. 底层运行硬约束（本机与云端通用，详见 `docs/codex-cloud-setup.md` / `docs/gcp-workstation-setup.md`）
- **严禁写 `CODEX_CLOUD_ENV`**：`.env` 禁止写入 `CODEX_CLOUD_ENV`；严禁向 Git 或 GCS 上传 `.env` / `.wav` / `.mp3` / `.mp4` / 密钥文件。
- **编码与渲染并发**：本机默认 `--local --model gpt-6.2-astra --effort max`、`render_host.py` 默认 `DEFAULT_NATIVE_WORKERS=2`（白班零过载）；云机 `cs336-cloud`（12c64g）可开 `CS336_NATIVE_WORKERS=8..10`（升配 16c 后可开 `12`），所有渲染仍须经 `pipeline/render_host.py` 单路 `flock` 锁 + `nice 19 / ionice -c 3`。
- **`/tmp` 内存盘红线**：严禁在 `/tmp` 建大体积临时目录；全部子进程 `TMPDIR/TMP/TEMP` 已默认导向 NVMe `local/tmp/` 并随脚本清理。
- **严禁本地 Whisper / ASR**：逐词节拍直读已入库的 `intake/<id>/word-timings.json` 或零模型 `pipeline/cloud_align.py --mode energy`。
- **字幕覆盖与硬切双门禁**：所有新讲与修改必须通过 `python3 pipeline/check_guardrails.py --strict-sub-coverage lectures/<id>`（0 errors / 0 warnings），保持 1:1 逐句覆盖、零单条超长冻结、零 `tail_gap > 60f`、零旧版 `story.ts` 误判硬切。
