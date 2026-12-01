# 资料来源与事实核对 · L02 全片（矩阵开跑前：PyTorch、einops 与资源账本）

## 一手课堂实录与官方代码
1. **Stanford CS336 · Lecture 2: PyTorch, Resource Accounting（Spring 2026，Percy Liang）**
   - 官方课程录像：https://www.youtube.com/watch?v=kuYAsz7zspQ
   - 本地逐字英文字幕：`local/transcripts/l02/cs336-l02-2026.en.txt`（全长 `00:00:05–01:17:18`）
2. **Stanford CS336 官方讲义代码 `lecture_02.py`**
   - 本地文件：`local/transcripts/l02/lecture_02.py`
   - 公开仓库参考：https://github.com/stanford-cs336/lectures
3. **课程内直接引用的技术文档、论文与博客**
   - NVIDIA A100 Tensor Core GPU Datasheet：https://www.nvidia.com/content/dam/en-zz/Solutions/Data-Center/a100/pdf/nvidia-a100-datasheet-us-nvidia-1758950-r4-web.pdf
   - NVIDIA H100 Tensor Core GPU Datasheet：https://resources.nvidia.com/en-us-tensor-core/nvidia-tensor-core-gpu-datasheet
   - NVIDIA Transformer Engine FP8 Primer：https://docs.nvidia.com/deeplearning/transformer-engine/user-guide/examples/fp8_primer.html
   - FP8 Formats for Deep Learning (Micikevicius et al., 2022)：https://arxiv.org/pdf/2209.05433.pdf
   - Mixed Precision Training (Micikevicius et al., 2017)：https://arxiv.org/pdf/1710.03740.pdf
   - PyTorch Tensors / Strides / AMP 文档：https://pytorch.org/docs/stable/tensors.html 、https://pytorch.org/docs/stable/amp.html
   - Einops Basics Tutorial：https://einops.rocks/1-einops-basics/
   - Glorot & Bengio (2010), *Understanding the difficulty of training deep feedforward neural networks* (Xavier Init)：https://proceedings.mlr.press/v9/glorot10a/glorot10a.pdf
   - Duchi, Hazan & Singer (2011), *Adaptive Subgradient Methods (AdaGrad)*：https://www.jmlr.org/papers/volume12/duchi11a/duchi11a.pdf
   - Rajbhandari et al. (2019), *ZeRO: Memory Optimizations Toward Training Trillion Parameter Models*
   - Dzmitry Bahdanau, *The FLOPs Calculus of Language Model Training*：https://medium.com/@dzmitrybahdanau/the-flops-calculus-of-language-model-training-3b19c1f025e4
   - Lambda Labs, *Demystifying GPT-3*：https://lambdalabs.com/blog/demystifying-gpt-3
   - NVIDIA Blog, *How to Optimize Data Transfers in CUDA C/C++*（Pinned Memory）：https://developer.nvidia.com/blog/how-optimize-data-transfers-cuda-cc/

---

## 全部公式、基准数据与算例逐项核对

### 1. 开场餐巾纸算账（Act 1）
- **Marin scaling law 实测**（`[00:00:09]`）：基于多组小模型 isoFLOPs 曲线拟合缩放律，大模型实跑 loss 落在预测值 `0.05` 误差内。
- **问题 1（70B 模型 × 15T tokens × 1,024 张 H100 训练时长）**：
  - 总计算量：$\text{FLOPs} = 6 \times 70 \times 10^9 \times 15 \times 10^{12} = 6.30 \times 10^{24}\text{ FLOPs}$。
  - 单卡 H100 稠密 BF16 峰值：`1979e12 / 2 = 989.5e12 FLOP/s`（`989.5 TFLOP/s`）。
  - 集群日有效算力（`MFU = 0.5`）：`989.5e12 × 0.5 × 1024 × 86400 = 4.37723e22 FLOPs/day`。
  - 训练天数：`6.30e24 / 4.37723e22 = 143.93` 天（课堂口播 `[00:02:46]` 为 `143` 天，即约 `144` 天 / 近五个月）。
- **问题 2（8 张 H100 用 AdamW 可训练的最大参数量）**：
  - 总 HBM：`8 × 80 GB = 640 GB`。
  - 2026 课堂口径（`[00:03:13]`）：BF16 参数 `2B` + BF16 梯度 `2B` + FP32 AdamW 一/二阶矩 `4B + 4B` = **`12` 字节/参数** → `640 GB / 12 B ≈ 53.3B`（口播约 `53 billion`）。
  - `lecture_02.py:80–82` 补充口径：全 FP32（`4+4+4+4`）或含 FP32 主权重副本的混合精度（`2+2+4+4+4`）为 **`16` 字节/参数** → `640 GB / 16 B = 40B`。
  - 共同前提：均尚未计入随 batch size 和序列长度增长的激活值显存。

