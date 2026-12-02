# 分镜 · L05 完整原课 44 分钟正片版（走进 GPU 内部：内存层级、线程束与 FlashAttention）

> **体量与风格**：7 幕 · 84 镜 · 约 44 分钟完整 3Blue1Brown 深度正片。严格遵守 `VISUAL_CONSTITUTION_v2.md` 与 `src/theme/palette.ts`（纯黑底 `#000000` + 16+1 标准 3B1B 色板），**英文原声 (`Orus`) + 纯中文字幕 + 画面关键术语中英对照**。全程零 3D 立方体、零圆角卡片、零胶囊徽章、零汉字描边动画，相邻镜号连续复用演化几何装置。

---

## Act 1 · 告别主频崇拜：CPU 延迟架构 vs GPU 吞吐哲学 · From Clock Speed to Throughput: CPU vs GPU Silicon

1. **`entering_unit_two_systems`**（Act 1.1 · `prose`）
   - **视觉装置**：纯黑 #000000 画布展开占安全区宽度 76% 的 CS336 三层课程版图横卷：左侧已完成的 Tokenization & Transformer Blocks 通透琉璃框压暗至 opacity: 0.18，中央高光点亮亮金 #FFD43B 描边大框 Unit 2: Systems (GPUs · Parallelism · Inference)，下接右侧比例柱展示课堂举手调查 < 25% Prior GPU Course（#58C4DD 实心条，1.5px #FFFFFF 锐边），底部锚定方程 Scaling = Model × Silicon Utilization。
   - **双语锚点**：系统工程篇 · Unit 2 Systems | 硬件心智模型 · Hardware Mental Model | 真实有效算力 · Silicon Utilization

2. **`jagged_matmul_mystery_promise`**（Act 1.2 · `number`）
   - **视觉装置**：0.4s 图元感知叠化切入横跨全屏 78% 宽度的实测方阵乘法吞吐坐标台（#666666 锐利轴线，横轴矩阵维度 N，纵轴吞吐 TFLOP/s）。先以亮青 #58C4DD 虚线画出直觉预期的平滑饱和曲线；紧接着真实实测散点震荡铺开——撕裂为高低分层的彩色轨迹，并在多处周期性刻度上砸出珊瑚红 #E84C5C 垂直断崖（高亮 ΔN = +1 → Cliff!），右下角以 #B0B8C4 轻标 Horace He · GPU MODE · JAX Scaling Book。
   - **双语锚点**：方阵吞吐谜题 · MatMul Throughput Mystery | 分层色带 · Stratified Bands | 加一暴跌悬崖 · +1 Dimension Cliff

3. **`dennard_scaling_breakdown`**（Act 1.3 · `prose`）
   - **视觉装置**：坐标台横轴平滑切换为年份时间轴（1990 → 2025，#666666 轴线），展开双曲线分岔历史图：紫色 #B87BFF 晶体管总数对数曲线一路向上攀升，而青蓝 #19B5FE 单核时钟主频曲线在 1990 年代陡峭上扬后，于 2005 年附近一头撞上深橙 #F25C3B 功耗散热封顶横线（标 Dennard Scaling Wall · ~4 GHz）并彻底走平。
   - **双语锚点**：登纳德缩放终结 · Dennard Scaling Breakdown | 功耗漏电墙 · Power & Thermal Wall | 主频停滞 · Clock Speed Stalled

4. **`horizontal_parallel_scaling_leap`**（Act 1.4 · `number`）
   - **视觉装置**：在走平的单核主频曲线上方，骤然升起一条高饱和亮金 #FFD43B 单卡峰值算力对数折线（复现硬件演进轨迹）：左段 K20 → M40 低位平缓推进，行至 2017 V100 (Tensor Cores) 节点亮起翠绿 #2EC492 拐点信标后陡峭昂首直冲 P100 → V100 → A100 → H100 → B200 超指数斜坡，右侧并列横向展开 64 条同步闪烁的并行计算细轨。
   - **双语锚点**：横向并行扩展 · Horizontal Parallelism | 2017 张量核拐点 · V100 Tensor Cores | 超指数算力跃迁 · Super-Exponential FLOP/s

5. **`cpu_latency_silicon_budget`**（Act 1.5 · `prose`）
   - **视觉装置**：0.4s 切入左右对称芯片版图解剖台，先聚光点亮左半区 CPU Die（右半区保持 opacity: 0.16 待命）：大面积直角琉璃块分配给深蓝 #29ABCA L1/L2/L3 Cache 与紫色 #B87BFF Branch Predictor & Out-of-Order Control，仅右上角留出 4 枚亮金 #FFD43B ALU 单元；下方时序尺展示单条复杂分支指令极速穿过流水线，突出极短单任务延迟 Δt_min。
   - **双语锚点**：CPU 延迟哲学 · Latency-Oriented CPU | 巨型分支控制 · Branch & OoO Logic | 单指令极速 · Minimal Latency

6. **`gpu_throughput_silicon_budget`**（Act 1.6 · `prose`）
   - **视觉装置**：聚光灯平滑右移点亮右半区 GPU Die（左半区压暗至 opacity: 0.18）：控制条与片上缓存压缩为极窄细边，整片版图铺满 12 × 8 阵列共 96 枚翠绿 #2EC492 高不透明度实心 ALU 算术格（fillOpacity: 0.86，1px #FFFFFF 锐边）。下方并发甘特图展示单条任务虽耗时略长且中途切换，但右侧单位时间累计完成的亮金产出柱高耸碾压 CPU。
   - **双语锚点**：GPU 吞吐哲学 · Throughput-Oriented GPU | 精简控制逻辑 · Stripped Control | 海量并发核心 · Massive ALU Grid

7. **`anatomy_of_streaming_multiprocessors`**（Act 1.7 · `number`）
   - **视觉装置**：从右半区 GPU 版图连续推镜放大，清晰呈现整块扁平 2D 芯片网格：阵列排布翠绿 #2EC492 直角模块 Streaming Multiprocessors (SMs)，顶部并列标注 A100: 108 Active SMs (128 Physical) 与 H100: 132 SMs。镜头再切开其中一颗 SM 的直角琉璃剖面（2px #2EC492 描边），内部分区整齐排列 Warp Schedulers、Register File（#19B5FE）、CUDA Cores、Tensor Cores（#FFD43B）与 L1 / Shared Memory（#B87BFF）。
   - **双语锚点**：流式多处理器 · Streaming Multiprocessor (SM) | A100 108 SMs · H100 132 SMs | 自治并行大核 · Independent Compute Core

8. **`on_chip_sram_vs_off_chip_hbm`**（Act 1.8 · `number`）
   - **视觉装置**：拉远至整张封装基板平面图：中央计算晶圆内，每颗 SM 内部闪烁紫色 #B87BFF L1 / Shared Memory（标 ~20–30 Cycles），晶圆中轴横贯青蓝 #19B5FE L2 Cache（标 ~200 Cycles · Wire Distance）；晶圆左右外侧独立排列 6 叠深蓝 #29ABCA 片外显存块 Off-Chip HBM（80 GB / 144 GB），一条珊瑚红 #E84C5C 跨芯片漫长访问轨迹标出 10× Slower Latency。
   - **双语锚点**：片上近距 SRAM · On-Chip L1/SMEM (20–30 cyc) | 跨晶圆 L2 · Chip-Wide L2 | 片外全局显存 · Off-Chip HBM (10× Slower)

9. **`why_not_all_sram_chip_q`**（Act 1.9 · `question`）
   - **视觉装置**：保持芯片封装对比台，左侧片上紫色 #B87BFF SRAM 块亮起极速脉冲，右侧片外深蓝 #29ABCA 80 GB HBM 挂着珊瑚红 #E84C5C 10× 延迟锁链；中央浮现一块虚线勾勒的假想巨型芯片 80 GB Pure On-Chip SRAM?（#FFD43B 虚线框与问号）。伴随提问尾音落下，底部中央浮现高可见度 #FFD43B 金色圆弧思考计时器进入 3 秒静默思考留白。
   - **双语锚点**：快十倍的片上内存 · 10× Faster SRAM | 假想全 SRAM 巨芯 · 80 GB All-SRAM? | 为何保留慢显存 · Why Keep HBM?

