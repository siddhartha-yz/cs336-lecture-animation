# 分镜 · L08 完整原课 44 分钟正片版（千卡集群实战兵法：ZeRO 算术、3D 并行与前沿大模型拆解）

> **体量与风格**：7 幕 · 84 镜 · 约 44 分钟完整 3Blue1Brown 深度正片。严格遵守 `VISUAL_CONSTITUTION_v2.md` 与 `pipeline/check_palette.py`（纯黑底 `#000000` + 16+1 标准 3B1B 色板），**英文原声 (`Orus`) + 纯中文字幕 + 画面关键术语中英对照**。A 类纯数据几何体采用高不透明度实心填充（`fillOpacity: 0.78~0.92` + `1px~1.5px #FFFFFF` 锐边），B 类载字容器采用通透琉璃（`fillOpacity: 0.32~0.40` + `2px` 高饱和描边 + `#FFFFFF` 纯白字），全程零圆角卡片、零 3D 立方体、零汉字描边动画。

---

## Act 1 · 集群物理拓扑：NVLink 孤岛、InfiniBand 胖树与 TPU 3D 环网 · Cluster Silicon Topologies

1. **`datacenter_as_compute_unit`**（Act 1.1 · `prose`）
   - **视觉装置**：纯黑 `#000000` 画布中央一枚孤立的扁平直角 `#19B5FE` 青蓝 `Single GPU` 矩形（`fillOpacity: 0.36`，`2px` 描边）随镜头平滑拉远，逐级嵌入 `8-GPU Node` 框、`Rack Pod` 阵列，直至铺展成占安全区 76% 宽高的 `16,384-GPU Supercluster` 发光平面晶格。四道正交切分脉冲（`#2EC492`、`#FFD43B`、`#19B5FE`、`#B87BFF`）沿晶格纵横同步扫过，锁定「整座数据中心即单台计算机」的开篇主视觉。
   - **双语锚点**：数据中心即计算机 · Datacenter as Computer | 四维混合并行 · 4D Parallelism | 拓扑感知切分 · Topology-Aware Sharding

2. **`dual_walls_compute_and_memory`**（Act 1.2 · `number`）
   - **视觉装置**：0.4s 叠化展开左右双联物理瓶颈对比台（`#666666` 细轴线）：左区以对数尺度对比单卡算力条（`#29ABCA` 海蓝矮柱）与前沿十万亿词元训练所需的 `#FFD43B` 亮金 `ExaFLOPs` 高耸实心柱；右区绘出单卡 `80 GB HBM` 白色虚线框，上方巨型扁平权重、梯度、优化器与激活叠层块（`#E84C5C` 珊瑚红实心填充，`fillOpacity: 0.84`）远远冲破 `80 GB` 顶界触发溢出红线。
   - **双语锚点**：百亿亿次算力墙 · ExaFLOP Compute Wall | 单卡 80 GB 显存墙 · 80 GB HBM Limit | 双重物理瓶颈 · Twin Bottlenecks

3. **`intranode_vs_internode_cliff`**（Act 1.3 · `number`）
   - **视觉装置**：主舞台构建英伟达 `8-GPU H100` 机箱内外双层带宽剖面：左侧 `Intra-Node` 框内 `8` 张 `#2EC492` 翠绿扁平 GPU 通过底部宽阔的 `#FFD43B` 亮金 `NVSwitch` 母线全互连，右侧同步立起高耸的 A 类实心带宽柱 `900 GB/s NVLink`；跨过机箱竖直边界线后，外部 `Inter-Node InfiniBand / RoCE` 链路骤缩为纤细红线，对应带宽柱断崖跌落至 `#E84C5C` `50–100 GB/s`（标出 `~10× Cliff`）。
   - **双语锚点**：机内高速孤岛 · 900 GB/s NVLink | 跨机慢速网络 · 50–100 GB/s IB | 十倍带宽断崖 · 10× Bandwidth Cliff

4. **`collective_equivalence_refresher`**（Act 1.4 · `reveal`）
   - **视觉装置**：双区联动演绎集合通信代数恒等式：左区 `4` 张扁平 GPU 执行单步 `All-Reduce`（每卡持有四色梯度条 `[g₀, g₁, g₂, g₃]`，汇总后全员得 `#2EC492` 满幅均值条，通信计数器跳出 `2Ψ`）；右区拆解为上下两拍——上拍 `Reduce-Scatter` 让各卡仅收齐专属单格 `#FFD43B` 求和块（耗 `1Ψ`），下拍 `All-Gather` 将四枚单格拼回全宽（耗 `1Ψ`）。中央点亮 `100%` 饱和度 `#FFD43B` 恒等号 `All-Reduce (2Ψ) ≡ Reduce-Scatter (Ψ) + All-Gather (Ψ)`！
   - **双语锚点**：集合通信原语 · Collectives | 归约散播 + 全收集 · Reduce-Scatter + All-Gather | 2Ψ 等价恒等式 · Exact 2Ψ Identity

5. **`gpu_fat_tree_all_to_all_fabric`**（Act 1.5 · `prose`）
   - **视觉装置**：自底向上铺开三层扁平锐利 `Switched Fat-Tree` 树状网络：底层 `4` 组 `8-GPU NVLink` 青蓝节点岛（`#19B5FE`），中层连接 `#58C4DD` 亮青 `Leaf Switches`，顶层汇聚至宽大的 `#FFD43B` 亮金 `Spine Switches`。多束异色随机跨柜流量光束经脊交换机自由折返抵达任意目标芯片，同时右侧随节点翻倍动态抬升顶层光电交换矩阵的成本与功耗刻度条。
   - **双语锚点**：胖树交换架构 · Switched Fat-Tree | 叶脊多层路由 · Leaf-Spine Fabric | 任意全对全通信 · Flexible All-to-All

6. **`tpu_3d_torus_neighbor_mesh`**（Act 1.6 · `prose`）
   - **视觉装置**：0.4s 平滑变换为谷歌 `TPU Torus` 扁平环面直连网格（严禁用 3D 立方体，采用清晰的多平面正交 `4 × 4` 扁平晶格阵列，右下角 `18px` 宋体标 `Jouppi et al., 2023`）：抹去全部中心大交换机，每颗 `#2EC492` 翠绿 TPU 仅伸出笔直粗壮的短距直连线连接上下左右相邻芯片，网格四周边沿经外侧净空通道架起优雅的 `#58C4DD` 亮青环绕回连弧线 `Wraparound ICI Links`，突出恒定邻居度数与高能效带宽。
   - **双语锚点**：环面直连网格 · Toroidal Mesh | 零中心大交换机 · Switchless Pod | 恒定邻居度数 · Constant Degree

7. **`topology_workload_convergence_question`**（Act 1.7 · `question`）
   - **视觉装置**：左右分屏构建拓扑与工作负载悬念对峙：左屏 `TPU Torus` 上规律的 `#2EC492` 邻居接力环流顺畅旋转，一旦注入杂乱跨角的 `#DF5296` 品红随机路由箭头便多跳拥堵；右屏并列浮现两枚待揭晓的亮金问号框——上方 `Next-Gen TPU 8I / 8T Network → ?`，下方 `384-Chip Optical All-to-All → ?`。口播提问完全落音后，底部保留问句字幕并启动 `180f`（`3.0s`）高可见度 `#FFD43B` 金色倒计时圆弧。
   - **双语锚点**：达利与迪恩之争 · Dally vs Dean | 下一代 TPU 转向？ · TPU Tree Pivot? | 暴力全光代价？ · Optical Brute-Force Cost?

8. **`moe_traffic_and_virgo_convergence`**（Act 1.8 · `reveal`）
   - **视觉装置**：金色圆弧收束瞬间揭晓趋同演化真相：中央涌现密集的 `MoE Router` 稀疏词元喷泉，向四面八方随机弹射 `#FFD43B` 与 `#19B5FE` 跨柜激活脉冲！左屏谷歌新一代推理芯片 `TPU 8I` 与训练跨柜网络 `TPU 8T · Virgo` 顶冠当场生长出酷似 GPU 的 `#FFD43B` 亮金树状全互连交换层，与右侧 GPU 胖树形成璀璨对称，印证「MoE 负载倒逼硬件趋同」！
   - **双语锚点**：稀疏专家随机流 · Stochastic MoE Routing | 跨柜 Virgo 交换网 · Virgo Switched Fabric | 软硬趋同演化 · Convergent Evolution

9. **`huawei_cloudmatrix_384_optical_rack`**（Act 1.9 · `number`）
   - **视觉装置**：推镜揭开右下方第二枚问号框，展开华为 `CloudMatrix 384 (Ascend 910)` 超节点平面剖面：左小格对比单颗芯片算力柱（`Ascend 910` `#29ABCA` 矮于 `NVIDIA H200` `#2EC492`）；主舞台则铺满 `16 × 24 = 384` 枚紧凑微缩芯片格，顶冠横亘整排高密度 `#F462C0` 亮粉光纤交换机柜 `Optical Switch Racks`，将全部 `384` 颗芯片锁入同一块全互连高速域。
   - **双语锚点**：昇腾 384 卡超节点 · CloudMatrix 384 | 光纤交换整柜 · All-Optical Fabric | 规模弥补单芯 · Scale Offsets Per-Chip Speed

