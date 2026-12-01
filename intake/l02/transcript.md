# 真实课堂原录底稿 · L02 完整原课 44 分钟正片版（矩阵开跑前：PyTorch、einops 与资源账本）

> **一手主实录**：Stanford CS336 *Language Models from Scratch* (Spring 2026) — Lecture 2: PyTorch, Resource Accounting（Percy Liang，https://www.youtube.com/watch?v=kuYAsz7zspQ ，本地逐字实录：`local/transcripts/l02/cs336-l02-2026.en.txt`，全长 `00:00:05–01:17:18`）。
> **官方可执行源码**：Stanford CS336 Official Executable Lecture `lecture_02.py`（本地路径：`local/transcripts/l02/lecture_02.py`，共 `988` 行）。

---

## Act 1 · 餐巾纸算账哲学：Marin 实证与两道封底大题 · Napkin Math: Marin Validation & Two Frontier Riddles

- **`[00:00:05–00:00:58]`（Marin 缩放定律现场兑现）**：Percy 开场汇报斯坦福 Marin 预训练实验刚刚跑完：*"it finished and it actually matched the forecast... each of these curves is essentially a iso flops curve, which is a bunch of smaller model runs and you try to find the compute-optimal point. You fit a scaling law... we predicted the loss and we ran the model and it got loss within 0.05"*，并展示向 GPT-5 规模外推的损失曲线与假设前提。
- **`[00:01:00–00:01:57]` & `lecture_02.py` L16–26（为何系统核算先于架构细节）**：承接第一讲全景与分词后，本讲转向系统侧的资源核算：*"train the best model we can given a finite set of resources, which could be compute, memory, sometimes data... maximize the computational efficiency of our training. So, before you can optimize the computational efficiency, we need to understand the efficiency of a given computation and for that we need to understand the compute and memory characteristics."*
- **`[00:02:04–00:02:49]` & `lecture_02.py` L68–76（餐巾纸第一题：70B × 15T × 1,024 H100s 训练天数）**：*"How long would it take to train a 70 billion parameter model on 15 trillion tokens on 1024 H100s?"* 给出总运算量 `total_flops = 6 * 70e9 * 15e12`（`6.30e24` FLOPs），查 H100 稠密 BF16 峰值 `h100_flop_per_sec == 1979e12 / 2`（`989.5 TFLOP/s`），取 `mfu = 0.5` 算日吞吐 `flops_per_day`，得出约 `143`–`144` 天（精确值 `143.93` 天，近五个月）。
- **`[00:02:50–00:03:49]` & `lecture_02.py` L78–85（餐巾纸第二题：8 × H100s AdamW 参数上限与激活悬崖）**：*"What's the largest model you can train on eight H100s using AdamW?"* 单卡 `80 GB` HBM（八卡 `640 GB`）；2026 课堂混合精度口径按 `2 + 2 + 4 + 4 = 12` 字节每参数得出约 `53 billion`（`53.3B`），`lecture_02.py` L80–82 对照朴素全 FP32 或保留额外 `4B` FP32 主权重副本口径（`16` 字节每参数，`zero_2019`）得出 `40 billion`；同时强调 `Caveat 2`：*"we don't count the activations, which depends on the batch size and the sequence length."*
- **`[00:03:53–00:04:48]` & `lecture_02.py` L29–66（三层可迁移知识与自底向上路线图）**：重申 **Mechanics**（*"just how PyTorch work, how tensors work... There's no magic here"*）、**Mindset**（*"whenever you write a line of code, think about the performance characteristics"*）与 **Intuitions**（架构留给下周 Tatsu 第三讲，推荐 Assignment 1 文档、John Thickstun 数学笔记与 Jay Alammar 图解 Transformer），并从最底层张量起步逐级向上搭建整套训练循环。

---

## Act 2 · 浮点表示与低精度演化：从 FP32 到 NVFP4 · Floating-Point Physics: FP32 to NVFP4