10. **`sram_cost_power_and_l1_vs_smem`**（Act 1.10 · `reveal`）
    - **视觉装置**：假想全 SRAM 虚线框被三根珊瑚红 #E84C5C 物理硬约束柱击穿揭晓：6-Transistor Area · >100× $/GB Cost · Static Power Hungry（右下小框对比 Groq LPU: ~230 MB Pure SRAM · Inference Only）。随即推镜回单颗 SM 的 SRAM 条带，一分为二对比左侧深蓝硬件自动刷新的 L1 Cache (Hardware-Managed) 与右侧亮金 #FFD43B 程序员手控装卸的 Shared Memory (Programmer Scratchpad)。
    - **双语锚点**：百倍造价与功耗墙 · Cost, Area & Power Wall | 硬件自动缓存 · L1 Cache | 程序员手控暂存区 · Shared Memory (SMEM)

11. **`convergent_evolution_amd_and_tpu`**（Act 1.11 · `number`）
    - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 真实文献对照切面（1px #C8C6BE 细框，右下角 18px 宋体标注 Austin et al., 2025 · JAX Scaling Book）：左右双栏精准连线映射 GPU 与 TPU 同构部件——SM ↔ TPU TensorCore、GPU Tensor Core ↔ TPU MXU (Systolic Array)、Shared Memory ↔ VMEM、HBM ↔ HBM，并用珊瑚红 #E84C5C 醒目圈出同名异义词 Tensor Core Disambiguation!
    - **双语锚点**：加速器趋同演化 · Convergent Evolution | 同名异义陷阱 · GPU Tensor Core ≠ TPU TensorCore | 脉动阵列单元 · TPU MXU & VMEM

12. **`granularity_tradeoff_and_act1_bridge`**（Act 1.12 · `number`）
    - **视觉装置**：0.4s 回归纯黑 #000000 粒度对比台：左侧 H100 铺开 132 格 SM 共 528 枚精细亮金 #FFD43B 矩阵块（标 Flexible Fine-Grained）；右侧 TPU 仅立起 2 座大核共 8 块巨型翠绿 #2EC492 刚性方阵 MXU，下方批大小滑块向左推至 Batch = 64 时撞上珊瑚红 #E84C5C 硬挡板 Min Dim ≥ 64! 随后镜头推入左侧单颗 GPU SM 开启第二幕。
    - **双语锚点**：528 灵巧核 vs 8 巨型核 · 528 Tensor Cores vs 8 MXUs | 最小维度硬底线 · TPU Dim ≥ 64 | 进入执行模型 · Next: SIMT Model

---

## Act 2 · SIMT 执行模型：线程、32 线程束、分支发散与张量核 · SIMT Execution: Threads, 32-Thread Warps, Divergence & Tensor Cores

13. **`programming_hierarchy_thread_block_grid`**（Act 2.1 · `prose`）
    - **视觉装置**：纯黑 #000000 画布展开自左向右三级软件到硬件精确映射图：左列青色 #58C4DD 单点 Thread 连向私有 Registers；中列翠绿 #2EC492 直角琉璃框 Thread Block 经实心锁扣箭头一对一落入单颗物理 SM 并接通片上紫色 #B87BFF Shared Memory；右列亮金 #FFD43B 外框 Grid 统领多枚线程块跨全卡 SM 散开，底部贯通深蓝 #29ABCA Global HBM。
    - **双语锚点**：三级执行层级 · Thread → Block → Grid | 单块锁死单核 · 1 Block → 1 SM | 共享内存作用域 · Block-Scoped SMEM

14. **`simt_and_32_thread_warps`**（Act 2.2 · `number`）
    - **视觉装置**：推镜聚焦单个线程块内部，将连续编号 T₀..T₃₁ 共 32 条垂直数据通道紧密编组为一条亮青 #19B5FE 高饱和灯带 Warp (32 Consecutive Threads)。顶置唯一一枚亮金 #FFD43B 指令译码横梁 Shared Instruction Fetch/Decode，一道同步脉冲轰然下压，32 条通道在同一时钟节拍对各自寄存器输入 `x[0]..x[31]` 齐步执行同一条 FMA 指令。
    - **双语锚点**：三十二线程束 · 32-Thread Warp | 单指令多线程 · SIMT Lockstep | 摊薄控制开销 · 32× Shared Decode

15. **`warp_scheduler_student_qa`**（Act 2.3 · `prose`）
    - **视觉装置**：复用单颗 SM 视图回应课堂追问：块内并列展开 Warp 0、Warp 1、Warp 2、Warp 3 四条 32 通道横带。左侧亮金 #FFD43B Warp Scheduler 指针逐拍在就绪的 Warp 0 与 Warp 2 之间切换发射不同指令（清晰标明 Lockstep Within Warp · Independent Across Warps），右侧配窄窗展示干净整洁的三行 PTX 向量风格伪指令。
    - **双语锚点**：束内严格锁步 · Intra-Warp Lockstep | 束间动态调度 · Warp Scheduler | 类函数式映射 · Clean PTX Mapping

16. **`zero_cost_latency_hiding`**（Act 2.4 · `number`）
    - **视觉装置**：画布上半区展示单 SM 巨型青蓝 #19B5FE 寄存器矩阵 65,536 × 32-bit Registers (256 KB/SM)，同时常驻多组活跃线程束槽位；下半区横向推进时间轴：Warp 0 撞上深蓝 #29ABCA HBM Read Stall 变暗挂起瞬间，调度指针在零间隔的下一拍（Δt = 0 Cycles）立即点亮翠绿 #2EC492 Warp 1 接续运算，随后切 Warp 2、Warp 3，将算术流水线填得严丝合缝！
    - **双语锚点**：巨型片上寄存器堆 · 65,536 Regs / SM | 超量线程束驻留 · Warp Oversubscription | 零周期掩蔽延迟 · Zero-Cost Switch

17. **`occupancy_ceiling_register_pressure`**（Act 2.5 · `prose`）
    - **视觉装置**：延续上一镜寄存器堆与时间轴，拉动右侧滑块把单线程寄存器占用推高至 Bloated Kernel (128 Regs/Thread)：上方 256 KB 寄存器池瞬间被区区两组线程束塞满，其余槽位变灰淘汰（Low Occupancy!）。下方时间轴上两组线程束同时陷入 HBM 读取停顿，整条算术轨道出现刺眼的珊瑚红 #E84C5C Pipeline Starvation 空转断层。
    - **双语锚点**：硬件驻留率上限 · SM Occupancy | 寄存器膨胀挤压 · Register Pressure | 流水线断粮空转 · ALU Starvation

18. **`warp_divergence_riddle_q`**（Act 2.6 · `question`）
    - **视觉装置**：0.4s 切回 32 通道线程束特写台：上方一行分岔代码 `if (x > 0) Branch_A else Branch_B`；通道 T₀..T₁₅ 亮起翠绿 #2EC492 True 标记指向左支 A，通道 T₁₆..T₃₁ 亮起深橙 #F25C3B False 标记指向右支 B，顶部唯一的亮金 #FFD43B 指令指针卡在分岔路口闪起问号。语音落定后，底部中央浮现 #FFD43B 金色圆弧思考计时器静默旋转 3 秒。
    - **双语锚点**：束内条件分岔 · Intra-Warp if / else | 唯一指令指针 · Single PC Counter | 如何执行双分支 · How Hardware Runs Both?

19. **`serialized_branching_and_masking`**（Act 2.7 · `reveal`）
    - **视觉装置**：分岔时序向下展开两拍串行揭晓：Pass 1 全束踏入 Branch A，左半 T₀..T₁₅ 翠绿实心工作，右半 T₁₆..T₃₁ 打上珊瑚红 #E84C5C 斜纹掩码置暗（Masked Idle）；Pass 2 全束再踏入 Branch B，左半 T₀..T₁₅ 被掩码置暗陪跑，右半 T₁₆..T₃₁ 深橙工作！右侧效率计瞬间由 100% 跌落定格于珊瑚红 50% Slot Utilization · 2× Elapsed Cycles。
    - **双语锚点**：线程束控制发散 · Control Divergence | 双趟串行陪跑 · Serialized + Masked | 效率直接腰斩 · 50% Efficiency Loss

20. **`branchless_predication_relu`**（Act 2.8 · `prose`）
    - **视觉装置**：上下双轨对比修复：上轨 `if (x > 0)` 发散双拍压暗至 opacity: 0.18；下轨高亮无分支写法 `y = max(x, 0)` 与掩码乘法 `y = x * (x > 0)`，全部 32 条通道在单一时钟节拍齐刷刷亮起翠绿 #2EC492 满载算术光柱（1 Pass · 100% Warp Efficiency），彻底填平空转黑洞。
    - **双语锚点**：无分支谓词掩码 · Branchless Predication | 掩码乘法与求极大 · Mask Mul / max(x, 0) | 单拍全通道满载 · 100% Lane Utilization

