# 分镜 · L06 完整原课 44 分钟正片版（手写算子核函数：性能剖析、CUDA 与 Triton 实战）

> **体量与风格**：7 幕 · 84 镜 · 约 44 分钟完整 3Blue1Brown 深度正片。严格遵守 `VISUAL_CONSTITUTION_v2.md` 与 `src/theme/palette.ts`（纯黑底 `#000000` + 16+1 标准 3B1B 色板），**英文原声 (`Orus`) + 纯中文字幕 + 画面关键术语中英对照**。全程零 3D 立方体、零圆角卡片、零胶囊徽章、零汉字描边动画，相邻镜号连续复用演化几何装置。

---

## Act 1 · 撕开抽象黑盒：硬件参数演进与五种核函数写法全景 · Tearing Open PyTorch: GPU Specs & Five Ways to Write a Kernel

1. **`from_gpu_concepts_to_live_kernels`**（Act 1.1 · `prose`）
   - **视觉装置**：纯黑 #000000 画布中央悬浮一座占宽 74% 的直角通透琉璃可执行脚本窗 `lecture_06.py`（fillOpacity: 0.34，2px #19B5FE 描边，#FFFFFF 薄等宽源码），左侧 L05 宏观屋顶线微缩轮廓压暗至 opacity: 0.18 退居背景；伴随激光切线横向剖开顶层 `torch.nn.functional` 外壳，内部逐层亮起 `Profiler`（#FFD43B）、`CUDA C++`（#F25C3B）、`Triton`（#2EC492）与 `PTX ISA`（#B87BFF）四层锐利扁平结构层，右上角同步点亮 `Assignment 2: Systems` 启动标牌。
   - **双语锚点**：撕开黑盒 · Tearing Open PyTorch | 可执行代码课 · `lecture_06.py` | 系统大作业 · Assignment 2 Launch

2. **`gpu_generations_a100_h100_b200`**（Act 1.2 · `number`）
   - **视觉装置**：0.4s 平滑推镜展开三代英伟达旗舰芯片横向标尺台（#666666 基准轴线，占宽 78%）：自左向右并列三座扁平直角琉璃芯片框 `A100`、`H100`、`B200`，上方实时回显 `torch.cuda.get_device_properties(0)` 探针；上半区三组青蓝 #19B5FE A 类实心条对比 SM 数量（`108` → `132` → `148 SMs`，高度平缓稳定），下半区三座亮金 #FFD43B 实心柱陡峭跃升标定片外 HBM 带宽直至 `B200: 8 TB/s`。
   - **双语锚点**：流式多处理器 · `108 → 148 SMs` | 跨代硬件探针 · `get_device_properties` | 显存带宽跃升 · `8 TB/s HBM`

3. **`sm_sram_registers_l1_l2_hierarchy`**（Act 1.3 · `number`）
   - **视觉装置**：镜头连续推入右侧 `B200` 芯片内第 0 号 SM 截面，构建左容量、右速率严格反向倒挂的双向水平漏斗（A 类实心色块，fillOpacity: 0.88，1.5px #FFFFFF 锐边）：最顶层翠绿 #2EC492 `Registers: 65,536 × 32-bit = 256 KB/SM`（极窄容量、最长速率条）；第二层亮青 #58C4DD 同源物理 SRAM 一分为二——左半程序员可控 `Shared Memory`、右半硬件托管 `L1 Cache`（`164–256 KB`）；第三层紫色 #B87BFF 全芯片共享 `L2 Cache`；最底层深蓝 #29ABCA 宽阔 `HBM`（`80–192 GB`，最短相对速率条）。
   - **双语锚点**：寄存器堆 · `256 KB Registers/SM` | 同源片上内存 · `Shared Mem & L1 SRAM` | 容量速率倒挂 · Size vs Bandwidth

4. **`execution_hierarchy_threads_blocks_grids`**（Act 1.4 · `prose`）
   - **视觉装置**：保留右侧存储层级作对照，左半区自下而上生长出三级扁平锐利嵌套几何网格：单根亮金 #FFD43B 垂直计算箭头标定 `Thread f(i)`（直连私有寄存器）→ 多根箭头收拢进翠绿 #2EC492 2px 描边方框 `Thread Block / CTA`（整块映射进单个 SM 框内）→ 多座方框阵列排成青蓝 #19B5FE 外框 `Grid`；底部以 opacity: 0.22 低调勾勒 `Thread Block Clusters` 与 `Tensor Memory` 硬件虚线注记。
   - **双语锚点**：单点线程 · `Thread f(i)` | 并发线程块 · `Thread Block (CTA)` | 全局发射网格 · `Kernel Grid`

5. **`why_thread_blocks_exist`**（Act 1.5 · `prose`）
   - **视觉装置**：沿用三级执行网格分上下双轨对比通信代价：上轨 `Elementwise (GELU)` 压暗至 opacity: 0.20，各亮金线程箭头彼此独立直落到底；下轨 `Coupled Ops (Softmax / MatMul)` 高亮聚焦——若无线程块，四条珊瑚红 #E84C5C 跨线程折线被迫下探到底层慢速 `HBM` 往返阻塞；随即翠绿 #2EC492 `Thread Block` 框合拢锁入单个 SM，四条通信弧线瞬间收短为片上 `Shared Memory` 内部高速直连脉冲！
   - **双语锚点**：独立逐元素 · Independent `f(i)` | 片外绕行灾难 · Slow HBM Detour | 片上协作共享 · On-Chip Shared Memory

6. **`warps_divergence_and_zero_cost_switching`**（Act 1.6 · `number`）
   - **视觉装置**：推镜放大单个线程块内部，将 64 条线程精准切为两排各 32 格的 A 类亮青 #58C4DD 锁步阵列 `Warp 0 (32 Threads)` 与 `Warp 1 (32 Threads)`。左半区演示 `if (cond) A else B` 分支分叉：奇数格跑珊瑚红 `Branch A` 时偶数格全灭等待，随后交替串行；右半区展开 SM 多驻留线程束甘特条：当 `Warp 0` 撞上深蓝 `HBM Load (~100+ Cycles)` 停顿时，零宽度亮金 #FFD43B 切换闪电在 `0 Cycles` 内切入 `Warp 1` 满载点亮翠绿 `Tensor Core` 块。
   - **双语锚点**：三十二线程束 · `32-Thread Warp` | 分支串行分化 · Control Divergence | 零开销切束藏延迟 · Zero-Cost Warp Switch

7. **`register_occupancy_riddle_q`**（Act 1.7 · `question`）
   - **视觉装置**：0.4s 切入 B200 单颗 SM 资源算账实验台：顶部横置两道硬上限标尺——青蓝 `Max Registers = 65,536`（单线程上限 `≤ 255`）与亮金 `Max Resident Warps = 64`。左侧悬停一枚待装入的通透琉璃线程块模板 `128 Threads (4 Warps) × 160 Regs/Thread`，右侧 64 格线程束槽位上方亮起闪烁问号 `Active Warps / 64 = ?%`。伴随提问尾音落下，画布底部中央亮起高可见度 #FFD43B 金色圆弧思考计时器。
   - **双语锚点**：寄存器硬上限 · `65,536 Regs / SM` | 单块重度消耗 · `128 × 160 Regs` | 活跃束占用率 · Warp Occupancy?

8. **`eighteen_percent_occupancy_and_coarsening`**（Act 1.8 · `reveal`）
   - **视觉装置**：揭晓瞬间，左侧线程块算出单块账单 `128 × 160 = 20,480 Regs`（#F25C3B 实心条），连续三块依次塞入 `65,536` 寄存器槽至 `61,440` 后，第四块被珊瑚红 #E84C5C 剩余空间不足栅栏弹回！右侧 64 格线程束槽仅点亮前 `3 × 4 = 12` 格翠绿 #2EC492 活跃块，跳出精确读数 `12 / 64 = 18.75% (~18%)`。紧接着右下方双轨对比翻转认知：粗化后的单线程连吞 `8` 枚亮金元素格（`Thread Coarsening ×8`），总调度开销骤降反超细碎高占用率方案！
   - **双语锚点**：三块封顶 · `3 Blocks = 61,440 Regs` | 十八点七五占用率 · `18.75% Occupancy` | 线程粗化权衡 · `8× Thread Coarsening`

9. **`shared_memory_32_way_bank_conflicts`**（Act 1.9 · `number`）
   - **视觉装置**：聚焦片上 `Shared Memory` 内部结构，横向铺开 `Bank 0` 至 `Bank 31` 共 32 列锐利扁平通道（每列标 `4 Bytes`）。上半拍绿色模式：32 条线程水平横读第 0 行，32 道翠绿 #2EC492 光束一对一精准落入 32 个独立存储体，`1 Cycle` 全通；下半拍红色警报：32 条线程垂直竖读第 0 列，32 道珊瑚红 #E84C5C 光束全部挤入最左端 `Bank 0` 排成纵向长队（标 `32-Way Bank Conflict!`），旁附对角交错色块示意 `Swizzling` 错位疏导。
   - **双语锚点**：三十二路存储体 · `32 × 4B Banks` | 同列排队阻塞 · `32-Way Conflict` | 地址交错重排 · Memory Swizzling