- **`[00:04:49–00:05:55]` & `lecture_02.py` L88–102（万物皆张量与零浪费初始化）**：*"parameters, gradients, optimizer states, data, activation, everything essentially is a tensor."* 现场检视 **DeepSeek 3.2** 权重表（形状 + 精度）；`lecture_02.py` 演示 `torch.tensor`、`zeros`、`ones`、`randn`，以及先调 `torch.empty(4, 8)` 直拨裸内存再原地 `nn.init.trunc_normal_(x, mean=0, std=1, a=-2, b=2)` 避免重复写零。
- **`[00:05:56–00:08:45]` & `lecture_02.py` L104–125（字节核算、GPT-3 单矩阵 2.3 GB 与降精度双重红利）**：传统科学计算以单精度 `float32`（`1` 符号 + `8` 指数 + `23` 尾数 = `4 bytes`）为底线并向 `float64` 升级，深度学习则因随机噪声容忍度高而反向压缩位宽。`torch.zeros(4, 8)` 占 `4 * 8 * 4 = 128` 字节；GPT-3 前馈层单块矩阵 `torch.empty(12288 * 4, 12288)` 高达 `2304 * 1024 * 1024 = 2,415,919,104` 字节（约 `2.3 GB`）。降低位宽同时节省显存容量与运行时间（窄位计算更快且显存搬运减半）。
- **`[00:08:46–00:10:52]` & `lecture_02.py` L126–150（FP16 下溢坠崖 vs Google Brain BF16 破局）**：`float16`（`1 + 5 + 10`，`2 bytes`）因仅有 5 位指数导致动态范围崩塌，`torch.tensor([1e-8], dtype=torch.float16)` 直接下溢成精确 `0`（`assert x == 0`），训练中频发下溢、溢出与 `NaN`；Google Brain 于 2018 年推出 `bfloat16`（`1 + 8 + 7`，`2 bytes`），将 3 位尾数移回指数，完整保留 `float32` 的 8 位指数动态范围（`torch.tensor([1e-8], dtype=torch.bfloat16) != 0`），以分辨率换范围。
- **`[00:13:14–00:16:59]` & `lecture_02.py` L151–157（FP8 双格式、NVFP4 分块微缩放与 1-Bit 问答）**：2022 年标准化的 `FP8` 在 H100 Transformer Engine 中分为重精度的 `E4M3`（`[-448, 448]`）与重梯度动态范围的 `E5M2`（`[-57344, 57344]`）；英伟达最新推出每值仅 4 比特的 `NVFP4`（局部 16 个离散值全落在 `[-6, 6]` 一行内），依靠 **block-wise microscaling**（块内保 4 位比例、跨块随共享缩放因子浮动）成功预训练出 **Nemotron-3 Super**（口播 *"NeMo-3 Super"*，`[00:14:38]`）；`[00:16:09]` 学生追问 1-bit 时，Percy 明确区分成熟的训后推理量化与尚未跑通的 1-bit 从零预训练。
- **`[00:11:00–00:13:08]` & `lecture_02.py` L158–162, L896–918（`torch.amp` 自动混合精度分流准则）**：矩阵乘法、参数、激活与梯度可安全使用 `BF16` / `FP8`，而指数运算（`exp`）、归一化归约与优化器状态则保持 `FP32`。

---

## Act 3 · 张量底层解剖：存储、步长、零拷贝视图与设备拓扑 · Under the Hood of Tensors: Storage, Strides & Devices

