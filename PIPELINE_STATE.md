# CS336 动画流水线状态快照（PIPELINE_STATE）

> 更新时间：2026-12-02 22:30 (UTC+8)

## 1. 唯一主干分支
- **唯一推荐主干**：`main`（最新合并基线：`c1255ef`，后续只推 `origin/main`，停止 `main` 与 `v2/gemini-codex-workflow` 双推）。

## 2. L03 交付与 PR 状态（已合入 `main`）
| PR | 分支 | 状态 | 说明 / 交付 |
| :--- | :--- | :--- | :--- |
| **#54** | `feat/l03-40m-scaffold` → `main` | **MERGED** | L03 完整正片（46.74m · 7 幕 84 镜 · 168252 帧）已全套门禁复核并合入 `main`（`c1255ef`）；母片：`local/renders/l03/l03-40m-full.mp4`（178 MB）与 `l03-40m-full-bgm.mp4`（187 MB） |
| **#52** | `feat/l03-40m-act1` → `feat/l03-40m-scaffold` | MERGED | Act 1 已完成 R1/R2 审片批准并合并 |
| **#46** | `feat/l03-40m-act2` → `feat/l03-40m-scaffold` | MERGED | Act 2 已完成 R1/R2 审片批准并合并 |
| **#47** | `feat/l03-40m-act3` → `feat/l03-40m-scaffold` | MERGED | Act 3 已完成 R1/R2 审片批准并合并 |
| **#48** | `feat/l03-40m-act4` → `feat/l03-40m-scaffold` | MERGED | Act 4 已完成 R1/R2 审片批准并合并 |
| **#53** | `feat/l03-40m-act5` → `feat/l03-40m-scaffold` | MERGED | Act 5 已完成 R1/R2 审片批准并合并 |
| **#50** | `feat/l03-40m-act6` → `feat/l03-40m-scaffold` | MERGED | Act 6 已完成 R1/R2 审片批准并合并 |
| **#49** | `feat/l03-40m-act7` → `feat/l03-40m-scaffold` | MERGED | Act 7 已完成 R1/R2 审片批准并合并 |

- **L03 遗留 CI 补接**：`.github/workflows/production-check.yml` 补接 `lectures/l03` 7 幕门禁（分支 `ci/l03-gates`，`@infra` 推进中）。

## 3. L04 生产进展（已启动）
- **当前阶段**：已启动 L04 全流程生产（`@prod` 负责 `intake/l04` 定轨清单、脚手架及 7 幕实现，`@reviewer` 负责门禁与多模态审片）。
- **停审节点**：L04 7 幕合入 `feat/l04-40m-scaffold`、全片合片（含 BGM）交付且最终 PR 开启后暂停，待用户人工审看后再决定合入 `main`。

## 4. 本地 Worktree 状态
- 主仓：`cs336-lecture-animation` (`main`)
- L03 本地 worktree：**已全部清理**（`feat__l03-40m-scaffold` 与 `feat__l03-40m-act1..act7` 共 8 个已执行 `git worktree remove` + `prune`）。
- 进行中 / 规划并行 worktree：
  - `local/worktrees/infra__ci-l03-gates`（`ci/l03-gates` · `@infra` 补接 L03 CI 门禁）
  - `local/worktrees/feat__l04-40m-scaffold` 及 `feat__l04-40m-act1..7`（`@prod` L04 生产）
  - `local/worktrees/chore__pipeline-state`（`chore/pipeline-state` · `@reviewer` 状态快照维护，合入后清理）

## 5. 底层运行硬约束（详见 `docs/codex-cloud-setup.md`）
- **Codex Cloud 暂缓自动路由**：`.env` **禁止写入 `CODEX_CLOUD_ENV`**（新版 CaaS 环境 `asenvcfg_...`/`ccarenv_...` 受上游 `openai/codex #50182/#56995` 影响，当前 CLI 无法识别）。
- **本地编码控并发与省额模型**：显式传 `--local --model gpt-6.2-astra --effort max`，上限 `codex_workers = 2`。
- **严禁本地 Whisper / ASR**：逐词节拍直读已入库的 `intake/<id>/word-timings.json`（或零模型 `pipeline/cloud_align.py --mode energy`）。
- **单路轻载渲染**：所有正式渲染强制经 `pipeline/render_host.py`（内置 `/tmp/cs336-host-render.lock` 全局 `flock` 互斥锁）+ `--native-workers 3` + `nice 19 / ionice -c 3`，严禁多路渲染并发。
