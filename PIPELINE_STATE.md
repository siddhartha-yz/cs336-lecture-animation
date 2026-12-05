# CS336 动画流水线状态快照（PIPELINE_STATE · 云端实况）

> 更新时间：2026-12-05 16:15 (UTC) · **🏆 Stanford CS336 L09–L17 Gold 全系列 9/9 集 + 新课程 MiniMax-M4 Part 1（`minimax-m4-p1` · 7 幕 84 镜 / `51.05 min`）全部 100% 通过全片 FINAL APPROVED、交付 GCS/Google Drive 并全部挂 `stage:approved`（所有终版 PR `#80/#100/#106/#139–#144/#185–#189/#198` 及 `#182` 均严格保持 OPEN 等用户审看合入）！**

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

## 4. 已终审通过的 OPEN 终版正片 PR（L04–L17 全 14 集 · 均标 `stage:approved` · **严禁自动合入 `main`**）

| 讲次 | OPEN PR | 分支 / HEAD | 完整正片母片（1080p60） | GCS & Google Drive 交付 | 审片报告与状态 |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **L04** | **PR #80** | `feat/l04-40m-scaffold` (`692458c`) | `172,657f` · `47.96m` · AV Δ `0.7ms` (`190M/200M`) | GCS 已同步 | **OPEN / `stage:approved`**（远期按需补 5 处字幕债） |
| **L05** | **PR #100** | `feat/l05-40m-scaffold` (`8f883b4`) | `168,384f` · `46.77m` · AV Δ `0.0ms` (`183M/193M`) | GCS 已同步 | **OPEN / `stage:approved`**（R2 APPROVE，补齐 18 镜漏翻，`--strict-sub-coverage` 0/0；`reviews/l05/pr-100-r2.md`） |
| **L06** | **PR #106** | `feat/l06-40m-scaffold` (`37c79a7`) | `164,105f` · `45.58m` · AV Δ `0.3ms` (`165M/174M`) | GCS 已同步 | **OPEN / `stage:approved`**（R2 APPROVE，补齐 23 镜漏翻，`--strict-sub-coverage` 0/0；`reviews/l06/pr-106-r2.md`） |
| **L07** | **PR #139** | `feat/l07-40m-scaffold` (`ae56df4`) | `166,386f` · `46.22m` · AV Δ `0.0ms` (`172M/181M`) | GCS + Drive `1ZhxN6K86gJ9ojWk-rli2Q9otThHdGxHw` | **OPEN / `stage:approved`**（7/7 R1 + 4 处微调 + 终审留痕；`reviews/l07/final-assembly-r1.md`） |
| **L08** | **PR #140** | `feat/l08-40m-scaffold` (`b364d58`) | `173,240f` · `48.12m` · AV Δ `0.3ms` (`189M/199M`) | GCS + Drive `1oRLk40oBmaSfZhvqXDbp-Oog823SXbQL` | **OPEN / `stage:approved`**（7/7 过审 + 739 字幕 0 折行 + 终审留痕；`reviews/l08/final-assembly-r1.md`；**L05–L08 黄金音画基线**） |
| **L09** | **PR #141** | `feat/l09-40m-scaffold` (`ab25083`) | `157,868f` · `43.85m` · AV Δ `0.33ms` (`175M/182M`) | GCS + Drive `1bUeJnlU54_WFj_0NzVKsyhcPL1R0onbV`（`#346` R2 已原地刷新） | **OPEN / `stage:approved`**（**L09 Gold 终审 + `#346` R2 阿拉伯数字修补 APPROVED**；`-16.7 LUFS / LRA 3.7 LU`，跨幕暖纸 `>= 7.3m`；`reviews/l09/patch-346-r2.md`） |
| **L10** | **PR #142** | `feat/l10-40m-scaffold` (`c6925de`) | `160,917f` · `44.70m` · AV Δ `0.00ms` (`166M/173M`) | GCS + Drive `1ViZIKfiMXG_CUUhT5fy7emjhAVdeeAyq`（`#346` 已原地刷新） | **OPEN / `stage:approved`**（**L10 Gold 终审 + `#346` 42 串阿拉伯数字修补 APPROVED**；`-16.8 LUFS / LRA 3.6 LU`，`#345` 0 违规；`reviews/l10/patch-346-final.md`） |
| **L11** | **PR #143** | `feat/l11-40m-scaffold` (`23e23ce`) | `162,604f` · `45.17m` · AV Δ `0.67ms` (`172M/179M`) | GCS + Drive `1zu4-phd5acDcoIUKqIggl2eNInSsR-5n`（`#346` 已原地刷新） | **OPEN / `stage:approved`**（**L11 Gold 终审 + `#346` 23 串阿拉伯数字修补 APPROVED**；`-16.8 LUFS / LRA 3.5 LU`，跨幕暖纸 `>= 7.05m`；`reviews/l11/patch-346-final.md`） |
| **L12** | **PR #144** | `feat/l12-40m-scaffold` (`37970a9`) | `166,916f` · `46.37m` · AV Δ `0.33ms` (`176M/183M`) | GCS + Drive `12EDwmudJM23mod6DxkU8OJy4s69jp_nj`（已原地覆盖） | **OPEN / `stage:approved`**（**L12 Gold 7/7 幕精工重建 + 全片 FINAL APPROVED**；`--strict-sub-coverage` 0/0，`-16.8 LUFS / LRA 3.7 LU`，跨幕暖纸 `19.62m`，**`#345` 阿拉伯数字 0 违规**；`reviews/l12/full-gold-final.md`） |
| **L13** | **PR #185** | `feat/l13-40m-scaffold` (`048a4a0`) | `173,489f` · `48.19m` · AV Δ `0.33ms` (`184M/192M`) | GCS + Drive `1l7gJDrHvd_gG8Kro71J4Ke8rXiZHL5FU`（已交付） | **OPEN / `stage:approved`**（**L13 Gold 7/7 幕 R1 零返工大满贯 + 全片 FINAL APPROVED**；`--strict-sub-coverage` 0/0，`-16.8 LUFS / LRA 3.5 LU`，跨幕暖纸 `21.71m`，**`#345` 0 违规**；`reviews/l13/full-gold-final.md`） |
| **L14** | **PR #186** | `feat/l14-40m-scaffold` (`34930c8`) | `170,118f` · `47.26m` · AV Δ `0.00ms` (`171M/179M`) | GCS + Drive `1GFxaR0opVh1pA-9QUu1VH90cFFvEPgXl`（已交付） | **OPEN / `stage:approved`**（**L14 Gold 7/7 幕精工重建 + 全片 FINAL APPROVED**；`--strict-sub-coverage` 0/0，`-16.8 LUFS / LRA 3.4 LU`，跨幕暖纸 `>33m`，**`#345` 0 违规**；`reviews/l14/full-gold-final.md`） |
| **L15** | **PR #187** | `feat/l15-40m-scaffold` (`3ac36da`) | `172,604f` · `47.95m` · AV Δ `0.33ms` (`172M/180M`) | GCS + Drive `15-b2xXyaXDa9jeeHltw77D4GJe3vopT-`（已交付） | **OPEN / `stage:approved`**（**L15 Gold 7/7 幕精工重建 + 全片 FINAL APPROVED**；`lectures/l15-upper/` **0 改动**，`--strict-sub-coverage` 0/0，`-16.7 LUFS / LRA 3.5 LU`，跨幕暖纸 `>10.5m`，**`#345` 0 违规**；`reviews/l15/full-gold-final.md`） |
| **L16** | **PR #189** | `feat/l16-40m-scaffold` (`7c73d67`) | `164,571f` · `45.71m` · AV Δ `0.00ms` (`170M/178M`) | GCS + Drive `10galWnGnlozepqngO9EpnarhHB3wNDkB`（已交付） | **OPEN / `stage:approved`**（**L16 Gold 7/7 幕精工重建 + 全片 FINAL APPROVED**；含 `#449/#450` Act 4/5 `s11→s12` 无损边界精切，`--strict-sub-coverage` 0/0，`-16.7 LUFS / LRA 3.6 LU`，跨幕暖纸 `>=9.5m`，**`#345` 0 违规**；`reviews/l16/full-gold-final.md`） |
| **L17** | **PR #188** | `feat/l17-40m-scaffold` (`9f66b5d`) | `169,016f` · `46.95m` · AV Δ `0.33ms` (`172M/179M`) | GCS + Drive `1FSuhy6DmkhxtJy3ByvegemEpd9KDK1tQ`（已交付） | **OPEN / `stage:approved`**（**L17 Gold 7/7 幕 100% R1 零返工大满贯 + 全片 FINAL APPROVED**；`--strict-sub-coverage` 0/0，`-16.7 LUFS / LRA 3.6 LU`，跨幕暖纸 `>11m`，**`#345` 0 违规**；`reviews/l17/full-gold-final.md`） |

