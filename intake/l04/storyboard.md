# 分镜 · L04 完整原课 44 分钟正片版（注意力变体与稀疏专家：Attention Alternatives & MoE）

> **体量与风格**：7 幕 · 84 镜 · 约 44 分钟完整 3Blue1Brown 深度正片。严格遵守 `VISUAL_CONSTITUTION_v2.md` 与 `pipeline/check_palette.py`（纯黑底 `#000000` + 16+1 标准 3B1B 色板），**英文原声 (`Orus`) + 纯中文字幕 + 画面关键术语中英对照**。A 类纯数据几何体采用高不透明度实心填充（`fillOpacity: 0.78~0.92` + `1px~1.5px #FFFFFF` 锐边），B 类载字容器采用通透琉璃（`fillOpacity: 0.32~0.40` + `2px` 高饱和描边 + `#FFFFFF` 纯白字），全程零圆角卡片、零 3D 立方体、零汉字描边动画。

---

## Act 1 · 突破百万上下文之墙：结合律戏法与线性注意力—RNN 对偶 · Breaking the Million-Token Wall

1. **`dual_architectural_surgery`**（Act 1.1 · `prose`）
   - **视觉装置**：纯黑 `#000000` 画布中央竖起占安全区 72% 高度的现代 Transformer 扁平直角结构块：左侧已完工的 `RMSNorm`、`RoPE`、`SwiGLU`、`GQA` 细框组件压暗至 `opacity: 0.18`；右侧主干清晰切分为上半座 `#19B5FE` 青蓝通透琉璃框 `Self-Attention`（`fillOpacity: 0.35`，`2px` 描边）与下半座 `#2EC492` 翠绿通透琉璃框 `MLP / FFN`。两道 `#FFD43B` 亮金手术切线沿水平中轴同步划过上下两半，激起双路高亮展开脉冲。
   - **双语锚点**：注意力替代 · Attention Alternatives | 稀疏混合专家 · Mixture of Experts | 容量与算力解耦 · Capacity vs FLOPs

2. **`context_race_quadratic_crossover`**（Act 1.2 · `number`）
   - **视觉装置**：0.4s 清空画布后展开左右双联动态坐标系（`#666666` 锐利轴线）：左区对数纵轴绘制前沿上下文窗口从 `4K → 128K → 1M → 10M` 陡峭攀升的 `#58C4DD` 实心轨迹点，旁列微缩多文件代码树与工具调用流；右区随序列长度滑块 `N` 向右推进，对比 `#2EC492` 翠绿线性斜线 `FFN · O(N)` 与 `#E84C5C` 珊瑚红陡峭抛物线 `Attention · O(N²)`，越过交叉点后红色实心阴影区（`fillOpacity: 0.34`）迅速吞没整张算力账单。
   - **双语锚点**：上下文跃升 · 4K → 10M Tokens | 线性前馈 · FFN O(N) | 二次方反超 · Attention O(N²)

3. **`local_global_hybrid_toolkit`**（Act 1.3 · `number`）
   - **视觉装置**：承接右区注意力曲线向左平移，主舞台立起 `8` 层横向扁平层栈（B 类琉璃格，`fillOpacity: 0.34`）：下 `7` 层仅点亮紧贴主对角线的 `#58C4DD` 亮青窄带滑动窗口 `Local Window`（其余网格压暗至 `opacity: 0.16`），唯独顶层第 `8` 层铺满 `#FFD43B` 亮金全连接方阵 `1/8 Global`。右侧算力柱随之缩矮至 `1/8` 高度，但随着 `N` 滑向百万刻度，顶层金色 `N × N` 网格依旧向外剧烈膨胀。
   - **双语锚点**：局部滑动窗 · Sliding Window | 7:1 局全混排 · 7:1 Local-Global | 残余二次项 · Residual O(N²)

4. **`flashattention_constant_factors`**（Act 1.4 · `number`）
   - **视觉装置**：切入本幕唯一一次浅米白 `#F2F1EC` 文献性能切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标注 `Dao et al., 2022`）：左半微缩剖面演示小分块在片上 `SRAM` 流式滑过、绝不在 `HBM` 物化 `N × N` 大矩阵；右半 A 类实心吞吐柱对比原生 `PyTorch`（`30–40 TFLOP/s`，`#29ABCA` 海蓝，长序列处撞上 `#E84C5C` `OOM` 断崖）与 `FlashAttention`（`>2× Speedup`，`#2EC492` 翠绿延伸至长序列），最右端 `5M–10M` 处仍立起 `#E84C5C` 二次耗时高墙。
   - **双语锚点**：常数因子 · Constant Factors | 30–40 TFLOP/s → >2× | 百万词元高墙 · 5M–10M Wall

5. **`linear_attention_core_question`**（Act 1.5 · `question`）
   - **视觉装置**：0.4s 回归纯黑 `#000000` 画布，构建天平式对峙构图（横梁上方预留充足净空）：左端为 `#19B5FE` 青蓝并行矩阵块 `Transformer: Parallel Train / O(N²) Infer`，右端为 `#2EC492` 翠绿串行状态链 `RNN: Sequential Train / O(1) State`。中央悬停待解锁的 `#FFD43B` 亮金双赢交汇框 `O(N) + Parallel GPU + O(1) State?`，伴随提问尾音点亮底部金色圆弧计时器，随即切入 `5s` 全局总片头 OP。
   - **双语锚点**：并行矩阵乘 · Parallel Matmul | 定长推理状态 · O(1) State | 线性复杂度 · Linear O(N)?

6. **`softmax_parenthesis_trap`**（Act 1.6 · `prose`）
   - **视觉装置**：总片头后直入双区联动推导台：上方以纯白 `#FFFFFF` 渲染紧凑矩阵方程 `Y = ρ(Q Kᵀ) V`，其中非线性行归一化算子 `ρ = Softmax` 用 `#E84C5C` 珊瑚红实心框死死锁住括号 `(Q Kᵀ)`；下方按真实长宽比例铺开三块 A 类高饱和矩阵几何体（`fillOpacity: 0.84`，`1px #FFFFFF` 边）：瘦高的 `Q (N × dₖ, #19B5FE)` 乘宽扁的 `Kᵀ (dₖ × N, #58C4DD)`，被迫先炸开成占满半屏的巨型 `#E84C5C` `N × N` 方阵，标注 `O(N² dₖ)`。
   - **双语锚点**：非线性锁扣 · Softmax ρ | 全对全方阵 · N × N Matrix | 算力代价 · O(N² dₖ)

7. **`associativity_parenthesis_flip`**（Act 1.7 · `reveal`）
   - **视觉装置**：复用同一双区推导台迎来全场首次高光反转：上方公式中的红色算子 `ρ` 被 `#FFD43B` 亮金虚线框抽离淡出（旁注 `#B0B8C4` 单行注记 `有损近似 · Lossy Step`），括号顺势向右平滑移位为 `Q (Kᵀ V)`；下方巨型 `#E84C5C` `N × N` 实心方阵瞬间坍缩消失，右侧宽扁 `Kᵀ (dₖ × N)` 与瘦高 `V (N × dᵥ, #2EC492)` 率先缩并成一枚精致璀璨的 `#FFD43B` 亮金小方阵 `KᵀV (dₖ × dᵥ)`，跳出 `O(N dₖ dᵥ)`（角标 `Katharopoulos et al., 2020`）。
   - **双语锚点**：乘法结合律 · Associativity | Q(KᵀV) 括号右移 | O(N² dₖ) → O(N dₖ dᵥ)

8. **`causal_prefix_sum_derivation`**（Act 1.8 · `prose`）
   - **视觉装置**：延续 `Q (Kᵀ V)` 舞台并叠入自回归因果下三角掩码阶梯（右上半区压暗至 `opacity: 0.16`）。左区高亮第 `t` 行词元视野 `j = 1 .. t`；右区同步展开第 `t` 步向量代数变形：`yₜᵀ = ∑_{j=1}^t (qₜᵀ kⱼ) vⱼᵀ` 中，青蓝色查询项 `qₜᵀ`（`#19B5FE`）沿上方净空轨道平滑提取至求和号最左侧，化为 `yₜᵀ = qₜᵀ (∑_{j=1}^t kⱼ vⱼᵀ)`，下方外积切片 `k₁v₁ᵀ .. kₜvₜᵀ` 逐层叠入同一矩阵槽。
   - **双语锚点**：因果下三角 · Causal Mask | 线性提公因式 · Factor Out qₜᵀ | 外积前缀和 · Prefix Sum