10. **`hbm_memory_coalescing_cache_lines`**（Act 1.10 · `number`）
    - **视觉装置**：镜头拉向片外 `HBM` 接口，上下两条 `128-Byte Cache Line` 传输框并行对比：上框 `Coalesced Row Read` 中，`Thread 0..31` 紧挨着点亮连续单元 `M[0, 0..31]`，合成单次高饱和翠绿 #2EC492 满载突发包直入 SM（有效率 `100%`）；下框 `Un-coalesced Column Stride` 中，每条线程跨行只摘取漫长深蓝缓存行最左端 1 格，其余 31 格化作暗灰 #666666 废料丢弃，带宽计拉响珊瑚红 #E84C5C 警报。
    - **双语锚点**：缓存行突发包 · `32–128B Cache Line` | 连续合并满载 · Full Coalescing | 跨步读取浪费 · Strided Bandwidth Waste

11. **`wave_quantization_148_sms_tail_effect`**（Act 1.11 · `number`）
    - **视觉装置**：拉回全芯片调度俯瞰阵列：画布铺开 `148` 格扁平锐利 `B200 SMs` 矩阵。当发射 `160 Thread Blocks` 时，上半阶段 `Wave 1` 全部 `148` 格瞬间点亮高饱和亮青 #58C4DD 满负荷齐跑；进入下半阶段 `Wave 2`，仅左上角 `12` 格亮起亮金 #FFD43B，其余整整 `136` 格 SM 压暗至 opacity: 0.14 空转干等（标 `Tail Effect!`），底部浮现工程准则 `num_blocks % #SMs == 0` 或 `≥ 4 × #SMs`。
    - **双语锚点**：波次尾部空转 · Wave Quantization | `148 SMs vs 160 Blocks` | 整除或四倍准则 · `≥ 4× #SMs Rule`

12. **`three_workloads_five_implementations_map`**（Act 1.12 · `prose`）
    - **视觉装置**：清空画布升起统摄全片的 `3 × 5` 二维实战全景矩阵（占安全区宽 80%、高 68%，通透琉璃格配 2px 锐边，无圆角）：纵轴三级算子难度拾级而上——`GELU (Elementwise, #58C4DD)` → `Softmax (Row Reduction, #FFD43B)` → `MatMul (2D Tiling, #F25C3B)`；横轴五列实现路径——`Manual PyTorch` · `Built-in` · `torch.compile` · `CUDA C++` · `Triton`，底端贯穿一条紫色 #B87BFF `Profiler & PTX Ground Truth` 底座。
    - **双语锚点**：三大算子阶梯 · GELU · Softmax · MatMul | 五种实现路径 · 5 Kernel Paths | 汇编级实证 · Profiler & PTX Truth

---

## Act 2 · 科学测速与火焰图解剖：Benchmarking vs Profiling · Scientific Measurement: Benchmarking Scaling vs PyTorch Profiling

13. **`spec_sheets_lie_measure_everything`**（Act 2.1 · `prose`）
    - **视觉装置**：Act 2 四秒章卡过后，左侧一张印着峰值算力的浅灰宣传页轮廓压暗至 opacity: 0.18 退场，画布中央点亮高饱和闭环几何飞轮（2px #FFD43B 与 #19B5FE 锐利折线箭头连接三座直角琉璃框）：`Benchmark & Profile` → `Optimize Code` → `Verify Again`。右半区同步立起实验靶机 `MLP(dim, num_layers)` 扁平层叠框（交替排列 `#19B5FE Linear` 与 `#2EC492 GELU` 模块，双向贯穿前反向箭头）。
    - **双语锚点**：拒绝纸面玄学 · Measure Real Silicon | 测速剖析闭环 · Profile → Edit → Profile | 实验靶机 · `Linear + GELU` MLP

14. **`async_cuda_trap_q`**（Act 2.2 · `question`）
    - **视觉装置**：上下双轨揭示朴素 `time.time()` 测算 `16,384 × 16,384` 矩阵乘的两大诡异读数：上轨 CPU 时间针刚走过 `a @ b` 立即停表跳出荒谬的亮青 `0.012 ms`（而下方 GPU 轨道实心橙色长条才刚刚起步！）；下轨首次冷启动调用拉出一条超长珊瑚红 #E84C5C `380 ms` 慢速柱，后续调用却骤缩至几十毫秒。两处异常同时框上金色虚线问号，底部中央浮现 #FFD43B 金色圆弧思考计时器。
    - **双语锚点**：异步秒回假象 · Fake `0.01 ms`? | 首轮冷启动暴涨 · Slow First Call? | 朴素计时陷阱 · Why `time.time()` Lies?

15. **`warmup_synchronize_and_cuda_events`**（Act 2.3 · `reveal`）
    - **视觉装置**：揭晓瞬间在双时间轴上竖起两道贯穿全高的亮金 #FFD43B 同步铁闸 `torch.cuda.synchronize()`（同步展示 `cuda.Event` 起止打点记录器）！左侧预热区 `num_warmups` 将暗橙色 JIT 编译与显存池初始化剥离在计时窗之外，右侧稳态区连续跑满 `num_trials = 3..5` 条等宽翠绿 #2EC492 实心耗时条取均值 `mean(times)`，左下角 `sleep(50 ms) → 50.05 ms` 校准灯亮绿通过。
    - **双语锚点**：预热剥离编译 · Warmup Iterations | 同步屏障锁止 · `cuda.synchronize()` | 多轮稳态均值 · CUDA Events & Trials

16. **`matmul_scaling_cubic_vs_small_shape_floor`**（Act 2.4 · `number`）
    - **视觉装置**：展开双对数方阵乘法实测缩放坐标台（横轴 `dim = 1024..16384`，纵轴耗时 `ms`，#666666 轴线）：右半区 `4096 → 8192 → 16384` 实测亮金 #FFD43B 数据点紧贴陡峭的 `O(N³)`（`8× per 2× dim`）理论斜线攀升；左半区 `dim ≤ 2048` 区间却突然拐平撞上一道醒目的珊瑚红 #E84C5C 水平平底地板 `Launch & Underfilled SM Floor`，下方微缩芯片格直观显示小矩阵仅点亮寥寥几格 SM。
    - **双语锚点**：大尺寸三次方 · `O(N³)` Cubic Scaling | 小矩阵平底地板 · Flat Floor `< 2048` | 启动与空转开销 · Launch Overhead Bound

17. **`mlp_four_axis_scaling_experiments`**（Act 2.5 · `number`）
    - **视觉装置**：四宫格扁平直角坐标台同步呈现 `run_mlp` 四轴 `2×..5×` 缩放曲线：左上 `num_steps` 与右上 `num_layers` 绘出笔直如尺的亮青 #58C4DD 线性斜线；左下 `batch_size` 与右下 `dim` 则呈现出带突变折角的橙金 #F25C3B 阶梯曲线，转折点处标注底层核函数切换与波次跳变，底部配 `#B0B8C4` 注记：`torch.utils.benchmark` · `triton.testing.do_bench`。
    - **双语锚点**：步数层数严格线性 · Linear in Steps & Layers | 批宽阶梯跳变 · Non-Linear Tile Jumps | 工业测速套件 · `do_bench`

18. **`benchmarking_blackbox_vs_profiling_xray`**（Act 2.6 · `prose`）
    - **视觉装置**：左右对称对比两件系统武器：左半区 `Benchmarking` 是一只封闭实心青蓝方盒，仅在右端吐出单一总耗时读数 `Total: 14.2 ms`；右半区 `torch.profiler.profile` 化作一束锐利亮金 #FFD43B X 光扫描线穿透方盒，内部按 `cuda_time_total` 高低整齐排列出五条彩色核函数明细柱（同步监听 `ProfilerActivity.CPU` 与 `ProfilerActivity.CUDA`）。
    - **双语锚点**：端到端黑盒总表 · End-to-End Wall Time | 内部透视光片 · `torch.profiler` X-Ray | 双轨活动追踪 · CPU + CUDA Activities

19. **`profiling_sleep_and_elementwise_add`**（Act 2.7 · `prose`）
    - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 真实终端剖析表切面（1px #C8C6BE 细框，右下角 18px 宋体标注 `PyTorch Profiler Output · lecture_06.py`）：上表 `sleep` 显示 `Self CPU: 100.0% · CUDA: 0 us`；下表 `add (2048×2048)` 用青蓝高亮 CPU 发射行 `cudaLaunchKernel`，用翠绿高亮底部真正干活的 GPU 核函数长名 `at::native::vectorized_elementwise_kernel<..., CUDAFunctor_add>`。
    - **双语锚点**：宿主入队调用 · `cudaLaunchKernel` | 原生向量化加法 · `CUDAFunctor_add` | 一行加号一核函数 · 1 Op = 1 Kernel

20. **`cutlass_kernel_names_decode_the_algorithm`**（Act 2.8 · `number`）
    - **视觉装置**：0.4s 回归纯黑 #000000 密码破译台，中央横向拉出两串真实矩阵乘核函数名并按字段切分着色框：`cutlass`（#19B5FE 线性代数库） | `sm80 / sm100`（#B87BFF Ampere A100 vs Blackwell B200 架构） | `sgemm / f32`（#2EC492 单精度矩阵乘） | `256x128` 及 `64x64x16 → 32x32x16`（#FFD43B 高亮片上瓦片形状）！当右侧矩阵尺寸从 `2048` 缩至 `128` 时，末端金色分块尺寸框现场跳变缩小。
    - **双语锚点**：核函数名密码本 · Kernel Name Anatomy | 架构代号 · `sm80` (A100) vs `sm100` (B200) | 动态分块切换 · `64×64×16 → 32×32×16`

