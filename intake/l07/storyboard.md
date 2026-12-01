# 分镜 · L07 完整原课 44 分钟正片版（跨卡通信与并行原语：从 NCCL 到 DDP、FSDP 与流水线）

> **体量与风格**：7 幕 · 84 镜 · 约 44 分钟完整 3Blue1Brown 深度正片。严格遵守 `VISUAL_CONSTITUTION_v2.md` 与 `src/theme/palette.ts`（纯黑底 `#000000` + 16+1 标准 3B1B 色板），**英文原声 (`Orus`) + 纯中文字幕 + 画面关键术语中英对照**。全程零 3D 立方体、零圆角卡片、零胶囊徽章、零汉字描边动画，相邻镜号连续复用演化同一套 2D 扁平几何装置。

---

## Act 1 · 推广内存金字塔：从单卡 SRAM/HBM 到千卡互联拓扑 · The Generalized Hierarchy: From Single-GPU SRAM to NVLink & InfiniBand

1. **`single_to_multi_gpu_unifying_thesis`**（Act 1.1 · `prose`）
   - **视觉装置**：纯黑 #000000 画布中央先聚焦上一讲的单卡扁平剖面框（#19B5FE 2px 锐边，fillOpacity: 0.34）：左侧亮金 #FFD43B Tensor Cores 与右侧深蓝 #29ABCA 本地 HBM 之间拉出距离双箭头；随即镜头平滑拉远十倍，单卡框缩为左上角第 0 号格，向右下方整齐铺开 4 × 4 直至微缩千卡扁平阵列，一条珊瑚红 #E84C5C 跨芯片数据流横跨画布连接远端显存与本地算术核心。
   - **双语锚点**：算力远离数据 · Compute Far From Data | 单卡至千卡 · 1 to 1,000+ GPUs | 消除传输瓶颈 · Avoid Transfer Bottlenecks

2. **`two_reasons_capacity_and_throughput`**（Act 1.2 · `number`）
   - **视觉装置**：复用多卡网格向左右分立两座高饱和对比实验台：左台 Capacity Wall 绘制一块 192 GB B200 HBM 直角琉璃容器（#29ABCA，旁附 80 GB H100 刻度），上方一块 1T 参数全状态巨型深橙 #F25C3B 实心矩形轰然压下并触发珊瑚红 #E84C5C OOM 越界线；右台 Throughput Wall 将工作量平摊入 8 张 #2EC492 翠绿算力条缩短耗时轴，底部反向亮起亮金 #FFD43B 通信带宽开销计。
   - **双语锚点**：显存容量墙 · 192 GB B200 vs 1T Model | 吞吐时间墙 · Compute Speedup | 带宽买时间 · Bandwidth Tradeoff

3. **`four_tier_generalized_hierarchy`**（Act 1.3 · `prose`）
   - **视觉装置**：0.4s 净空后自顶向下搭建占安全区高度 72% 的四级扁平直角存储金字塔（A 类实心阶梯，fillOpacity: 0.86，1.5px #FFFFFF 锐边）：顶层亮金 #FFD43B L1 / Shared SRAM（旁标 Fusion & Tiling）→ 第二层翠绿 #2EC492 Local HBM（高亮 Fast Today!）→ 第三层青蓝 #19B5FE Intra-Node NVLink + NVSwitch → 底层深紫 #B87BFF Multi-Node InfiniBand / Ethernet（旁标 Replication & Sharding）。
   - **双语锚点**：广义存储金字塔 · Generalized Hierarchy | 本地 HBM 成快存 · Local HBM Is Fast | 复制与分片 · Replication & Sharding

4. **`classic_pcie_and_home_ethernet_bottleneck`**（Act 1.4 · `number`）
   - **视觉装置**：推镜展开传统工作站双机拓扑图：左机框内 CPU、Host RAM 与两张 GPU 共挂一条细窄 #666666 PCIe 总线树（标注 PCIe v7 x16: 242 GB/s · Gen5: 64 GB/s），数据流在树根处拥堵；跨出左机连向右机的细线标 Home Ethernet ~200 MB/s（#E84C5C 珊瑚红警示脉冲缓慢爬行），直观呈现家用拼卡训练的吞吐死结。
   - **双语锚点**：共享总线树 · Shared PCIe Bus | 理论峰值 · 242 GB/s (PCIe v7) | 家用以太网瓶颈 · ~200 MB/s Ethernet

5. **`datacenter_nvlink_and_nvswitch_node`**（Act 1.5 · `number`）
   - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 硬件架构文献切面（1px #C8C6BE 细框，右下角 18px 宋体标注 NVIDIA H100 & Blackwell NVLink Architecture）：上方 8 枚扁平 GPU 块各自伸出 18 根青蓝 #19B5FE 直线（标 NV18）汇聚底部亮金 #FFD43B NVSwitch 全交叉矩阵，CPU 框置灰旁落；右侧并列两条实心带宽柱——H100: 900 GB/s vs 3.9 TB/s HBM，B200: 1.8 TB/s vs 8.0 TB/s HBM（约 4.4× 阶差）。
   - **双语锚点**：绕开处理器直连 · Bypass CPU via NVSwitch | H100 十八路互联 · 900 GB/s (NV18) | B200 第五代互联 · 1.8 TB/s vs 8 TB/s HBM

6. **`scaling_beyond_a_node_infiniband_pods`**（Act 1.6 · `prose`）
   - **视觉装置**：0.4s 回归纯黑 #000000 画布，将刚才的 8 卡 NVSwitch 节点收拢为左下一枚紧凑模组，横向复制出 4 台节点组成 Pod：每张 GPU 下方经 PCIe 接出亮青 #58C4DD 网卡 NIC，向上汇入紫色 #B87BFF InfiniBand 叶脊交换层；最外围跨 Pod 边界则以细橙线 #F25C3B 标注 Converged Ethernet，清晰呈现随规模扩张逐级降速的物理铁律。
   - **双语锚点**：交换机端口极限 · Switch Radix Limit | 跨机光纤集群 · InfiniBand Pods | 规模越大越慢 · Scale vs Bandwidth

7. **`traditional_tcp_kernel_copy_vs_rdma`**（Act 1.7 · `prose`）
   - **视觉装置**：放大两台节点间的网卡通道做上下双轨延迟解剖：上轨 Traditional TCP/IP 中，数据块从 GPU0 经 PCIe 拷入珊瑚红 #E84C5C CPU OS Kernel Socket Buffer 排队拆包再推向 NIC，耗时条拉得极长；下轨点亮翠绿 #2EC492 RDMA 直通隧道，GPU0 显存经 InfiniBand / NVLink 硬件级直接写入远端 GPU1 显存，两端 CPU 全程保持 opacity: 0.16 静默休眠。
   - **双语锚点**：内核套接字拷贝 · OS Kernel Buffer Copy | 远程直接内存访问 · RDMA Zero-CPU Bypass | 直读写远端显存 · Direct GPU-to-GPU

8. **`nvl72_rack_domain_and_roce_ethernet`**（Act 1.8 · `number`）
   - **视觉装置**：左半区竖起一座占高 70% 的扁平锐利机柜剖面框 NVL72 Rack（#FFD43B 2px 描边）：内部整齐叠放 9 层计算托盘（每层绘 2 Grace CPUs + 8 GPUs 微缩格），右侧一条贯通全柜的青蓝 #19B5FE NVSwitch 背板将整整 72 张卡锁进同一超高速域！右半区点亮翠绿 #2EC492 RoCE (RDMA over Converged Ethernet) 通道，绕开 CPU 直连跨机柜交换机。
   - **双语锚点**：整机柜七十二卡 · Blackwell NVL72 Domain | 九层托盘全互通 · 9 Trays × 8 GPUs | 融合以太网直通 · RoCE v2 RDMA

9. **`odd_nine_gpu_straggler_riddle_q`**（Act 1.9 · `question`）
   - **视觉装置**：画布呈现极具张力的 8 + 1 不对称分配现场：左框 Node 1 内 8 张 GPU 由粗壮亮青 #58C4DD NVLink（1.8 TB/s）紧密咬合；右框 Node 2 内孤零零停着第 9 张 GPU，两框之间仅连一根细窄深橙 #F25C3B 跨机慢速线。9 张卡上方悬起同步训练时钟与亮金问号，随提问尾音落下，画布底部中央亮起 #FFD43B 金色圆弧思考计时器进入 3 秒静默留白。
   - **双语锚点**：八加一不对称拓扑 · 8 Intra-Node + 1 Remote | 仅增一成算力 · +12.5% Compute | 为何反而更慢 · Why Slower on 9 GPUs?