9. **`exact_linear_rnn_duality`**（Act 1.9 · `reveal`）
   - **视觉装置**：右区括号内的前缀和 `∑_{j=1}^t kⱼ vⱼᵀ` 凝聚锁死为一块 `#2EC492` 翠绿实心定长状态矩阵 `Sₜ (dₖ × dᵥ, fillOpacity: 0.86)`，上方点亮亮金递推双方程 `Sₜ = Sₜ₋₁ + kₜ vₜᵀ` 与 `yₜ = qₜᵀ Sₜ`。画面下方架起双向等号光桥：左接有损近似箭头 `Softmax ≠ Linear`（`#E84C5C` 压暗至 `0.22`），右接 `100%` 饱和度 `#FFD43B` 恒等号 `Parallel Linear ≡ Matrix-State RNN`，揭晓后留 `1.5s` 轻推镜呼吸。
   - **双语锚点**：定长矩阵状态 · State Sₜ | 递推更新 · Sₜ = Sₜ₋₁ + kₜvₜᵀ | 严格等价 · Exact Duality

10. **`parallel_train_constant_infer`**（Act 1.10 · `number`）
    - **视觉装置**：将上一镜双相等号展开为上下两幅硬件运行实景剖面：上半幅 `Training Mode` 将整段序列切块喂入 `#19B5FE` 青蓝 GPU 张量核心阵列并行相乘，吞吐表满格；下半幅 `Inference Mode` 让词元自 `t = 10K` 一路流向 `t = 5M`，标准 Transformer 的 `#E84C5C` `KV Cache` 柱向右无限疯长，而线性注意力的 `#2EC492` `State Sₜ` 方块尺寸纹丝不动，始终锁死在 `dₖ × dᵥ`。
    - **双语锚点**：并行训练 · Parallel Matmul | 恒定状态显存 · O(dₖ dᵥ) State | 鱼与熊掌兼得 · Dual Execution

11. **`minimax_m1_hybrid_validation`**（Act 1.11 · `number`）
    - **视觉装置**：0.4s 切换至工业落地双栏台：左栏立起 `MiniMax-M1` 的 `8` 层混合结构柱——连续 `7` 层 `#19B5FE` 青蓝 `Lightning Linear` 叠配顶层 `1` 层 `#FFD43B` 亮金 `Full Softmax`（标注 `7 : 1 Hybrid`）；右栏上方以 A 类实心条并列对比 `MiniMax-M1`、`OpenAI o3` 与 `DeepSeek-R1` 的推理得分齐平，下方长上下文算力斜率曲线则以 `#2EC492` 平缓绿线大幅低于 `#E84C5C` 纯二次红线。
    - **双语锚点**：MiniMax-M1 (7:1) | 比肩顶尖推理 · Rivals o3 & R1 | 平缓扩展 · Mild Context Scaling

12. **`why_pure_linear_falls_short`**（Act 1.12 · `prose`）
    - **视觉装置**：推镜聚焦至 `MiniMax-M1` 顶层那唯一一块 `#FFD43B` `Full Softmax` 层（其余背景压暗至 `opacity: 0.18`），右侧并排放大朴素状态块 `Sₜ = ∑ 1 · kⱼ vⱼᵀ`：随着 `j = 1 .. 10⁶` 的外积层层等权叠加，原本清晰的 `#19B5FE` 特征纹理逐渐糊成一片过曝饱和的 `#F25C3B` 橙红噪斑，引出下一幕的遗忘与擦除手术。
    - **双语锚点**：混合架构铁律 · Always Hybrid | 等权永久累加 · Unweighted Sum | 记忆过载 · Memory Blur

---

## Act 2 · 状态空间与在线记忆手术：Mamba-2、Gated DeltaNet 与召回瓶颈 · State Space Duality & Memory Erasure

13. **`unweighted_memory_crosstalk`**（Act 2.1 · `prose`）
    - **视觉装置**：4s 第二幕章卡后，纯黑 `#000000` 画布中央展开一块 `dₖ × dᵥ` 二维正交基底网格（`#666666` 细轴线）。前几步写入的 `#2EC492` 翠绿向量清晰占据独立坐标轴；随着数十万词元流以恒定权重 `1.0` 持续写入，早年失效的旧键值与新键值在同一组基向量上反复重叠，交叠区泛起 `#E84C5C` 珊瑚红串扰条纹，直观呈现有限正交维度的拥挤饱和。
    - **双语锚点**：正交容量上限 · dₖ Orthogonal Slots | 历史串扰 · Superposition Noise | 遗忘需求 · Need to Forget

14. **`mamba2_recurrent_mechanics`**（Act 2.2 · `prose`）
    - **视觉装置**：沿用中央 `Sₜ` 矩阵舞台，左侧接入 `Mamba-2` 标量衰减门控旋钮 `γₜ ∈ (0, 1)`（`#FFD43B` 亮金）：每步先将旧状态 `Sₜ₋₁` 整体柔和压暗衰减为 `γₜ Sₜ₋₁`，再叠入高饱和 `#19B5FE` 新外积 `kₜ vₜᵀ`；同时底部架起一条 `#58C4DD` 亮青直通支路 `Dₜ vₜ` 绕过状态块直接汇入输出 `yₜ = qₜᵀ Sₜ + Dₜ vₜ`（右下角 `18px` 宋体标 `Dao & Gu, 2024`）。
    - **双语锚点**：Mamba-2 衰减门 · Forget Gate γₜ | Sₜ = γₜSₜ₋₁ + kₜvₜᵀ | 残差直通 · Skip Dₜvₜ

15. **`ssd_input_only_golden_rule`**（Act 2.3 · `reveal`）
    - **视觉装置**：上下双轨对比状态连接拓扑：上轨 `Classic LSTM` 用 `#E84C5C` 珊瑚红实线画出从 `hₜ₋₁` 倒连回门控的闭环锁链，导致右侧 GPU 计算格只能逐格串行点亮（其余压暗至 `0.16`）；下轨 `Mamba-2 (SSD)` 斩断状态回连，亮金门控箭头 `γₜ(xₜ)` 纯粹由下方输入 `xₜ` 垂直驱动，右侧立即展开成半可分下三角分块矩阵乘（`#2EC492` 实心块），跑满张量核心并行流水线。
    - **双语锚点**：状态空间对偶 · State Space Duality | 仅依赖当前输入 · Input-Only γₜ(xₜ) | 分块并行 · Chunk Parallel

16. **`nemotron3_production_mamba2`**（Act 2.4 · `prose`）
    - **视觉装置**：画面切分左右实测展台：左区竖起英伟达 `Nemotron 3` 混合层栈——密集排布的 `#2EC492` 翠绿 `Mamba-2` 轻量状态层间或嵌有 `#FFD43B` 亮金 `Softmax Attention` 层；右区上方以 B 类通透琉璃横条对标 `Qwen 3 Thinking` 与 `GPT-OSS` 精度持平，下方解码吞吐曲线随序列拉长以 `#2EC492` 高斜率持续领先。
    - **双语锚点**：英伟达 Nemotron 3 | Mamba-2 混合层栈 | 长序列高吞吐 · High Decode Throughput

17. **`scalar_decay_dilemma_question`**（Act 2.5 · `question`）
    - **视觉装置**：镜头重新推入 `Sₜ₋₁` 二维正交平面：横轴方向 `kₓ` 存有早期代码赋值 `x = 1`（`#E84C5C` 旧向量），纵轴正交方向 `k_fn` 存有关键函数定义（`#2EC492` 绿向量）。此时五万词元后的新赋值 `x = 2` 沿 `kₓ` 抵达：左侧演示调小 `γₜ → 0`，旧 `x = 1` 虽灭但正交的 `k_fn` 也一并熄灭；右侧演示保持 `γₜ → 1`，`x = 1` 与 `x = 2` 在 `kₓ` 轴上猛烈相撞。底部中央亮起 `#FFD43B` 金色圆弧思考计时器。
    - **双语锚点**：标量一刀切 · Uniform Scalar Decay | 误伤正交记忆 · Collateral Wipe | 定向擦除？ · Targeted Erasure?

18. **`gated_deltanet_rank1_projector`**（Act 2.6 · `reveal`）
    - **视觉装置**：在上一镜二维正交平面上方揭晓 `Gated DeltaNet` 核心方程，高光点亮写入门 `βₜ`（`#DF5296` 品红）与秩 1 擦除投影算子 `(I − βₜ kₜ kₜᵀ)`（`#19B5FE` 青蓝）！下方几何平面同步演绎：投影算子化作一道垂直于 `kₓ` 轴的光学滤镜扫过状态空间——纵轴正交向量 `k_fn` 100% 无损穿过，而横轴旧分量 `x = 1` 瞬间归零清空，紧接着 `#FFD43B` 亮金新值 `x = 2` 精准落入干净的 `kₓ` 槽位（角标 `Yang et al., 2024`）。
    - **双语锚点**：门控 DeltaNet · Gated DeltaNet | 秩 1 键擦除 · (I − βₜkₜkₜᵀ) | 正交无损保留 · Orthogonal Intact