21. **`profiling_composite_cdist_surprise`**（Act 2.9 · `prose`）
    - **视觉装置**：双区联动拆解复合函数 `torch.cdist(a, b)`：左上展开代数恒等式 `‖a - b‖² = ‖a‖² + ‖b‖² - 2 a bᵀ`；下方剖析耗时条并非低效逐对循环，高达 80%+ 宽度被一块高饱和翠绿 #2EC492 `cutlass GEMM (-2abᵀ)` 张量核色块占据，两端仅镶嵌极窄的青蓝 `norm / pow / copy` 辅助小核函数。
    - **双语锚点**：欧氏距离展开 · Algebraic Expansion | 借力矩阵乘核心 · Dominated by `GEMM` | 复合算子透视 · Under-the-Hood Decomposition

22. **`profiling_gelu_and_softmax_unfused_boundary`**（Act 2.10 · `prose`）
    - **视觉装置**：并列剖析 `F.gelu(a + b)` 与 `F.softmax(a + b, dim=-1)`：每条流水线中间都竖起一道刺眼的珊瑚红 #E84C5C `HBM Round-Trip Wall`！左侧 `CUDAFunctor_add` 算完 `a + b` 被迫将整块中间张量写入底部深蓝 HBM 池，右侧 `GeluCUDAKernelImpl` 或 `cunn_SoftMaxForward` 再重新从 HBM 把它捞回片上，清晰暴露出算子拼接处的带宽漏水口。
    - **双语锚点**：两颗独立核函数 · 2 Separate Launches | 中间结果落盘 · Intermediate HBM Write | 算子边界漏水 · Unfused Boundary

23. **`mlp_flame_graph_and_backward_dominance`**（Act 2.11 · `number`）
    - **视觉装置**：全屏展开占宽 82% 的 `64-Layer MLP` 扁平锐利火焰图（`with_stack=True`，自下而上堆叠调用栈矩形，零圆角）：左翼青蓝 #19B5FE `forward()` 占约三分之一总宽，右翼深橙 #F25C3B `backward()` 占整整三分之二总宽（精准印证 `2ND : 4ND = 1 : 2`），顶层密集排列宽阔 `aten::mm` 矩阵乘块与夹缝中的紫红 #DF5296 `gelu / gelu_backward` 细条。
    - **双语锚点**：调用栈火焰图 · Stack Flame Graph | 反向耗时双倍 · `Backward ≈ 2× Forward` | 矩阵乘夹逐元素 · GEMM + GELU Slivers

24. **`nsight_systems_timeline_bridge`**（Act 2.12 · `prose`）
    - **视觉装置**：火焰图平滑演变为双层水平时间轴（对应大作业二 `Nsight Systems / nsys` 视图）：上层 `CPU Python Thread` 快速射出一串细密发射脉冲，下层 `GPU CUDA Stream` 紧随排列执行块；前半段标出一处意外 `.cpu()` 引发的珊瑚红 #E84C5C 同步断流空泡，后半段放大一串密集碎裂的逐元素小核函数锯齿，镜头推近锯齿引爆 Act 3 算子融合主题。
    - **双语锚点**：纳秒级双轨时间轴 · Nsight Systems (`nsys`) | 宿主同步气泡 · Host-Device Sync Bubble | 琐碎核函数风暴 · Tiny-Kernel Thrashing

---

## Act 3 · 算子融合动机与手写 CUDA C++ 核函数：`GELU` 实战 · Kernel Fusion & Writing Raw CUDA C++ via `load_inline`

25. **`warehouse_dram_vs_factory_sram_analogy`**（Act 3.1 · `prose`）
    - **视觉装置**：Act 3 四秒章卡过后，纯黑 #000000 画布构建鲜明的几何空间比例模型（致敬 Horace He）：左侧矗立占高 72% 的巨型深蓝 #29ABCA 矩形 `Warehouse: Off-Chip HBM (80–192 GB)`，中间横亘细长狭窄的珊瑚红 #E84C5C 跨片传输桥，右侧停靠精巧高饱和亮金 #FFD43B 锐边操作台 `Factory Workbench: On-Chip SRAM & Regs (~256 KB)`，直观呈现容量与搬运距离的悬殊反差。
    - **双语锚点**：远端显存巨仓 · HBM Warehouse | 片上高速工台 · SRAM & Regs Factory | 窄桥搬运瓶颈 · Bandwidth Bottleneck

26. **`gelu_tanh_formula_and_two_pytorch_versions`**（Act 3.2 · `number`）
    - **视觉装置**：双区联动展示 `GELU` 近似算式与曲线：左区平滑绘出翠绿 #2EC492 `GELU(x)` 非线性激活曲线，顶栏点亮公式 `0.5x · (1 + tanh(0.79788456 · (x + 0.044715 x³)))`；右区上下并列两枚通透琉璃代码框——上框 `manual_gelu(x)`（纯 Python 加乘与 `torch.tanh`），下框 `F.gelu(x, approximate='tanh')`，底部亮起翠绿 `torch.allclose == True` 校验灯。
    - **双语锚点**：双曲正切近似 · Tanh-Approx GELU | 手写算式 vs 内置版 · `manual_gelu` vs `F.gelu` | 数值完全等价 · `allclose == True`

27. **`eight_roundtrips_hbm_disaster_q`**（Act 3.3 · `question`）
    - **视觉装置**：主舞台送入一块标着 `16,384 × 16,384 FP32 = 1.07 GB (1 GiB)` 的青蓝矩阵块分流进入上下两条赛道：下道 `F.gelu` 闪电冲线定格在翠绿 `1.1 ms (A100)`；上道 `manual_gelu` 却沉重拖行至珊瑚红 #E84C5C `8.1 ms (A100) / 3.75 ms (B200)`！上方仓库与工厂窄桥间亮起一串闪烁的往返虚线与金色问号 `? Trips to HBM`，底部中央浮现 #FFD43B 金色圆弧思考计时器。
    - **双语锚点**：单块一吉字节 · `16,384² = 1 GiB` | 耗时相差七倍 · `8.1 ms vs 1.1 ms` | 往返显存几趟 · How Many HBM Trips?

28. **`profiling_manual_vs_fused_gelu_reveal`**（Act 3.4 · `reveal`）
    - **视觉装置**：揭晓瞬间，上道 `manual_gelu` 轰然拆裂为 **8 座** 串联小工坊（`mul` ×5、`add` ×2、`tanh` ×1），8 道珊瑚红 #E84C5C 读写双箭头在深蓝 HBM 仓库与工台之间疯狂拉锯 **8 个来回**（累计搬运 `~16 GiB` 显存流量）！下道 `F.gelu` 则合拢为单座亮金 #FFD43B 融合舱 `GeluCUDAKernelImpl`：仅 1 道青色读入弧、片上连跳 8 次算术光点、1 道翠绿写出弧（总流量仅 `2 GiB`）！
    - **双语锚点**：八颗碎裂核函数 · `8 Separate Kernels` | 十六吉字节拉锯 · `~16 GiB HBM Traffic` | 单通算子融合 · `1 Read + 1 Write (2 GiB)`

29. **`opening_the_black_box_cuda_execution_grid`**（Act 3.5 · `number`）
    - **视觉装置**：推镜打开融合舱底盖切入手写 C++ CUDA 网格映射图：上方一条长 `N` 的一维输入张量带被等距竖线切分为 `num_blocks` 段，每段对应下方一座宽 `block_size = 1,024` 的青蓝 #19B5FE 线程块框；放大第 `0` 号与第 `1` 号块，内部细密排列 `threadIdx.x = 0..1023` 亮金标量指针，一对一垂直锚定各自负责的唯一数组元素 `f(i)`。
    - **双语锚点**：单线程映射单元素 · 1 Thread = 1 `f(i)` | 千线程标准块 · `block_size = 1024` | 向上取整切网 · `num_blocks = cdiv(N, 1024)`

30. **`global_thread_index_and_bounds_guard`**（Act 3.6 · `number`）
    - **视觉装置**：双区联动推演 CUDA 黄金寻址与越界护栏：上方代码行高亮 `int i = blockIdx.x * blockDim.x + threadIdx.x;`，下方几何尺实时演示 `blockIdx.x=2` 跨过两整块（`2 × 1024`）再加 `threadIdx.x=5` 精准点亮全局槽位 `i = 2053`（#FFD43B）。随后镜头滑向最末尾一块：在数组终点 `num_elements` 右侧立起一道醒目珊瑚红 #E84C5C 护栏 `if (i < num_elements)`，将多出的尾部暗灰线程安全拦截在外。
    - **双语锚点**：全局平坦下标 · `blockIdx.x * blockDim.x + threadIdx.x` | 尾块越界风险 · Padded Final Block | 边界安全护栏 · `if (i < num_elements)`

