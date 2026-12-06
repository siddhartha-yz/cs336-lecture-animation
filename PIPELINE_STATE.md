# 通用多学科 3B1B 动画流水线状态快照（PIPELINE_STATE · 云端实况）

> 更新时间：2026-12-06 10:45 (UTC) · **🏆 全部 18/18 部影片——Stanford CS336 `L01–L17`（17/17 讲 · 68/68 Drive 文件）+ MiniMax-M4 Part 1（`minimax-m4-p1` · 全 7 幕 84 镜 Cinema v3 / `50.80 min`）——均已 100% 完成 Cloud STT 排雷、真 LaTeX/`Write` 升级、干净无硬字幕 1080p60 重渲、后置中英外挂字幕 + `mov_text` 软封装、实拍多模态终审与 Google Drive / GCS 交付！（所有终版成片 PR `#80/#100/#106/#139–#144/#185–#189/#198/#202` 与 `#182` 均严格保持 OPEN 等用户最终确认合入！）**

## 1. 唯一主干分支与底座升级

- **唯一主干**：`main`（`origin/main`，当前最新基线 **`d018e11`**，0 脏文件）。
- **底座与门禁 PR**：

| PR | 分支 | 状态 | Merge Commit | 交付摘要 |
| :--- | :--- | :---: | :--- | :--- |
| **#203** | `infra/tex-write-stall-gate` → `main` | **MERGED** | `d018e11` | 永久 LaTeX `write` 半写态停滞 CI 门禁（运行时 `check-act-frames.ts` 拦截 `f=0` / `stableFrames` / `>150f` 半写态 + 静态 `[TEX-WRITE-FLOOR]`） |
| **#201** | `infra/decoupled-subtitles` → `main` | **MERGED** | `c494707` | 视频/字幕彻底解耦底座：`pipeline/subtitles.py`（Cloud STT 词钟+停顿切窗、后置术语一致顺译、`.srt/.vtt/.ass` 导出与 1 秒无损 `mov_text` 软封装）、`render_host.py --no-subtitles`（兼容 `L01–L17` 零脏文件原子补丁）、`drive_folder.py --sidecars` |
| **#200** | `infra/latex-write-engine` → `main` | **MERGED** | `868be6b` | `mathjax-full` 同步矢量 LaTeX 引擎 + `\textcolor` 分色联动 + 3B1B `Write` + 三层公式门禁（`[TEX-RAW]`/`[TEX-CJK]`）+ Cinema v3 原语（`glow`/`gradRect`/`bezier`/`zoomRibbon`/`poly`/`cinema3d.ts`） |
| **#199** | `infra/stt-forced-align` → `main` | **MERGED** | `4f2cdaf` | 3-stage Cloud STT 强制对齐 + `act_audio.py --use-stt/--verify-stt` 跨镜错切排雷 + `scaffold_40m.py sync-captions` + `[STT-SYNC]` 0.75s 门禁 |
| **#184** | `chore/bgm-restrained-mix` → `main` | **MERGED** | `078533e` | L08 克制 3B1B 毛毡拨弦钢琴 BGM 混音配方（`-16.7 ± 0.3 LUFS`，提问窗净余量 `>= 18–24 dB`） |
| **#146** | `chore/gcp-vertex-scaffold-infra` → `main` | **MERGED** | `7542991` | Vertex AI `gemini-3.8-flash-tts` + `cloud_align.py` + `gemini_music.py --style-3b1b` |
| **#131 / #128 / #111** | GCP Spot / tmpfs / hard-cuts 底座 | **MERGED** | `5d30c26` / `fd2afb8` / `612428c` | GCP 云开发机一键工具链、`TMPDIR` NVMe 防爆、`src/hard-cuts.ts` 相邻帧真硬切检测 |

---