19. **`delta_rule_fast_weights_ttt`**（Act 2.7 · `prose`）
    - **视觉装置**：保留上方擦除算式并向右代数展开为 `Sₜ₋₁ − βₜ kₜ (Sₜ₋₁ᵀ kₜ − vₜᵀ)`，左下方同步渲染一幅抛物面等高线碗 `½‖Sᵀkₜ − vₜ‖²`：亮金状态小球沿负梯度箭头 `-∇_S` 向碗底精准迈出步长 `βₜ` 的一步。画面底部三条亮青光轨 `Delta Rule (1960)`、`Fast Weights`、`Test-Time Training (TTT)` 汇入同一座分块并行算子核。
    - **双语锚点**：在线最小二乘 · Online Least Squares | 快速权重 · Fast Weights | 测试时训练 · Test-Time Training

20. **`qwen3_next_3_to_1_hybrid`**（Act 2.8 · `number`）
    - **视觉装置**：0.4s 清空后展开 `Qwen3-Next / Qwen 3.5` 架构与吞吐实测台：左侧扁平层栈清晰呈现每 `3` 层 `#B87BFF` 紫色 `Gated DeltaNet` 配 `1` 层 `#FFD43B` 亮金 `Full Attention` 的 `3 : 1` 周期单元；右侧双图联动——上排基准分数条与 `Qwen 3` 及闭源旗舰并驾齐驱，下排长上下文解码吞吐柱随长度增长呈 `#2EC492` 倍增拉升。
    - **双语锚点**：Qwen3-Next & Qwen 3.5 | 3:1 混合配比 · 3:1 Hybrid | 解码加速 · Decode Speedup

21. **`bytedance_ucsc_hybrid_sweep`**（Act 2.9 · `number`）
    - **视觉装置**：切入本幕唯一一次浅米白 `#F2F1EC` 真实文献图谱卡片（`1px #C8C6BE` 细框，右下角 `18px` 宋体标注 `ByteDance Seed & UCSC`）：横轴从左端 `0% RNN (Full Attention)` 虚线基线推进至右端 `100% Pure RNN`；`Gated DeltaNet`（`#FFD43B`）与 `Mamba-2`（`#19B5FE`）实测曲线在左侧低比例区紧贴顶部满分基线，越过中段阈值后同步向右下倾斜，在 `100%` 纯循环端点跌出明显断崖。
    - **双语锚点**：混合比例横扫 · Hybrid Ratio Sweep | 低比例无损 · Lossless Low Ratio | 纯循环掉点 · Pure RNN Drop

22. **`single_needle_vs_document_qa`**（Act 2.10 · `prose`）
    - **视觉装置**：0.4s 回到纯黑 `#000000` 画布，上下双轨对比两类长文本评测机制：上轨 `Single-Key Needle` 仅在灰暗长带中点亮 `1` 枚 `#FFD43B` 孤立目标键，定长状态槽轻松捕获并亮起 `#2EC492` 高分；下轨 `Multi-Hop Document QA` 在长文档各处散布 `24` 枚待关联事实点（`#19B5FE`、`#B87BFF`、`#F25C3B`），末端追问同时连线多处证据时，纯循环定长槽因容量饱和纷纷断线变暗。
    - **双语锚点**：单键大海捞针 · Single-Key Needle | 多跳文档问答 · Long-Context QA | 评测盲区 · Eval Blind Spot

23. **`compression_vs_recall_pareto_wall`**（Act 2.11 · `reveal`）
    - **视觉装置**：中央展开信息论帕累托前沿坐标台：左侧勾掉已被对偶彻底解决的 `Sequential Training` 旧瓶颈（压暗至 `0.16`）；主视觉对比上方不断拉长的 `N` 词元信息流与下方锁死尺寸的 `dₖ × dᵥ` 琉璃容器，抽屉原理溢出箭头将多余比特挤落，右侧绘出锐利的 `#FFD43B` 亮金权衡边界曲线 `Compression ↔ Exact Recall`。
    - **双语锚点**：抽屉原理 · Pigeonhole Bound | 定长状态瓶颈 · Finite State Limit | 压缩与召回权衡 · Compression vs Recall

24. **`convergent_lstm_reflection`**（Act 2.12 · `prose`）
    - **视觉装置**：左半区将三条出发路径 `Associativity`、`Continuous SSM`、`Meta-Learning TTT` 收束归拢进同一座带输入门与遗忘门的现代并行循环核；随后镜头向右横移推开第二扇发光巨门：完整保留整排 `#19B5FE` 历史 `KV Cache` 词元槽不压缩，上方悬停一枚锐利的 `#FFD43B` 闪电形稀疏选通探针，自然引出第三幕。
    - **双语锚点**：殊途同归 · Convergent Evolution | 保留全量键值 · Full KV Intact | 稀疏突围 · Sparse Route

---

## Act 3 · 第二条突围路线：DeepSeek 稀疏注意力（DSA）与闪电索引器 · The Sparse Attention Route: DeepSeek DSA

25. **`preserve_kv_cache_route`**（Act 3.1 · `prose`）
    - **视觉装置**：4s 第三幕章卡后，纯黑 `#000000` 画布顶部横贯一条完整无损的百万词元 `KV Cache` 晶格长带（`#19B5FE` 通透琉璃细格）。下方一枚查询词元 `qₜ` 向上投射真实 Softmax 注意力权重分布（A 类实心柱）：99% 位置紧贴零线灰暗沉睡（`opacity: 0.16`），唯独散落在远近各处的 `5` 根 `#FFD43B` 亮金尖峰高高耸立，直观揭示精确注意力的天然稀疏分布。
    - **双语锚点**：无损键值缓存 · Full KV Cache | 尖峰稀疏性 · Natural Sparsity | 百万词元大海捞针 · Exact Retrieval

26. **`naive_fp4_attention_question`**（Act 3.2 · `question`）
    - **视觉装置**：推镜聚焦至 `exp(qₜᵀ kⱼ / √d) / ∑ exp(...)` 计算核与右侧 `V` 加权求和器：一枚 `#B87BFF` 紫色 `FP4 Tensor Core (4-bit · 16 Levels)` 压缩印章悬停在整座稠密 `N × N` 注意力矩阵正上方，指数曲线两端闪烁 `#E84C5C` 珊瑚红警戒光斑。伴随提问落音，底部中央浮现高可见度 `#FFD43B` 金色圆弧思考计时器。
    - **双语锚点**：四比特量化 · Naive FP4 Attention | 仅 16 离散档位 · 16 Bit Levels | 数值陷阱？ · Numerical Failure?

27. **`fp4_overflow_vs_two_stage_precision`**（Act 3.3 · `reveal`）
    - **视觉装置**：分左右揭晓精度解耦法则：左区演示全流程硬跑 `FP4` 时，指数项瞬间撞上 `#E84C5C` `Overflow / Underflow` 死区，值向量加权和严重失真变形；右区将流水线一刀劈成上下两级——上层「粗筛排序」用海蓝 `#29ABCA` 低维低精度极速跑通，下层「Softmax 概率加权」仅在胜出的少量槽位上启用 `#2EC492` 翠绿高精度无损合流！
    - **双语锚点**：上溢与下溢 · Overflow & Underflow | 低精粗筛 · Low-Bit Selection | 高精加权 · High-Precision Mix

28. **`deepseek_dsa_architecture`**（Act 3.4 · `prose`）
    - **视觉装置**：复用右区两级解耦框架并正式展开 `DeepSeek Sparse Attention (DSA)` 全景结构图：顶部全长上下文词元流先穿过一层纤薄轻快的 `#58C4DD` 亮青 `Lightning Indexer` 过滤条，经中央 `#FFD43B` 亮金 `Top-K` 漏斗闸门精准筛出 `K` 个高分位置，垂直送入底层的 `#2EC492` `Full-Precision Softmax Attention` 模块，其余 `N − K` 个词元全部压暗至 `opacity: 0.16`。
    - **双语锚点**：DeepSeek 稀疏注意力 · DSA | 闪电索引器 · Lightning Indexer | Top-K 选通 · Top-K Gate

29. **`lightning_indexer_inner_mechanics`**（Act 3.5 · `number`）
    - **视觉装置**：连续推镜放大顶层 `Lightning Indexer` 内部电路（双区联动）：左区将宽隐藏态经窄颈投影为极低维 `FP8` 索引向量 `qᴵ, kᴵ`（`#58C4DD`）；右区实时流动打分公式 `I_{t,j} = ∑_h w_{t,h} · ReLU(q_{t,h}ᴵ · k_{j,h}ᴵ)`——负内积被锐利的 `#2EC492` `ReLU` 折线一键削零（全程零 `exp` 指数调用），再乘查询派生标量 `w` 汇成洁净的粗筛分数柱。
    - **双语锚点**：低维低精投影 · Low-Dim FP8 | ReLU 零指数激活 · ReLU Scoring | 查询权重 · Learned Weights w

30. **`bounded_topk_exact_softmax`**（Act 3.6 · `prose`）
    - **视觉装置**：镜头随 `I_{t,j}` 分数柱下移至 `Top-K` 闸门：无论外侧总序列标尺从 `32K` 拉长至 `128K` 再到 `1M`，闸门内亮起的 `#FFD43B` 亮金活跃槽位宽度始终死死锁在恒定上限 `K`（如 `2048` 格）。底层主注意力核仅从缓存精准抽取这 `K` 列键值向量完成 `BF16` 精确加权，耗时面积条保持窄幅水平延展。
    - **双语锚点**：有界窗口 K · Bounded Top-K | 按需抽取 · Gather K Entries | 锁死值聚合开销 · O(K) Decode Mix