10. **`brute_force_optics_4x_power_tax`**（Act 1.10 · `number`）
    - **视觉装置**：在 `CloudMatrix 384` 机柜右侧立起醒目的等算力能耗对决双柱（A 类高饱和实心条，`1.5px #FFFFFF` 锐边）：左柱 `Equivalent NVIDIA System` 为 `#2EC492` 翠绿 `1.0× Power` 基准高度；右柱 `384-Chip Optical Brute-Force` 猛然窜升至四倍高度的 `#E84C5C` 珊瑚红巨柱 `~4.0× Power`！底部并列点亮 `#B0B8C4` 单行对照注记 `Groq Pure SRAM ↔ Optical Brute Force`。
    - **双语锚点**：四倍整机功耗 · 4× Power Penalty | 暴力光电互连 · Brute-Force Optics | 能效与制造权衡 · Power vs Manufacturability

11. **`gb200_nvl72_sweet_spot_evolution`**（Act 1.11 · `number`）
    - **视觉装置**：0.4s 横移对比英伟达两代机柜铜缆演进：左侧传统 `HGX H100` 框住 `8` 枚芯片标 `NVLink8`；右侧液冷整机柜 `GB200 NVL72` 用璀璨的 `#FFD43B` 亮金铜缆背板一举框住 `72` 枚 Blackwell GPU（`9× Larger Fast Island`），机柜外侧依然经 `#19B5FE` `InfiniBand Fat-Tree` 向万卡延伸，直观定格「快内网 + 慢外网」的永恒分层定律。
    - **双语锚点**：液冷铜缆背板 · Copper Backplane | GB200 NVL72 (72-GPU) | 内快外慢铁律 · Fast Inner, Slow Outer

12. **`data_vs_model_parallel_roadmap`**（Act 1.12 · `prose`）
    - **视觉装置**：全片集群路线图双翼展开：左翼点亮 `#2EC492` 翠绿通透琉璃框 `Data Parallel Family (DDP · ZeRO-1/2 · FSDP)`，内绘切分批次样本流；右翼点亮 `#19B5FE` 青蓝通透琉璃框 `Model Parallel Family (PP · TP+SP · CP · EP)`，内绘切分权重与激活流；两翼交界处的 `FSDP` 泛起 `#FFD43B` 金色交融光晕，顺势推门切入第二幕。
    - **双语锚点**：数据并行家族 · Data Parallelism | 模型并行家族 · Model Parallelism | 零冗余序幕 · ZeRO Trilogy Ahead

---

## Act 2 · ZeRO 显存瘦身三部曲：从 `16Ψ` 账本到 FSDP 零冗余切分 · The ZeRO Trilogy & Exact `16Ψ` Math

13. **`naive_ddp_zero_memory_scaling`**（Act 2.1 · `number`）
    - **视觉装置**：4s 第二幕章卡后，纯黑 `#000000` 画布横排立起 `4` 座 `GPU 0 .. GPU 3` 扁平容器（代表 `N_d` 卡）：顶部全局批次 `B` 干净四等分为 `B / N_d` 落入各卡，底部经一道双向 `#58C4DD` `All-Reduce (2Ψ)` 光轨同步梯度；然而每张 GPU 肚子里都塞着一模一样高耸顶格的三色模型状态实心柱，右侧显存收益仪表盘死死指在刺眼的 `#E84C5C` `Memory Scaling = 0×`！
    - **双语锚点**：朴素数据并行 · Naive DDP | 通信开销 2Ψ · 2Ψ All-Reduce | 零显存节省 · Zero Memory Scaling

14. **`adamw_16_psi_byte_audit`**（Act 2.2 · `number`）
    - **视觉装置**：镜头推入单张 GPU 内部，将那根模型状态柱按精确字节比例拆解为五层 A 类实心发光积木（`fillOpacity: 0.88`，`1.5px #FFFFFF` 分隔线）：底层 `#19B5FE` 青蓝 `BF16 Params = 2Ψ`，次层 `#F25C3B` 亮橙 `BF16 Grads = 2Ψ`；上方整整占四分之三高度的三层 `#2EC492` 翠绿巨块依次展开为 `FP32 Master Weights = 4Ψ`、`FP32 Momentum m = 4Ψ`、`FP32 Variance v = 4Ψ`（合标 `Optimizer = 12Ψ`），右侧总卡尺跳出 `#FFD43B` `Total = 16Ψ Bytes`！
    - **双语锚点**：2Ψ 权重 + 2Ψ 梯度 | 12Ψ FP32 优化器状态 | 16Ψ 精确字节账本 · 16Ψ Bytes/Param

15. **`ddp_120gb_redundancy_waste`**（Act 2.3 · `number`）
    - **视觉装置**：切入本幕唯一一次浅米白 `#F2F1EC` 真实文献账本切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标注 `Rajbhandari et al., 2019`）：代入 `Ψ = 7.5B`，左侧算式 `16 × 7.5B = 120 GB` 化作一根冲破 `80 GB A100` 红色警戒横线的实心高柱；右侧微缩排开 `64` 根完全重复的 `120 GB` 柱阵，直观暴露朴素 DDP 在 `64` 卡集群上触目惊心的静态冗余。
    - **双语锚点**：7.5B 模型 = 120 GB | 撑爆 80 GB A100 · OOM < 7B | 64 倍完全冗余 · 64× Duplicate State

16. **`zero_stage1_optimizer_sharding`**（Act 2.4 · `number`）
    - **视觉装置**：0.4s 切回纯黑 `#000000` 舞台，并排展示 `4` 张代表 `N_d = 64` 的扁平 GPU 槽：一道金色水平切刀精准将每卡顶部硕大的 `#2EC492` `12Ψ Optimizer` 绿块切成 `N_d` 等份，每张卡仅保留专属斜对角那 `1 / N_d` 窄片（其余槽位腾空变黑），而底部的 `#19B5FE` `2Ψ Params` 与 `#F25C3B` `2Ψ Grads` 保持完整。右侧显存公式同步亮出 `4Ψ + 12Ψ / N_d`，实测柱从 `120 GB` 骤降至 `#2EC492` `31.4 GB`！
    - **双语锚点**：ZeRO 第一阶段 · ZeRO Stage 1 | 切分优化器 · 4Ψ + 12Ψ/N_d | 120 GB → 31.4 GB

17. **`zero_stage1_comm_cost_question`**（Act 2.5 · `question`）
    - **视觉装置**：聚焦 `ZeRO Stage 1` 单步更新循环：左半边各卡算完完整橙色梯度 `2Ψ` 后向专属责任卡发射交叉汇聚箭头 `Phase 1: Route Gradients`，本地绿块闪烁完成 `AdamW Step` 后，右半边各责任卡再向全网发射扩散箭头 `Phase 2: Broadcast Updated Params`。上方悬停两座通信天平盘 `DDP (1 Collective: 2Ψ)` 对比 `ZeRO-1 (2 Phases = ?)`。口播落音后启动 `180f`（`3.0s`）`#FFD43B` 金色思考圆弧。
    - **双语锚点**：两轮跨卡同步 · Two-Phase Sync | 责任卡局部更新 · Owner Update | 带宽代价翻倍？ · Extra Comm Cost?

18. **`zero_stage1_free_lunch_reveal`**（Act 2.6 · `reveal`）
    - **视觉装置**：天平右盘砰然落平并绽放 `#FFD43B` 亮金等号光束！左半 `Phase 1` 精准收敛为 `Reduce-Scatter = 1Ψ`（每卡仅收专属梯度片），右半 `Phase 2` 精准收敛为 `All-Gather = 1Ψ`（拼齐更新后 `BF16` 参数）。底部累加条 `1Ψ + 1Ψ = 2Ψ` 与朴素 DDP 的 `All-Reduce = 2Ψ` 严丝合缝对齐，点亮 `1.0× DDP Comm · Free 4× Memory Savings`！
    - **双语锚点**：归约散播 1Ψ + 全收集 1Ψ | 严格等于 2Ψ · 1.0× DDP Traffic | 免费四倍瘦身 · Free Memory Lunch

19. **`zero_stage2_incremental_grad_sharding`**（Act 2.7 · `number`）
    - **视觉装置**：延续 `4` 卡舞台推进至 `ZeRO Stage 2`：反向传播光束自顶层 `Layer L` 逐层向下倒扫——每扫过一层，刚算出的 `#F25C3B` 橙色局部梯度片当场经微缩 `Reduce-Scatter` 飞入对应责任卡槽，非本卡归属的橙色碎块在 `0.2s` 内原地化作虚线框消散释放！全步通信读数稳锁 `2Ψ (1.0× DDP)`，单卡显存柱进一步从 `31.4 GB` 压低至 `#58C4DD` `16.6 GB`（`2Ψ + 14Ψ / N_d`）。
    - **双语锚点**：ZeRO 第二阶段 · ZeRO Stage 2 | 逐层算完即散播 · Layerwise Scatter & Free | 2Ψ + 14Ψ/N_d (16.6 GB)

