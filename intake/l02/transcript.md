# 真实课堂原录底稿 · L02 全片（矩阵开跑前：PyTorch、einops 与资源账本）

> **主实录来源**：Stanford CS336 *Language Modeling from Scratch*（Spring 2026）Lecture 2: PyTorch, Resource Accounting（Percy Liang）
> **YouTube 原视频**：https://www.youtube.com/watch?v=kuYAsz7zspQ
> **本地完整英文字幕**：`local/transcripts/l02/cs336-l02-2026.en.txt`
> **官方课程代码与讲义**：`local/transcripts/l02/lecture_02.py`（Stanford CS336 Spring 2025/2026 公开讲义）

---

## Act 1 · 餐巾纸算账与系统直觉（`00:00:05–00:04:43`）

- `[00:00:09]` Marin project scaling-law update: isoFLOPs curves from smaller model runs fit a scaling law and predicted the larger run's loss within `0.05` ("the Marine [Marin] project had a [run] which was running and it finished and it actually matched the forecast... each of these curves is essentially a iso flops curve... we predicted the loss and we ran the model and it got loss within 0.05").
- `[00:01:00]` Course transition from Lecture 1 (overview & tokenization) to Lecture 2: resource accounting on the systems side. Goal: "train the best model we can given a finite set of resources, which could be compute, memory, sometimes data... maximize the computational efficiency of our training."
- `[00:02:04]` **Motivating Question 1**: "How long would it take to train a 70 billion parameter model on 15 trillion tokens on 1024 H100s?" Uses `6 * num_params * num_tokens`, H100 dense BF16 peak from spec sheet (`1979e12 / 2 = 989.5 TFLOP/s`), `MFU = 0.5`, computes FLOPs per day -> `143` days (exact `143.93` days).
- `[00:02:50]` **Motivating Question 2**: "What's the largest model you can train on eight H100s using AdamW?" Each H100 has `80 GB` of HBM (`640 GB` total); bytes per parameter `2 + 2 + 4 + 4 = 12` bytes -> about `53 billion` parameters (`lecture_02.py:80-82` also notes naive FP32 or mixed precision with an extra FP32 master copy gives `16` bytes/param -> `40 billion` parameters). Caveat: activations are not counted yet and depend on batch size and sequence length.
- `[00:03:53]` Three takeaways of CS336: **mechanics** (how PyTorch & tensors work — no magic), **mindset** (get in the habit of thinking about resource and performance characteristics whenever you write a line of code), and **intuitions** (broad strokes of where compute and memory go; architectures wait for Tatsu in Lecture 3).

---

## Act 2 · 张量、浮点精度与底层内存布局（`00:04:49–00:18:02` + `lecture_02.py:88–314`）

- `[00:04:51]` Everything at the bottom is a **tensor**: parameters, gradients, optimizer states, data, activations. Inspecting DeepSeek 3.2 reveals a collection of tensors, each with a shape and a precision.
- `[00:05:56]` **float32 (FP32 / single precision)**: `32` bits = `1` sign + `8` exponent (dynamic range) + `23` mantissa/fraction (resolution), `4` bytes per element. Default in PyTorch (`torch.zeros(4, 8)` -> `32 * 4 = 128 bytes`). Scientific computing treats FP32 as baseline (with FP64 for double precision), whereas deep learning pushes *downward* in precision.
- `[00:07:44]` Scale intuition: one single feedforward weight matrix in GPT-3 (`(12288 * 4) x 12288` in FP32) occupies `2,304 MiB`, about `2.3 GB` (`lecture_02.py:123`).
- `[00:08:10]` Reducing precision saves **both memory and time** — faster arithmetic on narrower bits, and less memory traffic (which later reveals itself as a direct speed factor).
- `[00:08:46]` **float16 (FP16 / half precision)**: `1` sign + `5` exponent + `10` mantissa (`2` bytes). Cuts memory in half, but terrible dynamic range: `torch.tensor([1e-8], dtype=torch.float16)` silently underflows to `0` (`[00:09:11]`), causing underflow, overflow, NaNs, and training instability.
- `[00:09:55]` **bfloat16 (BF16, Google Brain 2018)**: keeps `16` bits (`2` bytes), shifts `3` bits from mantissa to exponent (`1` sign + `8` exponent + `7` mantissa). Same dynamic range as FP32 (`1e-8` stays nonzero), worse resolution — "no free lunch," yet ideal for noisy, stochastic deep learning.
- `[00:11:48]` **Mixed precision training & PyTorch AMP**: BF16 for parameters, activations, gradients, and matmuls; FP32 for optimizer states and sensitive operations like exponentiation.
- `[00:13:14]` **Frontier low-precision formats**:
  - **FP8** (standardized 2022, supported via NVIDIA Transformer Engine on H100): two variants — `E4M3` (range `[-448, 448]`, higher resolution) and `E5M2` (range `[-57344, 57344]`, wider dynamic range; `lecture_02.py:155`).
  - **NVFP4** (`[00:13:45]`): only `4` bits per value (`16` representable levels between `-6` and `+6`), rescued by **block-wise scaling** where each block shares a scale factor so local ratios vary in 4 bits while blocks span wider dynamic range. Cites **Nemotron-3 Super** ("NeMo-3 Super", `[00:14:38]`) trained in FP4.
  - Student Q&A (`[00:16:09]`): distinguishes post-training 1-bit quantization from training a 1-bit frontier LM from scratch (the latter has not been credibly achieved).