31. **`dsa_quadratic_asymptotic_paradox`**（Act 3.7 · `reveal`）
    - **视觉装置**：双区复杂度面积几何证明：上方保留全套 `N × N` 配对扫描网格，坦诚亮出 `#FFD43B` 标识 `Indexer: Still O(N²)!`；下方并列两块真实常数比例立体投影面积（纯 2D 扁平矩形对比）——旧版全注意力是厚重巨大的 `#E84C5C` 珊瑚红 `c_full · N² d` 大方阵，而 DSA 化作一层薄如蝉翼的 `#58C4DD` `c_idx · N²` 轻网外加一条窄长的 `#2EC492` `O(N K d)` 绿带，总面积骤降数倍！
    - **双语锚点**：渐近仍为平方 · Asymptotically O(N²) | 极小常数因子 · Tiny Constant c_idx | 值聚合 O(N K d)

32. **`bolt_on_extension_curriculum`**（Act 3.8 · `prose`）
    - **视觉装置**：0.4s 切换至横贯画布的三阶段训练时间轴（`#666666` 基线）：首段宽阔的 `#19B5FE` 实心长带 `Short-Context Dense Pretraining` 平稳跑完主体算力；进入中段 `#FFD43B` `Long-Context Extension` 时，一枚通透琉璃 `Lightning Indexer` 模块自上方垂直卡扣外挂到位（先经短促 `#58C4DD` 预热对齐，再转稀疏续训）；末段顺利驶入 `#2EC492` `RL / Post-Training`。
    - **双语锚点**：短文本稠密预训练 · Short Pretrain | 扩展期外挂 · Bolt-On Extension | 预热续训 · Indexer Warm-Up

33. **`deepseek_v3_2_cost_and_parity`**（Act 3.9 · `number`）
    - **视觉装置**：左右双联成绩单：左区以 A 类高饱和实心柱并排展示 `DeepSeek-V3.2`、`Claude 4.5 Sonnet` 与 `Gemini 3` 在推理与代码基准上的齐平高度（`#2EC492`、`#19B5FE`、`#B87BFF`）；右区上下两幅开销曲线（`Prefill Cost` 与 `Decode Cost` vs `128K Context`）中，挂载 DSA 的 `#FFD43B` 亮金曲线大幅下折，远低于前代 `#E84C5C` 稠密基准线。
    - **双语锚点**：DeepSeek-V3.2 | 对标顶尖闭源 · Parity with Sonnet 4.5 & Gemini 3 | 预填充与解码双降 · Prefill & Decode Savings

34. **`glm5_independent_ablations`**（Act 3.10 · `prose`）
    - **视觉装置**：切入本幕唯一一次浅米白 `#F2F1EC` 真实文献消融切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标注 `GLM-5 Team, 2025`）：对比 `Full Attention`、`DSA w/o Warm-up` 与 `Full DSA Training` 三组长上下文检索曲线。带完整预热的 `#2EC492` `Full DSA` 曲线在超长跨度精确召回任务上与全注意力严丝合缝重合，显著优于固定状态循环基线。
    - **双语锚点**：智谱 GLM-5 验证 | 索引预热消融 · Warm-Up Ablation | 无损长文检索 · Lossless Long Retrieval

35. **`future_long_context_stack`**（Act 3.11 · `prose`）
    - **视觉装置**：回到纯黑 `#000000` 画布，自下而上叠起四层现代长上下文全栈直角琉璃塔（占安全区 70% 高）：底层 `#29ABCA` `FlashAttention + MLA Cache`，次层 `#2EC492` `3:1 / 7:1 Gated DeltaNet & Mamba-2`，三层 `#19B5FE` `DSA Lightning Indexer`，顶冠点亮 `#FFD43B` `RL Context Management (Compact & Retrieve)`。
    - **双语锚点**：四层组合拳 · Full Long-Context Stack | 混合状态 + 稀疏索引 | 智能体主动压缩 · RL Context Compaction

36. **`topk_bridge_to_moe`**（Act 3.12 · `prose`）
    - **视觉装置**：全栈琉璃塔四周退暗淡出，唯独中央那枚璀璨的 `#FFD43B` 亮金 `Top-K Gate` 选通器保持 `100%` 饱和度并平滑推镜居中放大；上方输入由「百万历史词元槽」渐变为「当前词元隐藏态 `u`」，下方输出目标槽平滑裂变为 `4` 座并排矗立的 `#2EC492` 翠绿前馈专家模块轮廓，无缝完成上半场至下半场的物理转场。
    - **双语锚点**：Top-K 核心原语 · Top-K Primitive | 离散选通 · Discrete Gate | 注意力迈向专家 · Attention → MoE

---

## Act 4 · 稀疏专家模型（MoE）崛起：解耦参数容量与单步算力 · Rise of Mixture of Experts

37. **`dense_ffn_compute_bottleneck`**（Act 4.1 · `number`）
    - **视觉装置**：4s 第四幕章卡后，纯黑 `#000000` 画布左侧立起一根 `175B` 规模算力构成实心大柱（`#F25C3B` 亮橙色 `Dense FFN` 独占 `80%` 面积，`#19B5FE` 注意力占 `20%`）。右侧一串包含普通标点 `,` 与复杂数学符号 `∫` 的词元流依次穿过整块巨型稠密 FFN 网格，每过一词全网 `100%` 权重格同时亮起高耗能橙光，底部锁扣标明 `Parameters ≡ Per-Token FLOPs`。
    - **双语锚点**：前馈占八成算力 · 80% FFN FLOPs | 全权重硬激活 · 100% Dense Active | 容量算力死锁 · Coupled Scale

38. **`moe_4x_params_1x_flops_reveal`**（Act 4.2 · `reveal`）
    - **视觉装置**：复用右侧稠密 FFN 舞台执行解耦变形：单块稠密 FFN 横向延展并列为 `4` 座同尺寸独立前馈块 `Expert 1 .. Expert 4`（B 类通透琉璃框，`2px #2EC492` 描边），入口架起轻巧的 `#FFD43B` 亮金 `Router`。一枚亮青词元进入路由器后仅射出一束金光点亮 `Expert 2`（`opacity: 1.0` 实心发光），其余 `3` 座专家压暗至 `opacity: 0.16`；顶部双读数表瞬间跳出 `4× Parameters` 对比 `1× FLOPs`！
    - **双语锚点**：原位替换前馈 · Drop-In MLP Swap | 4× 参数容量 · 4× Params | 1× 单步算力 · 1× FLOPs

39. **`shazeer_to_switch_scaling_laws`**（Act 4.3 · `number`）
    - **视觉装置**：0.4s 切换至双联缩放定律坐标台（`#666666` 轴线，角标 `Shazeer et al., 2017; Fedus et al., 2022`）：左区横轴固定 `1× Active FLOPs`、专家数沿 `1 → 8 → 32 → 128 → 256` 递增，测试集交叉熵损失曲线（`#19B5FE` 青蓝）单调稳步下探；右区横轴为训练总算力 FLOPs，多专家 `#2EC492` 翠绿曲线以陡峭斜率大幅提前越过稠密模型精度线。
    - **双语锚点**：Switch 缩放曲线 · Switch Scaling | 等算力增专家 · Iso-FLOP Experts | 损失单调下降 · Monotonic Gain

40. **`olmoe_2x_and_qwen_industry_wave`**（Act 4.4 · `number`）
    - **视觉装置**：切入本幕唯一一次浅米白 `#F2F1EC` 开源实测卡片（`1px #C8C6BE` 细框，右下角 `18px` 宋体标注 `Muennighoff et al., 2024`）：左半幅 `OLMoE` 训练步数曲线以 `~2× Faster` 双倍速度追平稠密基线验证损失与 `MMLU`；右半幅散点图标定激活参数与综合得分——`Qwen 1.5-MoE (2.7B Active)` 亮金点高高跃居 `7B Dense` 上方，旁列 `DeepSeek-V2 · Llama 4 · GPT-OSS`。
    - **双语锚点**：OLMoE 两倍提速 · 2× Faster Training | 2.7B 激活胜 7B 稠密 | 开源主流标配 · Open MoE Default

41. **`why_moe_adoption_lagged`**（Act 4.5 · `prose`）
    - **视觉装置**：0.4s 回到纯黑 `#000000` 画布，底部时间轴拉出 `2022 Switch → 2024+ Boom` 的两年沉寂带，上方升起三根 `#E84C5C` 珊瑚红工程暗礁柱：`Total VRAM Footprint`（单卡溢出线）、`All-to-All Network Comms`（跨卡交织网）、`Numerical Blowups`（训练尖刺）。右侧一角将实验性的 `Attention-Head MoE` 框压暗至 `0.18` 并打上 `#F25C3B` 叉号，保留纯净 `FFN-Only MoE`。
    - **双语锚点**：两年工程滞后 · 2022–2024 Lag | 显存与通信壁垒 · VRAM & Comms | 仅稀疏前馈 · FFN-Only Sparsity