10. **`bottleneck_link_and_tpu_torus_contrast`**（Act 1.10 · `reveal`）
   - **视觉装置**：揭晓瞬间分为左右双景：左景中 Node 1 的 8 条翠绿计算进度条瞬间跑完，却集体撞上珊瑚红 #E84C5C Waiting on Link 8↔9 阻塞墙，总耗时反超纯 8 卡模式！右景平滑展开 Google TPU 扁平 2D/3D Torus 环面网格（#B87BFF 芯片格通过四向 #58C4DD ICI 直连链路与首尾环绕弧线互连，无外部中心交换机），完成两大硬件流派对照。
   - **双语锚点**：最慢链路木桶效应 · Bottleneck Straggler Link | 谷歌脉动环面网 · Google TPU 3D Torus | 芯片间直连 · Direct ICI Links

11. **`executable_multiprocessing_lecture_note`**（Act 1.11 · `prose`）
   - **视觉装置**：连续推镜切入占宽 76% 的直角通透琉璃可执行代码台 lecture_08.py（#29ABCA 2px 描边，fillOpacity: 0.35，薄等宽纯白源码）：顶部清晰亮起日程映射锚点 2026 Lecture 7 ← lecture_08.py，左栏单步高亮 spawn(fn, world_size=4) 调试指针，右栏同步滚动真实四卡并发终端输出日志 lecture_08_stdout.txt。
   - **双语锚点**：可执行并行脚本 · Executable lecture_08.py | 单步追踪与并发日志 · Trace vs Multi-GPU Stdout | 衔接第二次大作业 · Assignment 2 Blueprint

12. **`two_part_lecture_roadmap`**（Act 1.12 · `prose`）
   - **视觉装置**：代码台向底层收拢为双翼总路线图（占安全区宽度 80%，无圆角无编号徽章）：左翼 Part 1 · Building Blocks 点亮三块青金实心阶梯 Collectives Algebra（#58C4DD）→ NCCL & Process Groups（#19B5FE）→ Live 400 GB/s Benchmark（#FFD43B）；右翼 Part 2 · Distributed Training 展开四道正交切分轨 DDP / FSDP（#2EC492）· Tensor Parallel（#F25C3B）· Pipeline Parallel（#B87BFF）· 5D Triad（#DF5296）。
   - **双语锚点**：上半场通信原语 · Part 1: Collectives & NCCL | 下半场三大并行 · Part 2: DDP · TP · PP | 五维大一统 · 5D Synthesis

---

## Act 2 · 集合通信代数：六大经典原语与 `All-Reduce = Reduce-Scatter + All-Gather` · Algebra of Collectives: From Broadcast to the Fundamental Decomposition

13. **`why_1980s_collectives_beat_point_to_point`**（Act 2.1 · `prose`）
   - **视觉装置**：Act 2 章卡过后，画布左半区演示 16 个节点间手写 send/recv 的珊瑚红 #E84C5C 交叉折线网（纠缠打结并闪烁 Deadlock 警示，随即压暗至 opacity: 0.16）；右半区升起一枚锐利亮青 #58C4DD 全局集合通信模板框 Collective Template (1980s HPC)，内部自动对齐为规整的高饱和青绿并行流束。
   - **双语锚点**：告别点对点乱麻 · No Point-to-Point Spaghetti | 八十年代超算原语 · 1980s HPC Collectives | 全局通信模板 · Global Routing Pattern

14. **`world_size_and_rank_coordinates`**（Act 2.2 · `number`）
   - **视觉装置**：在纯黑 #000000 画布中央立起贯穿全幕的四行标准秩号实验台（占宽 74%）：左侧纵向排列四枚直角琉璃设备头标 Rank 0 · Rank 1 · Rank 2 · Rank 3（#19B5FE 2px 描边），外侧大括号高亮亮金 #FFD43B World Size W = 4；右侧每行展开 4 格待填扁平张量槽位，锁定全幕几何坐标系。
   - **双语锚点**：世界大小 · World Size W = 4 | 设备秩号 · Rank 0 .. W−1 | 四卡张量网格 · 4-Rank Tensor Grid

15. **`broadcast_one_to_all_checkpoint_init`**（Act 2.3 · `number`）
   - **视觉装置**：复用四行实验台演示 Broadcast：初始仅 Rank 0 行填满高饱和亮金 #FFD43B 实心四元格 [0, 1, 2, 3]（Rank 1..3 为虚线空槽）；触发 Broadcast (src=0) 后，三道 #FFD43B 直角扇出流束从上方净空通道同步落入 Rank 1..3，四行齐刷刷亮起一模一样的 [0, 1, 2, 3]，右上附 #B0B8C4 单行注记：常用于开局权重分发。
   - **双语锚点**：一对多全量复制 · Broadcast (1-to-All) | 任意指定源节点 · Configurable Root Rank | 初始权重同步 · Checkpoint Init

16. **`scatter_slicing_across_ranks`**（Act 2.4 · `number`）
   - **视觉装置**：同一四行实验台无缝切换至 Scatter：初始 Rank 0 行的四格分别着四色——[0] 青 #19B5FE、[1] 绿 #2EC492、[2] 金 #FFD43B、[3] 紫 #B87BFF；触发 Scatter 后，四枚单格各自沿斜向净空导轨精准滑落对位：Rank 0 留 [0]、Rank 1 得 [1]、Rank 2 得 [2]、Rank 3 得 [3]，每张卡各司一格。
   - **双语锚点**：单源切片下发 · Scatter (1-to-All Slice) | 按秩号对位发牌 · Shard r → Rank r | 局部计算起点 · Local Shard Input

17. **`gather_inverse_concatenation`**（Act 2.5 · `number`）
   - **视觉装置**：将上一镜动效时间轴精确逆转演示 Gather：起点处 Rank 0..3 各自持有单格 [0]、[1]、[2]、[3]（四色实心块）；触发 Gather (dst=0) 后，Rank 1..3 的色块沿导轨向上收拢汇入 Rank 0 行，按秩号顺序首尾严丝合缝拼接还原出 [0, 1, 2, 3]，其余三行退回 opacity: 0.18。
   - **双语锚点**：散播精确逆运算 · Inverse of Scatter | 多源收拢拼接 · Gather (All-to-1 Concat) | 单点汇聚还原 · Root Rank Assembly

18. **`reduce_associative_aggregation`**（Act 2.6 · `number`）
   - **视觉装置**：保持与 Gather 完全一致的四行起点 [0]、[1]、[2]、[3]，中央竖起一枚亮金 #FFD43B 归约漏斗算子 ⊕ = SUM (Associative & Commutative)：四枚数值向内坍缩相加 0 + 1 + 2 + 3，在 Rank 0 输出格迸发出高饱和翠绿 #2EC492 单值 [6]（旁列 MIN / MAX 切换小标，对比 Gather = Concatenation）。
   - **双语锚点**：结合交换归约 · Associative Reduce (⊕) | 跨卡求和落单点 · 0+1+2+3 = 6 on Rank 0 | 对比拼接收集 · Sum vs Concat

19. **`all_gather_every_rank_gets_full_tensor`**（Act 2.7 · `number`）
   - **视觉装置**：切入三大主力之首 All-Gather，四行起点分别放入 [6]（青）、[10]（绿）、[14]（金）、[18]（紫）：高亮词根前缀 All = Destination Is Every Rank！四色分片经右侧环形交换导轨同时向全员广播复制，眨眼间 Rank 0、Rank 1、Rank 2、Rank 3 四行全部拼齐完整的四色长条 [6, 10, 14, 18]！
   - **双语锚点**：全员收集拼接 · All-Gather (All-to-All Concat) | 前缀 All 全覆盖 · Output on Every Rank | 分片权重现场还原 · Reconstruct Shards

20. **`reduce_scatter_sum_and_shard_simultaneously`**（Act 2.8 · `number`）
   - **视觉装置**：展开课堂核心 4 × 4 矩阵算例演示 Reduce-Scatter：Rank 0 持 [0, 1, 2, 3]、Rank 1 持 [1, 2, 3, 4]、Rank 2 持 [2, 3, 4, 5]、Rank 3 持 [3, 4, 5, 6]。四道垂直求和光柱分别扫过第 0..3 列算出 6、10、14、18，随即沿主对角线精准落位：Rank 0 仅留第 0 列和 [6]，Rank 1 留 [10]，Rank 2 留 [14]，Rank 3 留 [18]！
   - **双语锚点**：归约散播一体 · Reduce-Scatter | 逐列求和 · Column Sums [6, 10, 14, 18] | 对角分片落位 · Rank r Keeps Sum[r]