### 2. 浮点精度与张量内存（Act 2）
- **FP32（单精度）**：`32 bits` = `1` 符号 + `8` 指数 + `23` 尾数 = `4 bytes`。`torch.zeros(4, 8)` 占 `32 × 4 = 128 bytes`。
- **GPT-3 单块 FFN 权重矩阵**（`lecture_02.py:123`、`[00:07:53]`）：`(12288 × 4) × 12288 = 603,979,776` 个 FP32 元素 × `4 bytes` = `2,415,919,104 bytes` = `2,304 MiB` ≈ `2.3 GB`。
- **FP16（半精度）**：`16 bits` = `1` 符号 + `5` 指数 + `10` 尾数 = `2 bytes`。`torch.tensor([1e-8], dtype=torch.float16)` 下溢为 `0`（最小正规数约 `6.1e-5`，最小次正规数约 `5.96e-8`）。
- **BF16（Brain Floating Point，Google Brain 2018）**：`16 bits` = `1` 符号 + `8` 指数 + `7` 尾数 = `2 bytes`。动态范围与 FP32 相同，`1e-8` 不下溢。
- **FP8（2022 标准）**：两种变体——`E4M3`（范围 `[-448, 448]`，更高分辨率）与 `E5M2`（范围 `[-57344, 57344]`，更大动态范围）。
- **NVFP4（2025/2026）**：每值仅 `4 bits`（局部离散值落在 `[-6, 6]`），靠分块缩放因子（block-wise scaling）保住全局动态范围；课堂例举 **Nemotron-3 Super**（`[00:14:38]`）完成 FP4 训练。
- **PyTorch Strides & Views**（`lecture_02.py:205–274`）：`4×4` 矩阵 `stride(0) = 4`、`stride(1) = 1`，元素 `(1, 2)` 的一维平坦下标 `1×4 + 2×1 = 6`；切片、`view`、`transpose` 均为零拷贝视图（`same_storage == True`），但 `transpose` 后非连续，再次 `view` 报 `RuntimeError`，需 `.contiguous()` 复制新内存。

### 3. `einops` 命名维度原语（Act 3）
- `jaxtyping` 注解：`Float[torch.Tensor, "batch seq heads hidden"]`（仅文档标注，无运行时强制）。
- `einsum(x, y, "batch seq1 hidden, batch seq2 hidden -> batch seq1 seq2")` 与省略号广播 `"... seq1 hidden, ... seq2 hidden -> ... seq1 seq2"`。
- `reduce(x, "... hidden -> ...", "sum")`（支持 `sum`/`mean`/`max`/`min`）。
- `rearrange(x, "... (heads hidden1) -> ... heads hidden1", heads=2)` 对 `(2, 3, 8)` 拆分为 `(2, 3, 2, 4)`，乘 `W (4, 4)` 后再合并回 `"... (heads hidden2)"`。
- 性能说明（`[00:23:47]`）：语法糖，底层降级为同样的张量原语，不引入额外神奇加速。

### 4. FLOPs、MFU、算术强度与 Roofline（Act 4）
- **历史大模型算力标尺**（`lecture_02.py:404–406`）：GPT-3 (2020) `3.14e23 FLOPs`；GPT-4 (2023) 估测 `2e25 FLOPs`；美国行政令上报阈值 `1e26 FLOPs`（2025 年撤销）。
- **GPU 算力规格**（`lecture_02.py:932–946`）：
  - A100：FP32 `19.5 TFLOP/s`，BF16/FP16 `312 TFLOP/s`。
  - H100：FP32 `67.5 TFLOP/s`，BF16/FP16 稀疏标称 `1979 TFLOP/s`，**稠密折半 `989.5 TFLOP/s`**；HBM 显存带宽 **`3.35 TB/s`**（课堂口播 `3.3 TB/s`）。
  - 8 张 H100 单节点跑 1 周：`8 × 7 × 86400 × 989.5e12 = 4.788e21 ≈ 5e21 FLOPs`。