---

## 5. 新课程 · MiniMax-M4 论文精讲系列（v4 通用多学科流水线 · 均保持 **OPEN**）

- **Google Drive 课程独立目录**：`MINIMAX-M4-Renders`（Folder ID：`1OHHEEaYIVH08lmzATjrS6M9L63jOuURS`）

| 集次 | OPEN PR | 分支 / HEAD | 完整正片母片（1080p60） | GCS & Google Drive 交付 | 审片报告与状态 |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **`minimax-m4-p1`**（上集 · §1–§5 + Table 3） | **PR #198** | `feat/minimax-m4-p1-40m-scaffold` (`387b654`) | `183,767f` · `51.05m` (`3062.783s`) · AV Δ `0.33ms` (`184M/192M`, `-16.7 LUFS / LRA 3.4 LU / TP -2.1 dBFS`) | Drive `MINIMAX-M4-Renders` File ID **`1CVHJIhT6lbcWvrVINeIAZ7jlHIb-AbKE`** + GCS `gs://cs336-anim-project-9df2db2e-a42b-4eec-b53/renders/minimax-m4-p1/minimax-m4-p1-40m-full{-bgm,}.mp4` | **OPEN / `stage:approved`**（**7/7 幕 `#191–#197` 全审 + 全片 FINAL APPROVED**；Act 1 `5711950` / Act 2 `b736d39` / Act 3 `2c112c1` / Act 4 `586e670` / Act 5 `388475d` / Act 6 `3ac2ae3` / Act 7 `150b476`；`--strict-sub-coverage --strict-gold` 0/0、43/43 单元测试 PASS、`#449` 0 截断、暖纸 3 张间距 `17.08m / 14.99m`；`reviews/minimax-m4-p1/full-final-r1.md`） |

