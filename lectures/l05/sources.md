# 资料来源与事实核对 · L05 完整原课 44 分钟正片版（走进 GPU 内部：内存层级、线程束与 FlashAttention）

## 一手视频与官方课程资料
- **Stanford CS336 Spring 2026 Lecture 5 (Tatsunori Hashimoto, *GPUs*)**: https://www.youtube.com/watch?v=izZba4UA7iY (`local/transcripts/l05/cs336-l05-2026.en.txt`, `00:00:05–01:18:27`)
- **CS336 Assignment 2 (*Systems* — Benchmarking, Triton Kernels, FlashAttention-2 & Distributed Training)**: https://github.com/stanford-cs336/spring2025-assignment2-systems
- **Horace He (2022), *Making Deep Learning Go Brrrr From First Principles***: https://horace.io/brrr_intro.html (cited directly by Tatsu at `[00:02:32]`)
- **GPU MODE Lectures & Community Repository** (formerly CUDA MODE, live rename noted at `[00:02:48]`): https://github.com/gpu-mode/lectures
- **Austin et al. (2025), *How to Scale Your Model: A Systems View of LLMs on TPUs & GPUs* (Google DeepMind JAX Scaling Book)**: https://jax-ml.github.io/scaling-book/ (cited at `[00:02:52–00:03:17]` and `[00:19:20–00:21:20]`)

---

## Act 1 · 告别主频崇拜：CPU 延迟架构 vs GPU 吞吐哲学 · From Clock Speed to Throughput: CPU vs GPU Silicon

