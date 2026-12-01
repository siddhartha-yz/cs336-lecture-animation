# 资料来源与事实核对 · L02 全片

## 一手实录与官方代码
1. **Stanford CS336 *Language Modeling from Scratch* · Lecture 2**（Percy Liang）
   - Spring 2026 课堂原录视频：https://www.youtube.com/watch?v=kuYAsz7zspQ （完整英文字幕已存档 `local/transcripts/l02/cs336-l02-2026.en.txt`）
   - 官方教学代码：`lecture_02.py`（https://github.com/stanford-cs336/spring2025-lectures/blob/main/lecture_02.py ，已存档 `local/transcripts/l02/lecture_02.py`）

## 关键数字与公式逐项核对
1. **开场估算 1（70B / 15T / 1024 H100）**：
   - `total_flops = 6 × 70×10^9 × 15×10^12 = 6.3×10^24` FLOPs
   - H100 bf16 dense 标称算力：`1979 / 2 = 989.5 TFLOP/s`（1979 为 2:4 稀疏口径）
   - 1024 张 H100 按 `MFU = 0.5` 每天产出：`989.5e12 × 0.5 × 1024 × 86400 = 4.377×10^22` FLOPs/天
   - `days = 6.3e24 / 4.377e22 = 143.92 ≈ 144` 天
2. **开场估算 2（8 × 80 GB H100 + AdamW）**：
   - 总显存 `8 × 80 GB = 640 GB`
   - 朴素 fp32 AdamW：`4 (params) + 4 (grads) + 4 (m) + 4 (v) = 16 bytes/param`
   - 静态上限：`640 GB / 16 B = 40B` 参数（尚未计入激活值）
   - 混合精度（bf16 + fp32 master）：`2 (bf16 param) + 2 (bf16 grad) + 4 (fp32 master) + 4 (m) + 4 (v) = 16 bytes/param`（静态显存不变，但算力翻倍、激活减半）
3. **浮点格式位宽**：
   - `float32`：1 符号 + 8 指数 + 23 尾数 = 4 B；GPT-3 FFN 单矩阵 `(49152 × 12288)` 占 `2,304 MiB ≈ 2.3 GB`
   - `float16`：1 符号 + 5 指数 + 10 尾数 = 2 B；`1e-8` 下溢归零（最小正正规数 `~6.1e-5`，最小次正规数 `~5.96e-8`）
   - `bfloat16`：1 符号 + 8 指数 + 7 尾数 = 2 B；动态范围与 `float32` 一致，`1e-8 != 0`
   - `FP8`：H100 支持 `E4M3`（`[-448, 448]`）与 `E5M2`（`[-57344, 57344]`）；Blackwell 引入 4-bit `NVFP4`
4. **张量步长**：`4×4` 矩阵 `stride = (4, 1)`，`(r, c)` 在一维存储偏移为 `r×4 + c×1`（如 `(1, 2) → 6`）；切片、`view`、`transpose` 零拷贝共享底层内存。
5. **矩阵乘与反传算力**：
   - `X (B×D) @ W (D×K)`：`2 B D K` FLOPs（前向 `2 N D`）
   - 反向传播：`dW = H1^T @ dH2`（`2 B D K`）+ `dH1 = dH2 @ W2^T`（`2 B D K`）= `4 N D`
   - 完整一步训练：`2ND + 4ND = 6ND` FLOPs；GPT-3 训练 `3.14×10^23` FLOPs，GPT-4 约 `2×10^25` FLOPs；A100 峰值 `312 TFLOP/s`。