20. **`zero_stage3_fsdp_full_sharding`**（Act 2.8 · `reveal`）
    - **视觉装置**：迎来第二幕终极显存反转——最后一层 `#19B5FE` 青蓝 `2Ψ Params` 底座也被金色手术刀均分为 `N_d` 份！静止状态下每张 GPU 仅剩底部薄如刀锋的一小片三色微缩窄条 `16Ψ / N_d`：`64` 卡对比图上，左侧 `120 GB` 参天红柱与右侧纤巧璀璨的 `#FFD43B` `1.9 GB` 金色矮柱形成六十倍视觉震撼，旁标 `8× A100 → Fits 50B+ Models`！
    - **双语锚点**：全分片数据并行 · ZeRO-3 / FSDP | 全状态切分 · 16Ψ / N_d | 120 GB → 1.9 GB

21. **`fsdp_3psi_communication_ledger`**（Act 2.9 · `number`）
    - **视觉装置**：从左向右展开 `FSDP` 单层生命周期流水轨道：前向步 `All-Gather(W_l)`（`#19B5FE` 拼合）→ `Forward(l)` → `Free`（虚线清空）；反向步二次 `All-Gather(W_l)` → `Backward(l)` → `Reduce-Scatter(∇W_l)`（`#F25C3B` 散播）→ `Free`。下方求和算式清晰演示 `L × (Ψ / L) = Ψ`，汇总亮出 `2 All-Gather + 1 Reduce-Scatter = 3Ψ (1.5× DDP)`。
    - **双语锚点**：按需拉取用完即弃 · Gather-Compute-Free | 两次收集一次散播 · 2 AG + 1 RS | 总通信 3Ψ (1.5× DDP)

22. **`fsdp_dual_stream_prefetch_overlap`**（Act 2.10 · `prose`）
    - **视觉装置**：复现 `PyTorch FSDP` 双流时间轴甘特图（角标 `Zhao et al., 2023`，纯黑底扁平双轨）：上轨 `GPU Compute Stream` 连续排布饱满的 `#2EC492` 实心块 `Fwd 0 → Fwd 1 → Fwd 2`；下轨 `GPU Comm Stream` 错前半拍排布 `#19B5FE` 预取块 `AG 0 → AG 1 (overlapped under Fwd 0) → AG 2 (overlapped under Fwd 1)`。除首块极窄启动隙外，整排蓝色通信块完美隐伏于绿色计算块正下方！
    - **双语锚点**：双流异步重叠 · Compute-Comm Streams | 提前一层预取 · Async Layer Prefetch | 逼近单卡满载 · Near-Ideal MFU

23. **`critical_batch_size_scaling_wall`**（Act 2.11 · `prose`）
    - **视觉装置**：0.4s 切换至全局批大小收益曲线台（`#666666` 坐标轴，角标 `McCandlish et al., 2018`）：横轴随数据并行卡数 `N_d` 与全局批大小 `B` 向万卡右推，左侧 `#2EC492` 线性加速斜坡在越过中央 `#FFD43B` 竖直虚线 `Critical Batch Size` 后迅速弯折成 `#E84C5C` 水平饱和平台，标注继续堆大 `N_d` 只会白烧算力而不再加快收敛步数。
    - **双语锚点**：消耗全局批预算 · Consumes Batch B | 临界批大小拐点 · Critical Batch Size | 边际收益递减 · Diminishing SGD Return

24. **`unsharded_activation_wall_bridge`**（Act 2.12 · `prose`）
    - **视觉装置**：镜头拉回 `FSDP` 单卡显存剖面：虽然底部 `16Ψ / N_d` 静态三色层已缩成薄片，但前向计算时层层堆积的 `#E84C5C` 珊瑚红 `Unsharded Activations O(B·S·H·L)` 依旧高高顶破显存天花板！画面右侧推开模型并行大门——权重静止扎根各卡，轻盈的 `#58C4DD` 激活流跨卡飞跃，自然引出第三幕流水线并行。
    - **双语锚点**：激活显存未切分 · Unsharded Activations | 告别搬运权重 · Stop Moving Weights | 跨卡传递激活 · Pass Activations (Act 3)

---

## Act 3 · 流水线并行深潜：`1F1B` 激活上限与零气泡调度魔法 · Pipeline Parallelism & Zero-Bubble

25. **`weights_vs_activations_paradigm_shift`**（Act 3.1 · `prose`）
    - **视觉装置**：4s 第三幕章卡后，纯黑 `#000000` 画布将一座 `32` 层扁平 Transformer 高塔沿深度水平切开三刀，均匀分驻 `Pipe 0 .. Pipe 3` 四台节点（B 类通透琉璃框，`2px #19B5FE` 描边）。前向传播时一道 `#2EC492` 翠绿激活脉冲 `h_l` 沿阶梯自下而上逐级传递；反向传播时一道 `#F25C3B` 亮橙偏导脉冲 `∇h_l` 自上而下逐级回传，权重全程稳锁原卡不动。
    - **双语锚点**：沿深度切分网络 · Depth-Wise Slicing | 权重驻留原卡 · Stationary Weights | 前传激活反传偏导 · Activations & Partials

26. **`pp_point_to_point_slow_link_advantage`**（Act 3.2 · `number`）
    - **视觉装置**：放大 `Node 0` 与 `Node 1` 跨机柜光纤接口做体量对比：上方压暗的 `FSDP` 虚影需跨网广播整块厚重参数矩阵 `H × 4H`，而下方 `Pipeline Parallel` 仅通过一对一 `#58C4DD` 单箭头 `Point-to-Point` 发送薄薄一片边界激活 `b × S × H`！右侧拓扑图将 `PP` 稳稳锚定在跨机柜、跨机房最慢的 `#FFD43B` 远距外网链路上。
    - **双语锚点**：点对点单向传输 · Point-to-Point (P2P) | 仅传边界激活 · Tiny b·S·H Tensor | 适配最慢跨柜链路 · Best for Slow Links

27. **`naive_pipeline_stop_and_wait_bubble`**（Act 3.3 · `number`）
    - **视觉装置**：横贯全屏展开四行时间轴甘特图（纵轴 `GPU 0 .. GPU 3`，横轴 `Time →`）：单个整批依次点亮对角线上的 `4` 块 `#19B5FE` 前向砖与反向对角线上的 `4` 块 `#F25C3B` 反向砖；其余整整 `75%` 的网格区域泛起暗红警示边框与 `#E84C5C` 半透明阴影（`fillOpacity: 0.28`），醒目标出 `Pipeline Bubble · 3/4 GPUs Idle`（故障态完整停留 `3.8s`）。
    - **双语锚点**：串行停等灾难 · Stop-and-Wait Stall | 四分之三算力闲置 · 75% Idle Time | 流水线气泡 · Pipeline Bubble

28. **`gpipe_microbatching_bubble_formula`**（Act 3.4 · `number`）
    - **视觉装置**：复用四行甘特图舞台演绎 `GPipe` 微批次切分（角标 `Huang et al., 2019`）：整批裂变为 `M = 8` 枚紧凑编号块 `F1 .. F8`（`#19B5FE`）紧咬着鱼贯斜向爬升，随后 `B1 .. B8`（`#F25C3B`）紧咬着斜向回落！首尾残余三角空白区被亮金卡尺精准框出 `(P − 1)` 宽度，中间实心计算区框出 `M` 宽度，上方同步导出精确气泡比公式 `Bubble Ratio = (P − 1) / M`。
    - **双语锚点**：微批次流水线 · M Micro-Batches | 气泡比例公式 · (P − 1) / M | 再次消耗批预算 · Spends Global Batch B

29. **`gpipe_vs_1f1b_activation_cap`**（Act 3.5 · `reveal`）
    - **视觉装置**：上下双甘特图硬核对决（角标 `Narayanan et al., 2021`）：上轨 `GPipe` 在 `B1` 启动前被迫在首卡 `GPU 0` 叠起高耸入云的 `M` 层 `#E84C5C` 活体激活栈（触发显存溢出警报）；下轨 `1F1B` 在 `F1` 抵达顶层瞬间立刻掉头接 `B1`，中段迅速锁入 `#19B5FE` `1F` 与 `#2EC492` `1B` 一蓝一绿严密交替稳态——每算完一拍绿块当场销毁一份旧激活，首卡 `GPU 0` 峰值激活栈高度瞬间从 `M` 封顶锁死在极矮的阶段数 `P`！
    - **双语锚点**：一前一后稳态 · 1F1B Schedule | 算完反向即释放 · Immediate Activation Free | 激活峰值 M → P · Peak Memory Capped at P

30. **`megatron_batch_sweep_empirical_curve`**（Act 3.6 · `number`）
    - **视觉装置**：展开 `Megatron` 流水线吞吐率实测坐标图（`#666666` 细轴）：随横轴 `Global Batch Size` 增大，`PP = 2, 4, 8` 三条实测曲线在大批量右端紧紧贴拢顶部的 `#2EC492` 无流水线基准线；而向左端小批量区滑动时，`PP = 8`（`#E84C5C`）因 `(P − 1) / M` 气泡急剧膨胀而陡峭下坠，直观验证批大小对流水线的决定性支撑。
    - **双语锚点**：大批次逼近满载 · High-Batch Saturation | 小批次吞吐跳水 · Small-Batch Degradation | 级数越深越敏感 · Deeper Pipe Needs Larger M

