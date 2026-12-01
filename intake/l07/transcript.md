# 真实课堂原录底稿 · L07 完整原课 44 分钟正片版（跨卡通信与并行原语：从 NCCL 到 DDP、FSDP 与流水线）

> **一手主实录**：Stanford CS336 *Language Models from Scratch* (Spring 2026) — Lecture 7: Parallelism & Collective Operations in Code（Percy Liang，https://www.youtube.com/watch?v=SzpOcwdIL0Y ，本地逐字实录：`local/transcripts/l07/cs336-l07-2026.en.txt`，全长 `00:00:05–01:20:56`）。
> **官方可执行源码（2025→2026 课序对调说明）**：Stanford CS336 Official Executable Lecture `lecture_08.py`（本地路径：`local/transcripts/l08/lecture_08.py`，共 `419` 行）。在 2025 春季学期，Tatsu 先讲并行概念（第 7 讲）、Percy 后讲代码实现（第 8 讲 `lecture_08.py`）；而在 **2026 春季学期**，Percy 将这份可执行代码课提至 **第 7 讲（`l07`）** 打头阵，现场逐行推演同一份 Python 脚本（并将部分硬件参数同步更新至 B200 / NVL72 世代），随后交棒给 Tatsu 的第 8 讲做 ZeRO / 3D 并行理论纵深。

---

## Act 1 · 推广内存金字塔：从单卡 SRAM/HBM 到千卡互联拓扑 · The Generalized Hierarchy: From Single-GPU SRAM to NVLink & InfiniBand

- **`[00:00:08–00:02:00]` & `lecture_08.py` L14–23（单卡与多卡的统一物理母题：算力远离数据）**：承接第六讲单卡核函数优化（SM、寄存器、L1/共享内存与 HBM），本讲将视野扩展至 4 张乃至 1,000 张互联 GPU：*"In both cases, meaning both in the single GPU case and in the multi GPU case... the compute, the arithmetic logic units, the tensor cores, so on, is far away from your data... the game is to orchestrate the computation to try to avoid data transfer bottlenecks. It's very easy to use a ton of GPUs, but it's hard to use them effectively."* 单卡靠算子融合与分块（fusion/tiling）省访存，多卡则靠复制与分片（replication/sharding）省通信。
- **`[00:03:17–00:04:14]`（多卡并行的两大硬驱动力：显存容量墙与训练时间墙）**：第一，参数、激活、梯度与优化器状态装不进单卡 HBM（*"B200 has 192 GB. If you're training a 1 trillion parameter model, that's not going to fit on a single GPU"*；H100 为 `80 GB`）；第二，即便装得下单卡，为了调用更多核心加速训练，也必须精细权衡额外算力收益与跨卡通信带宽成本。
- **`[00:02:02–00:02:48]` & `[00:22:00–00:26:17]` & `lecture_08.py` L24–29, L90–108（四级广义存储金字塔与传统 PCIe vs 数据中心 NVSwitch）**：
  1. 单节点单卡 **L1 Cache / Shared Memory SRAM**（最快）；
  2. 单节点单卡 **HBM**（*"which we lamented was so slow, but in this lecture HBM is going to be considered fast"*：H100 级 `3.9 TB/s` 于 `lecture_08.py` L102，B200 为 `8 TB/s` 于 `[00:24:05]`）；
  3. 单节点多卡互联：传统家用/工作站通过共享 **PCIe** 总线（`PCIe v7.0 x16 => 242 GB/s` 理论值）与慢速以太网（`~200 MB/s`，`lecture_08.py` L93–94）通信；现代数据中心典型单节点内置 `8` 张 GPU，经 **NVLink** 直连 **NVSwitch** 绕开 CPU 与 PCIe 全互通——每张 H100 具 `18` 路 NVLink 4.0（`nvidia-smi topo -m` 显示 `NV18`）共 **`900 GB/s`**（L101–107），B200 的 NVLink 5 达 **`1.8 TB/s`**（比 `8 TB/s` HBM 慢约 `4×`，`[00:23:55–00:24:14]`）；
  4. 多节点跨机互联：超出单 NVSwitch 域后经 PCIe 网卡（NIC）接入 **InfiniBand** 组成 Pod，超大规模跨 Pod 退回以太网。
