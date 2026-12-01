# 分镜 · L02 完整原课 44 分钟正片版（矩阵开跑前：PyTorch、einops 与资源账本）

> **体量与风格**：7 幕 · 84 镜 · 约 44 分钟完整 3Blue1Brown 深度正片。严格遵守 `VISUAL_CONSTITUTION_v2.md` 与 `src/theme/palette.ts`（纯黑底 `#000000` + 16+1 标准 3B1B 色板），**英文原声 (`Orus`) + 纯中文字幕 + 画面关键术语中英对照**。全程零 3D 立方体、零圆角卡片、零胶囊徽章、零汉字描边动画，相邻镜号连续复用演化几何装置。

---

## Act 1 · 餐巾纸算账哲学：Marin 实证与两道封底大题 · Napkin Math: Marin Validation & Two Frontier Riddles

1. **`marin_live_forecast_hit`**（Act 1.1 · `number`）
   - **视觉装置**：纯黑 #000000 画布中央展开占安全区 76% 宽度的双对数坐标台（#666666 锐利轴线，横轴算力 FLOPs，纵轴验证损失 L）。左半区依次绘出四簇亮青 #58C4DD 与深蓝 #29ABCA 等算力散点抛物线，各谷底连成一条锐利亮金 #FFD43B 幂律延长虚线；随着实测轨迹向右推进，斯坦福 Marin 终点实心圆点精准落进 #2EC492 翠绿虚线误差准星 ΔL ≤ 0.05 内，右端虚线继续延伸标出 GPT-5 外推刻度。
   - **双语锚点**：等算力曲线 · IsoFLOP Curves | 预注册误差 · ΔL ≤ 0.05 | 斯坦福 Marin · Live Forecast

2. **`why_systems_before_transformers`**（Act 1.2 · `prose`）
   - **视觉装置**：复用上一镜坐标台向右推镜，左侧原始网页文本流以 #666666 压暗至 opacity: 0.18 退居背景，右侧升起两座高饱和 A 类实心预算标尺柱（fillOpacity: 0.86，1.5px #FFFFFF 锐边）：左柱 #FFD43B 亮金标定 Compute (FLOPs)，右柱 #19B5FE 青蓝标定 Memory (HBM GB)，顶部横跨效率方程 Efficiency = Capability / (FLOPs · Bytes)。
   - **双语锚点**：有限预算 · Finite Resources | 算力与显存 · FLOPs & HBM | 计算效率 · Training Efficiency

3. **`riddle_one_setup_70b_15t`**（Act 1.3 · `number`）
   - **视觉装置**：0.4s 清空画布切入双栏「餐巾纸账本」实验台，左栏率先点亮（右栏保持 opacity: 0.16 待命）：顶部三枚直角通透琉璃输入块（fillOpacity: 0.35，2px 描边，#FFFFFF 等宽字）并排悬停——70B Params（#19B5FE）、15T Tokens（#2EC492）、1,024 × H100（#FFD43B），下方拉出一条待填分子分母的长分数线与闪烁的 ? Days 计时槽。
   - **双语锚点**：餐巾纸算账 · Napkin Math | 70B × 15T Tokens | 1,024 × H100 Cluster

4. **`riddle_one_flops_and_spec_trap`**（Act 1.4 · `number`）
   - **视觉装置**：延续左栏分数线装置，上方三枚输入块向分子汇聚跳出 6 × 70×10⁹ × 15×10¹² = 6.30 × 10²⁴ FLOPs（#FFD43B 高亮）。右下切入全幕唯一一次浅米白 #F2F1EC 真实文献切面（1px #C8C6BE 细框，右下角 18px 宋体标注 NVIDIA H100 Datasheet）：放大 BF16 1,979 TFLOP/s 旁的星号细字 With 2:4 Sparsity，一道珊瑚红 #E84C5C 斜线将其对折切半，输出真实稠密峰值 989.5 TFLOP/s。
   - **双语锚点**：总工作量 · 6.30 × 10²⁴ FLOPs | 稀疏脚注陷阱 · 2:4 Sparsity Trap | 稠密峰值 · 989.5 TFLOP/s

5. **`riddle_one_mfu_144_days`**（Act 1.5 · `number`）
   - **视觉装置**：文献切面退场回归纯黑账本左栏，分母填入 1,024 × 989.5 TFLOP/s × 0.5 (MFU) × 86,400 s/day，底部一条 A 类实心日吞吐进度条（#2EC492，fillOpacity: 0.85）锁定 4.38 × 10²² FLOPs/day。分子与分母相消后，右侧定格高饱和亮金 #FFD43B 读数 143.9 Days ≈ 144 Days，下方五格扁平月历条逐格填满将近五个月跨度。
   - **双语锚点**：模型算力利用率 · MFU = 0.5 | 日吞吐 · 4.38 × 10²² FLOPs/d | 144 天 · ~5 Months

6. **`riddle_two_setup_8x_h100`**（Act 1.6 · `number`）
   - **视觉装置**：聚光灯平滑切至双栏账本右栏（左栏压暗至 opacity: 0.18）：上方整齐横排 8 块直角扁平 #29ABCA 琉璃显存槽，每块标 80 GB HBM，底部合拢出总容量横梁 640 GB Total HBM（#58C4DD 高亮）。下方浮现 AdamW 优化器框与待求解的最大参数上限符号 P_max = ?。
   - **双语锚点**：单机八卡 · 8 × 80 GB HBM | 显存总池 · 640 GB Capacity | 最大可训规模 · Max Params?

7. **`riddle_two_12b_vs_16b_ceiling`**（Act 1.7 · `number`）
   - **视觉装置**：沿用右栏 640 GB 容量池，下方展开上下两条 A 类实心字节拼接尺（fillOpacity: 0.88，1px #FFFFFF 分隔）：上尺拼出 2B Param（#19B5FE）+ 2B Grad（#2EC492）+ 4B m（#B87BFF）+ 4B v（#DF5296）= 12 B/param，推出 640 GB / 12B = 53.3B；下尺额外并入一块亮金 #FFD43B 4B FP32 Master Copy 凑成 16 B/param（或全 FP32 4+4+4+4），上限压缩至 40B（角标 Rajbhandari et al., 2019）。
   - **双语锚点**：12 字节账单 · 53.3B Params | 主权重副本 · +4B Master Copy | 16 字节上限 · 40B Params

8. **`riddle_two_activation_cliff`**（Act 1.8 · `prose`）
   - **视觉装置**：在右栏 53.3B 静态显存水位线上方，突然随 Batch × Seq 滑块向右拉动，涌入一整层剧烈膨胀的深橙 #F25C3B 实心动态块 Activations O(B · S · D · L)，瞬间顶穿 640 GB 白色封顶线并触发珊瑚红 #E84C5C OOM 溢出警示框，直观划清静态参数状态与动态序列激活的边界。
   - **双语锚点**：静态状态 · Static 12–16B/Param | 动态激活悬崖 · Dynamic Activations | 显存溢出 · OOM Cliff

9. **`act1_three_mysteries_q`**（Act 1.9 · `question`）
   - **视觉装置**：镜头拉远同时框纳左右两栏餐巾纸账本，三处核心神秘项同步亮起 #FFD43B 金色虚线追光框（其余背景项压暗至 opacity: 0.16）：左上系数 6 N D、左下折半损耗 MFU = 0.5、右侧膨胀账单 12–16 B/param。伴随提问尾音落下，画布底部中央浮现高可见度 #FFD43B 金色圆弧思考计时器，静默留白后直切 5 秒全局总片头。
   - **双语锚点**：为何是 6ND · Why Factor 6? | 为何占 12–16B · Why 12–16 Bytes? | 为何仅 50% MFU · Why Half Speed?

