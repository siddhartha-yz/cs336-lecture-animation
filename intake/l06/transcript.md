# 真实课堂原录底稿 · L06 完整原课 44 分钟正片版（手写算子核函数：性能剖析、CUDA 与 Triton 实战）

> **一手主实录**：Stanford CS336 *Language Models from Scratch* (Spring 2026) — Lecture 6: Kernels, Benchmarking, Profiling & Triton（Percy Liang，https://www.youtube.com/watch?v=xnDHaNUvHBg ，本地逐字实录：`local/transcripts/l06/cs336-l06-2026.en.txt`，全长 `00:00:05–01:26:33`）。
> **官方可执行源码**：Stanford CS336 Official Executable Lecture `lecture_06.py`（本地路径：`local/transcripts/l06/lecture_06.py`，共 `875` 行；配套 CUDA 源码 `gelu.cu`）。

---

## Act 1 · 撕开抽象黑盒：硬件参数演进与五种核函数写法全景 · Tearing Open PyTorch: GPU Specs & Five Ways to Write a Kernel

- **`[00:00:05–00:00:30]` & `lecture_06.py` L16–35, L54–57（承接第五讲与大作业二启动）**：Percy 回顾周一 Tatsu 第五讲对 GPU 架构与性能特征的高屋建瓴梳理，宣布 Assignment 1 排行榜与 **Assignment 2 (`Systems`)** 正式上线，本讲深入代码实战：*"we're going to dive more deeply into the code, write some Triton kernels, and as well as do some benchmarking profiling."*
- **`[00:00:32–00:03:18]` & `lecture_06.py` L59–70, L851–856（A100 → H100 → B200 硬件参数与存储层级倒挂）**：对比多代英伟达 GPU（可通过 `torch.cuda.get_device_properties` 实查）：流式多处理器 SM 数量稳定在 `100`–`200` 之间（`A100: 108 SMs`，课堂实测 `B200: 148 SMs`）；每个 SM 内置约 `65,536` 个 32 位寄存器（合计 **`256 KB` / SM**），以及同一块物理片上内存的左右两面——程序员可控的 **Shared Memory**（`A100: 164 KB`）与硬件自动管理的 **L1 Cache**（`A100: 192 KB` 总量）；往外是全芯片共享的 **L2 Cache**（`A100: 40 MB`）与容量跨代暴涨的片外 **HBM**（`A100: 80 GB`，`B200` 带宽达 **`8 TB/s`**），容量越大则离算术单元越远、相对延迟越高。
- **`[00:03:18–00:07:13]` & `lecture_06.py` L73–83（三级执行模型与线程块存在意义）**：梳理 **Thread**（处理单个元素 `f(i)`，独享寄存器）→ **Thread Block / CTA**（整块调度到单个 SM，共享片上内存并支持块内同步，跨块无法直接同步）→ **Grid**（核函数发射的全部线程块集合），并顺带点出 `H100`/`B200` 的 Thread Block Clusters 与 `B200` 的 Tensor Memory。解释为何需要线程块：逐元素 `GELU` 用平铺线程即可，但 `Softmax` 与 `MatMul` 需跨线程协作，经由 HBM 通信太慢，必须捆绑进同一个 SM 的 Shared Memory。
- **`[00:07:15–00:21:35]` & `lecture_06.py` L84–96（编程模型与物理硅片碰撞的五大性能法则）**：
  1. **Warps、分支分化与零开销切束藏延迟（`[00:08:47–00:11:09]`）**：块内每 `32` 条线程组成一个 Warp 锁步执行同一指令，`if-else` 分支引发束内串行（control divergence）；同时 SM 驻留多个 Warp，遇上百周期的 HBM 读取时以 **零开销（zero cost）** 立即切换到其他就绪 Warp 运行 Tensor Core。
  2. **寄存器压力、占用率实算 `18.75%` 与线程粗化（`[00:11:12–00:14:18]`）**：单线程上限 `255` 寄存器，`B200` 单 SM 上限约 `65,536` 寄存器与 `64` 个驻留 Warp。现场推算：`128` 线程/块 × `160` 寄存器/线程 = `20,480` 寄存器/块，单 SM 最多并发 `3` 块 = `12` 个 Warp，占用率 `12 / 64 = 18.75%`（口播约 `18%`）；但指出低占用率未必差——**Thread Coarsening**（每条线程处理 `8` 个元素）可减少调度开销。
  3. **共享内存 32 路存储体冲突（`[00:14:21–00:16:48]`）**：Shared Memory 划分为 `32` 个 `4B` 宽的 Bank，32 线程同拍竖读同一列会挤进同一 Bank 串行排队（32-way bank conflict），矩阵乘转置时靠 **Swizzling** 化解。
  4. **HBM 访存合并（`[00:16:51–00:18:13]`）**：Warp 访存合并为 `32–128` 字节缓存行事务，连续横读 `M[0,0..31]` 一次满载，按列跨步读则大量浪费带宽。
  5. **波次量化 Wave Quantization（`[00:18:15–00:21:35]` & L86–90）**：在 **`148` SMs** 芯片上发射 **`160`** 个块时，第一波跑满 `148` 块，第二波仅剩 `12` 块，导致 `136` 个 SM 闲置空转（经验法则：块数整除 SM 数或 `>= 4× #SMs`）。