## 2. GCP 云开发机（`cs336-cloud`）运行环境
- **GCP 项目**：`project-9df2db2e-a42b-4eec-b53` · 实例 `cs336-workstation` (`us-central1-a`, `n2-custom-12-65536`, 12 vCPU / 64 GiB RAM / 150 GB SSD，NVMe 剩余 `~110G`)
- **同区私有 GCS Bucket**：`gs://cs336-anim-project-9df2db2e-a42b-4eec-b53/sync/local/renders/`
- **Google Drive 审片目录**：
  - `CS336-Renders`（Folder ID：`17UN4mgMmmyzFvIYs8JWVDMlMGSO3P-Uj` — 实查 `17 × 4 = 68` 文件，0 缺失 0 重复）
  - `MINIMAX-M4-Renders`（Folder ID：`1OHHEEaYIVH08lmzATjrS6M9L63jOuURS`）

---

## 3. Stanford CS336 `L01–L03`（原已合入 `main`，LaTeX 升级独立 **OPEN PR #202** · `main` 零污染）

| 讲次 | OPEN PR / HEAD | 终版规格（1080p60 · 无硬字 + `mov_text`） | Drive MP4 (`CS336-Renders`) | Sidecar IDs (`.zh.srt` / `.en.srt` / `.zh.vtt`) |
| :--- | :--- | :--- | :--- | :--- |
| **L01** | **PR #202** (`5fde0e9`) | `168,514f` · `46.81m` · AV Δ `0.67ms` · 927 条字幕 | `1nQnoVsyY5TjX7ITrnYwT0bsVVH7LYS-a` (152.7 MB) | `1wzo0p4TLf-KyB9NjijevDqxY0RpxA9-g` / `1UuiZ262pyRPH1tG6hmGSeOQHjZdpS6Gb` / `1MRNcnhk4m1J-X6hHxfwHJdr1oEGBW5F6` |
| **L02** | **PR #202** (`5fde0e9`) | `162,212f` · `45.06m` · AV Δ `0.33ms` · 898 条字幕 | `1PrpR7GRKCoMC5RySEa-SuXzcwBNKONpl` (138.5 MB) | `1rfBWyS7QVVTB9tKZtJ2wxSIxGFC3FaXf` / `1kWmsnfbpZXr3pINsPk23Dvr1rieucVzs` / `13Q04jweQ1juiAyt0Dh7pmoeCs2mXqClO` |
| **L03** | **PR #202** (`5fde0e9`) | `168,252f` · `46.74m` · AV Δ `0.00ms` · 934 条字幕 | `1XP1frWKF0VdILxDEbsREAUYmshMZscSQ` (150.6 MB) | `1v9zLzb3d6fCb-U2WUjVSSusu_U97aTLE` / `10dyP-EgCqDDAlzPhp9cPysa5iu7vl5ZJ` / `1ct1nKnC17qow7cRN3lue_wCPf9FxbqiV` |

---

## 4. Stanford CS336 `L04–L17`（全 14 集 OPEN 终版 PR · 全部 **真 LaTeX + 0 错切 + 无硬字 + `mov_text` + `.srt/.vtt`** · **严禁自动合并**）