42. **`sparse_training_bandit_question`**（Act 4.6 · `question`）
    - **视觉装置**：主舞台竖排 `8` 座微缩专家槽代表 `64` 专家池：当前训练词元经 `#FFD43B` 亮金实线仅唤醒第 `3` 号专家并回传一道 `#2EC492` 翠绿反向梯度箭头；其余全部未选中专家笼罩在 `opacity: 0.16` 暗区与亮金虚线问号框 `Unobserved Counterfactuals (∇ = 0)` 中。尾音落下时底部中央亮起高可见度 `#FFD43B` 金色圆弧计时器。
    - **双语锚点**：训练期稀疏 · Sparse in Training | 反事实盲区 · Missing Counterfactuals | 如何学习路由？ · How to Route?

43. **`routing_assignment_paradigms`**（Act 4.7 · `prose`）
    - **视觉装置**：顶部亮出三条设计主轴标签（聚焦首轴 `1. Routing`，后两轴压暗至 `0.20`），中央展开左 `6` 词元、右 `4` 专家的二分图力学对比台：左格 `Token-Choice Top-K` 由每个词元自主射出 `#19B5FE` 箭头挑专家；中格 `Expert-Choice` 由每个专家反向伸出 `#2EC492` 等额抓手挑词元；右格 `Global Linear Assignment` 铺满全局双向 `#B87BFF` 匹配网并标出高昂求解代价。
    - **双语锚点**：词元选专家 · Token-Choice | 专家选词元 · Expert-Choice | 全局线性指派 · Linear Assignment

44. **`olmoe_token_choice_consensus`**（Act 4.8 · `reveal`）
    - **视觉装置**：复用二分图舞台执行胜负揭晓：右格全局指派因 `O(T³)` 通信同步开销压暗退场；中格 `Expert-Choice` 在自回归逐词生成时间轴上撞上 `#E84C5C` 未来词元不可见护栏；左格 `Token-Choice Top-K` 全饱和点亮为 `#FFD43B` 亮金主舞台，下方同步升起 `OLMoE` 实测双柱——`Token-Choice` 验证损失显著更低、下游平均分全面胜出！
    - **双语锚点**：因果自回归兼容 · Causal Autoregressive | OLMoE 严格消融 | 词元选专家胜出 · Token-Choice Wins

45. **`hash_and_rl_bandit_alternatives`**（Act 4.9 · `prose`）
    - **视觉装置**：在 `Token-Choice` 框架下并排铺设三条收敛曲线赛道（`#666666` 坐标轴）：中轨 `#58C4DD` 亮青 `Hash Routing (Fixed mod N)` 零参数散列竟稳稳压过顶部的灰色 `Dense Baseline` 虚线；底轨 `#F25C3B` 橙色 `RL / Bandit REINFORCE` 梯度波形剧烈抖动、收敛迟缓（角标 `Bengio, 2013; Clark et al., 2022`）；最下方 `#2EC492` 翠绿实线 `Learned Linear Top-K` 平滑领跑全场。
    - **双语锚点**：固定哈希路由 · Hash Routing | 赌博机高方差 · RL Bandit Variance | 可学习内积胜出 · Learned Top-K

46. **`linear_router_equation_walkthrough`**（Act 4.10 · `prose`）
    - **视觉装置**：双区联动拆解标准 Top-K 路由方程：上方依次点亮 `s = Norm(uᵀ E)` → `g = TopK(s)` → `y = u + ∑_{i∈TopK} gᵢ FFNᵢ(u)`；下方渲染真实维度比例图——词元向量 `u` 与极薄的 `#FFD43B` 路由矩阵 `E (d × N)` 做一次轻量内积后，8 根打分柱中仅最高 `2` 根保留 `#2EC492` 高亮并加权对应 `SwiGLU` 专家输出，汇回底部 `#FFFFFF` 白色残差主干。
    - **双语锚点**：单次轻量内积 · Lightweight uᵀeᵢ | 门控加权 · Gate gᵢ | 残差合流 · Residual Sum

47. **`debunking_semantic_expert_myth`**（Act 4.11 · `prose`）
    - **视觉装置**：左侧先浮现三个拟人化幻象框 `Medical`、`Law`、`Wall Street Journal`（压暗至 `0.18` 并由 `#E84C5C` 斜线干脆划除）；右侧铺开 `6` 行真实微缩多语种代码与文本词元流，穿过单层线性矩阵 `E` 后自动按颜色落入真实专家桶：`Expert 1` 聚满 `, . ; : ()`（`#FFD43B`），`Expert 4` 聚满 `def return 0x` 缩进与数字（`#19B5FE`），`Expert 7` 聚满 `日本語 / 中文` 字符词元（`#2EC492`）。
    - **双语锚点**：破除领域迷思 · No Domain PhDs | 词元级浅路由 · Token-Level Dot Product | 句法与字符专精 · Syntax & Scripts

48. **`handoff_to_expert_sizing`**（Act 4.12 · `prose`）
    - **视觉装置**：镜头拉远点亮顶部第二条设计主轴 `2. Expert Granularity & Architecture`（`#FFD43B` 高亮，首轴转暗至 `0.20`）。画布下方固定死两把刚性标尺 `Total VRAM = Const` 与 `Active FLOPs = Const`，中央 `16` 座粗壮专家方块表面浮现待切分的精细亮青网格虚线，悬念引出第五幕。
    - **双语锚点**：固定双预算 · Iso-Param & Iso-FLOP | 专家颗粒度 · Expert Granularity | DeepSeekMoE 前奏

---

## Act 5 · 专家架构精雕：DeepSeekMoE 细粒度切分、共享专家与门控 · Fine-Grained & Shared Experts

49. **`coarse_moe_gshard_mixtral`**（Act 5.1 · `number`）
    - **视觉装置**：4s 第五幕章卡后，纯黑 `#000000` 画布横排铺开 `GShard / Mixtral 8x7B / DBRX` 风格的 `8` 座粗壮全宽专家矩形块（B 类琉璃容器，`2px #29ABCA` 描边，每块标明全宽隐藏维 `d_ff`）。一枚输入词元仅点亮其中 `Top-2` 巨型宽块（`#FFD43B`），占据宽阔面积却显得笨重粗放。
    - **双语锚点**：粗粒度模板 · Coarse-Grained MoE | Mixtral 8×7B & GShard | 全宽前馈块 · Full-Width FFN

50. **`knowledge_hybridity_and_redundancy`**（Act 5.2 · `prose`）
    - **视觉装置**：推镜透视这 `8` 座粗壮专家内部纹理：上半部呈现「知识混杂」——句法、罕见事实与代码算子三种异色微粒（`#19B5FE`、`#DF5296`、`#FFD43B`）被迫挤在同一口大锅里互相牵制；下半部呈现「知识冗余」——全部 `8` 座独立专家底部竟然都整齐复制着一模一样的 `#F25C3B` 橙红通用语法层纹，白白吞噬近半参数面积。
    - **双语锚点**：知识混杂 · Knowledge Hybridity | 知识冗余 · Duplicate Common Skills | 容量浪费 · Wasted Capacity

51. **`iso_budget_slicing_question`**（Act 5.3 · `question`）
    - **视觉装置**：画面上下锁死两道 `#FFFFFF` 纯白刚性卡尺：`Total Params = 16 Units` 与 `Active Compute = 2 Units`。中央 `16` 座粗大专家块与右侧组合计数器 `C(16, 2) = 120` 并列悬停，上方浮现待落下的金色手术网格刀，尾音触发底部中央 `#FFD43B` 金色圆弧进度计时器。
    - **双语锚点**：严格等预算 · Strict Iso-Budget | 仅 120 种配对 · C(16,2) = 120 | 如何重构切分？ · How to Slice?

52. **`fine_grained_segmentation_reveal`**（Act 5.4 · `reveal`）
    - **视觉装置**：金色网格切刀利落落下，将每块专家宽度精准四等分为 `1/4 d_ff`：`16` 座粗块原位裂变为 `64` 座纤巧精致的 `#19B5FE` 青蓝微缩专家阵列！同时激活名额从 `Top-2` 同步扩为 `Top-8`（点亮 `8` 枚亮金窄条）。上方双卡尺纹丝不动（`64 × 1/4 = 16`，`8 × 1/4 = 2`），右侧组合计数器从 `120` 呈指数级飞旋飙升至璀璨的 `#FFD43B` `C(64, 8) ≈ 4.4 × 10⁹`！
    - **双语锚点**：细粒度切分 · Fine-Grained (1/m) | 激活名额同乘 · Activate m×k | 四十四亿种组合 · 4.4B Mixtures

