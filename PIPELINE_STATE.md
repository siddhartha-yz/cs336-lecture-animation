# CS336 动画流水线状态快照（PIPELINE_STATE · 云端实况）

> 更新时间：2026-12-04 12:20 (UTC+8) · **L09 Gold 全集（84 镜 / `157,868f` / 43.85 min · AV Δ `0.33ms`）已通过终审 FINAL APPROVED、原地更新 Google Drive（`1bUeJnlU54_WFj_0NzVKsyhcPL1R0onbV`）并刷新 OPEN PR #141（`stage:approved` · 保持 OPEN 等用户审看）；L09–L17 全 9 集 Step ① 剧本分镜 9/9 过审；L09–L12 Step ② 金标音频 4/9 交付；双线并进：L10 Gold Act 1–4 过审（4/7），L11 Gold Act 1–3 编码中**

## 1. 唯一主干分支与底座升级

- **唯一主干**：`main`（`origin/main`，当前最新基线 **`078533e`**，已合入底座 **PR #184** 与 **PR #146**）。
- **底座与门禁 PR**：

| PR | 分支 | 状态 | Merge Commit / HEAD | 交付摘要 |
| :--- | :--- | :---: | :--- | :--- |
| **#184** | `chore/bgm-restrained-mix` → `main` | **MERGED** | `078533e` | 极克制 3B1B 毛毡拨弦钢琴 BGM 混音参数（0 大提琴/弦乐/人声，提问窗净余量 `>= 18–24 dB`，成片 `-16.7 ± 0.3 LUFS`）与 Pause-DP 词级对齐升级 |
| **#146** | `chore/gcp-vertex-scaffold-infra` → `main` | **MERGED** | `7542991` | Vertex AI `gemini-3.8-flash-tts`（48kHz / `-17.0 LUFS` / 冒号导演指令防复读）、`cloud_align.py --mode gemini --backend vertex`（真实听音起音/气口对齐 + `tail_pad` 自检重试 + `--intake` worktree 支持）、`gemini_music.py --style-3b1b`、`scaffold_40m.py realign`、`lecture.py` worktree 自动识别 |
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
| **L09** | **PR #141** | `feat/l09-40m-scaffold` (`60fa8ef`) | `157,868f` · `43.85m` · AV Δ `0.33ms` (`175M/182M`) | GCS + Drive `1bUeJnlU54_WFj_0NzVKsyhcPL1R0onbV`（已原地覆盖） | **OPEN / `stage:approved`**（**L09 Gold 7/7 幕从零精工重建 + 全片 FINAL APPROVED**；`--strict-sub-coverage` 0/0，`-16.7 LUFS / LRA 3.7 LU`，跨幕暖纸 `>= 7.3m`；`reviews/l09/full-gold-final.md`） |

---

## 5. L10–L17 Gold 全量精工重建与双线推进（进行中）

> - **里程碑**：**L09–L17 Step ① 剧本与 L08 级分镜审计 9/9 全部过审**；**L09 Gold 全集 FINAL APPROVED 并刷新 OPEN PR #141 + Drive**；L09–L12 Step ② 金标 3.8 TTS + PR #184 极克制 BGM + 升级版 Pause-DP 词级对齐全部交付（L13 制作中）。
> - **双线并发**：奇数队列 `@prod`（`L09✅ → L11(Act1–3编码中) → L13 → L15 → L17`）；偶数队列 `@prod-even`（`L10(Act1–4✅, Act5–6编码中) → L12(音频就绪) → L14 → L16`）。

| 讲次 | OPEN PR / 分幕 Issues | Step ① 剧本分镜 / Step ② 金标音轨 | Google Drive ID | 当前状态 |
| :--- | :--- | :--- | :--- | :--- |
| **L10** | **PR #142** (`stage:in-progress` · OPEN) | Step ① ✅ · Step ② ✅ (`158,317f`) | `1ViZIKfiMXG_CUUhT5fy7emjhAVdeeAyq` | **Act 1–4 APPROVED (`4/7`)**；Act 5–6 并发编码中（`@prod-even`） |
| **L11** | **PR #143** (`stage:in-progress` · OPEN) | Step ① ✅ · Step ② ✅ (`162,604f`) | `1zu4-phd5acDcoIUKqIggl2eNInSsR-5n` | **脚手架 `25fa314` 就绪，Act 1–3 并发编码中**（`@prod`） |
| **L12** | **PR #144** (`stage:in-progress` · OPEN) | Step ① ✅ · Step ② ✅ (`165,566f`) | `12EDwmudJM23mod6DxkU8OJy4s69jp_nj` | 音轨/BGM/Pause-DP 就绪，L10 完结后 `@prod-even` 接棒 |
| **L13** | Issues **`#147–#153`** (Act 1–7) | Step ① ✅ · Step ② `@audio-gold` 制作中 | *(待总装上传)* | 等 Step ② 金标音轨就绪后 `@prod` 接棒 |
| **L14** | Issues **`#154–#160`** (Act 1–7) | Step ① ✅ · Step ② 排队中 | *(待总装上传)* | 等 Step ② 金标音轨 |
| **L15** | Issues **`#161–#167`** (Act 1–7) | Step ① ✅（0 触碰封存 `lectures/l15-upper/`） | *(待总装上传)* | 等 Step ② 金标音轨 |
| **L16** | Issues **`#168–#174`** (Act 1–7) | Step ① ✅ · Step ② 排队中 | *(待总装上传)* | 等 Step ② 金标音轨 |
| **L17** | Issues **`#175–#181`** (Act 1–7) | Step ① ✅（Spring 2026 多模态） | *(待总装上传)* | 等 Step ② 金标音轨 |

---

## 6. 底层运行与审片硬约束（通用红线）
- **严禁自动合入整集最终 PR**：L04 (`#80`)、L05 (`#100`)、L06 (`#106`)、L07 (`#139`)、L08 (`#140`) 及 L09–L17 最终 PR 一律保持 **OPEN** 等用户最终确认。
- **严禁写 `CODEX_CLOUD_ENV` / 严禁本地 Whisper / 严禁 `/tmp` 大目录**：全部临时抽帧统一放 NVMe `local/tmp/` 并随脚本清理；严禁向 Git/GCS 提交 `.env`、密钥、`.wav`、`.mp3`、`.mp4`。
- **编码与渲染并发**：底层动画源码走本机 Codex `gpt-6.2-astra --effort max`；所有渲染走 `pipeline/render_host.py`（全局 `/tmp/cs336-host-render.lock` + `nice 19 / ionice -c 3`，云机 12c64g 设 `--native-workers 8`）。
- **升级版多模态审片门禁**：每讲/每幕须满足 `--strict-sub-coverage` 0/0、0 unexpected hard cuts、Skia 0 折行、人声 `~-17.0 LUFS` / BGM `-13.5 LUFS` 归一 + `-18.5 dB` 侧链闪避、随机中段 3 镜真实听音 vs 同秒字幕/画面误差 `<= 0.3s`，并在 Board 附实拍 `Screenshot:` 证据与 `ffprobe` 0 漂移报告。
