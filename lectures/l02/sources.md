# 资料来源与事实核对 · L02 完整原课 44 分钟正片版（矩阵开跑前：PyTorch、einops 与资源账本）

## 一手视频与官方源码
- **Stanford CS336 Spring 2026 Lecture 2 (Percy Liang, *PyTorch & Resource Accounting*)**: https://www.youtube.com/watch?v=kuYAsz7zspQ (`local/transcripts/l02/cs336-l02-2026.en.txt`, `00:00:05–01:17:18`)
- **Stanford CS336 Official Executable Lecture `lecture_02.py`**: https://github.com/stanford-cs336/spring2025-lectures/blob/main/lecture_02.py (`local/transcripts/l02/lecture_02.py`, lines `1–988`)
- **CS336 Assignment 1 (*Basics* — Transformer Implementation & Resource Accounting)**: https://github.com/stanford-cs336/assignment1-basics

---

## Act 1 · 餐巾纸算账哲学：Marin 实证与两道封底大题 · Napkin Math: Marin Validation & Two Frontier Riddles

- **Stanford Marin Live Scaling Forecast (`ΔL ≤ 0.05`)**: Verified in `cs336-l02-2026.en.txt` `[00:00:09–00:00:55]`: smaller isoFLOP runs fit a compute-optimal scaling law whose out-of-sample forecast matched the completed Marin run's validation loss within `0.05`, with an extrapolation curve plotted out toward GPT-5 loss levels.
- **Riddle 1 — `70B × 15T` Training Duration on `1,024 H100s`**: Verified in `lecture_02.py` L71–76 and `cs336-l02-2026.en.txt` `[00:02:04–00:02:49]`:
  - Total training compute: $C = 6 \times 70\times 10^9 \times 15\times 10^{12} = 6.30 \times 10^{24}\text{ FLOPs}$.
  - H100 dense BF16 peak: `1979e12 / 2 = 989.5e12 FLOP/s` (`989.5 TFLOP/s`, halving the `1,979 TFLOP/s` 2:4 sparse Tensor Core datasheet figure).
  - Cluster daily output at `MFU = 0.5`: $1024 \times 989.5\times 10^{12} \times 0.5 \times 86400 = 4.37723 \times 10^{22}\text{ FLOPs/day}$.
  - Exact elapsed days: $6.30\times 10^{24} / 4.37723\times 10^{22} = 143.9266\text{ days} \approx 144\text{ days}$ (spoken rounded integer `143` days at `[00:02:46]`, ~5 months).
- **Riddle 2 — Naive `AdamW` Parameter Ceiling on `8 × 80 GB H100s`**: Verified in `cs336-l02-2026.en.txt` `[00:02:50–00:03:49]` and `lecture_02.py` L78–85:
  - Total node HBM: $8 \times 80\text{ GB} = 640\text{ GB}$ (`6.40e11` bytes).
  - Spring 2026 classroom mixed-precision ledger (`2B` BF16 params + `2B` BF16 grads + `4B` FP32 `m` + `4B` FP32 `v` = `12 B/param`): $640\text{ GB} / 12 = 53.33\text{B} \approx 53.3\text{B}$ parameters.
  - `lecture_02.py` L80–82 ledger (naive full FP32 `4+4+4+4` or ZeRO-style mixed precision retaining a `4B` FP32 master weight copy `2+2+4+4+4`, citing Rajbhandari et al., 2019, *ZeRO*): $640\text{ GB} / 16 = 40\text{B}$ parameters; both omit dynamic `O(B · S · D · L)` activations (`Caveat 2`).
- **Course References & Three-Tier Framework**: Verified in `lecture_02.py` L29–41 and `[00:03:53–00:04:43]`, linking John Thickstun's *Transformer Mathematical Description*, Jay Alammar's *Illustrated Transformer* / *Illustrated GPT-2*, and CS336's Mechanics / Mindset / Intuitions framework.

## Act 2 · 浮点表示与低精度演化：从 FP32 到 NVFP4 · Floating-Point Physics: FP32 to NVFP4