21. **`from_pixel_shaders_to_volta_v100`**（Act 2.9 · `prose`）
    - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 历史文献切面（1px #C8C6BE 细框，右下角 18px 宋体标注 Larsen & McAllister, 2001 / NVIDIA Volta, 2017）：左半呈现 2001 年将二维矩阵伪装成 RGB 纹理贴图送入 Pixel Shader 混合求内积的精巧管线；右半跃迁至 2017 V100 原生蚀刻在硅片上的专用矩阵硬件框 Dedicated Tensor Core Silicon。
    - **双语锚点**：像素着色器算矩阵 · Pixel Shader Hack (2001) | 专用张量核诞生 · Volta V100 (2017) | 硬件原生固化 · Dedicated MatMul Silicon

22. **`cuda_cores_vs_tensor_cores_mma`**（Act 2.10 · `number`）
    - **视觉装置**：0.4s 回归纯黑 #000000 双引擎并排解剖台：左框青蓝 #19B5FE Scalar CUDA Core 每次仅吞入单对标量 `a · b + c`（服务 exp / rsqrt / mask）；右框亮金 #FFD43B Tensor Core (MMA) 一次性吞入 4×4 矩阵块 A 与 B 并叠加上累加块 C，内部细线脉动网格单条指令迸发整块矩阵乘累加 `D = A × B + C`！
    - **双语锚点**：标量流处理器 · Scalar CUDA Core (1 FMA) | 矩阵乘累加引擎 · Tensor Core MMA (D = A·B + C) | 线程束协同脉动 · Warp-Level Matrix Op

23. **`ten_x_matmul_privilege_gap`**（Act 2.11 · `number`）
    - **视觉装置**：双引擎下方拔地升起两组悬殊的 A 类实心吞吐对比柱（fillOpacity: 0.88，1.5px #FFFFFF 锐边）：左组 A100 标量 FP32 矮柱 19.5 TFLOP/s（#19B5FE）旁耸立高 16 倍的亮金 #FFD43B 张量核 BF16 巨柱 312 TFLOP/s；右组 H100 标量 67 TFLOP/s 旁耸立近 15 倍高的翠绿 #2EC492 稠密张量核巨柱 989.5 TFLOP/s（横跨醒目标签 >10×–16× Privileged Gap!）。
    - **双语锚点**：特权算子鸿沟 · >10×–16× Throughput Gap | A100: 19.5 vs 312 TFLOP/s | H100: 67 vs 989.5 TFLOP/s

24. **`amdahls_new_non_matmul_bottleneck`**（Act 2.12 · `number`）
    - **视觉装置**：顶层展示运算量饼图（95% MatMul 绿 vs 5% Non-MatMul 红）；下方联动推演真实执行耗时条（阿姆达尔定律变形）：当 95% 的矩阵乘被张量核心瞬间压缩 15 倍变成短短一截翠绿条后，原本不起眼的 5% 非矩阵算子（Softmax · RMSNorm · RoPE · Activation，珊瑚红 #E84C5C）反倒在总耗时条中暴涨占据近半壁江山！
    - **双语锚点**：阿姆达尔瓶颈反转 · Amdahl Bottleneck Shift | 5% 算力占半数耗时 · Non-MatMul Wall-Clock | 矩阵化架构铁律 · Express Work as MatMul

---

## Act 3 · 低精度硬件与块级微缩放：为什么算力翻倍离不开数值重设计 · Low-Precision Silicon & Microscaling Quantization

25. **`deconstructing_dallys_compute_curve`**（Act 3.1 · `number`）
    - **视觉装置**：纯黑 #000000 画布重现 P100 → V100 → A100 → H100 → B200 算力阶梯柱阵，并将每一代跃升按物理来源拆解成叠层色块：底层制程微缩仅占窄条（#666666），上层连续倍增的高饱和实心块依次点亮 FP32 → FP16/BF16（#19B5FE）→ FP8/INT8（#2EC492）→ FP4（#FFD43B），直观证明标称算力狂飙的核心引擎是位宽缩减。
    - **双语锚点**：拆解千倍算力曲线 · Deconstructing FLOP Scaling | 位宽减半红利 · FP32 → BF16 → FP8 → FP4 | 数值硬件协同 · Precision Drives Peak

26. **`tatsus_8_bytes_per_flop_accounting`**（Act 3.2 · `number`）
    - **视觉装置**：画布中央搭建逐元素向量算子字节天平：上排 FP32 向量单元素执行 `Read 4B + Write 4B = 8 Bytes`（深橙 #F25C3B 宽条）配 `1 FLOP`（细点），标出 `8 Bytes/FLOP (AI = 0.125)`；下排依次切换为 16-bit BF16（`4 Bytes/FLOP`）与 8-bit FP8（`2 Bytes/FLOP`），红色显存搬运条逐级对折减半，绿色等效吞吐指针同步翻倍再翻倍！
    - **双语锚点**：每算一次搬八字节 · 8 Bytes / FLOP (FP32) | 算术强度倒数 · AI = 0.125 → 0.50 | 减半位宽即翻倍带宽 · Halve Bits, Halve Traffic

27. **`mixed_precision_tensor_core_pipeline`**（Act 3.3 · `prose`）
    - **视觉装置**：剖开一枚放大的直角琉璃张量核心内部流水线：左侧高精度输入经 Downcast 窄门转为紧凑青色 #58C4DD FP8 / BF16 进入乘法阵列相乘；乘积流随即汇入中央加粗亮金 #FFD43B 护盾保护的 Full-Precision FP32 Accumulator (`+=` 连加千项不丢尾数)，右端再按需输出 FP32 或 BF16 结果。
    - **双语锚点**：乘前窄位降采样 · Narrow Multiplicands | 全精度点积累加 · FP32 Inner Accumulation | 阻断舍入漂移 · Prevent Rounding Drift

28. **`empirical_black_art_of_layer_sensitivity`**（Act 3.4 · `prose`）
    - **视觉装置**：横向铺开一座完整 Transformer 模型层序列图：中部几十层 QKV / MLP 线性块着翠绿 #2EC492 标明 FP8 Quantization Safe；而夹层的 Softmax / Norm 标亮金 FP32，且最左端 Embedding 首层与最右端 Final Output Head 连同 Cross-Entropy Loss 框亮起珊瑚红 #E84C5C 高敏感保护环（标 First-Order Loss Sensitivity · Keep High Precision）。
    - **双语锚点**：算子精度分流 · Operator Precision Map | 首尾层量化禁区 · First & Last Layer Sensitive | 一阶损失耦合 · Direct Logit Impact

29. **`fp8_bifurcation_e4m3_vs_e5m2`**（Act 3.5 · `number`）
    - **视觉装置**：上下并排展开两条 8 格 A 类实心比特位带（fillOpacity: 0.88，1px #FFFFFF 锐边）：上带 **E4M3**（1 白符号 + 4 金 #FFD43B 指数 + 3 青 #19B5FE 尾数，右侧刻度密、范围窄 `[-448, +448]`，接 Forward Weights & Acts）；下带 **E5M2**（1 白符号 + 5 橙 #F25C3B 指数 + 2 青尾数，右侧跨度猛扩至 `[-57,344, +57,344]`，接 Backward Gradients）。
    - **双语锚点**：八位浮点分家 · FP8 Split: E4M3 vs E5M2 | 前向重精度 · E4M3 (±448) | 反向重范围 · E5M2 (±57,344)

30. **`per_tensor_fp8_scaling_and_outliers`**（Act 3.6 · `number`）
    - **视觉装置**：渲染一块 8 × 16 激活热力网格，右侧挂唯一一枚全局 `FP32 Per-Tensor Scale` 滑块。初始温和激活均清晰落入 FP8 刻度内；突然第 3 行冒出一根刺眼的亮黄 #FFFF00 巨型激活离群尖峰（Outlier = 10³），迫使全局缩放因子暴涨拉大窗口，网格其余 127 格正常小数值当场集体塌陷变黑归零（珊瑚红 #E84C5C Underflow Crush!）。
    - **双语锚点**：单张量全局缩放 · Single FP32 Tensor Scale | 序列通道离群尖峰 · Activation Outliers | 正常值集体归零 · Global Underflow Crush

31. **`mxfp8_block_microscaling_architecture`**（Act 3.7 · `number`）
    - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 微缩放规格切面（1px #C8C6BE 细框，右下角 18px 宋体标注 Rouhani et al., 2023 · OCP Microscaling）：将矩阵每行连续 32 格切分为独立彩色微块（青 #19B5FE、绿 #2EC492、紫 #B87BFF、金 #FFD43B），每块独立绑定一枚 8 比特纯指数缩放因子 **E8M0 (`2^k`, 8 Exp + 0 Mantissa)**——离群尖峰被死死关在自家 32 元素小格内，邻块分辨率丝毫无损！
    - **双语锚点**：块级微缩放 · MXFP8 (1 Scale / 32 Elems) | 纯二次幂缩放码 · 8-Bit E8M0 Scale | 就地隔离离群值 · Local Outlier Containment