10. **`mechanics_mindset_intuitions_l02`**（Act 1.10 · `reveal`）
   - **视觉装置**：总片头结束后直入正文，纯黑 #000000 画布升起三座横向递进的锐利直角琉璃结构台（fillOpacity: 0.36，2px 描边）：左台 Mechanics（#19B5FE 青蓝，内嵌张量步长微缩探针）、中台 Mindset（#FFD43B 亮金，内嵌逐行代码字节与 FLOPs 计数器）、右台 Intuitions（#2EC492 翠绿，内嵌屋顶线微缩折线），顶部标注 100% Scale-Transferable，右上角弱化置灰 Lecture 3 Architecture 待解锁框。
   - **双语锚点**：底层机制 · Tensor Mechanics | 算账本能 · Accounting Mindset | 资源直觉 · Systems Intuitions

11. **`executable_lecture_philosophy`**（Act 1.11 · `prose`）
   - **视觉装置**：连续推镜进入中台代码探针，展开占宽 74% 的直角通透琉璃可执行代码窗 lecture_02.py（fillOpacity: 0.34，2px #29ABCA 描边，薄等宽 #FFFFFF 真实源码）：左侧实时滚动 assert get_memory_usage(x) == 128 与 @inspect total_flops 探针行，右侧同步跳出翠绿 #2EC492 断言通过脉冲与精确数值回显。
   - **双语锚点**：可执行代码课 · Executable Lecture | 实时断言 · Live Assertions | 探针核验 · @inspect Probes

12. **`bottom_up_seven_act_roadmap`**（Act 1.12 · `prose`）
   - **视觉装置**：代码窗向底端收拢化作第一级基座，自下而上生长出六层扁平锐利几何阶梯塔（占安全区高度 70%，无圆角无编号徽章）：FP32→NVFP4 Bits（#19B5FE）→ Storage & Strides（#58C4DD）→ jaxtyping & einops（#2EC492）→ FLOPs & Roofline（#FFD43B）→ Autograd & 6ND（#F25C3B）→ AdamW & Memory Surgery（#B87BFF），镜头随即下推聚焦底层第一阶。
   - **双语锚点**：自底向上 · Bottom-Up Stack | 比特至屋顶线 · Bits to Roofline | 显存手术 · Memory Surgery

---

## Act 2 · 浮点表示与低精度演化：从 FP32 到 NVFP4 · Floating-Point Physics: FP32 to NVFP4

13. **`everything_is_a_tensor`**（Act 2.1 · `prose`）
   - **视觉装置**：Act 2 四秒章卡过后，纯黑 #000000 画布铺开 6 行 DeepSeek-V3.2 真实权重张量登记表（通透琉璃行，fillOpacity: 0.34，薄等宽纯白字呈现 model.layers.0.self_attn.q_a_proj.weight | [1536, 7168] | BF16 等真实条目）：聚光高亮第 1 与第 4 行，其余压暗至 opacity: 0.18，右侧汇入五枚扁平标签 Params · Grads · Opt States · Data · Activations。
   - **双语锚点**：万物皆张量 · Everything Is a Tensor | 形状与精度 · Shape & Precision | DeepSeek-V3.2 权重表 · Weight Ledger

14. **`creating_and_initializing_tensors`**（Act 2.2 · `prose`）
   - **视觉装置**：0.4s 切换至双轨内存分配对比台：上轨 Naive Init 先对 4 × 8 网格刷满青色 #19B5FE 零值再二次覆盖写入随机数，带宽计跳两次（珊瑚红 #E84C5C 警示）；下轨高亮课堂代码 torch.empty(4, 8) 空框直拨裸地址，紧接 nn.init.trunc_normal_(x, a=-2, b=2) 单次写入翠绿 #2EC492 截断钟形样本。
   - **双语锚点**：裸内存直拨 · torch.empty | 原地截断正态 · trunc_normal_ | 省除写零带宽 · Zero-Fill Saved

15. **`byte_calculus_128b_to_gpt3_ffn`**（Act 2.3 · `number`）
   - **视觉装置**：左区渲染微缩 4 × 8 单精度网格，顶部点亮公式 numel × element_size = 32 × 4B = 128 Bytes（#58C4DD）；右区按面积比例骤然拉出一块巨型高饱和深橙 #F25C3B 实心矩形 (12,288 × 4) × 12,288（1.5px #FFFFFF 锐边），内部跳出精确字节读数 2,415,919,104 B = 2,304 MiB ≈ 2.3 GB（标 GPT-3 Single FFN Matrix）。
   - **双语锚点**：字节公式 · numel × element_size | 4×8 FP32 = 128 B | GPT-3 单块前馈权重 · 2.3 GB

16. **`scientific_computing_vs_dl_sloppiness`**（Act 2.4 · `prose`）
   - **视觉装置**：画布沿中央位宽标尺（64-bit ↔ 4-bit）左右分流：右侧科学计算轨道向 FP64（8B，#666666 压暗至 0.20）攀升；左侧深度学习轨道向 16 / 8 / 4-bit（#2EC492 与 #FFD43B 高亮）一路下探，下方同步联动两根收益柱——HBM 容量折半缩减与 Tensor Core 吞吐翻倍跃升。
   - **双语锚点**：逆向降维 · Pushing Precision Down | 双重红利 · Less HBM & Faster Math | 随机噪声容忍 · Stochastic Tolerance

17. **`ieee754_fp32_anatomy`**（Act 2.5 · `number`）
   - **视觉装置**：画布上半部横向铺开占宽 78% 的 32 格 A 类实心比特位带（fillOpacity: 0.88，1px #FFFFFF 分隔）：第 1 格纯白 Sign (1)，接 8 格亮金 #FFD43B Exponent (8)，再接 23 格青蓝 #19B5FE Mantissa (23)。下方双区联动一条对数实数轴：金色指数滑块决定 [10⁻³⁸, 3.4×10³⁸] 跨度窗口，青色尾数细分刻度决定窗口内相邻实数间距。
   - **双语锚点**：单精度解剖 · IEEE-754 FP32 (1+8+23) | 动态范围 · Dynamic Range (Exp) | 数值分辨率 · Resolution (Mantissa)

18. **`fp16_dynamic_range_cliff`**（Act 2.6 · `number`）
   - **视觉装置**：在 FP32 条带正下方并列升起 16 格 FP16 实心比特带：1 白 Sign + 5 橙 #F25C3B Exponent + 10 青 #58C4DD Mantissa。右侧对数数轴窗口瞬间剧烈收窄至上限 65,504；当一枚标着 torch.tensor([1e-8], dtype=float16) 的探测脉冲落入数轴左端时，当场跌穿指数悬崖归零为珊瑚红 #E84C5C 0.0 (Underflow!) 并闪烁 NaN 警报。
   - **双语锚点**：半精度陷阱 · FP16 (1+5+10) | 指数缩水 · 5-Bit Exponent | 下溢归零 · 1e-8 → 0.0

19. **`precision_dilemma_q`**（Act 2.7 · `question`）
   - **视觉装置**：保留上下两条比特带形成鲜明张力：上方 FP32 挂着沉重的 4 Bytes / Slow Tensor Core 琥珀锁，下方 FP16 闪着 0.0 Underflow / 65,504 Overflow 珊瑚红裂纹；中间悬停一条空白待填的 16-bit (2 Bytes) 虚线槽与金色问号，底部中央亮起 #FFD43B 金色圆弧进度计时器进入思考留白。
   - **双语锚点**：两字节硬约束 · 16-Bit Budget | 防下溢崩盘 · Stop Underflow | 比特重分配 · Bit Reallocation?

20. **`google_brain_bf16_bargain`**（Act 2.8 · `reveal`）
   - **视觉装置**：空白 16 格槽瞬间点亮揭晓：FP16 尾数区最左侧 3 枚青色比特格现场变色为亮金 #FFD43B 并左移汇入指数区，铸成 Google Brain BF16 (1 + 8 + 7)！上下两条亮金虚线将 FP32 与 BF16 的 8 位指数区严丝合缝垂直对齐，刚才坠崖的 1e-8 探针在 BF16 数轴上稳稳亮起翠绿 #2EC492 != 0（角标 Google Brain, 2018）。
   - **双语锚点**：大脑浮点 · BF16 (1+8+7) | 同宽动态范围 · Full FP32 Range | 以精度换范围 · Range Over Resolution