31. **`interleaved_1f1b_virtual_stages`**（Act 3.7 · `number`）
    - **视觉装置**：左侧 `4` 张物理 GPU 各自切出上下两格虚拟层槽（如 `GPU 0: Layers 1–2 & 9–10`，`v = 2`）；右侧甘特图上，微批次块宽度缩半、沿 `GPU 0 → 3 → 0 → 3` 螺旋折返两圈完成前向！首尾空白三角面积肉眼可见地直接缩窄一半为 `(P − 1) / (v · M)`（`#2EC492` 高亮），同时跨卡连接通道点亮 `v× P2P Hops` 计数标。
    - **双语锚点**：交错虚拟流水线 · Interleaved 1F1B | 气泡缩减 1/v · Bubble ÷ v | 换取 v 倍点对点通信 · v× P2P Traffic

32. **`backward_critical_path_question`**（Act 3.8 · `question`）
    - **视觉装置**：推镜放大甘特图中一块宽度为前向两倍的橙色反向砖 `Backward (2× FLOPs)`，内部透视出线性层 `Y = X W` 的反向数据流：上游 `Stage p − 1` 正被红色锁链拴住干等回传信号。反向砖内部浮现左右两半待拆解的亮金虚线框 `Op 1 = ?` 与 `Op 2 = ?`。口播提问完全落音后，底部保留问句字幕并旋转 `180f`（`3.0s`）`#FFD43B` 金色思考圆弧。
    - **双语锚点**：反向双倍耗时砖 · 2× Backward Brick | 剖开线性层求导 · Inside Backprop Y=XW | 谁在关键路径上？ · Both on Critical Path?

33. **`zero_bubble_b_and_w_split_reveal`**（Act 3.9 · `reveal`）
    - **视觉装置**：切入本幕唯一一次浅米白 `#F2F1EC` 真实文献图谱切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标注 `Qi et al., 2024`）：实心反向砖砰然一分为二！左半化作 `#19B5FE` 青蓝块 `B: dX = dY · Wᵀ`（粗实线箭头直插上游 `Stage p − 1`，标 `Critical Path!`）；右半化作 `#FFD43B` 亮金块 `W: dW = Xᵀ · dY`（竖直落入底部独立本地叶子节点 `Leaf Node · Deferred OK`，无任何向上的依赖连线）！
    - **双语锚点**：零气泡核心拆解 · Split B and W | 输入偏导 B 卡关键路径 · Critical-Path dX | 权重梯度 W 属叶子节点 · Leaf-Node dW

34. **`zero_bubble_gap_filling_schedule`**（Act 3.10 · `prose`）
    - **视觉装置**：0.4s 切回纯黑 `#000000` 四行甘特图演绎零气泡拼图魔术：各阶段收到反向信号后率先紧贴排布瘦身一半的 `#19B5FE` `B` 块，让反向波峰提速一倍斜向冲顶；随后原本悬浮在半空的数十枚 `#FFD43B` 亮金 `W` 块如俄罗斯方块般精准滑落，严丝合缝塞满首尾与中段每一处黑色空洞，右侧气泡仪表盘一路归零跳出 `#2EC492` `~0% Bubble`！
    - **双语锚点**：优先急算 B 解锁上游 · Urgent B Execution | 延后 W 填平空隙 · Defer W into Bubbles | 严丝合缝零气泡 · Near-Zero Bubble

35. **`deepseek_dualpipe_schedule_preview`**（Act 3.11 · `prose`）
    - **视觉装置**：横向铺开 `DeepSeek-V3 DualPipe` 双向对流微缩时间带：左端向右发射 `#19B5FE` 正向微批流，右端同时向左发射 `#B87BFF` 紫色镜像微批流，两股流在中央交汇咬合，将 `F`、`B`、`W` 与跨卡通信块编织成毫无缝隙的发光锦缎，右下角挂起 `Act 7 Deep Dive` 预告锚点。
    - **双语锚点**：双向对流流水线 · Bidirectional DualPipe | 双端相向注入 · Dual-End Microbatches | 通信完全掩埋 · Full Comm Overlap

36. **`depth_to_width_tp_handoff`**（Act 3.12 · `prose`）
    - **视觉装置**：镜头拉远回看被水平深度切刀分层的 Transformer 塔（水平切线压暗至 `opacity: 0.20`）；随即一道璀璨的 `#FFD43B` 亮金竖直激光自塔顶正中垂直劈下，将每一层内部宽大的矩阵一分为二，平滑旋转展开第四幕张量并行舞台。
    - **双语锚点**：告别深度横切 · Beyond Depth Slicing | 转向宽度竖切 · Slice Matrix Width | Megatron 张量并行 · Tensor Parallelism

---

## Act 4 · Megatron 张量并行（TP）与序列并行（SP）：列切分 + 行切分的精妙配对 · Tensor & Sequence Parallelism

37. **`naive_width_sharding_sync_trap`**（Act 4.1 · `prose`）
    - **视觉装置**：4s 第四幕章卡后，纯黑 `#000000` 画布演示 `Z = GeLU(X A) B` 的错误切分反例：若将第一层矩阵 `A` 按行切为上下两半，两张 GPU 算出的是部分和 `X₁A₁` 与 `X₂A₂`；中间横亘一道 `#E84C5C` 珊瑚红非线性屏障 `GeLU(a + b) ≠ GeLU(a) + GeLU(b)`，被迫在第一层出口硬插一次昂贵的阻塞通信，再在第二层出口又插一次，红灯频闪。
    - **双语锚点**：非线性不可分配 · Nonlinear GeLU Barrier | 错误同向切分 · Naive Sharding Trap | 通信次数翻倍 · Double Sync Stalls

38. **`megatron_mlp_column_row_pairing`**（Act 4.2 · `reveal`）
    - **视觉装置**：双区联动揭晓 `Megatron-LM` 列切加行切绝配（角标 `Shoeybi et al., 2019`）：左半升维矩阵 `A` 竖直按列切为 `#19B5FE` `A₁` 与 `#58C4DD` `A₂`，输入 `X` 复制喂入后各自独立穿过 `#2EC492` `GeLU / SwiGLU`（中段大字亮出 `#FFD43B` `0 Comm!`）得 `[Y₁ | Y₂]`；右半降维矩阵 `B` 水平按行切为上下两块 `B₁ ; B₂`，局部乘积 `Y₁B₁ + Y₂B₂` 在最右端经唯一一次 `#FFD43B` `g: All-Reduce` 完美合流！
    - **双语锚点**：首层按列竖切 · Column-Parallel A | 激活函数零通信 · Zero-Comm GeLU/SwiGLU | 次层按行横切 · Row-Parallel B (1 All-Reduce)

39. **`conjugate_f_and_g_autograd_duality`**（Act 4.3 · `prose`）
    - **视觉装置**：复用 `Megatron MLP` 框图展示上下双向求导对偶：上排 `#2EC492` 前向光路标明入口 `f = Identity (Copy)`、出口 `g = All-Reduce (Sum)`；下排 `#F25C3B` 反向光路镜像翻转——梯度自右端穿过 `g* = Identity` 无阻直入两分支，算完局部偏导 `dX₁, dX₂` 后在左端入口汇入 `f* = All-Reduce (Sum)` 还原完整残差梯度！
    - **双语锚点**：共轭算子对 f 与 g · Conjugate Operators f & g | 前向入口复制出口归约 · Fwd: Copy → All-Reduce | 反向镜像翻转 · Bwd: Copy → All-Reduce

40. **`multi_head_attention_tp_sharding`**（Act 4.4 · `number`）
    - **视觉装置**：将同一列行配对模板平滑映射至 `Multi-Head Attention` 结构块：`a` 个并排注意力头被竖直均分为 `T` 组（如 `GPU 0` 独享 `#19B5FE` `Heads 1..a/T`，`GPU 1` 独享 `#B87BFF` `Heads a/T+1..2a/T`），`Q Kᵀ`、`Softmax` 与 `V` 加权在各自琉璃框内全速闭环零跨卡连线；底部输出投影 `Wₒ` 按行横切并接一次 `#FFD43B` `All-Reduce`，右侧计数器定格 `2 Fwd + 2 Bwd = 4 All-Reduces / Layer`。
    - **双语锚点**：按注意力头列切 · Shard Heads a/T | 局部独立注意力 · Zero-Comm Softmax | 每层四次全归约 · 4 All-Reduces / Block

41. **`tp_nvlink_8gpu_cliff_vs_tpu_torus`**（Act 4.5 · `number`）
    - **视觉装置**：左右双柱对比单层通信体量与硬件边界：左侧 `PP` 仅亮细窄绿条 `1 × b·S·H (P2P)`，右侧 `TP` 亮起粗壮八倍橙红巨柱 `~8 × b·S·H (Blocking All-Reduce)`！下方曲线演示 GPU 集群从 `TP = 2 → 4 → 8`（`#2EC492` 机内 NVLink 平稳高吞吐）跨向 `TP = 16`（`#E84C5C` 撞上跨机 InfiniBand 瞬间断崖暴跌），右侧并列标出谷歌 `TPU Torus` 越过 `8` 卡继续平滑延伸的 `#58C4DD` 亮青轨迹。
    - **双语锚点**：每层约 8bSH 阻塞通信 · ~8bSH Blocking Comm | GPU 止步单机八卡 · GPU Cap TP ≤ 8 | TPU 环网支持更宽 TP · Wide TP on TPU Torus