- **`lecture_02.py` L205–228 & L951–953（一维底层存储与步长寻址算术）**：*"PyTorch tensors are pointers into allocated memory ...with metadata describing how to get to any element of the tensor."* 在 `4 × 4` 矩阵 `0..15` 上，`x.stride(0) == 4`、`x.stride(1) == 1`，元素 `(r=1, c=2)` 由公式 `r * x.stride(0) + c * x.stride(1)` 精确映射至平坦下标 `6`，共享性由 `x.untyped_storage().data_ptr() == y.untyped_storage().data_ptr()` 判定。
- **`lecture_02.py` L230–274（零拷贝视图、原地修改穿透与 `.contiguous()` 陷阱）**：行切片 `x[0]`、列切片 `x[:, 1]`、重塑 `x.view(3, 2)` 与转置 `x.transpose(1, 0)` 全不拷贝数据（`same_storage == True`），修改 `x[0][0] = 100` 同步令 `y[0][0] == 100`。但 `y = x.transpose(1, 0)` 令 `y.is_contiguous()` 为 `False`，紧接调用 `y.view(2, 3)` 触发 `RuntimeError: view size is not compatible with input tensor's size and stride`；先调 `.contiguous()` 则会分配全新内存并复制元素（*"Views are free, copying take both (additional) memory and compute"*）。
- **`lecture_02.py` L276–313（逐元素新分配算子、`triu` 因果掩码与批量矩阵乘 `@`）**：向量 `[1, 4, 9]` 的 `pow(2)`、`sqrt()` 与 `rsqrt()`（`[1, 1/2, 1/3]`）均返回新分配的同形状张量；`torch.ones(3, 3).triu()` 构造因果自注意力上三角掩码；`x @ w` 从二维 `(16, 32) @ (32, 2)` 自然推广至四维批量 `(4, 8, 16, 32) @ (32, 2) -> (4, 8, 16, 2)`。
- **`[00:17:11–00:17:58]` & `lecture_02.py` L164–192, L683–699（CPU/GPU 拓扑、可分页内存与 `pin_memory` 异步 DMA 重叠）**：张量默认建在 `cpu` 上，可通过 `.to("cuda:0")` 迁移或直接以 `device="cuda:0"` 原生分配（两块 `32 × 32` FP32 矩阵精确增加 `8,192` 字节）；CPU 默认使用可分页内存（paged memory），在 `get_batch` 中显式调用 `x = x.pin_memory()` 配 `x.to(device, non_blocking=True)`，即可令 CPU 取下一批数据与 GPU 计算当前批并行重叠。

---

## Act 4 · 告别维度灾难：`jaxtyping` 与 `einops` 张量代数 · Readable Tensor Algebra: jaxtyping & einops

- **`[00:18:05–00:19:15]` & `lecture_02.py` L315–345（匿名整数轴灾难与 `jaxtyping` 文档签名）**：*"it's very easy to mess up... look at code such as `x @ y.transpose(-2, -1)` and you're trying to figure out what minus two and minus one is."* `jaxtyping` 将脆弱的行尾注释升级为 `x: Float[torch.Tensor, "batch seq heads hidden"] = torch.ones(2, 2, 1, 3)`（默认仅作零开销静态文档，不强制运行时拦截）。
- **`[00:19:17–00:22:48]` & `lecture_02.py` L347–363（爱因斯坦求和、`einops.einsum` 免转置缩并与 `...` 广播）**：受 Einstein (1916) 启发，`einsum` 将二维 `"seq1 hidden, hidden seq2 -> seq1 seq2"` 推广至三维批量内积 `einsum(x, y, "batch seq1 hidden, batch seq2 hidden -> batch seq1 seq2")`，凡未出现在箭头右侧的维度自动相乘求和：*"there's no transpose because I've done the transpose by the naming... the fact I don't have to think about transposing makes me happy."* 用省略号 `...` 替代前导维度 `"... seq1 hidden, ... seq2 hidden -> ... seq1 seq2"` 可写出阶数无关的通用模块。
- **`[00:22:55–00:26:26]` & `lecture_02.py` L365–392（`reduce` 命名归约与 `rearrange` 多头拆合流水线）**：`reduce(x, "... hidden -> ...", "sum")`（支持 `sum / mean / max / min`）取代易错的 `x.sum(dim=-1)`；在 `(2, 3, 8)` 多头张量上，`rearrange(x, "... (heads hidden1) -> ... heads hidden1", heads=2)` 将末维拆为 `(2, 3, 2, 4)`，经 `einsum` 乘 `4 × 4` 权重 `w` 后再以 `rearrange(x, "... heads hidden2 -> ... (heads hidden2)")` 无缝合回 `(2, 3, 8)`。
- **`[00:23:47–00:23:58]` & `[00:26:31–00:27:19]`（两道课堂追问：展平字典序与零 GPU 损耗）**：圆括号内从左到右的书写顺序唯一锁死行优先与列优先展平次序；且 `einops` 只是语法糖（*"reduces to the same type of primitive operations... just sugar"*），底层编译回相同原生算子而无额外开销。

---

## Act 5 · 算力账本与屋顶线模型：FLOPs、MFU 与算术强度 · Compute Accounting & The Roofline Model

