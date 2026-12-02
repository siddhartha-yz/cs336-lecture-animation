# 资料来源与事实核对 · L06 完整原课 44 分钟正片版（手写算子核函数：性能剖析、CUDA 与 Triton 实战）

## 一手视频与官方源码
- **Stanford CS336 Spring 2026 Lecture 6 (Percy Liang, *Kernels, Benchmarking, Profiling & Triton*)**: https://www.youtube.com/watch?v=xnDHaNUvHBg (`local/transcripts/l06/cs336-l06-2026.en.txt`, `00:00:05–01:26:33`)
- **Stanford CS336 Official Executable Lecture `lecture_06.py` & `gelu.cu`**: https://github.com/stanford-cs336/spring2025-lectures/blob/main/lecture_06.py (`local/transcripts/l06/lecture_06.py`, lines `1–875`) & https://github.com/stanford-cs336/lectures
- **CS336 Assignment 2 (*Systems* — Profiling, Mixed Precision, Triton FlashAttention-2 & Distributed Parallelism)**: https://github.com/stanford-cs336/spring2025-assignment2-systems

---

## Act 1 · 撕开抽象黑盒：硬件参数演进与五种核函数写法全景 · Tearing Open PyTorch: GPU Specs & Five Ways to Write a Kernel

- **GPU Generational Specs (`A100` vs `H100` vs `B200`) & Memory Hierarchy**: Verified in `cs336-l06-2026.en.txt` `[00:00:56–00:03:16]` and `lecture_06.py` L60–70, L81, L851–856:
  - Streaming Multiprocessors (SMs): `A100` has `108` SMs (`lecture_06.py` L62), `H100` SXM has `132` SMs, and Percy's Spring 2026 classroom **NVIDIA B200** instance exposes **`148` SMs** (`[00:18:31]`), staying inside Percy's `[100, 200]` generational band (`[00:01:24]`).
  - Register file per SM: `65,536` (`~65,000` spoken at `[00:01:37]`) 32-bit registers = **`256 KB` per SM**, unchanged across Ampere, Hopper, and Blackwell.
  - On-chip SRAM per SM: Shared Memory and L1 Cache share the same physical SRAM bank (`[00:01:55–00:02:06]`; `A100`: `192 KB` total L1/SRAM with up to `164 KB` Shared Memory at `lecture_06.py` L66, L81; `H100`/`B200`: `256 KB` combined L1/Shared SRAM with up to `228 KB` Shared Memory).
  - Chip-wide L2 & off-chip HBM: `A100` `40 MB` L2 + `80 GB` DRAM (`lecture_06.py` L64–65); `B200` scales HBM bandwidth up to **`8 TB/s`** (`[00:02:49–00:02:55]`).
- **Execution Hierarchy & Five Silicon Constraints**: Verified in `cs336-l06-2026.en.txt` `[00:03:20–00:21:35]` and `lecture_06.py` L73–96:
  - Hierarchy: `Thread` (`f(i)`) → `Thread Block / CTA` (co-scheduled onto 1 SM sharing SRAM) → `Grid`, plus modern hardware additions (`Thread Block Clusters` on H100/B200 and `Tensor Memory` on B200 at `[00:04:04–00:04:22]`).
  - **Live B200 Register Occupancy Calculation (`18.75%`)**: Verified verbatim at `[00:11:22–00:14:08]`: hardware limits `<= 255` regs/thread, `65,536` regs/SM, and `64` max warps/SM. A block of `128` threads (`4` warps) × `160` regs/thread uses $128 \times 160 = 20,480$ regs/block; $\lfloor 65,536 / 20,480 \rfloor = 3$ concurrent blocks = $3 \times 4 = 12$ active warps out of `64` = **`18.75%`** (`"18%"` spoken at `[00:13:57]`), contrasted with **Thread Coarsening** (`8` elements/thread at `[00:12:30–00:12:42]`).
  - **Shared Memory `32` Banks (`4B` wide)** & 32-way column bank conflicts + swizzling: `[00:14:24–00:16:36]`.
  - **HBM Memory Coalescing (`32–128B` cache lines)**: `[00:16:52–00:18:13]`.
  - **Wave Quantization (`148` SMs vs `160` blocks)**: `[00:18:19–00:19:12]` & `lecture_06.py` L86–90 (`148` blocks in Wave 1 + `12` blocks in Wave 2 leaving `136` SMs idle; rule of thumb `num_blocks >= 4 × #SMs`).

## Act 2 · 科学测速与火焰图解剖：Benchmarking vs Profiling · Scientific Measurement: Benchmarking Scaling vs PyTorch Profiling