- **`lecture_06.py` L36–50（三大算子阶梯与五种写法总览）**：围绕 `GELU`（逐元素）、`Softmax`（行归约）与 `MatMul`（复杂分块聚合），对比 Manual PyTorch、Built-in、`torch.compile`、CUDA C++ 与 Triton 五种写法。

---

## Act 2 · 科学测速与火焰图解剖：Benchmarking vs Profiling · Scientific Measurement: Benchmarking Scaling vs PyTorch Profiling

- **`[00:21:55–00:23:52]` & `lecture_06.py` L98–160（拒绝纸面参数与科学闭环）**：硬件规格表只是宣传册，真实性能取决于软件栈、硬件与数据尺寸：*"You benchmark and profile your code. You make changes and you benchmark and profile your code again."* 构建多层 `Linear -> GELU` 的 `MLP` 前反向测试基准。
- **`[00:23:53–00:25:34]` & `lecture_06.py` L161–172, L234–256（手写 `benchmark` 的两大陷阱：预热与同步屏障）**：揭露朴素 `time.time()` 测 GPU 的两大失真源——首次调用的惰性 JIT 编译/缓存冷启动（必须先跑 `num_warmups`），以及 GPU 异步队列发射（必须在计时边界调 **`torch.cuda.synchronize()`** 或使用起止 `CUDA Events` `record()` 同步等待，再对多轮 `num_trials` 取均值），先用 `time.sleep(50 / 1000)` 校准。
- **`[00:25:35–00:26:23]` & `lecture_06.py` L173–232（方阵乘法平底地板与 MLP 四轴缩放）**：在 `(1024, 2048, 4096, 8192, 16384)` 上测方阵乘法——大矩阵遵循 $O(N^3)$ 增长，但在 `B200` 上维度低于约 `2000` 时呈现水平常数地板（小矩阵喂不饱大 GPU，受限于固定启动开销）；对 `MLP` 分别缩放 `num_steps`、`num_layers`（严格线性）与 `batch_size`、`dim`（因核函数切换呈现非均匀折线），并补充 `torch.utils.benchmark` / `do_bench`。
- **`[00:26:25–00:30:11]` & `lecture_06.py` L259–356（`torch.profiler` 解剖算子底层与破译 CUTLASS 核函数名）**：
  - 对比端到端 `Benchmarking` 与透视内部的 `Profiling`（`ProfilerActivity.CPU` + `ProfilerActivity.CUDA`）：剖析器不仅揭示耗时热点，更能照出底层真实调用的 CUDA 核函数。
  - 剖析 `sleep`（纯 CPU）与 `a + b`（CPU 调 `cudaLaunchKernel`，GPU 跑 `at::native::vectorized_elementwise_kernel<..., CUDAFunctor_add>`）。
  - 剖析 `a @ b` 在 `dim=2048` 与 `dim=128` 下的动态分派：核函数名本身编码了实现细节——`A100` 上如 `cutlass_80_simt_sgemm_256x128_8x4_nn_align1`，课堂 `B200` 上如 `cutlass_sm100_..._f32_f32_64x64x16`（缩至 `128×128` 时自动切为 `32x32x16`），依次对应 **CUTLASS 库、架构代号（`sm80` Ampere / `sm100` Blackwell）、精度与片上分块尺寸**！
  - 剖析复合算子 `torch.cdist(a, b)`（展开为矩阵乘 `GEMM` 加范数小核函数）、`F.gelu(a + b)` 与 `F.softmax(a + b)`（各自裂变为 `add` + `gelu`/`softmax` 两颗核函数），导出 `64` 层 `MLP` 调用栈火焰图（`with_stack=True`），并衔接大作业二使用的 **NVIDIA Nsight Systems (`nsys`)**。

---

## Act 3 · 算子融合动机与手写 CUDA C++ 核函数：`GELU` 实战 · Kernel Fusion & Writing Raw CUDA C++ via `load_inline`