53. **`shared_experts_isolation_reveal`**（Act 5.5 · `reveal`）
    - **视觉装置**：延续 `64` 微缩专家阵列执行第二刀重构：最左侧 `2` 枚微缩块单独抽离并点亮为常驻 `#2EC492` 翠绿实心块 `Shared Experts (Always-On)`，由一条不经路由器的白色直通干线 `100%` 喂入所有词元；右侧路由池相应调整为在剩余细专家中挑 `Top-6`（总激活依旧 `2 + 6 = 8`）。原本散布在各处的橙红重复条纹瞬间全部吸入左侧绿色共享块，右侧路由专家立刻分化出纯净鲜艳的专精色泽！
    - **双语锚点**：常驻共享专家 · Shared Experts | 绕过路由器 · Bypass Router | 专精彻底解放 · Pure Specialization

54. **`deepseekmoe_ablation_evidence`**（Act 5.6 · `number`）
    - **视觉装置**：切入本幕唯一一次浅米白 `#F2F1EC` 真实消融图谱切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标注 `Dai et al., 2024`）：四组等参数等算力 A 类实心阶梯柱自左向右节节攀升——`GShard Coarse (16)`（`#29ABCA`）→ `+ Shared Expert`（`#58C4DD`）→ `+ Fine-Grained (32)`（`#2EC492`）→ `+ Fine-Grained (64)`（`#FFD43B`），其中 `TriviaQA` 与 `Natural Questions` 知识问答柱拉开显著跃升落差。
    - **双语锚点**：等算力阶梯消融 · Iso-FLOP Ladder | TriviaQA & Natural Questions | 双重显著增益 · Twin Gains

55. **`olmoe_scientific_crosscheck`**（Act 5.7 · `prose`）
    - **视觉装置**：0.4s 切回纯黑 `#000000` 双栏科学交叉审视台：左栏 `Fine-Grained Splitting` 下，`DeepSeekMoE` 与 `AI2 OLMoE` 两条验证曲线双双大幅下探亮起 `#2EC492` 一致绿勾；右栏 `Shared Expert` 下，`DeepSeekMoE` 显著上升而 `OLMoE (64 Fine, Top-8)` 两条曲线几乎重叠持平（`#58C4DD`），直观呈现不同路由自由度与通信假设下的严谨对照。
    - **双语锚点**：交叉科学验证 · Open Cross-Check | 细粒度一致大胜 · Fine-Grained Consensus | 共享收益视场景而定 · Context-Dependent

56. **`shared_expert_gpu_replication`**（Act 5.8 · `prose`）
    - **视觉装置**：展开 `4` 张扁平 GPU 芯片拓扑（`GPU 0 .. GPU 3`，`2px #19B5FE` 琉璃框）：庞大的路由细专家池均匀切分驻留各卡（经跨卡弧线按需路由），而小巧的 `#2EC492` `Shared Expert` 窄条则在每张 GPU 内部各自克隆驻留一份本地副本！词元流在本地零延迟算完共享支路的同时，上方跨卡通道同步并行传输路由专家激活。
    - **双语锚点**：每卡本地复制 · Replicated per GPU | 零跨卡通信 · Zero Network Comms | 计算通信重叠 · Compute-Comm Overlap

57. **`router_normalization_mechanics`**（Act 5.9 · `prose`）
    - **视觉装置**：双区联动放大路由器归一化算式：左区演示 `Top-1` 错误顺序 `Norm(Top1(z)) = 1.0` 导致反向导数 `∂1/∂z = 0`（`#E84C5C` 断路红叉），随即切换为正确顺序 `Top1(Softmax(z)) = sᵢ* < 1` 打通 `#2EC492` 梯度回路；右区并列对比 `K ≥ 2` 时的 `Softmax → Top-K → Renorm` 与 `Top-K → Softmax` 门控分布柱。
    - **双语锚点**：归一化先后顺序 · Normalization Order | 避免常数 1 断梯 · Non-Zero ∂L/∂z | 局部重归一化 · Top-K Renorm

58. **`deepseek_v3_sigmoid_affinity`**（Act 5.10 · `number`）
    - **视觉装置**：承接上一镜门控台并扩展至 `DeepSeek-V3` 的 `256` 细专家刻度尺：上方传统全局 `Softmax` 将 `8` 个同时匹配的专家压扁成互相争抢的矮柱（`opacity: 0.22`）；下方切换为 `256` 路彼此独立的 `#19B5FE` `Sigmoid σ(uᵀeᵢ)` S 型亲和度探针，`8` 根高匹配专家同时满格昂首立起，挑出 `Top-8` 后经 `#FFD43B` `gᵢ = sᵢ / ∑_{j∈Top8} sⱼ` 干净归一化输出。
    - **双语锚点**：256 路由挑 8 · 256 Routed Top-8 | 独立 Sigmoid 亲和度 · Sigmoid Affinity | 告别零和竞争 · Non-Zero-Sum

59. **`deepseekmoe_industry_blueprint`**（Act 5.11 · `prose`）
    - **视觉装置**：左右并立两座行业标准丰碑结构图：左座青色琉璃塔 `Dense Standard: Llama`（内标 `RMSNorm + SwiGLU + RoPE`），右座亮金琉璃塔 `MoE Standard: DeepSeekMoE / V3`（内标 `Fine-Grained + Shared + Top-K Gate`），下方引出三道翠绿演化光轨直连 `Qwen 3.5`、`GLM-5` 与 `Kimi`。
    - **双语锚点**：稠密标杆 Llama | 稀疏母版 DeepSeekMoE | 行业统一收敛 · Frontier MoE Standard

60. **`act5_bridge_to_collapse`**（Act 5.12 · `prose`）
    - **视觉装置**：镜头缓缓推入右座 `64` 细粒度专家阵列，底部接入标准交叉熵损失 `L_CE` 并按下启动脉冲：最初两秒各专家微光闪烁，紧接着一道诡异的 `#E84C5C` 珊瑚红漩涡向第 `3` 号专家急速聚拢，其余专家灯光逐排熄灭，在悬念高点切入第六幕。
    - **双语锚点**：静态蓝图就绪 · Blueprint Complete | 普通梯度失控 · Vanilla SGD Trap | 坍塌前夜 · Collapse Looms

---

## Act 6 · 路由坍塌与负载均衡数学：从辅助损失到 DeepSeek-V3 无损偏置 · Routing Collapse & Load Balancing

61. **`rich_get_richer_avalanche`**（Act 6.1 · `prose`）
    - **视觉装置**：4s 第六幕章卡后，纯黑 `#000000` 画布展开 `8` 根专家流量直方柱与上方路由向量内积圆盘：第 `1` 步 `E3` 因微小随机优势略高半格（`#FFD43B`），随即独自收获 `#2EC492` 前馈权重更新与路由器正向拉力箭头 `+∇e₃`；第 `2..50` 步快进演示正反馈雪崩——`E3` 暴涨成吞噬 `95%` 词元流的巨型 `#E84C5C` 珊瑚红垄断柱（故障态完整停留 `4.0s`）。
    - **双语锚点**：正反馈雪崩 · Positive Feedback Loop | 赢家通吃 · Rich-Get-Richer | 路由坍塌 · Routing Collapse

62. **`olmoe_two_expert_collapse_proof`**（Act 6.2 · `number`）
    - **视觉装置**：切入本幕唯一一次浅米白 `#F2F1EC` 真实文献消融卡片（`1px #C8C6BE` 细框，右下角 `18px` 宋体标注 `Muennighoff et al., 2024`）：上半幅对比拿掉负载均衡后验证损失陡然飙高；下半幅并列两张 `64` 专家负载热力色带——左图 `No Load Balancing` 整片画布被 `#FFD43B` 黄与 `#F462C0` 粉区区 `2` 个专家彻底霸屏（`62` 个死专家梯度恒为 `0`），右图 `With Load Balancing` 则均匀点亮全部 `64` 道彩带。
    - **双语锚点**：零梯度饿死 · Dead Experts (∇=0) | 100% 涌入 2 专家 · 2-Expert Stampede | OLMoE 破坏消融

63. **`noisy_topk_stochastic_history`**（Act 6.3 · `prose`）
    - **视觉装置**：0.4s 回到纯黑路由打分台，回放早期随机探索方案：先在路由柱顶叠加 `#DF5296` 品红高斯噪声波包 `H(x) + N(0,1)·Softplus(xW_noise)`（`Shazeer, 2017`）与 `#F25C3B` 乘性均匀抖动 `U(1−ε, 1+ε)`（`Switch, 2022`）；随后一道洁净清扫线抹去全部随机噪声项，右侧 `#2EC492` 无噪声确定性训练曲线反而更平稳地收敛至更低损失谷底。
    - **双语锚点**：高斯噪声门控 · Noisy Top-K | 乘性随机抖动 · Multiplicative Jitter | 去噪更稳更强 · Deterministic Wins