- **`[00:26:18–00:29:58]` & `[00:31:13–00:36:10]`（RDMA 零内核旁路、NVL72 整机柜、RoCE 与 9 卡木桶问答）**：传统以太网须经 CPU 操作系统内核套接字缓冲区（kernel socket buffer）拆包拷贝，延迟极高；**RDMA（Remote Direct Memory Access）** 允许 GPU 跨 NVLink 或 InfiniBand 直接读写远端 GPU 显存而完全不经过 CPU。2026 课堂新增两大前沿进展：英伟达 **NVL72** 将 `9` 层托盘（每盘 `2` 颗 Grace CPU + `8` 张 GPU）汇入同一 NVSwitch 域形成 **`72` 卡高速互联**（`[00:27:55–00:28:45]`, `[00:31:27–00:32:02]`）；**RoCE（RDMA over Converged Ethernet）** 在融合以太网上实现绕开 CPU 的 RDMA（Meta 在 Llama 级训练中探索应用，`[00:28:58–00:29:40]`）。`[00:34:44]` 学生问及「8 卡节点配置下分配 9 张卡」时，Percy 指出第 9 张卡落到跨机慢链路上会成为全局木桶短板；`[00:35:37]` 简要对比谷歌 **TPU** 极简脉动芯片直连拓扑。
- **`[00:04:18–00:05:45]` & `lecture_08.py` L30–45（单进程追踪说明与上下半场总览）**：说明课堂交互调试采用单进程追踪模式，真实多进程并发输出对照 `lecture_08_stdout.txt`，衔接 Assignment 2 从零实现并行系统。

---

## Act 2 · 集合通信代数：六大经典原语与 `All-Reduce = Reduce-Scatter + All-Gather` · Algebra of Collectives: From Broadcast to the Fundamental Decomposition

- **`[00:05:50–00:08:15]` & `lecture_08.py` L59–68（1980 年代集合通信原语与 Rank / World Size 坐标）**：*"Collective operations are these primitives from distributed programming that go back to the '80s... specifying a general communication pattern or a template across multiple devices rather than managing point to point."* 定义 **`world_size`**（设备总数，如 `4`）与 **`rank`**（设备编号 `0, 1, 2, 3`）。
- **`[00:08:16–00:12:31]` & `[00:20:31–00:21:20]` & `lecture_08.py` L69–76（四大热身原语：Broadcast、Scatter、Gather、Reduce）**：
  1. **`Broadcast`**：源节点（如 `rank 0`，可在调用时指定任意目标/源 rank ID，`[00:20:47]`）将 `[0, 1, 2, 3]` 复制给全体 rank，常用于开局分发初始权重检查点（概念上呼应 NumPy 一对多广播，`[00:12:05]`）；
  2. **`Scatter`**：`rank 0` 将四元张量切片分发，`rank 0..3` 各得第 `0..3` 片；
  3. **`Gather`**：`Scatter` 的精确逆运算，从各 rank 收拢分片拼接到指定目标 `rank 0`；
  4. **`Reduce`**：对各 rank 数据执行满足结合律与交换律的归约（`sum` / `min` / `max`）写入 `rank 0`（如 `0 + 1 + 2 + 3 = 6`；*"think about gather as a reduction where the operation is concatenation"*，`[00:11:26]`）。
- **`[00:12:32–00:16:46]` & `lecture_08.py` L77–82（大模型训练三大主力与黄金分解恒等式）**：
  1. **`All-Gather`**：对所有 rank 执行 Gather，每张卡都拼齐完整张量（前向还原分片参数的基石）；
  2. **`Reduce-Scatter`**：四张卡分持 `[0,1,2,3]`、`[1,2,3,4]`、`[2,3,4,5]`、`[3,4,5,6]`，按列求和得 `6, 10, 14, 18` 并散播至不同卡（`rank 0 -> [6]`, `rank 1 -> [10]`, `rank 2 -> [14]`, `rank 3 -> [18]`），反向传播汇总梯度并保持分片存储的核心原语；
  3. **`All-Reduce ≡ Reduce-Scatter + All-Gather`**：先 `Reduce-Scatter` 得各卡单分片 `[6], [10], [14], [18]`，再 `All-Gather` 令全员持有 `[6, 10, 14, 18]`！Percy 提前点破伏笔（`[00:16:28–00:16:42]`）：*"to get to fancier things like ZeRO or FSDP, we need to break the all-reduce into reduce-scatter and all-gather, because then you can intervene!"*
