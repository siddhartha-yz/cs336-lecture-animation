# L07 Act 3（Issue #115 · `feat/l07-40m-act3` @ `6d0201b`）R1 多模态审片报告

- **审查对象**：`feat/l07-40m-act3` @ `6d0201b`（目标合并分支 `feat/l07-40m-scaffold`，待 GitHub PAT 恢复写权限后补开子 PR 并补记 `gh pr review --approve`）
- **审片母片**：`local/renders/l07/l07-40m-act3.mp4`（`23M` · `1920×1080` 60fps · `23,238f` · `387.3000s` · `start_time=0.000000` · AAC 48kHz mono · AV 差 `0.0ms`）
- **审查结论**：**R1 APPROVE（零阻塞项，一次过审）**

---

## 1. 代码边界、锁帧与全套门禁核验

1. **目录与变更边界**：`git diff --stat origin/feat/l07-40m-scaffold..6d0201b` 仅改动 `lectures/l07/src/acts/act3/` 下 8 个文件（`bandwidth.ts`、`collectives.ts`、`cut.json`、`drawing.ts`、`index.ts`、`processes.ts`、`stack.ts`、`synchronization.ts`），零越界改动。
2. **音画锁帧与提问窗**：
   - 12 镜全部与 `intake/l07/voice-manifest.json` 逐镜帧数严格一致（口播合计 `23,238f`）。
   - 提问镜 `s08 dual_synchronization_order_trap_q` 完整声明 `holdFrames: 180`（3.0s 静默思考窗），由 `story.ts` + `edits.mjs` 仅在 `f >= row.frames` 挂载金色倒计时圆弧，口播期绝不抢跑。
3. **全套防回归门禁**：
   - `python3 pipeline/check_palette.py lectures/l07`：**0 errors**（16+1 色板严格合规）
   - `python3 pipeline/check_guardrails.py --strict-sub-coverage lectures/l07`：`act3/` **0 errors, 0 warnings**（155 条字幕最长 `4.63s`，尾空窗 `0f`）
   - `act3/*.ts` 全目录扫描：`Math.round` / `Math.floor` / `Math.trunc` 出现次数 **0**，无离散跳格隐患
   - `check-40m-act.mjs 3`：**0 hard switches**，549 个非 ASCII 字符全覆盖
4. **事实细节复核（全局第 35 镜 / Act 3 s11）**：
   - 锁稿 `narration.json` 为 `0.8 ms`（等输入 `400 MiB / rank` 理论折算），画面右上角优雅标注 `等输入折算 · S = 400 MiB / rank`，既不篡改锁稿又精准澄清与斯坦福原始 stdout 不同张量形状的换算口径，严谨加分。

---

## 2. 多模态像素实审（12/12 全镜抽帧目检）

从 `local/renders/l07/l07-40m-act3.mp4` 抽取全部 12 镜早/中/末态关键帧（共 27 帧）逐一像素核验：

| 镜号 | `scene.id` | 画面装置与构图实审结论 |
| :--- | :--- | :--- |
| s01 | `nccl_topology_discovery_and_comm_kernels` | NCCL 拓扑框（8 GPU NVSwitch / Ring / Tree）+ 下方 GPU 0/1 SM 双向通信流，层级清晰、零遮挡 |
| s02 | `torch_distributed_backends_nccl_vs_gloo` | `dist.all_reduce` 分叉至 `nccl`（NVLink/IB）与 `gloo`（Laptop CPU），对称工整、清晰易懂 |
| s03 | `mp_spawn_spmd_execution_model` | `mp.spawn` 派生 Process 0–3 映射 `cuda:0..3`，高亮焦点与字幕节奏严密配合 |
| s04 | `master_addr_rendezvous_vs_nccl_data_plane` | 控制面 `MASTER_ADDR/PORT` 虚线握手与数据面 NVLink/RDMA 双向数据流对比鲜明 |
| s05 | `async_processes_and_dist_barrier` | 4 进程时间线 + `dist.barrier()` 红色空等柱 + 右侧乱序 `stdout` 终端窗，信息表达直击痛点 |
| s06 | `live_trace_in_place_all_reduce` | 左代码右 4×4 原地张量，末态齐刷刷变为 `[6., 10., 14., 18.]`，零数字重叠 |
| s07 | `live_trace_reduce_scatter_then_all_gather` | `input → [6,10,14,18] → output (4,)` 三列归约重组脉络极清晰，含 `async_op=True` 锚点 |
| s08 | `dual_synchronization_order_trap_q` | 主机 Python 与显卡 CUDA 双时间线错位对比 + 右侧 `Δt = ?`，口播结束前零倒计时抢跑 |
| s09 | `warmup_cuda_sync_then_barrier_protocol` | 左「路障在先」红线失真 vs 右「本卡在先」正确起止窗 + 底部 `Untimed warmup → cuda.synchronize()` |
| s10 | `all_reduce_effective_bus_bandwidth_formula` | 左羊皮纸公式推演（`busbw` 系数 + `B(W)` 渐近曲线）配右 `t ≈ 1.6 ms / S = 400 MiB / ≈ 400 GB/s`，3B1B 质感拉满 |
| s11 | `reduce_scatter_half_bytes_half_time_same_bw` | `600 MiB / 1.6 ms` 与 `300 MiB / 0.8 ms` 面积折半后同步归一到 `≈ 400 GB/s` 金线，视觉说服力极强 |
| s12 | `latency_bound_small_messages_vs_bandwidth_roofline` | 对数通信屋顶线（珊瑚红延迟受限 → 翡翠绿带宽受限）+ 底部 `τ + S/B` 8 碎片合桶动画，收尾极佳 |

---

## 3. 阻塞项与建议

- **Blocking**：无（0 项）。
- **Non-blocking**：无。`@prod` 可直接进入下一步（PAT 放开后开子 PR 合并入 `feat/l07-40m-scaffold`，或按本地流水线先在本地合入脚手架并在 PAT 解锁后统一推送）。