64. **`discrete_balance_gradient_question`**（Act 6.4 · `question`）
    - **视觉装置**：双区微积分困境装置：左区画出每个专家的离散词元计数阶跃函数 `fᵢ = (1/T) ∑ 1[i ∈ TopK]`（`#F25C3B` 直角折线），求导探针扫过水平阶梯面时全程跳出刺眼的 `#E84C5C` `∂fᵢ / ∂W_router = 0`；右区悬停待填写的可微辅助损失槽位 `L_aux = ?`，尾音落下时底部中央点亮 `#FFD43B` 金色圆弧思考计时器。
    - **双语锚点**：实际派发占比 · Hard Fraction fᵢ | 阶跃导数为零 · Zero Derivative | 如何可微惩罚？ · Differentiable Penalty?

65. **`switch_auxiliary_loss_construction`**（Act 6.5 · `number`）
    - **视觉装置**：右区空槽正式点亮 Switch 负载均衡损失 `L_aux = α N ∑_{i=1}^N fᵢ Pᵢ`！下方整齐上下对齐两排 `8` 专家 A 类实心条：上排 `#F25C3B` 橙色硬计数柱 `fᵢ (stop_grad)` 阶梯跳动，下排 `#19B5FE` 青蓝软概率均值柱 `Pᵢ = (1/T) ∑ s_{t,i}` 光滑连续可微；两排逐列垂直相乘求和，均匀态 `fᵢ = Pᵢ = 1/N` 处标出极小基准刻度 `1.0`。
    - **双语锚点**：L_aux = αN ∑ fᵢPᵢ | 硬占比常数 · Hard fᵢ (Stop-Grad) | 软概率均值 · Soft Mean Pᵢ

66. **`exact_gradient_equilibrium_reveal`**（Act 6.6 · `reveal`）
    - **视觉装置**：双区联动迎来第六幕核心数学高潮：上方公式对 `Pᵢ` 现场求偏导，`fᵢ` 作常数保留，瞬间亮出 `#FFD43B` 亮金精确导数 `∂L_aux / ∂Pᵢ = α N fᵢ`！下方 `8` 根专家柱立即化身动态力学天平：最拥挤的高柱顶端生出最粗壮的 `#E84C5C` 向下负梯度重锤 `-αNfᵢ` 将其强力压回，冷清矮柱几乎不受压；与底部 `#2EC492` 语言建模向上推力迎头相抵，全部 `8` 根专家柱迅速平齐稳定在 `1/N` 均衡线上！
    - **双语锚点**：精确偏导揭晓 · ∂L_aux/∂Pᵢ = αNfᵢ | 越挤下压越猛 · Crowding Feedback | 动态力学平衡 · Dynamic Equilibrium

67. **`interference_dilemma_alpha`**（Act 6.7 · `prose`）
    - **视觉装置**：延续力学天平舞台并在顶部装入超参数旋钮 `α`：向左拧至过小值时，专家柱重新冷热失衡，最慢的 `#E84C5C` 过载 GPU 拖住整排同步屏障；向右拧至过大值时，粗暴的紫色 `#B87BFF` `∇L_aux` 反向箭头倒灌进主干隐藏向量 `uₜ`，强行把原本奔向最佳专精专家的词元扭向不对口槽位，右侧困惑度读数反跳恶化。
    - **双语锚点**：梯度倒灌干扰 · Gradient Interference | α 过大伤精度 · Hurts Perplexity | α 过小拖慢集群 · Straggler GPUs

68. **`deepseek_v2_device_comm_balance`**（Act 6.8 · `prose`）
    - **视觉装置**：镜头拉远将 `16` 座细专家框入 `2` 台物理节点 `Device 0` 与 `Device 1`（`2px #58C4DD` 大琉璃框）：节点内部允许单专家柱保留高矮错落的专精自由度（温和单专家 `α_exp`），而在两台设备总负载柱与跨节点网卡接收带宽条之间架起坚固的 `#2EC492` 翠绿天平 `Device & Comm Balance`，消除单机木桶短板。
    - **双语锚点**：设备级均衡 · Device-Level Balance | 通信带宽均衡 · Comm Balancing | 敬畏硬件拓扑 · Respect the System

69. **`deepseek_v3_aux_loss_free_reveal`**（Act 6.9 · `reveal`）
    - **视觉装置**：0.4s 切入 `DeepSeek-V3` 无辅助损失路由电路剖面：彻底剪断从均衡器连向主干的反向梯度线！入口分出两条平行轨道——上轨「选拔轨」将原始亲和度 `sᵢ` 加上一枚独立可调的 `#FFD43B` 亮金小滑块 `+ bᵢ` 送入 `Top-K(sᵢ + bᵢ)` 决定入选名单；下轨「加权轨」直接取纯净无偏的 `#19B5FE` 原始 `sᵢ` 乘上胜出专家输出 `gᵢ · FFNᵢ(u)`，实现主干零干扰（角标 `Wang et al., 2024`）！
    - **双语锚点**：无辅助损失均衡 · Aux-Loss-Free | 选拔加偏置 · Top-K(sᵢ + bᵢ) | 加权保纯净 · Clean Gate sᵢ

70. **`online_bias_thermostat_and_guard`**（Act 6.10 · `number`）
    - **视觉装置**：放大 `+ bᵢ` 滑块旁的在线恒温器闭环回路：批次统计条高于均线时触发 `#E84C5C` `bᵢ ← bᵢ − γ` 下调滑块，低于均线时触发 `#2EC492` `bᵢ ← bᵢ + γ` 上推滑块，多步迭代后流量平滑归中；右下角低调标出一枚极细的 `#58C4DD` 序列级保险丝 `Tiny Seq Guard (α = 10⁻⁴)` 兜底极端单文档偏斜。
    - **双语锚点**：在线恒温器微调 · bᵢ ← bᵢ ∓ γ | 序列级微弱保险丝 · Tiny Seq Guard | 更优困惑度 · Lower Perplexity

71. **`universal_topk_balance_pattern`**（Act 6.11 · `prose`）
    - **视觉装置**：镜头拉远在纯黑画布上并排点亮三座共享同一枚金色心脏 `Top-K + Balancing` 的现代架构模块：左座 `#19B5FE` `DSA (Sparse Token Indexing)`、中座 `#2EC492` `MoE (Sparse FFN Routing)`、右座 `#B87BFF` `H-Net (Dynamic Byte Chunking)`，三束同频脉冲揭示跨领域离散路由原语的大一统。
    - **双语锚点**：通用架构原语 · Universal Primitive | DSA · MoE · H-Net | 离散选通大一统 · Balanced Top-K

72. **`act6_bridge_to_systems_finale`**（Act 6.12 · `prose`）
    - **视觉装置**：三座模块收拢化作一台 `671B` 巨型稀疏模型晶格，向下缓缓落入由数千张扁平 GPU 与高速光纤织成的集群底座，跨卡通信脉冲、排队缓冲区与半精度火花相继亮起，推开最终幕大门。
    - **双语锚点**：671B 巨型规模 | 万卡集群落地 · Cluster Reality | 终幕系统合流 · Finale Synthesis

---

## Act 7 · MoE 系统工程、训练稳定性与 DeepSeek-V3 终极合流 · Systems, Stability, Upcycling & DeepSeek-V3

73. **`expert_parallelism_scaling_axis`**（Act 7.1 · `prose`）
    - **视觉装置**：4s 第七幕章卡后，纯黑 `#000000` 画布左区展开三维正交并行坐标轴：`Data Parallel` 撞上批大小上限红线，`Tensor / Pipeline Parallel` 撞上层切分上限红线，随即第三根 `#FFD43B` 亮金正交轴 `Expert Parallel (EP)` 破壁而出！右区 `4` 张跨节点 GPU 各自驻留完整未切碎的 `#2EC492` 专家矩阵，上方净空通道以 `#19B5FE` 双向交叉光束动态演绎 `All-to-All Dispatch` 与 `All-to-All Combine`。
    - **双语锚点**：三维扩展瓶颈 · DP & MP Ceilings | 专家并行 · Expert Parallelism (EP) | 全对全派发合并 · All-to-All Dispatch/Combine

74. **`nemotron3_latent_moe_compression`**（Act 7.2 · `prose`）
    - **视觉装置**：聚焦跨节点 `All-to-All` 光纤瓶颈并接入英伟达 `Nemotron 3` 降维管道：底部 `#FFFFFF` 全宽残差主干上，本地 `#2EC492` `Shared Expert` 原位取用全宽向量零通信；发往远端节点的路由支路先穿过一座 `#FFD43B` 亮金梯形降维漏斗 `Down-Project` 压成纤细高速窄束跨越网卡，落地算完专家后再经升维漏斗还原回主干。
    - **双语锚点**：跨网带宽瓶颈 · Interconnect Tax | 潜空间降维路由 · Latent MoE Down-Project | 保全主干宽度 · Full Residual Width

