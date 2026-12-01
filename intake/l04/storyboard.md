# 分镜 · L04 全片（注意力变体与稀疏专家：Attention Alternatives & MoE）

> 严格遵循 `VISUAL_CONSTITUTION_v2.md`（纯黑画布 `#000000`、16+1 合法 3B1B 色板、A 类纯数据实心高饱和 + 1px `#FFFFFF` 描边、B 类载字容器通透琉璃 `fillOpacity 0.30–0.42` + 2px 描边 + `#FFFFFF` 纯白字；禁止圆角 PPT 卡片、3D 立方体、汉字 `Write` 动画、单帧超 20 汉字非公式说明及所有禁用制作标签）。
> 全片 **6 幕 · 39 意群**，目标成片 **16–18 分钟**（60 fps，总片头 5s 接在 Act 1 核心问句之后；Act 2–6 起各配 4s 章卡；每幕关键揭晓留 1.5s 呼吸停顿，结尾第 39 意群定格 **1.5s** 后接 END）。
> Layer 2 浅米白 `#F2F1EC` 文献卡片严格控频（全片仅 3 次，间隔 ≥ 5 分钟）：Cue 09（ByteDance Seed/UCSC 混合比例曲线）、Cue 29（OLMoE 专家坍塌对比图）、Cue 34（ST-MoE / OLMoE 路由 Z-loss 稳定曲线）。

---

## 第一幕 · 二次复杂度高墙与乘法结合律（意群 1–6）

1. **`cold_open`（开场蓝图剖面）**
   - **视觉装置**：居中铺开现代 Transformer 单层扁平锐利结构块（B 类琉璃框架），上半部「注意力块 / Attention Block」（亮青 `#19B5FE`）与下半部「前馈网络 / MLP · FFN」（翠绿 `#2EC492`）沿垂直总线清晰分离；金色手术切线（`#FFD43B`）分别扫过两半，上下同时亮起展开脉冲，预告全片双线改造。
   - **双语锚点**：`Attention Block 注意力`、`FFN / MLP 前馈层`。
2. **`quadratic_wall`（双联增长坐标轴，延续主舞台）**
   - **视觉装置**：左侧对数纵轴时间线（`#666666` 细轴）展现上下文长度指数级跃升（`4K → 128K → 1M → 10M`）；右侧同步联动算力占比曲线：`FFN O(N)` 翠绿直线 `#2EC492` 缓升，`Attention O(N²)` 珊瑚红抛物线 `#E84C5C` 陡峭反超，交叉点亮金色标尺与面积阴影（`fillOpacity: 0.32`）。
   - **双语锚点**：`Context Length 上下文`、`O(N) 线性`、`O(N²) 平方`。
3. **`constant_factors`（局部混合条 + FlashAttention 吞吐柱）**
   - **视觉装置**：上方 8 层扁平层栈中 7 层呈亮青局部带状窗口（`Local`）、仅第 8 层呈金色全连接矩阵（`1 : 8 Global`）；下方 A 类实心柱对比 `PyTorch`（`30–40 TFLOP/s`，海蓝 `#29ABCA`）与 `FlashAttention`（`>2×`，亮金 `#FFD43B`），长序列处原生柱撞上珊瑚红 `OOM` 警戒线而 FlashAttention 继续延展，但右端 `5M–10M` 处二次斜率依旧压顶。
   - **双语锚点**：`1 : 8 Hybrid 局部混合`、`FlashAttention`、`30–40 TFLOP/s`、`5M–10M tokens`。
4. **`linear_question`（核心问句 + 1.5s 呼吸 + 5s 全局 OP）**
   - **视觉装置**：左右天平装置（横梁上方留净空）：左盘压着亮红 `O(N²)` 全对全网格，右盘亮着金色并行 GPU 矩阵乘阵列；屏幕中央以交错上浮呈现悬念问句，尾音留 `1.5s` 静默思考，随后切入 `5s` 全局总片头 OP（不另播 Act 1 章卡）。
   - **双语锚点**：`O(N²) → O(N)?`、`Parallel GPU 并行训练`。