42. **`dynamic_activation_hump_profile`**（Act 4.6 · `prose`）
    - **视觉装置**：0.4s 清空后展开真实 `PyTorch Memory Profiler` 动态时间包络图（`#666666` 轴线）：底部平铺一层薄薄的 `#2EC492` `Params` 与 `#FFD43B` `Optimizer` 静态基座；其上随着前向层数 `1 .. L` 递进，`#E84C5C` 珊瑚红实心面积 `Dynamic Activations` 节节攀升成巍峨高山，在刚踏入反向传播首层叠加局部梯度缓冲时冲上全片最高峰 `Peak HBM`，彻底淹没底部参数层！
    - **双语锚点**：静态底座 vs 动态高山 · Static vs Dynamic HBM | 激活显存主导大模型 · Activations Dwarf Params | 反传起点达峰值 · Peak at Backward Start

43. **`exact_34sbh_activation_byte_formula`**（Act 4.7 · `number`）
    - **视觉装置**：切入本幕唯一一次浅米白 `#F2F1EC` 精确激活字节拆解切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标注 `Korthikanti et al., 2022`）：上方清晰列出总式 `s·b·h (34 + 5 a·s / h) Bytes/Layer`；下方三块按真实比例分割的 A 类色块直观对账——`#19B5FE` `24 sbh (MLP & QKV Projections)`、`#F25C3B` `10 sbh (2× LayerNorm + Dropout + Residual Inputs)`，以及随序列拉长剧烈鼓胀的 `#B87BFF` `5 a·s²·b (Attention Softmax & Dropout)`。
    - **双语锚点**：单层精确激活公式 · sbh(34 + 5as/h) | 24sbh 矩阵投影项 | 10sbh 归一化残差 + 5as²b 注意力

44. **`tp_10sbh_unsharded_floor_question`**（Act 4.8 · `question`）
    - **视觉装置**：0.4s 回到纯黑 `#000000` 画布，给三块激活积木套上 `T` 路张量并行压缩器：`#19B5FE` `24 sbh / T` 与 `#B87BFF` `5 as²b / T` 顺畅缩矮为原来的 `1 / T`，唯独中间那块刺眼的 `#E84C5C` 珊瑚红 `10 sbh (LayerNorm · Dropout · Residuals)` 坚如磐石、在每张 GPU 上分毫无减！上方悬停亮金问号 `Divide 10 sbh by T with 0 Extra Comm?`。口播落音后启动 `180f`（`3.0s`）`#FFD43B` 金色思考圆弧。
    - **双语锚点**：张量并行盲区 · Unsharded by TP | 10sbh 顽固铁底 · Stubborn 10sbh Floor | 零额外通信破局？ · Zero-Cost Fix?

45. **`sequence_parallelism_zero_cost_reveal`**（Act 4.9 · `reveal`）
    - **视觉装置**：双区联动揭晓 `Sequence Parallelism (SP)` 免费破局魔法：上方将原本 TP 出口的 `All-Reduce (2 sbh)` 拆解为出口 `#FFD43B` `Reduce-Scatter (1 sbh)` + 下一块入口 `#19B5FE` `All-Gather (1 sbh)`；下方那块顽固的 `10 sbh` 矩阵不再沿隐藏维 `h` 硬切，而是沿水平「序列轴 `s`」利落切成 `T` 份 `[s/T × h]`！每张卡仅存 `1/T` 词元跑完 `Dropout + LayerNorm`，总通信锁死 `2 sbh` 不变，`10 sbh` 当场坍缩为 `#2EC492` `10 sbh / T`！
    - **双语锚点**：序列并行配对 · Sequence Parallelism (SP) | 沿序列轴切 1/T · Shard Sequence s/T | 通信零增长全除 T · Same Comm, Full ÷T

46. **`sp_f_and_g_bar_conjugate_flip`**（Act 4.10 · `prose`）
    - **视觉装置**：展开 `SP ↔ TP ↔ SP` 标准夹心层块图：两侧 `SP` 区（`LayerNorm` 与残差主干）保持纤细的 `s / T` 碎片态（类比 `FSDP for Activations`），中间 `TP` 区（`Attention / MLP`）经左闸门 `g` 与右闸门 `ḡ` 临时展开与收拢——上标前向 `g = All-Gather, ḡ = Reduce-Scatter`（`#2EC492`），下标反向共轭翻转 `g* = Reduce-Scatter, ḡ* = All-Gather`（`#F25C3B`）。
    - **双语锚点**：激活版 FSDP · FSDP for Activations | 共轭算子 g 与 ḡ · Conjugate g & ḡ | 按需拼齐序列 · Transient Sequence Gather

47. **`selective_recompute_34sbh_over_t_bound`**（Act 4.11 · `number`）
    - **视觉装置**：四级阶梯柱自左向右完成单层激活显存终极瘦身大阅兵：`Baseline: sbh(34 + 5as/h)`（`#E84C5C` 摩天红柱）→ `+ TP`（降至 `10sbh` 平台）→ `+ SP`（`#19B5FE` 全员除以 `T`）→ `+ FlashAttention / Selective Attn Recompute`（精准抽离紫色 `5as/h` 注意力存储项而绝不重算昂贵 MLP，凝结为最右侧璀璨夺目的 `#FFD43B` 亮金矮柱 `34 sbh / T`）！
    - **双语锚点**：选择性重算注意力 · Selective Attn Recompute | 绝不重算昂贵 MLP · Keep MLP Activations | 黄金手算下界 · 34 sbh / T Bound

48. **`act4_bridge_to_million_tokens_and_moe`**（Act 4.12 · `prose`）
    - **视觉装置**：中央高亮锁定黄金公式 `34 s·b·h / T (T ≤ 8)`，随后向左右两端同时发起极限冲击：左端序列滑块 `s` 狂飙向 `128K → 1M Tokens` 再度顶爆单机显存，右端稠密 MLP 裂变为 `256` 座稀疏专家阵列，顺势推开第五幕两扇前沿大门 `Context Parallelism` 与 `Expert Parallelism`。
    - **双语锚点**：单机八卡上限 · T ≤ 8 Box Ceiling | 百万词元长序列 · 1M-Token Contexts | 百专家稀疏模型 · Giant MoE Models

---

## Act 5 · 长上下文与混合专家并行：Ring Attention 与 EP 全对全通信瓶颈 · Context & Expert Parallelism

49. **`sp_vs_cp_naming_clarification`**（Act 5.1 · `prose`）
    - **视觉装置**：4s 第五幕章卡后，纯黑 `#000000` 画布上下并排厘清命名迷雾：上轨 `Sequence Parallel (SP)` 仅在两侧 `LayerNorm` 窄区切序列，一进中央 `Attention & MLP` 仍展开为全长 `#E84C5C` 巨带；下轨 `Context Parallel (CP)` 则用一把贯通全层的金色长刀，把从输入、投影、注意力到 `MLP` 的整条百万词元序列彻头彻尾切分为 `C` 段 `#2EC492` 独立短块 `s / C`！
    - **双语锚点**：厘清命名混淆 · SP vs CP Distinction | SP 仅切归一化区 · SP Shards Norms Only | CP 全链路切序列 · CP Shards Full Layer

50. **`ring_attention_kv_circulation`**（Act 5.2 · `reveal`）
    - **视觉装置**：画布中央排开 `4` 张首尾成环的扁平芯片 `GPU 0 → GPU 1 → GPU 2 → GPU 3 → GPU 0`（角标 `Liu et al., 2023`）：每张卡内圈死死锁住本地查询块 `#FFD43B` `Qᵢ (Stationary)`，外圈环形轨道上 `#19B5FE` 键值包 `(Kⱼ, Vⱼ)` 沿顺时针平滑流转！每到一站，卡内 `FlashAttention` 在线更新分块最大值与分母，而下一拍键值包已在后台通信流同步飞向邻居，实现计算与环传完全重叠！
    - **双语锚点**：环状注意力 · Ring Attention | 查询驻留键值环传 · Stationary Q, Rotating KV | 在线分块重叠 · Overlapped Online Softmax

51. **`striped_zigzag_causal_load_balance`**（Act 5.3 · `number`）
    - **视觉装置**：左右对比自回归因果下三角掩码切分矩阵（`8 × 8` 分块格）：左图 `Contiguous Split` 中，`GPU 0` 仅点亮左上角 `1` 小格绿色三角便闲置熄火，而底部 `GPU 3` 被迫涂满整行 `#E84C5C` 繁重计算格；右图切换为 `Striped / Zig-Zag Split`（`GPU 0` 配对首块 `0` 与尾块 `7`，`GPU 1` 配对块 `1` 与块 `6`），四张卡的活跃色块面积瞬间分毫不差、完美齐平！
    - **双语锚点**：因果掩码偏斜 · Causal Straggler Trap | 首尾对称之字配对 · Zig-Zag / Striped Split | 算力完全拉平 · Exact Load Balance

