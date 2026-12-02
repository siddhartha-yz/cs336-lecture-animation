# 资料来源与事实核对 · L07 完整原课 44 分钟正片版（跨卡通信与并行原语：从 NCCL 到 DDP、FSDP 与流水线）

## 一手视频与官方源码
- **Stanford CS336 Spring 2026 Lecture 7 (Percy Liang, *Parallelism & Collective Operations in Code*)**: https://www.youtube.com/watch?v=SzpOcwdIL0Y (`local/transcripts/l07/cs336-l07-2026.en.txt`, `00:00:05–01:20:56`)
- **Stanford CS336 Official Executable Lecture `lecture_08.py` (2025 → 2026 Schedule Mapping)**: https://github.com/stanford-cs336/spring2025-lectures/blob/main/lecture_08.py (`local/transcripts/l08/lecture_08.py`, lines `1–419`). In Spring 2025, Percy taught this executable parallelism script as Lecture 8 following Tatsu's conceptual Lecture 7; in Spring 2026, Percy taught this exact executable script FIRST as **Lecture 7 (`l07`)**, updating hardware spoken references to include NVIDIA Blackwell `B200` (`192 GB` HBM, `8 TB/s` HBM, `1.8 TB/s` NVLink 5) and `NVL72` before handing off to Tatsu's Lecture 8.
- **CS336 Assignment 2 (*Systems* — Benchmarking, Bare-Bones DDP, Bucketed Overlap & Optimizer State Sharding)**: https://github.com/stanford-cs336/assignment2-systems

---

## Act 1 · 推广内存金字塔：从单卡 SRAM/HBM 到千卡互联拓扑 · The Generalized Hierarchy: From Single-GPU SRAM to NVLink & InfiniBand

- **Unifying Thesis & Capacity/Throughput Drivers**: Verified in `cs336-l07-2026.en.txt` `[00:01:12–00:04:14]` and `lecture_08.py` L14–29: compute (ALUs / Tensor Cores) sits far from data at every scale; single-GPU optimization uses fusion/tiling in L1/Shared SRAM, whereas multi-GPU uses replication/sharding across NVLink and InfiniBand. NVIDIA **B200** carries `192 GB` HBM (`[00:03:37]`) and **H100** carries `80 GB` HBM, neither of which can fit a `1T`-parameter training state on one card.
- **Interconnect Bandwidth Calibration (`PCIe`, `NVLink 4/5`, `NVSwitch`, `HBM`)**:
  - Classic workstation (`lecture_08.py` L91–94, `[00:22:11–00:23:12]`): `PCIe v7.0 x16 => 242 GB/s` theoretical bidirectional (`PCIe Gen5 x16 = 64 GB/s` unidirectional), standard home Ethernet `~200 MB/s`.
  - **NVIDIA H100 Node** (`lecture_08.py` L101–107): `18` NVLink 4.0 links per GPU (`NV18` in `nvidia-smi topo -m`) = **`900 GB/s`** total bidirectional bandwidth vs **`3.9 TB/s`** HBM3 (`H100 SXM` / `H200` datasheet cited at L102).
  - **NVIDIA Blackwell B200 & NVL72** (`cs336-l07-2026.en.txt` `[00:23:52–00:24:14]`, `[00:27:48–00:28:45]`, `[00:31:27–00:32:02]`): **NVLink 5** delivers **`1.8 TB/s`** per GPU vs **`8 TB/s`** B200 HBM3e (~`4.4×` ratio); **GB200 / B200 NVL72** integrates `9` compute trays × `8` GPUs (`2` Grace CPUs × `4` GPUs per tray) = **`72 GPUs`** into a single NVSwitch domain.