| 讲次 | OPEN PR | 分支 / 最新 HEAD | 终版母片规格（1080p60 · 无硬字 + `mov_text`） | Drive MP4（原地更新保链接） | 状态与二轮全量 QA 结论 |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **L04** | **PR #80** | `feat/l04-40m-scaffold` (`3b1ae7d`) | `172,657f` · `47.96m` · AV Δ `0.67ms` (165.9 MB) | `1KN9pBYu2cWK5cHD4kMVrkYHAAzh-HDXW` + 3 sidecars | **OPEN / `stage:approved`**（Act 4 错切修复 + 264 处 LaTeX + `write` 修复 + 纯 Unicode 字幕） |
| **L05** | **PR #100** | `feat/l05-40m-scaffold` (`bcaa794`) | `168,384f` · `46.77m` · AV Δ `0.00ms` (159.9 MB) | `1cEolDorNDaSMVVKuBeqAw-N2_L59z1-8` + 3 sidecars | **OPEN / `stage:approved`**（Act 3 错切修复 + LaTeX + RMSNorm `write` 停滞清零） |
| **L06** | **PR #106** | `feat/l06-40m-scaffold` (`78bfabc`) | `163,346f` · `45.37m` · AV Δ `0.33ms` (146.6 MB) | `1mPHvl1gUK4AFHRMq8kkSIiwfUPuOG49y` + 3 sidecars | **OPEN / `stage:approved`**（Act 5/7 错切修复 + P0-2 s10 12.65s TTS 幻觉剪除 + 重建 913 条字幕 + LaTeX） |
| **L07** | **PR #139** | `feat/l07-40m-scaffold` (`60c98f6`) | `167,646f` · `46.57m` · AV Δ `0.00ms` (153.5 MB) | `1ZhxN6K86gJ9ojWk-rli2Q9otThHdGxHw` + 3 sidecars | **OPEN / `stage:approved`**（LaTeX + P0-1 `--with-holds` 修复 `srt_tail_gap=0.00s`） |
| **L08** | **PR #140** | `feat/l08-40m-scaffold` (`f8ab09a`) | `173,240f` · `48.12m` · AV Δ `0.33ms` (168.2 MB) | `1oRLk40oBmaSfZhvqXDbp-Oog823SXbQL` + 3 sidecars | **OPEN / `stage:approved`**（LaTeX + P1-1 `#241` `3Ψ` 字幕修复重封） |
| **L09** | **PR #141** | `feat/l09-40m-scaffold` (`bd76d0c`) | `157,868f` · `43.85m` · AV Δ `0.33ms` (150.3 MB) | `1bUeJnlU54_WFj_0NzVKsyhcPL1R0onbV` + 3 sidecars | **OPEN / `stage:approved`**（LaTeX + 870 条解耦中英字幕 + 0 错切） |
| **L10** | **PR #142** | `feat/l10-40m-scaffold` (`e3c8087`) | `160,917f` · `44.70m` · AV Δ `0.00ms` (141.5 MB) | `1ViZIKfiMXG_CUUhT5fy7emjhAVdeeAyq` + 3 sidecars | **OPEN / `stage:approved`**（LaTeX + 905 条解耦中英字幕 + 0 错切） |
| **L11** | **PR #143** | `feat/l11-40m-scaffold` (`fb7f1e1`) | `162,604f` · `45.17m` · AV Δ `0.67ms` (147.7 MB) | `1zu4-phd5acDcoIUKqIggl2eNInSsR-5n` + 3 sidecars | **OPEN / `stage:approved`**（Act 2/5 错切修复 + LaTeX + P1-1 `#584` `Bₜ` 重封） |
| **L12** | **PR #144** | `feat/l12-40m-scaffold` (`0e33df2`) | `166,916f` · `46.37m` · AV Δ `0.33ms` (148.1 MB) | `12EDwmudJM23mod6DxkU8OJy4s69jp_nj` + 3 sidecars | **OPEN / `stage:approved`**（Act 2 错切修复 + LaTeX + 2 处 `write` 停滞清零） |
| **L13** | **PR #185** | `feat/l13-40m-scaffold` (`fc1addb`) | `173,489f` · `48.19m` · AV Δ `0.33ms` (158.0 MB) | `1l7gJDrHvd_gG8Kro71J4Ke8rXiZHL5FU` + 3 sidecars | **OPEN / `stage:approved`**（LaTeX + 958 条解耦中英字幕 + 0 错切） |
| **L14** | **PR #186** | `feat/l14-40m-scaffold` (`a042c3c`) | `170,118f` · `47.26m` · AV Δ `0.00ms` (141.8 MB) | `1GFxaR0opVh1pA-9QUu1VH90cFFvEPgXl` + 3 sidecars | **OPEN / `stage:approved`**（Act 2 错切修复 + 布隆过滤器 LaTeX + 6 处 `write` 停滞清零实拍复核） |
| **L15** | **PR #187** | `feat/l15-40m-scaffold` (`bffc355`) | `172,604f` · `47.95m` · AV Δ `0.33ms` (148.1 MB) | `15-b2xXyaXDa9jeeHltw77D4GJe3vopT-` + 3 sidecars | **OPEN / `stage:approved`**（Act 5 错切修复 + 119 处 LaTeX + P1-3 `schedule.ts` + 9 处 `write` 清零；`l15-upper/` 0 触碰） |
| **L16** | **PR #189** | `feat/l16-40m-scaffold` (`bcdb9b8`) | `164,571f` · `45.71m` · AV Δ `0.00ms` (130.3 MB) | `10galWnGnlozepqngO9EpnarhHB3wNDkB` + 3 sidecars | **OPEN / `stage:approved`**（134 处 LaTeX + P1-2 `divisors.ts` + `write` 清零 + `Dr. GRPO` 合并字幕） |
| **L17** | **PR #188** | `feat/l17-40m-scaffold` (`66c25be`) | `169,016f` · `46.95m` · AV Δ `0.33ms` (150.8 MB) | `1FSuhy6DmkhxtJy3ByvegemEpd9KDK1tQ` + 3 sidecars | **OPEN / `stage:approved`**（Act 7 错切修复 + 76 处 LaTeX + P2 `images.ts` + 2 处 `write` 清零） |