21. **`fp8_dual_formats_e4m3_e5m2`**（Act 2.9 · `number`）
   - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 文献规格切面（1px #C8C6BE 细框，右下角 18px 宋体标注 Micikevicius et al., 2022）：并排对比 8 比特双生格式——上排 E4M3（1+4+3，青蓝高亮范围 [-448, 448]，服务 Forward Weights & Activations），下排 E5M2（1+5+2，亮金高亮范围 [-57,344, 57,344]，服务 Backward Gradients），右侧挂载 Per-Tensor Scaling 乘子框。
   - **双语锚点**：双生八位浮点 · FP8 E4M3 vs E5M2 | 正负 448 vs 正负 57,344 | Transformer Engine · Scaling Factor

22. **`nvfp4_microscaling_nemotron`**（Act 2.10 · `number`）
   - **视觉装置**：0.4s 回归纯黑 #000000 画布，中央实数轴上整齐点亮 NVFP4 仅有的 16 枚发光离散点（全落在 [-6, +6] 之间：0, ±0.5, ±1, ±1.5, ±2, ±3, ±4, ±6）。随即镜头拉远，将 64 个权重切为 4 组扁平微块，每块顶部挂载紫色 #B87BFF Microscale 缩放因子滑块，联动整块 4 位刻度上下浮动覆盖宽广范围，右上角标 Nemotron-3 Super (FP4 Pretrained)。
   - **双语锚点**：四位极限 · NVFP4 ([-6, +6]) | 分块微缩放 · Block Microscaling | Nemotron-3 Super · FP4 Pretraining

23. **`one_bit_quantization_vs_pretraining`**（Act 2.11 · `prose`）
   - **视觉装置**：画布左右一分为二回应课堂 1-bit 追问：左半区 Post-Training Quantization 展示已收敛的翠绿 #2EC492 BF16 权重矩阵经离线压缩映射为紧凑 ±1 二值推理网格（标 Inference Serving ✓）；右半区 From-Scratch 1-Bit Pretraining 在随机初始化起点上剧烈震荡发散，盖上珊瑚红 #E84C5C Unsolved at Frontier 印记。
   - **双语锚点**：训后推理量化 · Post-Training 1-Bit | 从零预训练 · From-Scratch Training | 推理与训练鸿沟 · Serving vs Training

24. **`dtype_partition_rule_preview`**（Act 2.12 · `prose`）
   - **视觉装置**：搭建横跨安全区 78% 宽度的 torch.amp 自动混合精度分流总图：左侧高速快车道（#19B5FE 青蓝与 #2EC492 翠绿）承载 BF16 / FP8 的 MatMul、Forward Activations 与 Gradients；右侧高精度护城河（#FFD43B 亮金，2px 描边）牢牢保护 FP32 的 Softmax exp()、RMSNorm Variance 与 Optimizer States。
   - **双语锚点**：自动混合精度 · torch.amp.autocast | 低精度矩阵快道 · BF16 / FP8 MatMul | 单精度安全锚点 · FP32 Reductions & States

---

## Act 3 · 张量底层解剖：存储、步长、零拷贝视图与设备拓扑 · Under the Hood of Tensors: Storage, Strides & Devices

25. **`logical_grid_vs_flat_storage`**（Act 3.1 · `prose`）
   - **视觉装置**：Act 3 四秒章卡过后，纯黑 #000000 画布上下双层解剖 PyTorch 张量：上层悬浮 2D 与 3D 通透琉璃逻辑网格，左侧停靠一枚精巧元数据头框（shape, dtype, device, offset, stride，#58C4DD 描边）；一条亮金 #FFD43B data_ptr() 指针垂直射向下层贯穿全屏的 1D 连续物理字节带 untyped_storage()（A 类 #29ABCA 实心格）。
   - **双语锚点**：逻辑多维网格 · Logical ND Grid | 一维平坦存储 · 1D untyped_storage | 首地址指针 · data_ptr()

26. **`exact_stride_arithmetic_4x4`**（Act 3.2 · `number`）
   - **视觉装置**：复用上下双层装置，上层展开填满 0..15 的 4 × 4 矩阵，下层同步排列 0..15 一维连续槽。定位目标格 (r=1, c=2) 时，上方净空通道跃出两条彩色步长弧线：亮金 #FFD43B 弧先跨 1 × stride(0)=4 格落至下标 4，翠绿 #2EC492 弧再跨 2 × stride(1)=1 格精准点亮平坦槽位 6（同步浮现 1×4 + 2×1 = 6）。
   - **双语锚点**：步长寻址公式 · r·stride(0) + c·stride(1) | 行跨 4 列跨 1 · Strides (4, 1) | 平坦偏移 · Index = 6

27. **`zero_copy_views_slicing_transpose`**（Act 3.3 · `number`）
   - **视觉装置**：上层左侧放原矩阵 x (2×3, strides=(3,1))，右侧扇出四枚零拷贝视图琉璃框：x[0]、x[:, 1] (stride=3)、x.view(3, 2) (strides=(2,1)) 与 x.transpose(1, 0) (strides=(1,3))。四道青色 #19B5FE 指针束全部收束汇聚到下层同一条 6 元素物理内存带上，旁亮翠绿 #2EC492 断言 same_storage == True · 0 Bytes Copied。
   - **双语锚点**：零拷贝视图 · Zero-Copy Views | 元数据翻转 · Stride (3,1) → (1,3) | 共享底层存储 · same_storage == True

28. **`shared_storage_mutation_side_effect`**（Act 3.4 · `number`）
   - **视觉装置**：保持共享存储装置，一道亮金 #FFD43B 写入脉冲刺入原张量左上角执行 x[0][0] = 100：下层平坦存储第 0 号物理槽瞬间由 1 翻转为高饱和亮金 100，紧接着电流沿所有共享指针反向回传，右侧转置视图 y[0][0] 与切片视图第 0 格在零毫秒内同步跳变为 100！
   - **双语锚点**：原地修改穿透 · In-Place Mutation | x[0][0] = 100 → y[0][0] == 100 | 指针别名效应 · Storage Aliasing

29. **`transpose_view_runtime_error_q`**（Act 3.5 · `question`）
   - **视觉装置**：聚焦 y = x.transpose(1, 0)（形状 3×2，步长 (1, 3)）：先显示单独调用 view 与 transpose 双双亮绿灯，随后在链式代码 x.transpose(1, 0).view(2, 3) 落下的瞬间，管道接口迸出珊瑚红 #E84C5C RuntimeError 阻断框（view size is not compatible with size and stride），底部亮起 #FFD43B 金色圆弧思考计时器。
   - **双语锚点**：链式调用报错 · transpose().view() Crash | 步长不兼容 · Incompatible Stride | 为何拒绝重塑 · Why RuntimeError?

30. **`non_contiguous_memory_and_contiguous_copy`**（Act 3.6 · `reveal`）
   - **视觉装置**：揭晓瞬间，一条珊瑚红 #E84C5C 折线沿 y 的逻辑行序在下层一维带上来回折返跳跃：0 → 3 → 1 → 4 → 2 → 5，点亮 y.is_contiguous() == False！随后调用 .contiguous()，下层正下方轰然新辟出第二条独立深橙 #F25C3B 6 格连续物理内存带 [1, 4, 2, 5, 3, 6]（标 same_storage == False，+HBM +Bandwidth），顺利接通 .view(2, 3)。
   - **双语锚点**：非连续跳跃访存 · Non-Contiguous Zigzag | 新辟物理拷贝 · .contiguous() Copy | 显存与带宽代价 · +Memory +Bandwidth

31. **`elementwise_ops_rsqrt_and_allocations`**（Act 3.7 · `number`）
   - **视觉装置**：0.4s 切换至算子分配实验台：输入向量 x = [1, 4, 9]（#19B5FE）并行流经三座逐元素算子闸门，在右侧各自新开辟出三块独立 HBM 输出槽——pow(2) → [1, 16, 81]、sqrt() → [1, 2, 3]，以及高亮亮金 #FFD43B 的 rsqrt() → [1, 1/2, 1/3]（下方配 #B0B8C4 单行注记：RMSNorm 倒数平方根核心原语）。
   - **双语锚点**：逐元素新分配 · Out-of-Place Allocation | 倒数平方根 · x.rsqrt() | RMSNorm 核心指令 · 1 / √x