- `[00:17:11]` + `lecture_02.py:164–275`: **CPU vs GPU & PyTorch Storage/Strides/Views**:
  - Tensors default to CPU; move with `.to("cuda:0")` or allocate directly on GPU.
  - Under the hood (`lecture_02.py:205–274`): a tensor is a pointer to flat 1D allocated memory plus `stride` metadata (`4x4` matrix: `stride(0) = 4`, `stride(1) = 1`; element `(1, 2)` maps to flat index `1*4 + 2*1 = 6`).
  - Slicing (`x[0]`, `x[:, 1]`), `.view()`, and `.transpose(1, 0)` create **zero-copy views** sharing storage (`same_storage(x, y)` is True; mutating `x[0][0] = 100` mutates `y[0][0]`).
  - Contiguity trap: `transpose()` produces a non-contiguous view where `.view()` raises `RuntimeError`; calling `.contiguous()` allocates a brand-new copy, costing both memory and compute.

---

## Act 3 · 用 `einops` 命名维度思考张量运算（`00:18:05–00:27:25` + `lecture_02.py:315–393`）

- `[00:18:24]` Motivation: looking at `z = x @ y.transpose(-2, -1)` forces you to guess what `-2` and `-1` mean — easy to bug out. `jaxtyping` (`Float[torch.Tensor, "batch seq heads hidden"]`) helps document shapes (without runtime enforcement), while **`einops`** (inspired by Einstein summation, 1916) embeds named dimensions directly into operations.
- `[00:19:17]` **`einsum`** ("generalized matrix multiplication with good bookkeeping"):
  - 2D example: `seq1 hidden, hidden seq2 -> seq1 seq2` sums out the unmentioned `hidden` axis.
  - 3D batched example (`2 x 3 x 4`): `einsum(x, y, "batch seq1 hidden, batch seq2 hidden -> batch seq1 seq2")` eliminates explicit `.transpose(-2, -1)` completely ("I always get confused by transposes and the fact I don't have to think about transposing makes me happy").
  - `[00:21:59]` Ellipsis `...` broadcasts over any number of leading dimensions (`batch`, `seq`, `heads`, ...): `"... seq1 hidden, ... seq2 hidden -> ... seq1 seq2"`, enabling modular, rank-agnostic code.
- `[00:22:55]` **`reduce`**: replaces `x.sum(dim=-1)` with `reduce(x, "... hidden -> ...", "sum")` (supports `sum`, `mean`, `max`, `min`). Student Q&A (`[00:23:47]`): no extra runtime speedup — it is clean syntactic sugar lowering to the same primitive tensor ops.
- `[00:24:03]` **`rearrange`**: splits a flattened dimension (`total_hidden = 8`) into explicit axes via parentheses — `rearrange(x, "... (heads hidden1) -> ... heads hidden1", heads=2)`, applies `W` (`4 x 4`) with `einsum`, then merges back `"... heads hidden2 -> ... (heads hidden2)"`. Student Q&A (`[00:26:31]`): flattening order (row-major vs column-major) is unambiguously specified by the left-to-right axis order inside parentheses.

---

## Act 4 · FLOPs 账本、MFU、算术强度与 Roofline 天花板（`00:27:26–00:57:05` + `lecture_02.py:394–482`）