---

## 5. 新课程 · MiniMax-M4 论文精讲系列（v4 通用多学科 + 3B1B Cinema v3 电影级 · 保持 **OPEN**）

- **Google Drive 课程独立目录**：`MINIMAX-M4-Renders`（Folder ID：`1OHHEEaYIVH08lmzATjrS6M9L63jOuURS`）

| 集次 | OPEN PR | 分支 / HEAD | 终版正片母片（1080p60 Cinema v3 · 无硬字 + `mov_text`） | GCS & Google Drive 交付 | 终审状态 |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **`minimax-m4-p1`**（上集 · §1–§5 + Table 3） | **PR #198** | `feat/minimax-m4-p1-40m-scaffold` (`cd24d26`) | `182,895f` · `50.80m` (`3048.250s`) · **AV Δ `0.00ms`** (`233.6 MB`, **`-16.7 LUFS / LRA 3.4 LU / TP -2.1 dBFS`**) · 989 条中英 `mov_text` 软字幕 | Drive MP4 **`1CVHJIhT6lbcWvrVINeIAZ7jlHIb-AbKE`**（原地更新）+ `.zh.srt` `1aA1DXAr36-IXGFjDR-nEm0-CgJmj34wK` / `.en.srt` `1LVMS4VItrbaYtSBhsqJ3BvBgpDHMTRbM` / `.zh.vtt` `1-6KvS_TVYkOJ02Hoq0tq9BPr0emadri1` + Act 4 样片 `1uidUUKzSkagzBo_hxWmWOWvuKotR4_SL` + GCS 6 files synced | **OPEN / `stage:approved`**（**全 7 幕 3B1B 2026 Cinema v3 + 分色 LaTeX `Write` + 0 `[TEX-RAW]` + 0 `write` 停滞 + `#03→#04` & `#57` 音频精修 + 14 帧实拍 & 3 段实耳终审全绿**；`check_guardrails --strict-gold` 0/0、`check_palette` PASS） |

---

## 6. 底层运行与审片硬约束（通用红线）
- **严禁自动合入整集最终 PR**：`#80, #100, #106, #139–#144, #185–#189, #198, #202` 与 `#182` 一律保持 **OPEN** 等用户最终确认。
- **视频/字幕彻底解耦**：默认 `--no-subtitles` 渲染干净无硬字幕母片 + `pipeline/subtitles.py build --soft-mux` 后置顺译生成 `.zh.srt`/`.en.srt`/`.zh.vtt`/`.zh.ass` 并 1 秒无损软封装 `mov_text`（`zho` default + `eng`）。
- **严禁写 `/tmp` 内存盘 / 严禁本地 Whisper / 严禁提交 `.env` 或音视频大文件进 Git**：全部临时抽帧放 NVMe `local/tmp/` 并审毕清理；单路渲染走 `pipeline/render_host.py`。