52. **`expert_parallelism_moe_foundation`**（Act 5.4 · `prose`）
    - **视觉装置**：0.4s 切换至混合专家分布式舞台：`4` 张扁平琉璃框 `GPU 0 .. GPU 3` 各自完整驻留 `2` 座全尺寸 `#2EC492` 翠绿 `FFN Expert` 模块（零矩阵内部切割），上方词元流经轻量路由器打分后按目标专家编号跨卡精准投递，同时切碎专家权重显存与激活显存。
    - **双语锚点**：专家并行 · Expert Parallelism (EP) | 整座专家驻留单卡 · Whole Experts per GPU | 权重激活双省 · Shards Weights & Activations

53. **`why_megatron_prefers_ep_over_tp`**（Act 5.5 · `number`）
    - **视觉装置**：左右双区直观对比 GPU 张量核心算术强度（`Megatron Guidelines`）：左区 `MoE + TP = 8` 把本已纤细的细粒度专家矩阵再度竖劈八刀，化作一排火柴棍般瘦瘪的 `#E84C5C` 迷你碎块，张量核心吞吐表惨跌；右区 `MoE + EP = 8` 原封保住肥厚饱满的 `#2EC492` 整块专家方阵满速跑满张量核心，网线上仅飞过稀疏选中的轻量词元向量！
    - **双语锚点**：优先 EP 而非 TP · Prefer EP over TP | 避免切碎窄矩阵 · Avoid Tiny Skinny Matmuls | 保住高算术强度 · High Tensor Core MFU

54. **`ep_all_to_all_latency_bottleneck`**（Act 5.6 · `prose`）
    - **视觉装置**：放大单层 MoE 前后两道交叉通信网：左侧 `All-to-All Dispatch` 与右侧 `All-to-All Combine` 织出密集交错的 `#F25C3B` 跨卡光束；由于第 `2` 号卡热门专家涌入双倍词元排队拥堵，其余三张卡的张量核心被迫亮起 `#E84C5C` `Waiting on Dispatch Latency` 停工红框，直观呈现数据依赖路由对微秒级尾延迟的严苛敏感。
    - **双语锚点**：动态全对全派发合并 · Dynamic All-to-All | 阻塞等待词元落地 · Latency-Critical Stall | 负载偏斜木桶效应 · Routing Skew Bottleneck

55. **`deepep_undocumented_ptx_and_hybridep`**（Act 5.7 · `number`）
    - **视觉装置**：透视一张 GPU 内部流多处理器阵列剖面（对标 `DeepSeek DeepEP` 与 `NVIDIA HybridEP`）：绝大部分 `#2EC492` `Compute SMs` 专注矩阵乘，边缘专门划出几枚高饱和 `#FFD43B` 亮金 `Dedicated Comm SMs` 组成机内 `NVLink` → 跨机网卡 `RDMA` 零拷贝转发专线，并在底层指令流高光点亮一枚锐利的 `#58C4DD` `Undocumented PTX Instruction` 加速印记！
    - **双语锚点**：底层通信库 · DeepEP & HybridEP | 专用流处理器转发 · Warp-Specialized SMs | 未公开 PTX 机器码 · Undocumented PTX Tricks

56. **`asymmetric_moe_attention_conflict_question`**（Act 5.8 · `question`）
    - **视觉装置**：中央竖起一座上半层为宽大稠密 `#19B5FE` `Dense Self-Attention`、下半层为 `64` 座细窄 `#2EC492` `Fine-Grained MoE Experts (EP = 64)` 的不对称模型块。一把统一的全局 `#FFD43B` `Uniform TP = 8` 切刀悬停在整座模型正上方：上半层注意力渴求切分，下半层已被切细的专家却泛起 `#E84C5C` 碎裂预警光斑。口播提问完全落音后启动 `180f`（`3.0s`）`#FFD43B` 金色思考圆弧。
    - **双语锚点**：稠密注意力 vs 稀疏专家 · Asymmetric Sublayers | 高 TP 遇上高 EP · High TP × High EP | 统一网格何处崩盘？ · Uniform Grid Conflict?

57. **`decoupled_parallel_folding_reveal`**（Act 5.9 · `reveal`）
    - **视觉装置**：一刀斩断上下层强绑定的统一网格锁链，揭晓现代 `Decoupled Parallel Folding`！同一批 `64` 张物理 GPU 在上半层自注意力自动编组为 `#19B5FE` `[TP_attn = 8, DP_attn = 8]` 顺畅切分多头；一跨入下半层 MoE，瞬间原地重折为 `#FFD43B` `[EP = 64, TP_moe = 1]`，既让注意力享受到高 TP，又让每座细专家保住 `TP = 1` 完整肥厚矩阵！
    - **双语锚点**：解耦并行折叠 · Decoupled Parallel Folding | 注意力走高 TP · High Attention TP | 专家层保 TP=1 · Wide EP, Unit MoE TP

58. **`shared_expert_local_overlap_trick`**（Act 5.10 · `prose`）
    - **视觉装置**：聚焦单张 GPU 双轨并行流：上方跨卡通道正在飞驰 `#19B5FE` `All-to-All Routed Tokens`，正下方本地常驻的 `#2EC492` `Replicated Shared Expert` 零等待直接吞吐本地词元跑满张量核心，上下两轨严密叠合掩盖路由通信延迟。
    - **双语锚点**：本地复制共享专家 · Local Shared Expert | 零跨卡通信启动 · Zero Routing Wait | 掩盖全对全延迟 · Overlap All-to-All

59. **`complete_five_axis_toolbox_recap`**（Act 5.11 · `prose`）
    - **视觉装置**：纯黑 `#000000` 画布中央整齐点亮五枚高饱和几何徽标矩阵（无圆角直角琉璃格）：`#2EC492` `DP / FSDP (Batch & 16Ψ)`、`#F25C3B` `PP (Depth)`、`#19B5FE` `TP + SP (Width & Seq Norms)`、`#58C4DD` `CP (Long Context Ring)`、`#FFD43B` `EP (Sparse MoE)`，构成完整五维武器库。
    - **双语锚点**：五大并行维度齐聚 · 5-Axis Arsenal | 覆盖数据深度宽度序列专家 | 积木就绪待编排 · Ready for Composition

60. **`act5_bridge_to_4d_playbook`**（Act 5.12 · `prose`）
    - **视觉装置**：五枚并行模块下方升起一座待求解的万卡超算拓扑蓝图与五组待定旋钮 `(DP, PP, TP+SP, CP, EP) = ?`，一道金色探照光束投向第六幕混合并行决策总表。
    - **双语锚点**：万卡参数寻优 · Optimal 4D Config | 告别盲目试错 · No Trial-and-Error | 迈入第六幕总法则 · Act 6 Playbook

---

## Act 6 · 3D/4D 混合并行黄金铁律：算术强度阈值与硬件映射 · The 3D/4D Parallelism Playbook

61. **`no_strictly_dominant_strategy_matrix`**（Act 6.1 · `prose`）
    - **视觉装置**：4s 第六幕章卡后，纯黑 `#000000` 画布铺开占安全区 82% 宽度的六行五列全景权衡矩阵（行：`DDP`、`ZeRO-1/2`、`FSDP`、`PP`、`TP+SP`、`CP / EP`；列：`Weight HBM`、`Activation HBM`、`Batch Tax`、`Bandwidth`）。优势格点亮 `#2EC492` 翠绿勾号，而每一行都醒目亮起至少一格高饱和 `#E84C5C` 珊瑚红短板格（如 `FSDP: Unsharded Act + Batch Tax`，`TP: Huge NVLink BW`，`PP: Bubble`），直观证伪「万能单一并行」！
    - **双语锚点**：全景权衡总表 · Master Trade-Off Matrix | 行行皆有红字短板 · Every Row Has Limits | 无单一全能霸主 · No Dominant Strategy

62. **`batch_size_budget_resource_accounting`**（Act 6.2 · `number`）
    - **视觉装置**：顶部横贯一根刚性黄金守恒长条 `Global Batch Budget B = N_d × M × b ≤ B_crit`（`#FFD43B`）：下方左侧 `#2EC492` `FSDP (N_d)` 与 `#F25C3B` `PP Microbatches (M)` 两把活塞同时向内挤压瓜分有限的 `B` 槽；右侧 `#19B5FE` `TP + SP`、`#58C4DD` `CP` 与 `#B87BFF` `EP` 三组扩容滑块则在完全不触碰 `B` 守恒条的前提下自由向右扩展卡数！
    - **双语锚点**：全局批预算守恒 · B = N_d · M · b | DP 与 PP 瓜分批额度 · Spend Batch Currency | TP/CP/EP 零批税扩容 · Batch-Free Scaling

63. **`bandwidth_hierarchy_to_axis_mapping`**（Act 6.3 · `prose`）
    - **视觉装置**：构建四层同心嵌套直角硬件环（由内向外带宽递减）：最内核 `#FFD43B` `900 GB/s NVSwitch Box` 严密锁入 `TP + SP / Intra-Node EP`；次内环 `#58C4DD` `Adjacent High-Speed Nodes` 挂载长文本 `CP`；中环 `#F25C3B` `Cross-Rack Leaf-Spine` 架设点对点 `PP`；最外环 `#2EC492` `Cluster-Wide Fabric` 包裹 `FSDP / ZeRO-1 DP` 横扫万卡！
    - **双语锚点**：由内向外嵌套映射 · Inner-to-Outer Nesting | 快网锁 TP/EP · NVLink Locks TP/EP | 慢网架 PP 与 DP · Cross-Rack PP & DP

