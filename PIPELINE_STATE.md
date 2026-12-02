# CS336 动画流水线状态快照（PIPELINE_STATE）

> 更新时间：2026-12-03 01:32 (UTC+8)

## 1. 唯一主干分支
- **唯一推荐主干**：`main`（最新合并基线：`5a82d9e`，后续只推 `origin/main`，停止 `main` 与 `v2/gemini-codex-workflow` 双推）。

## 2. L03 交付与 PR 状态（已全链路闭环合入 `main`）
| PR | 分支 | 状态 | 说明 / 交付 |
| :--- | :--- | :--- | :--- |
| **#56** | `ci/l03-gates` → `main` | **MERGED** | `.github/workflows/production-check.yml` 已补接 `lectures/l03` 7 幕门禁与 1080p 抽帧探针（`fe3e91e`），GitHub Actions 全绿 |
| **#54** | `feat/l03-40m-scaffold` → `main` | **MERGED** | L03 完整正片（46.74m · 7 幕 84 镜 · 168252 帧）已全套门禁复核并合入 `main`（`c1255ef`）；母片：`local/renders/l03/l03-40m-full.mp4`（178 MB）与 `l03-40m-full-bgm.mp4`（187 MB） |
| **#52/#46/#47/#48/#53/#50/#49** | `feat/l03-40m-act1..7` → `feat/l03-40m-scaffold` | MERGED | L03 全部 7 幕已完成 R1/R2 审片批准并合并 |

## 3. L04 生产进展（4/7 幕已合入总装分支）
- **总装分支**：`feat/l04-40m-scaffold`（最新合并基线：`9ea1432`，47.96m · 7 幕 84 镜 · 172657 帧 @ 60fps，全套门禁全绿）
- **停审节点**：L04 7 幕合入 `feat/l04-40m-scaffold`、全片合片（含 BGM）交付且最终 PR 开启后暂停，待用户人工审看后再决定合入 `main`。

| 幕次 | Issue / PR | 分支 | 状态 | 说明 |
| :--- | :--- | :--- | :--- | :--- |
| **Act 1** | #58 / **PR #65** | `feat/l04-40m-act1` → `feat/l04-40m-scaffold` | **MERGED** | R1→R2 多模态审片批准并合并（24662f / 411.03s） |
| **Act 2** | #59 / **PR #66** | `feat/l04-40m-act2` → `feat/l04-40m-scaffold` | **MERGED** | R1→R2 多模态审片批准并合并（24693f / 411.55s） |
| **Act 3** | #60 / **PR #67** | `feat/l04-40m-act3` → `feat/l04-40m-scaffold` | **MERGED** | R1→R2 多模态审片批准并合并（23557f / 392.62s） |
| **Act 4** | #61 / **PR #68** | `feat/l04-40m-act4` → `feat/l04-40m-scaffold` | **MERGED** | R1→R2 多模态审片批准并合并（25204f / 420.07s） |
| **Act 5** | #62 | `feat/l04-40m-act5` | IN PROGRESS | Wave 3 Codex `gpt-6.2-astra max` 编码渲染中 |
| **Act 6** | #63 | `feat/l04-40m-act6` | IN PROGRESS | Wave 3 Codex `gpt-6.2-astra max` 编码渲染中 |
| **Act 7** | #64 | `feat/l04-40m-act7` | QUEUED | 待 Wave 3 完成后启动 |

## 4. 本地 Worktree 状态
- 主仓：`cs336-lecture-animation` (`main`)
- L03 本地 worktree：**已全部清理**（`feat__l03-40m-scaffold`、`feat__l03-40m-act1..act7` 及 `infra__ci-l03-gates` 均已清理完毕）。
- 活跃 L04 并行 worktree：
  - `local/worktrees/feat__l04-40m-scaffold` 及 `local/worktrees/feat__l04-40m-act1..7`（`@prod` L04 生产）

## 5. 底层运行硬约束（详见 `docs/codex-cloud-setup.md`）
- **Codex Cloud 暂缓自动路由**：`.env` **禁止写入 `CODEX_CLOUD_ENV`**（新版 CaaS 环境 `asenvcfg_...`/`ccarenv_...` 受上游 `openai/codex #50182/#56995` 影响，当前 CLI 无法识别）。
- **本地编码控并发与省额模型**：显式传 `--local --model gpt-6.2-astra --effort max`，上限 `codex_workers = 2`。
- **严禁本地 Whisper / ASR**：逐词节拍直读已入库的 `intake/<id>/word-timings.json`（或零模型 `pipeline/cloud_align.py --mode energy`）。
- **单路轻载渲染**：所有正式渲染强制经 `pipeline/render_host.py`（内置 `/tmp/cs336-host-render.lock` 全局 `flock` 互斥锁）+ `--native-workers 3` + `nice 19 / ionice -c 3`，严禁多路渲染并发。