- **矩阵乘 FLOPs**：`(B × D) @ (D × K)` = `2 B D K` = `2 × (# tokens) × (# params)`；元素级运算为 `O(m n)`。
- **CUDA 计时与 MFU**：异步发射需前后 `torch.cuda.synchronize()`；`MFU = actual FLOP/s / promised dense FLOP/s`；现代训练 `>= 0.5` 为佳，纯大矩阵乘可达 `~0.8`，`0.1` 往往意味实现缺陷。
- **H100 脊点（Accelerator Intensity / Ridge Point）**：`989.5 TFLOP/s ÷ 3.35 TB/s = 295.4 ≈ 295 FLOPs/byte`（经验值记约 `300`）。
- **五种算子的算术强度实算（BF16 = 2 bytes）**：
  1. ReLU（`N = 10^6`）：搬运 `2N + 2N = 4N` 字节，算 `N` 次比较；`T_comm ≈ 1.19e-6 s` vs `T_comp ≈ 1.01e-9 s`（差约 1,000 倍）；`AI = 0.25` << `295` → **访存受限**。
  2. GELU（`N` 维）：搬运 `4N` 字节，算 `~20N` FLOPs；`AI = 5` << `295` → **依然访存受限**（与 ReLU 实际耗时几乎一致）。
  3. 向量点积（长 `N`）：搬运 `~4N` 字节，算 `2N - 1` FLOPs；`AI ≈ 0.5` → **访存受限**。
  4. 矩阵-向量乘（`N` × `N×N`）：搬运 `~2N^2` 字节，算 `2N^2` FLOPs；`AI ≈ 1.0` → **访存受限**（解释单 token 自回归推理为何天然访存受限）。
  5. 矩阵-矩阵乘（`N×N` × `N×N`）：搬运 `6N^2` 字节，算 `2N^3` FLOPs；`AI = N / 3`。当 `N = 1024` 时 `AI = 341.3`（口播 `340`）> `295` → **计算受限**！

### 5. 反向传播与 `6 N D` 推导（Act 5）
- 极简自动微分算例（`lecture_02.py:488–501`）：`x = [1, 2, 3]`、`w = [1, 1, 1]`、`pred_y = 6`、`loss = 0.5 * (6 - 5)^2 = 0.5` → `w.grad = [1, 2, 3]`。
- 两层网络 `h2 = h1 @ W2`：
  - 前向 `h2 = einsum(h1, W2, "batch in, in out -> batch out")`：`2 B D_in D_out` FLOPs。
  - 反向激活梯度 `h1.grad = einsum(h2.grad, W2, "batch out, in out -> batch in")`：`2 B D_in D_out` FLOPs。
  - 反向权重梯度 `W2.grad = einsum(h2.grad, h1, "batch out, batch in -> in out")`：`2 B D_in D_out` FLOPs。
  - 汇总：前向 `2 N D` + 反向 `4 N D` = **`6 N D`**（长上下文时二次注意力项 $O(S^2)$ 另计）。

### 6. 初始化、数据加载、优化器与降显存双术（Act 6）
- **初始化方差爆炸**（`lecture_02.py:579–605`）：`input_dim = 16384`，未缩放 `randn` 令输出尺度放大 $\sqrt{16384} = 128$ 倍；按 `1 / sqrt(input_dim)`（Xavier 尺度）并截断至 `[-3, 3]` 可稳定激活尺度。
- **数据加载与容错**（`lecture_02.py:674–740, 876–894`）：LLaMA 训练语料达 `2.8 TB`，用 `np.memmap` 惰性映射；`pin_memory()` + `non_blocking=True` 异步拷贝；三处随机数种子（`torch`/`numpy`/`random`）；定期保存 `model.state_dict()` + `optimizer.state_dict()`。
- **完整显存四件套**（`[01:09:25]`）：参数 `2P`（BF16）+ 梯度 `2P`（BF16）+ 优化器状态（FP32：AdaGrad `4P` / AdamW `8P`）+ 激活值 `2 B D L`（或含 pre/post-ReLU 两份）。
- **梯度累积（Gradient Accumulation）**：拆成 micro-batch 累加 `.grad`，每 `batch_size / micro_batch_size` 步更新并 `zero_grad()`。
- **激活检查点（Activation Checkpointing / Rematerialization）**（`[01:13:19–01:16:14]`）：
  - 丢弃块内 pre-ReLU 激活即可省去约一半激活显存；
  - 全存 `L` 层：`O(L)` 显存、`O(L)` 计算；全不存：`O(1)` 显存、`O(L^2)` 重算；
  - 每隔 $\sqrt{L}$ 层存一次检查点：**`O(sqrt(L))` 显存 + `O(sqrt(L))` 重算开销**。