32. **`mxfp8_transpose_trap_q`**（Act 3.8 · `question`）
    - **视觉装置**：0.4s 回归纯黑 #000000 舞台：左置按行每 32 格同色对齐 E8M0 缩放块的 MXFP8 矩阵 W（前向 `X @ W` 亮绿灯畅通）；右侧进入反向求导 `dX = dY @ W^T`，矩阵翻转为纵向条纹后，沿新收缩行扫过的水平框瞬间横跨 32 种不同颜色的缩放块并亮起亮金 #FFD43B 问号！语音落定后，底部中央浮现 #FFD43B 金色圆弧思考计时器静默旋转 3 秒。
    - **双语锚点**：前向行块对齐 · Row-Aligned 1×32 Blocks | 反向转置切穿缩放块 · Transpose Cuts Across Scales | 为何零拷贝失效 · Why Transpose Breaks?

33. **`dual_quantized_copies_and_real_speedup`**（Act 3.9 · `reveal`）
    - **视觉装置**：揭晓画面剖开真实 MXFP8 训练管线：输入的母矩阵一分为二，上支按行量化存为青色 `W_q (Row-Scaled)` 喂给前向，下支执行物理转置加重新分块量化存为紫色 #B87BFF `W_t_q (Col-Scaled)` 专供反向！右侧实测加速比柱从虚线理想 `2.0×` 扣除双份量化开销后，稳稳落定在翠绿 #2EC492 实心柱 `+20% ~ 30%+ Net MatMul Speedup`。
    - **双语锚点**：正交方向重量化 · Orthogonal Re-Quantization | 双份量化副本 · Normal + Transposed Copies | 扣除开销净提速 · +20%–30% Real Gain

34. **`mxfp4_minus_six_to_six_frontier`**（Act 3.10 · `number`）
    - **视觉装置**：画布中央拉出一条极简实数轴 `[-6, +6]`，一字排开点亮 4-bit FP4 全部离散可表点（`0, ±0.5, ±1, ±1.5, ±2, ±3, ±4, ±6`，亮金 #FFD43B 发光刻度）。下方还原课堂架构框：每 **16** 个四比特元素组成微块，顶挂一枚青蓝 #19B5FE **8-bit E4M3 Scale Factor**，支撑前沿四比特矩阵运算。
    - **双语锚点**：正负六全部取值 · FP4 Full Set [-6, +6] | 十六元素微块 · 1 E4M3 Scale / 16 Elems | 四比特预训练前沿 · Next-Gen FP4 Frontier

35. **`structured_sparsity_and_moe_tradeoffs`**（Act 3.11 · `prose`）
    - **视觉装置**：左右对照两种稀疏路线：左框细粒度 `2:4 Structured Sparsity`（每 4 格挖空 2 格，算力升但模型表征精度折损持平，#666666 压暗）；右框高亮粗粒度块稀疏 **Mixture-of-Experts (MoE)**，词元路由后整批汇入几座完整翠绿 #2EC492 稠密专家大矩阵，底部另附训练后量化部署流 `Large BF16 Train → Post-Training Quantize`。
    - **双语锚点**：细粒度稀疏权衡 · 2:4 Sparsity Washout | 混合专家块稀疏 · MoE Coarse Block-Dense | 大模预训加训后量化 · Scale + PTQ

36. **`hardware_algorithm_codesign_rule`**（Act 3.12 · `prose`）
    - **视觉装置**：总结第三幕硬件算法协同天平：左侧对 ReLU 标量强行做量化-反量化，珊瑚红 #E84C5C 转换开销远超省下的微末带宽（Net Slowdown）；右侧稠密大矩阵乘在亮金 #FFD43B 张量核心内一步吃尽窄位乘法与访存减半双重红利，右侧引出深蓝 #29ABCA Memory Wall 高墙衔接第四幕。
    - **双语锚点**：标量量化得不偿失 · Scalar Quant Overhead | 矩阵乘独享硬件红利 · Native Tensor Core Support | 直面内存高墙 · Next: The Memory Wall

---

## Act 4 · 内存金字塔与访存铁律：带宽墙、合并访存与存储体冲突 · Memory Hierarchy, Coalescing & Bank Conflicts

37. **`widening_compute_vs_bandwidth_wall`**（Act 4.1 · `prose`）
    - **视觉装置**：纯黑 #000000 画布展开多代硬件归一化倍增对数图（#666666 轴线）：亮白 #FFFFFF / 亮金 #FFD43B Compute (FLOP/s) 曲线一骑绝尘陡峭冲顶，而下方翠绿 #2EC492 Memory Bandwidth (GB/s) 与青蓝 #19B5FE Interconnect 曲线平缓爬行，两条曲线之间张开的珊瑚红 #E84C5C 半透明剪刀口阴影（fillOpacity: 0.32）逐年急剧扩大！
    - **双语锚点**：算存增速剪刀差 · Compute vs Bandwidth Gap | 互联增长迟缓 · Slow Interconnect Scaling | 访存主导优化 · Memory-Bound Era

38. **`prefill_decode_and_layer_disaggregation`**（Act 4.2 · `prose`）
    - **视觉装置**：0.4s 演变为现代分布式推理异构拆解图：上方输入请求在调度网关处一分为二——计算密集的亮金 #FFD43B Prefill (Dense MatMuls) 流向高算力集群，带宽受限的青色 #58C4DD Decode (Token-by-Token) 流向高显存带宽集群；下方小框再展示前沿层级拆解（Attention Chip ↔ MLP Chip，标 Step-1 Layer Disaggregation）。
    - **双语锚点**：预填充与解码分离 · Prefill–Decode Disaggregation | 层级异构分卡 · Attention vs MLP Split | 带宽决定拓扑 · Bandwidth Shapes Clusters

39. **`roofline_target_flat_compute_ceiling`**（Act 4.3 · `prose`）
    - **视觉装置**：切入清爽锐利的对数 Roofline 屋顶线舞台：左段珊瑚红 #E84C5C 斜坡标 Memory-Bound (Stalled on HBM)，右段翠绿 #2EC492 水平屋顶标 Compute-Bound (Saturated Tensor Cores)。一枚亮金 #FFD43B 工作点圆环沿横轴 Operational Intensity (FLOPs / Byte) 向右奋力推进，直指脊点右侧平顶。
    - **双语锚点**：屋顶线作战目标 · Reach the Flat Roof | 摆脱斜坡带宽锁 · Escape Memory Slope | 提升操作强度 · Boost FLOPs / Byte

40. **`four_tier_gpu_memory_pyramid`**（Act 4.4 · `number`）
    - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 硬件存储金字塔切面（1px #C8C6BE 细框，右下角 18px 宋体标注 NVIDIA A100 & H100 Architecture Whitepapers）：自上而下四层锐利梯形阶梯——顶层亮金 Registers (256 KB/SM · ~1 cyc) → 二层紫色 Shared Memory / L1 SRAM (192–256 KB/SM · ~20–30 cyc · >20 TB/s) → 三层青蓝 L2 Cache (40–50 MB · ~200 cyc) → 底层深蓝 Off-Chip HBM (80–141 GB · 2–4.8 TB/s)，右侧标红框越过二层即骤降十倍。
    - **双语锚点**：四级存储金字塔 · 4-Tier Memory Pyramid | 片上寄存器与共享内存 · Regs & Shared SRAM | 出片即慢十倍 · Slow Beyond Shared Memory

41. **`dram_capacitor_grid_and_128b_bursts`**（Act 4.5 · `number`）
    - **视觉装置**：0.4s 回归纯黑 #000000 物理电路剖面，展示底层 DRAM 二维电容矩阵与底端一排读出放大器 Sense Amplifiers。一道缓慢的深橙 #F25C3B 充电脉冲点亮第 0 行字线后，底端整排 32 个单精度槽位同时啪地亮起翠绿 #2EC492 高光，一次性免费吐出完整 **128-Byte Burst Section (32 × FP32)**！
    - **双语锚点**：电容阵列与放大器 · DRAM Sense Amplifiers | 单次激活免费顺带 · Free Contiguous Readout | 128 字节突发窗口 · 128-Byte Burst Section

