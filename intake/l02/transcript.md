# 真实课堂原录底稿 · L02 全片（矩阵开跑前：精度、算力与显存账本）

> **主实录来源**：Stanford CS336 *Language Modeling from Scratch* · Lecture 2（Percy Liang，Spring 2026 完整课堂原录：https://www.youtube.com/watch?v=kuYAsz7zspQ ），本地完整英文字幕：`local/transcripts/l02/cs336-l02-2026.en.txt`。
> **官方代码与算例核对**：Stanford CS336 `lecture_02.py`（https://github.com/stanford-cs336/spring2025-lectures/blob/main/lecture_02.py ），本地镜像：`local/transcripts/l02/lecture_02.py`。

## Act 1 · 开场估算、浮点精度与张量内存步长（`00:01:05–00:22:00` + `lecture_02.py` L68–260）

- `[00:01:13]` today I want to talk about resource accounting, which is going to be more on the systems side of things.
- `[00:02:06]` How long would it take to train a 70 billion parameter model on 15 trillion tokens on 1024 H100s? (`6 * 70e9 * 15e12` FLOPs, H100 `989.5 TFLOP/s` dense bf16, `MFU = 0.5` → `~144 days`).
- `[00:02:54]` What's the largest model you can train on 8 H100s using AdamW? (`8 * 80 GB = 640 GB`, `16 bytes/param` → `40B` parameters before activations).
- `[00:06:05]` `float32` (1 sign + 8 exponent + 23 mantissa = 4 bytes) is the scientific baseline; a single GPT-3 FFN weight matrix `(49152 x 12288)` eats `2.3 GB` (`2304 MiB`).
- `[00:08:51]` `float16` (1 + 5 + 10 = 2 bytes) halves memory, but `1e-8` underflows straight to `0` due to 5 exponent bits, causing training instability.
- `[00:09:55]` `bfloat16` (1 + 8 + 7 = 2 bytes, Google Brain 2018) keeps float32's full 8-bit dynamic range (`1e-8 != 0`) while trading away mantissa resolution.
- `[00:13:14]` `FP8` (H100 `E4M3` `[-448, 448]` and `E5M2` `[-57344, 57344]`) and `[00:13:48]` Nvidia `NVFP4` (4 bits per value).
- `lecture_02.py` `L205–260`: PyTorch tensors are pointers into flat 1D storage plus shape/strides (`4x4` has `stride=(4,1)`, `idx = r*4 + c*1`); slicing, `view`, and `transpose` share the same storage with zero copies until non-contiguous views force `.contiguous()`.

## Act 2 · 算力账本：FLOPs、`2 B D K` 与 `6 N D`（`00:27:26–00:36:30` & `00:59:40–01:04:30`）

- `[00:27:26]` FLOPs (total floating-point operations: GPT-3 `3.14e23`, GPT-4 `~2e25`) vs FLOP/s (hardware throughput: A100 `312 TFLOP/s`, H100 `1979/2 = 989.5 TFLOP/s` dense bf16).
- `[00:34:00]` Matrix multiply `X (B x D) @ W (D x K)` costs `2 B D K` FLOPs (1 multiply + 1 add per `(i, j, k)` triple), dwarfing `O(B D)` elementwise ops. Reinterpreting `B` as tokens and `D K` as parameters yields forward FLOPs `2 N D`.
- `[00:59:40]` Backward pass through `X -> H1 = X @ W1 -> H2 = H1 @ W2 -> Loss` requires TWO matmuls per weight layer: `dW2 = H1^T @ dH2` (`2 B D K`) and `dH1 = dH2 @ W2^T` (`2 B D K`) → backward costs `4 N D`, total step = `2ND + 4ND = 6ND`.

## Act 3 · 硬件现实：MFU 与显存带宽墙（`00:40:51–00:56:00`）

- `[00:40:51]` Hardware cartoon: compute cores vs HBM across a finite bandwidth bus.
- `[00:45:36]` Arithmetic intensity decides whether an op is memory-bound (elementwise, tiny batches) or compute-bound (large matmuls with high byte reuse).
- `[00:54:11]` Model FLOPs Utilization (`MFU = actual FLOP/s / promised FLOP/s`), with `>= 0.5` considered strong in practice; switching matmuls to `bfloat16` unlocks Tensor Core throughput and halves memory traffic.

## Act 4 · 训练显存四本账、混合精度与激活重算（`01:07:48–01:15:30` + `lecture_02.py` L78–85, L808–917）

- `lecture_02.py` `L808–825`: Four memory buckets during training: Parameters, Gradients, Optimizer states, and Activations.
- `[01:07:48]` AdamW in `fp32` stores `4 + 4 + 4 + 4 = 16 bytes/param` (weights, gradients, first moment `m`, second moment `v`).
- `[00:12:36]` & `lecture_02.py` `L82, L896`: Mixed precision (`bf16` params/grads + `fp32` master weights + `fp32` `m, v` = `2 + 2 + 4 + 8 = 16 bytes/param`) keeps static parameter memory the same, but doubles compute speed and halves activation memory without `fp16` instability.
- `[01:13:21]` Activation checkpointing (rematerialization): discard intermediate activations during forward and recompute during backward, trading ~33% extra FLOPs to slash activation memory.
- Closing loop back to the two opening napkin-math questions (`~144 days` for 70B/15T/1024 H100s; `40B` static ceiling on 8×80 GB H100s).