- **RDMA, InfiniBand, RoCE & TPU Torus**: Verified in `[00:26:18–00:29:42]` and `[00:32:15–00:36:10]`: traditional TCP/IP Ethernet copies via host CPU OS kernel socket buffers; **RDMA (Remote Direct Memory Access)** reads/writes remote GPU HBM directly without host CPU involvement over NVLink, **InfiniBand**, or **RoCE v2 (RDMA over Converged Ethernet)** (Gangidi et al., 2024, Meta RoCE for Llama 3). Classroom `8 + 1 = 9 GPUs` cross-node bottleneck Q&A verified at `[00:34:44–00:35:34]`; Google **TPU** direct inter-chip 2D/3D Torus contrast verified at `[00:35:37–00:36:10]` (Jouppi et al., 2023).

## Act 2 · 集合通信代数：六大经典原语与 `All-Reduce = Reduce-Scatter + All-Gather` · Algebra of Collectives: From Broadcast to the Fundamental Decomposition

- **1980s HPC Collectives & Coordinate Definitions**: Verified in `lecture_08.py` L59–87 and `[00:05:50–00:20:23]` (Fox et al., 1988; Thakur, Rabenseifner & Gropp, 2005): `world_size` $W = 4$, `rank` $r \in \{0, 1, 2, 3\}$.
- **Exact Classroom Tensor Traces**:
  - `Broadcast`: `rank 0` `[0, 1, 2, 3]` $\to$ all ranks hold `[0, 1, 2, 3]` (`[00:08:21–00:09:09]`).
  - `Scatter` / `Gather`: `rank 0` `[0, 1, 2, 3]` $\leftrightarrow$ `rank r` holds `[r]` (`[00:09:11–00:10:44]`).
  - `Reduce (SUM)`: `[0], [1], [2], [3]` across ranks $\to$ `6` on `rank 0` (`[00:10:45–00:11:40]`).
  - `Reduce-Scatter` (`[00:13:42–00:15:16]`, `lecture_08.py` L142–147): inputs `[0,1,2,3]`, `[1,2,3,4]`, `[2,3,4,5]`, `[3,4,5,6]` sum column-wise to `[6, 10, 14, 18]` and shard to `rank 0: [6]`, `rank 1: [10]`, `rank 2: [14]`, `rank 3: [18]`.
  - `All-Gather` (`[00:12:34–00:13:40]`, `lecture_08.py` L152–158): shards `[6], [10], [14], [18]` concatenate to `[6, 10, 14, 18]` on every rank.
  - **Fundamental Identity & Ring Byte Bound** (`lecture_08.py` L81, L159, L204; `[00:15:21–00:16:42]`): $\text{All-Reduce} \equiv \text{Reduce-Scatter} + \text{All-Gather}$. Across a $W$-GPU ring on an $M$-byte tensor, Reduce-Scatter transmits $\frac{W-1}{W} M$ bytes/GPU and All-Gather transmits $\frac{W-1}{W} M$ bytes/GPU, totaling $\frac{2(W-1)}{W} M < 2M$ bytes/GPU independent of $W$.
  - `All-to-All` (`[00:16:48–00:19:40]`): rows `[0..3]..[12..15]` transpose to `[0,4,8,12]` on `rank 0`, `[1,5,9,13]` on `rank 1`, etc., powering MoE token-to-expert dynamic routing.

## Act 3 · `torch.distributed` 与 NCCL 实测：进程组、软硬件栈与真实带宽测量 · NCCL & torch.distributed Live: Spawning Ranks & Measuring Bandwidth

