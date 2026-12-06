# 通用多学科 3B1B 动画流水线状态快照（PIPELINE_STATE · 云端实况）

> 更新时间：2026-12-06 13:35 (UTC) · **🏆 Stanford CS336 全 17 讲（`L01–L17` · 68/68 Drive 文件）已全系列过审并完成全部 16 个 PR 的 Squash 合并入 `main @ c7e6d7e`！MiniMax-M4 上集（`minimax-m4-p1` · 全 7/7 幕 Cinema v3，含 Act 1 升级 `92acd53`）已完成无损合片与 Drive 原地更新，PR `#198` 保持 OPEN 等用户最终确认；同时流水线正式进入 v5 Gold（全面弃用 Codex，采用全原生多 Agent Cinema v3 协作流，100% 保留仓库分支/worktree/门禁/审片规范）。**

## 1. 唯一主干分支与底座升级

- **唯一主干**：`main`（`origin/main`，当前最新基线 **`c7e6d7e`**，CI `Production check` 全绿，0 脏文件）。
- **已合入底座与门禁 PR**：

| PR | 分支 | 状态 | Merge Commit | 交付摘要 |
| :--- | :--- | :---: | :--- | :--- |
| **#203** | `infra/tex-write-stall-gate` → `main` | **MERGED** | `d018e11` | 永久 LaTeX `write` 半写态停滞 CI 门禁（运行时 `check-act-frames.ts` + 静态 `[TEX-WRITE-FLOOR]`） |
| **#201** | `infra/decoupled-subtitles` → `main` | **MERGED** | `c494707` | 视频/字幕彻底解耦底座：`pipeline/subtitles.py`、`render_host.py --no-subtitles`、`drive_folder.py --sidecars` |
| **#200** | `infra/latex-write-engine` → `main` | **MERGED** | `868be6b` | `mathjax-full` 同步矢量 LaTeX 引擎 + `\textcolor` 分色联动 + 3B1B `Write` + 三层公式门禁 + Cinema v3 原语（`cinema3d.ts`/`gradRect`/`zoomRibbon`/`glow`） |
| **#199** | `infra/stt-forced-align` → `main` | **MERGED** | `4f2cdaf` | 3-stage Cloud STT 强制对齐 + `act_audio.py --use-stt/--verify-stt` + `scaffold_40m.py sync-captions` + `[STT-SYNC]` |
| **#184** | `chore/bgm-restrained-mix` → `main` | **MERGED** | `078533e` | L08 克制 3B1B 毛毡钢琴 BGM 混音配方（`-16.7 ± 0.3 LUFS`，提问窗净余量 `>= 18–24 dB`） |
| **#182** | `chore/cloud-reviews-and-state` → `main` | **MERGED** | `c7e6d7e` | 归档 `L05–L17` 与 `minimax-m4-p1` 全量审片报告并同步 `PIPELINE_STATE.md` |

---

## 2. GCP 云开发机（`cs336-cloud`）与云端归档

- **GCP 项目**：`project-9df2db2e-a42b-4eec-b53` · 实例 `cs336-workstation` (`us-central1-a`, 12 vCPU / 64 GiB RAM / 150 GB SSD，NVMe 剩余 `~110G`)
- **同区私有 GCS Bucket**：`gs://cs336-anim-project-9df2db2e-a42b-4eec-b53/sync/local/renders/`
- **Google Drive 审片与交付目录**：
  - `CS336-Renders`（Folder ID：`17UN4mgMmmyzFvIYs8JWVDMlMGSO3P-Uj` — `17 × 4 = 68` 唯一文件，0 缺失 0 重复，全系列过审）
  - `MINIMAX-M4-Renders`（Folder ID：`1OHHEEaYIVH08lmzATjrS6M9L63jOuURS`）

---

## 3. Stanford CS336 `L01–L17`（全 17 讲已定版过审并 **MERGED** 入 `main` · 封存保护）