- `[00:27:38]` **FLOPs vs FLOP/s**: a FLOP is one basic floating-point addition or multiplication. Pet peeve (`[00:28:03]`): `FLOPs` (lowercase `s`) measures total computation work (GPT-3 ≈ `3.14e23` FLOPs; GPT-4 speculated ≈ `2e25` FLOPs; US Executive Order threshold `1e26` FLOPs, revoked 2025), while `FLOP/s` (often written confusingly as `FLOPS`) measures hardware speed.
- `[00:29:13]` **Spec-sheet footnote trap**: H100 datasheet headline says `1979 TFLOP/s` BF16, but the fine print reveals that's with 2:4 structured sparsity; for dense matmuls, always divide by 2 -> **`989.5 TFLOP/s`** (A100 BF16 dense is `312 TFLOP/s`; FP32 is `67.5` on H100 / `19.5` on A100). Intuition check (`[00:30:10]`): one 8-H100 node running for one week delivers `8 * 7 * 86400 * 989.5e12 ≈ 4.8e21` (~`5e21`) FLOPs.
- `[00:30:54]` **Matmul FLOPs derivation**: `X` (`B x D`) times `W` (`D x K`) performs 1 multiply + 1 add per `(i, j, k)` triple -> **`2 B D K` FLOPs** (ignoring `-1` on additions). Elementwise ops and matrix additions take only `O(m n)` FLOPs, dwarfed by matmuls for large matrices. Rewriting as `2 * B * (D * K)` reveals **`2 * (# tokens) * (# parameters)`** for the forward pass! Student Q&A (`[00:32:59]`): practical matmul optimization focuses on hardware-systems co-design rather than sub-cubic asymptotic algorithms, and hardware executes add/mul (FMA) at essentially the same cost.
- `[00:35:12]` **Timing & MFU (`Model FLOPs Utilization`)**: GPU kernels launch asynchronously, so accurate wall-clock timing requires `torch.cuda.synchronize()` before and after the op (`lecture_02.py:955–974`). `MFU = (actual FLOP/s) / (promised dense FLOP/s)`. MFU `>= 0.5` is strong for modern LLM training; a pure giant matmul can approach `0.8`; `0.1` signals a serious bug.
- `[00:40:27]` **Why is MFU only ~0.5? Hardware Cartoon & Arithmetic Intensity**:
  - Hardware has **HBM** (memory) and **Compute Cores** (accelerators); tensors must travel from HBM to compute and back.
  - H100 dense BF16 compute = `989.5 TFLOP/s`; HBM memory bandwidth = `3.35 TB/s` (spoken `3.3 TB/s`, `[00:41:53]`).
  - Overlap assumption: `T_total = max(T_comm, T_compute)`. `T_comm > T_compute` -> **memory-bound**; `T_compute > T_comm` -> **compute-bound**.
  - **Accelerator intensity (ridge point)** = `(FLOP/s) / (Bytes/s)` = **`295` FLOPs/byte** on H100 (~`300` FLOPs/byte rule of thumb, `[00:46:25]`).
- `[00:42:38]` **Five worked arithmetic-intensity examples (BF16 = 2 bytes)**:
  1. **ReLU (`N = 10^6` vector)**: read `2N` + write `2N` = `4N` bytes, compute `N` comparisons -> `T_comm ≈ 1e-6 s` vs `T_compute ≈ 1e-9 s` (1,000× slower on memory). Intensity = **`0.25`** FLOPs/byte << `295` -> severely memory-bound.
  2. **GELU (`N` vector)**: still `4N` bytes, `~20N` FLOPs -> Intensity = **`5`** FLOPs/byte << `295` -> still memory-bound! Despite 20× more arithmetic than ReLU, runtime is virtually identical (`[00:49:30]`).
  3. **Dot product (`x · w`, len `N`)**: `~4N` bytes, `2N - 1` FLOPs -> Intensity ≈ **`0.5`** FLOPs/byte -> memory-bound.
  4. **Matrix-vector product (`N` by `N x N`)**: `~2N^2` bytes, `2N^2` FLOPs -> Intensity ≈ **`1.0`** FLOPs/byte -> memory-bound. Foreshadowing (`[00:53:26]`): autoregressive **LLM inference** generates one token at a time, reducing linear layers to matrix-vector products -> fundamentally memory-bound!
  5. **Matrix-matrix product (`N x N` by `N x N`, e.g. `N = 1024`)**: read `2N^2 + 2N^2`, write `2N^2` = `6N^2` bytes; compute `2N^3` FLOPs -> Intensity = **`N / 3`** (`341 > 295` at `N = 1024`; `[00:51:52]` "340, woohoo!") -> **compute-bound**! Explains why training needs large matrices and large batch sizes.
- `[00:55:51]` **Roofline Plot**: X-axis = arithmetic intensity, Y-axis = realized FLOP/s. Sloped bandwidth ramp on the left meets the flat peak-compute ceiling at `295` FLOPs/byte.

---

## Act 5 · 反向传播与 `6 N D` 公式推导（`00:57:10–01:06:45` + `lecture_02.py:483–577`）