31. **`register_fusion_inside_gelu_cu`**（Act 3.7 · `prose`）
    - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 源码切面（1px #C8C6BE 细框，完整呈现 `gelu.cu` 中 `__global__ void gelu_kernel` 9 行核心 C++ 代码，右下角 18px 宋体标注 `CS336 Official gelu.cu`）：右侧配单线程数据流微缩图——`in[i]` 经一次深蓝读取落入亮金寄存器 `%f`，内部高速串接 `x³ → *0.044715 → +x → *0.79788456 → tanh → *0.5x`，最终单次翠绿写出 `out[i]`。
    - **双语锚点**：设备核函数入口 · `__global__ void gelu_kernel` | 寄存器原地连算 · In-Register Polynomial | 单次读写闭环 · Zero Intermediate HBM

32. **`host_cpp_wrapper_and_triple_chevron_launch`**（Act 3.8 · `prose`）
    - **视觉装置**：0.4s 回归纯黑 #000000 宿主绑定流水线：自左向右四枚直角琉璃校验与发射站依次点亮——`TORCH_CHECK(is_cuda & is_contiguous)`（#58C4DD 安全闸）→ `torch::empty_like(x)`（#29ABCA 空输出槽）→ 高亮亮金 #FFD43B 三重尖括号语法 `gelu_kernel<<<num_blocks, block_size>>>(x.data_ptr<float>(), ...)` → 末端 `C10_CUDA_KERNEL_LAUNCH_CHECK()` 绿灯放行。
    - **双语锚点**：设备与连续断言 · `TORCH_CHECK` Guards | 三重尖括号发射 · `<<<num_blocks, block_size>>>` | 裸浮点指针 · `data_ptr<float>()`

33. **`cuda_launch_blocking_debugging_lifeline`**（Act 3.9 · `prose`）
    - **视觉装置**：上下双时间轴对比异步越界排错痛点：上轨 `CUDA_LAUNCH_BLOCKING = 0` 中，第 3 行 `gelu_kernel` 发生红色越界踩踏时悄无声息，直到第 15 行无辜的 `print(y)` 才突然炸开珊瑚红 #E84C5C 报错框（误导箭头画叉）；下轨点亮亮金锁扣 `os.environ['CUDA_LAUNCH_BLOCKING'] = '1'`，报错脉冲当场在第 3 行肇事核函数处精准截停！
    - **双语锚点**：异步延迟炸雷 · Delayed Async Crash | 同步阻塞排错 · `CUDA_LAUNCH_BLOCKING=1` | 精准锁定病灶 · Exact Stack Trace

34. **`load_inline_jit_compilation_pipeline`**（Act 3.10 · `prose`）
    - **视觉装置**：搭建免 CMake 即时内联编译管道：左侧两束源码流 `cuda_sources`（#F25C3B）与 `cpp_sources`（#19B5FE）汇入中央 `load_inline(..., extra_cflags=['-O2'])` 编译引擎框，驱动 `nvcc` 齿轮吐出动态库 `var/cuda_gelu/inline_gelu.so`，直接映射为右侧 Python 可调用对象 `cuda_gelu(x)`，下方 `check_equal(cuda_gelu, manual_gelu)` 亮起翠绿 #2EC492 通过印记。
    - **双语锚点**：内联即时编译 · `cpp_extension.load_inline` | 后台编译绑定 · `nvcc -O2 → .so` | 零构建文件调用 · Seamless Python Binding

35. **`benchmarking_cuda_gelu_and_float_subtlety`**（Act 3.11 · `number`）
    - **视觉装置**：三根高饱和 A 类实心耗时柱（A100 `16,384²` 实测）同台立起：`manual_gelu: 8.1 ms`（珊瑚红 #E84C5C 长柱）→ `cuda_gelu: 1.8 ms`（亮青 #58C4DD 短柱，提速 `4.5×`！）→ `pytorch_gelu: 1.1 ms`（翠绿 #2EC492 最短柱）。右下方放大 `1.8 ms vs 1.1 ms` 微小差距显微镜：高亮 `0.5` 双精度提升警告，对比 `0.5f + tanhf + float4 (128-bit)` 向量化宽加载优化点。
    - **双语锚点**：四点五倍实测提速 · `8.1 ms → 1.8 ms` | 双精度字面量暗坑 · `0.5` vs `0.5f` & `tanhf` | 四路向量化宽读 · `float4` Vectorization

36. **`why_cuda_gets_painful_beyond_elementwise`**（Act 3.12 · `prose`）
    - **视觉装置**：左栏简洁的 30 行 `gelu.cu` 框向右推演面对 `Softmax / MatMul` 时的复杂度雪崩：右栏骤然叠起四座高危红色手工工程负担块——`Manual Coalescing`、`__shared__ Memory Allocation`、`32-Way Bank Swizzling`、`__syncthreads() & Warp MMA`，总行数飙向 `500+ Lines C++`；随即一道翠绿 #2EC492 光门在右端开启，预告 Act 4 `OpenAI Triton` 块级抽象降临。
    - **双语锚点**：逐元素仅三十行 · Simple When Independent | 跨线程协作雪崩 · Manual Sync & SRAM Pain | 呼唤块级语言 · Enter Triton

---

## Act 4 · 深入汇编底层：从 CUDA 线程视角到 Triton 块编程与 PTX 指令 · From Thread-Level CUDA to Block-Level Triton & PTX Assembly

37. **`openai_triton_block_programming_paradigm`**（Act 4.1 · `prose`）
    - **视觉装置**：Act 4 四秒章卡过后，纯黑 #000000 画布横向展开三层编程粒度光谱：最左端 `PyTorch` 框住整张巨型矩阵（粒度太粗、算子间落盘），最右端 `CUDA` 聚焦孤立单点标量 `Thread`（粒度太细、同步繁琐，两翼均压暗至 opacity: 0.20）；正中央聚光点亮翠绿 #2EC492 2px 描边黄金中间层 `OpenAI Triton: Thread Block / Tile`（角标 Tillet et al., 2019），整块数据从 HBM 一次跃入片上向量化处理。
    - **双语锚点**：块级编程范式 · Block-Level Programming | 黄金中间粒度 · Tile Abstraction | 纯 Python 写核函数 · Pythonic GPU Kernels

38. **`cuda_vs_triton_division_of_labor`**（Act 4.2 · `prose`）
    - **视觉装置**：全屏居中升起 `lecture_06.py` 经典的 `4 × 3` 锐利直角职责对照矩阵（通透琉璃行，无圆角）：前三行 `Memory Coalescing (DRAM)`、`Shared Memory Management`、`Scheduling Within SMs` 在 CUDA 列全标暗橙 `Manual`，在 Triton 列全亮高饱和翠绿 #2EC492 `Automatic ✓`！唯独第四行 `Scheduling Across SMs (Block Partitioning)` 双双亮起亮金 #FFD43B `Manual`，精准框定程序员的算法主场。
    - **双语锚点**：片内脏活全自动 · Coalescing · SRAM · Warps Auto | 跨核分块归你管 · Inter-SM Tiling Manual | 编译器挑重担 · Compiler-Driven Speed

39. **`triton_gelu_host_launcher_and_pointers`**（Act 4.3 · `number`）
    - **视觉装置**：展开 `triton_gelu(x)` 宿主启动台（输入 `x` 含 `8,192` 个元素）：左侧依次亮起 `assert x.is_cuda & is_contiguous` 与 `y = torch.empty_like(x)` 预分配输出槽；中央用 `triton.cdiv(8192, 1024)` 将长带精准切为 `8` 座块；右侧高亮 Triton 标志性方括号网格启动语法 `triton_gelu_kernel[(num_blocks,)](x, y, num_elements, BLOCK_SIZE=1024)`，张量对象在入口处化作两枚金色首地址箭头 `x_ptr`、`y_ptr`。
    - **双语锚点**：显式预分输出 · `torch.empty_like(x)` | 方括号一维网格 · `kernel[(num_blocks,)]` | 指针化入参 · `x_ptr, y_ptr`

40. **`program_id_arange_and_pointer_vectors`**（Act 4.4 · `number`）
    - **视觉装置**：推镜进入 `@triton.jit` 核函数内部，聚焦 `pid = 1` 号块苏醒瞬间（双区联动代码与内存尺）：`block_start = pid * BLOCK_SIZE` 跳至刻度 `1,024`，紧接着 `tl.arange(0, BLOCK_SIZE)`（旁标 `#B0B8C4` 注记：`BLOCK_SIZE: tl.constexpr` 编译期 2 的幂次常量）横向刷出一整条宽 `1,024` 格的亮青 #58C4DD 连续偏移向量 `offsets = [1024, 1025, ..., 2047]`！
    - **双语锚点**：块身份标识 · `tl.program_id(axis=0)` | 向量化偏移生成 · `tl.arange(0, BLOCK_SIZE)` | 编译期幂次常量 · `tl.constexpr`

41. **`masked_block_load_and_exponential_tanh`**（Act 4.5 · `prose`）
    - **视觉装置**：滑向最末尾块边界演示无分支掩码向量：上方比较式 `mask = offsets < num_elements` 生成前段翠绿 `1 1 1...`、尾段珊瑚红 `0 0 0` 的布尔条带；`x = tl.load(x_ptr + offsets, mask=mask)` 仅将绿区元素整块拉入片上寄存器，随后流经 `exp = tl.exp(2 * a)` 与 `(exp - 1) / (exp + 1)` 算术流，最后由 `tl.store(y_ptr + offsets, y, mask=mask)` 单次写回 HBM。
    - **双语锚点**：布尔掩码护栏 · `mask = offsets < num_elements` | 向量指针块加载 · `tl.load(x_ptr + offsets)` | 指数恒等求正切 · `tl.exp(2a)` Tanh

