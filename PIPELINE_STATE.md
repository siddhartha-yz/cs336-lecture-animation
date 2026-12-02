# CS336 动画流水线状态快照（PIPELINE_STATE）

> 更新时间：2026-12-02 22:15 (UTC+8)

## 1. 唯一主干分支
- **唯一推荐主干**：`main`（后续只推 `origin/main`，停止 `main` 与 `v2/gemini-codex-workflow` 双推）。

## 2. L03 全部 PR 状态与待办
| PR | 分支 | 状态 | 说明 / 待办 |
| :--- | :--- | :--- | :--- |
| **#54** | `feat/l03-40m-scaffold` → `main` | **OPEN** | **唯一活跃待办**：L03 完整正片（46.74m · 7 幕 84 镜）已合片交付 `local/renders/l03/l03-40m-full{-bgm}.mp4`，待人工审看确认后合入 `main` |
| **#52** | `feat/l03-40m-act1` → `feat/l03-40m-scaffold` | MERGED | Act 1 已完成 R1/R2 审片批准并合并 |
| **#46** | `feat/l03-40m-act2` → `feat/l03-40m-scaffold` | MERGED | Act 2 已完成 R1/R2 审片批准并合并 |
| **#47** | `feat/l03-40m-act3` → `feat/l03-40m-scaffold` | MERGED | Act 3 已完成 R1/R2 审片批准并合并 |
| **#48** | `feat/l03-40m-act4` → `feat/l03-40m-scaffold` | MERGED | Act 4 已完成 R1/R2 审片批准并合并 |
| **#53** | `feat/l03-40m-act5` → `feat/l03-40m-scaffold` | MERGED | Act 5 已完成 R1/R2 审片批准并合并 |
| **#50** | `feat/l03-40m-act6` → `feat/l03-40m-scaffold` | MERGED | Act 6 已完成 R1/R2 审片批准并合并 |
| **#49** | `feat/l03-40m-act7` → `feat/l03-40m-scaffold` | MERGED | Act 7 已完成 R1/R2 审片批准并合并 |

## 3. 当前活跃本地 Worktree
- 主仓：`cs336-lecture-animation` (`main`)
- L03 总装：`local/worktrees/feat__l03-40m-scaffold` (`feat/l03-40m-scaffold`)
- L03 分幕：`local/worktrees/feat__l03-40m-act1` .. `feat__l03-40m-act7`（#54 合入 `main` 后可统一 `git worktree remove` 清理）

## 4. 底层运行硬约束（详见 `docs/codex-cloud-setup.md`）
- **Codex Cloud 暂缓自动路由**：`.env` **禁止写入 `CODEX_CLOUD_ENV`**（新版 CaaS 环境 `asenvcfg_...`/`ccarenv_...` 受上游 `openai/codex #50182/#56995` 影响，当前 CLI 无法识别）。
- **本地编码控并发**：显式传 `--local`，上限 `codex_workers = 2`。
- **严禁本地 Whisper / ASR**：逐词节拍直读已入库的 `intake/<id>/word-timings.json`（或零模型 `pipeline/cloud_align.py --mode energy`）。
- **单路轻载渲染**：所有正式渲染强制经 `pipeline/render_host.py`（内置 `/tmp/cs336-host-render.lock` 全局 `flock` 互斥锁）+ `--native-workers 3` + `nice 19 / ionice -c 3`，严禁多路渲染并发。