- **DeepSeek 3.2 Checkpoint & Zero-Waste Allocation**: DeepSeek 3.2 tensor table inspection verified at `[00:05:06–00:05:18]`; `torch.empty(4, 8)` + in-place `nn.init.trunc_normal_(x, mean=0, std=1, a=-2, b=2)` verified at `lecture_02.py` L98–102.
- **Byte Accounting (`128B` vs GPT-3 `2.3 GB` FFN Weight)**: Verified at `lecture_02.py` L116–124 & L921–922 and `[00:07:15–00:08:00]`: `torch.zeros(4, 8)` defaults to `float32` (`4 bytes`), consuming $32 \times 4 = 128\text{ bytes}$; a single GPT-3 feedforward projection `torch.empty(12288 * 4, 12288)` in `float32` consumes $49152 \times 12288 \times 4 = 2,415,919,104\text{ bytes} = 2,304\text{ MiB} \approx 2.3\text{ GiB}$ (`2.42 GB` decimal).
- **IEEE-754 `FP32`, `FP16` Underflow, and Google Brain `BF16`**: Verified at `lecture_02.py` L107–150 and `[00:06:08–00:10:52]`:
  - `float32`: `1` sign + `8` exponent + `23` mantissa (`4B`, max $\approx 3.40 \times 10^{38}$).
  - `float16`: `1` sign + `5` exponent + `10` mantissa (`2B`, max `65,504`, min positive subnormal $\approx 5.96\times 10^{-8}$); `torch.tensor([1e-8], dtype=torch.float16)` evaluates to exact `0.0` (`assert x == 0`).
  - `bfloat16` (Google Brain, 2018): `1` sign + `8` exponent + `7` mantissa (`2B`); preserves `float32`'s 8-bit exponent range (`torch.tensor([1e-8], dtype=torch.bfloat16) != 0`).
- **FP8 (`E4M3` / `E5M2`), `NVFP4` Microscaling (`Nemotron-3 Super`), & 1-Bit Q&A**:
  - `FP8` (Micikevicius et al., 2022, `arXiv:2209.05433`; Peng et al., 2023, `arXiv:2310.18313`; `lecture_02.py` L151–156, L915–917): `E4M3` spans `[-448, 448]` for forward activations/weights; `E5M2` spans `[-57344, 57344]` for gradients with NVIDIA Transformer Engine scaling factors.
  - `NVFP4` (`[00:13:45–00:16:08]`): 4-bit E2M1 (`16` signed bit patterns `±0, ±0.5, ±1, ±1.5, ±2, ±3, ±4, ±6` inside `[-6, 6]`) paired with block-wise microscaling factors; Percy cites NVIDIA's **Nemotron-3 Super** (`[00:14:38]`) pretrained in FP4, and contrasts post-training 1-bit quantization against unsolved 1-bit from-scratch frontier pretraining (`[00:16:09–00:16:59]`).

## Act 3 · 张量底层解剖：存储、步长、零拷贝视图与设备拓扑 · Under the Hood of Tensors: Storage, Strides & Devices

- **1D Storage, Stride Formula & Zero-Copy Aliasing**: Verified in `lecture_02.py` L205–259 & L951–953: on `4 × 4` float32 tensor `x`, `x.stride(0) == 4` and `x.stride(1) == 1`, mapping `(r=1, c=2)` to `1 * 4 + 2 * 1 = 6`. On `2 × 3` tensor `x`, `x[0]`, `x[:, 1]`, `x.view(3, 2)`, and `x.transpose(1, 0)` satisfy `x.untyped_storage().data_ptr() == y.untyped_storage().data_ptr()`, and mutating `x[0][0] = 100` mutates `y[0][0] == 100`.
- **Non-Contiguous `RuntimeError` & `.contiguous()` Allocation**: Verified in `lecture_02.py` L260–274: `y = x.transpose(1, 0)` has strides `(1, 3)` (`not y.is_contiguous()`), causing `y.view(2, 3)` to raise `RuntimeError: view size is not compatible with input tensor's size and stride`; calling `y.contiguous()` allocates a separate storage buffer (`not same_storage(x, y)`).
- **Elementwise Ops, `triu` Mask & Batched `@`**: Verified in `lecture_02.py` L276–313: `[1, 4, 9].rsqrt() == [1, 1/2, 1/3]`; `torch.ones(3, 3).triu()` zeroes lower-triangular entries for causal masking; `torch.ones(4, 8, 16, 32) @ torch.ones(32, 2)` yields `torch.Size([4, 8, 16, 2])`.
- **CPU/GPU Allocation & `pin_memory` + `non_blocking` DMA**: Verified in `lecture_02.py` L164–192 & L683–699 (citing NVIDIA CUDA Data Transfer Guide): two `32 × 32` FP32 tensors on `cuda:0` allocate $2 \times 32 \times 32 \times 4 = 8,192\text{ bytes}$; `x.pin_memory()` locks pageable host RAM so `x.to(device, non_blocking=True)` streams asynchronously over PCIe via DMA while CPU and GPU overlap.

## Act 4 · 告别维度灾难：`jaxtyping` 与 `einops` 张量代数 · Readable Tensor Algebra: jaxtyping & einops