32. **`triu_causal_attention_mask`**（Act 3.8 · `prose`）
   - **视觉装置**：左区渲染 3 × 3 全 1 矩阵经 .triu() 切刀扫过，左下三角三格瞬间归零压暗至 opacity: 0.16，右上三角保留翠绿 #2EC492 实心 1；右区同步映射词元序列 [t₀, t₁, t₂] 的自注意力流向网格 M[i, j]，清晰拦断未来词元 t₂ 流向过去位置 t₀ 的非法红色虚线。
   - **双语锚点**：上三角提取 · torch.triu() | 因果注意力掩码 · Causal Attention Mask | 阻断未来泄露 · Block Future Tokens

33. **`batched_matmul_bread_and_butter`**（Act 3.9 · `number`）
   - **视觉装置**：左半区展示二维基准 (16 × 32) @ (32 × 2) → (16 × 2)，亮金高亮内维 32 收缩消融；右半区展开四维批量张量 x (4, 8, 16, 32) 乘权重 w (32, 2)，紫色 #B87BFF 前导维度框 (4 × 8) 自动广播并行扫过全部 32 个子切片，整洁输出 (4, 8, 16, 2)。
   - **双语锚点**：矩阵乘主力 · @ Operator | 内维缩并 · Inner Axis 32 | 前导维自动批处理 · Batched Broadcast

34. **`cpu_dram_vs_gpu_hbm_topology`**（Act 3.10 · `number`）
   - **视觉装置**：0.4s 切入主机与显卡双域拓扑图：左侧浅青琉璃框 CPU DRAM 停放默认创建的 torch.zeros(32, 32)（标 device='cpu'），中间横亘细窄 PCIe 总线桥，右侧宽阔深蓝 #29ABCA 框 GPU HBM (cuda:0) 直接点亮原生分配 torch.zeros(32, 32, device='cuda:0')，右下显存表精确跳增 +8,192 Bytes。
   - **双语锚点**：默认落主存 · Default CPU DRAM | 原生显存直建 · device='cuda:0' | 精确显存增量 · +8,192 Bytes

35. **`pageable_vs_pinned_host_memory`**（Act 3.11 · `prose`）
   - **视觉装置**：放大左侧 CPU DRAM 至 PCIe 入口，上下双通道对比底层传输：上通道标准 Pageable Memory 页块旁画着虚线磁盘换页箭头，GPU DMA 引擎被红闸拦在门外，迫使数据先在 CPU 内多绕一道珊瑚红 #E84C5C 临时 Staging Buffer 拷贝弯路，传输耗时条明显拉长。
   - **双语锚点**：可分页内存 · Pageable Host RAM | 临时中转拷贝 · Extra Staging Copy | DMA 寻址限制 · Physical Lock Needed

36. **`pin_memory_async_dma_overlap`**（Act 3.12 · `prose`）
   - **视觉装置**：紧接点亮下通道最优流水线：CPU 批次先扣上亮金 #FFD43B 锁扣 x.pin_memory()，DMA 引擎直连物理页经 non_blocking=True 驶入 PCIe。右侧同步展开双行重叠甘特时序条——上行蓝色 CPU Fetch + DMA Batch t+1 与下行翠绿 #2EC492 GPU Compute Batch t 严丝合缝并行重叠，消除空等气泡！
   - **双语锚点**：锁页物理内存 · pin_memory() | 异步非阻塞拷贝 · non_blocking=True | 双端流水重叠 · CPU–GPU Overlap

---

## Act 4 · 告别维度灾难：`jaxtyping` 与 `einops` 张量代数 · Readable Tensor Algebra: jaxtyping & einops

37. **`positional_axis_bug_magnet`**（Act 4.1 · `prose`）
   - **视觉装置**：Act 4 四秒章卡过后，纯黑 #000000 画布中央展示传统代码 z = x @ y.transpose(-2, -1) 与 .view(B, S, H, D).transpose(1, 2)：数字 -2, -1, 1, 2 上方盘旋交错的珊瑚红 #E84C5C 问号箭头。当演示 B = 8 与 H = 8 恰巧同宽时，错位转置代码静默亮起虚假绿灯，内部彩色样本行却已彻底串味混杂！
   - **双语锚点**：匿名下标迷宫 · Magic Axis Indices | 同宽静默串味 · Silent Shape Bug | 调试黑洞 · Transpose Confusion

38. **`jaxtyping_shape_documentation`**（Act 4.2 · `prose`）
   - **视觉装置**：将灰暗行尾注释 # batch seq heads hidden 划除，升级为醒目的直角琉璃类型签名框 Float[torch.Tensor, 'batch seq heads hidden']（#19B5FE 2px 描边，四个轴名分别着紫 #B87BFF、青 #19B5FE、金 #FFD43B、绿 #2EC492 四色对应下方四维张量条），右侧小标牌注明 Static Docs · 0 Runtime Overhead。
   - **双语锚点**：命名维度签名 · jaxtyping Annotations | 自解释形状 · Named Axis Docs | 零运行时开销 · Zero Overhead

39. **`einstein_1916_to_einops_philosophy`**（Act 4.3 · `prose`）
   - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 文献历史切面（1px #C8C6BE 细框，右下角 18px 宋体标注 Einstein, 1916 / Rogozhnikov, 2022）：左侧微缩呈现爱因斯坦上下指标求和记号 cᵢₖ = aᵢⱼ bⱼₖ，右侧平滑演化为现代 einops 箭头表达式 'i j, j k -> i k'，直观展现“声明名字即运算”的代数跃迁。
   - **双语锚点**：爱因斯坦求和 · Einstein Summation (1916) | 声明式张量代数 · Declarative Algebra | 名字驱动计算 · Names Drive Ops

40. **`einsum_2d_contraction_mechanics`**（Act 4.4 · `number`）
   - **视觉装置**：0.4s 回归纯黑双区联动台：上方代码框 einsum(x, y, 'seq1 hidden, hidden seq2 -> seq1 seq2')；下方左置 X (3×4, 青×金) 与 Y (4×3, 金×绿)。两条亮金 #FFD43B hidden 轴自动磁吸对齐、逐项相乘并向内坍缩求和消隐，直接拼出右下 3×3 青绿输出矩阵 seq1 × seq2。
   - **双语锚点**：广义矩阵乘 · einops.einsum | 省略轴自动求和 · Omitted Axis Summed | 3×4 × 4×3 → 3×3

41. **`einsum_batched_no_transpose`**（Act 4.5 · `reveal`）
   - **视觉装置**：将下方两块张量同时升为三维 (2, 3, 4)，外挂紫色 #B87BFF batch 层：上方旧写法 y.transpose(-2, -1) 以亮金虚线框抽离消隐，新写法亮起 'batch seq1 hidden, batch seq2 hidden -> batch seq1 seq2'！两块张量末尾的金色 hidden 轴无需任何手工翻转便自动配对缩并，吐出 (2, 3, 3) 批量内积阵。
   - **双语锚点**：告别手工转置 · Zero Manual Transpose | 同名轴自动配对 · Named Contraction | batch seq1 seq2 (2×3×3)

42. **`einsum_ellipsis_rank_agnostic`**（Act 4.6 · `prose`）
   - **视觉装置**：上方表达式中的紫色 batch 前缀折叠浓缩为三枚发光纯白圆点 '...'（'... seq1 hidden, ... seq2 hidden -> ... seq1 seq2'）；下方左侧依次滑入 2D (S, D)、3D (B, S, D) 与 4D (B, H, S, D) 三种不同阶数的张量束，无需改动半个字符便全部顺畅穿过同一条翠绿 #2EC492 算子通道。
   - **双语锚点**：省略号广播 · Ellipsis (...) Broadcast | 任意前导批次 · Arbitrary Leading Axes | 阶数无关模块 · Rank-Agnostic Layer