| 讲次 | 已合入 PR | Merge Commit | 终版规格（1080p60 · 无硬字 + `mov_text`） | Drive MP4 (`CS336-Renders`) | 交付备注 |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **L01** | **#202** | `478c368` | `168,514f` · `46.81m` · AV Δ `0.67ms` · 927 条字幕 | `1nQnoVsyY5TjX7ITrnYwT0bsVVH7LYS-a` (152.7 MB) | LaTeX 升级 + 3 sidecars，全系列过审 |
| **L02** | **#202** | `478c368` | `162,212f` · `45.06m` · AV Δ `0.33ms` · 898 条字幕 | `1PrpR7GRKCoMC5RySEa-SuXzcwBNKONpl` (138.5 MB) | LaTeX 升级 + 3 sidecars，全系列过审 |
| **L03** | **#202** | `478c368` | `168,252f` · `46.74m` · AV Δ `0.00ms` · 934 条字幕 | `1XP1frWKF0VdILxDEbsREAUYmshMZscSQ` (150.8 MB) | LaTeX 升级 + 平台跨词修复（`#277`/`#497`）已过审 |
| **L04** | **#80** | `57d8c54` | `172,657f` · `47.96m` · AV Δ `0.67ms` (165.9 MB) | `1KN9pBYu2cWK5cHD4kMVrkYHAAzh-HDXW` + 3 sidecars | Act 4 错切修复 + 264 处 LaTeX + `write` 清零 |
| **L05** | **#100** | `447f662` | `168,384f` · `46.77m` · AV Δ `0.00ms` (159.9 MB) | `1cEolDorNDaSMVVKuBeqAw-N2_L59z1-8` + 3 sidecars | Act 3 错切修复 + LaTeX + `#167` 跨词修复 |
| **L06** | **#106** | `3967f15` | `163,346f` · `45.37m` · AV Δ `0.33ms` (146.6 MB) | `1mPHvl1gUK4AFHRMq8kkSIiwfUPuOG49y` + 3 sidecars | Act 5/7 错切修复 + s10 TTS 幻觉剪除 + LaTeX |
| **L07** | **#139** | `5cf09fe` | `167,646f` · `46.57m` · AV Δ `0.00ms` (153.5 MB) | `1ZhxN6K86gJ9ojWk-rli2Q9otThHdGxHw` + 3 sidecars | LaTeX + `--with-holds` 0.00s 对齐修复 |
| **L08** | **#140** | `a388d8f` | `173,240f` · `48.12m` · AV Δ `0.33ms` (168.2 MB) | `1oRLk40oBmaSfZhvqXDbp-Oog823SXbQL` + 3 sidecars | LaTeX + `#241` `3Ψ` & `#890` 跨词修复 |
| **L09** | **#141** | `f43c52b` | `157,868f` · `43.85m` · AV Δ `0.33ms` (150.3 MB) | `1bUeJnlU54_WFj_0NzVKsyhcPL1R0onbV` + 3 sidecars | LaTeX + 870 条解耦中英字幕 |
| **L10** | **#142** | `5287000` | `160,917f` · `44.70m` · AV Δ `0.00ms` (141.5 MB) | `1ViZIKfiMXG_CUUhT5fy7emjhAVdeeAyq` + 3 sidecars | LaTeX + 905 条解耦中英字幕 |
| **L11** | **#143** | `48b2bb1` | `162,604f` · `45.17m` · AV Δ `0.67ms` (147.7 MB) | `1zu4-phd5acDcoIUKqIggl2eNInSsR-5n` + 3 sidecars | Act 2/5 错切修复 + LaTeX + `#584` `Bₜ` |
| **L12** | **#144** | `6f192d6` | `166,916f` · `46.37m` · AV Δ `0.33ms` (148.1 MB) | `12EDwmudJM23mod6DxkU8OJy4s69jp_nj` + 3 sidecars | Act 2 错切修复 + LaTeX + `write` 清零 |
| **L13** | **#185** | `07706ab` | `173,489f` · `48.19m` · AV Δ `0.33ms` (158.0 MB) | `1l7gJDrHvd_gG8Kro71J4Ke8rXiZHL5FU` + 3 sidecars | LaTeX + 958 条解耦中英字幕 |
| **L14** | **#186** | `db34dd3` | `170,118f` · `47.26m` · AV Δ `0.00ms` (141.8 MB) | `1GFxaR0opVh1pA-9QUu1VH90cFFvEPgXl` + 3 sidecars | Act 2 错切修复 + 6 处 `write` 停滞清零 |
| **L15** | **#187** | `90b2ba4` | `172,604f` · `47.95m` · AV Δ `0.33ms` (148.1 MB) | `15-b2xXyaXDa9jeeHltw77D4GJe3vopT-` + 3 sidecars | Act 5 错切修复 + 119 处 LaTeX + 9 处 `write` 清零 |
| **L16** | **#189** | `6407c74` | `164,571f` · `45.71m` · AV Δ `0.00ms` (130.3 MB) | `10galWnGnlozepqngO9EpnarhHB3wNDkB` + 3 sidecars | 134 处 LaTeX + `write` 清零 + `Dr. GRPO` |
| **L17** | **#188** | `664dbd6` | `169,016f` · `46.95m` · AV Δ `0.33ms` (150.8 MB) | `1FSuhy6DmkhxtJy3ByvegemEpd9KDK1tQ` + 3 sidecars | Act 7 错切修复 + 76 处 LaTeX + `write` 清零 |

