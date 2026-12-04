# CS336 动画流水线状态快照（PIPELINE_STATE · 云端实况）

> 更新时间：2026-12-04 11:55 (UTC+8) · **GitHub 写权限全面解锁；L05–L08 终审绿灯 OPEN PR（`#100/#106/#139/#140`）全部标注 `stage:approved`；L09 Act 1 v2 黄金配方样片通过用户与多模态验收（Drive `1sC4aEIZ0Y1pTAQ6yvEQMSQsmIUfLSNuw`）；当前正执行 L09–L17 教授课堂体文稿修订 + v2 黄金音画重对齐（`gemini-3.8-flash-tts` 48kHz `-17 LUFS` + Vertex 多模态真实听音对齐 + 3B1B 毛毡钢琴无鼓点 `-13.5 LUFS` BGM）**

## 1. 唯一主干分支与底座升级

- **唯一主干**：`main`（`origin/main`，当前最新基线 **`7542991`**，已合入底座 **PR #146**）。
- **底座与门禁 PR**：

| PR | 分支 | 状态 | Merge Commit / HEAD | 交付摘要 |
| :--- | :--- | :---: | :--- | :--- |
| **#146** | `chore/gcp-vertex-scaffold-infra` → `main` | **MERGED** | `7542991` | Vertex AI `gemini-3.8-flash-tts`（48kHz / `-17.0 LUFS` / 冒号导演指令防复读）、`cloud_align.py --mode gemini --backend vertex`（真实听音起音/气口对齐 + `tail_pad` 自检重试 + `--intake` worktree 支持）、`gemini_music.py --style-3b1b`（`-13.5 LUFS` 无鼓点毛毡钢琴）、`scaffold_40m.py realign`（100% 复用动画源码重映）、`lecture.py` worktree 自动识别，36/36 `unittest` 全绿 |
| **#138** | `chore/pipeline-state` → `main` | **MERGED** | `17c9c6e` | 阶段性 `PIPELINE_STATE.md` 同步 |
| **#131** | `feat/infra-gcp-workstation` → `main` | **MERGED** | `5d30c26` | GCP Spot 云开发机一键工具链（`pipeline/gcp_vm.py`、45 分钟空闲关机、UBLA/PAP 私有 GCS 双端同步且硬拦 `.env`/密钥） |
| **#128** | `chore/infra-tmpfs-hygiene` → `main` | **MERGED** | `fd2afb8` | `/tmp` tmpfs 防爆（全子进程 `TMPDIR` 导向 NVMe `local/tmp/`）、`DEFAULT_NATIVE_WORKERS=2`、`--strict-sub-coverage` 字幕全覆盖硬门禁 |
| **#111** | `chore/infra-hard-cut-guardrails` → `main` | **MERGED** | `612428c` | `src/hard-cuts.ts` 相邻帧真硬切检测 + `pipeline/check_guardrails.py` 接入 CI |

---

## 2. GCP 云开发机（`cs336-cloud`）运行环境
- **GCP 项目**：`project-9df2db2e-a42b-4eec-b53` · 实例 `cs336-workstation` (`us-central1-a`, `n2-custom-12-65536`, 12 vCPU / 64 GiB RAM / 150 GB SSD，当前约 `114G` 可用)
- **同区私有 GCS Bucket**：`gs://cs336-anim-project-9df2db2e-a42b-4eec-b53`
- **Google Drive 审片目录**：`CS336-Renders`（Folder ID：`17UN4mgMmmyzFvIYs8JWVDMlMGSO3P-Uj`）
- **认证状态**：`gh`（写权限已解锁）、`codex`、`gcloud` Vertex AI、`gdrive` 均已就绪；`.env` 严禁写入 `CODEX_CLOUD_ENV`。

---

## 3. 已合入 `main` 终版正片（L01–L03）

| 讲次 | 最新合入 PR | Merge Commit | 成片规格（1920×1080 60fps） | 质量状态 |
| :--- | :--- | :--- | :--- | :--- |
| **L02** | **#108** (`fix/l02-polish`) | `0190755` | `162,212f` · `45.06m` · AV Δ `0.3ms` (`158M/167M`) | 硬切 `209 → 1`、84/84 同步（远期可补 #112 提示 6 处偏长切分） |
| **L03** | **#133** (`fix/l03-sub-coverage`) / **#109** | `151ccd5` / `b878b66` | `168,252f` · `46.74m` · AV Δ `0.0ms` (`178M/187M`) | 全片终版绿灯：`--strict-sub-coverage` 0/0，84/84 同步，CI 2/2 SUCCESS |