43. **`einops_reduce_named_aggregations`**（Act 4.7 · `prose`）
   - **视觉装置**：单张量归约舞台：三维张量 (batch, seq, hidden) 穿过 reduce(x, '... hidden -> ...', op) 闸门，亮金 #FFD43B hidden 轴沿箭尾平滑压扁消融为 (batch, seq) 切片；右侧四枚高饱和模式标牌依次点亮切换——'sum'（#19B5FE）、'mean'（#2EC492）、'max'（#FFD43B）、'min'（#B87BFF）。
   - **双语锚点**：显式命名归约 · einops.reduce | 消除 dim=-1 歧义 · Named Axis Drop | sum · mean · max · min

44. **`einops_rearrange_unpacking_heads`**（Act 4.8 · `number`）
   - **视觉装置**：展开多头自注意力拆轴流水线前半程：输入张量 x (2, 3, 8) 末维是一条宽 8 格的亮青 #58C4DD 融合带 total_hidden。伴随代码 rearrange(x, '... (heads hidden1) -> ... heads hidden1', heads=2) 触发，精准切刀从第 4 格中间劈开，将其拆解为上下并排的 2 条长 4 独立头轨道 (2, 3, 2, 4)！
   - **双语锚点**：多头维度拆解 · einops.rearrange | 圆括号乘积分解 · (heads hidden1) | (2, 3, 8) → (2, 3, 2, 4)

45. **`einops_rearrange_transform_and_repack`**（Act 4.9 · `number`）
   - **视觉装置**：紧接上一镜流水线后半程：拆开的 2 条 4 维头轨道各自独立穿过紫色 #B87BFF 权重阵 w (4×4) 完成 einsum 线性投影，生成新的 (2, 3, 2, 4)；随后右侧反置圆括号 '... heads hidden2 -> ... (heads hidden2)'，两条头轨道首尾无缝焊接合回宽 8 格的翠绿 #2EC492 输出带 (2, 3, 8)。
   - **双语锚点**：逐头独立投影 · Per-Head einsum | 圆括号反向合并 · Repack (heads hidden2) | 多头注意力骨架 · MHA Core Pipeline

46. **`parentheses_order_and_overhead_q`**（Act 4.10 · `question`）
   - **视觉装置**：画面分左右抛出两道课堂系统追问：左框将 2×4 头网格指向一维长条，上下分岔出 Row-Major [h₀d₀..h₀d₃ | h₁d₀..] 与 Column-Major [h₀d₀, h₁d₀..] 两条待定虚线；右框在字符串解析器与 GPU CUDA 核函数之间悬起延迟计时问号，底部中央亮起 #FFD43B 金色圆弧思考计时器。
   - **双语锚点**：展平顺序歧义 · Row vs Column Major? | 字符串解析开销 · Runtime Overhead? | 硬件核函数速度 · GPU Kernel Speed?

47. **`lexicographic_order_and_zero_cost_lowering`**（Act 4.11 · `reveal`）
   - **视觉装置**：双框同步揭晓：左框高亮 (heads hidden1) 从左到右箭头，翠绿实线锁死头内连续排布，对比下方 (hidden1 heads) 显式交错排布；右框剖开 einops 内部缓存表 Recipe Cache → Native view / permute / cuBLAS matmul，实测吞吐柱显示 Native PyTorch 与 einops 等高齐平（0.0% GPU Penalty）。
   - **双语锚点**：字典序左到右锁死 · Left-to-Right Order | 编译配方缓存 · Cached Lowering | 零吞吐损耗 · Zero GPU Penalty

48. **`multi_head_attention_before_after_synthesis`**（Act 4.12 · `prose`）
   - **视觉装置**：终场左右对照全景：左栏传统 5 行 view/transpose/contiguous 代码压暗至 opacity: 0.18 并收拢退场；右栏 3 行干净通透的 rearrange + einsum 代码全亮定格，右下角延伸出一条亮金 #FFD43B 预告导轨指向 Act 6 Chain Rule Calculus: dL/dh₁ & dL/dW₂。
   - **双语锚点**：代码可读性跃迁 · Clean Tensor Algebra | 消除转置心智负担 · No Index Gymnastics | 反向微积分伏笔 · Calculus Ready

---

## Act 5 · 算力账本与屋顶线模型：FLOPs、MFU 与算术强度 · Compute Accounting & The Roofline Model

49. **`flops_odometer_vs_speedometer`**（Act 5.1 · `prose`）
   - **视觉装置**：Act 5 四秒章卡过后，纯黑 #000000 画布沿中轴劈为左右对称双表台：左台 FLOPs（小写 s，#19B5FE 青蓝描边）驱动一排跳动的数字里程滚轮，记录累计完成的乘加总次数；右台 FLOP/s（高亮亮金 #FFD43B 斜杠 /s）驱动一根水平扇形速率指针，鲜明切开“干了多少活”与“每秒跑多快”。
   - **双语锚点**：总计算量里程表 · FLOPs (Total Work) | 硬件速率时速表 · FLOP/s (Speed) | 必写斜杠 · Always Write /s

50. **`historical_compute_scale_landmarks`**（Act 5.2 · `number`）
   - **视觉装置**：左台里程尺拉宽为贯穿全屏的对数算力横轴（10²⁰ 至 10²⁷ FLOPs，#666666 锐利轴线），自左向右升起四根高饱和 A 类实心标尺柱（fillOpacity: 0.88，1px #FFFFFF 锐边）：8×H100 · 1 Week = 4.8×10²¹（#58C4DD）→ GPT-3 = 3.14×10²³（#19B5FE）→ GPT-4 ≈ 2×10²⁵（#FFD43B）→ Former EO Threshold = 10²⁶（#B87BFF，标 Revoked 2025）。
   - **双语锚点**：单节点一周 · 4.8 × 10²¹ FLOPs | GPT-3 (3.14×10²³) → GPT-4 (~2×10²⁵) | 前上报阈值 · 10²⁶ FLOPs

51. **`a100_vs_h100_dense_vs_sparse_specs`**（Act 5.3 · `number`）
   - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 硬件规格对照切面（1px #C8C6BE 细框，右下角 18px 宋体标注 NVIDIA A100 & H100 Architecture Whitepapers）：上排 A100 对比 FP32 19.5 vs BF16 312 TFLOP/s；下排 H100 对比 FP32 67.5 vs 稀疏 1,979 折半后的稠密 BF16 989.5 TFLOP/s（高亮 14.7× 跃升），右附 HBM 带宽 3.35 TB/s。
   - **双语锚点**：A100 (312 TFLOP/s) vs H100 (989.5 TFLOP/s) | 精度决定吞吐 · BF16 ≈ 15× FP32 | HBM 带宽 · 3.35 TB/s