- `[00:57:36]` Running deep network example: input `B x D`, `L` layers of `D x D` matmul + ReLU -> `P = L * D^2` parameters.
- `[00:59:15]` Autograd refresher: `x = [1, 2, 3]`, `w = [1, 1, 1]` (`requires_grad=True`), `pred_y = x @ w = 6`, `loss = 0.5 * (pred_y - 5)^2 = 0.5`, `loss.backward()` sets `w.grad = [1, 2, 3]` (non-leaf gradients remain `None` unless `retain_grad()` is called).
- `[01:00:08]` **Deriving backward FLOPs via `einsum`**:
  - Two-layer chain `x --W1--> h1 --W2--> h2 -> loss`. Forward layer 2: `h2 = einsum(h1, W2, "batch in, in out -> batch out")` = **`2 B D_in D_out`** FLOPs.
  - Backward at layer 2 requires **two** full matmuls by the chain rule:
    1. **Input/activation gradient (backward message)**: `h1.grad = einsum(h2.grad, W2, "batch out, in out -> batch in")` (contracting `out`) -> **`2 B D_in D_out`** FLOPs. No transpose confusion with `einsum`!
    2. **Parameter gradient**: `W2.grad = einsum(h2.grad, h1, "batch out, batch in -> in out")` (contracting `batch`) -> **`2 B D_in D_out`** FLOPs.
  - Both sweep the exact same `(B, D_in, D_out)` index volume -> backward pass costs **twice** the forward pass (`4 N D`).
- `[01:05:48]` **Grand total**: Forward (`2 N D`) + Backward (`4 N D`) = **`6 N D`** FLOPs per training step! Caveat (`[01:06:32]`): holds as a first-order approximation for Transformers until context length grows so large that quadratic $O(S^2)$ attention adds non-negligible FLOPs.

---

## Act 6 · 优化器、完整显存账本与降显存双术（`01:06:48–01:17:18` + `lecture_02.py:578–918`）

- `lecture_02.py:578–606`: **Initialization & scale stability**: unscaled `randn(16384, 32)` blows up output standard deviation by `sqrt(16384) = 128`; dividing by `1 / sqrt(input_dim)` (Xavier scaling) keeps outputs O(1), and `trunc_normal_` in `[-3, 3]` eliminates rare outlier spikes.
- `lecture_02.py:674–740 & 876–894`: **Training-loop systems hygiene**:
  - `np.memmap` lazily maps multi-terabyte token arrays (e.g., LLaMA's `2.8 TB`) without loading all data into RAM; `pin_memory()` + `.to(device, non_blocking=True)` overlaps CPU batch loading with GPU compute.
  - Seed all three RNGs (`torch`, `numpy`, `random`) for deterministic debugging; checkpoint both `model.state_dict()` AND `optimizer.state_dict()` to survive inevitable long-run crashes.
- `[01:06:48]` **Optimizers & Optimizer State Memory**:
  - Lineage: SGD -> Momentum (1st moment) -> AdaGrad (2011, accumulated squared gradients $g^2$) -> RMSProp (EMA of $g^2$) -> AdamW (1st + 2nd moments).
  - Complete HBM memory ledger (`[01:09:25]`):
    1. **Parameters**: `2 bytes * P` (BF16)
    2. **Gradients**: `2 bytes * P` (BF16)
    3. **Optimizer states**: stored in **FP32 (`4` bytes each)** because squaring and averaging tiny updates in BF16 is numerically unstable! AdaGrad = `4 * P` bytes; **AdamW = `8 * P` bytes** (4B 1st moment + 4B 2nd moment). Total non-activation memory = **`2 + 2 + 4 + 4 = 12 bytes/param`** (or `16 bytes/param` with an extra FP32 master weight copy).
    4. **Activations**: `2 * B * D * L` bytes (scaling linearly with batch size `B` and layer depth `L`).
  - Insight (`[01:10:56]`): optimizer state dominates HBM *capacity* (limiting max model size), though it is not the compute-speed bottleneck.
- `[01:12:09]` **Memory-Reduction Weapon 1 — Gradient Accumulation**:
  - Large batch sizes stabilize training (up to the critical batch size) and keep matmuls compute-bound, but activation memory scales linearly with `B`.
  - Fix: split into micro-batches, accumulate `.grad` without zeroing, and step + `zero_grad()` every `batch_size / micro_batch_size` micro-steps.
- `[01:13:19]` **Memory-Reduction Weapon 2 — Activation Checkpointing (Rematerialization)**:
  - Unlike inference (only needs current layer's activation), training stores every layer's pre- and post-activation tensors (`B * D * 2 * L`).
  - `torch.utils.checkpoint` drops intermediate activations in forward and recomputes them from saved checkpoints during backward. Dropping pre-ReLU inside each block immediately halves activation memory.
  - Asymptotic spectrum (`[01:15:33]`): store all `L` layers -> `O(L)` memory, `O(L)` compute; store `0` layers -> `O(1)` memory, `O(L^2)` compute; **sweet spot**: checkpoint every `sqrt(L)` layers -> **`O(sqrt(L))` memory** with **`O(sqrt(L))` recomputation** overhead!
- `[01:16:15]` **Lecture Summary**: everything operates on tensors; adopt `einops`; `6 N D` demystified; arithmetic intensity & roofline separate compute-bound matmuls from memory-bound ops; gradient accumulation & activation checkpointing free memory so you can run larger batches. Next week: Tatsu covers Transformer architectures.