- **`[00:30:14–00:34:20]` & `lecture_06.py` L357–405, L863–870（仓库与工厂比喻及手动版 vs 内置版 GELU 悬殊对比）**：引用 Horace He 经典文章 *Making Deep Learning Go Brrrr* 的 **Warehouse (DRAM/HBM) vs Factory (SRAM)** 比喻。在 `16,384 × 16,384` 单精度张量（`1 GiB`）上对比 `manual_gelu(x)` 与 `F.gelu(x, approximate="tanh")`：两者数值完全一致，但 `manual_gelu` 慢达数倍（A100 约 `8.1 ms` vs `1.1 ms`；B200 现场实测 `manual_gelu` 为 **`3.75 ms`** 远慢于内置版）。剖析器揭晓原因：`manual_gelu` 按计算图逐算子发射了 **8 颗独立逐元素核函数**（`mul`、`add`、`tanh` 等），每次都在 HBM 与 SM 间往返读写整块大张量；`F.gelu` 仅发射 **1 颗融合核函数 `GeluCUDAKernelImpl`**。
- **`[00:37:07–00:38:25]` & `lecture_06.py` L407–473（打开黑盒：用 `load_inline` 从零手写 C++ CUDA `gelu.cu`）**：
  - 设置排错救命开关 `os.environ["CUDA_LAUNCH_BLOCKING"] = "1"` 防止异步报错漂移。
  - 在 `gelu.cu` 中编写 `__global__ void gelu_kernel(float* in, float* out, int num_elements)`：计算全局线程下标 `int i = blockIdx.x * blockDim.x + threadIdx.x;`，加边界检查 `if (i < num_elements)`，单次读入寄存器算完整个三次多项式与 `tanh` 后单次写回 `out[i]`。
  - C++ 宿主函数校验 `is_cuda()` 与 `is_contiguous()`，调 `empty_like` 与向上取整 `cdiv(num_elements, 1024)`，以 `gelu_kernel<<<num_blocks, block_size>>>(...)` 启动，并通过 `torch.utils.cpp_extension.load_inline`（`-O2`）即时编译绑定回 Python。
  - 实测 `cuda_gelu` 合并为单核运行，速度较 `manual_gelu` 大幅跃升（A100 约 `1.8 ms`），同时剖析与内置版 `1.1 ms` 的细微差距（双精度字面量转换 vs `0.5f`/`tanhf` 及 `float4` 向量化加载），并指出一旦跨越逐元素进入共享内存协作算子，手写裸 CUDA 将急剧膨胀。

---

## Act 4 · 深入汇编底层：从 CUDA 线程视角到 Triton 块编程与 PTX 指令 · From Thread-Level CUDA to Block-Level Triton & PTX Assembly

- **`[00:38:26–00:39:55]` & `lecture_06.py` L475–497（OpenAI Triton 块级编程范式与四行职责划分表）**：介绍 OpenAI 开发的 **Triton** 语言——用 Python 编写核函数，思考单元从单个 Thread 跃升为整个 **Thread Block**。对照 `lecture_06.py` 四行表格：DRAM 访存合并（CUDA 手写 vs Triton **自动**）、共享内存管理（CUDA 手写 vs Triton **自动**）、SM 内部调度（CUDA 手写 vs Triton **自动**），唯有跨 SM 块划分（两者均 **手动**）由程序员掌控。
- **`[00:39:56–00:46:20]` & `lecture_06.py` L498–578（逐行拆解 `@triton.jit` 版 `triton_gelu_kernel`）**：
  - 宿主函数预分配 `y = torch.empty_like(x)`，按 `BLOCK_SIZE = 1024` 计算 `num_blocks = triton.cdiv(num_elements, 1024)`，以网格语法 `triton_gelu_kernel[(num_blocks,)](...)` 发射。
  - 核函数内通过 `pid = tl.program_id(axis=0)` 定位块起点 `pid * BLOCK_SIZE`，用 `tl.arange(0, BLOCK_SIZE)`（`BLOCK_SIZE: tl.constexpr`）生成 `1024` 维偏移向量 `offsets`，构造边界掩码 `mask = offsets < num_elements`，执行 `tl.load(x_ptr + offsets, mask=mask)`，利用 `tl.exp(2 * a)` 计算 `(exp - 1) / (exp + 1)` 合成 `tanh` 与 `GELU`，最终 `tl.store` 写回。强调调试用 `TRITON_INTERPRET=1`、测速必切回 `TRITON_INTERPRET=0`。