- **`[00:27:26–00:30:48]` & `lecture_02.py` L394–416, L925–949（`FLOPs` vs `FLOP/s`、历史算力标尺与规格表对比）**：厘清总计算量 `FLOPs` 与硬件速率 `FLOP/s`；锚定 GPT-3 `3.14e23`、GPT-4 约 `2e25`、前美国行政令阈值 `1e26`（2025 年撤销）及 8 卡 H100 满载一周 `8 * 7 * 86400 * 989.5e12 ≈ 4.8e21` FLOPs；对比 A100（FP32 `19.5` / BF16 `312 TFLOP/s`）与 H100（FP32 `67.5` / 稀疏 `1979` 折半后稠密 BF16 `989.5 TFLOP/s`，HBM 带宽 `3.35 TB/s`）。
- **`[00:30:54–00:40:25]` & `lecture_02.py` L417–481, L955–975（`2BDK` 矩阵乘推导、CUDA 同步计时与 MFU）**：`(B × D) @ (D × K)` 每个 `(i, j, k)` 执行 1 次乘与 1 次加（硬件 FMA 等价计费），共 `2 B D K = 2 × (# tokens) × (# params)` FLOPs，远超 `O(mn)` 逐元素算子；实测计时必须在前后成对插入 `torch.cuda.synchronize()` 防止异步假象；定义 `MFU = actual_flop_per_sec / promised_flop_per_sec`（现代大模型 `>= 0.5` 良好，纯大矩阵乘近 `0.8`，`0.1` 预示性能故障）。
- **`[00:40:27–00:47:54]`（两层硬件模型、传输重叠与 H100 `295 FLOPs/byte` 脊点）**：张量往返于底层 HBM（`3.35 TB/s`）与顶层计算核心（`989.5 TFLOP/s`），理想重叠下 `T_total = max(T_comm, T_compute)`；定义加速器强度（屋顶线脊点）`(FLOP/s) / (Bytes/s) = 989.5 / 3.35 ≈ 295 FLOPs/byte`（经验记 `~300`）。
- **`[00:42:38–00:57:05]`（五种 BF16 算子算术强度大对决与 Roofline 图）**：
  1. `ReLU`（`N = 10^6`）：搬 `4N` 字节（`~1.19 μs`）vs 算 `N` 次（`~1.01 ns`，差千倍），`AI = 0.25 << 295`（重度访存受限）；
  2. `GELU`：搬 `4N` 字节 vs 算 `~20N` 次，`AI = 5 << 295`——算术复杂 20 倍，实测总耗时却与 `ReLU` 完全一致（*"actually it's exactly the same! Because that's not where the bottleneck is"*，`[00:49:38]`）；
  3. 向量点积：搬 `~4N` 字节 vs 算 `2N - 1` 次，`AI ≈ 0.5`；
  4. 矩阵乘向量：搬 `~2N^2` 字节 vs 算 `2N^2` 次，`AI ≈ 1.0`（提前解释大模型逐词元自回归推理为何天然访存受限，`[00:53:26]`）；
  5. 矩阵乘矩阵（`N × N`）：搬 `6N^2` 字节 vs 算 `2N^3` 次，`AI = N / 3`，在 `N = 1024` 时达 `341 > 295`（*"340, woohoo!"*），成功登顶双对数 Roofline 平坦算力屋顶，同时解释真实 Transformer 因夹杂归一化、激活与通信而整体落于 `MFU ≈ 0.5`。

---

## Act 6 · 自动微分、`6ND` 严格证明与训练稳定性工程 · Autograd, Exact 6ND Proof & Training Infrastructure