42. **`triton_interpret_debugging_vs_speed_trap`**（Act 4.6 · `prose`）
    - **视觉装置**：左右双模式拨盘鲜明对照实战排雷：左拨 `TRITON_INTERPRET = 1`（#19B5FE 青蓝排错模式），代码窗内亮起黄色 `pdb` 单步断点光标，实时展开 `offsets` 与 `mask` 具体数组值，但底部注记 `CPU Emulation · No PTX`；右拨 `TRITON_INTERPRET = 0`（#2EC492 翠绿测速模式），JIT 编译引擎轰鸣点亮，直通原生 GPU 极速执行。
    - **双语锚点**：单步调试神器 · `TRITON_INTERPRET=1` (`pdb`) | 测速必关解释器 · Must Set `=0` for Speed | 原生即时编译 · Native GPU JIT

43. **`python_on_gpu_illusion_q`**（Act 4.7 · `question`）
    - **视觉装置**：画面定格在 `@triton.jit` 里的 Python 代码行 `x = tl.load(x_ptr + offsets)`（宽 1,024 元素），下方硅片 SM 截面浮现三枚交织的金色追问框：`Python Interpreter on GPU?`、`Shared Memory vs Registers?`、`1 Element/Thread & Stalled SM?`。伴随课堂提问尾音落下，画布底部中央亮起 #FFD43B 金色圆弧思考计时器。
    - **双语锚点**：显卡怎跑 Python · How Does Python Run? | 落入何处存储 · SRAM or Registers? | 单线程管几元 · Elements per Thread?

44. **`ptx_virtual_isa_and_register_anatomy`**（Act 4.8 · `reveal`）
    - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 真实汇编切面（1px #C8C6BE 细框，呈现 `kernel.cache[0]...asm['ptx']` 导出的真实 NVIDIA PTX 片段，右下角 18px 宋体标注 `Triton Generated PTX · lecture_06.py`）：高亮硬件特殊寄存器 `%ctaid.x`（块号）与 `%tid.x`（线程号），并圈出 `ld.global.v4.b32 {%f1, %f2, ...}, [%rd1]`——数据根本不进共享内存，从 HBM 直入单线程 `%f` 浮点寄存器！
    - **双语锚点**：虚拟汇编揭秘 · NVIDIA PTX ISA | 块与线程硬件号 · `%ctaid.x` & `%tid.x` | 跨过共享直入寄存器 · `ld.global → %f*`

45. **`automatic_eight_element_thread_coarsening`**（Act 4.9 · `number`）
    - **视觉装置**：0.4s 回归纯黑 #000000 放大单条硬件线程的寄存器槽排布：原本 `BLOCK_SIZE = 1,024` 格长条自动收拢映射给 `128 Threads (4 Warps)`，每条线程下方整齐并排亮起 **8 枚** 高饱和亮金 #FFD43B 浮点寄存器槽 `%f1..%f8`（由两条 `128-bit v4` 向量化宽读指令一次填满）！直观展现 Triton 编译器全自动完成的 `8× Thread Coarsening`。
    - **双语锚点**：自动线程粗化 · Auto `8×` Thread Coarsening | 四束百廿八线程 · `128 Threads / 1024 Block` | 四路宽向量指令 · Vectorized `ld.global.v4`

46. **`ptx_fma_ex2_and_st_global_walkthrough`**（Act 4.10 · `prose`）
    - **视觉装置**：双区联动左列 Python 算式与右列单线程 PTX 指令流：`%r*` 整数寄存器算定偏移后，`%f*` 浮点寄存器流依次点亮青蓝 `mul.f32`、亮金融合乘加 `fma.rn.f32`、紫色硬件特殊函数单元指令 `ex2.approx.ftz.f32`（以 2 为底高速指数）与 `div.full.f32`，最终汇入底部翠绿 #2EC492 `st.global.v4.b32` 成批写回 HBM。
    - **双语锚点**：融合乘加指令 · `fma.rn.f32` | 硬件二底指数 · `ex2.approx.ftz.f32` | 向量化全局写回 · `st.global.v4`

47. **`warp_scheduler_hiding_tl_load_latency`**（Act 4.11 · `prose`）
    - **视觉装置**：回应课堂追问的 SM 四线程束动态流水线：当 `Warp 0` 发出 `ld.global` 后撞上 `%f` 寄存器未就绪红锁（进入数百拍 HBM 飞行等待），硬件线程束调度器在下一时钟拍立即将执行权切给下方寄存器已满的 `Warp 1`、`Warp 2`、`Warp 3` 连续发射翠绿 `fma / ex2` 算术脉冲；待深蓝数据包抵达，`Warp 0` 无缝接续执行，全程零空泡！
    - **双语锚点**：寄存器依赖挂起 · Register Dependency Stall | 硬件多束轮转 · Multi-Warp Interleaving | 完美掩盖百拍延迟 · Latency Hidden

48. **`ptx_to_sass_compiler_stack_summary`**（Act 4.12 · `prose`）
    - **视觉装置**：自上而下竖立四层现代 GPU 编译流水塔（直角通透琉璃框配高饱和描边）：`@triton.jit Python`（#2EC492）→ `Triton-IR / TTGPUIR`（#19B5FE，旁标自动合并、分块与粗化）→ `Portable PTX`（#FFD43B，我们的透视检验窗）→ `Architecture SASS (sm80 / sm100)`（#B87BFF 终极硅片机器码），右侧延伸出一条亮金导轨指向 Act 5 全自动图编译。
    - **双语锚点**：多层编译下降 · Python → IR → PTX → SASS | 无需手写汇编 · Zero Manual PTX | 底层真相放大镜 · Ground-Truth Inspection

---

## Act 5 · 不写核函数行不行？`torch.compile` 魔法与五大实现横评 · Can Compilers Do It All? `torch.compile` & The 5-Way Showdown

49. **`dont_write_kernels_at_all_provocation`**（Act 5.1 · `prose`）
    - **视觉装置**：Act 5 四秒章卡过后，画布左侧整齐停靠前四幕打造的四位选手标签（`F.gelu`、`manual_gelu`、`cuda_gelu`、`triton_gelu`）；中央聚光放大那行最朴素的 `manual_gelu`，外层突然套上一道高饱和亮金 #FFD43B 函数包装环 `compiled_gelu = torch.compile(manual_gelu)`，仅凭一行纯 Python 召唤出第五位参赛者！
    - **双语锚点**：零手写核函数 · Zero Custom Kernel Code | 一行编译包装 · `torch.compile(manual_gelu)` | 第五位参赛者 · The 5th Contender

50. **`eager_vs_graph_capture_dynamo_aot_inductor`**（Act 5.2 · `prose`）
    - **视觉装置**：上下双轨揭示 PyTorch 2.0 编译栈原理：上轨 `Eager Mode` 被狭窄遮光罩限制视野，每看清一个算子就下刷一次珊瑚红 HBM 落盘；下轨撤去遮光罩展开三级横向编译流水线——`TorchDynamo`（#19B5FE 拦截字节码抓全图）→ `AOTAutograd`（#B87BFF 联合追踪前反向图）→ `TorchInductor`（#2EC492 代码生成后端），将整串八个节点一把圈进同一个亮金融合框！
    - **双语锚点**：即时模式短视 · Myopic Eager Dispatch | 字节码全图捕获 · `TorchDynamo` + `AOTAutograd` | 后端融合生码 · `TorchInductor`

51. **`torchinductor_writes_triton_for_you`**（Act 5.3 · `prose`）
    - **视觉装置**：将剖析器 X 光对准 `compiled_gelu`：原本上方的 8 行碎裂原生核函数瞬间坍缩消隐，下方剖析表高光定格唯一一行翠绿 #2EC492 核函数名 `triton_poi_fused_add_mul_tanh_0`（拆解高亮 `triton` 后端 + `poi` 逐点融合 + `fused_add_mul_tanh` 算子链）！直观印证编译器在后台自动替你写出了 Triton 核函数。
    - **双语锚点**：八核坍缩为一 · 8 Kernels → 1 Fused Kernel | 逐点融合命名 · `triton_poi_fused_...` | 编译器代写 Triton · Auto-Generated Triton

52. **`inspecting_inductor_generated_triton_code`**（Act 5.4 · `prose`）
    - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 双栏源码对照切面（1px #C8C6BE 细框，右下角 18px 宋体标注 `TORCH_LOGS="output_code" · TorchInductor`）：左栏展示 `TorchInductor` 自动落盘的 `@triton.jit def triton_(in_ptr0, out_ptr0, xnumel, XBLOCK)`，右栏并排我们 Act 4 手写的 `triton_gelu_kernel`；四道青蓝水平连线将 `tl.program_id(0)`、`mask`、`tl.load`、`libdevice.tanh` 与 `tl.store` 一一严丝合缝对齐！
    - **双语锚点**：导出编译源码 · `TORCH_LOGS="output_code"` | 孪生核函数结构 · Twin `@triton.jit` Anatomy | 硬件超越函数库 · `libdevice.tanh`