- **NCCL Architecture & `torch.distributed` Lifecycle**: Verified in `lecture_08.py` L109–162, L403–416 and `[00:30:03–00:46:35]`: NVIDIA **NCCL** detects hardware topology (`NV18`, switches, NICs), selects ring/tree algorithms, and launches CUDA communication kernels; `setup()` sets `MASTER_ADDR="localhost"`, `MASTER_PORT="15623"` strictly for rendezvous metadata while data streams over `"nccl"` (or `"gloo"` on CPU), paired with `destroy_process_group()`.
- **Live Collective Benchmark & Dual-Sync Ordering**: Verified in `lecture_08.py` L164–245 (citing `NVIDIA/nccl-tests/doc/PERFORMANCE.md` & Stas Bekman's `all_reduce_bench.py`) and `[00:46:40–00:55:06]`:
  - Payload: `num_elements = 100 * 1024**2 = 104,857,600` FP32 elements = `400 MiB` (`419,430,400` bytes; spoken rounded `100 million` elements at `[00:47:00]`).
  - Dual-asynchrony synchronization protocol (`L186–196`, `[00:53:40–00:55:05]`): after warmup, **`torch.cuda.synchronize()` MUST precede `dist.barrier()`** so local async CUDA kernels finish before CPU processes synchronize.
  - Effective bus bandwidth equations & live measurements:
    - `all_reduce`: $\text{BW}_{\text{bus}} = \frac{2(W-1)}{W} \cdot \frac{S}{t}$; at $W = 4$ and $t \approx 1.6\text{ ms}$ (`[00:48:45]`), yields **`~400 GB/s`** (`[00:50:34]`).
    - `reduce_scatter`: $\text{BW}_{\text{bus}} = \frac{W-1}{W} \cdot \frac{S}{t}$ (no `2×` factor, half the bytes moved in half the duration `~0.8 ms`), yielding the identical **`~400 GB/s`** link bandwidth (`[00:52:15–00:53:12]`).

## Act 4 · 切分 Batch 维度：从朴素 DDP 到分片数据并行 `ZeRO / FSDP` 代码手写 · Sharding the Batch Axis: Bare-Bones DDP to Sharded ZeRO / FSDP

- **Bare-Bones `DDP` Walkthrough**: Verified in `lecture_08.py` L247–303 and `[00:55:07–01:02:30]`: 4-layer `1024 × 1024` MLP with `F.gelu`, `batch_size = 128`, `world_size = 4` $\implies$ `local_batch_size = 32` rows per rank; full replicated `params` + `AdamW(lr=1e-3)`; `dist.all_reduce(param.grad, op=dist.ReduceOp.AVG)` averages distinct local gradients into identical global gradients prior to `optimizer.step()`.
- **From `DDP` Memory Wall to `ZeRO-1/2/3` & `PyTorch FSDP`**: Grounded in `[00:16:28–00:16:42]`, `[01:02:31–01:02:58]`, Rajbhandari et al. (2020, *ZeRO: Memory Optimizations Toward Training Trillion Parameter Models*, SC'20), and Zhao et al. (2023, *PyTorch FSDP*, VLDB):
  - Under mixed-precision AdamW (`2B` BF16 param + `2B` BF16 grad + `12B` FP32 master weight & moments = `16 B/param`), a `70B` model requires $70\times 10^9 \times 16 = 1,120\text{ GB}$ static state (`840 GB` without separate master copy), overflowing single-GPU `80 GB` / `192 GB` HBM under DDP.
  - Replacing `All-Reduce` (`2P` traffic) with `Reduce-Scatter` (`1P`) $\to$ local `1/W` `AdamW.step()` $\to$ `All-Gather` (`1P`) realizes **`ZeRO-2`** at identical `2P` traffic; sharding weights too with per-layer forward/backward `All-Gather` realizes **`ZeRO-3 / FSDP`** (`16P / W = 17.5 GB/GPU` across `64` GPUs at `3P` traffic). Critical batch size limit verified at `[01:17:38–01:17:58]` (McCandlish et al., 2018).

## Act 5 · 切分隐藏层宽度：张量并行（TP）矩阵分块与激活同步 · Sharding the Width Axis: Bare-Bones Tensor Parallelism

- **Bare-Bones Column-Wise `TP`**: Verified in `lecture_08.py` L305–345 and `[01:03:00–01:09:37]`: `data (128 × 1024)` replicated, `local_num_dim = 1024 / 4 = 256`, `params[i]` shaped `(1024 × 256)`; local `(128 × 1024) @ (1024 × 256) -> (128 × 256)` followed by communication-free elementwise `F.gelu`, `dist.all_gather` into `4` buffers, and `torch.cat(..., dim=1)` back to `(128 × 1024)`. Forward `All-Gather` $\leftrightarrow$ backward `Reduce-Scatter` duality verified at `[01:08:08–01:08:32]`.
- **Megatron-LM Column-Then-Row Pairing & Intra-Node NVLink Rule**: Grounded in Shoeybi et al. (2019, *Megatron-LM: Training Multi-Billion Parameter Language Models Using Model Parallelism*, `arXiv:1909.08053`) and `[01:04:39]`, `[01:16:20–01:16:46]`: pairing column-parallel $W_1$ with row-parallel $W_2$ eliminates the intermediate `All-Gather`, requiring `1` `All-Reduce` per MLP (and `1` per MHA sublayer, `4` collectives/layer forward+backward = `320` serial critical-path collectives across an 80-layer Transformer), confining TP strictly inside high-bandwidth NVLink/NVSwitch domains.

## Act 6 · 切分网络深度：流水线并行（PP）、气泡死区与微批次调度 · Sharding the Depth Axis: Pipeline Parallelism, Bubbles & Micro-Batches

- **Bare-Bones Micro-Batched `PP` & Point-to-Point Ops**: Verified in `lecture_08.py` L347–399 and `[01:09:38–01:14:22]`: `num_layers = 4`, `world_size = 2` $\implies$ `local_num_layers = 2` full `(1024 × 1024)` layers per rank; `batch_size = 128` chunked into `num_micro_batches = 4` micro-batches of `micro_batch_size = 32` via `data.chunk(4, dim=0)`, transferred across stage boundaries via `dist.recv(src=rank-1)` and `dist.send(dst=rank+1)` (upgradable to non-blocking `dist.irecv` / `dist.isend` per L395 & `[01:13:47–01:14:18]`).
- **Pipeline Bubble Formula, `GPipe` vs `1F1B`**: Grounded in Huang et al. (2019, *GPipe*, NeurIPS) and Narayanan et al. (2019 *PipeDream*; 2021 *Efficient Large-Scale Language Model Training on GPU Clusters Using Megatron-LM*):
  - Across $W$ pipeline stages and $M$ equal micro-batches, bubble fraction $= \frac{W - 1}{M + W - 1}$: for $W = 4$, $M = 1 \implies 3/4 = 75\%$ idle; $M = 4 \implies 3/7 \approx 42.9\%$; $M = 32 \implies 3/35 \approx 8.6\%$.
  - Naive all-forward-then-all-backward **GPipe** stashes $O(M)$ in-flight micro-batch activations on early stages, whereas **1F1B** steady-state scheduling caps peak in-flight activation buffers at $O(W)$ independent of $M$.

## Act 7 · 序列并行、五维正交拼图与计算—存储—通信大一统 · Sequence Parallelism, Jax Sharding & The Compute–Memory–Communication Triad

- **5D Taxonomy, Overlap & Topology Mapping**: Verified in `cs336-l07-2026.en.txt` `[01:14:24–01:17:59]` and `lecture_08.py` L46–57:
  - **Sequence / Context Parallelism** (`[01:15:38]`; Korthikanti et al., 2022; Liu et al., 2023 *Ring Attention*) shards sequence length $S$ to tame long-context activation/attention HBM; **Expert Parallelism** (`[01:15:49]`; Lepikhin et al., 2020 *GShard*) shards MoE experts via `All-to-All`.
  - Canonical hardware mapping (`[01:16:13–01:17:35]`): `TP` (+ `SP`) inside single-node NVLink/NVSwitch; `PP` and `FSDP / DDP` across multi-node InfiniBand/RoCE pods.
- **Declarative Compiler Sharding (`JAX / GSPMD / Levanter`) & The Timeless Triad**: Verified in `lecture_08.py` L50–57 and `[01:18:05–01:20:56]`: contrasts imperative PyTorch `dist.*` primitives against declarative **JAX / XLA GSPMD** (Xu et al., 2021) and Stanford CRFM's **Levanter** (`https://crfm.stanford.edu/2023/06/16/levanter-1_0-release.html`), closing on the universal trade among **Recompute**, **Store Locally**, and **Communicate Remotely** before handing off to Tatsu Hashimoto's Lecture 8.