21. **`collective_decomposition_and_ring_cost_q`**（Act 2.9 · `question`）
   - **视觉装置**：左侧保留 4 × 4 输入阵（标每卡梯度大小 M Bytes），右侧目标框要求全部 W 张卡都拿到完整 [6, 10, 14, 18]（All-Reduce）；上方画一条打叉的珊瑚红 #E84C5C O(W·M) 群发爆炸曲线，中间留出两格亮金虚线原语串联槽 [ ? ] → [ ? ] 与单卡字节上限 < 2M 问号，落音后底部升起 #FFD43B 金色圆弧思考计时器。
   - **双语锚点**：全归约构造之谜 · How to Build All-Reduce? | 拒绝随卡数爆炸 · Avoid O(W·M) Traffic | 两步串联恒等式 · Two-Step Identity?

22. **`all_reduce_equals_reduce_scatter_plus_all_gather`**（Act 2.10 · `reveal`）
   - **视觉装置**：两格虚线槽轰然点亮揭晓黄金恒等式：All-Reduce ≡ Reduce-Scatter + All-Gather！左半联动环形四卡动画：第 1 阶段 Reduce-Scatter 走 W−1=3 跳（每跳 M/4 字节）落位 [6], [10], [14], [18]；第 2 阶段 All-Gather 再走 3 跳拼齐 [6, 10, 14, 18]！底部公式亮金定格：Bytes/GPU = 2 · (W−1)/W · M < 2M（与 W 无关），并在两阶段交界处标出亮青虚线切口 ZeRO / FSDP Hook。
   - **双语锚点**：黄金分解恒等式 · Reduce-Scatter + All-Gather | 环形流量上界 · 2(W−1)/W · M < 2M | 无关集群规模 · Scale-Invariant Cost

23. **`all_to_all_distributed_transpose_and_moe`**（Act 2.11 · `number`）
   - **视觉装置**：四行网格填入 0..15 演示 All-to-All：Rank 0 [0,1,2,3]、Rank 1 [4,5,6,7]、Rank 2 [8,9,10,11]、Rank 3 [12,13,14,15]。以主对角线为轴执行一次利落的二维几何翻转，第 j 列元素全部汇入第 j 行，Rank 0 变为 [0,4,8,12]、Rank 1 变为 [1,5,9,13]！右侧微缩映射 MoE 动态词元路由至远端专家卡，标注 Balanced = Matrix Transpose。
   - **双语锚点**：全对全重排 · All-to-All Routing | 分布式矩阵转置 · Distributed Transpose | 混合专家动态路由 · MoE Token Dispatch