52. **`exact_matmul_2bdk_and_fma`**（Act 5.4 · `number`）
   - **视觉装置**：0.4s 回归纯黑双区联动推导台：左区渲染扁平二维矩阵 X (B × D, #19B5FE) 乘 W (D × K, #B87BFF) 输出 Y (B × K, #2EC492)，高亮单格点积内一对元素的 FMA 乘加双脉冲（1 Mul + 1 Add = 2 FLOPs）；右区展开等式 2 · B · D · K = 2 × (# Tokens) × (# Params) = 2ND，底部极窄细线对比可忽略的 O(BK) 逐元素开销。
   - **双语锚点**：融合乘加 · FMA (1 Mul + 1 Add) | 矩阵乘总账 · 2 B D K FLOPs | 前向一阶定律 · Forward = 2ND

53. **`cuda_sync_and_mfu`**（Act 5.5 · `number`）
   - **视觉装置**：上半区对比双时间轴：无屏障上轨 CPU 丢出异步核函数即刻返回虚假 0.01 ms（珊瑚红 #E84C5C 斜叉）；下轨前后立起两道亮金 #FFD43B torch.cuda.synchronize() 闸门锁住真实 GPU 耗时。下半区展开 MFU = Actual / Promised Dense 水平标尺：0.10 亮红警报、0.50 亮绿 LLM 基准、0.80 亮金纯矩阵极限。
   - **双语锚点**：异步发射陷阱 · Async CUDA Launch | 同步屏障 · cuda.synchronize() | 算力利用率 · MFU (0.5–0.8)

54. **`relu_vs_gelu_speed_paradox_q`**（Act 5.6 · `question`）
   - **视觉装置**：主舞台并列两条 N = 10⁶ BF16 向量实测赛道：上道 ReLU 标 1 FLOP/elem (max(x,0))，下道 GELU 标 ~20 FLOPs/elem (x·Φ(x))，算术量柱相差悬殊的 20 倍；然而按下发令枪后，两条耗时进度条竟分毫不差同时撞上右侧 ~1.19 μs 终点线！中央浮现亮金问号，底部亮起 #FFD43B 金色圆弧思考计时器。
   - **双语锚点**：算术相差二十倍 · 1 vs 20 FLOPs/Elem | 实测同耗一微秒 · Identical ~1 μs | 谁锁死了速度 · What Bottlenecks Both?

55. **`gpu_cartoon_and_295_ridge_point`**（Act 5.7 · `reveal`）
   - **视觉装置**：揭晓瞬间绘制扁平 2D 芯片上下剖面：底层宽阔深蓝 #29ABCA HBM 仓库（3.35 TB/s）通过垂直数据通道连向顶层亮金 #FFD43B Tensor Cores（989.5 TFLOP/s），右侧并列 T_total = max(T_comm, T_compute)。两数相除跳出核心脊点等式 989.5 TFLOP/s / 3.35 TB/s = 295 FLOPs/Byte（约 300 次运算每字节）！
   - **双语锚点**：存储计算分离 · HBM ↔ Tensor Cores | 重叠时间上界 · max(T_comm, T_comp) | H100 加速器脊点 · 295 FLOPs/Byte

56. **`showdown_part1_relu_and_gelu`**（Act 5.8 · `number`）
   - **视觉装置**：沿用芯片通道实算前两位选手（BF16 = 2B）：ReLU 搬运 2N+2N = 4 MB 耗时条拉满 1.19 μs（珊瑚红 #E84C5C），计算条仅占千分之一的 1.01 ns 细绿丝，AI = 0.25 << 295；切至 GELU，绿色计算条虽放大 20 倍至 20 ns，仍完全缩在 1.19 μs 红色搬运条阴影之内（AI = 5 << 295），直观证明多出的算术全搭了免费顺风车！
   - **双语锚点**：ReLU 强度 · AI = 0.25 (1000× Memory-Bound) | GELU 强度 · AI = 5.0 | 免费搭车算术 · Hidden Behind HBM

57. **`showdown_part2_dot_and_matvec_inference`**（Act 5.9 · `number`）
   - **视觉装置**：继续测试第三、四位线性代数选手：向量点积 x·w 搬 4N 字节算 2N 次，AI = 0.5（#E84C5C）；矩阵乘向量 x @ W 搬运整块 2N² 字节权重却只做 2N² 次乘加，AI = 1.0 << 295！右下角同步点亮单词元自回归推理微缩框（1 Token × Full Weights），一针见血揭示大模型逐词解码天然访存受限的物理根源。
   - **双语锚点**：向量点积 · AI ≈ 0.5 | 矩阵乘向量 · AI ≈ 1.0 | 逐词推理瓶颈 · Memory-Bound Decoding

58. **`showdown_part3_matmul_crosses_295`**（Act 5.10 · `number`）
   - **视觉装置**：第五位选手矩阵乘矩阵 X (N×N) @ W (N×N) 登场：左侧面积框标出搬运字节 6N²（O(N²) 表面积），右侧高饱和实心块标出计算量 2N³（O(N³) 体积），相除化作 AI = N / 3！拖动底部 N 滑块越过 886 直抵 N = 1,024，强度柱由红转翠绿 #2EC492 冲上 341 > 295，张量核心瞬间满载点亮！
   - **双语锚点**：面积比体积 · 6N² Bytes vs 2N³ FLOPs | 矩阵乘强度 · AI = N / 3 | N = 1024 → AI = 341 (Compute-Bound!)

59. **`roofline_model_grand_chart`**（Act 5.11 · `prose`）
   - **视觉装置**：拉远展开占安全区 78% 宽度的标准双对数 Roofline 屋顶线大图（#666666 轴线）：左侧珊瑚红 #E84C5C 带宽斜坡（斜率 3.35 TB/s）依次钉住 ReLU (0.25)、Dot (0.5)、MatVec (1.0) 与 GELU (5.0)；越过亮金 #FFD43B 垂线 295 后，右侧翠绿 #2EC492 平坦算力屋顶（989.5 TFLOP/s）稳稳托起 MatMul (341+)。
   - **双语锚点**：屋顶线全图 · Roofline Model | 访存斜坡 · 3.35 TB/s Ramp | 算力平顶 · 989.5 TFLOP/s Ceiling

60. **`why_mfu_is_half_in_real_transformers`**（Act 5.12 · `prose`）
   - **视觉装置**：在 Roofline 图下方联动一条真实 Transformer 层执行时序带：宽阔翠绿 #2EC492 QKV / FFN 矩阵乘运行在屋顶高处，但夹在其间的珊瑚红 #E84C5C RMSNorm、SwiGLU、Softmax、Residual Add 与 All-Reduce 频频掉回左下方带宽斜坡，加权平均后右侧 MFU 读数自然回落停在 ~0.50，埋下后续 Triton 算子融合伏笔。
   - **双语锚点**：矩阵乘上屋顶 · Dense Projections | 逐元素掉斜坡 · Memory-Bound Glue Ops | 综合利用率 · Why Real MFU ≈ 0.5

---

## Act 6 · 自动微分、`6ND` 严格证明与训练稳定性工程 · Autograd, Exact 6ND Proof & Training Infrastructure

61. **`deep_mlp_testbed_setup`**（Act 6.1 · `number`）
   - **视觉装置**：Act 6 四秒章卡过后，纯黑 #000000 画布横向铺开 L 层深度网络测试台：左侧输入批次 X (B × D, #58C4DD) 依次穿过 L 座扁平直角模块 [W₁ (D×D) → ReLU] … [W_L (D×D) → ReLU]（#19B5FE 2px 描边），顶部汇总参数量 N = L · D²，前向蓝色光流从左至右扫过并点亮 Forward = 2 B N FLOPs。
   - **双语锚点**：L 层深度测试网 · Deep MLP Testbed | 参数总量 · N = L · D² | 前向总算力 · Forward = 2BN

62. **`dynamic_autograd_tape_walkthrough`**（Act 6.2 · `number`）
   - **视觉装置**：镜头推入单层微缩动态计算图实跑课堂算例：左置 x = [1, 2, 3]（暗边 requires_grad=False）与叶子参数 w = [1, 1, 1]（#FFD43B 描边 requires_grad=True），向右经点积 pred_y = 6 至 loss = 0.5*(6-5)² = 0.5。触发 loss.backward() 后，翠绿 #2EC492 反向脉冲仅填亮叶子槽 w.grad = [1, 2, 3]，其余中间节点明确标出 .grad = None 省显存。
   - **双语锚点**：动态计算图 · Dynamic Autograd Graph | w.grad = [1, 2, 3] | 非叶节点置空 · Non-Leaf grad = None

63. **`why_backward_costs_double_q`**（Act 6.3 · `question`）
   - **视觉装置**：回到 L 层网络全景：上轨蓝色前向光带标定 Forward = 2 N D FLOPs；下轨按下 loss.backward() 瞬间，反向光带沿完全相同的 L 座层块逆流而归，算力计却陡然跳出一截双倍长度的珊瑚红 #E84C5C 实心条 Backward = 4 N D = 2 × Forward？中央亮起金色问号，底部浮现 #FFD43B 金色圆弧思考计时器。
   - **双语锚点**：前向二倍 · Forward = 2ND | 反向四倍 · Backward = 4ND? | 为何严格翻倍 · Why Strictly 2×?

64. **`chain_rule_via_einsum_two_gradients`**（Act 6.4 · `reveal`）
   - **视觉装置**：推镜锁定第 2 层节点 h₁ —(W₂)→ h₂，右侧传入上游梯度 h₂.grad (batch, out, #FFD43B) 后在节点处精准一分为二（双区联动公式与张量流）：上支翠绿 #2EC492 流向左侧前层 h₁.grad = einsum(h₂.grad, W₂, 'batch out, in out -> batch in')（消 out）；下支紫色 #B87BFF 落入本层参数槽 W₂.grad = einsum(h₂.grad, h₁, 'batch out, batch in -> in out')（消 batch）！
   - **双语锚点**：误差回传信号 · h₁.grad (Contract out) | 本层权重梯度 · W₂.grad (Contract batch) | 零转置链式法则 · Transpose-Free Calculus

65. **`exact_6nd_accounting_proof`**（Act 6.5 · `number`）
   - **视觉装置**：舞台中央并排立起三块几何尺寸完全相等的 A 类高饱和面积块（fillOpacity: 0.88，1.5px #FFFFFF 锐边）：左块 Forward h₁@W₂ = 2 B Din Dout（#19B5FE，标 Sum in）、中块 Backward h₁.grad = 2 B Din Dout（#2EC492，标 Sum out）、右块 Backward W₂.grad = 2 B Din Dout（#B87BFF，标 Sum batch）。三块严丝合缝拼成亮金 #FFD43B 总长条 2ND + 4ND = 6ND（角标 Bahdanau, 2022）！
   - **双语锚点**：等体积三次缩并 · 3 × (2 B Din Dout) | 前二后四 · 2ND + 4ND | 训练黄金定律 · Total = 6ND

66. **`long_context_attention_s2_correction`**（Act 6.6 · `number`）
   - **视觉装置**：在 6ND 亮金水平基准条右端叠入序列长度滑块 S（2K → 32K → 128K）：短序列区 S << d 时总算力紧贴 6ND 直线；随着滑块推过 32K 进入超长上下文区，代表无参数自注意力 QK^T 与 Attn@V 的深橙 #F25C3B 二次曲线 + O(B · L · S² · d) 陡峭昂首翘起，标明 6ND 的适用边界。
   - **双语锚点**：稠密权重主导区 · S << d_model | 二次注意力抬头 · +O(B·L·S²·d) | 长上下文修正 · Long-Context Caveat

67. **`nn_parameter_and_cruncher_module`**（Act 6.7 · `number`）
   - **视觉装置**：0.4s 切入全幕唯一一次浅米白 #F2F1EC 代码架构切面（1px #C8C6BE 细框，展示 lecture_02.py 中 Linear 与 Cruncher(nn.Module) 核心 14 行源码，右下角 18px 宋体标注 Paszke et al., 2019）：右侧联动展开 state_dict 树状登记表——layers.0.weight (4,096) + layers.1.weight (4,096) + final.weight (64) = 8,256 Params，经 .to(device) 整树迁入 GPU。
   - **双语锚点**：参数自动注册 · nn.Parameter & state_dict | 层级模块容器 · nn.ModuleList (Cruncher) | 精确参数核对 · 8,256 Params

68. **`variance_explosion_128x_at_16384`**（Act 6.8 · `number`）
   - **视觉装置**：回归纯黑双区实测台：左侧设 d_in = 16,384，输入 x 与未缩放权重 w 均呈窄洁的 N(0, 1) 青色钟形曲线；穿过单次矩阵乘 x @ w 后，右侧输出分布瞬间横向剧烈炸裂为标准差 σ = √16,384 = 128 的扁宽珊瑚红 #E84C5C 巨浪，连过三层读数飙破 128³ 直冲 Inf / NaN！
   - **双语锚点**：未缩放标准正态 · Unscaled randn | 单层放大 128 倍 · σ = √16,384 = 128× | 深层数值爆炸 · Activation Blowup

69. **`xavier_scaling_and_trunc_normal`**（Act 6.9 · `number`）
   - **视觉装置**：在上一镜权重端乘入亮金 #FFD43B 缩放系数 1 / √d_in = 1 / 128（角标 Glorot & Bengio, 2010），右侧狂暴的珊瑚红分布瞬间收束回稳健的翠绿 #2EC492 标准钟形曲线 σ ≈ 1.0！随后两把垂直亮青切刀落在 ±3σ 刻度处执行 trunc_normal_(a=-3, b=3)，干净削去两端极端离群长尾。
   - **双语锚点**：Xavier 缩放因子 · 1 / √d_in | 宽度无关稳态 · Width-Invariant σ ≈ 1 | 三倍标准差截断 · trunc_normal_ [-3, 3]

70. **`np_memmap_streaming_2_8tb_corpora`**（Act 6.10 · `number`）
   - **视觉装置**：0.4s 切换至海量语料流式加载管道：左端盘踞一块巨型深蓝 #29ABCA 磁盘阵列 data.npy (2.8 TB LLaMA Tokens)，远超上方虚线框标出的 512 GB Host RAM 上限；通过 np.memmap 虚拟地址映射窗，仅将随机采样的几条窄小亮青 #58C4DD 切片 [start : start+L] 按需调入锁页内存并异步送入 GPU。
   - **双语锚点**：2.8 TB 词元巨阵 · Multi-TB Corpus | 惰性内存映射 · np.memmap | 按需切片流式供给 · Lazy Page-In

71. **`three_rng_seeds_for_determinism`**（Act 6.11 · `prose`）
   - **视觉装置**：画面并列三条起初杂乱分岔的训练损失轨迹，随着左侧三把同编号亮金 #FFD43B 种子锁同时扣合——torch.manual_seed(0)、np.random.seed(0)、random.seed(0)，包括第 2,000 步微小的梯度毛刺在内的整条翠绿 #2EC492 轨迹实现逐比特完全重合，支撑确定性排错。
   - **双语锚点**：三路随机源同锁 · torch · numpy · random | 逐比特可复现 · Bitwise Reproducibility | 确定性排错 · Deterministic Debugging

72. **`crash_proof_checkpointing_state_dicts`**（Act 6.12 · `prose`）
   - **视觉装置**：绘制长周期多周训练时间轴：行进至半途一道珊瑚红 #E84C5C 节点断电闪电劈断曲线；上方仅存 model.state_dict() 的恢复曲线因动量归零剧烈向上跳变发散（暗红压暗），下方同时打包保存 {'model': ..., 'optimizer': ...} 的翠绿 #2EC492 曲线从最近检查点平滑无缝续跑！
   - **双语锚点**：双状态捆绑存盘 · Model + Optimizer Dicts | 抗硬件崩溃 · Crash Recovery | 防止动量归零震荡 · Smooth Resume

---

## Act 7 · 优化器状态、混合精度与显存瘦身双绝招 · Optimizers, Mixed Precision & Memory Surgery

73. **`optimizer_lineage_sgd_to_adamw`**（Act 7.1 · `prose`）
   - **视觉装置**：Act 7 四秒章卡过后，纯黑 #000000 画布自左向右展开自适应优化器演化谱系树（通透琉璃节点，2px 描边）：SGD (0B, #58C4DD) 分化出上支一阶动量 Momentum (m, 4B, #19B5FE) 与下支二阶平方累加 AdaGrad (2011, g², 4B, #2EC492) → 指数平滑 RMSProp (v, 4B, #FFD43B)，双支最终合流汇入现代霸主 AdamW (m + v + Weight Decay, 8B, #B87BFF)。
   - **双语锚点**：优化器演化谱系 · SGD → AdaGrad → AdamW | 一阶与二阶矩 · 1st (m) & 2nd (v) Moments | 每参数状态开销 · 0B → 4B → 8B

74. **`subclassing_optimizer_adagrad_live`**（Act 7.2 · `prose`）
   - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 源码切面（1px #C8C6BE 细框，呈现 lecture_02.py 中 class AdaGrad(torch.optim.Optimizer) 核心 step() 实现与 zero_grad(set_to_none=True)，右下角 18px 宋体标注 Duchi, Hazan & Singer, 2011）：右侧动态框追踪 self.state[p]['g2'] 累加 grad² 并除 √(g2 + 1e-5) 更新参数。
   - **双语锚点**：手写优化器基类 · Subclassing Optimizer | 状态字典追踪 · self.state[p]['g2'] | 释放梯度内存 · set_to_none=True

75. **`why_optimizer_states_require_fp32`**（Act 7.3 · `number`）
   - **视觉装置**：0.4s 回归纯黑精度对比实验台：输入微小梯度 g = 10⁻⁴，平方后化作极细脉冲 g² = 10⁻⁸ 再乘 (1-β₂) 汇入累加器 v。上轨 BF16 (7-bit Mantissa) 累加槽遭遇大数吃小数截断，增量直接归零丢失（珊瑚红 #E84C5C 平躺失真）；下轨 FP32 (23-bit Mantissa, 4B×2 = 8B) 精准捕获每一次微小步长演化。
   - **双语锚点**：梯度平方微缩 · g² ~ 10⁻⁸ | 大数吃小数截断 · BF16 Mantissa Swamping | 八字节单精度铁律 · FP32 Moments (8B)

76. **`complete_four_part_hbm_ledger`**（Act 7.4 · `number`）
   - **视觉装置**：舞台中央竖起高饱和 A 类四层显存总账堆叠柱（占高 72%，fillOpacity: 0.88，1.5px #FFFFFF 分隔）：底三层为静态模型项——Params 2P（#19B5FE）+ Grads 2P（#2EC492）+ AdamW States 8P（#B87BFF）= 12P（旁悬亮金虚线框 +4P FP32 Master = 16P），右侧批注 O(P) Time · Caps Max Model Size；顶层动态块 Activations O(B·S·D·L)（#F25C3B）随滑块上下起伏。
   - **双语锚点**：静态底盘 · 12P / 16P Static HBM | 容量瓶颈非算力瓶颈 · Capacity vs Speed | 动态顶层 · Activations O(B·S·D·L)

77. **`mixed_precision_bf16_vs_fp16_gradscaler`**（Act 7.5 · `prose`）
   - **视觉装置**：展开现代混合精度闭环流程图：左侧亮金 #FFD43B FP32 Master Weights & AdamW (m, v) 大本营向下投射出 BF16 / FP8 权重进入高速青蓝 #19B5FE Tensor Core 前反向矩阵乘环路，经 FP32 Loss & Reductions 回填梯度更新主权重；右上角将旧时代繁琐的 FP16 Dynamic GradScaler 缩放框压暗划除（opacity: 0.16）。
   - **双语锚点**：单精度主权重闭环 · FP32 Master Loop | 张量核心低精度环 · BF16 / FP8 MatMuls | 告别动态损失缩放 · No FP16 GradScaler

78. **`the_batch_vs_memory_vise_q`**（Act 7.6 · `question`）
   - **视觉装置**：左右两股巨力构成残酷工程铁钳夹击中央 Batch Size B 滑块：左钳（翠绿 #2EC492）标 Critical Batch Stability + Roofline > 295 拼命向右推大 B；右钳（珊瑚红 #E84C5C）随 B 与 L 增长令橙色激活柱猛烈撞碎 80 GB HBM 红线并拼命向左压小 B！底部中央亮起 #FFD43B 金色圆弧思考计时器。
   - **双语锚点**：屋顶线与收敛求大 · Large Batch Needed | 80 GB 显存求小 · Activation OOM Wall | 两难破局之策 · Breaking the Vise?

79. **`lifeline_one_gradient_accumulation`**（Act 7.7 · `number`）
   - **视觉装置**：第一记手术刀落下：原本撞破红线的巨型深橙 #F25C3B Macro-Batch B 被等分为 K = 4 条纤薄微批 b = B/4 依次排队入场！第 1 微批跑完前反向瞬间，其橙色激活块当场消散释放（峰值高度骤降为 1/4），梯度则沉入下方固定宽度 2P 的翠绿 #2EC492 .grad 槽原地累加；攒满 4 步方才亮起亮金 #FFD43B step() + zero_grad()！
   - **双语锚点**：微批次切分 · K Micro-Batches (B/K) | 激活即用即弃 · Peak Activation ÷ K | 原地累加梯度 · Exact Large-Batch Step

80. **`inference_o1_vs_training_ol_activations`**（Act 7.8 · `prose`）
   - **视觉装置**：上下双链对比揭示深度 L 的显存反差：上链 Inference Only 中，一枚孤立亮青 #58C4DD 激活块从第 1 层滚向第 L 层，每进一步身后的旧层立即清空（标 O(1) Depth Memory）；下链 Standard Backprop 中，因 W_l.grad 依赖前向输入 h_{l-1}，全部 L 层（每层含线性输出与非线性输出两份）被迫通通长驻显存（标 O(L) Depth Memory）。
   - **双语锚点**：推理常数显存 · Inference O(1) Memory | 训练全层驻留 · Training O(L) Hoarding | 前向激活依赖 · Needed for dW_l

81. **`block_activation_checkpointing_mechanics`**（Act 7.9 · `number`）
   - **视觉装置**：第二记手术刀 torch.utils.checkpoint 包裹每一层块：前向扫过时，块内体积庞大的深橙预激活与中间态当场化作虚线消散，仅在块与块交界处留下一枚纤细亮金 #FFD43B 边界快照（激活显存立砍一半以上）！反向波退至该块时，一道短促青色 #19B5FE 局部重算弧从边界快照瞬间补齐内部张量，右侧算力柱仅由 6ND 微升 +33% 至 8ND。
   - **双语锚点**：块级激活检查点 · torch.utils.checkpoint | 仅存块间边界 · Drop Internal Tensors | 三分之一算力换半数显存 · 6ND → 8ND (+33%)

82. **`sqrt_l_rematerialization_sweet_spot`**（Act 7.10 · `reveal`）
   - **视觉装置**：展示 64 层网络重计算渐近谱系双区图（角标 Chen et al., 2016）：左侧极端一 Save All 占满 O(L) 显存；极端二 Save None 虽降至 O(1) 显存，反向却拉出密集交叠的珊瑚红三角重算网 O(L²) Compute！中央高亮黄金分割方案——每隔 √L = 8 层钉一枚亮金 #FFD43B 检查点：显存条与局部缓存双双压至 O(√L)，且每层仅重算 1 次！
   - **双语锚点**：全不存二次灾难 · Save 0 → O(L²) Compute | 根号 L 黄金间距 · Checkpoint Every √L | 最优双降平衡 · O(√L) HBM & +1 Forward

83. **`assignment_one_transformer_ledger_bridge`**（Act 7.11 · `prose`）
   - **视觉装置**：将全片锻造的四把核算标尺汇入右侧直角琉璃蓝图 CS336 Assignment 1 Worksheet（#19B5FE 2px 描边）：依次逐行点亮完整现代 Pre-Norm Transformer（Embeddings · RMSNorm · RoPE · MHA · SwiGLU · AdamW）的参数代数式、6ND + Attention FLOPs 公式与 80 GB H100 最大可训 Batch Size 闭式方程。
   - **双语锚点**：第一作业全景账单 · Assignment 1 Ledger | 现代 Transformer 全组件 · RoPE · MHA · SwiGLU | 80 GB 批大小极值方程 · Max Batch Formula

84. **`closing_napkin_demystified_handoff`**（Act 7.12 · `prose`）
   - **视觉装置**：镜头缓缓拉远退回 Act 1 开场的左右两栏餐巾纸账本：此刻曾经悬着问号的每一枚系数全部化作高饱和实心色块清澈锁定——左栏 144 Days (2ND+4ND / 989.5 TFLOP/s × 0.5 Roofline MFU)，右栏 53.3B / 40B (12–16B AdamW + Micro-Batch & √L Checkpointing)。旁白落音后辅线轻柔隐去，中央浮现亮金 #FFD43B 宋体主标题「矩阵开跑前：PyTorch、einops 与资源账本」及纯白副标 CS336 · L02 → Next: Lecture 3 Architectures，以 1.00 → 1.03 极轻推镜定格 1.5s 后收黑。
   - **双语锚点**：餐巾纸全解密 · Zero Magic Left | 字节 · 步长 · 屋顶线 · Bytes · Strides · Roofline | 下一讲：Transformer 架构 · L03 Architectures