- **`jaxtyping` Shape Signatures**: Verified in `lecture_02.py` L336–345: `x: Float[torch.Tensor, "batch seq heads hidden"] = torch.ones(2, 2, 1, 3)` provides zero-overhead static documentation unless paired with a runtime type-checker.
- **Einstein Summation & `einops.einsum` / `...` Broadcasting**: Verified in `lecture_02.py` L318–321 & L347–363 (Einstein, 1916; Rogozhnikov, 2022, *Einops*) and `[00:19:17–00:22:48]`: `einsum(x, y, "batch seq1 hidden, batch seq2 hidden -> batch seq1 seq2")` contracts `hidden` on `(2, 3, 4)` inputs without `.transpose(-2, -1)`, and `"... seq1 hidden, ... seq2 hidden -> ... seq1 seq2"` broadcasts over arbitrary leading dimensions.
- **`einops.reduce` & `einops.rearrange` Multi-Head Pipeline**: Verified in `lecture_02.py` L365–392 and `[00:22:55–00:26:55]`: `reduce(x, "... hidden -> ...", "sum")` generalizes `sum/mean/max/min`; `rearrange(x, "... (heads hidden1) -> ... heads hidden1", heads=2)` splits `(2, 3, 8)` into `(2, 3, 2, 4)`, transforms via `4 × 4` `einsum`, and merges back via `"... heads hidden2 -> ... (heads hidden2)"`. Left-to-right ordering inside parentheses uniquely specifies row-major layout (`[00:26:31]`), and pattern compilation lowers directly to native PyTorch ops with zero GPU kernel slowdown (`[00:23:47]`).

## Act 5 · 算力账本与屋顶线模型：FLOPs、MFU 与算术强度 · Compute Accounting & The Roofline Model

- **Historical Compute Landmarks & GPU Specs**: Verified in `lecture_02.py` L399–416 & L925–949 and `[00:27:38–00:30:35]`: GPT-3 (`3.14e23` FLOPs, Lambda Labs 2020), GPT-4 (`~2e25` FLOPs), former US EO reporting threshold (`1e26` FLOPs, revoked 2025), 8 × H100s for 1 week ($8 \times 604800 \times 989.5\times 10^{12} = 4.788\times 10^{21}\text{ FLOPs}$); A100 (`19.5` FP32 / `312 TFLOP/s` BF16) vs H100 (`67.5` FP32 / `989.5 TFLOP/s` dense BF16, `3.35 TB/s` HBM SXM datasheet).
- **Matmul `2BDK` Rule, CUDA Synchronization & MFU**: Verified in `lecture_02.py` L417–481 & L955–975 and `[00:30:54–00:39:12]`: `(B × D) @ (D × K)` executes `2 B D K = 2 × tokens × params` FLOPs (`1` mul + `1` add per triple); `time_matmul` places `torch.cuda.synchronize()` both before and after `a @ b` over `5` trials; `MFU = actual / promised` (`>= 0.5` strong for LLM training, `~0.8` pure giant matmul, `0.1` bug).
- **H100 Roofline Ridge Point & 5-Operator BF16 Arithmetic Intensity Showdown**: Verified in `cs336-l02-2026.en.txt` `[00:40:27–00:57:05]`:
  - H100 BF16 Ridge Point: $989.5\times 10^{12} / 3.35\times 10^{12} = 295.37 \approx 295\text{ FLOPs/byte}$ (~`300`).
  - `ReLU` (`N = 10^6`, BF16 `2B`): $4N = 4\text{ MB}$ moved ($T_{\text{comm}} \approx 1.19\,\mu\text{s}$) vs $N = 10^6$ ops ($T_{\text{comp}} \approx 1.01\,\text{ns}$, ~`1,000×` gap), $\text{AI} = 0.25 \ll 295$.
  - `GELU`: $4N$ bytes moved vs $\sim 20N$ FLOPs, $\text{AI} = 5 \ll 295$ — identical $\sim 1.19\,\mu\text{s}$ wall-clock runtime to `ReLU`.
  - Vector dot product: $\sim 4N$ bytes vs $2N - 1$ FLOPs, $\text{AI} \approx 0.5$.
  - Matrix-vector product: $2N^2 + 4N$ bytes vs $2N^2$ FLOPs, $\text{AI} \approx 1.0$ (explaining memory-bound single-token autoregressive decoding).
  - Matrix-matrix product (`N × N`): $6N^2$ bytes vs $2N^3$ FLOPs, $\text{AI} = N / 3$; crosses `295` at $N = 886$ and hits $\text{AI} = 1024 / 3 = 341.3 > 295$ at $N = 1024$ (compute-bound!).