- **`[00:47:43–00:57:12]` & `lecture_06.py` L580–608（回应课堂追问：现场导出并逐行研读 PTX 虚拟汇编）**：
  - 学生追问 Python 代码如何跑在 GPU 上、数据进共享内存还是寄存器、以及 `tl.load` 是否阻塞整个 SM。
  - Percy 从 `kernel.cache` 导出真实 **PTX（Parallel Thread Execution）** 汇编代码现场解读：① 线程块抽象已编译拆解为单线程指令，靠特殊寄存器 **`%ctaid.x`**（块号）与 **`%tid.x`**（线程号）区分身份；② **`ld.global`** 直接把 HBM 数据读入单线程浮点寄存器 **`%f*`**（地址存整数寄存器 **`%r*`**），逐元素算子完全无需经过共享内存；③ **自动线程粗化（Thread Coarsening）**——编译器自动安排 **单条硬件线程同时处理 `8` 个元素**（`128` 线程包揽 `1024` 块）；④ 经 `mul.f32`、`fma.rn.f32`、`ex2.approx` 与除法计算后由 **`st.global`** 写回，而 `ld.global` 等待期间由 SM 硬件 Warp Scheduler 零成本切换其他驻留 Warp 隐藏延迟。

---

## Act 5 · 不写核函数行不行？`torch.compile` 魔法与五大实现横评 · Can Compilers Do It All? `torch.compile` & The 5-Way Showdown

- **`[00:31:28–00:36:48]` & `lecture_06.py` L612–639（一行 `torch.compile` 自动生成融合 Triton 核函数）**：测试第五种路径 `compiled_gelu = torch.compile(manual_gelu)`。剖析器揭示：原本 `manual_gelu` 的 8 颗碎裂核函数被 PyTorch 编译栈（`TorchDynamo` 抓图 + `AOTAutograd` 前反向追踪 + `TorchInductor` 代码生成）自动合并为 **单颗融合 Triton 核函数**（`triton_poi_fused_add_mul_tanh_0`）！通过 `TORCH_LOGS="output_code"` 可见其自动生成的 `@triton.jit` 源码与手写版结构高度一致。
- **`lecture_06.py` L515–532, L628–638 & `[00:31:49–00:36:48]`（五路 GELU 性能大横评与带宽屋顶线验证）**：在 `16,384 × 16,384` 大张量上同台实测五种实现——未融合 `manual_gelu` 垫底（A100 `~8.1 ms`，B200 `3.75 ms`），而四路融合方案（手写 CUDA、手写 Triton、`torch.compile`、内置 `F.gelu`）全部获得 `5–7×` 加速并聚拢在物理显存带宽极限（搬运 `2.15 GB` 数据的光速地板约 `1.1 ms` @ A100）附近；解答四者间零点几毫秒细微差距的成因。
- **工程边界辨析（何时用 `torch.compile` vs 何时必须手写 Triton）**：肯定 `torch.compile` 在逐元素算子链融合及自动生成反向传播核函数上的巨大红利（同时提醒预热剔除首步编译耗时、防动态形状重编译风暴）；点明遇到 Python 图断裂（Graph Breaks）以及需要跨矩阵乘与归约重构片上分块算法（如 64K 长序列下避免落盘 $N \times N$ 矩阵的 **FlashAttention**）时，自动编译器无法凭空发明新分块算法，仍需手写 Triton 核函数。

---

## Act 6 · 进阶挑战：用 Triton 手写单行融合 `Softmax` 核函数 · Beyond Elementwise: Fused Row-Wise Softmax in Triton

- **`[00:57:39–01:00:20]` & `lecture_06.py` L641–657, L697–718（从逐元素迈向行归约与 `8MN vs 2MN` 显存账本）**：转向注意力与概率层核心算子 **Softmax**。演示 `[[5, 5, 5], [0, 0, 100]]` 说明减去行最大值 `x_max` 防指数上溢 `NaN` 的必要性；逐行核算 `manual_softmax` 在 $M \times N$ 矩阵上的显存流量：`max`（`MN`读+`M`写）+ `sub`（`MN+M`读+`MN`写）+ `exp`（`MN`读+`MN`写）+ `sum`（`MN`读+`M`写）+ `div`（`MN+M`读+`MN`写）= **`5MN + M` 次读取 + `3MN + 2M` 次写入（约 `8MN`）**，对比理想单读单写 **`2MN`** 存在 **4 倍理论带宽提速空间**！
- **`[01:00:23–01:04:28]` & `lecture_06.py` L721–763（单行映射单块与 `-inf` 掩码填充绝技）**：
  - 网格设计：因跨块无共享内存而各行彼此独立，令 **1 个 Triton 线程块负责矩阵的 1 整行**（`grid = (M,)`），设 `BLOCK_SIZE = triton.next_power_of_2(N)` 使整行装入单个 SM。
  - 二维步长寻址：`x_start_ptr = x_ptr + row_idx * x_row_stride` 配合 `col_offsets = tl.arange(0, BLOCK_SIZE)`。
  - 边界掩码关键细节：`tl.load(x_ptrs, mask=col_offsets < num_cols, other=float("-inf"))`——越界槽位必须填 **`-inf`（负无穷）** 而非 `0.0`，确保对 `tl.max` 完全隐形且经 `tl.exp(-inf) == 0.0` 后不污染分母求和！
  - 片上四行闭环：在片上一次完成减峰值、求指数、行求和与相除后单次 `tl.store` 写回。