42. **`memory_coalescing_definition`**（Act 4.6 · `number`）
    - **视觉装置**：在 128 字节突发槽上方悬停 32 通道线程束 T₀..T₃₁：32 道笔直平行的亮青 #19B5FE 寻址射线垂直落入下方连续相邻的 32 个 FP32 格 `[0..31]`。内存控制器亮起翠绿 #2EC492 合拢框 **1 Coalesced Burst Transaction · 128B Used / 128B Transferred = 100% Efficiency**！
    - **双语锚点**：合并访存定义 · Memory Coalescing | 三十二线程命中同窗 · 32 Lanes in 1 Burst | 百分百总线效率 · 100% Bus Utilization

43. **`row_major_vs_column_traversal_q`**（Act 4.7 · `question`）
    - **视觉装置**：画面左侧展开一块 `1024 × 1024` 行优先 FP32 矩阵（水平同行着连续渐变色带标明物理相邻），右侧排开一维平坦显存突发格。此时 32 线程束竖直排列在矩阵第 0 列左端，准备同拍读取 `(0,0), (1,0), ..., (31,0)`，总线计数器旁闪起亮金 #FFD43B 问号！语音落音后，底部中央亮起 #FFD43B 金色圆弧思考计时器静默旋转 3 秒。
    - **双语锚点**：行优先物理存储 · Row-Major Flat Layout | 线程束按列跨行读取 · Vertical Column Load | 触发多少次突发 · How Many Bursts Fire?

44. **`uncoalesced_32x_bandwidth_disaster`**（Act 4.8 · `reveal`）
    - **视觉装置**：32 道珊瑚红 #E84C5C 寻址射线向右散射，每隔 4,096 字节精准扎进 32 个截然不同的 128 字节突发窗口！每个窗口只取走最左 1 格（4B 亮白），其余 31 格（124B）当场化作暗灰碎屑丢弃！右侧仪表盘刺眼跳出 **32 Bursts Fired · 4,096 B Moved for 128 B Used · 32× Bandwidth Waste (96.9% Trash!)**。
    - **双语锚点**：跨行踩入三十二窗 · 32 Separate Bursts | 搬 4096B 仅用 128B · 96.9% Bytes Wasted | 三十二倍带宽崩塌 · 32× Uncoalesced Penalty

45. **`transposing_or_cooperative_sram_turn`**（Act 4.9 · `prose`）
    - **视觉装置**：展示优雅的「片上直角转弯」破局动效：线程束先顺着水平行方向，用 100% 合并突发把整块 `32 × 32` 子矩阵飞速搬进中央紫色 #B87BFF Shared Memory SRAM 缓冲块；关门进驻片上后，线程束再转为竖直方向在片上按列极速读取，彻底绕开片外 DRAM 跨行惩罚。
    - **双语锚点**：水平合并搬入片上 · Coalesced Load to SRAM | 片上九十度转弯 · Turn Corner On-Chip | 规避跨行突发惩罚 · Zero DRAM Waste

46. **`shared_memory_32_interleaved_banks`**（Act 4.10 · `number`）
    - **视觉装置**：推镜放大紫色片上 Shared Memory 内部结构：展开一排标号 `Bank 0` 至 `Bank 31` 的 32 条独立青蓝 #19B5FE 4 字节垂直通道（地址按 `word_idx mod 32` 轮流映射）。当 32 个线程横向读取同一行时，32 条绿色通路一人一格独立命中 32 个存储体，单周期 `1 Cycle` 全员并出！
    - **双语锚点**：三十二路片上存储体 · 32 Interleaved SRAM Banks | 模三十二轮流映射 · Address mod 32 | 无冲突单周期并发 · 1-Cycle Parallel Read

47. **`sram_bank_conflicts_and_plus_one_padding`**（Act 4.11 · `number`）
    - **视觉装置**：左右双框现场对比消除存储体冲突：左框 `32 × 32` 方阵中，第 0 列元素下标 `0, 32, 64, ...` 对 32 取模全等于 0，32 道珊瑚红 #E84C5C 箭头全部挤爆 `Bank 0` 排成 `32 Cycles` 长队（32-Way Bank Conflict!）；右框仅在右侧补上一列浅灰空白格变成 **`32 × 33` (+1 Padding)**，每行下标顺延错开 1 格，第 0 列瞬间均匀铺满 `Bank 0..31`，恢复翠绿 `1 Cycle` 极速通关！
    - **双语锚点**：同体不同址撞车 · 32-Way Bank Conflict | 行宽补一列错位 · +1 Column Padding (32×33) | 恢复单周期吞吐 · Conflict-Free 1 Cycle

48. **`act4_memory_rules_synthesis`**（Act 4.12 · `prose`）
    - **视觉装置**：上下双层并列定格第四幕双铁律——上层 HBM: 128-Byte Coalesced Bursts（#29ABCA），下层 SRAM: 32 Conflict-Free Banks（#B87BFF）；随即镜头向右拉远，暴露五座小算子频繁向底层 HBM 来回倾倒临时张量的拥堵管道，自然导入第五幕算子融合。
    - **双语锚点**：片外突发合并 · HBM Burst Coalescing | 片上存储体无冲突 · SRAM Bank Alignment | 消灭跨核往返 · Next: Operator Fusion

---

## Act 5 · 算子融合与 `torch.compile`：消灭无意义的 HBM 往返 · Operator Fusion & Compilation: Eliminating HBM Round-Trips

49. **`warehouse_conveyor_factory_metaphor`**（Act 5.1 · `prose`）
    - **视觉装置**：纯黑 #000000 画布构建桥本教授经典的几何工厂截面图：左侧深蓝 #29ABCA 巨型仓库 HBM Warehouse，右侧五座分离的小型翠绿 #2EC492 加工车间 SM Kernels，中间仅靠一条纤细的珊瑚红 #E84C5C 双向传送带 Memory Bus 相连；成串数据块在仓库与小车间之间来回折返拥堵，右侧机床大半时间黑屏停工。
    - **双语锚点**：显存郊区大仓库 · HBM Warehouse | 狭窄双向传送带 · Narrow Memory Bus | 往返搬运堵死算力 · Round-Trip Bottleneck

50. **`eager_pytorch_five_kernel_disaster`**（Act 5.2 · `number`）
    - **视觉装置**：将五座小车间精确替换为课堂算式 `y = sin(x)² + cos(x)²` 的动态图节点：`sin`、`cos`、`sq₁`、`sq₂`、`add`。慢动作追踪每一步与底部深蓝 HBM 的上下箭头：每跑完一个节点就把整块临时张量写回 HBM 再读出，右侧计数器一路狂跳定格在珊瑚红 #E84C5C **5 Kernel Launches · 6 Reads + 5 Writes = 11 HBM Trips**！
    - **双语锚点**：即时模式五核拆解 · 5 Eager CUDA Kernels | 六读五写十一趟 · 11 Full-Tensor HBM Passes | 核启动与带宽双罚 · Launch & Bandwidth Tax

51. **`kernel_fusion_one_giant_factory`**（Act 5.3 · `number`）
    - **视觉装置**：一道亮金 #FFD43B 大框将五个算子节点向内强力收拢，合并焊成唯一一座通透琉璃超级大厂 **1 Fused Kernel (Inside SM Registers)**！底部 HBM 只向上射出 1 道青色读取流 `Read x (1×)`，片上寄存器内闪电串完 `sin² + cos²`，最后向 HBM 射回 1 道翠绿写出流 `Write y (1×)`——通行次数由 `11 → 2`，亮起 **5.5× Less HBM Traffic**！
    - **双语锚点**：单核寄存器闭环 · Single Fused Kernel | 一读一写两趟收工 · Only 2 HBM Passes | 流量直降五倍半 · 5.5× Bandwidth Saved

52. **`rmsnorm_and_swiglu_death_by_a_thousand_cuts`**（Act 5.4 · `prose`）
    - **视觉装置**：展开单层 Transformer 真实结构柱：左侧 `SwiGLU (x · σ(x) ⊙ g)`、中部 `RoPE`、右侧 `RMSNorm (x · rsqrt(mean(x²)+ε) · w)` 在未融合状态下向 HBM 喷涌成片深橙 #F25C3B 临时张量块，将底部 MFU 读数压至 `< 0.45`；一键切换融合态后，所有中间碎片在片上彻底蒸发，MFU 进度条跃升回翠绿健康区。
    - **双语锚点**：细碎算子千刀万剐 · Ephemeral Buffer Flood | SwiGLU · RoPE · RMSNorm | 片上蒸发中间张量 · Zero Temp HBM Tensors