53. **`five_way_gelu_benchmark_showdown`**（Act 5.5 · `number`）
    - **视觉装置**：0.4s 回归纯黑 #000000 赛场，五根高饱和 A 类实心水平竞速柱在 `16,384 × 16,384` 大矩阵上同台开跑：顶行未融合 `manual_gelu` 远远拖在珊瑚红 #E84C5C `~8.1 ms (A100) / 3.75 ms (B200)`；下方四条融合赛道——`cuda_gelu (~1.8 ms, #F25C3B)`、`triton_gelu (~1.4 ms, #58C4DD)`、`compiled_gelu (~1.2 ms, #FFD43B)` 与 `pytorch_gelu (~1.1 ms, #2EC492)` 齐头并进冲过 `5×–7×+` 提速线！
    - **双语锚点**：五路大横评 · 5-Way GELU Showdown | 手动版远远垫底 · Unfused `8.1 ms` Lag | 四路融合齐聚 · `5–7×` Speedup Cluster

54. **`hbm_bandwidth_roofline_speed_of_light`**（Act 5.6 · `number`）
    - **视觉装置**：紧贴上一镜四根最短融合柱左端，垂直降下一道不可逾越的亮金 #FFD43B 物理光速墙 `Hardware HBM Bandwidth Floor`！右侧双区联动算式逐步亮起：`Read 16,384² × 4B (1.074 GB) + Write (1.074 GB) = 2.15 GB Min Traffic`，除以 A100 实测有效带宽 `~1.9 TB/s` 精确锁定 `~1.1 ms` 极限，证明融合算子已吃满物理显存带宽屋顶。
    - **双语锚点**：最低必搬流量 · `2.15 GB Min Read+Write` | 物理光速地板 · `~1.1 ms` Speed of Light | 触顶带宽屋顶 · HBM Roofline Saturated

55. **`why_subtle_gaps_remain_among_fused_four`**（Act 5.7 · `prose`）
    - **视觉装置**：推镜放大 `1.1 ms` 至 `1.8 ms` 之间的微秒级细缝，三枚精巧对比框解释课堂问答中的细微差异：左框对比 `tl.exp(2a)` 加减除法与单指令 `tanh.approx.f32`；中框对比单浮点加载与 `float4` 四路宽加载；右框标注 `A100 vs B200` 跨代驱动启发式差异，同时缩远视角凸显相比 `8.1 ms` 这点差异微不足道。
    - **双语锚点**：超越函数指令差 · `exp` Ratio vs `tanh.approx` | 向量化访存粒度 · Scalar vs `float4` | 跨代调优演进 · Hardware Heuristics

56. **`when_torch_compile_fails_q`**（Act 5.8 · `question`）
    - **视觉装置**：中央摆上三行朴素自注意力代码 `S = Q @ K.T` → `P = softmax(S)` → `O = P @ V`（外罩亮金 `@torch.compile` 装饰环），下方输入序列滑块推至超长上下文 `N = 64,000`！中间矩阵 `S (64K × 64K)` 上方悬起巨大的显存爆炸警示与亮金问号 `Can torch.compile Auto-Invent FlashAttention?`，底部中央亮起 #FFD43B 金色圆弧思考计时器。
    - **双语锚点**：朴素注意力套编译 · `@torch.compile(naive_attn)` | 六万四千超长序列 · `64K × 64K` Score Matrix | 能否自动变出分块 · Auto FlashAttention?

57. **`graph_breaks_and_algorithmic_blindness_reveal`**（Act 5.9 · `reveal`）
    - **视觉装置**：揭晓左右两堵自动编译器叹息之墙：左墙 `Graph Breaks` 中，一句动态数值判断 `if x.sum() > 0:` 如红色利斧劈断计算图，迫使融合退化回碎块；右墙 `Algorithmic Blindness` 中，局部编译器无法重排矩阵乘与归约的代数次序，`64K × 64K` 珊瑚红 #E84C5C 巨阵照样落盘撑爆 HBM！下方翠绿 #2EC492 `Hand-Crafted Triton Online Tiling` 通道绕过巨阵直通片上 SRAM。
    - **双语锚点**：控制流图断裂 · Dynamic Graph Breaks | 局部融合不改算法 · No Algorithmic Invention | 手写分块不可替代 · Custom SRAM Tiling Needed

58. **`compile_warmup_cost_and_dynamic_shape_recompiles`**（Act 5.10 · `prose`）
    - **视觉装置**：上下两条工程时间轴标明大作业二 `torch.compile` 实战守则：上轴展示第 1 步长达数秒的橙色 `Dynamo + Inductor Autotune` 编译高峰，随后稳态步骤降为极细翠绿飞驰脉冲（强调预热必剔首步）；下轴对比变长序列触发的密集红色 `Recompile Storm` 与按桶对齐填充 `Shape Bucketing` 后的平稳绿灯流水线。
    - **双语锚点**：首步编译重开销 · Cold-Start Compile Cost | 动态形状重编译风暴 · Recompilation Storm | 分桶对齐与剖析核验 · Shape Bucketing

59. **`compiled_backward_pass_bonus`**（Act 5.11 · `prose`）
    - **视觉装置**：左右分栏对比反向传播工作量：左栏 `Custom CUDA / Triton` 前向绿框下方悬着一块空白虚线待填的 `Custom Backward Kernel + Manual Gradient Math`（需手工推导微积分再写一颗核函数）；右栏 `torch.compile` 中，`AOTAutograd` 自动向上抓出前向融合核、向下同步吐出紫色 #B87BFF 反向融合核 `triton_poi_fused_gelu_backward`，双通全免手写！
    - **双语锚点**：手写前向需配反向 · Manual Backward Required | 提前自动求导图 · `AOTAutograd` Joint Graph | 前反向双双融合 · Free Fused Backward

60. **`decision_hierarchy_for_systems_engineers`**（Act 5.12 · `prose`）
    - **视觉装置**：搭建三级实战决策阶梯台收束第五幕：第一阶青蓝 #19B5FE `Native PyTorch / cuBLAS`（现成单算子首选）→ 第二阶亮金 #FFD43B `torch.compile`（自定义逐元素链 `SwiGLU / RoPE / Norm` 一行融合）→ 第三阶翠绿 #2EC492 `Custom Triton Kernels`（跨维耦合归约与二维 SRAM 分块攻坚），镜头随即推向第三阶开启 Act 6 `Softmax`！
    - **双语锚点**：内置算子优先 · Native Library First | 逐元素链交编译 · `torch.compile` Pointwise | 耦合分块上 Triton · Custom Triton Tiling

---

## Act 6 · 进阶挑战：用 Triton 手写单行融合 `Softmax` 核函数 · Beyond Elementwise: Fused Row-Wise Softmax in Triton

61. **`beyond_elementwise_why_softmax_couples_columns`**（Act 6.1 · `prose`）
    - **视觉装置**：Act 6 四秒章卡过后，左小框 `GELU` 中独立垂直光点压暗至 opacity: 0.18 退后；主舞台展开一块 `M × N` 注意力分数矩阵（通透琉璃网格），高亮第 `i` 行全部 `N` 个元素同时向右侧汇聚成两条金色耦合归约总线 `max_k(x_{i,k})` 与 `Σ_k exp(...)`，再反向广播回整行完成归一化 `[A₁/A, A₂/A, ...]`，直观呈现同行元素紧密绑定的结构。
    - **双语锚点**：告别逐元素孤岛 · Beyond Elementwise | 同行全列强耦合 · Coupled Across `N` Cols | 注意力与概率核心 · Row-Wise Normalization

62. **`numerical_stability_subtracting_row_max`**（Act 6.2 · `number`）
    - **视觉装置**：实跑 `lecture_06.py` 两行测试张量 `[[5, 5, 5], [0, 0, 100]]`：聚焦第 2 行 `[0, 0, 100]`，上分岔直接求 `exp(100) = 2.69 × 10⁴³ > 3.4 × 10³⁸`，当场撞碎 FP32 上限迸出珊瑚红 #E84C5C `inf / inf = NaN` 警报！下分岔先减去行最大值 `x_max = 100` 平移为亮青 `[-100, -100, 0]`，再经 `exp` 与归一化稳稳输出翠绿 #2EC492 `[0.0, 0.0, 1.0]`。
    - **双语锚点**：指数上溢崩盘 · `exp(100) → inf / NaN` | 平移减去行峰值 · Subtract `x_max` | 数值稳定五步法 · 5-Step Safe Softmax

63. **`counting_hbm_bytes_in_manual_softmax`**（Act 6.3 · `number`）
    - **视觉装置**：全屏展开 `manual_softmax` 五步逐行 HBM 字节账本（左列代码，右列高饱和读写计数条）：① `max`（`MN` 读 + `M` 写）→ ② `sub`（`MN+M` 读 + `MN` 写）→ ③ `exp`（`MN` 读 + `MN` 写）→ ④ `sum`（`MN` 读 + `M` 写）→ ⑤ `div`（`MN+M` 读 + `MN` 写）。底部珊瑚红总账条拉长至 **`5MN + M` 读 + `3MN + 2M` 写 ≈ `8MN`**，正下方紧贴翠绿理想极短条 **`MN` 读 + `MN` 写 = `2MN`（`4× Potential Speedup!`）**！
    - **双语锚点**：朴素八倍搬运 · `5MN Reads + 3MN Writes` | 理想单读单写 · Ideal `1MN + 1MN = 2MN` | 四倍理论带宽红利 · `4×` Bandwidth Prize