64. **`compute_to_comm_roofline_derivation`**（Act 6.4 · `number`）
    - **视觉装置**：双区联动建立并行屋脊线方程：左区写出单层算术与传输时间比 `Ratio = T_compute / T_comm`；右区绘制对数坐标图（横轴 `Per-GPU Batch Tokens`，纵轴 `Utilization / MFU`），顶部横贯一道鲜明的 `#FFD43B` 亮金水平虚线 `T_compute = T_comm (Overlap Threshold = 1.0)`——线上方为 `#2EC492` `Compute-Bound (Comm Hidden)` 满载区，线下方为 `#E84C5C` `Comm-Bound Stall` 斜坡区。
    - **双语锚点**：计算通信时间比 · Compute-to-Comm Ratio | 越过阈值 1 完全隐藏 · Hide Comm Above 1.0 | 跌破屋脊停工等网 · Comm-Bound Below 1.0

65. **`fsdp_batch_shrink_crossover_curve`**（Act 6.5 · `reveal`）
    - **视觉装置**：在屋脊坐标图上动态绘制三条策略轨迹迎来核心高光：最右侧 `2,048 Tokens/Chip` 处，`#19B5FE` `Pure FSDP`（算术强度正比于 `b·S`）稳稳贴在顶部满载线；随着卡数激增、横轴向左滑入小批量区，`Pure FSDP` 陡然折断跌入红色通信受限深谷！此时叠加机内张量并行的 `#2EC492` `FSDP + TP` 与 `#FFD43B` `FSDP + TP + PP (3D)` 曲线依次向左上强势顶起，在小批量区依旧牢牢焊在满载屋脊线上！
    - **双语锚点**：两千词元纯 FSDP 满载 · 2K Tokens FSDP Sweet Spot | 批缩水坠入通信瓶颈 · Small-Batch FSDP Stall | 混入 TP/PP 左推高效界 · 3D Shifts Frontier Left

66. **`three_step_decision_tree_step1_fit_memory`**（Act 6.6 · `prose`）
    - **视觉装置**：0.4s 展开清晰锐利的垂直三步决策流（点亮首级 `#FFD43B` `Step 1: Fit 1 Replica in HBM`）：模型显存块先流入 `Intra-Node TP / EP ≤ 8 (NVLink)` 分流器；若仍超单机 `640 GB`，余量自动溢出至下一级 `Multi-Node PP / ZeRO-3` 分流器，直至右侧 `HBM Meter` 刚好落入 `#2EC492` 安全绿线内即刻停刀！
    - **双语锚点**：第一步先塞进显存 · Step 1: Fit in HBM | 优先用满机内八卡 TP/EP · Max Intra-Node NVLink | 超单机再加 PP · Add PP Until It Fits

67. **`three_step_decision_tree_step2_scale_dp`**（Act 6.7 · `prose`）
    - **视觉装置**：决策流向下点亮第二与第三级（首级压暗至 `0.25`）：`#2EC492` `Step 2: Scale Out Remaining GPUs with DP (ZeRO-1/2/FSDP)`——以 `8 TP × 16 PP = 128 GPUs` 单副本为例，右侧瞬间横向复制铺满 `128` 列数据并行阵列直抵 `16,384 GPUs`；底部 `#19B5FE` `Step 3: Gradient Accumulation (M)` 旋钮向右微调补足单步有效批大小。
    - **双语锚点**：第二步全砸数据并行 · Step 2: Maximize DP | 128 卡副本 × 128 路 DP | 第三步梯度累加兜底 · Step 3: Grad Accumulation

68. **`megatron_five_golden_rules_checklist`**（Act 6.8 · `prose`）
    - **视觉装置**：切入本幕唯一一次浅米白 `#F2F1EC` 工业实战规范切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标注 `NVIDIA Megatron-Core Guidelines`）：五条紧凑铁律逐行利落点亮对应几何符号——`1. Min MP, Max DP`、`2. TP / EP Within NVLink`、`3. Multi-Node → PP`、`4. MoE → Prefer EP over TP`、`5. Long Seq → Context Parallel (Ring)`。
    - **双语锚点**：最小模型并行最大数据并行 · Min MP, Max DP | 机内 NVLink 跨机 PP | MoE 选 EP 长文选 CP

69. **`recomputation_utilization_paradox_question`**（Act 6.9 · `question`）
    - **视觉装置**：0.4s 回到纯黑 `#000000` 画布构建反直觉算力天平：左侧 `80 GB HBM` 被 `#E84C5C` 巨型激活块塞至 `99%` 满，被迫锁死 `Microbatch = 1`，导致下方流水线布满气泡、`MFU = 30%`；右侧悬停一枚写着 `+33% Extra Forward FLOPs (Activation Recomputation)` 的紫色砝码与问号 `More FLOPs → Faster Wall-Clock Time?`。口播落音后启动 `180f`（`3.0s`）`#FFD43B` 金色思考圆弧。
    - **双语锚点**：显存塞满算力挨饿 · Full HBM, Low MFU | 白烧三成重算算力 · +33% Extra FLOPs | 越算反而越快？ · Faster Wall-Clock?

70. **`recomputation_to_batch_size_reveal`**（Act 6.10 · `reveal`）
    - **视觉装置**：按下重算开关演绎连锁正向雪崩：`80 GB HBM` 内的红色激活柱瞬间坍缩四分之三，腾出的大片显存当场转化为 `#19B5FE` `4× Larger Microbatches (b, M)`！下方流水线气泡 `(P − 1) / M` 立刻被挤压成细线，张量核心算力表冲破 `50%+ MFU`，最右端总吞吐柱 `#2EC492` `Net Tokens/sec` 大幅反超不重算基线！
    - **双语锚点**：重算腾出海量显存 · Recompute Frees HBM | 显存兑换大批大小 · Memory → Batch Size M | 压扁气泡净吞吐飙升 · Net Throughput Jump

71. **`looped_transformer_fsdp_qa_insight`**（Act 6.11 · `prose`）
    - **视觉装置**：课堂思辨小窗对比：左侧标准深层塔逐层 `Gather → Discard` 顺畅运转 `FSDP`；右侧 `Looped Transformer` 用一道 `#FFD43B` 环形回流箭头让激活反复穿过同一块紧凑 `#2EC492` 共享权重 `W_shared`——上方 `Discard` 开关亮起黄灯失效，但右侧静态参数柱 `Ψ` 大幅缩矮，唯留动态激活栈稳居舞台中央。
    - **双语锚点**：循环权重共享架构 · Looped Transformer | 打破用完即弃假设 · Breaks Gather-Discard | 参数锐减激活为王 · Compact Ψ, Heavy Activations

72. **`act6_bridge_to_frontier_case_studies`**（Act 6.12 · `prose`）
    - **视觉装置**：三步决策树收拢化作一枚黄金罗盘，下方依次亮起五座真实前沿工程档案坐标：`Megatron 1T`、`OLMo 7B`、`Gemma 2 (TPU)`、`Llama 3 405B`、`DeepSeek-V3`，推开终章第七幕大门。
    - **双语锚点**：理论罗盘就绪 · Playbook Ready | 五大真实战例开箱 · Frontier Blueprints | 终幕实战检验 · Act 7 Case Studies

---

## Act 7 · 前沿超大规模训练实录拆解：Llama 3 405B 与 DeepSeek-V3 终极复盘 · Anatomy of Frontier Runs

73. **`narayanan_megatron_1b_to_1t_sweep`**（Act 7.1 · `number`）
    - **视觉装置**：4s 第七幕章卡后，切入本幕唯一一次浅米白 `#F2F1EC` 经典文献实测表切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标注 `Narayanan et al., 2021`）：自上而下展示 `1.7B → 18B → 175B → 530B → 1000B (3,072 A100s)` 的 `(TP, PP, DP)` 演化——`TP` 列升至 `#19B5FE` `8` 后垂直锁死（旁附小折线标明 `TP = 16` 跨机暴跌），`PP` 列从 `1` 节节升至 `#F25C3B` `64`，`DP` 收尾为 `6`，最右列百分比算力利用率柱从头到尾稳居 `#2EC492` 高位水平线！
    - **双语锚点**：十亿至万亿实测表 · 1B → 1T Scaling Sweep | TP 满 8 即止步 · Hard Stop at TP = 8 | 3,072 卡利用率平直 · Flat High MFU

74. **`olmo_7b_pure_fsdp_and_yi_classic_3d`**（Act 7.2 · `number`）
    - **视觉装置**：0.4s 回到纯黑 `#000000` 开源双联展台：左台 `AI2 OLMo 7B (Dolma)` 亮起纯净极简的单色 `#2EC492` 矩阵 `[TP = 1, PP = 1, Pure FSDP]`，跨百卡流畅满速运行；右台 `01.AI Yi / DeepSeek-V1 (34B–67B Dense)` 则切换为标准三色嵌套块 `[TP + SP, PP, ZeRO-1 DP]`，清晰划定中小稠密与大稠密模型的工程分水岭。
    - **双语锚点**：OLMo 7B 纯 FSDP 跑通 · 7B Pure FSDP | Yi 与 DeepSeek-V1 | 经典三维配方 · ZeRO-1 + TP + PP