75. **`batch_nondeterminism_question`**（Act 7.3 · `question`）
    - **视觉装置**：上下分屏重现推理悬案（锁定标签 `Temperature = 0.0 · Greedy`）：上屏 `03:00 AM` 单用户请求亮青词元顺畅穿过专家槽吐出 `#2EC492` 完美代码；下屏 `12:00 PM` 同一句亮青提示词与大批 `#DF5296` 品红陌生并发请求同批涌入，输出端竟突然跳出 `#E84C5C` 珊瑚红乱码错解！底部中央点亮高可见度 `#FFD43B` 金色圆弧思考计时器。
    - **双语锚点**：零度贪心解码 · Temp = 0 Greedy | 高峰期输出劣化 · Peak-Hour Corruption | 跨用户串扰之谜？ · Cross-User Bug?

76. **`token_dropping_to_megablocks_reveal`**（Act 7.4 · `reveal`）
    - **视觉装置**：推镜揭开下屏热门专家 `Expert 0` 的刚性定长排队槽（标有 `#E84C5C` `Capacity Factor Cap`）：品红并发词元率先填满队列，后到的亮青用户词元被硬生生挤落槽外、化作刺眼的 `#E84C5C` `0000` 全零向量原路退回！随即画布右半切换为 `#2EC492` `MegaBlocks (Dropless dMoE)`：不等长专家负载自动拼装成紧致发光的分块稀疏对角矩阵（A 类实心块），在 GPU 张量核心上实现零丢弃满速通过（角标 `Gale et al., 2023`）！
    - **双语锚点**：静默丢词元返零 · Silent Token Dropping | 批内随机性 · Batch Non-Determinism | 无丢弃块稀疏 · MegaBlocks Dropless

77. **`st_moe_fp32_and_z_loss`**（Act 7.5 · `number`）
    - **视觉装置**：切入本幕唯一一次浅米白 `#F2F1EC` 真实稳定性文献卡片（`1px #C8C6BE` 细框，右下角 `18px` 宋体标注 `Zoph et al., 2022; Muennighoff et al., 2024`）：左半框出路由混合精度铁律——庞大专家矩阵保持 `BF16 / FP8`，唯独给敏感的 `Router exp(z)` 套上 `#19B5FE` `float32` 高精护盾与 `#FFD43B` `L_z = (log ∑ exp zᵢ)²` 限幅锁；右半实测训练曲线从满屏 `#E84C5C` 爆炸尖刺瞬间化为 `#2EC492` 平滑收敛轨迹。
    - **双语锚点**：路由器升 float32 · Selective FP32 Router | 路由器 Z-Loss · Router Z-Loss | 抚平损失尖刺 · Eliminate Loss Spikes

78. **`finetuning_overfitting_and_fixes`**（Act 7.6 · `number`）
    - **视觉装置**：0.4s 回到纯黑 `#000000` 微调对照实验台：上半区并列 `GLUE` 小数据集曲线——左图 `Dense` 训练与验证紧贴同行，右图 `Sparse MoE` 训练线贴底而验证线高高翘起，中间填充 `#E84C5C` 半透明过拟合剪刀口（`fillOpacity: 0.34`）；下半区点亮两套工程处方：左方给稀疏专家挂上冰蓝锁扣仅调 `#19B5FE` `Attention Layers`，右方注入 `#FFD43B` `1.4M SFT Examples` 海量数据流压合泛化鸿沟。
    - **双语锚点**：小数据剧烈过拟合 · GLUE Overfitting | 冻结专家调注意力 · Freeze MoE, Tune Attn | 140 万样本解药 · 1.4M SFT Scale

79. **`sparse_upcycling_history_and_shift`**（Act 7.7 · `number`）
    - **视觉装置**：演绎 `Sparse Upcycling` 克隆分化动画（角标 `Komatsuzaki et al., 2022`）：左侧 `1` 块已训好的 `#2EC492` 翠绿稠密 FFN 横向克隆复制出 `8` 份同卵副本，顶部接入 `#FFD43B` 随机初值路由器；随着词元流持续冲刷，各副本渐渐染上 `#19B5FE`、`#B87BFF`、`#F25C3B` 差异化专精色彩。底部并列标出 `MiniCPM (2.4B → 13.4B)` 与 `Qwen (1.8B → 1.5-MoE A2.7B)`，右端则立起现代主流 `#FFD43B` `Train MoE From Scratch` 旗帜。
    - **双语锚点**：稀疏升级克隆 · Sparse Upcycling | MiniCPM 2.4B→13.4B & Qwen A2.7B | 原生从零预训练 · Native Scratch MoE

80. **`deepseek_v1_v2_v3_lineage`**（Act 7.8 · `prose`）
    - **视觉装置**：横贯画布升起三座递进演化的扁平架构方尖碑：`DeepSeekMoE (V1)` 点亮 `#19B5FE` 细粒度 + 共享专家 + Switch 辅助损失底座；`DeepSeek-V2` 叠加上 `#2EC492` 二共享一百六十路由 + 设备与通信均衡护甲；`DeepSeek-V3 (671B Total · 37B Active)` 登顶焕新为璀璨的 `#FFD43B` `256` 细专家 + 无辅助偏置 `bᵢ` + `Sigmoid Top-8` 门控。
    - **双语锚点**：V1 柏拉图原型 · V1 Platonic Ideal | V2 系统级均衡 · V2 Device & Comm | V3 671B/37B 无损巅峰

81. **`deepseek_v3_mla_decoupled_rope`**（Act 7.9 · `reveal`）
    - **视觉装置**：推镜进入 `DeepSeek-V3` 注意力层揭晓 `Multi-Head Latent Attention (MLA)`：左侧传统宽大的多头 `#E84C5C` `K, V` 缓存墙被一道斜向降维漏斗压缩成一根纤细高亮的 `#19B5FE` 低维潜在柱 `cₜ` 存入 `KV Cache`（按需上投影还原键值）；右侧针对 `RoPE` 旋转矩阵无法直接合并进低秩矩阵的冲突，单独切出一条精巧的 `#FFD43B` 亮金窄轨 `Decoupled Shared RoPE Key` 旁路携带位置旋转，完美闭环！
    - **双语锚点**：多头潜在注意力 · MLA | 缓存低维潜向量 · Compress to Latent cₜ | 解耦旋转位置维 · Decoupled RoPE

82. **`deepseek_v3_multi_token_prediction`**（Act 7.10 · `prose`）
    - **视觉装置**：镜头上移至 `DeepSeek-V3` 顶部输出层展示 `Multi-Token Prediction (MTP)`：主干隐藏流不仅向上预测 `#19B5FE` `t + 1`，更向右串联轻量预测模块同步预测 `#58C4DD` `t + 2` 与 `#B87BFF` `t + 3`。下半屏切换至推理加速态：MTP 串联头直接化身内置草稿器连吐候选词元，主模型单步并行扫过并亮起一排 `#2EC492` 翠绿验证通过勾号。
    - **双语锚点**：多词元联合预测 · Multi-Token Prediction | 前瞻表征增益 · Foresight Representation | 内置投机解码 · Built-In Speculative Decode

83. **`frontier_transformer_anatomy_2026`**（Act 7.11 · `prose`）
    - **视觉装置**：全景双塔 X 光透视对照：左侧 `2017 Vanilla Transformer` 压暗至 `opacity: 0.18`；右侧占安全区 68% 宽高的 `2026 Frontier Block` 全饱和璀璨点亮——上半座序列混合层内嵌 `Gated DeltaNet / Mamba-2 + DSA Top-K Indexer + MLA Latent Cache`（`#19B5FE` / `#58C4DD`），下半座通道混合层内嵌 `Shared + 256 Fine-Grained MoE + FP32 Sigmoid + Aux-Free bᵢ + MegaBlocks`（`#2EC492` / `#FFD43B`）。
    - **双语锚点**：2017 初代 vs 2026 前沿 | 混合与稀疏注意力 · Hybrid & Sparse Attn | 无损细粒度专家 · Aux-Free Fine MoE

84. **`unit1_finale_handoff_to_l05`**（Act 7.12 · `prose`）
    - **视觉装置**：镜头缓缓拉远，这台焕然一新的 `2026 Frontier Block` 严丝合缝嵌回 CS336 五大支柱首柱 `Pillar I · Basics`（串联 `L01 Tokenization · L02 FLOPs · L03 Modern Dense · L04 Hybrid & MoE` 全数点亮为 `#2EC492` 翠绿），右侧第二座立柱 `Pillar II · Systems (L05 GPUs, SRAM & Kernels)` 随即亮起 `#FFD43B` 亮金接力脉冲。旁白落音后背景轻柔退暗，中央浮现 `#FFD43B` 宋体主标题 `注意力变体与稀疏专家：Attention Alternatives & MoE` 与纯白副标 `CS336 · L04`，以 `1.00 → 1.03` 极轻推镜沉静定格 `1.5s` 后收黑。
    - **双语锚点**：第一支柱收官 · Pillar I Complete | 硬件友好稀疏性 · Hardware-Aware Sparsity | 下一讲 · L05 GPU Kernels