- **`[00:16:48–00:20:23]` & `lecture_08.py` L83–87（`All-to-All` 分布式转置、MoE 动态路由与三条记忆口诀）**：`rank 0..3` 持 `[0..3]..[12..15]`，第 `j` 槽发往 `rank j`，令 `rank 0` 收齐第零列 `[0, 4, 8, 12]`——均衡负载下等价于**矩阵转置**，非均衡下支撑 **MoE** 动态专家路由（呼应负载均衡损失）；以 `Reduce`（聚合）、`Scatter ↔ Gather`（分发逆集中）、`All`（终点为全员）三条词根法则收束。

---

## Act 3 · `torch.distributed` 与 NCCL 实测：进程组、软硬件栈与真实带宽测量 · NCCL & torch.distributed Live: Spawning Ranks & Measuring Bandwidth

- **`[00:30:00–00:31:06]` & `[00:36:13–00:39:59]` & `lecture_08.py` L109–132, L403–416（NCCL 通信核函数、`torch.distributed` 后端与 `mp.spawn` 进程组）**：
  - **NCCL（"nickel"）** 自动探测硬件拓扑（节点数、NVLink/PCIe 路径），将集合原语翻译为底层数据包，并**直接在 GPU 上启动专门的 CUDA 通信核函数**（*"everything that runs on the GPU is a kernel. So there are communication kernels as well"*，`[00:30:45]`）；
  - **`torch.distributed`** 提供统一 Python 接口，GPU 用 `"nccl"` 后端，CPU 笔记本调试用 `"gloo"` 后端；
  - `torch.multiprocessing.spawn` 并发启动 `world_size = 4` 个异步进程执行同一函数；`setup()` 配置 `MASTER_ADDR = "localhost"`、`MASTER_PORT = "15623"` 并调用 `dist.init_process_group`（*"not actually how the GPUs are going to communicate. This is more for just general metadata and coordination. So data goes through nickel"*，`[00:38:41]`），退出时 `destroy_process_group()`；`dist.barrier()` 用于对齐异步进程，过多使用则引发空等。
- **`[00:40:01–00:46:35]` & `lecture_08.py` L133–161（现场三段张量追踪实证恒等式与异步重叠问答）**：
  1. `tensor = torch.tensor([0., 1, 2, 3]) + rank`，调 `dist.all_reduce(..., ReduceOp.SUM, async_op=False)` 原地覆写四卡为 `[6., 10., 14., 18.]`；
  2. `dist.reduce_scatter_tensor(output, input, ReduceOp.SUM)` 保持 `input` 不变，各卡单元素 `output` 分别得 `[6.]`, `[10.]`, `[14.]`, `[18.]`；
  3. 将该单元素输出喂给 `dist.all_gather_into_tensor`，四卡还原 `[6., 10., 14., 18.]`（*"Indeed, all-reduce = reduce-scatter + all-gather!"*）；`[00:43:50]` 解释 `async_op=True` 立即返回供 CPU/GPU 重叠加载或计算，再用 `wait` 同步。
- **`[00:46:40–00:55:06]` & `lecture_08.py` L164–245（双层异步同步顺序铁律与 `~400 GB/s` 有效带宽实测）**：
  - 对 `num_elements = 100 * 1024**2`（约 `1 亿` FP32 浮点数，`400 MiB`）计时前必须先做 Warmup，并在起止处严格执行 **先 `torch.cuda.synchronize()`（等本卡异步 CUDA 核函数跑完）、后 `dist.barrier()`（等全员进程到齐）**——`[00:54:18–00:55:04]` 问答阐明若颠倒顺序，异步核函数未完时进程已穿过 `barrier` 导致计时失效；
  - `all_reduce` 耗时约 `1.6 ms`（`[00:48:45]`），按 `sent_bytes = size_bytes * 2 * (world_size - 1)` 除以 `world_size * duration` 算得有效带宽 **`~400 GB/s`**，当 `W` 增大时 `(W-1)/W -> 1` 收敛于与卡数和拓扑无关的 `2 * size_bytes / duration`；
  - `reduce_scatter` 无 `2x` 因子（数据量减半、耗时亦减半），折算物理带宽同样落在 **`~400 GB/s`** 区间（`[00:52:15–00:53:12]`）。