- **Dennard Scaling Breakdown & Horizontal Parallel Scaling**: Verified at `[00:04:57–00:06:52]` (Dennard et al., 1974, *Design of Ion-Implanted MOSFET's with Very Small Physical Dimensions*). Single-core frequency scaling stalled in the mid-2000s due to leakage current and power density limits; Bill Dally's hardware scaling chart (`[00:06:31–00:07:27]`, Dally, Hot Chips 2023) traces GPU compute inflection starting at P100 / Volta V100 (2017).
- **NVIDIA GPU Streaming Multiprocessor (`SM`) Counts (`108` vs `128` on A100, `132` on H100)**:
  - Verified against *NVIDIA A100 Tensor Core GPU Architecture Whitepaper* (2020) and *NVIDIA H100 Tensor Core GPU Architecture Whitepaper* (2022): full GA100 silicon fabricates `128` SMs (spoken by Tatsu at `[00:10:08]`) while production A100 SXM4/PCIe GPUs enable **`108` active SMs** (explicitly used by Tatsu at `[01:08:48]` for the `98 -> 120` wave quantization proof); H100 SXM5 enables **`132` active SMs** (`528` fourth-gen Tensor Cores, `4` per SM, verified at `[00:20:56–00:21:15]`).
- **On-Chip `SRAM` vs Off-Chip `HBM` Latency & Economics**:
  - Verified at `[00:10:45–00:13:20]`, `[00:28:02–00:28:30]`, and `[01:10:09–01:10:41]` (Jia et al. / Citadel A100 microbenchmarking): Registers (`~1` cycle), L1 Cache / Shared Memory SRAM (`~20–30` cycles inside each SM), L2 SRAM (`~200` cycles across chip interconnect), and off-chip HBM DRAM (`~10×` slower latency than L1; `80 GB` on A100/H100, `141 GB` HBM3e on H200 rounded verbally as `"144 gigs"` at `[00:11:30]`). Groq LPU all-SRAM design and NVIDIA licensing/acquisition deal noted at `[00:12:34–00:12:51]`.
- **GPU vs Google TPU Terminology & Granularity (`528` Tensor Cores vs `2` TensorCores / `8` MXUs)**:
  - Verified in JAX Scaling Book GPU/TPU chapters and `[00:19:20–00:22:02]`: GPU *Tensor Core* = per-SM matrix unit (`528` on H100 SXM5), whereas TPU *TensorCore* = processor core (`2` per chip on TPU v4/v5p, housing `4–8` large `128 × 128` systolic **MXUs** plus `VMEM` SRAM). Tatsu's batch-size sweep floor at `64` on TPU verified at `[00:21:48–00:22:01]`.

## Act 2 · SIMT 执行模型：线程、32 线程束、分支发散与张量核 · SIMT Execution: Threads, 32-Thread Warps, Divergence & Tensor Cores

- **CUDA Execution Hierarchy & `32`-Thread SIMT Warps**: Verified at `[00:13:26–00:17:16]` and NVIDIA *CUDA C++ Programming Guide*: Thread (private registers) → Thread Block (guaranteed single-SM execution with shared `SMEM`) → Grid (chip-wide across `HBM`). Hardware schedules `32` consecutive threads in lockstep **Warps** (`[00:14:48–00:15:46]`); A100 and H100 SMs each provide a `256 KB` (`65,536 × 32-bit`) Register File enabling zero-cycle warp context switching (`[00:23:24–00:23:50]`).
- **Control / Warp Divergence & Branchless Masking**: Verified at `[00:32:57–00:34:44]`: divergent `if/else` paths inside a 32-thread warp serialize sequentially with inactive lanes masked idle, halving warp slot efficiency on a balanced two-way split; cured by branchless predication (`max(x, 0)` or mask multiplication).
- **Early Shader MatMul & Tensor Core `>10×` Privilege Chasm**:
  - Early GPGPU shader matrix multiplication verified via **Larsen & McAllister (2001)**, *Fast Matrix Multiplies using Graphics Hardware*, ACM Supercomputing (`[00:24:00–00:24:35]`).
  - Dense Tensor Core vs scalar FP32 throughput gap (`>10×`, `[00:24:40–00:25:30]`): A100 SXM4 (`312 TFLOP/s` dense BF16 Tensor Core vs `19.5 TFLOP/s` FP32 = `16.0×`); H100 SXM5 (`989.5 TFLOP/s` dense BF16 Tensor Core vs `66.9 TFLOP/s` FP32 = `14.8×`).

## Act 3 · 低精度硬件与块级微缩放：为什么算力翻倍离不开数值重设计 · Low-Precision Silicon & Microscaling Quantization

- **Elementwise Byte-per-FLOP Accounting & `FP32` Tensor Core Accumulation**: Verified at `[00:35:38–00:37:50]`: `FP32` elementwise op reads `4B` + writes `4B` = `8 bytes / FLOP` (`AI = 0.125 FLOPs/byte`); Tensor Cores downcast multiplicands (`BF16` / `FP8`) while accumulating inner dot-product partial sums in **`FP32`** registers. First/last Transformer layer quantization sensitivity discussed at `[00:42:49–00:43:15]`.
- **`FP8` (`E4M3` / `E5M2`), `MXFP8` (`1` `E8M0` Scale per `32` Elements) & Dual Transposed Copies**:
  - Verified at `[00:38:05–00:43:00]`, Micikevicius et al. (2022, *FP8 Formats for Deep Learning*), and **Rouhani et al. (2023, *OCP Microscaling Formats (MX) Specification v1.0*)**: `MXFP8` pairs `32` `FP8` (`E4M3` / `E5M2`) elements with one shared `8-bit E8M0` power-of-two scale factor (`[00:40:09–00:40:34]`).
  - Because backward matrix transposes (`W^T`, `X^T`) cut orthogonally across `1 × 32` scale blocks, `MXFP8` training pipelines materialize **two quantized copies (normal + transposed)**, yielding realistic **`20%–30%+`** matmul speedups after quantization overhead (`[00:40:47–00:42:46]`).
- **`MXFP4` / `NVFP4` (`[-6, +6]` Range & `16`-Element `E4M3` Micro-Blocks)**:
  - Verified on Tatsu's `[00:43:18–00:44:18]` chart: 4-bit `E2M1` spans `[-6, +6]` (`0, ±0.5, ±1, ±1.5, ±2, ±3, ±4, ±6`); Tatsu's classroom diagram specifically presents the Blackwell `NVFP4` block configuration of **one `8-bit E4M3` scale factor per `16` 4-bit elements** (whereas OCP `MXFP4` uses `E8M0` per `32` elements).

## Act 4 · 内存金字塔与访存铁律：带宽墙、合并访存与存储体冲突 · Memory Hierarchy, Coalescing & Bank Conflicts

- **Compute-vs-Bandwidth Wall & Prefill-Decode / Layer Disaggregation**: Verified at `[00:25:35–00:29:52]` (Zhong et al., 2024, *DistServe*; Patel et al., 2024, *Splitwise*; StepFun Step-1/Step-3 attention-MLP disaggregation cited by Tatsu at `[00:29:23–00:29:38]`).
- **Four-Tier Memory Specs & `128-Byte` DRAM Coalescing**:
  - A100 (`256 KB` Regs/SM, up to `164 KB` configurable SMEM out of `192 KB` L1/SMEM SRAM per SM, `40 MB` L2, `80 GB` HBM2e at `1.935–2.039 TB/s`) and H100 SXM5 (`256 KB` Regs/SM, up to `228 KB` SMEM out of `256 KB` L1/SMEM SRAM per SM, `50 MB` L2, `80 GB` HBM3 at `3.35 TB/s`).
  - DRAM burst & coalescing verified at `[00:52:52–00:57:50]`: activating DRAM column sense amplifiers delivers a contiguous **`128-byte` burst**; column-wise warp reads across a wide row-major `FP32` matrix hit `32` distinct burst windows (`4,096 B` moved for `128 B` used = **`32×` bandwidth waste**).
- **Shared Memory `32` Banks & `+1` Stride Padding**: Verified in *NVIDIA CUDA C++ Best Practices Guide* (Shared Memory Bank Conflicts): `32` `4-byte` wide banks (`word_idx mod 32`); column reads on a `32 × 32` `FP32` tile trigger a 32-way bank conflict on Bank 0, eliminated by padding to `32 × 33`.

## Act 5 · 算子融合与 `torch.compile`：消灭无意义的 HBM 往返 · Operator Fusion & Compilation: Eliminating HBM Round-Trips

- **Eager PyTorch `5`-Kernel Round-Trips vs Fused Kernel & `torch.compile`**:
  - Verified at `[00:47:44–00:50:12]` and **Ansel et al. (2024, *PyTorch 2: Faster Machine Learning Through Dynamic Python Bytecode Transformation and Graph Compilation*, ASPLOS)**: `y = sin(x)**2 + cos(x)**2` in eager mode launches `5` kernels (`6` HBM reads + `5` HBM writes = `11` global passes) vs `1` read + `1` write (`2` passes, **`5.5×` traffic cut**) when fused via `TorchDynamo` + `TorchInductor` generating Triton kernels (Tillet et al., 2019).
  - `torch.compile(..., mode="max-autotune")` ~`15`-minute hardware microbenchmark search verified at `[01:03:33–01:03:57]`.
- **Bandwidth-Driven Activation Recomputation (`8 -> 5` HBM Accesses)**:
  - Verified directly from Tatsu's stacked-sigmoid derivation at `[00:50:13–00:52:50]`: `out = sigmoid(sigmoid(sigmoid(x)))` drops from `8` global HBM reads/writes (`1R + 3W` forward, `3R + 1W` or symmetric `4` ops backward) down to **`5` HBM accesses (`1R + 1W` forward, `2R + 1W` backward = `5/8` traffic)** when intermediates `s1, s2` are recomputed inside registers.

## Act 6 · 分块矩阵乘法与波量化悬崖：榨干片上 SRAM 与 108 个 SM · Tiled Matrix Multiplication & The Wave Quantization Cliff

- **Tiled MatMul `T×` HBM Reduction (`N` vs `N / T` Global Reads)**: Verified at `[00:57:52–01:00:58]` (Kirk & Hwu, *Programming Massively Parallel Processors*): naive `N × N` matmul reads each input element `N` times from HBM; `T × T` SRAM tiling reads each element **`N / T` times from HBM** and `T` times from Shared Memory (`T×` HBM traffic reduction).
- **Edge Raggedness & Karpathy's `50,257 → 50,304` Vocabulary Padding (`+25%` Speedup)**:
  - `128 × 128` tile split on `256 × 256` (`4` tiles) vs `257 × 257` (skinny sliver tiles + burst misalignment) verified at `[01:02:38–01:05:08]`.
  - Andrej Karpathy's `nanoGPT` GPT-2 vocabulary padding from **`50,257` to `50,304`** (`50,304 = 64 × 786 = 128 × 393`, achieving ~`25%` speedup) cited at `[01:05:16–01:05:30]` (note: YouTube auto-caption/rapid speech dropped the middle zero as `"5257 to 5304"`, corresponding to Karpathy's documented `50257 -> 50304` GPT-2 benchmark).