5. **`associativity_flip`（双区联动：矩阵括号滑动 + 面积形变证明）**
   - **视觉装置**：上方 LaTeX 公式 $\rho(QK^\top)V$ 中 $\rho$ 被金色虚线框（`dashed #FFD43B`）抽离淡出（标注 `Lossy 有损`），括号随平滑推镜右移为 $Q(K^\top V)$；下方同步渲染真实矩阵比例矩形（A 类实心发光块）：左侧 $N \times N$ 巨型珊瑚红方块（`N ≈ 10⁶`）骤缩为右侧 $d_k \times d_v$ 精致亮青小方阵（`d ≈ 10³`），直观兑现 `O(N² d_k) → O(N d_k d_v)`。揭晓后留 `1.5s` 呼吸。
   - **双语锚点**：`Associativity 结合律`、`O(N² d_k)` → `O(N d_k d_v)`。
6. **`rnn_duality_minimax`（对偶双轨 + MiniMax-M1 7:1 层栈）**
   - **视觉装置**：延续上方 $Q(K^\top V)$ 舞台，向左展开为「训练并行矩阵乘 / Parallel Training」（亮青 `#19B5FE`），向右折叠成从左到右扫描词元的定长矩阵状态 $S_t = S_{t-1} + k_t v_t^\top$（翠绿 `#2EC492`，推理 `O(1)` 状态）；右侧亮出 `MiniMax-M1` 8 层混合栈（7 格亮青 `Linear` + 1 格亮金 `Softmax`），标出 `7 : 1 Hybrid`。
   - **双语锚点**：`Parallel ↔ Recurrent 对偶`、`State S_t 定长状态`、`MiniMax-M1 (7:1)`。

---

## 第二幕 · 门控状态空间与稀疏索引注意力（意群 7–13，前接 4s Act 2 章卡）

7. **`mamba2_gate`（状态矩阵遗忘门动画）**
   - **视觉装置**：复用意群 6 的绿色定长状态块 $S_{t-1}$，引入亮金调光旋钮门 $\gamma_t(x_t)$ 实时衰减旧状态像素亮度，再叠加新外积 $k_t v_t^\top$；底部引出一条淡青细虚线残差直通 $D_t v_t$（绕过状态块汇入 $y_t$）。用独立上方净空弧线标明 $\gamma_t$ 仅连自 $x_t$、不连自 $S_{t-1}$（保护对偶），角落锚定 `Nemotron 3` 混合层栈。
   - **双语锚点**：`Mamba-2`、`Forget Gate γ_t 遗忘门`、`Nemotron 3`。
8. **`gated_deltanet`（双区联动：键方向正交擦除几何）**
   - **视觉装置**：上方公式在 Mamba-2 基础上亮起洋红输入门 $\beta_t$ 与亮青投影器 $(I - \beta_t k_t k_t^\top)$；下方几何空间同步演示：旧状态向量沿当前键轴 $k_t$ 投下阴影并被一键擦除归零，随后写入新的 $\beta_t k_t v_t^\top$（亮金新向量）。底部微缩三标签汇聚箭头：`Gated DeltaNet` ← `Fast Weights` / `TTT`。揭晓后留 `1.5s` 呼吸。
   - **双语锚点**：`Gated DeltaNet`、`Key Erasure 键擦除`、`TTT 测试时训练`。
9. **`qwen_hybrid_tradeoff`（Qwen 3:1 层栈 + Layer 2 文献切面 #1）**
   - **视觉装置**：左侧展示 `Qwen3-Next / 3.5` 的 `3 : 1` 混合栈（3 格紫罗兰 `Gated DeltaNet #B87BFF` + 1 格亮金 `Full Attn`）与陡升的解码吞吐对比柱；右侧切入 **Layer 2 浅米白 `#F2F1EC` 文献卡片 #1**（右下角 `≥18px` 宋体标注 `ByteDance Seed & UCSC`），横轴由全注意力推向 `100% RNN`，高对比曲线展现低比例无损、高比例长文本 QA 断崖下滑，呼应有限状态压缩瓶颈。
   - **双语锚点**：`Qwen3-Next / 3.5 (3:1)`、`Hybrid Ratio 混合比`、`Finite State 有限状态`。