---

## Act 4 · 切分 Batch 维度：从朴素 DDP 到分片数据并行 `ZeRO / FSDP` 代码手写 · Sharding the Batch Axis: Bare-Bones DDP to Sharded ZeRO / FSDP

- **`[00:55:07–01:02:30]` & `lecture_08.py` L247–303（深层 MLP 试验台与裸写 DDP 单行全归约）**：
  - 采用 `batch_size = 128`、`num_dim = 1024`、`num_layers = 4`（`F.gelu` 激活）的深层 MLP 代表 Transformer 计算瓶颈；
  - 每张卡切片 `local_batch_size = 128 / 4 = 32` 行数据，同时完整持有全套 `params` 与独立 `AdamW(params, lr=1e-3)` 状态；
  - 本地前反向算出的 `loss` 与原始 `param.grad` 各卡不同；在 `optimizer.step()` 前插入唯一核心循环 `for param in params: dist.all_reduce(param.grad, op=dist.ReduceOp.AVG)` 后，全员梯度完全一致，参数更新后永久同步！课堂问答确认需 `batch_size >= world_size` 且对完整 Transformer 具有完全相同的模块化黑盒特性。
- **`[00:16:28–00:16:42]` & `[01:02:31–01:02:58]` & `[01:20:13–01:20:30]`（DDP 冗余显存墙与劈开 All-Reduce 演进至 `ZeRO / FSDP`）**：
  - 朴素 DDP 要求每张卡全量存储模型参数、梯度及 FP32 优化器状态（`12–16 bytes/param`）并重复执行相同更新，大模型直接触发单卡 `80 GB` / `192 GB` OOM；
  - 利用第二幕恒等式拆开 `All-Reduce`：先对梯度做 `Reduce-Scatter` 使每卡仅保留并更新 `1/W` 的优化器状态，再做 `All-Gather` 同步参数（**`ZeRO-1/2`**，通信量保持 `2P` 不变而状态显存除以 `W`）；进一步将权重本身也按 `1/W` 分片并在每层前反向即时 `All-Gather`、用完即放，即得 **`ZeRO-3 / FSDP`**（全静态显存除以 `W`，通信量 `3P`）；最后指出数据并行受限于**临界批大小（Critical Batch Size，`[01:17:44]`）**。

---

## Act 5 · 切分隐藏层宽度：张量并行（TP）矩阵分块与激活同步 · Sharding the Width Axis: Bare-Bones Tensor Parallelism

- **`[01:03:00–01:07:57]` & `lecture_08.py` L305–345（按列张量并行矩阵分块、免通信 GELU 与每层 All-Gather）**：
  - 全员持有完整 `data (128 × 1024)`，定义 `local_num_dim = 1024 / 4 = 256`，每层参数 `params[i]` 按列切分为 `(1024 × 256)`（**Column Tensor Parallelism**）；
  - 前向每层先算 `x = x @ params[i]` 得 `(128 × 256)`，因 `F.gelu(x)` 逐元素独立而原地零通信执行；随后预分配 `4` 个 `(128 × 256)` 缓冲槽，调 `dist.all_gather(activations, x)` 并 `torch.cat(activations, dim=1)` 拼回 `(128 × 1024)` 供下一层使用；对比 DDP 的黑盒优雅，TP 必须深入改造模型每层代码。