---

## 6. L09–L17 Gold 全系列 9/9 大满贯收官里程碑

- **Step ① 剧本分镜**：`9/9`（L09–L17）100% 忠实精编过审；
- **Step ② 金标声音/BGM/对齐**：`9/9`（L09–L17）Vertex `gemini-3.8-flash-tts` + PR #184 极克制 BGM + Pause-DP（含 L16 Act 4/5 `s11→s12` 无损精切）100% 交付并同步 GCS；
- **`#346` 阿拉伯数字补修**：`3/3`（L09 `ab25083` / L10 `c6925de` / L11 `23e23ce`）100% 0-Codex 补修过审并原地刷新 Drive；
- **Step ④ 全片 84 镜正片**：**`9/9`（63/63 幕 · 756/756 镜）100% 实拍像素 + 实耳听审 FINAL APPROVED**，全部已同步 GCS + 上传 Google Drive `CS336-Renders`，对应终版 PR（`#141/#142/#143/#144/#185/#186/#187/#188/#189`）**全部挂 `stage:approved` 且严格保持 OPEN 等用户审看合入**！

---

## 7. 底层运行与审片硬约束（通用红线）
- **严禁自动合入整集最终 PR**：L04 (`#80`)、L05 (`#100`)、L06 (`#106`)、L07 (`#139`)、L08 (`#140`)、L09–L17 (`#141–#144, #185–#189`) 及 MiniMax-M4 Part 1 (`#198`) 最终 PR 一律保持 **OPEN** 等用户最终确认。
- **严禁写 `CODEX_CLOUD_ENV` / 严禁本地 Whisper / 严禁 `/tmp` 大目录**：全部临时抽帧统一放 NVMe `local/tmp/` 并随脚本清理；严禁向 Git/GCS 提交 `.env`、密钥、`.wav`、`.mp3`、`.mp4`。
- **编码与渲染并发（`#346` + `#357` 用户批准）**：新派发 Codex 幕统一走 `gpt-6.2-astra` + `-c model_reasoning_effort="high"` + `-c sandbox_workspace_write.network_access=false` + 单幕精准切片 + 确定性单命令门禁（`<= 10 行` 返工与 L09/L10/L11 数字补修 0 Codex）；所有渲染走 `pipeline/render_host.py`（全局 `/tmp/cs336-host-render.lock` + `nice 19 / ionice -c 3`，云机 12c64g 设 `--native-workers 8`）。
- **升级版多模态审片门禁（含 `#345` Blocking）**：每讲/每幕须满足 `--strict-sub-coverage` 0/0、0 unexpected hard cuts、Skia 0 折行、**`#345` 画面阿拉伯数字 0 汉字拼数 & 0 漏字残词**、人声 `~-17.0 LUFS` / BGM 极克制混音 + 提问窗净余量 `>= 18 dB`、全像素实拍 PNG + 实耳听审，并在 Board 附 `Screenshot:` 证据与 `ffprobe` 0 漂移报告。