10. **`sparse_question`（反压缩悬念问句）**
    - **视觉装置**：清空画布 `0.4s`；中央并置两块对峙区域：左侧已被压扁发暗的定长方块（`Compressed State`，压暗至 `0.18`），右侧完整展开的万格长上下文词元带与发光 Softmax 透镜（`Exact Softmax`，全饱和），抛出第二幕核心提问，尾音留 `1.5s` 停顿。
    - **双语锚点**：`Exact Softmax 精确注意力`、`Zero Compression 不压缩?`。
11. **`deepseek_dsa`（闪电索引器两级漏斗）**
    - **视觉装置**：完整长上下文词元条横跨顶部，第一级「闪电索引器 / Lightning Indexer」（淡青 `#58C4DD` 轻薄过滤条）用低精度 ReLU 脉冲极速扫过全序列并点亮金色 `Top-K` 高分槽；被选中的 K 个词元垂直落入下方全精度 Softmax 注意力核（亮金 `#FFD43B`），其余 `N − K` 个词元压暗至 `opacity: 0.16`。揭晓后留 `1.5s` 呼吸。
    - **双语锚点**：`DSA 稀疏注意力`、`Lightning Indexer 闪电索引`、`Top-K`。
12. **`dsa_paradox_and_bolt_on`（精度分层 + 三阶段外挂时间轴）**
    - **视觉装置**：上方双精度标尺：左段低精低维粗筛（`Low-Precision Indexer`，海蓝 `#29ABCA`），右段高精 Softmax 细算（`Full-Precision Value Mix`，翠绿 `#2EC492`，避开珊瑚红 `FP4 Overflow` 红区）；下方水平三段训练轨道：`Short Pretrain` → `Long-Context Extension (+DSA Bolt-On)`（亮金外挂卡扣落位）→ `Post-Training`，底部轻量对照 `DeepSeek-V3.2` 与 `GLM-5`。
    - **双语锚点**：`Still O(N²) 仍为平方`、`Bolt-On Extension 扩展外挂`、`DeepSeek-V3.2 / GLM-5`。
13. **`bridge_to_moe`（Top-K 原语转场桥）**
    - **视觉装置**：将意群 11–12 中发光的金色 `Top-K` 选通门单独推镜居中放大，背景注意力矩阵淡出，下方的目标槽平滑变形为四个并排前馈专家模块轮廓，完成上半场到下半场的无缝物理衔接。
    - **双语锚点**：`Top-K Primitive 稀疏原语`、`Attention → MoE`。

---

## 第三幕 · 参数与算力解耦：稀疏专家模型（意群 14–19，前接 4s Act 3 章卡）

14. **`moe_mental_model`（Dense FFN → 4x MoE 对照拆解）**
    - **视觉装置**：左侧 1 块标准稠密前馈块（`1× Params · 1× FLOPs`，翠绿 `#2EC492`）；右侧并列 4 块同尺寸专家（`E1–E4`）与上方金色线性路由器 `Router`，1 个亮青词元进入路由器后仅点亮 `E2`（100% 饱和度），其余 `E1 / E3 / E4` 压暗至 `0.18`——顶部实时计数器清晰跳出 `4× Params` vs `1× FLOPs`。
    - **双语锚点**：`Dense FFN 稠密前馈`、`4× Params 参数`、`1× FLOPs 算力`。
15. **`moe_empirical_wins`（三组实证刻度板）**
    - **视觉装置**：同屏三列纯净 A 类数据视图（无 PPT 卡片框）：左区 Switch Transformer 阶梯下降曲线（专家数递增、损失单调下降）；中区 OLMoE 进度条对比（MoE 翠绿条以 `2×` 速度率先冲线）；右区激活参数 vs 质量散点：`Qwen 1.5-MoE (2.7B Active)` 亮金点稳压 `7B Dense` 基线，旁注 `DeepSeek-V2 / Llama 4 / GPT-OSS`。
    - **双语锚点**：`Switch (2022)`、`OLMoE ~2× Faster`、`2.7B Active > 7B Dense`。