64. **`one_row_per_block_mapping_insight`**（Act 6.4 · `prose`）
    - **视觉装置**：展示 `M × N` 矩阵与 GPU SM 阵列的黄金映射动画：由于跨块无共享内存而不同行彼此完全独立，水平切刀沿行缝将矩阵干脆利落地切为 `M` 条独立横带——`Row 0 → Block 0 (SM 0)`、`Row 1 → Block 1 (SM 1)`……每条横带向右延伸对齐至 2 的幂次框 `BLOCK_SIZE = next_power_of_2(N)`（#FFD43B 描边），整行严丝合缝装进单个 SM 的片上空间！
    - **双语锚点**：一行映射一线程块 · `1 Row = 1 Triton Block` | 行间零同步通信 · Zero Inter-Block Sync | 二的幂次对齐块宽 · `next_power_of_2(N)`

65. **`row_stride_pointer_arithmetic_2d`**（Act 6.5 · `number`）
    - **视觉装置**：双区联动二维逻辑矩阵与底部一维平坦 HBM 带：当 `row_idx = tl.program_id(0)` 等于 `2` 时，上方净空通道跃出一道亮金 #FFD43B 大跨步弧线 `x_start_ptr = x_ptr + 2 * x_row_stride`（精准跳过前两行落在第 2 行首格），紧接着向右扇出一排亮青 #58C4DD 列偏移指针束 `+ tl.arange(0, BLOCK_SIZE)` 锁定整行地址。
    - **双语锚点**：行步长跨跃寻址 · `row_idx * x_row_stride` | 首地址加列偏移 · `x_start_ptr + col_offsets` | 兼容非连续切片 · Stride-Safe 2D Access

66. **`softmax_mask_padding_trap_q`**（Act 6.6 · `question`）
    - **视觉装置**：聚焦一条 `num_cols = 3,000`、对齐至 `BLOCK_SIZE = 4,096` 的片上向量条：左段 `3,000` 格填满真实蓝色负分 `-5.0`，右段 `1,096` 格越界填充区悬停着一枚刺眼的橙色试探值 `other = 0.0?`！下方 `tl.max` 与 `tl.sum(tl.exp(...))` 两座归约漏斗同时闪烁红色问号警报，底部中央浮现 #FFD43B 金色圆弧思考计时器。
    - **双语锚点**：尾部越界填充格 · `1,096` Padded Lanes | 真实负数注意力分 · Valid Logits = `-5.0` | 填零如何双重污染 · Why `other=0.0` Breaks?

67. **`minus_infinity_neutral_element_reveal`**（Act 6.7 · `reveal`）
    - **视觉装置**：上下双轨瞬间揭晓对比：上轨填 `0.0` 时，`max(-5, 0)` 被劫持为错误的 `0` 且 `exp(0) = 1.0` 往分母灌入 `1,096` 个虚假红 `1`（大红叉封锁）；下轨填入亮金标准解 **`other = float('-inf')`**——在 `tl.max` 关口 `max(-5.0, -∞) = -5.0` 丝毫无损，在指数关口 `exp(-∞) = 0.0` 化作纯净翠绿零值，对求和分母零干扰！
    - **双语锚点**：填零劫持峰值与分母 · `exp(0) = 1` Pollution | 负无穷完美零元 · `other = float('-inf')` | 取大隐形指数归零 · `exp(-∞) == 0`

68. **`on_chip_sram_reduction_four_lines`**（Act 6.8 · `prose`）
    - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 源码切面（1px #C8C6BE 细框，完整呈现 `lecture_06.py` 中 `@triton.jit def triton_softmax_kernel` 18 行源码，右下角 18px 宋体标注 `Triton Fused Softmax · lecture_06.py`）：高光框锁死中间 4 行片上计算 `x_row - tl.max`、`tl.exp`、`tl.sum`、`numerator / denominator`，右侧标注全程驻留寄存器/SRAM，HBM 搬运由 `8MN` 骤降至 `2MN`！
    - **双语锚点**：片上四行闭环 · 4-Line On-Chip Core | 写法神似原生张量 · PyTorch-Like Clarity | 单读单写极速 · `8MN → 2MN` HBM

69. **`four_way_softmax_benchmark_and_profiler`**（Act 6.9 · `number`）
    - **视觉装置**：0.4s 回归纯黑 #000000 赛场，在 `16,384 × 16,384` 方阵上并列展示四版 Softmax 剖析结构与实测速度柱：顶栏 `manual_softmax` 碎裂为 `5` 段珊瑚红核函数长条（耗时最长）；下方 `compiled_softmax`（#FFD43B）、`pytorch_softmax`（#19B5FE）与手写 `triton_softmax`（#2EC492）全部凝缩为单颗实心融合核函数块，带宽吞吐齐刷刷跃升数倍！
    - **双语锚点**：四路归约实测 · 4-Way Softmax Showdown | 五核碎裂 vs 单核融合 · 5 Kernels vs 1 Kernel | 数倍带宽提速 · Multi-Fold Speedup

70. **`ptx_warp_shuffle_butterfly_reductions`**（Act 6.10 · `prose`）
    - **视觉装置**：推镜透视 `triton_softmax` 的底层 PTX 硬件归约机制：画面中央排开一束线程的寄存器格（微缩展示 8 格蝴蝶网代表 32 线程束），五层对角交叉的亮青 #58C4DD 蝴蝶连线点亮 `shfl.sync.bfly.b32` 寄存器直连对折交换（零共享内存开销求出束内峰值与部分和），随后 4 束代表值汇入顶部极小亮金 `Shared Memory` 槽完成跨束拍平！
    - **双语锚点**：蝴蝶寄存器洗牌 · `shfl.sync.bfly.b32` | 对数步束内归约 · 5-Hop Warp Reduction | 免手写同步模板 · Zero Manual Shuffle Code

71. **`column_softmax_and_arbitrary_stride_qna`**（Act 6.11 · `prose`）
    - **视觉装置**：回应课堂按列归一化追问：左侧矩阵旋转聚焦纵向列带，指针算式把外层块步进改为列偏移、内层向量改为 `row_offsets * x_row_stride`（功能绿灯 ✓）；右侧紧跟硬件缓存行警示——单列竖读触发珊瑚红跨步浪费，随即演化为一个 `BLOCK_M × BLOCK_N` 翠绿二维小块整体合并且横读入 `Shared Memory` 后再在片上纵向归约。
    - **双语锚点**：步长翻转即按列 · Swap Pointer Strides | 单列跨步失合并 · Column Stride Penalty | 二维分块救合并 · 2D Tile Coalescing

72. **`single_block_sram_limit_cliff`**（Act 6.12 · `number`）
    - **视觉装置**：拉动底部上下文序列长度滑块 `N` 从 `2,048` → `8,192` 一路狂飙至 `65,536` 与 `131,072 (128K)`：代表单行 FP32 体积的橙色实心条膨胀至 `256 KB → 512 KB`，轰然撞碎单个 SM `164–256 KB SRAM` 白色物理封顶线并闪烁珊瑚红 #E84C5C `Out of Shared Memory / Resources!` 警报，顺势推开终章第七幕「分块 Tiling」大门！
    - **双语锚点**：超长序列悬崖 · `64K–128K` Row Width | 单行半兆撑爆片上 · `512 KB > SM SRAM` | 逼出循环分块 · Tiling Required!

---

## Act 7 · 硬件边界、分块归约与 Assignment 2 实战路线图 · SRAM Ceilings, Tiled MatMul & Assignment 2 Kernel Engineering

73. **`baby_tiling_iterative_row_sum_kernel`**（Act 7.1 · `number`）
    - **视觉装置**：Act 7 四秒章卡过后，纯黑 #000000 画布演示 Percy 的「迷你分块 `row_sum_kernel`」：上方一条超长行被虚线切为多个宽 `BLOCK_SIZE` 的瓦片，下方单个线程块内亮起 4 格片上累加器 `acc = [0, 0, 0, 0]`（#FFD43B 描边）。随 `for start` 循环步进：第 1 拍吞入 `Tile 0: [3, 1, 4, 1]`；第 2 拍叠入 `Tile 1: [5, 9, 2, 6]` 实时跳变为 `[8, 10, 6, 7]`；扫完全行后由 `tl.sum(acc, axis=0)` 合拢吐出单标量写回 HBM！
    - **双语锚点**：块内循环扫瓦片 · Intra-Block `for` Loop | 片上向量累加器 · On-Chip Accumulator `acc` | 迷你分块归约 · Baby Tiling (`row_sum`)

74. **`blocks_vs_tiles_and_online_softmax_bridge`**（Act 7.2 · `prose`）
    - **视觉装置**：上下分栏精确切割两个极易混淆的核心概念：上栏 `Blocks (Space Parallel)` 展示多座青蓝块同时撒向不同 SM 独立运行；下栏 `Tiles (Time Sequential)` 展示同一座翠绿块驻守原地，沿时间轴用循环逐片吞入瓦片。右下角双区联动点亮 **Online Softmax** 递推式：`m_new = max(m_old, m_tile)` 与 `l_new = l_old · exp(m_old - m_new) + Σ exp(x - m_new)`，单遍突破任意行宽上限！
    - **双语锚点**：空间并行块 vs 时间串行片 · Blocks vs Tiles | 动态重缩旧分母 · `exp(m_old - m_new)` | 单遍在线归约 · Online Softmax