- **`[01:04:39]` & `[01:08:08–01:09:37]` & `[01:16:20–01:16:46]`（前反向对偶律、Megatron 列行配对与单机 NVLink 铁律）**：
  - `[01:08:08]` 问答阐明反向传播中前向 `All-Gather` 与反向 `Reduce-Scatter` 互成对偶（需显式或自定义求导管理）；结合按行切分（Row-Wise TP）引出 **Megatron-LM** 在两层 MLP 中「`W1` 按列切 + 本地 GELU + `W2` 按行切 + 末尾单次 `All-Reduce`」砍半集合通信的经典配对；
  - 因每一层都在串行关键路径上同步大尺寸激活，TP 通信极其密集，**严禁跨出高速单机 NVLink / NVSwitch 域**（`[01:16:31–01:16:46]`）。

---

## Act 6 · 切分网络深度：流水线并行（PP）、气泡死区与微批次调度 · Sharding the Depth Axis: Pipeline Parallelism, Bubbles & Micro-Batches

- **`[01:09:38–01:12:25]` & `[01:16:47–01:17:13]` & `lecture_08.py` L347–399（按深度分段承包与点对点 `send / recv` 跨机容忍度）**：
  - 将 `num_layers = 4` 分给 `world_size = 2`（每卡 `local_num_layers = 2` 层完整 `1024 × 1024` 矩阵），仅在相邻流水段交界处用点对点原语 **`dist.recv(src=rank-1)`** 与 **`dist.send(dst=rank+1)`** 传递单次边界激活——通信极轻，可容忍跨节点 InfiniBand、以太网乃至跨洲去中心化训练（`[01:16:58]`）。
- **`[01:10:52–01:14:22]` & `lecture_08.py` L371–396（流水线气泡灾难、微批次切分与 `isend / irecv` 异步重叠）**：
  - 若整批串行接力，下游显卡长期空等形成严重 **Pipeline Bubble**（`W = 4` 时浪费 `3/4 = 75%`）；
  - 代码中 `rank == 0` 调 `data.chunk(chunks=4, dim=0)` 将 `128` 拆为 `4` 个 `32 × 1024` **微批次（Micro-batches）** 错峰推进，将气泡占比压至 `(W - 1) / (M + W - 1)`，并对照朴素全前向 **GPipe** 的 `O(M)` 在飞激活显存膨胀与工业界 **1F1B** 的 `O(W)` 稳态显存封顶；
  - 点明 L395 关键批注：将阻塞式 `send/recv` 加前缀 `i` 升级为异步 **`dist.isend / dist.irecv`**，即可令后台收发下一微批与前台计算当前微批并行重叠。

---

## Act 7 · 序列并行、五维正交拼图与计算—存储—通信大一统 · Sequence Parallelism, Jax Sharding & The Compute–Memory–Communication Triad

- **`[01:14:24–01:17:59]` & `lecture_08.py` L46–49, L54（五维并行全谱系、反向异步重叠与 3D 硬件映射法则）**：
  - 补齐切分序列长度的 **序列/上下文并行（Sequence Parallelism）**（并行化长文本注意力与激活）与基于 `All-to-All` 的 **MoE 专家并行（Expert Parallelism）**；
  - 剖析极简代码省略的两大实战环节：反向传播算出单层梯度后立即异步触发 `All-Reduce` 重叠通信（Assignment 2 核心任务，`[01:14:52]`），以及完整 Transformer 的多头注意力切分与词表簿记；
  - 确立工业界集群映射铁律：**节点内高速 NVLink 跑 `TP`（及 `SP`），跨节点慢链路跑 `PP` 与 `FSDP / DDP`**（直至触及临界批大小）。
- **`[01:18:02–01:20:56]` & `lecture_08.py` L50–57（PyTorch vs JAX/Levanter 编译器分片、三元大一统与第八讲交棒）**：
  - 对比 PyTorch 显式原语编程与 **JAX / TPU（及斯坦福 Levanter）** 声明模型加分片策略、由编译器自动插入集合通信的范式；
  - 升华全课系统大一统三元律——一切并行与内存技术本质上都是在 **当场重算（Recompute）**、**存本地显存（Store in Memory）** 与 **存他卡并跨网通信（Communicate）** 之间做交换（如 DDP 用冗余存储与计算省掉优化器状态通信）；硬件虽不断变快，但对更大模型的渴求使层级拓扑永存，正式交棒 Tatsu 第八讲深入拆解 FSDP、ZeRO 与多维并行实战。