---

## 4. 已终审通过的 OPEN 终版正片 PR（L04–L08 · 均标 `stage:approved` · **严禁自动合入 `main`**）

| 讲次 | OPEN PR | 分支 / HEAD | 完整正片母片（1080p60） | GCS & Google Drive 交付 | 审片报告与状态 |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **L04** | **PR #80** | `feat/l04-40m-scaffold` (`692458c`) | `172,657f` · `47.96m` · AV Δ `0.7ms` (`190M/200M`) | GCS 已同步 | **OPEN / `stage:approved`**（远期按需补 5 处字幕债） |
| **L05** | **PR #100** | `feat/l05-40m-scaffold` (`8f883b4`) | `168,384f` · `46.77m` · AV Δ `0.0ms` (`183M/193M`) | GCS 已同步 | **OPEN / `stage:approved`**（R2 APPROVE，补齐 18 镜漏翻，`--strict-sub-coverage` 0/0；`reviews/l05/pr-100-r2.md`） |
| **L06** | **PR #106** | `feat/l06-40m-scaffold` (`37c79a7`) | `164,105f` · `45.58m` · AV Δ `0.3ms` (`165M/174M`) | GCS 已同步 | **OPEN / `stage:approved`**（R2 APPROVE，补齐 23 镜漏翻，`--strict-sub-coverage` 0/0；`reviews/l06/pr-106-r2.md`） |
| **L07** | **PR #139** | `feat/l07-40m-scaffold` (`ae56df4`) | `166,386f` · `46.22m` · AV Δ `0.0ms` (`172M/181M`) | GCS + Drive `1ZhxN6K86gJ9ojWk-rli2Q9otThHdGxHw` | **OPEN / `stage:approved`**（7/7 R1 + 4 处微调 + 终审留痕；`reviews/l07/final-assembly-r1.md`） |
| **L08** | **PR #140** | `feat/l08-40m-scaffold` (`b364d58`) | `173,240f` · `48.12m` · AV Δ `0.3ms` (`189M/199M`) | GCS + Drive `1oRLk40oBmaSfZhvqXDbp-Oog823SXbQL` | **OPEN / `stage:approved`**（7/7 过审 + 739 字幕 0 折行 + 终审留痕；`reviews/l08/final-assembly-r1.md`；**L05–L08 黄金音画基线**） |

---

## 5. L09–L17 v2 黄金配方纠偏与双线推进（进行中）

> - **根因复盘与样片验证**：L09–L12 首版曾因误用 `gemini-2.5-flash-preview-tts`（24kHz / `-20.4 LUFS`）、`cloud_align.py --mode energy`（句内 `0.9–1.7s` 偏差）及偏响短循环 BGM 导致听感与节奏偏离 L08。已落地 v2 黄金配方并在 **L09 Act 1 v2 隔离样片**（Drive `1sC4aEIZ0Y1pTAQ6yvEQMSQsmIUfLSNuw`，`reviews/l09/act1-v2-pilot.md`）验收通过：人声 `-16.7 LUFS`（`gemini-3.8-flash-tts` 48kHz）、3B1B 毛毡钢琴无鼓点 BGM `-13.3 → -13.5 LUFS` 归一 + `-18.5 dB` 侧链闪避（提问窗净余量 `17.9 dB`）、Vertex 多模态真实听音对齐（46 句尾中位误差 `0.000s`，抽检误差 `<= 0.1–0.2s`）。
> - **PR #145**（旧版 `chore/l09-17-audio-manifests`）已关闭，由 v2 清单取代。
> - **当前第一步**：由 `@prep-l09` 先完成 L09 `narration.json` 对齐 L05–L08 教授课堂体样稿（`feat/intake-l09-l08-style`），用户确认前 3 镜后再批量推进 L10–L17 修订、v2 音画重对齐与剩余分幕编码（L13–L17 分幕 Issues `#147–#181` 已全量建齐）。