- **Divisibility Bands & The `N = 1792 → 1793` Wave Quantization Cliff on A100 (`108` SMs)**:
  - Verified verbatim at `[01:06:38–01:09:20]` (and NVIDIA *Matrix Multiplication Background User's Guide*): power-of-two divisibility bands (`1` blue, `2` orange, `8` green, `16` red, `32` purple) reflect DRAM burst & Tensor Core alignment.
  - With `256 × 128` output tiles on an **`A100` (`108` SMs)**: at `N = 1792`, $(1792 / 256) \times (1792 / 128) = 7 \times 14 = 98 \le 108$ blocks execute in **1 wave**; at `N = 1793`, $\lceil 1793 / 256 \rceil \times \lceil 1793 / 128 \rceil = 8 \times 15 = 120 > 108$ blocks spill **`12` leftover blocks** into a **2nd wave** where `96` of `108` SMs sit idle (`[01:08:14–01:09:20]`).

## Act 7 · FlashAttention 全解：在线 Softmax 递推与分块注意力革命 · FlashAttention Inside Out: Online Softmax & IO-Aware Tiling

- **Online Normalizer Calculation (`exp(m_old - m_new)`)**: Verified at `[01:14:07–01:15:34]` and **Milakov & Gimelshein (2018), *Online normalizer calculation for softmax*** (`arXiv:1805.02867`): updating $m_{\text{new}} = \max(m_{\text{old}}, \tilde{m})$ and $\ell_{\text{new}} = \ell_{\text{old}} e^{m_{\text{old}} - m_{\text{new}}} + \sum e^{x - m_{\text{new}}}$ computes exact safe Softmax in a single streaming tile pass.
- **FlashAttention-1 & FlashAttention-2 IO Complexity & Backward Recomputation**:
  - Verified at `[01:11:52–01:17:16]`, **Dao et al. (2022), *FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness*** (`NeurIPS 2022`, `arXiv:2205.14135`), and **Dao (2023), *FlashAttention-2: Faster Attention with Better Parallelism and Work Partitioning*** (`arXiv:2307.08691`, diagram shown by Tatsu at `[01:15:37]`):
  - Forward swaps `Q` to outer loop and `K, V` to inner SRAM streaming loop, keeping running `O_i` in registers/SRAM and dividing by `ℓ_i` once at the end, reducing HBM accesses from $\Theta(N^2 + Nd)$ to **$\Theta(N^2 d^2 / M)$** (`M` = SRAM size) and memory footprint from $O(N^2)$ to **$O(N)$**.
  - Backward saves only $(Q, K, V, O, L)$ with $L_i = m_i + \log \ell_i \in \mathbb{R}^N$ and **recomputes $S_{ij}, P_{ij}$ tiles on-chip in SRAM** (`[01:16:53–01:17:14]`), running faster in wall-clock time despite extra matmul FLOPs due to eliminated $O(N^2)$ HBM traffic.