16. **`expert_parallel_intro`（四卡专家并行拓扑）**
    - **视觉装置**：画布水平排布 4 块扁平 GPU 矩形框（`GPU 0–3`，B 类琉璃描边），每卡驻留独立专家分片；上方净空通道拉出亮青/亮金弧线表现 `All-to-All` 词元跨卡派发与回传，底部双条实时平衡仪显示 `VRAM ↓ · Aggregate FLOPs ↑` 与 `Comms ↑` 的权衡。角落极简划掉发暗的 `MoE-Attention` 支路。
    - **双语锚点**：`Expert Parallelism 专家并行`、`All-to-All Comms 跨卡通信`。
17. **`why_so_slow_adoption`（2022→2024+ 时间轴与三道暗礁）**
    - **视觉装置**：极简时间标尺从 `2022 Switch` 延伸至 `2024+ Frontier MoE`，中间竖起三道珊瑚红/橙红尖刺工程障碍条（A 类数据柱）：`Distributed Infra 分布式通信`、`Total VRAM 总显存`、`Training Instability 训练发散`。
    - **双语锚点**：`2022 → 2024+`、`VRAM 显存`、`Stability 稳定性`。
18. **`sparse_training_paradox`（训练期反事实盲区问句）**
    - **视觉装置**：将 4 个专家排成一列，当前训练词元仅沿金色实线击中 `E2` 并冒出翠绿反向梯度箭头；而 `E1 / E3 / E4` 罩在暗态虚线盲区内（亮起金色 `?` 标记 `Unobserved 未观测`），抛出第三幕核心提问，尾音留 `1.5s` 停顿。
    - **双语锚点**：`Sparse Training 稀疏训练`、`Counterfactuals 反事实盲区`。
19. **`naive_token_router`（真实词元微缩路由阵列）**
    - **视觉装置**：铺开 5 行真实微缩多语种/标点词元流（如 `,` `；` `()` `日本語` `∑` `def`），经单一轻薄线性矩阵 `W_router`（亮青 `1 Matmul`）瞬间折射到对应专家桶；画布右侧将虚构的“医学 / 法律”标签压暗划除，聚焦高亮真实落入各专家的标点与非英语字符簇。
    - **双语锚点**：`Token-Level 词元级`、`Single Matmul 单层线性`、`Punctuation / Scripts 标点与字符`。

---

## 第四幕 · MoE 设计空间：路由、细粒度与共享专家（意群 20–24，前接 4s Act 4 章卡）

20. **`token_vs_expert_choice`（三种二分图匹配对比）**
    - **视觉装置**：左侧 6 个词元点、右侧 4 个专家点，连续切换三种连线力学：1. `Token Choice`（每个词元射出 K 条亮金箭头，胜出高亮）；2. `Expert Choice`（每个专家反向吸纳固定槽位，次要压暗）；3. `Linear Assignment`（全局密织双向成本网，标红 `Too Costly`）。底部简洁展示 OLMoE 对比条：`Token Choice` 验证损失更低。
    - **双语锚点**：`Token Choice 词元选专家`、`Expert Choice`、`Linear Assignment`。
21. **`routing_zoo`（三条路由轨道实效天平）**
    - **视觉装置**：三条平行测试轨道：顶轨 `Learned Top-K`（亮金，损失最低、胜出）；中轨 `Hash Routing`（淡青，固定哈希散列却意外跑赢灰色 `Dense` 虚线）；底轨 `RL / Bandit`（珊瑚红，抖动的策略梯度波形展示高方差与高开销）。
    - **双语锚点**：`Top-K Softmax`、`Hash Routing 哈希路由`、`RL / Bandit 强化学习`。
22. **`topk_equation`（双区联动：Top-K 路由计算流）**
    - **视觉装置**：上方公式逐步点亮 $s = \mathrm{Softmax}(u^\top e_i)$ → $g_i = \mathrm{TopK}(s)$ → $y = u + \sum_i g_i \mathrm{FFN}_i(u)$；下方同步流动真实数值条：8 根专家打分柱中最高 2 根亮金保留并加权汇总，其余 6 根归零变暗，再与底部白色残差直通线汇合。
    - **双语锚点**：`Inner Product 内积`、`Top-K Gates 门控`、`Residual 残差流`。