## Act 6 · 自动微分、`6ND` 严格证明与训练稳定性工程 · Autograd, Exact 6ND Proof & Training Infrastructure

- **Dynamic Autograd & Exact `6ND` Chain-Rule Proof**: Verified in `lecture_02.py` L483–576 (citing Dzmitry Bahdanau, *The FLOPs Calculus of Language Model Training*) and `[00:59:15–01:06:45]`:
  - Toy regression `x = [1., 2, 3]`, `w = [1., 1, 1]`, `loss = 0.5 * (x @ w - 5)^2 = 0.5` sets leaf `w.grad == [1, 2, 3]` while non-leaf `.grad` stays `None`.
  - Layer 2 forward `h2 = h1 @ W2` (`2 B D_in D_out` FLOPs) + backward input gradient `h1.grad = einsum(h2.grad, W2, "batch out, in out -> batch in")` (`2 B D_in D_out`) + backward weight gradient `W2.grad = einsum(h2.grad, h1, "batch out, batch in -> in out")` (`2 B D_in D_out`) = exact **`6ND`** (`2ND` forward + `4ND` backward), plus `O(B L S^2 d)` quadratic self-attention correction at long context `S`.
- **Custom `nn.Module` (`Cruncher`), `128×` Variance Blowup & Xavier Init**: Verified in `lecture_02.py` L578–672: `Cruncher(dim=64, num_layers=2)` totals $64^2 + 64^2 + 64 = 8,256$ parameters; at `input_dim = 16,384`, unscaled `randn` inflates output standard deviation by $\sqrt{16384} = 128\times$ per layer, cured by Xavier scaling `1 / np.sqrt(input_dim)` (Glorot & Bengio, 2010) and `nn.init.trunc_normal_(..., a=-3, b=3)`.
- **`2.8 TB` `np.memmap`, Triple RNG Seeding & State-Dict Checkpointing**: Verified in `lecture_02.py` L674–740 & L838–895: LLaMA pretraining token array (`2.8 TB`) streamed lazily via `np.memmap("data.npy", dtype=np.int32)`; `torch.manual_seed`, `np.random.seed`, and `random.seed` locked together; `torch.save({"model": model.state_dict(), "optimizer": optimizer.state_dict()})` preserves both weights and optimizer moments across crashes.

## Act 7 · 优化器状态、混合精度与显存瘦身双绝招 · Optimizers, Mixed Precision & Memory Surgery

- **`AdaGrad` Implementation, `AdamW` FP32 Moments & 4-Part HBM Ledger**: Verified in `lecture_02.py` L742–836 & L896–918 (Duchi, Hazan & Singer, 2011; Micikevicius et al., 2017; Loshchilov & Hutter, 2019) and `[01:06:48–01:12:04]`:
  - `AdaGrad` accumulates `g2 += torch.square(grad)` inside `self.state[p]` (`4B/param`), while `AdamW` maintains FP32 `m` and `v` (`8B/param`) so tiny squared updates ($\sim 10^{-8}$) never vanish under BF16 7-bit mantissa swamping.
  - Complete 4-part HBM ledger: `2P` (BF16 params) + `2P` (BF16 grads) + `8P` (FP32 `m, v`, `+4P` optional FP32 master weights) + dynamic activations `O(B · S · D · L)` (storing both pre-ReLU and post-ReLU `4 B D L` bytes in the lecture MLP; full Transformer equations referenced via EleutherAI / `erees.dev/transformer-memory` & `adamcasson.com/posts/transformer-flops` at L834–835).
- **Gradient Accumulation & `√L` Activation Checkpointing (Rematerialization)**: Verified in `cs336-l02-2026.en.txt` `[01:12:09–01:17:18]` (and Chen et al., 2016, *Training Deep Nets with Sublinear Memory Cost*):
  - Gradient accumulation splits macro-batch `B` into `K = B / b` micro-batches, accumulating `.grad` in place before `optimizer.step()` and `optimizer.zero_grad(set_to_none=True)` to divide peak activation HBM by `K`.
  - Wrapping blocks in `torch.utils.checkpoint` drops internal pre-activation intermediates (saving `50%+` activation HBM for `1` extra forward pass: $6ND \to 8ND$, `+33%` FLOPs); across full depth `L`, checkpointing every $\sqrt{L}$ layers avoids the save-none $O(L^2)$ recomputation blowup, achieving **`O(√L)` activation memory** with **`+1` forward pass (`O(L)` total extra layer evaluations)** before handing off to Tatsu Hashimoto's Lecture 3 on Architectures.