53. **`vertical_vs_horizontal_fusion`**（Act 5.5 · `prose`）
    - **视觉装置**：画布左右分栏对比两类融合几何拓扑：左栏 **Vertical Fusion** 将上下串联的 `x → x² → mean → rsqrt` 纵向压入同一条亮青 #19B5FE 寄存器管道；右栏 **Horizontal Fusion** 将原本并列分开读取同一隐状态 `h` 的三块 `Wq, Wk, Wv` 横向拼接焊成一整块宽幅亮金 #FFD43B `Wqkv` 联合矩阵，实现单次读 `h`、满载张量核！
    - **双语锚点**：纵向串联消落盘 · Vertical Producer–Consumer | 横向并列拼宽阵 · Horizontal QKV Merge | 单次读取喂饱张量核 · Read Input Once

54. **`torch_compile_inductor_and_triton`**（Act 5.6 · `prose`）
    - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 编译器架构切面（1px #C8C6BE 细框，右下角 18px 宋体标注 Ansel et al., 2024 · PyTorch 2）：顶部 `@torch.compile` 装饰器捕获 Python 代码 → 中层 `TorchDynamo` 提取计算图 → 底层 `TorchInductor` 自动吐出整洁的融合 **OpenAI Triton** 核函数代码，右侧实测柱对比 Eager `1.0×` vs Compiled **`2×–4×` Non-MatMul Speedup**。
    - **双语锚点**：一行装饰器自动融合 · @torch.compile | 图捕获与代码生成 · Dynamo → TorchInductor | 自动合成 Triton 核 · 2×–4× Faster Glue Ops

55. **`max_autotune_15_minute_benchmark_hunt`**（Act 5.7 · `number`）
    - **视觉装置**：0.4s 回归纯黑 #000000 实机调优赛马场：顶部点亮参数 `torch.compile(model, mode='max-autotune')` 与一枚快进走过 `15:00` 的亮金时钟；中央并排铺开 8 条不同分块组合（`64×64`, `128×64`, `128×128`, `256×128`...）的候选 Triton 核赛道，逐一实测打分后，翠绿 #2EC492 冠军框锁定最快配置写入缓存表。
    - **双语锚点**：极限自动调优 · mode='max-autotune' | 十五分钟实机赛马 · 15-Min Hardware Profiling | 穷举锁定最优分块 · Autotuned Tile Winner

56. **`recomputation_as_bandwidth_trick_q`**（Act 5.8 · `question`）
    - **视觉装置**：铺开课堂三层串联计算图 `x → σ → S2 → σ → S1 → σ → out`：上半部展示标准反向传播——前向 `1 Read + 3 Writes (S2, S1, out)`，反向对称 `4 HBM Ops`，合计标红 **8 Global HBM Accesses**；下半部用亮金虚线框抽离丢弃中间激活 `S2` 与 `S1`，在反向片上重算框旁亮起问号。语音落定后，底部中央浮现 #FFD43B 金色圆弧思考计时器静默旋转 3 秒。
    - **双语锚点**：标准存激活八次访存 · Standard = 8 HBM Ops | 丢弃中间层片上重算 · Discard S2, S1 & Recompute | 访存降为几次 · How Many HBM Accesses Left?

57. **`five_eighths_hbm_traffic_recompute_win`**（Act 5.9 · `reveal`）
    - **视觉装置**：下半部融合重计算流水线瞬间点亮揭晓：前向单核 `Read x + Write out = 2 HBM Ops`；反向单核 `Read (x, dout) + Re-forward σ in 1-Cycle Regs + Write dx = 3 HBM Ops`！右侧总账条由红色 `8` 咔嚓缩减为翠绿 #2EC492 **`5 HBM Accesses (5/8 Traffic!)`**，清晰呈现空闲 ALU 算力换取真切墙钟提速的机制。
    - **双语锚点**：前二后三共五次 · 2 Fwd + 3 Bwd = 5 Ops | 削减八分之三带宽 · 5/8 Total HBM Traffic | 以廉价算力换速度 · Trade Cheap FLOPs for Speed

58. **`graph_breaks_and_dynamic_shape_traps`**（Act 5.10 · `prose`）
    - **视觉装置**：展示一条完整翠绿融合图管道被中间一句 `if x.item() > 0:` 当场劈出珊瑚红 #E84C5C 闪电裂痕（Graph Break · CPU Sync Stall!），退化回碎核序列；右侧对照静态分桶对齐输入（Padded Bucket Shapes + Pure Tensor Ops），融合长管保持无裂痕全速贯通。
    - **双语锚点**：同步求值劈碎计算图 · .item() Graph Break | 动态尺寸重编风暴 · Recompilation Storm | 静态分桶护航 · Clean Static Buckets

59. **`where_automatic_compilers_hit_a_wall`**（Act 5.11 · `prose`）
    - **视觉装置**：自动编译器边界测试台：左路逐元素链顺利被 `TorchInductor` 压成单点绿块；右路推入自注意力结构 `[Q @ K^T] → [Global Row Softmax (N×N)] → [@ V]`，中央巨型深橙 #F25C3B `N × N` 矩阵块远超下方小小的紫色 `192 KB SM SRAM` 槽口，编译器被迫亮起黄色止步牌回退 HBM！
    - **双语锚点**：局部逐元素易融合 · Easy Pointwise Fusion | 全局归约横亘中央 · Global N×N Softmax Wall | 撑破片上缓存上限 · Exceeds 192 KB SRAM

60. **`act5_bridge_to_manual_tiling`**（Act 5.12 · `prose`）
    - **视觉装置**：镜头对准那块卡在 `192 KB` 槽口外的巨型矩阵，一道亮金 #FFD43B 精密激光网格线纵横扫过，将其整整齐齐切割成可轻松塞入片上 SRAM 的微缩方格阵列（Tiling!），顺势推入第六幕分块矩阵乘法主舞台。
    - **双语锚点**：突破自动编译极限 · Beyond Auto-Compilers | 切分网格进驻片上 · Cut Into SRAM Tiles | 压轴王牌分块计算 · Next: Tiling & Waves

---

## Act 6 · 分块矩阵乘法与波量化悬崖：榨干片上 SRAM 与 108 个 SM · Tiled Matrix Multiplication & The Wave Quantization Cliff

61. **`naive_matmul_re_reads_n_times`**（Act 6.1 · `number`）
    - **视觉装置**：纯黑 #000000 画布按经典矩阵乘十字布局摆开左矩阵 `M (N×N)`、上矩阵 `N (N×N)` 与右下输出矩阵 `C (N×N)`。演示朴素无分块核函数：随着输出格 `C[i, j]` 逐个点亮，左矩阵同一行 `M[i, :]` 被珊瑚红 #E84C5C 慢速 HBM 箭头反反复复重读 **N 次**，右侧计数器警示 `Naive HBM Reads = N× per Element · AI Collapses to O(1)`！
    - **双语锚点**：朴素核函数灾难 · Naive Per-Element Kernel | 单元素重读 N 遍 · Read N Times from HBM | 算术强度跌回常数 · AI Drops to O(1)

62. **`tiled_matmul_partitioning_output_c`**（Act 6.2 · `prose`）
    - **视觉装置**：复用十字矩阵台，锐利白线将三块矩阵同步切分为 `T × T`（或 `Br × Bc`）规整棋盘格。高亮右下输出矩阵左上角子块 `C₀₀`（翠绿 #2EC492 2px 描边），一条实线将其独家绑定至中央放大的单颗 SM 直角琉璃框（标 `1 Output Tile ↔ 1 Thread Block · On-Chip Accumulator`）。
    - **双语锚点**：输出矩阵网格切分 · Partition C into T×T Tiles | 单块承包单输出格 · 1 Block Owns 1 C-Tile | 累加器常驻片上 · On-Chip Accumulator

63. **`streaming_k_tiles_through_shared_memory`**（Act 6.3 · `number`）
    - **视觉装置**：连续推进内维滑窗动效：Phase 0 将左阵左上块 `M₀₀`（#19B5FE）与上阵左上块 `N₀₀`（#B87BFF）经单次合并突发拉入 SM 内部的 Shared Memory SRAM 槽；张量核心在槽内飞速闪烁复用 **T 次** 将乘积累加进 `C₀₀`；紧接 Phase 1 滑入 `M₀₁` 与 `N₁₀` 继续片上累加，全程零 HBM 临时落盘！
    - **双语锚点**：沿收缩维分步推进 · Step Along K in Phases | 单次搬入片上暂存 · Load M00, N00 Once to SRAM | 片上极速复用 T 次 · Reuse T× On-Chip