23. **`fine_grained_shared`（GShard 粗粒度 → DeepSeekMoE 细粒度+共享专家变形）**
    - **视觉装置**：左半舞台为 GShard 风格 `16` 块粗大专家（内部重复泛起相同灰白斑纹表示知识冗余）；向右执行流畅几何切分动画：大专家被利落切成密集细粒度小块（亮青 `#19B5FE`），同时最左侧亮起 2 块常驻翠绿「共享专家 / Shared Experts」绕开路由器直连输出，右侧细粒度专家立刻分化出纯净鲜明的高饱和专精色块。揭晓后留 `1.5s` 呼吸。
    - **双语锚点**：`16 Coarse 粗粒度` → `Fine-Grained 细粒度`、`Shared Experts 共享专家`。
24. **`deepseek_template`（消融增益柱 + 行业蓝本树）**
    - **视觉装置**：左侧 A 类分组柱对比 DeepSeek 消融（`GShard` → `+Fine-Grained` → `+Shared`，在 `TriviaQA` 与 `NQ` 上亮金柱跃升），旁以柔和淡青角注标明 `OLMoE: Fine-Grained ✔ / Shared ~` 的学术交叉印证；右侧演化箭头并列：`Llama → Dense Standard` 与 `DeepSeekMoE → Qwen 3.5 / GLM-5`，并标注共享专家每卡复制（`Replicated`）。
    - **双语锚点**：`TriviaQA / NQ`、`Replicated 副本免通信`、`DeepSeekMoE Blueprint`。

---

## 第五幕 · 驯服训练：专家坍塌与负载均衡的梯度魔法（意群 25–30，前接 4s Act 5 章卡）

25. **`expert_collapse`（马太效应坍塌实时模拟）**
    - **视觉装置**：8 个专家直方柱起始等高（均占 12.5%）。随着训练步数推进，偶发领先的 `E2` 与 `E5` 吸收亮金梯度脉冲迅速暴涨成两根珊瑚红巨柱，吞噬 >90% 词元流；其余 6 个专家一路萎缩发暗直至归零停摆（故障态停留 `≥ 3.5s`）。揭晓后留 `1.5s` 呼吸。
    - **双语锚点**：`Expert Collapse 专家坍塌`、`Rich-Get-Richer 马太效应`。
26. **`noisy_gating_history`（噪声扰动历史回放与退场）**
    - **视觉装置**：复用上方路由打分柱，先在柱顶叠加抖动的高斯噪波（`Shazeer Noisy Top-K`，洋红 `#DF5296`）与均匀乘性抖动带（`Switch Jitter`，橙红 `#F25C3B`）帮助平局切分；随后噪声层被一键扫除归零，右侧收敛曲线反而变得更加平稳、终值更低。
    - **双语锚点**：`Noisy Top-K 噪声门控`、`Multiplicative Jitter`、`No Noise 更稳`。
27. **`load_balance_loss`（双指标联立对照）**
    - **视觉装置**：上方亮出 Switch 辅助损失 $L_{\text{aux}} = \alpha N \sum_{i=1}^{N} f_i P_i$；下方同步展开两条对齐的 8 格色条：上排 A 类硬计数柱 `f_i`（词元实际占比，阶梯跳动，橙红 `#F25C3B`），下排软概率柱 `P_i`（路由器平均概率，平滑连续，亮青 `#19B5FE`），逐列垂直点乘汇入总损失值。
    - **双语锚点**：`f_i Token Fraction 实际占比`、`P_i Router Prob 路由概率`、`L_aux 均衡损失`。
28. **`gradient_magic`（双区联动：偏导揭晓与力学平衡）**
    - **视觉装置**：上方公式执行一步干净求导：$\frac{\partial L_{\text{aux}}}{\partial P_i} = \alpha N f_i$（亮金高光）；下方同步驱动动态力场动画：最拥挤的珊瑚红高柱上方立刻生出最粗的向下负梯度箭矢将其压回，冷清低柱几乎不受压；与底部绿色语言建模正向推力相遇，8 根专家柱迅速收敛到均匀跃动的健康稳态。揭晓后留 `1.5s` 呼吸。
    - **双语锚点**：`∂L_aux / ∂P_i = α N f_i`、`Negative Pressure 负反馈压平`。