- **From-Scratch `benchmark()` Protocol**: Verified in `lecture_06.py` L170–171, L229–256 and `[00:23:53–00:25:34]`:
  - Runs `num_warmups` untimed calls + `torch.cuda.synchronize()`, then loops `num_trials` measuring wall time across `torch.cuda.synchronize()` barriers (or `torch.cuda.Event` start/end `record()` + `synchronize()` at `[00:24:41–00:25:08]`), calibrated on `time.sleep(50 / 1000)` and cross-referenced with `torch.utils.benchmark` / `triton.testing.do_bench`.
- **MatMul Cubic Scaling vs Small-Dimension Floor & MLP Sweeps**: Verified in `lecture_06.py` L173–228 and `[00:25:35–00:26:23]`:
  - Square `matmul` swept across `dims = (1024, 2048, 4096, 8192, 16384)`; asymptotic $O(N^3)$ growth vs flat launch-overhead floor up to `dim ≈ 2000` on B200 (`[00:25:56–00:26:06]`).
  - `run_mlp` scaled `2×..5×` across `num_steps`, `num_layers`, `batch_size`, and `dim`.
- **`torch.profiler` Kernel Inspection & CUTLASS Name Decoding**: Verified in `lecture_06.py` L259–356 and `[00:26:26–00:30:02]`:
  - `a + b` (`2048 × 2048`): dispatches `cudaLaunchKernel` → `at::native::vectorized_elementwise_kernel<..., CUDAFunctor_add>` (`[00:27:59]`).
  - `a @ b` (`dim=2048` vs `dim=128`): dispatches architecture- and shape-specialized **NVIDIA CUTLASS** kernels — `cutlass_80_simt_sgemm_256x128_8x4_nn_align1` on Ampere A100 (`lecture_06.py` L294–296) and `cutlass_sm100_..._f32_f32_64x64x16` shrinking to `32x32x16` at `dim=128` on Blackwell B200 (`[00:28:38–00:29:57]`).
  - Composite ops & flame graphs: `torch.cdist(a, b)` lowers to `GEMM` + elementwise norm/copy kernels (`lecture_06.py` L299–302); `F.gelu(a + b)` and `F.softmax(a + b, dim=-1)` launch two separate kernels (`L304–312`); `64`-layer `MLP` (`dim=2048, batch=1024`) exported via `prof.export_stacks(..., "self_cuda_time_total")` (`L314–354`), paired with Assignment 2's **NVIDIA Nsight Systems (`nsys`)** (`[00:26:55]`, `L404`).

## Act 3 · 算子融合动机与手写 CUDA C++ 核函数：`GELU` 实战 · Kernel Fusion & Writing Raw CUDA C++ via `load_inline`