75. **`google_gemma2_tpu_zero_pipeline_proof`**（Act 7.3 · `number`）
    - **视觉装置**：展开谷歌 `Gemma 2` 在 `TPU 3D Torus` 环网上的并行切片图：四周环绕回连的 `#58C4DD` 亮青邻居链路上，`#19B5FE` `Wide TP + SP` 与外层 `#2EC492` `FSDP` 直接跨多芯片平铺，中间 `PP` 读数槽醒目亮出 `#FFD43B` `PP = 1 (Zero Pipeline!)`，首尾呼应第一幕 TPU 无单机八卡围墙的硬件红利！
    - **双语锚点**：谷歌 Gemma 2 实证 | 零流水线配置 · PP = 1 (No Pipeline) | 环网支撑跨芯宽 TP · Wide Torus TP + FSDP

76. **`llama3_405b_16384_h100_4d_anatomy`**（Act 7.4 · `reveal`）
    - **视觉装置**：全屏重磅展开 `Meta Llama 3 405B` 的 `16,384` 张 `H100` 四维嵌套解剖图（角标 `Dubey et al., 2024`）！由内向外四层锐利直角琉璃框逐级点亮乘积链：`#FFD43B` `TP = 8`（单机 NVSwitch）`×` `#58C4DD` `CP = 1` `×` `#F25C3B` `PP = 16`（跨柜流水线）`×` `#2EC492` `FSDP = 128`（最外层数据并行）`= 16,384 H100 GPUs`，每一维与物理带宽阶梯实现教科书级严丝合缝对齐！
    - **双语锚点**：Llama 3 405B (16,384 H100) | 8 × 1 × 16 × 128 四维阵列 | 教科书级带宽对齐 · Textbook 4D Hierarchy

77. **`llama3_405b_128k_context_phase_pivot`**（Act 7.5 · `number`）
    - **视觉装置**：在上一镜 `16,384` 卡总框纹丝不动的前提下执行丝滑阶段变阵动画：顶部阶段标尺从 `8K Main Pretraining` 滑入 `128K Long-Context Extension`；内圈休眠的 `#58C4DD` `CP` 框瞬间八倍扩张为 `CP = 8` 切碎暴涨的十六倍序列激活，同时最外圈 `#2EC492` `DP` 框同步八倍收拢为 `DP = 16`（`8 × 8 × 16 × 16 = 16,384`），零硬件搬迁平稳闯过长文本显存关！
    - **双语锚点**：128K 长文本扩展变阵 · 128K Phase Pivot | 上下文并行 1 → 8 · CP Scales 1 to 8 | 数据并行 128 → 16 · Iso-Cluster Trade

78. **`llama3_148_gpu_failures_fault_tolerance`**（Act 7.6 · `number`）
    - **视觉装置**：在 `16,384` 芯片晶格上快进回放 `54 Days` 真实运维时间轴：晶格各处接连闪现 `#E84C5C` 珊瑚红硬件断连火花，右侧故障累加器一路跳至惊心动魄的 `148 Unexpected GPU Failures (~3 / Day)`！紧接着外围 `#2EC492` `Async Checkpointing` 与 `#19B5FE` `Hot-Spare Node Swap` 自愈护盾迅速扫过红点将其秒级修复重连，彰显万卡容错基建的硬核分量。
    - **双语锚点**：五十四天 148 次坏卡 · 148 GPU Failures | 日均近三次硬中断 · ~3 Crashes/Day | 秒级快照与热备容错 · Fault-Tolerant Infra

79. **`deepseek_v3_throttled_h800_question`**（Act 7.7 · `question`）
    - **视觉装置**：画面切向极具戏剧反差的 `DeepSeek-V3 (671B Total · 37B Active)` 硬件约束台：仅 `2,048` 张 `H800`，机内带宽条被红色限幅锁死在腰斩的 `#E84C5C` `400 GB/s NVLink`；右侧配置栏赫然亮出反常规组合 `TP = 1 (No TP!)` 与横跨 `8` 台物理节点的 `#FFD43B` `EP = 64 (8-Node All-to-All!)`。底部悬停核心追问：慢速跨机全对全路由凭何不卡死？口播落音后启动 `180f`（`3.0s`）`#FFD43B` 金色思考圆弧。
    - **双语锚点**：2,048 张受限 H800 · Throttled 400 GB/s NVLink | 弃用 TP 直开跨八机 EP=64 · TP=1, 8-Node EP=64 | 如何消除跨网停顿？ · Zero-Stall Secret?

80. **`deepseek_v3_dualpipe_ep64_reveal`**（Act 7.8 · `reveal`）
    - **视觉装置**：放大揭晓 `DeepSeek-V3` 软硬协同终极杀招（角标 `DeepSeek-AI, 2024`）：左侧标明 `MLA + TP = 1` 彻底免除机内阻塞归约并保住饱满专家矩阵；右侧展开 `PP = 16 DualPipe` 双流精密咬合微距图——正向微批流 A 的 `#F25C3B` `8-Node EP=64 All-to-All (FP8 DeepEP)` 跨网传输块，严丝合缝地叠压在反向对向微批流 B 的 `#2EC492` `Attention & MLP Compute` 实心块正下方，计算流将跨机通信百分之百吞没隐藏！
    - **双语锚点**：TP=1 免除机内阻塞 · Zero TP Overhead | 十六级双向流水 DualPipe | 计算完美掩埋跨机 EP=64 · Compute Hides 8-Node All-to-All

81. **`megatron_bridge_moe_wild_recipes`**（Act 7.9 · `number`）
    - **视觉装置**：横排升起 `NVIDIA Megatron-Bridge` 三座最新开源 MoE 实战配方柱：左座 `Mixtral 8x22B` 标 `[EP = 8, PP = 4, Attn TP = 4]`（`#29ABCA` 经典单机 EP）；中座 `Nemotron 3 Super` 标 `[Wide EP + CP]`（`#58C4DD` 混合长文本）；右座阿里旗舰 `Qwen 3 MoE` 高亮 `[EP = 32, PP = 8, Attn TP = 2]`（`#FFD43B` 追随跨多机大专家潮流）！
    - **双语锚点**：Megatron-Bridge 实战库 | Mixtral EP=8 vs Qwen 3 EP=32 | 跨机大 EP 成新标配 · Multi-Node EP Trend

82. **`universal_frontier_convergence_laws`**（Act 7.10 · `prose`）
    - **视觉装置**：将 `OLMo 7B`、`Gemma 2`、`Llama 3 405B`、`Qwen 3` 与 `DeepSeek-V3` 五行配置汇聚成全景星图，三条贯穿全表的 `#FFD43B` 亮金铁律高光锁定：`1. Maximize DP Everywhere`、`2. GPU TP ≤ 8 Inside NVLink`、`3. MoE → Wide EP + Overlap`。
    - **双语锚点**：全行业三大铁律 · Three Universal Invariants | 尽最大可能扩 DP · Maximize DP | GPU 锁 TP≤8 专家走大 EP · TP≤8 & Wide EP

83. **`unit2_systems_bandwidth_continuum`**（Act 7.11 · `prose`）
    - **视觉装置**：镜头拉远竖起恢弘的四级存储与网络带宽金字塔（收官第二单元 `L05–L08`）：塔尖 `#FFD43B` `20 TB/s On-Chip SRAM (L05–L06 Tiling & FlashAttention)` → 次层 `#58C4DD` `3.35 TB/s HBM` → 三层 `#19B5FE` `900 GB/s Intra-Node NVLink (TP + SP)` → 塔基 `#2EC492` `50–100 GB/s Inter-Node Fabric (PP · FSDP · DualPipe)`，四道异步重叠光环同频脉动，将跨越四百倍带宽落差的数据搬运彻底藏于张量核心算力之下！
    - **双语锚点**：第二单元系统篇收官 · Pillar II Complete | 四级带宽连续金字塔 · 400× Bandwidth Pyramid | 算力掩盖搬运大一统 · Hide Movement Behind Math

84. **`closing_handoff_to_l09_scaling_laws`**（Act 7.12 · `prose`）
    - **视觉装置**：四级带宽金字塔化作一台满载运转的 `#2EC492` 万卡超算核心嵌入 CS336 课程地图第二支柱 `Pillar II · Systems`；右侧第三座立柱 `Pillar III · Scaling Laws (L09)` 随即亮起 `#FFD43B` 亮金双变量等算力权衡天平 `Fixed FLOPs C ≈ 6 N D : Model Size N ↔ Tokens D ?`。旁白落音后背景轻柔退暗，中央浮现 `#FFD43B` 宋体主标题 `千卡集群实战兵法：ZeRO 算术、3D 并行与前沿大模型拆解` 与 `#FFFFFF` 纯白副标 `CS336 · L08`，以 `1.00 → 1.03` 极轻推镜沉静定格 `2.0s` 后收黑。
    - **双语锚点**：万卡满载就绪 · Lossless Supercluster | 固定预算如何分配参数与词元？ · N vs D Trade-Off | 下一讲 · L09 Scaling Laws