29. **`olmoe_collapse_proof`（Layer 2 文献切面 #2：OLMoE 消融铁证）**
    - **视觉装置**：切入 **Layer 2 浅米白 `#F2F1EC` 文献卡片 #2**（右下角 `≥18px` 宋体标注 `Muennighoff et al., 2024 (OLMoE)`）：上方双曲线对照有无负载均衡的验证损失差距；下方并列两幅专家利用率色带——左图「无均衡 / No Aux Loss」几乎全被黄粉双色（仅 `2` 个专家）霸屏，右图「有均衡 / With Aux Loss」彩虹般均匀铺满所有专家。
    - **双语锚点**：`No Aux Loss → 2 Experts`、`With Aux Loss → Balanced`。
30. **`device_and_aux_free`（设备级均衡 + DeepSeek-V3 偏置微调）**
    - **视觉装置**：切回纯黑舞台：左半展示 `DeepSeek-V2` 将 8 专家按 2 张 GPU 分组，在跨卡层面加挂温和翠绿天平（`Device Balance`）；右半展示 `DeepSeek-V3` 断开辅助损失对主梯度的干扰线，改为在路由器打分旁挂载可实时微调的小滑块 `+b_i`（`Aux-Loss-Free Bias`），底部三图标呼应 `Top-K + Balance` 原语：`MoE` · `DSA` · `H-Net`。
    - **双语锚点**：`Device Balance 设备均衡`、`Aux-Loss-Free 无辅助损失`、`MoE / DSA / H-Net`。

---

## 第六幕 · 系统协同、稳定性与 DeepSeek V1→V3 全景合流（意群 31–39，前接 4s Act 6 章卡）

31. **`ep_and_sparse_matmul`（三维并行坐标 + 块稀疏张量核）**
    - **视觉装置**：左侧 3 条正交扩展轴逐一拉长至上限再点亮第三轴：`DP (Batch Cap)`、`MP (Cut Cap)`、`EP (Expert Axis)`（亮金）；右侧对比单卡执行模式——左边 16 个松散小方块逐个排队（低利用率发暗），向右瞬间拼合为紧致发光的「块稀疏矩阵 / Block-Sparse Matmul」（亮青实心对角块阵）全速扫过 GPU 算力阵。
    - **双语锚点**：`DP / MP / EP 三维并行`、`Block-Sparse Matmul 块稀疏乘`。
32. **`nemotron_comm_compression`（Nemotron 3 跨卡降维管道）**
    - **视觉装置**：画布展现宽阔的白色残差总线：本地「共享专家 / Shared」（翠绿）直接取用全宽向量零通信；发往远端 GPU 的路由支路先经亮金梯形降维投影（`Down-Project`）压缩成纤细高速光束穿过跨卡链路，到达目标专家后再升维还原，直观呈现通信量骤降。
    - **双语锚点**：`Nemotron 3`、`Local Shared 全宽`、`Down-Project 降维通信`。
33. **`token_dropping_to_dropless`（队列溢出丢词元 → MegaBlocks 无丢弃）**
    - **视觉装置**：上下双轨对照：上轨「旧式定长队列 / Fixed Capacity」——用户 A（亮青）与用户 B（洋红）的词元同时涌入热门专家槽，容量红线一到，用户 A 的词元被硬生生挤出队列变成珊瑚红 `0` 向量（停留展示跨用户随机干扰）；下轨切换为 `Dropless · MegaBlocks`，动态块槽弹性承接全部词元，绿灯零丢弃通过。
    - **双语锚点**：`Token Dropping 静默丢弃`、`Batch Stochasticity`、`Dropless (MegaBlocks)`。