- **`[00:57:10–01:00:05]` & `lecture_02.py` L483–502（深度网络设定与动态计算图叶子梯度追踪）**：建立 `L` 层 `D × D` 权重加 `ReLU` 的深度网络模型（`P = L D^2`）；在 `x = [1, 2, 3]`、`w = [1, 1, 1]`（`requires_grad=True`）、`pred_y = 6`、`loss = 0.5 * (6 - 5)^2 = 0.5` 上调用 `loss.backward()`，验证 `w.grad == [1, 2, 3]`，而非叶节点梯度保持 `None`（除非显式调 `retain_grad()`）。
- **`[01:00:08–01:06:45]` & `lecture_02.py` L504–576（用 `einsum` 链式法则严格证明 `6ND` 及长上下文修正）**：聚焦第二层 `h2 = einsum(h1, W2, "batch in, in out -> batch out")`（前向 `2 B D_in D_out` FLOPs）；反向传播必须在每层求两份导数——回传前层的激活梯度 `h1.grad = einsum(h2.grad, W2, "batch out, in out -> batch in")`（`2 B D_in D_out`）与更新本层参数的权重梯度 `W2.grad = einsum(h2.grad, h1, "batch out, batch in -> in out")`（`2 B D_in D_out`）。一前两后严格推出总训练算力 **`2ND + 4ND = 6ND`**，并指出超长上下文时需另加二次方注意力 `O(S^2)` 算力项。
- **`lecture_02.py` L578–672（`nn.Parameter`、`Cruncher` 层级模块与 `128×` 方差爆炸初始化修复）**：从零构建 `Linear` 与 `Cruncher`（两层 `64 × 64` 加输出头共 `8,256` 参数）；当 `input_dim = 16,384` 时，未缩放标准正态权重令单层输出标准差暴涨 `sqrt(16384) = 128` 倍，除以 `sqrt(input_dim)`（Xavier 缩放）并配合 `nn.init.trunc_normal_(..., a=-3, b=3)` 即可稳住深层激活尺度。
- **`lecture_02.py` L674–740 & L838–895（`2.8 TB` `np.memmap` 流式加载、三路随机种子与双状态容错存盘）**：用 `np.memmap` 按需惰性映射 LLaMA 级 `2.8 TB` 词元文件而不撑爆内存；同时锁死 `torch`、`numpy`、`random` 三套随机种子保障确定性排错；长周期训练定期 `torch.save({"model": model.state_dict(), "optimizer": optimizer.state_dict()})` 双状态捆绑存盘以抗硬件崩溃。

---

## Act 7 · 优化器状态、混合精度与显存瘦身双绝招 · Optimizers, Mixed Precision & Memory Surgery

- **`[01:06:48–01:09:02]` & `lecture_02.py` L742–807（优化器谱系与手写 `AdaGrad` 状态字典）**：梳理 `SGD -> Momentum -> AdaGrad (2011) -> RMSProp -> Adam/AdamW` 演化脉络；课堂代码现场继承 `torch.optim.Optimizer` 实现 `AdaGrad`（在 `self.state[p]["g2"]` 中累加 `grad^2` 并除以 `sqrt(g2 + 1e-5)`），步末调用 `optimizer.zero_grad(set_to_none=True)` 释放显存。
- **`[01:09:25–01:12:04]` & `lecture_02.py` L808–836, L896–918（四部分完整 HBM 账本与混合精度闭环）**：汇总参数 `2P`（BF16）+ 梯度 `2P`（BF16）+ 优化器状态 `8P`（`AdamW` 一二阶矩因微小梯度平方累加防下溢截断必须存 `FP32`）= `12P` 字节（加 `4P` FP32 主权重为 `16P`），外加动态膨胀的激活值 `O(B · S · D · L)`；点出优化器状态不拖慢计算速率却封死单机最大可训规模，且 `BF16` 宽指数省去了旧式 `FP16` 动态损失缩放。
- **`[01:12:09–01:13:18]`（显存手术一：梯度累积 Gradient Accumulation）**：为兼顾临界批大小稳定性与 Roofline 高算术强度，将大批量拆为微批次 `micro-batch` 逐批前反向累加 `.grad`，每隔 `batch_size / micro_batch_size` 步执行一次 `step()` 与 `zero_grad()`，以极小激活峰值换取完全等价的大批更新。
- **`[01:13:19–01:17:18]`（显存手术二：激活检查点 `√L` 重计算权衡、作业衔接与终章交棒）**：对比前向推理 `O(1)` 深度显存与训练缓存全层 pre/post-ReLU 的 `O(L)` 激活开销；用 `torch.utils.checkpoint` 丢弃块内中间激活立省一半以上显存（仅多算一次前向，`+33%` FLOPs）；推演全局渐近谱系——全存 `O(L)` 显存 vs 全不存 `O(1)` 显存但 `O(L^2)` 重算灾难 vs 每隔 `√L` 层设检查点实现 **`O(√L)` 激活显存与单次重算开销** 的黄金平衡，衔接 Assignment 1 全量 Transformer 资源核算并交棒第三讲架构篇。