64. **`exact_t_times_hbm_traffic_reduction`**（Act 6.4 · `number`）
    - **视觉装置**：双区联动左置滑窗几何图，右置精确流量对比天平：上排无分块深橙长条 `Global Reads = N`，下排分块后缩短 T 倍的翠绿短条 **`Global Reads = N / T`**（旁附片上紫色高速条 `SRAM Reads = T`）。当滑块推至 `T = 128`，右侧亮起耀眼亮金 #FFD43B 徽标 **`128× Reduction in HBM Traffic!`**。
    - **双语锚点**：全局读取除以 T · N → N / T HBM Reads | 片上承接重复访问 · T× Reuse in Shared SRAM | 百倍压缩显存流量 · T× Bandwidth Saving

65. **`sram_capacity_ceiling_on_tile_size`**（Act 6.5 · `number`）
    - **视觉装置**：向右继续拉动分块尺寸滑块 `T`（`64 → 128 → 256 → 512`）：单颗 SM 内部的紫色 Shared Memory 容量槽（标 `A100: 192 KB · H100: 256 KB`）与青色寄存器槽（`256 KB`）迅速涨满；刚一越过 `256` 踏向 `512`，两块输入瓦片当场撑破紫色边框亮起珊瑚红 #E84C5C `SRAM Overflow / Occupancy Crush!`，锁死最优甜点区间。
    - **双语锚点**：单核缓存容量硬顶 · 192–256 KB SMEM Ceiling | 双输入块加双缓冲 · Input Tiles + Double Buffer | 甜点分块尺寸 · Optimal T ≈ 128–256

66. **`skinny_edge_tiles_and_burst_misalignment`**（Act 6.6 · `number`）
    - **视觉装置**：上下双图揭示非对齐尺寸双重惩罚：上图对比 `256 × 256`（4 块严丝合缝满载绿格）与 **`257 × 257`**（切出 9 块，右缘与底缘多出 5 块 99% 填零的珊瑚红 #E84C5C 1 格宽废块）；下图展示行宽 `257` 把每行首地址顶歪 1 格，导致原本 1 次突发读完的子块行横跨两道突发边界（2× Burst Reads!）。
    - **双语锚点**：加一衍生边缘废块 · 256→257 Skinny Sliver Tiles | 九成九无效填零 · 99% Padded Zeros | 行跨度顶歪突发窗 · Misaligned Burst Stride

67. **`karpathy_nanogpt_50257_to_50304_win`**（Act 6.7 · `number`）
    - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 实证代码切面（1px #C8C6BE 细框，右下角 18px 宋体标注 Karpathy, 2023 · nanoGPT）：展示词表维度由 `vocab_size = 50257`（尾部参差错位红边）向上补齐 47 列零填充至 **`vocab_size = 50304 (128 × 393)`**（严丝合缝对齐青色突发格与张量核块），右侧实测速度计逆势跳出翠绿 **`+25% Speedup!`**。
    - **双语锚点**：卡帕西词表填充奇案 · 50,257 → 50,304 (=128×393) | 多算 47 列反提速 · More FLOPs, Faster Run | 对齐突发与张量核 · +25% Alignment Win

68. **`solving_plot_layer_1_and_2_divisibility`**（Act 6.8 · `number`）
    - **视觉装置**：0.4s 重返第一幕开场那张方阵吞吐实测全图，按维度 `N` 的最大 2 的幂次整除因子逐层点亮五条高对比分层轨迹：底部蓝线 `Odd (÷1)`（#29ABCA）与橙线 `÷2`（#F25C3B）低迷爬行，中层绿线 `÷8`（#2EC492）稳步抬升，顶层亮金红紫双线 `÷16`（#E84C5C）与 `÷32`（#B87BFF）因完美填满突发窗口而重合锁定最高包络线！
    - **双语锚点**：破解分层吞吐彩带 · Power-of-Two Divisibility Bands | 奇偶错位垫底 · ÷1 & ÷2 Unaligned | 十六与三十二登顶 · ÷16 & ÷32 Full Bursts

69. **`wave_quantization_1792_to_1793_q`**（Act 6.9 · `question`）
    - **视觉装置**：镜头推向吞吐曲线顶部包络线在 **`N = 1792 → 1793`** 处垂直砸下的惊人深坑！左侧列出分块参数 `Tile = 256 × 128`：`N = 1792` 切出 `7 × 14 = 98 Tiles`，`N = 1793` 切出 `8 × 15 = 120 Tiles`；下方摆开 **A100: 108 SMs** 空槽阵列并亮起亮金 #FFD43B 问号。语音落定后，底部中央浮现 #FFD43B 金色圆弧思考计时器静默旋转 3 秒。
    - **双语锚点**：1792 到 1793 断崖 · N = 1792 → 1793 Cliff | 98 块跳至 120 块 · 98 vs 120 Tiles (256×128) | 108 核为何暴跌 · Why Plunge on 108 SMs?

70. **`a100_108_sm_tail_wave_cliff`**（Act 6.10 · `reveal`）
    - **视觉装置**：A100 的 `108` 格 SM 阵列上下双帧直观揭晓：上帧 `N = 1792` 时，`98` 枚翠绿 #2EC492 分块一轮全部落入 `108` 格 SM（**1 Wave · Done!**）；下帧 `N = 1793` 时，Wave 1 填满全部 `108` 格 SM，紧接着开启 **Wave 2**——仅左端 `12` 格 SM 亮起深橙色处理零头块，右侧整整 **`96` 格 SM（89% 芯片面积！）彻底变黑空转一整轮**（旁注 `109 Blocks → 107 Idle SMs`）！
    - **双语锚点**：波量化悬崖揭秘 · Wave Quantization | 98 块单波收工 · 1 Wave Fits 108 SMs | 12 零头拖垮 96 核空等 · Tail Wave Leaves 89% Idle

71. **`fixing_wave_quantization_splitk_streamk`**（Act 6.11 · `prose`）
    - **视觉装置**：沿用 `108` 格 SM 阵列演示现代持久调度修复 **Stream-K / Split-K**：原本孤零零拖在第二轮的 `12` 个输出块沿着内维 `K` 被精准切碎成均匀薄片，平铺填满全部 `108` 格 SM 的尾部时间槽，整片黑色空转区瞬间化作齐整的翠绿 #2EC492 满载收尾线！
    - **双语锚点**：内维切分归约 · Split-K Reduction | 持久负载均衡 · Stream-K Work Sharing | 抚平尾部空转气泡 · Eliminate Tail Idle Wave

72. **`six_gpu_tricks_complete_arsenal`**（Act 6.12 · `prose`）
    - **视觉装置**：画布整齐汇拢前六幕铸就的六枚锐利几何徽章——No Divergence · Microscaling · Coalescing · Fusion · Recomputation · SRAM Tiling，六道高饱和光束向中央一点汇聚，轰然点亮第七幕终章核心标志：**FlashAttention**！
    - **双语锚点**：六大加速武器合拢 · 6 GPU Optimization Pillars | 一切围绕减少搬运 · Minimize Data Movement | 终章胜利巡礼 · Finale: FlashAttention

---

## Act 7 · FlashAttention 全解：在线 Softmax 递推与分块注意力革命 · FlashAttention Inside Out: Online Softmax & IO-Aware Tiling

73. **`standard_attention_quadratic_hbm_disaster`**（Act 7.1 · `number`）
    - **视觉装置**：纯黑 #000000 画布展开标准自注意力显存灾难解剖图：两侧修长纤细的输入 `Q, K, V (N × d, d=128)` 着青蓝 #19B5FE；然而中央 `Q @ K^T` 轰然膨胀出一块遮天蔽日的珊瑚红 #E84C5C 巨型方阵 **`S, P (N × N)`**，粗大红箭反复砸向底层 HBM（`Write S → Read S → Write P → Read P`），右侧跳出刺眼读数 **`O(N²) HBM Reads/Writes & O(N²) Memory`**！
    - **双语锚点**：瘦长输入与巨型方阵 · Slender N×d vs Giant N×N | 反复落盘慢速显存 · Materialize S & P in HBM | 二次方带宽灾难 · Quadratic O(N²) Traffic

74. **`why_global_softmax_blocks_naive_tiling`**（Act 7.2 · `prose`）
    - **视觉装置**：用亮金 #FFD43B 分块虚线尝试切割整条 `Q K^T → Softmax → P V` 流水线：左端 `Q K^T` 与右端 `P V` 顺畅化作独立小方格，唯独中央 `Row-Wise Softmax` 亮起一道横贯整行全部 `N` 列的珊瑚红 #E84C5C 水平死锁链条（标 `Global Max m & Sum l Couple All Tiles Across Row!`），拦断朴素片上融合。
    - **双语锚点**：矩阵乘天然可分块 · MatMuls Tile Easily | 全局归一化锁死整行 · Global Softmax Coupling | 跨列依赖阻碍融合 · Row-Wide Dependency