- **`[01:04:30–01:05:25]` & `lecture_06.py` L670–695（四路 Softmax 实测、PTX 蝴蝶洗牌指令与超长行悬崖）**：对比 `manual_softmax`（5 颗核函数）与 `compiled` / `pytorch` / `triton`（全为单颗融合核函数）；检视 PTX 中跨线程归约生成的硬件蝴蝶洗牌指令 `shfl.sync.bfly`；回答按列 Softmax 步长互换追问，并引出当列数 $N$ 超出单块片上 SRAM 容量（如长上下文序列）时的物理瓶颈。

---

## Act 7 · 硬件边界、分块归约与 Assignment 2 实战路线图 · SRAM Ceilings, Tiled MatMul & Assignment 2 Kernel Engineering

- **`[01:05:28–01:11:50]`（突破单块容量上限：Baby Tiling 循环行求和与 Blocks vs Tiles 辨析）**：当一行（如 `4,096+` 列）装不进 `BLOCK_SIZE = 1,024` 时，Percy 现场演示带块内 `for` 循环的 `row_sum_kernel`——仍由 1 个块负责 1 行，分瓦片（Tiles）依次加载累加进片上向量 `acc`（演示 `[3,1,4,1] + [5,9,2,6] -> [8,10,6,7]`），循环结束后执行 `tl.sum(acc, axis=0)` 写出标量。严格区分空间并行的 **Blocks** 与块内时间串行复用的 **Tiles**，并自然过渡到动态重缩放运行峰值的单遍 **Online Softmax**。
- **`[01:11:55–01:22:05]` & `lecture_06.py` L765–825（压轴大戏：二维分块矩阵乘法、尾声融合与 L2 超组重排）**：
  - 三层递进剖析 $C = A \times B$：① 单元素朴素核函数产生 $O(MKN)$ 次 HBM 读取（`C4` 与 `C5` 重复从 HBM 读同行 `A`），算术强度跌至常数 $O(1)$；② 无限共享内存理想模型仅需 $MK + KN$ 次读取、算术强度达 $O(N)$，但受限于 `~200 KB` 片上 SRAM 无法实现；③ **二维分块 Tiling**（*"globally look like the naive approach, locally look like the idealized approach"*）——每个块负责输出瓦片 `(BLOCK_M, BLOCK_N)`，沿 `K` 轴循环将 `A`、`B` 瓦片装入共享内存调用张量核 **`tl.dot(a, b)`** 累加至 FP32 `acc`，算术强度跃升至 $O(\text{Tile Size})$；写出前顺手施加 `ReLU` / `GELU` 即获零额外带宽的 **尾声融合（Epilogue Fusion）**。
  - **L2 缓存分组发射优化（`lecture_06.py` L806–814）**：计算 `9` 个输出瓦片（设 `K` 深 `9` 块）时，`1 × 9` 按行横扫需从 HBM 加载 `9 + 81 = 90` 块，而排成 `3 × 3` 方阵分组发射（`GROUP_SIZE_M`）仅加载 `27 + 27 = 54` 块，立省 **40%** 显存流量！
- **`[00:57:58–00:58:04]` & `[01:22:12–01:26:33]`（衔接大作业二 FlashAttention-2、算子生态问答与第七讲预告）**：串联融合 + Online Softmax + 分块 `tl.dot` 指向 Assignment 2 核心实战——用 Triton 手写前反向 **FlashAttention-2** 并封装进自定义 `torch.autograd.Function`（仅存 $O(N)$ `logsumexp` 向量 `L`）；回应问答梳理 **Triton**、斯坦福 **ThunderKittens**、英伟达 **CuTe / CUTLASS**、**Pallas** 与 **PTX** 的定位权衡；总结单卡优化第一性原理并交棒 **Lecture 7 多 GPU 分布式并行**。