24. **`three_rule_collective_vocabulary_summary`**（Act 2.12 · `prose`）
   - **视觉装置**：终场收拢为一张清爽的三行词根代数速查盘（占宽 72%，通透琉璃横条）：第 1 行 Reduce = ⊕ Aggregation (sum / min / max，#2EC492)；第 2 行 Scatter / Broadcast ↔ Gather (Distribute vs Centralize 双向逆箭头，#19B5FE)；第 3 行 All- = Destination Is Every Rank（#FFD43B），底部箭头直指 Act 3 NCCL & PyTorch。
   - **双语锚点**：归约即聚合 · Reduce = Aggregate | 散播逆收集 · Scatter ↔ Gather | 全字即全员 · All = Every Rank

---

## Act 3 · `torch.distributed` 与 NCCL 实测：进程组、软硬件栈与真实带宽测量 · NCCL & torch.distributed Live: Spawning Ranks & Measuring Bandwidth

25. **`nccl_topology_discovery_and_comm_kernels`**（Act 3.1 · `prose`）
   - **视觉装置**：Act 3 章卡过后，纯黑 #000000 画布展开三层软硬件垂直剖面：顶层 Python `dist.all_reduce` 指令向下射入中层亮绿 #2EC492 英伟达 NCCL ("nickel") 引擎框——左探针读取 `nvidia-smi topo -m` (NV18 + NIC) 拓扑图并生成环形/树形路径，右发射器直接在底层 GPU 流式多处理器上点亮亮金 #FFD43B CUDA Communication Kernels 收发数据包！
   - **双语锚点**：英伟达集合通信库 · NVIDIA NCCL ("nickel") | 自动拓扑寻路 · Ring & Tree Topology | 通信亦核函数 · CUDA Comm Kernels

26. **`torch_distributed_backends_nccl_vs_gloo`**（Act 3.2 · `prose`）
   - **视觉装置**：将顶层 `torch.distributed` 接口框放大推至舞台中央，下方分出两条可插拔后端双轨：左轨 GPU 生产集群亮起翠绿 #2EC492 `backend="nccl"` 直通 NVLink / InfiniBand；右轨个人笔记本 CPU 调试环境亮起亮青 #58C4DD `backend="gloo"` 跑通完全一致的 Python 代码；旁侧将高层黑盒 `FSDP` 封装框打上虚线置灰，凸显本课从零手写原语。
   - **双语锚点**：统一分布式接口 · torch.distributed | 双后端无缝切换 · nccl (GPU) vs gloo (CPU) | 原语级白盒构建 · From-Scratch Primitives

27. **`mp_spawn_spmd_execution_model`**（Act 3.3 · `prose`）
   - **视觉装置**：左侧立起主进程调用框 `mp.spawn(fn, world_size=4)`，向右一分为四扇出 4 条完全平行的直角琉璃进程泳道 Process 0 .. Process 3（SPMD 架构）：四条泳道内滚动着一模一样的 Python 函数源码，唯一高亮差异是各自传入的亮金 #FFD43B `rank = 0, 1, 2, 3` 参数，并精准绑定右侧四张 `cuda:0` .. `cuda:3` 显存槽。
   - **双语锚点**：多进程并发派生 · mp.spawn (world_size=4) | 单程序多数据 · SPMD Execution | 秩号绑定显卡 · rank → cuda:rank

28. **`master_addr_rendezvous_vs_nccl_data_plane`**（Act 3.4 · `prose`）
   - **视觉装置**：聚焦 `setup(rank, world_size)` 内部控制面与数据面严格分流图：上方细窄虚线通道连接 `MASTER_ADDR="localhost" : 15623`，仅在 `init_process_group` 开局瞬间传递几字节亮青 #58C4DD Handshake Metadata；下方宽阔实心高饱和青绿大动脉标注 NCCL Data Plane (NVLink / RDMA)，承载百兆张量高速轰鸣，剧终配对 `destroy_process_group()`。
   - **双语锚点**：控制面开局握手 · MASTER_ADDR:15623 | 数据面高速直通 · NCCL Data Plane | 绝不挤本地套接字 · Zero Payload on TCP

29. **`async_processes_and_dist_barrier`**（Act 3.5 · `prose`）
   - **视觉装置**：四条异步进程泳道向右推进速度参差不齐：无路障时，右侧终端框跳出乱序交错的 Rank 0 → Rank 2 → Rank 1 → Rank 3 打印行；随后在代码轴上竖起一道贯穿四轨的亮金 #FFD43B `dist.barrier()` 同步闸门，先到的 Rank 0 与 Rank 2 停在门前（浮现深橙 #F25C3B Idle Wait 阴影），等最慢的 Rank 3 抵达后四轨才齐步放行。
   - **双语锚点**：异步乱序交错 · Async Process Interleaving | 进程同步路障 · dist.barrier() | 慎防快卡空等 · Straggler Wait Cost

30. **`live_trace_in_place_all_reduce`**（Act 3.6 · `number`）
   - **视觉装置**：分屏联动 `lecture_08.py` L133–138 源码与四卡实时内存格：`tensor = [0., 1, 2, 3] + rank` 在四张卡上初始化出 `[0,1,2,3]` 至 `[3,4,5,6]`；高亮执行 `dist.all_reduce(tensor, op=SUM, async_op=False)`，注意没有新开辟任何输出槽——原内存格原地闪过亮金归约脉冲，直接覆写变为四份整齐的翠绿 #2EC492 `[6., 10., 14., 18.]`！
   - **双语锚点**：原地覆写全归约 · In-Place dist.all_reduce | 求和算子 · ReduceOp.SUM | 全员同步结果 · [6., 10., 14., 18.]

31. **`live_trace_reduce_scatter_then_all_gather`**（Act 3.7 · `number`）
   - **视觉装置**：紧接追踪 L142–159 两步拆解实证：第 1 步 `reduce_scatter_tensor` 保持四元 `input` 原封不动，将逐列和写进各卡单元素 `output` 槽 `[6.]`, `[10.]`, `[14.]`, `[18.]`；第 2 步将该单元素槽作为输入喂给 `all_gather_into_tensor`，四卡四元输出槽当场拼回 `[6., 10., 14., 18.]`，点亮翠绿断言 `All-Reduce == Reduce-Scatter + All-Gather ✓`（旁注 `async_op=True` 返回句柄供重叠计算）。
   - **双语锚点**：异地归约散播 · reduce_scatter_tensor | 全收集还原 · all_gather_into_tensor | 代码实证恒等式 · Live Identity Proof

32. **`dual_synchronization_order_trap_q`**（Act 3.8 · `question`）
   - **视觉装置**：切入 `benchmarking()` 400 MiB（`100 * 1024²` FP32）测速实验台，上下双层异步轨道并列：上层是每张卡的 CPU Python 线程，下层是仍在搬运 400 MiB 的 GPU CUDA 通信核函数。画面高亮错误顺序 `dist.barrier()` 在前、`cuda.synchronize()` 在后，秒表旁跳出刺眼珊瑚红 #E84C5C 失真问号，尾音落定后亮起 #FFD43B 金色圆弧思考计时器。
   - **双语锚点**：双层嵌套异步 · CUDA Async + Process Async | 四百兆张量测速 · 400 MiB Benchmark | 颠倒路障为何失真 · Why Sync First?

33. **`warmup_cuda_sync_then_barrier_protocol`**（Act 3.9 · `reveal`）
   - **视觉装置**：对比揭晓正确与错误时序图：错误图中四个 Python 线程秒过 `barrier()` 时底层 NVLink 才传了一小截；正确图立起三步黄金标尺——① 先跑一次 Untimed Warmup 建好 NCCL 环；② 先调亮青 #58C4DD `torch.cuda.synchronize()` 排空本卡异步通信核函数；③ 紧接调亮金 #FFD43B `dist.barrier()` 对齐四进程，锁住精确的 `1.6 ms` 真实跨卡耗时！
   - **双语锚点**：预热建环 · Untimed Warmup | 先等本卡核函数 · cuda.synchronize() First | 后齐全局进程 · dist.barrier() Second

34. **`all_reduce_effective_bus_bandwidth_formula`**（Act 3.10 · `number`）
   - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 基准核算切面（1px #C8C6BE 细框，右下角 18px 宋体标注 NVIDIA nccl-tests PERFORMANCE.md & lecture_08.py L203–207）：展示精确换算式 `BW = [S · 2 · (W − 1)] / (W · duration) = 2 · (W−1)/W · (S / t)`。代入 `W = 4`、`S = 400 MiB`、`t ≈ 1.6 ms`，右侧高饱和翠绿读数定格 `~400 GB/s`，并绘出 `W → ∞` 收敛至 `2S/t` 的水平渐近线。
   - **双语锚点**：有效总线带宽 · Effective Bus Bandwidth | 二倍环跳公式 · 2·(W−1)/W · S/t | 单机实测吞吐 · ~400 GB/s NVLink

35. **`reduce_scatter_half_bytes_half_time_same_bw`**（Act 3.11 · `number`）
   - **视觉装置**：0.4s 回归纯黑双柱实测对比台：左柱 `all_reduce` 发送 `2·(W−1)/W · S` 字节、实测耗时 `~1.6 ms`；右柱 `reduce_scatter` 去掉系数 2 仅发 `(W−1)/W · S` 字节（高度减半），实测耗时同步减半至 `~0.8 ms`！两柱相除折算出的物理链路带宽双双齐平在亮金 #FFD43B `~400 GB/s` 刻度线上，直观印证工作量减半则时间减半。
   - **双语锚点**：无二倍系数 · Drop 2× Factor | 字节与耗时双减半 · Half Bytes & ~0.8 ms | 物理带宽守恒 · Same ~400 GB/s Pipe

36. **`latency_bound_small_messages_vs_bandwidth_roofline`**（Act 3.12 · `prose`）
   - **视觉装置**：绘出横轴为消息字节大小（1 KB → 1 GB）、纵轴为实测有效带宽（GB/s）的双对数通信屋顶线曲线：左段零碎小张量区（珊瑚红 #E84C5C）因核函数发射与握手固定微秒延迟死死趴在几 GB/s 谷底；右段越过数十兆拐点后（翠绿 #2EC492）一路爬升贴紧 400+ GB/s NVLink 平坦屋顶，预示下半场大块拼桶通信法则。
   - **双语锚点**：通信屋顶线曲线 · Communication Roofline | 小包延迟受限 · Small-Message Latency Trap | 大块打满带宽 · 400 MiB Saturates Link

---

## Act 4 · 切分 Batch 维度：从朴素 DDP 到分片数据并行 `ZeRO / FSDP` 代码手写 · Sharding the Batch Axis: Bare-Bones DDP to Sharded ZeRO / FSDP

37. **`deep_mlp_testbed_and_three_sharding_axes`**（Act 4.1 · `number`）
   - **视觉装置**：Act 4 章卡过后，纯黑 #000000 画布立起下半场标准实验台：左侧展示 4 层深层 MLP 直角结构列（`batch_size = 128`, `num_dim = 1024`, `4 × [1024×1024] + GELU`，旁注占 Transformer ~80% 核心算力）；右侧平铺三枚正交二维切分蓝图——切行 Data `B`（#2EC492 高亮放大）、切列 Width `D`（#F25C3B 待命）、切层 Depth `L`（#B87BFF 待命）。
   - **双语锚点**：四层方阵实验台 · 4-Layer 1024×1024 MLP | 三大正交切分轴 · Batch · Width · Depth | 首刀切批次 · Data Parallelism First

38. **`ddp_data_parallel_slicing_across_four_ranks`**（Act 4.2 · `number`）
   - **视觉装置**：放大左侧 `128 × 1024` 输入数据矩阵，三道水平亮金切刀将其均分为四条 `32 × 1024` 样本带：Rank 0 领 `[0:32]`（#19B5FE）、Rank 1 领 `[32:64]`（#2EC492）、Rank 2 领 `[64:96]`（#FFD43B）、Rank 3 领 `[96:128]`（#B87BFF），各自沿箭头直入 `cuda:0..3`（底部小字对比实战磁盘分片直读 `memmap`）。
   - **双语锚点**：批次均分四片 · 128 / 4 = 32 Rows/GPU | 各自局部切片 · Local Batch [start:end] | 独立流式加载 · Per-Rank Data Shard

39. **`ddp_replicated_params_and_local_forward_backward`**（Act 4.3 · `number`）
   - **视觉装置**：展开四卡并行训练泳道：每条泳道内部都摆着一模一样的四块纯白描边 `1024 × 1024` 完整权重副本与完整 `AdamW` 状态盒！聚焦 Rank 2 泳道：仅 `32 × 1024` 黄色局部样本流经四层 `@ param` 与 `F.gelu`，算出局部标量损失 `loss_2` 并反向回传生成局部梯度 `grad_2`，四条泳道全程无横向连线。
   - **双语锚点**：全量权重与优化器副本 · Full Model & AdamW Copy | 独立前向反向 · Local Forward & Backward | 局部损失各异 · Distinct Local Losses

40. **`ddp_single_line_all_reduce_elegance`**（Act 4.4 · `prose`）
   - **视觉装置**：定格 `loss.backward()` 结束瞬间：四卡 `param.grad` 呈现四种不同颜色纹路（数值不等）；紧接着高亮 `lecture_08.py` L295 唯一一行新增代码 `dist.all_reduce(param.grad, op=ReduceOp.AVG)`！四道流束汇入环形均值通道，瞬间将四张卡上的梯度染成完全一致的高饱和翠绿 #2EC492 `ḡ = (1/4)∑ grad_r`，随后四卡 `optimizer.step()` 同步迈出分毫不差的一步！
   - **双语锚点**：一行代码化神奇 · One-Line All-Reduce AVG | 梯度线性求均 · Exact Global Gradient | 权重永久同步 · Identical Parameter Step

41. **`ddp_batch_constraints_and_transformer_modularity`**（Act 4.5 · `prose`）
   - **视觉装置**：画布左右回应两道课堂边界追问：左框立起不等式标尺 `batch_size >= world_size`（过小则空槽报错或算术强度跌落，整倍数切分最齐整）；右框把中间的四层 MLP 黑盒平滑抽换为多层 Multi-Head Transformer 黑盒，外围底部的 `dist.all_reduce(param.grad)` 接口纹丝不动，直观展现零侵入模块化优势。
   - **双语锚点**：最小批大小约束 · Batch Size ≥ World Size | 整倍切分对齐 · Clean Multiple of W | 架构黑盒解耦 · Modularity for Transformers

42. **`ddp_redundant_memory_wall_80gb_oom`**（Act 4.6 · `number`）
   - **视觉装置**：镜头推进单卡 80 GB H100 显存槽（旁附 192 GB B200 线），摆入 70B 模型 DDP 静态账单（A 类实心叠层）：`2P` 权重 140 GB（#19B5FE）+ `2P` 梯度 140 GB（#2EC492）+ `12P` FP32 主权重与一二阶矩 840 GB（#DF5296）= `1,120 GB`！四张卡并排复制着四座一模一样的 `1,120 GB` 高塔，同时撞碎 80 GB 红线触发全屏珊瑚红 #E84C5C OOM！
   - **双语锚点**：每参数十六字节 · 12–16 Bytes/Param Static | 七百亿模型千吉字节 · 1,120 GB Replicated | 千卡照样爆显存 · Redundant OOM Wall

43. **`sharding_optimizer_via_decomposition_q`**（Act 4.7 · `question`）
   - **视觉装置**：将四座冗余的 AdamW 状态高塔与 `All-Reduce` 框并置：上方点亮第二幕黄金等式 `All-Reduce = Reduce-Scatter + All-Gather`，一把亮金虚线手术刀悬停在 `Reduce-Scatter` 与 `All-Gather` 正中间的缝隙上方，发问如何在不增加半字节跨卡通信的前提下把每卡优化器与梯度砍成 `1/W`？尾音落定亮起 #FFD43B 金色圆弧思考计时器。
   - **双语锚点**：劈开全归约原语 · Split All-Reduce Open | 消除重复优化器状态 · Eliminate W× Redundancy | 零额外通信代价 · 0 Extra Wire Bytes?

44. **`zero_stage1_stage2_intervening_inside_all_reduce`**（Act 4.8 · `reveal`）
   - **视觉装置**：揭晓瞬间手术刀落下撑开两半原语，嵌入微软 ZeRO-1/2 三步流水线：① 反向后仅调 `Reduce-Scatter`（通信 `1M`），四张卡各留 `1/4` 平均梯度并立即销毁其余 `3/4` 梯度槽！② 每张卡仅存 `1/4` 高度的紫色 FP32 AdamW 状态，原地更新自己负责的 `1/4` 权重！③ 最后调 `All-Gather`（通信 `1M`）拼齐更新后的薄权重！总通信锁死 `2M`，显存高塔应声削平四分之三！
   - **双语锚点**：嵌入局部更新 · Reduce-Scatter → Step → All-Gather | 状态显存除以卡数 · Grad & Opt Sharded by 1/W | 通信总量守恒 · Exact Same 2M Traffic

45. **`zero_stage3_fsdp_sharding_weights_too`**（Act 4.9 · `number`）
   - **视觉装置**：继续向最后一块 `2P` 蓝色权重层动刀，演进至 ZeRO-3 / PyTorch FSDP：平时每张卡连模型权重也只存 `1/4` 薄片！当计算指针滑入第 `i` 层前夕，一道亮青 #58C4DD `All-Gather` 脉冲瞬间拼出第 `i` 层完整矩阵跑完乘加，指针一离开第 `i` 层，非本卡的 `3/4` 临时权重当场化作虚线释放归零，实现全静态状态彻底除以 `W`！
   - **双语锚点**：连权重一并分片 · Shard Parameters Too (ZeRO-3 / FSDP) | 按层即时收集 · Just-in-Time Layer All-Gather | 用完即焚省显存 · Free Immediately After Op

46. **`ddp_vs_zero_vs_fsdp_memory_and_comm_ledger`**（Act 4.10 · `number`）
   - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 账本对照切面（1px #C8C6BE 细框，右下角 18px 宋体标注 Rajbhandari et al., 2020 ZeRO & Zhao et al., 2023 PyTorch FSDP）：以 `70B` 模型在 `64 × H100 (80 GB)` 上实算三根高度悬殊的静态显存柱——DDP `1,120 GB`（越界 OOM，通信 `2P`）→ ZeRO-2 `155.3 GB`（仍超单卡 80 GB，通信 `2P`）→ ZeRO-3 / FSDP 骤降至翠绿 #2EC492 `17.5 GB/GPU`（稳居 80 GB 线以下，通信 `3P`）！
   - **双语锚点**：六十四卡七百亿账本 · 70B across 64 × H100 | 显存骤降至 17.5 GB · 16P / W Static HBM | 一点五倍通信换空间 · 3P vs 2P Wire Cost

47. **`hand_coded_fsdp_mlp_loop_walkthrough`**（Act 4.11 · `prose`）
   - **视觉装置**：0.4s 回归纯黑代码演化窗，在裸 DDP 代码上高亮三处精准替换写出微缩版 FSDP：① 初始化 `param_shard` 仅占 `D² / W`；② 前向层内 `all_gather_into_tensor` 拼出临时 `W_full` 算 `x @ W_full` 后立即 `del W_full`；③ 反向层内 `all_gather` 算梯度后调 `reduce_scatter_tensor` 落入 `param_shard.grad`，本地 `AdamW.step()` 干净收官。
   - **双语锚点**：手写微缩分片循环 · Bare-Bones FSDP Loop | 临时拼权即用即弃 · Ephemeral Full Weight | 散播梯度本地步进 · Shard-Local AdamW Step

48. **`when_data_parallelism_hits_critical_batch_wall`**（Act 4.12 · `prose`）
   - **视觉装置**：绘出横轴为全局批大小 `Global Batch Size = W · b_local`、纵轴为训练收敛步数收益的折线图：左段线性加速区（#2EC492）一路顺畅，越过亮金虚线标定的 Critical Batch Size 拐点后，曲线骤然弯折趋平进入珊瑚红 #E84C5C 算力浪费高原！右侧箭头转向模型内部维度，引出第五幕切分宽度的张量并行。
   - **双语锚点**：临界批大小天花板 · Critical Batch Size Wall | 堆卡边际收益递减 · Diminishing Batch Returns | 转向层内切宽 · Slice Width Next

---

## Act 5 · 切分隐藏层宽度：张量并行（TP）矩阵分块与激活同步 · Sharding the Width Axis: Bare-Bones Tensor Parallelism

49. **`cutting_along_width_tensor_parallelism_idea`**（Act 5.1 · `prose`）
   - **视觉装置**：Act 5 章卡过后，纯黑 #000000 画布召回三轴切分台并将手术刀旋转 90 度对准隐藏层宽度轴：左侧完整保留未切分的 `128 × 1024` 全量输入批次送往全部四张卡；右侧每层的 `1024 × 1024` 方阵被三道亮橙 #F25C3B 垂直切线劈成四瓣，四张 GPU 并肩同时合算同一次矩阵乘法！
   - **双语锚点**：切分隐藏层宽度 · Slice Hidden Width | 同享完整输入批次 · Shared Full Data Batch | 多卡合算单层 · Intra-Layer Parallelism

50. **`column_sharding_params_1024_by_256`**（Act 5.2 · `number`）
   - **视觉装置**：放大单层权重矩阵 `W` (`1024 × 1024`) 执行精确几何分块：`local_num_dim = 1024 / 4 = 256`！四条窄长高饱和竖带各自滑入对应显卡——`W_0` 青 #19B5FE、`W_1` 绿 #2EC492、`W_2` 金 #FFD43B、`W_3` 紫 #B87BFF，每块尺寸精准标定 `1024 × 256`（仅占原矩阵 `1/4` 显存），点亮术语锚点 Column-Wise Tensor Parallelism。
   - **双语锚点**：局部隐藏维度 · local_num_dim = 256 | 窄长权重竖条 · 1024 × 256 Column Shard | 按列张量并行 · Column-Wise TP

51. **`local_matmul_and_free_elementwise_gelu`**（Act 5.3 · `number`）
   - **视觉装置**：双区联动推演 `lecture_08.py` L328–329：Rank `r` 拿全量输入 `X (128 × 1024)` 乘以本地列分片 `W_r (1024 × 256)`，内维 `1024` 完整缩并，直接吐出窄条激活 `Z_r (128 × 256)`；紧接着穿过翠绿 #2EC492 `F.gelu(Z_r)` 逐元素非线性闸门，四条通道彼此绝缘独立变形，上方亮起 `0 Bytes Communicated` 零通信绿灯！
   - **双语锚点**：分块矩阵内积 · (128×1024) @ (1024×256) | 逐元素激活免通信 · Local Elementwise GELU | 局部输出竖条 · 128 × 256 Activation

52. **`all_gather_and_cat_for_next_layer`**（Act 5.4 · `number`）
   - **视觉装置**：推进至 L332–339 层间衔接关口：下一层权重 `W^(i+1)_r` 高达 `1024` 行，单靠手头 `256` 列无法相乘！每张卡亮出四格预分配空槽 `activations[0..3]`，一道亮青 #58C4DD `dist.all_gather` 环形脉冲把四色 `128 × 256` 竖条悉数收齐，紧接 `torch.cat(..., dim=1)` 横向无缝焊接还原成完整的 `128 × 1024` 矩阵送入下一层！
   - **双语锚点**：预留四槽收集 · dist.all_gather Shards | 沿列维拼接还原 · torch.cat(dim=1) | 重构千维全激活 · Restore 128 × 1024

53. **`intrusive_model_surgery_vs_ddp_modularity`**（Act 5.5 · `prose`）
   - **视觉装置**：左右分屏鲜明对照代码侵入性：左屏 DDP 以完整白框封存 `model(x)` 原封不动（低侵入，但受限于全局批大小）；右屏 TP 剖开每一层线性层内脏插入 `local_num_dim` 切片、`all_gather` 与 `cat`（侵入模型内部，却在固定批大小下把单层参数与算力双双平摊至 `1/W`）。
   - **双语锚点**：深入层内改造 · Intrusive Layer Surgery | 分块矩阵等价 · Block Matrix Identity | 不涨全局批大小 · Fixed Global Batch

54. **`tp_backward_duality_all_gather_to_reduce_scatter`**（Act 5.6 · `prose`）
   - **视觉装置**：上下对称绘制前向与反向「原语对偶镜面」：上半镜前向传播中，`All-Gather` 将四块局部激活聚合成全宽输入（或将全宽输入扇出给四列权重）；下半镜反向求导中，单卡 `.backward()` 被自定义求导框包裹，反向梯度流严格穿过对偶原语 `Reduce-Scatter`（与 `All-Reduce`）将四路偏导归并切散回对应分片！
   - **双语锚点**：前反向集合对偶 · Forward–Backward Duality | 全收集对偶归约散播 · All-Gather ↔ Reduce-Scatter | 自定义自动微分 · Custom Autograd Op

55. **`row_parallel_linear_inner_contraction`**（Act 5.7 · `number`）
   - **视觉装置**：切换展示第二种分块几何——按行张量并行 Row-Wise TP：左侧输入已按列切分为四条 `X_r (128 × 256)`，右侧权重矩阵横切为四块扁平横条 `W_row_r (256 × 1024)`！两块窄分片直接相乘，内维 `256` 局部消融，每张卡各自算出一整张 `128 × 1024` 半透明部分和层，四层叠合做一次 `SUM All-Reduce` 即得精确全乘积 `∑ X_r W_row_r`！
   - **双语锚点**：按行水平切分 · Row-Wise Shard (256×1024) | 局部内维缩并 · Inner Axis Contraction | 部分和全归约 · Partial-Sum All-Reduce

56. **`megatron_mlp_halving_collectives_q`**（Act 5.8 · `question`）
   - **视觉装置**：并排摆出两层 Transformer MLP 块 `Y = GELU(X W₁) W₂`：上方朴素全按列切方案在 `W₁` 后与 `W₂` 后亮起两座刺眼的珊瑚红 #E84C5C 集合通信路障（`2 Collectives / Block`）；下方空白蓝图中悬起 `W₁ [ ? ]` 与 `W₂ [ ? ]` 切分方向选择框，追问如何省掉中间拼接将通信直接砍半？落音后亮起 #FFD43B 金色圆弧思考计时器。
   - **双语锚点**：两层前馈网络块 · 2-Layer Transformer MLP | 朴素方案双倍同步 · 2 Collectives per Block | 如何砍半通信 · Halve Collectives?

57. **`megatron_column_then_row_zero_middle_sync`**（Act 5.9 · `reveal`）
   - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 经典架构切面（1px #C8C6BE 细框，右下角 18px 宋体标注 Shoeybi et al., 2019 Megatron-LM）：左块升维 `W₁` 竖切四列（#19B5FE），过本地 `GELU` 后不加任何同步，四条 `1/4` 激活直插右块横切四行的降维 `W₂`（#2EC492），中间通信框化作亮金虚线彻底消失，仅在整块末尾执行唯一一次 `All-Reduce`（下方微缩同构展示多头注意力按头切分）！
   - **双语锚点**：先按列后按行 · Column W₁ → Row W₂ | 中间层零通信 · Zero Middle Sync | 通信次数减半 · 1 All-Reduce per Block

58. **`tp_per_layer_activation_traffic_calculation`**（Act 5.10 · `number`）
   - **视觉装置**：0.4s 回归纯黑时间轴，对比 80 层大模型单步通信密度：上轨 DDP 反向算子与后台通信流并行交叠；下轨 TP 在全部 80 层注意力与 MLP 出口立起密密麻麻 `320` 道亮橙 #F25C3B 串行同步闸门！放大大单层截面：在 `All-Gather / All-Reduce` 走完之前，下一层亮金 Tensor Cores 被迫完全停摆等待。
   - **双语锚点**：八十层三百二十次同步 · 320 Collectives / Step | 串行关键路径阻塞 · Serial Critical Path | 算力等待网线 · Stalled Tensor Cores

59. **`why_tp_must_stay_inside_nvlink_domain`**（Act 5.11 · `number`）
   - **视觉装置**：双轨硬件带宽实测对照：上轨 Intra-Node NVLink (`900 GB/s – 1.8 TB/s`) 上，层间激活脉冲亚毫秒闪过，绿色计算块占满 90% 时间轴；下轨 Cross-Node Ethernet / InfiniBand 上，每一层后的红色通信条剧烈拉长十倍，把绿色计算块挤成稀疏孤岛，钉死「TP 严禁跨出高速 NVSwitch 域」铁律。
   - **双语锚点**：锁死节点内高速域 · Stay Inside NVLink Domain | 亚毫秒层间同步 · Sub-ms Intra-Node Sync | 跨节点吞吐崩盘 · Cross-Node Stall

60. **`beyond_single_node_need_for_depth_sharding`**（Act 5.12 · `prose`）
   - **视觉装置**：镜头拉远展示一座高达 80 层的巨型模型高塔顶破单台 8 卡 NVSwitch 节点天花板，旁边排列着由较慢 InfiniBand 相连的 4 台独立节点机箱。垂直切宽刀在跨机网线上折断退场，一把紫色 #B87BFF 水平切刀悬停在模型高塔第 20、40、60 层交界处，正式引出第六幕深度切分！
   - **双语锚点**：超越单机显存极限 · Outgrowing 1 NVLink Node | 跨机低带宽约束 · Slower Inter-Node Links | 水平按层切深 · Slice Depth Next

---

## Act 6 · 切分网络深度：流水线并行（PP）、气泡死区与微批次调度 · Sharding the Depth Axis: Pipeline Parallelism, Bubbles & Micro-Batches

61. **`cutting_along_depth_pipeline_parallelism_idea`**（Act 6.1 · `prose`）
   - **视觉装置**：Act 6 章卡过后，紫色 #B87BFF 水平切刀将 `4` 层 `1024 × 1024` MLP 从正中一分为二（或推广至四段工位）：左侧 Rank 0 完整承包 Layer 0 与 Layer 1 的全宽方阵（#19B5FE），右侧 Rank 1 完整承包 Layer 2 与 Layer 3 的全宽方阵（#2EC492），构成首尾相接的层间装配流水线。
   - **双语锚点**：顺深度轴切分 · Cut Network Depth | 整段承包完整层 · Contiguous Layer Blocks | 装配车间工位 · Sequential Pipeline Ranks

62. **`point_to_point_send_and_recv_handoff`**（Act 6.2 · `number`）
   - **视觉装置**：聚焦 Rank 0 与 Rank 1 交界处的代码与信道：全局集合原语图标悉数退场，取而代之的是一根干净利落的亮金 #FFD43B 单向点对点导管——Rank 0 算完 Layer 1 后调用 `dist.send(x, dst=rank+1)` 推出激活包，Rank 1 入口处调用 `dist.recv(x, src=rank-1)` 精准接住并送入 Layer 2！
   - **双语锚点**：告别全局集合通信 · No Global Collectives | 点对点定向收发 · dist.send & dist.recv | 仅传交界层激活 · Boundary Activation Only

63. **`why_pp_tolerates_slow_cross_node_and_wan_links`**（Act 6.3 · `number`）
   - **视觉装置**：左半区并列跨节点流量柱：TP 在 20 层内跨网线反复吞吐 40 次全量激活（高耸珊瑚红 #E84C5C 柱），而 PP 在节点内部静默跑完 20 层后仅在节点出口点对点传 `1` 次交界张量（极矮翠绿 #2EC492 柱，省流数十倍）！右半区点亮跨大洲地球平面连线图，标注去中心化广域网训练亦能胜任。
   - **双语锚点**：二十层仅传一次 · 1 Handoff per Stage Block | 容忍低速跨机网 · Tolerates Slow Interconnects | 支持广域网训练 · Geo-Distributed Ready

64. **`naive_whole_batch_serial_relay_disaster`**（Act 6.4 · `number`）
   - **视觉装置**：在纯黑 #000000 画布中央铺开占宽 82% 的四卡流水线二维时序甘特图（纵轴 GPU Rank 0..3，横轴离散时间步 `t = 1..8`）：喂入整批 `B = 128` 时，`t=1` 仅 Rank 0 亮起青色前向块 `F`，Rank 1..3 全黑空转；`t=2` 仅 Rank 1 亮起 `F`……前向走上阶梯、反向走下阶梯，任何时刻四行里只有孤零零一格发光！
   - **双语锚点**：整批串行接力 · Naive Whole-Batch Relay | 单卡独舞三卡闲 · 1 Active vs 3 Idle | 甘特图阶梯空洞 · Serial Staircase

65. **`seventy_five_percent_pipeline_bubble_anatomy`**（Act 6.5 · `number`）
   - **视觉装置**：将甘特图上所有闲置空白格瞬间填满刺眼的珊瑚红 #E84C5C 半透明斜纹（fillOpacity: 0.35，2px #E84C5C 描边），醒目浮现术语 Pipeline Bubble！右侧面积计数器实时跳出 `(W − 1) / W = 3 / 4 = 75% Idle`（四卡浪费四分之三，旁附 8 卡 `87.5% Idle` 刻度），四张旗舰卡等效退化为单卡算力。
   - **双语锚点**：流水线气泡死区 · Pipeline Bubble Waste | 四卡空转四分之三 · 75% Idle on 4 GPUs | 八卡空转近九成 · 87.5% Idle on 8 GPUs

66. **`micro_batch_slicing_and_bubble_formula_q`**（Act 6.6 · `question`）
   - **视觉装置**：甘特图左侧的整块 `B = 128` 输入条被亮金虚线预切为 `M` 份微批次小格 `b = B / M`，准备依次错峰推入 `W` 段流水线；甘特图右侧悬起气泡面积占比分式 `Bubble Fraction = ? (W, M)`，邀请观众推导注满与排空流水线的精确气泡公式，尾音落定后底部亮起 #FFD43B 金色圆弧思考计时器。
   - **双语锚点**：切分微批次 · Slice into M Micro-Batches | 错峰重叠填满工位 · Overlap Stage Execution | 精确气泡分式 · Exact Bubble Formula?

67. **`micro_batch_assembly_line_and_exact_bubble_fraction`**（Act 6.7 · `reveal`）
   - **视觉装置**：揭晓瞬间，`M = 4` 枚彩色微批块 `[m₀, m₁, m₂, m₃]` 鱼贯驶入四卡甘特图：`t=1` Rank 0 算 `m₀`；`t=2` Rank 1 算 `m₀` 同时 Rank 0 算 `m₁`……中间稳态区四张卡同时满载全亮！首尾两侧仅剩 `W − 1 = 3` 格红色三角气泡，点亮精确公式 `Bubble = (W − 1) / (M + W − 1)`，右侧联动滑块演示 `M = 1 (75%) → 4 (42.9%) → 32 (8.6%)` 急剧坍缩！
   - **双语锚点**：装配线满载重叠 · Overlapping Micro-Batches | 气泡精确公式 · (W − 1) / (M + W − 1) | 三十二微批压至 8.6% · 75% → 8.6% Bubble

68. **`tracing_lecture08_pipeline_code_line_by_line`**（Act 6.8 · `number`）
   - **视觉装置**：分屏追踪 `lecture_08.py` L372–394 真实代码执行：左栏高亮 `micro_batch_size = 128 // 4 = 32` 与 `data.chunk(4, dim=0)`（下游预分配 `torch.empty(32, 1024)`）；右栏随 `for x in micro_batches:` 四次迭代，依次发射 4 枚 `32 × 1024` 亮青脉冲穿过 `recv → 2×(matmul+gelu) → send`，底部同步打出四行真实发送日志。
   - **双语锚点**：分块切四片 · data.chunk(chunks=4) | 三十二行微批接力 · 32 × 1024 Handoffs | 循环收算发三步 · recv → MLP → send

69. **`gpipe_all_forward_activation_memory_spike`**（Act 6.9 · `number`）
   - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 调度对比切面（1px #C8C6BE 细框，右下角 18px 宋体标注 Huang et al., 2019 GPipe & Narayanan et al., 2021）：上半图展示朴素 GPipe 排程 `F₀ F₁ ... F_{M-1}` 全走完才开始 `B₀ B₁ ...`——Rank 0 下方的深橙 #F25C3B 在飞激活缓存柱一格格堆高至 `M` 层（标注 `Peak Memory = O(M)`），当 `M` 增大时直接撑破 HBM 顶线！
   - **双语锚点**：全前向后全反向 · GPipe All-Forward Schedule | 在飞激活随 M 暴涨 · O(M) Stashed Activations | 微批过大爆显存 · Memory vs Bubble Tension

70. **`one_f_one_b_schedule_capping_memory_at_w`**（Act 6.10 · `prose`）
   - **视觉装置**：0.4s 回归纯黑甘特图升级为工业界主力 `1F1B (One-Forward-One-Backward)` 调度：前 `W = 4` 个蓝色前向块 `F` 刚注满流水线，紧接着严格交替排布 1 枚翠绿 #2EC492 反向块 `B`（当场销毁对应激活槽）配 1 枚新前向块 `F`！下方显存水位计稳稳锁死在水平线 `Peak = W = 4` 上，完美兼顾极小气泡与恒定显存！
   - **双语锚点**：一前向一反向交替 · 1F1B Steady-State | 算完反向即刻释放 · Immediate Activation Free | 显存封顶于段数 · Capped at O(W)

71. **`blocking_send_recv_vs_async_isend_irecv`**（Act 6.11 · `prose`）
   - **视觉装置**：放大单张流水卡微观时间片对比 L395 批注：上轨阻塞式 `dist.send / dist.recv` 在每块绿色计算条前后硬塞两截深橙 #F25C3B 网络传输停顿；下轨在函数名前嵌入亮金字母 `i` 升级为 `dist.isend / dist.irecv`，蓝色后台网卡收发条完美滑入绿色 Tensor Core 计算条正下方并行重叠，彻底抹平线上等待！
   - **双语锚点**：阻塞收发停顿 · Blocking send / recv Stall | 异步非阻塞接口 · Async dist.isend / dist.irecv | 通信计算双轨重叠 · Hide Wire Behind MatMul

72. **`three_axis_comparison_ddp_tp_pp`**（Act 6.12 · `prose`）
   - **视觉装置**：收束第六幕，铺开横跨全屏的三维并行手写总结矩阵（3 行 × 4 列直角琉璃格）：横向排列 `DDP / FSDP (Batch)`、`TP (Width)`、`PP (Depth)`，纵向对比「代码侵入性（无 vs 改层内 vs 改层间）」、「通信原语（All-Reduce/RS+AG vs 每层 AG/AR vs 段间 P2P）」、「主要痛点（临界批大小 vs 串行延迟 vs 流水气泡）」与「适配硬件」。
   - **双语锚点**：三大轴向全景对照 · Batch vs Width vs Depth | 通信频次与原语 · Step vs Layer vs Boundary | 硬件拓扑对号入座 · Match Strategy to Wires

---

## Act 7 · 序列并行、五维正交拼图与计算—存储—通信大一统 · Sequence Parallelism, Jax Sharding & The Compute–Memory–Communication Triad

73. **`fourth_axis_sequence_and_context_parallelism`**（Act 7.1 · `number`）
   - **视觉装置**：Act 7 章卡过后，在批次、宽度、深度三轴旁点亮第四根正交青色长轴——序列长度 `S` (`128K – 1M Tokens`)：当单条超长序列的 `O(S²)` 注意力图与归一化激活冲破单卡 HBM 时，三道切刀沿序列轴将词元流均分为四段 `[S₀ | S₁ | S₂ | S₃]` 分发至四张 GPU，通过环形键值传递与分片归一化合力驯服百万上下文！
   - **双语锚点**：第四维序列并行 · Sequence / Context Parallelism | 百万词元长上下文 · 128K–1M Token Context | 摊薄二次方注意力激活 · Shard O(S²) Memory

74. **`fifth_axis_expert_parallelism_and_all_to_all`**（Act 7.2 · `prose`）
   - **视觉装置**：点亮第五块拼图完成「五维并行星图」——专家并行 Expert Parallelism：四张 GPU 各自驻扎两座不同配色的独立 MoE 专家前馈网络（`E₀,E₁` .. `E₆,E₇`）；上方词元经动态门控打分后，唤起第二幕的紫色 #B87BFF `All-to-All` 交叉路由束精准飞向目标专家卡，计算完毕再经对称 `All-to-All` 归位！
   - **双语锚点**：第五维专家并行 · MoE Expert Parallelism | 异构专家分卡驻扎 · Distinct Experts per Rank | 全对全动态路由 · Dynamic All-to-All Dispatch

75. **`overlapping_backward_compute_with_async_grad_hooks`**（Act 7.3 · `prose`）
   - **视觉装置**：推镜解剖工业级系统补课第一项——反向传播计算与通信重叠甘特图：上轨朴素代码等 `Layer 3 → 2 → 1 → 0` 全部算完才串行跑一整条长 `All-Reduce`；下轨在 `Layer 3` 梯度刚出炉瞬间触发亮金 #FFD43B Backward Hook 发起 `async_op=True` 梯度分桶传输，网卡传 `Grad 3` 与算力核心算 `Layer 2` 上下严丝合缝重叠！
   - **双语锚点**：反向异步通信钩子 · Autograd Backward Hooks | 梯度拼桶非阻塞发送 · Async Bucketed All-Reduce | 网卡算力满载重叠 · Compute–Comm Overlap

76. **`full_transformer_bookkeeping_attention_and_norms`**（Act 7.4 · `prose`）
   - **视觉装置**：将四层 MLP 升级展开为完整并行 Transformer 层结构图：上半部 Multi-Head Attention 的 `32` 个注意力头被自然均分为 `8` 组（每卡 `4` 个独立头无通信并行算 `Q, K, V` 与 `Causal Attention`，过 `W_O` 行并行归约）；周围点亮三枚精细工程标牌——Vocab-Parallel Embedding、Distributed Cross-Entropy、Synced RNG Seeds。
   - **双语锚点**：多头天然按头切分 · Head-Wise Attention TP | 词表并行交叉熵 · Vocab-Parallel Loss | 随机种子严格同步 · Synchronized RNG Bookkeeping

77. **`mapping_3d_parallelism_to_cluster_topology_q`**（Act 7.5 · `question`）
   - **视觉装置**：画布展开 `64` 卡真实集群双层物理沙盘：8 台服务器节点方框，每框内部 8 张卡连着粗壮亮青 #58C4DD `1.8 TB/s NVSwitch`，而 8 台节点之间连着细窄紫色 #B87BFF `InfiniBand` 跨机光纤。上方悬浮三枚待落位的并行筹码 `TP`、`PP`、`FSDP`，提问该如何对号入座以及摆反为何崩盘？落音后亮起 #FFD43B 金色圆弧思考计时器。
   - **双语锚点**：六十四卡八机沙盘 · 8 Nodes × 8 GPUs Cluster | 柜内超快跨柜较慢 · NVSwitch vs InfiniBand | 三维并行如何落位 · Where Do TP · PP · FSDP Go?

78. **`canonical_3d_4d_hierarchy_tp_inside_pp_fsdp_outside`**（Act 7.6 · `reveal`）
   - **视觉装置**：三枚筹码精准落锁点亮工业界黄金分层范式：`TP = 8`（连同 `SP`）严丝合缝锁进每台节点内部的亮青 `1.8 TB/s NVSwitch` 框内；跨节点的紫色 InfiniBand 纵轴串联 `PP` 流水段，横轴并联 `FSDP / DDP` 副本组！右下角小窗演示反例：若把 `TP` 架到跨机网线上，每层高频阻塞瞬间令 MFU 跌成刺眼珊瑚红 #E84C5C 谷底！
   - **双语锚点**：重通信锁进节点内 · TP / SP Inside NVSwitch | 轻通信架设跨机间 · PP & FSDP Over InfiniBand | 带宽层级精准咬合 · Bandwidth-Matched 3D/4D

79. **`imperative_pytorch_vs_declarative_jax_gspmd_levanter`**（Act 7.7 · `prose`）
   - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 编程范式对照切面（1px #C8C6BE 细框，右下角 18px 宋体标注 Stanford CRFM Levanter & Xu et al., 2021 GSPMD）：左栏 PyTorch 命令式代码显式手写 `dist.all_gather` / `reduce_scatter`（齿轮裸露清晰）；右栏 JAX / Levanter 仅写单卡数学公式外加一行网格轴注解 `Mesh('data', 'model')`，由 XLA 编译器自动推导插入全部集合通信！
   - **双语锚点**：命令式手写原语 · Imperative PyTorch Collectives | 声明式网格分片 · JAX / XLA GSPMD & Levanter | 编译器自动合成通信 · Compiler-Synthesized Sync

80. **`grand_unification_recompute_store_communicate_triad`**（Act 7.8 · `prose`）
   - **视觉装置**：0.4s 回归纯黑 #000000 舞台中央，升起统摄全课的高饱和等边几何三角「系统三元铁律」：顶角亮金 #FFD43B `Recompute (FLOPs)`、左下角青蓝 #19B5FE `Store Locally (SRAM / HBM)`、右下角翠绿 #2EC492 `Communicate Remotely (NVLink / IB)`，中心悬浮一枚张量核，三边双向发光箭头揭示一切系统优化的本质交换。
   - **双语锚点**：计算存储通信三元律 · Compute–Memory–Comm Triad | 当场重算换空间 · Recompute (Extra FLOPs) | 远端存储花带宽 · Communicate Across Silicon

81. **`reinterpreting_ddp_fsdp_tp_on_the_triad`**（Act 7.9 · `prose`）
   - **视觉装置**：保持三元等边三角舞台，四枚高光坐标点依次在三角边线上精准落位：左下本地存储角亮起 `DDP`（多花本地 HBM 与重复更新算力，换零优化器通信）；底边中右亮起 `FSDP / ZeRO`（多花 `+50%` 通信换显存除以 `W`）；左斜边亮起 `Activation Checkpointing`（`+33%` 算力换显存）；右下高速通信角亮起 `TP / SP`！
   - **双语锚点**：朴素数据并行 · DDP: Redundant Store + Compute | 完全分片并行 · FSDP: +Comm Saves HBM | 检查点与张量并行 · Checkpointing & TP Trades

82. **`assignment_two_systems_preview`**（Act 7.10 · `prose`）
   - **视觉装置**：三元三角平滑折叠为右侧实战任务路线卡 `CS336 Assignment 2 · Systems`（通透琉璃四阶递进梯）：① Kernel Benchmarking & Compilation（#58C4DD）→ ② Bare-Bones DDP from Raw Collectives（#19B5FE）→ ③ Async Bucketed Gradient Overlap（#2EC492）→ ④ Sharded Optimizer State `ZeRO-1`（#FFD43B），每阶均标注禁调高层黑盒封装。
   - **双语锚点**：第二次系统大作业 · CS336 Assignment 2 | 异步梯度分桶重叠 · Bucketed Async DDP | 手写优化器状态分片 · From-Scratch ZeRO

83. **`why_hierarchy_is_permanent_hardware_vs_ambition`**（Act 7.11 · `prose`）
   - **视觉装置**：双指数曲线在纯黑画布上竞速攀升：下条亮青 #58C4DD 曲线绘出单芯片算力与 HBM 容量演进（`A100 → H100 → B200 → NVL72`），上条更陡峭的亮金 #FFD43B 曲线绘出前沿模型参数量与百万词元上下文野心——两条曲线间的垂直裂口持续张开，下方定格四级金字塔微缩剪影，印证分层并行架构永恒不灭。
   - **双语锚点**：硬件摩尔演进 · Faster Silicon & NVL72 | 模型野心增长更快 · Ambition Outpaces Single Chip | 层级金字塔永恒 · Permanent Hierarchy

84. **`handoff_to_lecture_eight_tatsu_deep_dive`**（Act 7.12 · `prose`）
   - **视觉装置**：终场全景将第一幕的四级硬件存储金字塔、第二幕的集合通信环、以及第四至七幕的五维并行切分网格柔和融为一幅纯净和谐的几何总图；右侧延伸出一道温暖亮金 #FFD43B 导轨指向 `Lecture 8 · Tatsu Hashimoto: ZeRO Math, 1F1B & Frontier 3D Scaling`，落音后静默留白缓缓收束于纯黑。
   - **双语锚点**：从通信原语到并行骨架 · Primitives to Parallelism | 交棒第八讲深度推演 · Handoff to Lecture 8 | 千卡三维并行实战 · Frontier 3D/4D Scaling