| 讲次 | OPEN PR / 分幕 Issues | 既有动画资产（100% 可通过 `realign` 复用） | Google Drive ID（v2 过审后原地 `update`） | 当前状态 |
| :--- | :--- | :--- | :--- | :--- |
| **L09** | **PR #141** (`stage:in-progress` · OPEN) | 7/7 幕动画代码已验收（`7ffecfb`）；Act 1 v2 样片已过审 | `1bUeJnlU54_WFj_0NzVKsyhcPL1R0onbV` | `@prep-l09` 重写 `narration.json` 样稿中（对齐 L08 教授体） |
| **L10** | **PR #142** (`stage:in-progress` · OPEN) | 7/7 幕动画代码已验收（`5a16589`） | `1ViZIKfiMXG_CUUhT5fy7emjhAVdeeAyq` | HOLD 等 L09 样稿定调后批量 v2 刷新 |
| **L11** | **PR #143** (`stage:in-progress` · OPEN) | 7/7 幕动画代码已验收（`3c0ca8b`） | `1zu4-phd5acDcoIUKqIggl2eNInSsR-5n` | HOLD 等 L09 样稿定调后批量 v2 刷新 |
| **L12** | **PR #144** (`stage:in-progress` · OPEN) | 7/7 幕动画代码已验收（`545e7df`） | `12EDwmudJM23mod6DxkU8OJy4s69jp_nj` | HOLD 等 L09 样稿定调后批量 v2 刷新 |
| **L13** | Issues **`#147–#153`** (Act 1–7) | Act 1 (`ce4f432`) / Act 2 (`177abbd` R3) / Act 3 (`761f0af` R2) / Act 5 (`0669eb3` R1) 已过审；Act 4 (`4902919`) / Act 6 (`1fdff0b`) 已完码待 v2 重映；Act 7 待编码 | *(待总装上传)* | HOLD 等 v2 音轨就绪后重映并续跑 Act 7 |
| **L14** | Issues **`#154–#160`** (Act 1–7) | Act 2 (`f25e205` R1) 已过审；Act 1 (`f57f6d7`) 已完码待 v2 重映；Act 3–7 待完成 | *(待总装上传)* | HOLD 等 v2 音轨就绪后重映并续跑 Act 3–7 |
| **L15** | Issues **`#161–#167`** (Act 1–7) | 待编码（**严禁触碰封存目录 `lectures/l15-upper/`**） | *(待总装上传)* | 排队等 L09 样稿定调与 v2 音轨 |
| **L16** | Issues **`#168–#174`** (Act 1–7) | 待编码 | *(待总装上传)* | 排队等 L09 样稿定调与 v2 音轨 |
| **L17** | Issues **`#175–#181`** (Act 1–7) | 待编码（锚定 Spring 2026 多模态） | *(待总装上传)* | 排队等 L09 样稿定调与 v2 音轨 |

---

## 6. 底层运行与审片硬约束（通用红线）
- **严禁自动合入整集最终 PR**：L04 (`#80`)、L05 (`#100`)、L06 (`#106`)、L07 (`#139`)、L08 (`#140`) 及 L09–L17 最终 PR 一律保持 **OPEN** 等用户最终确认。
- **严禁写 `CODEX_CLOUD_ENV` / 严禁本地 Whisper / 严禁 `/tmp` 大目录**：全部临时抽帧统一放 NVMe `local/tmp/` 并随脚本清理；严禁向 Git/GCS 提交 `.env`、密钥、`.wav`、`.mp3`、`.mp4`。
- **编码与渲染并发**：底层动画源码走本机 Codex `gpt-6.2-astra --effort max`；所有渲染走 `pipeline/render_host.py`（全局 `/tmp/cs336-host-render.lock` + `nice 19 / ionice -c 3`，云机 12c64g 设 `--native-workers 8`）。
- **升级版多模态审片门禁**：每讲/每幕须满足 `--strict-sub-coverage` 0/0、0 unexpected hard cuts、Skia 0 折行、人声 `~-17.0 LUFS` / BGM `-13.5 LUFS` 归一 + `-18.5 dB` 侧链闪避、随机中段 3 镜真实听音 vs 同秒字幕/画面误差 `<= 0.3s`，并在 Board 附实拍 `Screenshot:` 证据与 `ffprobe` 0 漂移报告。