34. **`router_stability`（路由器 `FP32` 护盾 + Layer 2 文献切面 #3）**
    - **视觉装置**：左侧放大路由 Softmax 的 `exp(z) / Σ exp(z)`，低精输入处冒出珊瑚红溢出火花，随即套上亮青 `float32` 护盾与金色 `Z-loss` 限幅框稳住数值；右侧切入 **Layer 2 浅米白 `#F2F1EC` 文献卡片 #3**（右下角 `≥18px` 宋体标注 `Zoph et al., 2022; OLMoE, 2024`），上下对比无 Z-loss 剧烈尖刺曲线与加 Z-loss 后的平滑曲线。
    - **双语锚点**：`Router FP32`、`Router Z-Loss`、`Loss Spikes 尖峰消除`。
35. **`finetuning_overfit`（微调过拟合剪刀口与双解药）**
    - **视觉装置**：居中双面板对照 GLUE 下游微调曲线：左侧 `Dense`（训练绿线与验证青线紧贴收敛），右侧 `Sparse MoE`（训练曲线骤降而验证曲线上扬，拉出半透明珊瑚红大剪刀口 `fillOpacity: 0.32`）；下方并列点亮两种工程解药：`Tune Attention / Non-MoE`（亮青锁定专家）与 `1.4M Examples`（亮金大数据集拉回泛化差距）。
    - **双语锚点**：`Fine-Tuning Overfit 微调过拟合`、`Tune Attention 仅调注意力`、`1.4M Examples`。
36. **`sparse_upcycling`（稠密 MLP 克隆分化动画）**
    - **视觉装置**：左侧 1 块已训练好的翠绿稠密 MLP 块执行克隆分裂动画，横向展开为多份完全相同的副本，上方接入随机初始化的金色路由器 `Random Router`；随着词元流持续冲刷，各副本按不同染色渐渐分化成各具专长的亮青/洋红/紫罗兰专家块，底部并列历史实测刻度：`MiniCPM 2.4B → 13.4B` 与 `Qwen 1.8B → A2.7B`。
    - **双语锚点**：`Sparse Upcycling 稀疏升级`、`MiniCPM 2.4B→13.4B`、`Qwen 1.8B→A2.7B`。
37. **`deepseek_evolution`（DeepSeek V1 → V2 → V3 演进阶梯）**
    - **视觉装置**：三座扁平锐利架构塔由左向右递进点亮（复现每代核心模块积木）：`V1`（细粒度+共享+Top-K+Aux Loss）、`V2`（叠加翠绿设备/通信均衡底座）、`V3`（换装亮金无辅助偏置+Sigmoid 归一化门控），清晰呈现算法向系统演进的完整脉络。
    - **双语锚点**：`DeepSeek V1` → `V2 (Sys Balance)` → `V3 (Aux-Free + Sigmoid)`。
38. **`mla_and_mtp`（DeepSeek-V3 双系统明珠：MLA 与 MTP）**
    - **视觉装置**：左半展示 `MLA`：高维 `K, V` 缓存墙被压成一根纤细发光的亮青潜在柱 `c_t` 存入 KV Cache，旁边独立一条金色窄轨承载非潜在 `RoPE` 旋转位置；右半展示 `MTP`：隐藏态同时向右上分叉出 `t+1, t+2, t+3` 多词元预测头，并亮起翠绿并行验证钩（`Speculative Decode`）。揭晓后留 `1.5s` 呼吸。
    - **双语锚点**：`MLA 潜在压缩 (c_t + RoPE)`、`MTP 多词元预测`、`Speculative Decode`。
39. **`closing_synthesis`（全景回望与 1.5s 沉静定格 → END）**
    - **视觉装置**：镜头拉远回到意群 1 的现代 Transformer 完整双半结构块，此时它已彻底焕新：上半注意力块内流淌着混合状态空间、稀疏 Top-K 索引与 MLA 潜在缓存（亮青/紫罗兰）；下半前馈块内整齐排列着共享与细粒度稀疏专家阵列（翠绿/亮金），总参数光环远宽于流动的纤细算力光束。最后一句落音后保持极轻 `1.00 → 1.03` 推镜并沉静定格 **`1.5s`**，淡黑接 END。
    - **双语锚点**：`Hybrid & Sparse Attention`、`Sparse MoE FFN`、`Capacity ⊥ FLOPs`。