---

## 4. 新课程 · MiniMax-M4 论文精讲系列（v5 原生多 Agent Cinema v3）

- **Google Drive 课程独立目录**：`MINIMAX-M4-Renders`（Folder ID：`1OHHEEaYIVH08lmzATjrS6M9L63jOuURS`）

| 集次 | PR 状态 | 分支 / HEAD | 终版正片母片（1080p60 全 7/7 幕 Cinema v3 · 无硬字 + `mov_text`） | Drive & GCS 交付 | 终审状态 |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **`minimax-m4-p1`**（上集 · §1–§5 + Table 3） | **OPEN PR #198** | `feat/minimax-m4-p1-40m-scaffold` (`92acd53`) | `182,895f` · `50.80m` (`3048.250s`) · **AV Δ `0.00ms`** (`246 MB`, **`-16.7 LUFS`**) · 989 条中英 `mov_text` 软字幕 | Drive MP4 **`1CVHJIhT6lbcWvrVINeIAZ7jlHIb-AbKE`**（已原地更新含新版 Cinema v3 Act 1）+ `.zh.srt` `1aA1DXAr36-IXGFjDR-nEm0-CgJmj34wK` / `.en.srt` `1LVMS4VItrbaYtSBhsqJ3BvBgpDHMTRbM` / `.zh.vtt` `1-6KvS_TVYkOJ02Hoq0tq9BPr0emadri1` + GCS 已同步 | **OPEN / `stage:approved`**（**全 7/7 幕 Cinema v3 完备**：Act 4 由 Opus 5.5 定调，Act 2/3/5/6/7 由 `gemini-4-neon-high` 重构，Act 1 于 `92acd53` 补齐 3D MoE 塔 + 3D 彩虹路线图并通过 2 轮实拍 PNG + 交界接缝验收） |
| **`minimax-m4-p2`**（下集 · §6–§7） | 待立项 | — | — | — | 待启动（将直接走 v5 全原生多 Agent Cinema v3 流水线） |

---

## 5. 底层运行与审片硬约束（v5 通用红线）
- **全面弃用 Codex，100% 保留仓库协作纪律**：统一走原生多 Agent Cinema v3（样板定调 + 独立 worktree 并行分幕 + 实拍抽帧精修），严禁直推 `main`，**所有整集最终 PR 保持 OPEN 等用户确认合并**。
- **视频/字幕彻底解耦**：默认 `--no-subtitles` 渲染干净无硬字幕母片 + `pipeline/subtitles.py build --soft-mux` 后置顺译导出 `.zh.srt`/`.en.srt`/`.zh.vtt`/`.ass` 并 1 秒无损软封装 `mov_text`（上线前核查跨词敏感拼接）。
- **严禁写 `/tmp` 内存盘 / 严禁本地 Whisper / 严禁提交 `.env` 或音视频大文件进 Git**：临时文件统一放 NVMe `local/tmp/` 并审毕清理；单路渲染走 `pipeline/render_host.py`。