75. **`naive_matmul_constant_arithmetic_intensity`**（Act 7.3 · `number`）
    - **视觉装置**：开启压轴大戏矩阵乘 `A (M×K) × B (K×N) = C (M×N)`：聚焦输出格 `C4` 与右邻格 `C5`。在单元素朴素核函数中，算 `C4` 拉出一条珊瑚红 #E84C5C 读取束从慢速 HBM 抓取 `[A4, A5, A6]`，算 `C5` 时第二条珊瑚红读取束又从 HBM 把同一行 `[A4, A5, A6]` 重复抓了一遍！右侧算术强度表跌至谷底：`2MKN FLOPs / O(MKN) Reads = O(1)`。
    - **双语锚点**：邻格重复读显存 · Redundant HBM Reads | 三次方慢速访存 · `O(MKN)` HBM Traffic | 常数算术强度困局 · `AI = O(1)`

76. **`globally_naive_locally_idealized_tiled_matmul`**（Act 7.4 · `number`）
    - **视觉装置**：将 `C` 划分为锐利二维网格，聚光锁定中间一块亮金 #FFD43B 输出瓦片 `C_tile (BLOCK_M × BLOCK_N)`！上方 `A` 的横向通道与左方 `B` 的纵向通道同步步进，每次将一对青蓝 `A_tile` 与紫色 `B_tile` 搬进中央高速 `Shared Memory` 工台，在片上全复用相乘并累加进 `C_tile`；右侧算术强度柱由珊瑚红 `O(1)` 猛然拔高为翠绿 #2EC492 `O(BLOCK_SIZE)`！
    - **双语锚点**：宏观步进微观复用 · Globally Naive · Locally Ideal | 二维片上分块 · `BLOCK_M × BLOCK_N × BLOCK_K` | 强度随块宽跃升 · `AI = O(Tile Size)`

77. **`triton_matmul_2d_pointers_and_epilogue_fusion`**（Act 7.5 · `prose`）
    - **视觉装置**：展开 `triton_matmul` 核函数流水线：左侧初始化片上单精度累加阵 `acc = tl.zeros((BM, BN), fp32)`；中央 `for k` 循环内两次 `tl.load` 喂入亮金张量核指令 **`acc += tl.dot(a, b)`** 并推进二维步长指针；最右端写出 HBM 前，趁 `acc` 仍驻留在热寄存器内，直接嵌入一道翠绿 #2EC492 `ReLU / GELU Epilogue` 激活闸门，零额外带宽合成 `Activation(A @ B)`！
    - **双语锚点**：张量核心分块乘 · `acc += tl.dot(a, b)` | 二维步长指针步进 · 2D Stride Pointers | 零开销尾声融合 · Fused Epilogue (`GELU(A@B)`)

78. **`l2_cache_tile_ordering_riddle_q`**（Act 7.6 · `question`）
    - **视觉装置**：重现 `lecture_06.py` 经典的「L2 缓存九宫格发射顺序题」（设内部 `K` 轴深 `9` 块，当前并发计算 `C` 的 `9` 块输出瓦片）：左台 `Row-Major Order` 沿首行横排点亮一条 `1 × 9` 细长输出带；右台 `Grouped Order` 紧凑点亮一块 `3 × 3` 正方形输出块组！两台下方各自悬起待填的 `Total A + B Tiles Loaded to L2 = ?` 计数器，底部中央亮起 #FFD43B 金色圆弧思考计时器。
    - **双语锚点**：全芯片二级缓存 · Chip-Wide L2 Reuse | 一乘九横条 vs 三乘三方阵 · `1×9` vs `3×3` Order | 各自加载几块 · How Many HBM Tile Loads?

79. **`ninety_vs_fifty_four_blocks_l2_swizzling_reveal`**（Act 7.7 · `reveal`）
    - **视觉装置**：左右双台同步点亮输入条带计数揭晓：左台 `1 × 9` 横条虽只读 `A` 的 1 行（`9` 块青蓝），却被迫拉取 `B` 的整整 9 列（`81` 块珊瑚红），合计 **`9 + 81 = 90 Tiles`**！右台 `3 × 3` 方阵（`GROUP_SIZE_M = 3`）仅读 `A` 的 3 行（`27` 块青蓝）加 `B` 的 3 列（`27` 块翠绿），合计仅 **`27 + 27 = 54 Tiles`**！右侧跳出高饱和亮金 #FFD43B `-40% HBM Traffic!` 徽记。
    - **双语锚点**：横扫耗九十块 · `9 + 81 = 90 Loads` | 超组仅五十四块 · `27 + 27 = 54 Loads` | 块号重排省四成 · `-40%` via `GROUP_SIZE_M`

80. **`assembling_flashattention2_for_assignment2`**（Act 7.8 · `prose`）
    - **视觉装置**：三道高饱和光轨从全片汇聚拼成大作业二核心架构图 **FlashAttention-2 in Triton**（角标 Dao, 2023）：外层锁定青蓝查询块 `Q_i` 驻留片上，内层循环流式滑入 `K_j, V_j` 瓦片——依次串起第 1 站亮金 `tl.dot(Q_i, K_jᵀ)`、第 2 站翠绿 `Online Softmax (m_i, l_i)` 实时缩放、第 3 站紫色 `tl.dot(P_ij, V_j)` 累加输出 `O_i`；下方 `N × N HBM Matrix` 被一道醒目珊瑚红斜杠彻底划除（`0 Bytes Materialized`）！
    - **双语锚点**：三块积木合体 · MatMul + Online Softmax + Fusion | 消灭二次方落盘 · Zero `N×N` HBM Matrix | 第二作业皇冠 · FlashAttention-2 in Triton

81. **`custom_torch_autograd_function_forward_backward`**（Act 7.9 · `prose`）
    - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 架构代码切面（1px #C8C6BE 细框，展示 `class FlashAttention2(torch.autograd.Function)` 的静态 `forward` 与 `backward` 接口骨架，右下角 18px 宋体标注 `CS336 Assignment 2 · Systems`）：高亮 `ctx.save_for_backward(Q, K, V, O, L)` 仅保存纤细 `O(N)` 对数配分向量 `L`，反向由第二颗 Triton 核函数在 SRAM 内即时重算局部注意力块产出 `dQ, dK, dV`。
    - **双语锚点**：自定义自动求导桥 · `torch.autograd.Function` | 仅存线性配分向量 · Save `O(N)` Logsumexp `L` | 片上重算反向核 · Fused SRAM Recompute

82. **`kernel_dsl_landscape_thunderkittens_cute_ptx`**（Act 7.10 · `prose`）
    - **视觉装置**：0.4s 回归纯黑 #000000 画布，沿「开发生产力 ↔ 极限硬件操控」对角光谱排开现代 GPU 算子兵器谱（直角通透琉璃标牌）：左上 `torch.compile` → 中央主力亮金高亮 `OpenAI Triton`（标 `85–95% Peak · Transformer Sweet Spot`）→ 右下进阶集群 `ThunderKittens (Stanford)`、`NVIDIA CuTe / CUTLASS`、`JAX Pallas`，直至底角硬核基石 `CUDA C++ / PTX`。
    - **双语锚点**：语言归纳偏置 · DSL Inductive Bias | Triton 生产力甜点 · Transformer Sweet Spot | 前沿算子生态 · ThunderKittens · CuTe · Pallas

83. **`percy_grand_synthesis_single_gpu_mastery`**（Act 7.11 · `prose`）
    - **视觉装置**：镜头拉远构建单卡系统工程总纲图：上半层洁白整齐的 `PyTorch / Triton` 逻辑网格通过中央金色 `Profiler & PTX` 透镜折射到底层有限的 `148 SMs · 32 Banks · 256 KB SRAM · HBM` 硅片底座；左右两侧升起两根擎天翠绿支柱——左柱 **Kernel Fusion**（斩断 HBM 往返），右柱 **SRAM & L2 Tiling**（拉满张量核复用）。
    - **双语锚点**：透视抽象与硅片鸿沟 · Model vs Finite Silicon | 最小化显存读写 · Minimize HBM Traffic | 融合与分块双支柱 · Fusion & Tiling

84. **`closing_handoff_to_lecture7_multi_gpu`**（Act 7.12 · `prose`）
    - **视觉装置**：中央这颗已被彻底点亮看透的单张旗舰 GPU（`Single B200 / H100`）缓缓缩向左侧，画布向右豁然铺开 `8 → 64 → 10,000 GPUs` 的高饱和青蓝与亮金分布式集群矩阵，卡间亮起高速 `NVLink` 与 `InfiniBand` 通信光束！旁白落音后辅线轻柔淡去，中央浮现亮金 #FFD43B 宋体主标题「手写算子核函数：性能剖析、CUDA 与 Triton 实战」及纯白副标 `CS336 · L06 → Next: Lecture 7 Parallelism`，以 `1.00 → 1.03` 极轻推镜定格 `1.8s` 后收黑。
    - **双语锚点**：单卡底层全通关 · Single-GPU Mastery | 跨越单卡显存墙 · Beyond One GPU | 下一讲：多卡并行 · Next: L07 Parallelism