- **Warehouse vs Factory & Eager `manual_gelu` vs Fused `F.gelu`**: Verified in `lecture_06.py` L357–405, L863–870 (citing Horace He, 2022, *Making Deep Learning Go Brrrr From First Principles*, https://horace.io/brrr_intro.html) and `[00:30:17–00:34:20]`:
  - `manual_gelu(x) = 0.5 * x * (1 + torch.tanh(0.79788456 * (x + 0.044715 * x * x * x)))` where $\sqrt{2/\pi} \approx 0.79788456$.
  - On `dim = 16,384` (`16,384 × 16,384` FP32 = $268,435,456 \times 4\text{ B} = 1,073,741,824\text{ B} = 1.00\text{ GiB} \approx 1.074\text{ GB}$), `manual_gelu` launches **8 separate elementwise CUDA kernels** (`5` `mul`, `2` `add`, `1` `tanh`, `~16 GiB` HBM traffic), taking **`~8.1 ms`** on A100 and **`3.75 ms`** on B200 (`[00:32:07]`), whereas fused `F.gelu` runs a single `GeluCUDAKernelImpl` (`2 GiB` traffic, **`~1.1 ms`** on A100).
- **Hand-Written CUDA C++ (`gelu.cu` + `load_inline`)**: Verified in `lecture_06.py` L407–473 and official CS336 `gelu.cu`:
  - `os.environ["CUDA_LAUNCH_BLOCKING"] = "1"` (`L446`) for synchronous fault localization.
  - `__global__ void gelu_kernel(float* in, float* out, int num_elements)` computes `int i = blockIdx.x * blockDim.x + threadIdx.x;` with `if (i < num_elements)`, launched via `gelu_kernel<<<num_blocks, block_size>>>(...)` (`block_size = 1024`, `cdiv(a, b) = (a + b - 1) / b`) after `TORCH_CHECK(x.device().is_cuda())` and `TORCH_CHECK(x.is_contiguous())`, JIT-compiled via `load_inline(..., extra_cflags=["-O2"])`.
  - Benchmarks on A100 (`16,384²`) at **`~1.8 ms`** (`>4×` faster than `manual_gelu`, slightly behind `1.1 ms` `F.gelu` due to double-promoted literals `0.5`/`1.0`/`tanh` vs `0.5f`/`tanhf` and `float4` vectorization; `lecture_06.py` L426).

## Act 4 · 深入汇编底层：从 CUDA 线程视角到 Triton 块编程与 PTX 指令 · From Thread-Level CUDA to Block-Level Triton & PTX Assembly

- **OpenAI Triton Block Paradigm & 4-Row Comparison**: Verified in `lecture_06.py` L480–496 (Tillet, Kung & Cox, MAPL 2019; OpenAI, 2021) and `[00:38:30–00:39:53]`:
  - Automates DRAM memory coalescing, shared-memory management, and intra-SM warp scheduling, leaving inter-SM block partitioning manual.
- **`@triton.jit` `triton_gelu_kernel` & `TRITON_INTERPRET`**: Verified in `lecture_06.py` L498–578 and `[00:39:50–00:46:12]`:
  - `pid = tl.program_id(axis=0)`, `offsets = pid * BLOCK_SIZE + tl.arange(0, BLOCK_SIZE)` (`BLOCK_SIZE = 1024: tl.constexpr`), `mask = offsets < num_elements`, `tl.load(x_ptr + offsets, mask=mask)`, $\tanh(a) = (e^{2a} - 1)/(e^{2a} + 1)$ via `tl.exp(2 * a)`, and `tl.store(y_ptr + offsets, y, mask=mask)`.
  - `TRITON_INTERPRET=1` enables CPU `pdb` stepping (`L502`, `L597`), whereas `TRITON_INTERPRET=0` is required for real GPU compilation (`L514`).
- **Live PTX Inspection & Automatic `8×` Thread Coarsening**: Verified in `lecture_06.py` L580–608 (`list(kernel.cache[0].values())[0].asm["ptx"]`) and `[00:47:43–00:56:54]`:
  - Per-thread PTX uses `%ctaid.x` (block ID), `%tid.x` (thread ID), `%r*` (integer registers), and `%f*` (float registers).
  - `ld.global` loads straight from HBM into `%f*` registers (zero shared memory needed for elementwise `GELU`), **coarsening `8` elements per hardware thread** (`128` threads = `4` warps per `1,024`-element block; `L593`, `[00:52:53–00:53:06]`), computing via `mul.f32`, `fma.rn.f32`, `ex2.approx`, and storing via `st.global`, while multi-warp scheduling hides `ld.global` HBM latency (`[00:55:54–00:56:54]`).

## Act 5 · 不写核函数行不行？`torch.compile` 魔法与五大实现横评 · Can Compilers Do It All? `torch.compile` & The 5-Way Showdown

- **`torch.compile(manual_gelu)` & `TorchInductor` Triton Codegen**: Verified in `lecture_06.py` L612–639, L847 and `[00:31:28–00:36:48]`:
  - `TorchDynamo` + `AOTAutograd` + `TorchInductor` collapses `manual_gelu`'s 8 eager kernels into **1 single auto-generated Triton kernel** (`triton_poi_fused_add_mul_tanh_0`, `[00:34:44–00:35:32]`), inspectable via `TORCH_LOGS="output_code"`, and automatically generates fused backward kernels for training.
- **5-Way `GELU` Benchmark & Roofline Floor**: Verified in `lecture_06.py` L515–532, L628–638 and `[00:31:49–00:36:48]`:
  - Minimum bytes moved on `16,384 × 16,384` FP32 = $2 \times 1.074\text{ GB} = 2.147\text{ GB}$; at A100 effective HBM bandwidth (`~1.8–1.95 TB/s`), physical speed-of-light floor is **`~1.1 ms`**, explaining why `F.gelu` (`~1.1 ms`), `compiled_gelu` (`~1.2 ms`), `triton_gelu` (`~1.4 ms`), and `cuda_gelu` (`~1.8 ms`) cluster near the roofline far ahead of `manual_gelu` (`~8.1 ms` A100 / `3.75 ms` B200).
- **Engineering Limits of `torch.compile`**: Graph breaks on data-dependent control flow, cold-start compilation warmup / dynamic-shape recompilation costs, and inability to invent multi-matmul SRAM-tiled online algorithms (`FlashAttention`) from naive eager $O(N^2)$-memory code.

## Act 6 · 进阶挑战：用 Triton 手写单行融合 `Softmax` 核函数 · Beyond Elementwise: Fused Row-Wise Softmax in Triton

- **Numerical Stability & Exact `8MN` vs `2MN` Byte Ledger**: Verified verbatim in `lecture_06.py` L652–657, L697–718 and `[00:58:39–01:00:18]`:
  - On `[[5., 5, 5], [0, 0, 100]]`, naive $\exp(100) \approx 2.69 \times 10^{43} > 3.40 \times 10^{38}$ overflows FP32 to `inf / inf = NaN`.
  - `manual_softmax` HBM traffic across 5 ops: `max` (`MN`R, `M`W) + `sub` (`MN+M`R, `MN`W) + `exp` (`MN`R, `MN`W) + `sum` (`MN`R, `M`W) + `div` (`MN+M`R, `MN`W) = **`5MN + M` reads + `3MN + 2M` writes** (`~8MN` total vs **`2MN`** ideal = **`4×` theoretical speedup**, `L716–717`).
- **1-Row-Per-Block `@triton.jit` Fused Softmax & `-inf` Padding**: Verified in `lecture_06.py` L662–695, L721–763 (following Triton Tutorial 02 *Fused Softmax*) and `[01:00:23–01:05:25]`:
  - Launches `M` blocks (`1` row per block) with `BLOCK_SIZE = triton.next_power_of_2(N)` and 2D stride `x.stride(0)`.
  - `tl.load(x_ptrs, mask=col_offsets < num_cols, other=float("-inf"))` (`L751`, `[01:03:18–01:03:32]`) neutralizes out-of-bounds lanes for both `tl.max` and `tl.exp` (`exp(-inf) = 0`).
  - PTX dump (`print_ptx("triton_softmax")`, `L693`) emits warp-level butterfly shuffles (`shfl.sync.bfly.b32`) for `tl.max` / `tl.sum`; single-block design hits physical SRAM ceiling when $N$ reaches `64K–128K` (`256–512 KB` per FP32 row, `[01:04:30–01:04:43]`).

## Act 7 · 硬件边界、分块归约与 Assignment 2 实战路线图 · SRAM Ceilings, Tiled MatMul & Assignment 2 Kernel Engineering

- **Baby Tiling (`row_sum_kernel`), Blocks vs Tiles & Online Softmax**: Verified in `cs336-l06-2026.en.txt` `[01:05:28–01:11:50]` (and Milakov & Gimelshein, 2018, *Online normalizer calculation for softmax*):
  - Iterates `for start in range(0, N, BLOCK_SIZE):` within a single row-owning block, accumulating partial tiles (`[3,1,4,1] + [5,9,2,6] -> [8,10,6,7]`, `[01:07:38–01:08:08]`) in on-chip `acc` before `tl.sum(acc, axis=0)`; generalizes to single-pass Online Softmax via running $(m_i, \ell_i)$ rescaling $\ell_{\text{new}} = \ell_{\text{old}} e^{m_{\text{old}} - m_{\text{new}}} + \sum e^{x - m_{\text{new}}}$.
- **2D Tiled `MatMul`, Epilogue Fusion & `90 vs 54` L2 Cache Super-Grouping**: Verified in `lecture_06.py` L765–825 (following Triton Tutorial 03 *Matrix Multiplication*) and `[01:11:55–01:22:05]`:
  - Naive elementwise MatMul: $\mathcal{O}(MKN)$ HBM reads → $\text{AI} = \mathcal{O}(1)$; Infinite SRAM: $MK + KN$ reads → $\text{AI} = \mathcal{O}(N)$; **2D Tiled MatMul**: `BLOCK_M × BLOCK_N` output tile sweeps `K` by `BLOCK_K` using `acc += tl.dot(a, b)` on Tensor Cores → $\text{AI} = \mathcal{O}(\text{Tile Size})$, plus zero-HBM **epilogue fusion** (`ReLU` / `GELU(A @ B)`, `L815–816`, `[01:18:38–01:18:53]`).
  - **L2 Cache Block Ordering (`lecture_06.py` L806–814)**: Computing `9` output tiles across `9`-deep inner tiles in row-major `1 × 9` order loads **`9 + 81 = 90` blocks**, whereas `3 × 3` grouped ordering (`GROUP_SIZE_M = 3`) loads **`27 + 27 = 54` blocks** (**`40%` reduction** in HBM reads!).
- **Assignment 2 (`FlashAttention-2` + `torch.autograd.Function`) & DSL Ecosystem**: Verified at `[00:57:58–00:58:04]` and `[01:22:12–01:26:33]` (Dao, 2023, *FlashAttention-2*, `arXiv:2307.08691`; Spector et al., 2024, *ThunderKittens*):
  - Combines tiled `tl.dot` + Online Softmax inside custom `torch.autograd.Function` (`forward` saving $O(N)$ logsumexp `L` + SRAM-recomputing Triton `backward` kernel); surveys **Triton**, **ThunderKittens**, **NVIDIA CuTe / CUTLASS**, **JAX Pallas**, and **PTX** before handing off to **Lecture 7 Multi-GPU Parallelism** (`[01:24:11–01:24:20]`).