75. **`safe_softmax_three_pass_bottleneck`**（Act 7.3 · `number`）
    - **视觉装置**：推镜放大单行长度为 `N` 的标准安全 Softmax 三趟扫描带：Pass 1 从头扫到尾找全局行最大值 `m = max(x)`；Pass 2 再扫全行算平移指数并求和 `l = Σ exp(xᵢ - m)`；Pass 3 第三遍扫全行输出 `exp(xᵢ - m) / l`。下方微型紫色 SRAM 槽在 `N = 32,768` 长条面前显得微不足道。
    - **双语锚点**：防溢出减最大值 · Subtract Max for Stability | 传统三遍全行扫描 · 3 Full-Row Passes | 长序列无法驻留片上 · Full Row Exceeds SRAM

76. **`online_softmax_rescaling_riddle_q`**（Act 7.4 · `question`）
    - **视觉装置**：双区联动在线递推黑板：左半行 Tile 1 已扫过（压暗锁定禁止重读 HBM），寄存器存着 `m₀` 与 `l₀ = Σ exp(x - m₀)`；此时右半行 Tile 2 滑入 SRAM，跳出一根更高的亮金最大值柱 **`m₁ > m₀`**，旧基准瞬间失准！在 `l₀ × [ ? ]` 乘法框内闪起亮金 #FFD43B 问号。语音落定后，底部中央浮现 #FFD43B 金色圆弧思考计时器静默旋转 3 秒。
    - **双语锚点**：流式分块禁止回读 · No HBM Re-Read Allowed | 新块刷新更大极值 · New Max m₁ > m₀ | 乘何因子精确对齐 · Exact Rescaling Factor?

77. **`milakov_gimelshein_exact_exponential_update`**（Act 7.5 · `reveal`）
    - **视觉装置**：问号框轰然绽放揭晓亮金 #FFD43B 精确重标定因子 **`exp(m₀ - m₁)`**（角标 Milakov & Gimelshein, 2018）！左侧几何柱高度随乘子 `exp(m₀ - m₁) ∈ (0, 1]` 同步精准等比回缩对齐新基准 `m₁`，右侧公式联动变形 `exp(x - m₁) = exp(x - m₀) · exp(m₀ - m₁)`，拼成翠绿单遍递推式 `l₁ = l₀ · exp(m₀ - m₁) + Σ exp(x_new - m₁)`（标 **0.000 Approximation Error!**）。
    - **双语锚点**：指数拆分恒等式 · Exact Exponential Identity | 乘 exp(m₀ - m₁) 重标定 · Safe Factor in (0, 1] | 零误差单遍流式递推 · Exact 1-Pass Online Softmax

78. **`fusing_pv_into_online_output_accumulator`**（Act 7.6 · `prose`）
    - **视觉装置**：在 `m` 与 `l` 递推式正下方，同步并入输出矩阵累加槽 **`O_acc (Br × d)`**（翠绿 #2EC492 琉璃框）：每滑入新块 `(Kⱼ, Vⱼ)`，旧累加器 `O_acc` 先同步乘上同一枚金色标量 `exp(m₀ - m₁)`，紧接张量核心叠加上 `exp(Sᵢⱼ - m₁) @ Vⱼ`，直到行末才执行唯一一次标量除法 `O = O_acc / l_final`！
    - **双语锚点**：输出块同步重标定 · Rescale Output O by exp(m₀-m₁) | 张量核直接累加 PV · Fuse P·V On-Chip | 末尾单次归一化 · Divide by l Once at End

79. **`flashattention_sram_tile_walkthrough`**（Act 7.7 · `number`）
    - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 经典架构切面（1px #C8C6BE 细框，右下角 18px 宋体标注 Dao et al., 2022 / Dao, 2023）：还原课堂虚线 SRAM 框与深蓝 HBM 框联动——查询块 `Qᵢ` 与迷你状态 `(Oᵢ, mᵢ, lᵢ)` 牢牢钉在片上 SRAM 虚线框内，右侧 HBM 中的 `(K₁, V₁) → (K₂, V₂) → ...` 依次流式穿过片上算出局部内积后即刻消散，HBM 中全程零 `N × N` 痕迹！
    - **双语锚点**：查询块常驻片上 · Pin Qᵢ & Oᵢ in SRAM | 键值块流式掠过 · Stream (Kⱼ, Vⱼ) Tiles | 零中间方阵落盘 · Zero N×N HBM Writes

80. **`flashattention_1_vs_2_loop_order_and_warps`**（Act 7.8 · `prose`）
    - **视觉装置**：0.4s 回归纯黑 #000000 左右双代对比台：左栏 FlashAttention-1（外循环 K,V · 内循环 Q，红色箭头显示 `O` 反复进出 HBM）；右栏高亮 **FlashAttention-2**（外循环切分 `Q` 块独立承包给各 SM 线程块，`Oᵢ` 全程锁在寄存器只写回 1 次，且末尾再除 `lᵢ` 砍掉非矩阵标量开销，束内按 Q 行切分零同步冲突），速度柱再翻倍！
    - **双语锚点**：内外循环彻底翻转 · Outer Q Loop, Inner KV Loop | 输出块全程驻留寄存器 · Oᵢ Stays in Registers | 推迟除法削减标量开销 · Defer 1/l Division

81. **`subquadratic_hbm_io_and_linear_memory`**（Act 7.9 · `number`）
    - **视觉装置**：双柱加双曲线胜利记分牌：左区 HBM 通信字节柱从高耸珊瑚红 `Θ(N²)` 骤缩 5 至 9 倍降为翠绿 #2EC492 **`Θ(N² d² / M)`**（端到端提速 `2×–4×`）；右区显存容量曲线对比标准注意力陡峭爆炸的红线 `O(N²)` 与 FlashAttention 平直延伸至 `128K–1M Tokens` 的亮青 #58C4DD 直线 **`O(N)`**！
    - **双语锚点**：片上缓存抵消访存 · HBM IO = Θ(N²d² / M) | 通信骤降五至九倍 · 5×–9× Less HBM Traffic | 显存降维线性增长 · O(N²) → Linear O(N)

82. **`backward_pass_recomputation_faster_with_more_flops`**（Act 7.10 · `number`）
    - **视觉装置**：展示反向传播点睛一笔：前向仅在 HBM 留存纤细的 `Q, K, V, O` 与一条极窄亮金 `L = m + log(l)` 向量（`O(N)`）；反向求导时各 SM 重载小块进 SRAM 当场重算 `Sᵢⱼ` 与 `Pᵢⱼ`！右侧并列两组反转对比条——计算量条虽略增一截（`More FLOPs`），总墙钟耗时条却因砍掉巨额红色 HBM 搬运而显著缩短（翠绿 **`Faster Backward Wall-Clock!`**）。
    - **双语锚点**：仅存对数分母向量 · Store Only Linear L = m+log(l) | 反向片上实时重算 · Recompute Sᵢⱼ, Pᵢⱼ in SRAM | 多算反而更快奇迹 · More FLOPs, Faster Runtime!

83. **`beyond_cargo_culting_hardware_aware_design`**（Act 7.11 · `prose`）
    - **视觉装置**：全景收束星图：底层三块硅片基石 **32-Lane SIMT Warps · 15× Tensor Cores · SRAM–HBM Pyramid** 向上放射出清晰逻辑光路，串联起 `128B Coalescing`、`MXFP8 Dual Copies`、`50,304 Padding`、`108-SM Wave Cliff`、`FlashAttention` 以及右上角硬件感知新架构（`GQA · MLA · FlashAttention-3`），划除盲目凑数的迷信标签。
    - **双语锚点**：告别盲目凑数口诀 · No More Cargo-Culting 32 | 硅片物理贯通全局 · Coherent Silicon Model | 硬件感知架构设计 · Hardware-Aware Models

84. **`closing_handoff_to_lecture_6_triton`**（Act 7.12 · `prose`）
    - **视觉装置**：全片收尾镜头平滑推向右侧开启的通透琉璃代码终端（2px #2EC492 描边），浮现真实装饰器 `@triton.jit` 与 `def flash_fwd_kernel(...)` 首行光标，旁边并列 `Nsight Systems` 时序探针图标与 `Lecture 6 · Writing GPU Kernels in Triton` 预告锚点，在柔和余韵中定格收束。
    - **双语锚点**：从硬件蓝图到代码实战 · Blueprint to Live Code | 性能剖析与核函数开发 · Nsight & Custom Kernels | 第六讲 Triton 见 · Next: OpenAI Triton
