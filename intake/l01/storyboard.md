# 分镜 · L01 完整原课 42 分钟正片版（课程全景与分词：把字拼成词元）

> **体量与风格**：7 幕 · 84 镜 · 约 42 分钟完整 3Blue1Brown 深度正片。严格遵守 `VISUAL_CONSTITUTION_v2.md` 与 `pipeline/check_palette.py`（纯黑底 `#000000` + 16+1 标准 3B1B 色板），**英文原声 (`Orus`) + 纯中文字幕 + 画面关键术语中英对照**。完整保留既有 `lectures/l01/` 全部 23 个核心分词镜号以便直接复用与扩展。

---

## Act 1 · 抽象的代价与从零构建的哲学 · Leaky Abstractions & Building From Scratch

1. **`abstraction_ladder`**（Act 1.1 · `prose`）
   - **视觉装置**：纯黑 #000000 画布中央立起三层锐利直角琉璃结构栈（fillOpacity: 0.34，2px 高饱和描边），自下而上依次对应 2016 从零训练循环（#19B5FE 青蓝）、2018 BERT 预训练微调（#2EC492 翠绿）与 2026 提示词接口及编程智能体零样本代码流（#FFD43B 亮金）。镜头随口播逐级上移聚光，顶层保持 opacity: 1.0 饱和高亮并实时滚动 Python 生成片段，下方的张量与梯度层同步压暗至 opacity: 0.16，直观拉开顶层调用与底层算子之间的断层距离。
   - **双语锚点**：抽象阶梯 · Abstraction Ladder | 预训练微调 · Fine-Tuning | 零样本生成 · Zero-Shot Agent

2. **`leaky_abstractions`**（Act 1.2 · `prose`）
   - **视觉装置**：复用上一镜的三层直角结构栈，一条真实失败提示词脉冲撞击顶层 #FFD43B 框体，顶板随即裂开锐利的 #E84C5C 珊瑚红缝隙并向下渗漏。伴随拆开整套技术栈的口播，顶层盖板向两侧平移退场，底层原本压暗的词元切分格、注意力矩阵、梯度流与 GPU 核函数层由下至上逐层恢复 opacity: 1.0 高亮（#19B5FE 与 #2EC492），右侧同步展开宽阔的设计空间坐标扇区。
   - **双语锚点**：有漏抽象 · Leaky Abstractions | 设计空间 · Design Space | 全栈拆解 · Tear Up the Stack

3. **`industrialization_blackbox`**（Act 1.3 · `number`）
   - **视觉装置**：0.4s 清空画布后展开对数成本与算力横轴装置：左侧实心 #29ABCA 柱标出 2023 年 GPT-4（1.8T 参数、1 亿美元），右侧实心 #FFD43B 巨型阵列铺开 2026 年 10 亿美元预算与 200,000 × H100 密集晶格（fillOpacity: 0.88，1px #FFFFFF 锐利分隔）。右上方落下通透 #E84C5C 珊瑚红封锁框，浮现报告原句 "no further details about the architecture (including model size), hardware, training compute, dataset construction..."，右下角 18px 宋体标注 OpenAI, 2023。
   - **双语锚点**：工业化壁垒 · Industrialization | 200,000 × H100 | 技术黑箱 · Closed Details

4. **`scale_flops_shift`**（Act 1.4 · `number`）
   - **视觉装置**：复用参数规模横轴并推镜聚焦 <1B 至 175B 区间，上方生长出两根等高实心算力占比宽柱（fillOpacity: 0.86，1.5px #FFFFFF 分隔线）。左侧小模型柱内，#F25C3B 亮橙色 MLP 区块停在 44%，#19B5FE 青蓝色注意力与其他开销占 56%；随着规模滑块向右推至 175B，右侧柱内 #F25C3B 实心区急速向上扩张至 80%，直观呈现优化重心的迁移（角标 Roller, 2022）。
   - **双语锚点**：多即不同 · More Is Different | MLP 算力占比 · MLP FLOPs | 44% → 80% (175B)

5. **`emergent_abilities`**（Act 1.5 · `prose`）
   - **视觉装置**：保留底部对数算力横轴（10^18 至 10^24 FLOPs），算力占比柱退场后铺开算术、词序还原与多步推理三条评估曲线。左侧四个数量级区间内，三条曲线紧贴 #666666 随机基线虚线平直爬行（压暗至 opacity: 0.20）；当金色扫描线越过右侧临界规模竖线时，主曲线以 #2EC492 翠绿色陡峭拉升，右下角 18px 宋体标注 Wei et al., 2022。
   - **双语锚点**：涌现能力 · Emergent Abilities | 随机基线 · Random Chance | 临界阈值 · Critical Scale

6. **`what_transfers_q`**（Act 1.6 · `question`）
   - **视觉装置**：镜头拉远形成左右跨尺度鸿沟构图：左侧为通透琉璃 <1B 课堂单节点实验台（#58C4DD 描边），右侧远端为高耸的 100B+ 前沿算力矩阵（#FFD43B 描边），中间横跨四道对数数量级刻度沟壑。三条待定的虚线光轨悬停在鸿沟上方尚未接通；伴随提问尾音落下，底部中央亮起高可见度 #FFD43B 金色圆弧进度计时器，衔接 5 秒片头留白。
   - **双语锚点**：课堂规模 · Academic Scale | 跨尺度迁移 · Scale Transfer | 千亿前沿 · 100B+ Frontier

7. **`mechanics_mindset_intuitions`**（Act 1.7 · `reveal`）
   - **视觉装置**：上一镜悬停的三条虚线光轨瞬间分化揭晓：上方第一轨 Mechanics（#19B5FE 青蓝，内嵌张量切分微缩网格）与中间第二轨 Mindset（#2EC492 翠绿，内嵌硬件吞吐探针波形）化作实心高亮光桥，笔直贯通 <1B 与 100B+ 两端并点亮 100% 标记；下方第三轨 Intuitions（#DF5296 品红）在跨越 10B 刻度线时发生折散分叉，其余背景项压暗至 opacity: 0.18。
   - **双语锚点**：底层机制 · Mechanics | 工程思维 · Mindset | 经验直觉 · Intuitions

8. **`divine_benevolence_swiglu`**（Act 1.8 · `prose`）
   - **视觉装置**：镜头推入第三条直觉轨道，切入全幕唯一一次浅米白 #F2F1EC 真实文献切面（1px #C8C6BE 细框，右下角 18px 宋体标注 Shazeer, 2020）。左侧展示 SwiGLU 门控前馈算式 SwiGLU(x, W, V) = Swish_1(xW) ⊗ xV，右侧高光框出论文结语原句 "We offer no explanation. We attribute their success, as all else, to divine benevolence."，与上方确定性的显存带宽公式形成冷峻对照。
   - **双语锚点**：SwiGLU 门控 · SwiGLU Gating | 实验试错 · Trial & Error | 神明仁慈 · Divine Benevolence

9. **`bitter_lesson_true_meaning`**（Act 1.9 · `reveal`）
   - **视觉装置**：0.4s 清空文献卡回归纯黑 #000000 画布，构建双区联动的算力-精度对数坐标系。左侧误读标签压暗至 opacity: 0.16 并划除，主画布上两条算法曲线随底部算力滑块 C 向右推进：手工规则曲线（#666666）早期占优却迅速水平饱和，而可扩展梯度与搜索算法曲线（#19B5FE 青蓝实线，2px 高亮）沿幂律斜率持续攀升。
   - **双语锚点**：苦涩教训 · The Bitter Lesson | 手工触顶 · Heuristic Ceiling | 可扩展算法 · Scalable Algorithms

10. **`algorithmic_efficiency_44x`**（Act 1.10 · `number`）
   - **视觉装置**：复用上一镜坐标系并在上方展开公式 Accuracy = Efficiency × Resources。左下区渲染 ImageNet 等精度算力阶梯柱（Hernandez & Brown, 2020）：2012 年 AlexNet 基准算力柱（#F25C3B）经算法演进一路缩减至 2019 年的 1/44 高度（#2EC492 实心高亮，标出 44×）；右下区同步切分 100M 美元预训练预算长条，剥离出醒目的 5% = 5M 美元亮金色（#FFD43B）节省切块。
   - **双语锚点**：效率乘积 · Efficiency × Resources | 44× 算法增益 · 44× Gain | 节省 500 万美元 · 5% Saved

11. **`history_shannon_to_chinchilla`**（Act 1.11 · `number`）
   - **视觉装置**：0.4s 切换至贯穿画布宽度的 1950 — 2022 水平时间轴导轨（#666666 基线）。光点自左向右依次点亮里程碑：1950 Shannon 英语熵 → N-gram → 2003 Bengio → 2014 Seq2Seq / Adam / Attention → 2017 Transformer（#19B5FE）→ ELMo / BERT / T5 → GPT-2 → GPT-3 (175B, #FFD43B)。右端放大双柱配比对照：参数庞大却词元不足的 PaLM 540B（#F25C3B）对比算力最优配比的 Chinchilla 70B（#2EC492 实心高亮）。
   - **双语锚点**：香农英语熵 · Shannon (1950) | Transformer (2017) | 算力最优 · Chinchilla 70B

12. **`open_weights_vs_open_source`**（Act 1.12 · `prose`）
   - **视觉装置**：时间轴向右延伸至 2022 — 2026 并升起三列开放度矩阵（通透琉璃格，fillOpacity: 0.36，2px 描边）：首列闭源接口压暗至 opacity: 0.18；次列开放权重（Llama 3 / Mistral / DeepSeek / Qwen）点亮 #58C4DD 权重与论文层，数据层保持暗锁；第三列全栈开源（AI2 OLMo / Stanford Marin）将权重、代码与预训练数据三层全数点亮为 #2EC492 翠绿。镜头最终落定于底部贯穿全屏的 #FFD43B 基石横梁：GPUs · Gradients · Transformer。
   - **双语锚点**：开放权重 · Open-Weight | 全栈开源 · Open Source | 底层基石 · Core Bedrock

---

## Act 2 · 第一、二支柱深潜：架构基础与硬件系统 · Pillars I & II: Basics and Systems

13. **`no_scaffolding_philosophy`**（Act 2.1 · `prose`）
   - **视觉装置**：纯黑 `#000000` 画布分左右双区联动：左侧将带 `TODO: ___` 的填空模板用珊瑚红 `#E84C5C` 斜叉划去，展开无圆角通透琉璃代码窗（`fillOpacity: 0.35`，`2px #19B5FE` 描边），经适配器接口逐一点亮翠绿 `#2EC492` 单元测试门控（`test_bpe`、`test_rmsnorm`、`test_attn`）。右侧绘制 `90 min · H100` 困惑度竞速下降曲线（轴线 `#666666`，高饱和实心金线 `#FFD43B`），下方并列 `agents.md` 约束框拦截整段代码直出。
   - **双语锚点**：零脚手架 · Zero Scaffolding | 单元测试 · Unit Tests | 算力榜单 · H100 Leaderboard

14. **`five_pillars_map`**（Act 2.2 · `prose`）
   - **视觉装置**：镜头拉远升起五座锐利直角立柱，占据安全区宽度的 `75%`：`Basics`（青 `#19B5FE`）、`Systems`（翠绿 `#2EC492`）、`Scaling Laws`（金 `#FFD43B`）、`Data`（紫 `#B87BFF`）、`Alignment`（品红 `#DF5296`），顶部横跨实心亮金预算横梁 `Common Crawl + 32× H100 · 14 Days`。随后执行聚光机制，将后三柱压暗至 `opacity: 0.18`，前两柱保持 `100%` 饱和发光，切入本幕深潜。
   - **双语锚点**：五大支柱 · Five Pillars | 固定预算 · 32× H100 (14d) | 端到端链路 · Full Pipeline

15. **`basics_modern_transformer`**（Act 2.3 · `prose`）
   - **视觉装置**：连续推镜进入首柱 `Basics`，左侧压暗 `2017 Post-Norm` 旧结构（`opacity: 0.18`），右侧高亮现代 `Pre-Norm` 扁平矩形层：纯白 `#FFFFFF` 残差主干无阻碍直通上下，旁侧依次点亮三座琉璃子模块——`RMSNorm`（青 `#19B5FE`，旁列公式 `x / √mean(x²)`）、双路逐元素相乘门控 `SwiGLU`（翠绿 `#2EC492`），以及复平面二维圆盘旋转 `(m−n)θ` 的 `RoPE`（金 `#FFD43B`）。
   - **双语锚点**：前置归一化 · Pre-Norm RMSNorm | 门控前馈 · SwiGLU | 旋转位置编码 · RoPE

16. **`basics_attention_and_moe`**（Act 2.4 · `prose`）
   - **视觉装置**：沿用同一模型舞台分左右演进：左区 `N × N` 珊瑚红 `#E84C5C` 全注意力矩阵先收敛为对角带状亮青 `#58C4DD` 滑动窗口，再展示多查询头汇入共享键值头（`GQA`）与低维潜向量窄颈（`MLA`，金 `#FFD43B`），下方并行一条线性状态递推轨 `Mamba / DeltaNet`。右区将稠密 MLP 展开为 `8` 个扁平专家块，路由线仅点亮 `Top-2` 专家为实心翠绿 `#2EC492`，其余 `6` 块压暗至 `0.16`。
   - **双语锚点**：分组与潜在注意力 · GQA & MLA | 线性混合架构 · Mamba / DeltaNet | 混合专家 · Sparse MoE

17. **`basics_optimizers_goldilocks`**（Act 2.5 · `reveal`）
   - **视觉装置**：左区对比逐坐标动量条 `AdamW`（蓝 `#29ABCA`）与整块矩阵正交化 `Muon: UVᵀ`（紫 `#B87BFF`，角标 `Kimi K2`），下方绘出 `Cosine / WSD` 学习率曲线与 `t+1, t+2` 多词元预测头。右区实时绘制梯度范数 `‖∇W‖` 演化相图：上轨珊瑚红 `#E84C5C` 垂直发散爆炸，下轨暗蓝贴零消失，唯独中央亮金 `#FFD43B` 走廊稳稳穿过锚定 `Expressivity · Stability · Speed` 的三角平衡框。
   - **双语锚点**：矩阵正交化 · Muon (Kimi K2) | 黄金稳定区 · Goldilocks Zone | 三维权衡 · Expressivity · Stability · Speed

18. **`systems_why_hardware_matters`**（Act 2.6 · `question`）
   - **视觉装置**：聚光灯平滑切至第二柱 `Systems`（翠绿 `#2EC492`）。顶部拼出三段 A 类高饱和实心面积条（`1px #FFFFFF` 细边）：`Forward 2ND`（青 `#19B5FE`）+ `Backward dX 2ND`（金 `#FFD43B`）+ `Backward dW 2ND`（翠绿 `#2EC492`）= `6ND`，代入 `N = 7B, D = 1T` 跳出 `4.2 × 10²² FLOPs`。下方耗时标尺中纯计算仅占极窄一格，右侧拉出长长的珊瑚红 `#E84C5C` 空白等待区并浮现亮金问号，尾音留 `1.5s` 思考圆弧计时。
   - **双语锚点**：算力账本 · FLOPs ≈ 6ND | 4.2 × 10²² FLOPs (7B × 1T) | 真正瓶颈 · True Bottleneck?

19. **`systems_b200_memory_wall`**（Act 2.7 · `number`）
   - **视觉装置**：左半区展开扁平 2D 芯片剖面：左侧深蓝 `#29ABCA` 大矩形 `HBM Warehouse` 经 `8 TB/s` 总线通道连向右侧紧凑亮金 `#FFD43B` `SRAM + Tensor Cores (2.25 PFLOPS BF16)`。右半区同步绘制双对数 `Roofline` 折线图（轴线 `#666666`）：左段珊瑚红 `#E84C5C` 访存受限斜坡（斜率 `8 TB/s`）在拐点 `281.25 FLOPs/Byte` 撞上顶部翠绿 `#2EC492` 水平算力屋顶，低强度算子被拦在斜坡下方闪烁等待。
   - **双语锚点**：英伟达 B200 · 2.25 PFLOPS vs 8 TB/s | 屋顶线分析 · Roofline (281 FLOPs/B) | 内存墙 · Memory Wall

20. **`systems_triton_fusion_tiling`**（Act 2.8 · `prose`）
   - **视觉装置**：在芯片剖面上方叠入上下对比脉冲轨：上轨 `Naive PyTorch` 用珊瑚红 `#E84C5C` 往返箭头连续两次跨越 `HBM ↔ SRAM`；下轨切入全幕唯一一次浅米白 `#F2F1EC` 代码切面（`1px #C8C6BE` 细框，展示 `@triton.jit` 融合 `RMSNorm` 核心四行，右下角 `18px` 标 `Tillet et al., 2019`），翠绿 `#2EC492` 单次读写脉冲一步到位。右侧虚线框标出未实例化的 `N × N` 矩阵，亮金 `#FFD43B` 小分块在 `SRAM` 内滑动完成 `FlashAttention`。
   - **双语锚点**：算子融合 · Triton Operator Fusion | 片上分块 · SRAM Tiling | 闪速注意力 · FlashAttention

21. **`systems_five_parallelisms`**（Act 2.9 · `prose`）
   - **视觉装置**：画布清空后顶部横排四条 A 类实心显存占用条：`Parameters`（青 `#19B5FE`）、`Gradients`（亮青 `#58C4DD`）、体积最宽的 `Optimizer States`（金 `#FFD43B`）与 `Activations`（紫 `#B87BFF`）。下方在扁平 2D 网格（标 `1 → 10,000 GPUs`）上依次切开五种分片几何图：按样本行切 `Data`、按矩阵列切 `Tensor`、按层段切 `Pipeline`、按词元轴切 `Sequence`、按专家块切 `Expert`（翠绿 `#2EC492`）。
   - **双语锚点**：四类显存状态 · 4 Training States | 五维并行切分 · 5D Parallelism | 万卡扩展 · 10,000 GPUs

22. **`systems_collectives_nvlink`**（Act 2.10 · `number`）
   - **视觉装置**：左半区绘制两台扁平 `DGX B200` 机箱，每箱内 `8× GPU` 由粗亮翠绿 `#2EC492` `NVLink` 高速总线全互联（标 `Tensor Parallel`），机箱间由细青线 `#19B5FE` `InfiniBand / Ethernet` 跨节点相连（标 `Pipeline / Data`）。右半区用四张 GPU 的四色分片块 `[W₀..W₃]` 动态演示：`All-Gather` 算前拼出完整矩阵，`Reduce-Scatter` 求和 `∑g` 后分回独立亮金 `#FFD43B` 梯度切片，`All-Reduce` 串联两步。
   - **双语锚点**：节点拓扑 · 8× GPU NVLink vs InfiniBand | 聚合与归约散播 · All-Gather & Reduce-Scatter | 全归约 · All-Reduce

23. **`systems_inference_prefill_decode`**（Act 2.11 · `reveal`）
   - **视觉装置**：顶部并排点亮五个通透琉璃应用锚点（`Chat · RL Rollouts · Test-Time · Synthetic · Evals`）汇入推理引擎。主舞台左右劈开对比：左区 `Prefill` 将整段提示词并作宽幅实心翠绿 `#2EC492` 矩阵并行扫过张量核心，利用率满格落在屋顶线平顶；右区 `Decode` 每次仅输入 `1 token` 窄列，却反复将整块深蓝 `#29ABCA` 十亿级权重从 `HBM` 全量搬运一遍，核心利用率跌入珊瑚红 `#E84C5C` 低谷。
   - **双语锚点**：并行预填充 · Prefill (Compute-Bound) | 逐词解码 · Decode (Memory-Bound) | 全生命周期推理 · RL & Test-Time

24. **`systems_kv_cache_speculative`**（Act 2.12 · `prose`）
   - **视觉装置**：沿用右区解码舞台依次挂载加速装置：左上锁定不断追加的青色 `#19B5FE` `KV Cache` 槽位与动态拼入新请求的 `Continuous Batching` 队列；左下将 `BF16` 权重块压缩为紧凑紫 `#B87BFF` `INT8 / FP4` 量化块。右侧主焦点演示 `Speculative Decoding`：亮青 `#58C4DD` 迷你 `Draft` 模型快速连吐 `K = 5` 个候选词元，亮金 `#FFD43B` 大模型单次并行扫过全部 `5` 格，前 `4` 格瞬间亮起翠绿 `#2EC492` 勾号通过并在第 `5` 格精确修正。
   - **双语锚点**：键值缓存与连续批处理 · KV Cache & Continuous Batching | 量化压缩 · Quantization | 投机解码 · Speculative Decoding

---

## Act 3 · 第三、四、五支柱深潜：缩放定律、数据工程与对齐 · Pillars III–V: Scaling, Data & Alignment

25. **`scaling_one_shot_problem`**（Act 3.1 · `question`）
   - **视觉装置**：纯黑 #000000 画布中央展开占安全区 75% 宽度的双对数坐标台（#666666 锐利轴线，横轴算力 10¹⁸ 至 10²⁵ FLOPs，纵轴验证损失 L）。左侧小算力区排列 4×4 微缩超参网格格点（#29ABCA 通透琉璃方格，非聚焦项压暗至 opacity 0.18），右侧 10²⁵ FLOPs 垂线上悬停一枚高饱和亮金 #FFD43B 实心单点与预算读数，鲜明对照低成本试错与千万美元单次孤注。
   - **双语锚点**：单次豪赌 · One-Shot Frontier Run | 算力预算 · 10²⁵ FLOPs | 网格搜索失效 · No Grid Search

26. **`scaling_recipe_hp_transfer`**（Act 3.2 · `prose`）
   - **视觉装置**：复用双对数坐标台继续推演：左侧浮现直角扁平配置框（#19B5FE 通透琉璃填充 0.35 + 2px 描边 + 纯白等宽参数文本）。上方并列两条跨宽度学习率轨迹：珊瑚红 #E84C5C 折线在 10⁻⁴ 与 10⁻⁵ 间无序跳变并压暗至 opacity 0.18；翠绿 #2EC492 的 μP 超参迁移曲线则在 6×10¹⁸ 至 3×10²¹ FLOPs 微型实验带间平稳锁定最优谷底。
   - **双语锚点**：缩放配方 · Scaling Recipe | 超参迁移 · μP Transfer | 可预测性 · Predictability

27. **`chinchilla_20x_and_overtraining`**（Act 3.3 · `number`）
   - **视觉装置**：同一坐标台切入多簇亮青 #58C4DD 等算力抛物线，亮金 #FFD43B 实心谷底连成直线并浮现公式 C ≈ 6ND 与 D* ≈ 20N*（锚定 70B · 1.4T）。随后右侧联动滑块大幅拉高词元倍率，深橙 #F25C3B 箭头将工作点从 Chinchilla 谷底推向 8B · 15T+ 过度训练区，下方同步缩窄单次解码 HBM 访存带宽柱。
   - **双语锚点**：等算力曲线 · IsoFLOP Curves | 计算最优 · D* ≈ 20N* | 推理过度训练 · Overtraining

28. **`marin_preregistered_forecast`**（Act 3.4 · `number`）
   - **视觉装置**：双对数坐标台向右推镜聚焦至 10²² FLOPs 靶心区：小算力区的亮青 #58C4DD 实心点拟合成一条锐利亮金 #FFD43B 幂律延长虚线，提前锁定 10²² FLOPs 处的预注册十字准星。随着实时训练轨迹沿横轴推进并精准落入准星，翠绿 #2EC492 误差标尺跳出 ΔL ≤ 0.05，左下角同步浮现直角通透 API 终端框。
   - **双语锚点**：预注册预测 · Pre-Registered Forecast | 误差落点 · ΔL ≤ 0.05 | 靶向算力 · 10²² FLOPs

29. **`data_perplexity_vs_benchmarks`**（Act 3.5 · `prose`）
   - **视觉装置**：0.4s 清空画布后切入双栏联动评估实验台（#000000 底色）：左栏内部研发区绘制光滑连续的亮青 #58C4DD 留出集困惑度曲线，旁置带翠绿 #2EC492 去污染封条的离线文本容器；右栏外部基准区并列 MMLU、GSM8K、Code 三组高饱和实心阶梯柱（#FFD43B、#B87BFF、#F25C3B，1px 纯白描边），直观对照内在平滑度与外在生态效度。
   - **双语锚点**：留出集困惑度 · Held-Out Perplexity | 严格去污染 · Decontamination | 生态效度 · Ecological Validity

30. **`data_raw_web_reality`**（Act 3.6 · `prose`）
   - **视觉装置**：切入全幕唯一一次浅米白 #F2F1EC 真实文献代码切面（1px #C8C6BE 细框，右下角 18px 宋体标注 Gao et al., 2021）：上半部呈现课堂真实 Common Crawl 采样脚本，下半部铺开 5 行真实原始 HTML 网页残片，仅高亮导航菜单与套话标签行，其余压暗至 opacity 0.20；右侧并置 arXiv、Books、GitHub 平铺直角配比条与珊瑚红 #E84C5C 授权警示锚点。
   - **双语锚点**：网络荒原 · Common Crawl Wasteland | 多源语料 · The Pile | 版权与授权 · Copyright & Licensing

31. **`data_five_stage_pipeline`**（Act 3.7 · `prose`）
   - **视觉装置**：回到纯黑 #000000 画布，横向铺开占宽 78% 的五级直角精炼管道（零编号徽章，全程由真实微缩文本流驱动）：珊瑚红 #E84C5C 原始 HTML 残片经提取筛网化作白字正文，穿过 #29ABCA 快速分类器闸门滤除噪点，经 #B87BFF MinHash 签名矩阵消去重复行，再由 #FFD43B 领域权重滑块调配比例，最终汇出翠绿 #2EC492 合成改写洁净词元流。
   - **双语锚点**：文本提取 · HTML/PDF Extraction | 模糊去重 · MinHash Dedup | 合成改写 · Synthetic Rewriting

32. **`data_pre_mid_post_stages`**（Act 3.8 · `prose`）
   - **视觉装置**：精炼管道末端平滑演变为横贯画布的三阶段课程时间轴（#666666 刻度轴）：左段宽阔的 #19B5FE 实心带承载数万亿通用网页词元；中段收窄提亮为 #FFD43B 高密度长上下文退火带，内嵌微缩多文件代码树与长序列窗口标尺；右段聚焦为精细的 #2EC492 通透指令对话与工具调用轨迹格，上方同步联动学习率退火曲线。
   - **双语锚点**：预训练 · Web Pre-Training | 中期训练 · Long-Context Mid-Training | 后训练轨迹 · Agent Post-Training

33. **`alignment_sft_to_weak_supervision`**（Act 3.9 · `prose`）
   - **视觉装置**：0.4s 切换至对齐双区实验台：左区展示直角通透琉璃对话模板框（#29ABCA 2px 描边，真实微缩呈现三轮问答与条件似然公式 p(y|x)）；右区展开计算复杂度非对称对比装置——上方绘制分叉繁茂的深橙 #F25C3B 生成搜索树，下方并列毫秒级亮起通过标志的翠绿 #2EC492 验证通道，直观刻画“生成难、验证易”的弱监督支点。
   - **双语锚点**：监督微调 · SFT Imitation | 弱监督 · Weak Supervision | 生成与验证 · P vs NP Asymmetry

34. **`alignment_verifiers_ppo_dpo_grpo`**（Act 3.10 · `prose`）
   - **视觉装置**：延续对齐实验台向右推镜：左侧策略模型块（#19B5FE 通透琉璃框）扇出多条并行候选回答，穿过中央三类反馈锚点（成对偏好 A>B、LM Judge、代码与数学验证器 #2EC492）。右侧上下对照算法更新路径：上方为 DPO 闭式直接更新；下方将 PPO 旁侧沉重的珊瑚红 #E84C5C Critic 显存块以亮金 #FFD43B 虚线框抽离消隐，化作轻量化 GRPO 组内相对优势柱。
   - **双语锚点**：可验证奖励 · RLVR Verifiers | 直接偏好优化 · DPO | 无评论家组优化 · Critic-Free GRPO

35. **`alignment_rl_systems_challenge`**（Act 3.11 · `prose`）
   - **视觉装置**：0.4s 切入全幅分布式 RL 编排时序台：上下铺设三道扁平直角泳道——亮青 #58C4DD 异步推理采样泳道、紫色 #B87BFF 验证沙箱执行泳道、亮金 #FFD43B 训练服务器权重泳道。8 条长短悬殊的实心轨迹条向右推进，其中 2 条超长长尾轨迹滞留沙箱并转为珊瑚红 #E84C5C 高亮，下方策略版本已由 θ₁ 跃迁至 θ₄，直观暴露异策略陈旧度时间差。
   - **双语锚点**：异步长尾采样 · Async Long-Tail Rollouts | 验证沙箱 · Verifier Sandbox | 异策略陈旧度 · Off-Policy Staleness

36. **`efficiency_grand_synthesis`**（Act 3.12 · `reveal`）
   - **视觉装置**：镜头拉远展开占安全区 80% 宽度的 CS336 五大支柱扁平几何阵列（基座、系统、缩放、数据、对齐五座通透琉璃结构块并立于纯黑 #000000 画布），顶部点亮亮金 #FFD43B 主方程 Accuracy = Efficiency × Resources（串联 Hardware × Algorithms × Data）。随即聚光灯将后四柱压暗至 opacity 0.16，镜头顺势急速推入第一支柱入口：一串纯白原始文本字节流穿过亮青 #58C4DD 直角分词器闸门，化为紧凑整数词元序列。
   - **双语锚点**：精度 = 效率 × 资源 · Accuracy = Efficiency × Resources | 硬件 × 算法 × 数据 · Hardware × Algorithms × Data | 分词器关口 · Tokenizer Gate

---

## Act 4 · 分词第一性原理：UTF-8 位模板与四种分词方案实测 · First Principles of Tokenization

37. **`cold_open`**（Act 4.1 · `prose`）
   - **视觉装置**：纯黑 #000000 画布中央横置字符标尺与金色 #FFD43B 切刀，上方依次滑入四组真实标本：strawberry 被切为 st·raw·berry（ID 301, 1831, 8396）并高亮三个字母 r；算式 127 + 677 = 804 不对称碎裂为 7 枚通透琉璃格；中英对照轨将 Thank you（2 格 #19B5FE）与「谢谢」（6 格字节切块 #B87BFF 与 #2EC492）并排拉出三倍长度差；末尾 ice cream␣ 与 shop 分开编码触发橙色 #F25C3B 尾随空格警示，四条轨迹最终收束进同一把金色切刀。
   - **双语锚点**：字符 · Characters | 词元 · Tokens | 尾随空格 · Trailing Space

38. **`token_atom`**（Act 4.2 · `prose`）
   - **视觉装置**：沿用中央金色 #FFD43B 分词闸门：左侧纯白 #FFFFFF 原文 strawberry 在闸门前止步，上方青色 #19B5FE Encode 轨道将其切为 [301, 1831, 8396] 三枚通透琉璃词元格，下方金色 Decode 轨道逆向拼回无缝十字母原串。下半屏同步展开 GPT-2 真实 Embedding Table 前 8 维实心条形轮廓 W[ids, :8]，三枚 ID 依次点亮对应行并向右抽出连续向量，上方金色括号标定上下文占用 3 tokens。
   - **双语锚点**：编码与解码 · Encode & Decode | 词元编号 · Token IDs | 嵌入表 · Embedding Table

39. **`roundtrip_and_compression_ratio`**（Act 4.3 · `number`）
   - **视觉装置**：纯黑 #000000 画布呈左右双区联动：左侧切入全幕唯一一张浅米白 #F2F1EC 真实代码切面（1px #C8C6BE 细框），展示 CS336 的 Tokenizer 抽象类与 get_compression_ratio 源码；右侧同步驱动三组几何量具——青色 #19B5FE 往返闭环验证 decode(encode(s)) == s、紫色 #B87BFF 矩阵高度标尺显示词表行数 V，以及金色 #FFD43B 分式联动右侧 L×L 二次注意力实心面积格实时缩放。
   - **双语锚点**：无损往返 · Lossless Round-Trip | 词表大小 · Vocab Size V | 压缩比 · Compression Ratio

40. **`live_specimen_hello_world`**（Act 4.4 · `number`）
   - **视觉装置**：复用右侧压缩比实验台，画布上方陈列多语种真实标本「Hello, 🌍! 你好!」，第一轨展开 20 枚亮青 #58C4DD 原始 UTF-8 字节实心窄格，第二轨经现代分词器收拢为 8 枚通透琉璃词元格，右侧金色 #FFD43B 实时跳出 20 B / 8 = 2.5。底部对比槽高亮两组细节：句首 hello 与带前导空格的 ␣hello 亮起截然不同的青色 #19B5FE 与珊瑚红 #E84C5C 编号，旁侧多位数按不规则切缝裂开。
   - **双语锚点**：多语种标本 · Multilingual Specimen | 20 字节 / 8 词元 · 2.5 Bytes/Token | 前导空格吞并 · Leading-Space Merge

41. **`unicode_codepoints_explained`**（Act 4.5 · `number`）
   - **视觉装置**：纯黑舞台顶部并列字符样本 a、é、谢、🌍，下方通过 ord() 与 chr() 双向细线连接各自的十六进制与十进制码点：青色 #19B5FE 标出 a → 97（U+0061），翠绿 #2EC492 标出 谢 → 35,874（U+8C22），亮金 #FFD43B 标出 🌍 → 127,757（U+1F30D）。下半屏将「Hello, 🌍! 你好!」逐字符落入 13 枚等高通透琉璃格，右侧算式亮出 20 B / 13 = 1.54，非聚焦辅助项压暗至 0.18 透明度。
   - **双语锚点**：字符级分词 · CharacterTokenizer | 码点映射 · ord() & chr() | 压缩比 1.54 · 20 / 13

42. **`unicode_limit`**（Act 4.6 · `number`）
   - **视觉装置**：延续顶部四枚字符样本并向 0 至 150,000 的水平码点坐标尺投下彩色垂线：a 紧贴左端 97，「谢」落在 35,874，表情符号远跨至右侧十二万以上区间。坐标尺下方铺开 30 段亮青 #58C4DD 实心数据条，金色 #FFD43B 刻线精准停在 Unicode 15.1 已收字符数 |V| = 149,813，长尾区段压暗示意稀疏饥饿，同时刻线右侧浮现金色虚线框持续向右延伸，直观呈现标准逐年扩充。
   - **双语锚点**：码点标尺 · Code Point Scale | 已收字符 · V = 149,813 | 长尾稀疏 · Sparse Long Tail

43. **`utf8_bit_templates`**（Act 4.7 · `prose`）
   - **视觉装置**：上方一排窄对比带先闪过 UTF-16 与 UTF-32 中成片冗余的 00 空字节并压暗至 0.16 透明度，随即画布中央展开四行锐利的 UTF-8 位模板矩阵。每行按 8 位一字节排成 1 至 4 格：固定控制前缀 0、110、1110、11110 与续字节头 10 用亮金 #FFD43B 实心块高亮，有效载荷位 x 用青色 #19B5FE 通透琉璃格标出，右侧对齐显示 7、11、16 与 21 bits。
   - **双语锚点**：变长位模板 · UTF-8 Bit Templates | 控制前缀 · Control Prefixes | 有效载荷位 · Payload Bits

44. **`utf8_earth_emoji_walkthrough`**（Act 4.8 · `number`）
   - **视觉装置**：复用中央位模板矩阵：上半部聚焦 🌍（U+1F30D = 127,757），展开 21 位亮青 #58C4DD 二进制串 000 | 011111 | 001100 | 001101，四束流光沿上方净空轨道落入四字节模板 11110xxx 10xxxxxx 10xxxxxx 10xxxxxx，拼成 11110000 10011111 10001100 10001101，下方同步亮出 F0 9F 8C 8D 与 [240, 159, 140, 141]。下半部并列演示汉字「你」（U+4F60 = 20,320）的 16 位二进制 0100 | 111101 | 100000 填入三字节模板，输出翠绿 #2EC492 的 E4 BD A0（228, 189, 160）。
   - **双语锚点**：21 位二进制拆解 · 21-Bit Binary Split | 四字节编码 · F0 9F 8C 8D | 三字节汉字 · E4 BD A0

45. **`utf8_tradeoff`**（Act 4.9 · `number`）
   - **视觉装置**：顶部四枚字符样本 a、é、谢、😀 按真实字节宽度展开为 1、2、3、4 枚琉璃字节格（合计 10 B），同步点亮左下角 00 至 FF 的 16×16 字节词表实心网格（|V| = 256）。中部序列条由 4 格拉长至 N = 10 格（2.5 倍膨胀），逼近上下文上限；右下角注意力实心方阵由 4×4 = 16 格扩张为 10×10 = 100 格（6.25 倍面积），外缘以亮金 #FFD43B 勾出暴涨开销。
   - **双语锚点**：字节词表 · Byte Vocab 256 | 压缩比锁死 · Ratio = 1.0 | 二次方膨胀 · N × N = 100

46. **`word_tokenizer_high_compression`**（Act 4.10 · `number`）
   - **视觉装置**：纯黑画布上方横铺 44 字节英文原句「I'll say supercalifragilisticexpialidocious!」及 44 B 字节刻度尺。青色 #19B5FE 正则切刀按 GPT-2 分词正则精准落下，将整句收拢为 5 枚不等宽通透琉璃块：I、'll、␣say、长达 35 字节的翠绿 #2EC492 巨型词块 ␣supercalifragilisticexpialidocious，以及末尾 !；右侧实心柱状图亮出亮金 #FFD43B 高柱 44 / 5 = 8.8，远超 1.54 与 1.0。
   - **双语锚点**：词级分词 · WordTokenizer | 正则切分 · 5 Regex Segments | 高压缩比 · 44 / 5 = 8.8

47. **`word_tokenizer_unk_trap`**（Act 4.11 · `reveal`）
   - **视觉装置**：复用词级实验台：左侧真实词形流（词尾变形、复合词、拼写笔误与多语种生词）不断向紫色 #B87BFF 词表柱顶端追加无界虚线格，标出 |V| → ∞；右侧推演测试集生词滑入闸门后，内部字母被珊瑚红 #E84C5C 警示框抹去并坍缩成单一 UNK 琉璃块。下方概率实心条形图中，多枚不同生词汇入同一根虚高的橙色 #F25C3B UNK 概率柱，旁侧 Perplexity 指标随之失真跳变。
   - **双语锚点**：词表无界 · Unbounded Vocab | 未知词坍缩 · UNK Collapse | 困惑度失真 · Perplexity Distortion

48. **`core_question`**（Act 4.12 · `question`）
   - **视觉装置**：上半屏先以三行微缩对照条并列回看 Character（|V|=149,813, 1.54）、Byte（|V|=256, 1.0）与 Word（无界, UNK）并压暗至 0.16 退入背景，中央升起核心天平装置：左盘托起永久固定的亮青 #58C4DD 16×16 字节网格底座（256）及上方可学习增量虚线槽 → V，右盘托起亮金 #FFD43B 序列长度实心格列 L。随着左盘叠出新词槽、右盘实心格两两收拢变短，横梁平缓倾摆并在支点正上方浮现金色问号 ?。
   - **双语锚点**：字节底座 · 256 → V | 序列长度 · Sequence Length L | 自适应合并 · Adaptive Merge ?

---

## Act 5 · BPE 算法全解：手算追踪、`train_bpe` 代码与编解码铁律 · Byte Pair Encoding Inside Out

49. **`bpe_idea`**（Act 5.1 · `reveal`）
   - **视觉装置**：纯黑 #000000 画布中央铺开一排通透琉璃字节格（fillOpacity 0.35，2px 青色 #19B5FE 描边，纯白字 #FFFFFF），亮金色 #FFD43B 双格滑窗从左向右逐对扫描。下方同步升起 A 类实心频次柱状条（1px #FFFFFF 锐利边框），最高频相邻对柱体跃升为 100% 饱和亮金 #FFD43B（其余兄弟柱压暗至 opacity 0.18），随即向上铸出翠绿 #2EC492 新词元槽写入右侧词表，并将原序列中所有命中双格平滑收拢为宽格。
   - **双语锚点**：字节对编码 · Byte Pair Encoding (BPE) | 最高频相邻对 · Most Frequent Pair | 自底向上词表 · Bottom-Up Vocab

50. **`bpe_origins_gage_sennrich`**（Act 5.2 · `prose`）
   - **视觉装置**：纯黑 #000000 画布横贯一条 #666666 编年时间轴，自左向右依次点亮三座扁平锐利里程碑装置（无圆角）：1994 节点展开两页微缩 C 代码字节替换流（青 #19B5FE，角标 Gage, 1994）；2016 节点将罕见长词切分为琉璃子词块并划去珊瑚红 #E84C5C 的 <UNK>（翠绿 #2EC492，角标 Sennrich et al., 2016）；2019 节点亮起 100% 饱和亮金 #FFD43B，展示原始 UTF-8 字节底座直通词元序列（角标 Radford et al., 2019），前两节点平滑压暗至 opacity 0.18。
   - **双语锚点**：数据压缩 · Gage (1994) | 子词机器翻译 · Sennrich et al. (2016) | 字节级 BPE · GPT-2 (2019)

51. **`bpe_trace`**（Act 5.3 · `number`）
   - **视觉装置**：延续上一镜工作台，顶部锁定不动参照尺 a a a b d a a a b a c（11 格，词表 V=4，压暗至 opacity 0.22）。下方逐轮向下生长三层琉璃归约阶梯：第一层两处 aa 收拢为亮青 #58C4DD 的 Z（L=9, V=5）；第二层两处 ab 收拢为翠绿 #2EC492 的 Y（L=7, V=6）；第三层两处 ZY 向上拉出净空连接线汇入亮金 #FFD43B 的宽块 X，定格 X d X a c（L=5, V=7），右侧同步展开 X → Z + Y → aa + ab 的扁平二叉树网格。
   - **双语锚点**：序列长度 · Length 11 → 5 | 词表规模 · Vocab 4 → 7 | 层级合并树 · Hierarchical Merge Tree

52. **`train_bpe_code_walkthrough`**（Act 5.4 · `prose`）
   - **视觉装置**：双区联动工作台（纯黑 #000000 底）：左区切入全幕唯一一次 Layer 2 浅米白 #F2F1EC 真实代码切面（1px #C8C6BE 细框，等宽字体渲染 lecture_01.py 中 train_bpe 与 merge 核心行，右下角 18px 宋体标 Liang, CS336, 2025）；右区同步在纯黑背景上联动演示错位双轨 zip(indices, indices[1:]) 计次、新槽位 256 + i 字节拼接，以及亮金 #FFD43B 游标命中相邻对时单步跨跃 i += 2 的实时替换动画。
   - **双语锚点**：初始字节词表 · Base Vocab 0–255 | 新词元铸造 · Mint 256 + i | 双步指针替换 · Pointer Step i += 2

53. **`bpe_to_bytes`**（Act 5.5 · `number`）
   - **视觉装置**：纯黑 #000000 画布右侧立起 0–255 原始字节基座（暗青 opacity 0.22），向上逐级亮起三行新琉璃词元槽：256: th（亮青 #58C4DD）、257: the（翠绿 #2EC492）、258: the␣（亮金 #FFD43B）。左侧主工作台将 "the cat in the hat" 的 18 格字节序列经三轮收拢压为 12 格，顶部实心比例标尺实时跳出 18 / 12 = 1.5x；底部滑入新句 "the quick brown fox"（19 字节），首段四格瞬间折叠为亮金 258 输出 16 词元并回环校验通过。
   - **双语锚点**：256: th · 257: the · 258: the␣ | 压缩比 · Ratio 18 / 12 = 1.5 | 新句泛化 · 19 → 16 Tokens

54. **`encode_order_q`**（Act 5.6 · `question`）
   - **视觉装置**：纯黑 #000000 画布分置左右双区：右侧竖立 50,000 行微缩合并表 Merge Table（琉璃容器，顶部与底部刻度展开，中段省略）；左侧待编码新字节流中同时有三处候选相邻对分别泛起亮青 #58C4DD、紫 #B87BFF 与品红 #DF5296 脉冲。三条候选路径向中央汇聚成一枚亮金 #FFD43B 悬念问号；问句尾音落下后进入 4.5s 思考静默，底部中央挂载高可见度亮金圆弧倒计时器平滑走完。
   - **双语锚点**：合并表 · 50,000-Row Merge Table | 编码优先级 · Encode Priority? | 多候选冲突 · Competing Pairs

55. **`encode_min_rank`**（Act 5.7 · `reveal`）
   - **视觉装置**：延续上一镜编码工作台，右侧合并表自顶向下掠过一道亮金 #FFD43B 扫描光栅，率先锁定秩最小的条目（Rank #0 → 256），其余晚近候选对压暗至 opacity 0.18，未入表相邻对右侧浮现 #B0B8C4 标记 ∞。左侧序列中所有命中最小秩的位置同步合拢为翠绿 #2EC492 新块，光栅随即循环重扫当前相邻对，按最小秩逐轮归约直至全部候选返回 ∞ 后定格。
   - **双语锚点**：最小秩优先 · Lowest Rank First | 未登录对 · Unlisted → ∞ | 循环至不动点 · Repeat Until Fixed

56. **`encode_wrong_order_counterexample`**（Act 5.8 · `number`）
   - **视觉装置**：纯黑 #000000 画布上下双轨并列对比输入串 [116, 104, 101, 32]（t h e ␣）后接高频 e␣ 尾串：上轨「最小秩正确路径」沿上方净空弧线依次点亮 256 → 257 → 258（翠绿 #2EC492）；下轨「错误频次路径」让晚近规则 300（橙 #F25C3B）抢先吞并末尾 [101, 32]，使前半段拦在 [256, 300]，上方通往 257 与 258 的依赖虚线框（dashed #FFD43B）瞬间断裂并亮起珊瑚红 #E84C5C 失配标记。
   - **双语锚点**：因果依赖链 · 256 → 257 → 258 | 错序截胡 · Premature Merge [256, 300] | 词元分布失配 · Token ID Mismatch

57. **`decode_bytes`**（Act 5.9 · `prose`）
   - **视觉装置**：纯黑 #000000 画布自左向右铺开三段式解码流水线：左侧输入整数序列 [258, 113, 117, ...]（亮金 #FFD43B 琉璃格）向下方 vocab 字典发射查表射线，常数时间召回各自的十六进制字节切片（如 258 → 74 68 65 20，青 #19B5FE）；中段经 b"".join 收拢为无间断的实心字节长条；右端穿过翠绿 #2EC492 的 UTF-8 Decode 门控，平滑浮现出纯白还原字符串。
   - **双语锚点**：常数查表 · O(1) Vocab Lookup | 字节流拼接 · Contiguous Byte Stream | UTF-8 解码 · UTF-8 Decode

58. **`invalid_utf8`**（Act 5.10 · `number`）
   - **视觉装置**：沿用上一镜 UTF-8 Decode 门控，拆分为上下两条并行实测通道：上通道送入单格词元 97 (0x61)，门控亮起翠绿 #2EC492 通行灯并平滑吐出字符 'a'；下通道送入同样合法的单格底座词元 128 (0x80)，撞上门控瞬间激起珊瑚红 #E84C5C 阻断脉冲（停留超过 3.5s），右侧等宽终端浮现纯白报错行 UnicodeDecodeError: invalid start byte (pos 0)。
   - **双语锚点**：非对称映射 · Asymmetric Decode | 97 (0x61) → 'a' | 128 (0x80) → UnicodeDecodeError

59. **`utf8_continuation_byte_math`**（Act 5.11 · `number`）
   - **视觉装置**：镜头推进下通道 128 (0x80)，展开为 8 格 A 类实心比特条 1 0 0 0 0 0 0 0（前两位 10 填充珊瑚红 #E84C5C，后六位 0 填充暗蓝 #29ABCA，1px #FFFFFF 边框）。右侧纵向陈列四行合法 UTF-8 首字节前缀模板：1B 0xxxxxxx（翠绿 #2EC492）、2B 110xxxxx、3B 1110xxxx、4B 11110xxx（亮青 #58C4DD），底部单独标出续字节槽 10xxxxxx（亮金 #FFD43B），直观锁定孤立 10000000 缺失前置首字节头部的位级冲突。
   - **双语锚点**：二进制 · 128 = 10000000₂ | 首字节模板 · 0 / 110 / 1110 / 11110 | 续字节前缀 · Continuation 10xxxxxx

60. **`errors_replace`**（Act 5.12 · `prose`）
   - **视觉装置**：纯黑 #000000 画布上，先前阻断的 UTF-8 Decode 门控顶部拨动开关由 strict（珊瑚红 #E84C5C）切换至 errors='replace'（翠绿 #2EC492）。夹在合法词元 97 之间的孤立坏字节 [97, 128, 97] 顺畅穿过门控：两侧 97 还原为纯白 'a'，中间非法 0x80 安全转化为一枚亮金 #FFD43B 的 U+FFFD 菱形问号槽 "aa"，整条流式推理输出轨道恢复翠绿稳态通行。
   - **双语锚点**：容错模式 · errors='replace' | 替换占位符 · U+FFFD () | 生产级防护 · Production Safeguard

---

## Act 6 · 工业级分词器工程：正则边界、Assignment 1 极速优化、特殊词元与词表手术 · Production Tokenizers

61. **`regex_why`**（Act 6.1 · `prose`）
   - **视觉装置**：纯黑 `#000000` 画布展开左右双栏焊接工作台（占安全区宽 `74%`、高 `68%`）：左栏垂直排列四行 B 类通透琉璃词块 `dog.`、`dog!`、`dog?`、`dog\n`（分别描青 `#19B5FE`、紫 `#B87BFF`、金 `#FFD43B`、翠绿 `#2EC492` `2px` 锐利边框），右侧珊瑚红 `#E84C5C` 标点格滑向词尾强行焊合。右栏同步亮起四个冗余词表槽位，底部金色括号跳出词表损耗计数，亮橙 `#F25C3B` 高亮词义与标点粘连接缝。
   - **双语锚点**：标点粘连 · Punctuation Fusion | 词表损耗 · Slot Waste | 朴素合并 · Naive BPE

62. **`regex_split`**（Act 6.2 · `reveal`）
   - **视觉装置**：承接上一镜工作台清空焊缝，顶部等宽原句 `"Thank you 127! "` 在金色切刀滑过后落入五个 B 类通透琉璃隔间：`["Thank", "␣you", "␣127", "!", "␣"]`（青 `#19B5FE`、翠绿 `#2EC492`、紫 `#B87BFF`、珊瑚红 `#E84C5C`、金 `#FFD43B`）。隔间之间升起虚线隔离墙，左右两侧滑来的合并游标撞墙即停；随后聚光放大第二格 `"␣you"`（`ID 345`）与下方并列参照 `"␣world"`（`ID 995`），其余隔间压暗至 `0.18`，金色底线标出词首前导空格 `␣`。
   - **双语锚点**：正则预切分 · Pre-Tokenization | 类别墙 · Category Wall | 前导空格 · Leading Space

63. **`gpt2_regex_anatomy`**（Act 6.3 · `prose`）
   - **视觉装置**：画面上方横向铺开完整 `GPT-2` 正则源码条 `'s|'t|'re|'ve|'m|'ll|'d| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+`，按竖线 `|` 分为六段色块并采用聚光机制逐段点亮（非聚焦段压暗至 `0.18`）。左侧对比 `"I've"` 正常切开而全大写 `"I'VE"` 撇号孤立脱落（珊瑚红 `#E84C5C`）；下方在多空格测试串 `"Hello␣␣␣you"` 上演示负向先行断言 `\s+(?!\S)`：亮青 `#58C4DD` 括号吞下前两个空格 `"␣␣"`，保留末尾单空格并入翠绿 `#2EC492` 的 `"␣you"`。
   - **双语锚点**：缩写剥离 · Contractions | 属性转义 · \p{L} & \p{N} | 先行断言 · \s+(?!\S)

64. **`gpt4_cl100k_upgrades`**（Act 6.4 · `number`）
   - **视觉装置**：同一正则工作台平滑升级为上下对照视窗（`GPT-2 · 50K` vs `GPT-4 cl100k_base · ~100K`）：左侧 `(?i:'s|'t|...)` 点亮翠绿 `#2EC492` 对齐修复大写缩写；中部七位长整数 `1234567` 被 `\p{N}{1,3}` 整齐切为 `123 | 456 | 7` 三块金色 `#FFD43B` 琉璃格。右侧真实四空格缩进 Python 代码行在 `GPT-2` 轨散成四个孤立 `220` 珊瑚红单空格，而在 `GPT-4` 轨瞬间合并为单个亮青 `#19B5FE` 缩进词元，角标高亮首条合并规则 `256: "␣␣"`。
   - **双语锚点**：忽略大小写 · (?i:...) | 三位数字 · \p{N}{1,3} | 缩进合并 · cl100k_base

65. **`naive_bpe_bottleneck`**（Act 6.5 · `question`）
   - **视觉装置**：画面清空切换至 CS336 作业一复杂度工作台：左半区切入全幕唯一一次浅米白 `#F2F1EC` 真实代码切面（`1px #C8C6BE` 锐利细框，右下角 `18px` 宋体标 `Liang, CS336 2026`），展示 `lecture_01.py` 中 `for i in range(num_merges)` 套 `zip(indices, indices[1:])` 的双重循环。右半区展开 A 类高饱和珊瑚红 `#E84C5C` 面积矩阵：横轴 `Corpus N = 10 GB` 与纵轴 `Merges M = 50,000` 乘出 `5 × 10¹⁴ ops` 巨幅计算块，进度游标缓慢爬行，底部中央浮现亮金色 `#FFD43B` 悬念问号。
   - **双语锚点**：全量重扫 · Full Rescans | 复杂度 · O(N × M) | 作业一 · Assignment 1

66. **`bpe_fast_indexing_and_rust`**（Act 6.6 · `reveal`）
   - **视觉装置**：承接上一镜珊瑚红巨块，画面分三步折叠压缩：左侧四条多核 CPU 并行通道按文档边界切块，将成片重复的 `"␣the"` 折叠为单行 B 类青色 `#19B5FE` 琉璃元组 `(32,116,104,101) × 10,482,910`。中部亮金色 `#FFD43B` 二叉最大堆顶弹出最高频对，经上方净空倒排指针仅点亮命中的 `2` 行词块做局部邻对 `+ / -` 增量更新（其余行静默压暗至 `0.16`）。底部耗时对比柱由珊瑚红长条骤缩为翠绿 `#2EC492` 极窄脉冲（标注 `Rust / C++ · 1000×`）。
   - **双语锚点**：词块去重 · Chunk Dedup | 倒排最大堆 · Heap & Index | 千倍提速 · Rust / C++

67. **`sentencepiece_vs_tiktoken`**（Act 6.7 · `prose`）
   - **视觉装置**：画布彻底清空后展开上下双流向管线对比：上轨 `tiktoken (OpenAI)` 将多语言输入 `"World 안녕"` 先统一拆成青色 `#19B5FE` `UTF-8 Bytes` 流再做字节级 BPE 合并。下轨 `SentencePiece (Llama-2)` 直接在紫色 `#B87BFF` `Unicode Code Points` 上运行 BPE，句首自动注入亮金色 `#FFD43B` 虚拟前缀 `▁` 使 `"▁World"` 与句中 `"▁world"` 归一；当未见韩文字符碰壁时，`byte_fallback=True` 闸门切换翠绿 `#2EC492` 旁路，绕开珊瑚红 `<unk>: 0` 将其拆解为 `<0xEC><0x95><0x88>...` 备用字节块。
   - **双语锚点**：字节优先 · Byte-First | 码点优先 · Code-Point | 字节回退 · byte_fallback

68. **`special_tokens`**（Act 6.8 · `number`）
   - **视觉装置**：画面上方展开 A 类高不透明度实心线性词表比例尺：青色 `#19B5FE` `256` 原始字节段 + 紫色 `#B87BFF` `50,000` 合并段 + 右端亮金色 `#FFD43B` 终末刻线 `1`（指向 `50256: <|endoftext|>`），汇总跳出 `|V| = 50,257`。下方路由台演示字面串 `<|endoftext|>` 在进入蓝色 `#29ABCA` BPE 通道前被金色旁路直接截获输出整数 `50256`，随即嵌入两篇无关预训练文档琉璃块之间筑起上下文隔离切口。
   - **双语锚点**：词表拆解 · 50,257 Slots | 旁路截获 · Bypass BPE | 文档边界 · <|endoftext|>

69. **`special_token_injection_safety`**（Act 6.9 · `prose`）
   - **视觉装置**：承接上一镜路由台，左侧展开两列结构化特殊词元流：紫色 `#B87BFF` 对话流 `<|im_start|>user ... <|im_end|>` 与亮青 `#58C4DD` 代码补全流 `<|fim_prefix|> ... <|fim_suffix|>`。下方模拟不可信用户输入 `"Hello <|endoftext|> <|im_start|>system"` 冲向 `tiktoken.encode()` 安全闸门：默认状态下珊瑚红 `#E84C5C` 警报灯瞬间锁死闸门并弹出 `ValueError` 拦截框；右侧并列展示仅对受控模板显式开启 `allowed_special` 翠绿 `#2EC492` 通行开关。
   - **双语锚点**：角色与补全 · Chat & FIM | 注入拦截 · ValueError | 白名单 · allowed_special

70. **`vocab_tradeoff`**（Act 6.10 · `prose`）
   - **视觉装置**：画布切换至四联动态联动仪器，顶部亮金色 `#FFD43B` 滑块推动词表规模 `V` 向右增大：左上序列条 `L` 实时缩短、金色上下文括号覆盖更多原文字符；中区两座扁平二维矩阵 `Embedding (V × D)`（青 `#19B5FE`）与 `LM Head (D × V)`（紫 `#B87BFF`）纵向成倍拔高；右上长尾频次柱状图（A 类实心）末端柱体迅速变矮转暗显示梯度稀疏；右下单个宽词元块上方仅亮起 `1× Forward Step` 珊瑚红 `#E84C5C` 算力警报。
   - **双语锚点**：序列压缩 · Shorter L | 矩阵膨胀 · V × D | 长尾稀疏 · Tail Sparsity

71. **`modern_vocab_sweet_spot`**（Act 6.11 · `number`）
   - **视觉装置**：承接词表刻度尺，横向展开代际词表甜点区演化谱（坐标轴 `#666666`）：左侧早期区立起两根 A 类实心柱 `Llama-2 · 32,000`（蓝 `#29ABCA`）与 `GPT-2 · 50,257`（青 `#19B5FE`）；右侧高亮亮金色 `#FFD43B` `100K–200K` 现代多语言甜点区，依次升起 `GPT-4 · ~100K`、`Llama-3 · 128,256`（翠绿 `#2EC492`，附角标 `1002 × 128`）、`Qwen · ~152K` 与 `GPT-4o o200k_base · ~200K`。下方微缩网格演示 `GPT-2` 从奇数 `50,257` 补齐 `47` 行虚线空槽至 `50,304 = 786 × 64`，恰好填满 GPU `Tensor Core` 整齐分块。
   - **双语锚点**：词表甜点 · 100K–200K | 多语种代码 · Multilingual | 张量对齐 · 64 / 128 Tile

72. **`vocab_surgery`**（Act 6.12 · `reveal`）
   - **视觉装置**：镜头从四联仪表平滑推近至 `W_emb`（青 `#19B5FE`）与 `W_head`（紫 `#B87BFF`）两座二维矩阵并列手术台（中间 Transformer 主干标锁扣压暗至 `0.20`，突出维度 `D` 恒定不变）。矩阵原有的 `0 .. V−1` 行锁定不动，底部沿亮金色 `#FFD43B` 虚线框平稳长出 `V .. V+k−1` 新增行（左侧对应接入 `<|im_start|>`、`<|tool_call|>`、`<|vision_pad|>` 标签）。所有旧行向新行汇聚一道柔和均值初始化脉冲，随后仅新增行泛起翠绿 `#2EC492` 微调梯度波纹，尺寸标尺更新为 `(V + k) × D`。
   - **双语锚点**：词表手术 · Vocab Surgery | 均值初值 · Mean Init | 矩阵扩容 · (V + k) × D

---

## Act 7 · 六大怪象全破案、幽灵词元与无分词地平线 · Forensic Cases & The Tokenizer-Free Horizon

73. **`revisit_loop`**（Act 7.1 · `prose`）
   - **视觉装置**：纯黑 #000000 画布铺开占安全区 76% 宽的六行真实微缩怪象工作台（承接 return-bench.ts）：左侧为人类字符标尺（#666666 刻度轴与 #FFFFFF 单字格），罗列 strawberry、.DefaultCellStyle、127 + 677 = 804、Python 缩进、Thank you / 谢谢 与 ice cream shop。一道亮金 #FFD43B 纵向 X 光切线自左向右扫过中轴，右侧同步显影出宽窄悬殊的 B 类通透琉璃词元块（#19B5FE、#2EC492、#B87BFF，填充透明度 0.36 配 2px 高饱和描边与纯白编号）。
   - **双语锚点**：字符标尺 · Characters | 词元编号 · Token IDs | 模型原子 · Model Atoms

74. **`spelling_and_giant_tokens`**（Act 7.2 · `number`）
   - **视觉装置**：聚光灯锁定工作台第一行，其余样本压暗至透明度 0.18。上轨将 strawberry 切为 st(301)、raw(1831)、berry(8396) 三只琉璃块（#19B5FE、#2EC492、#B87BFF），遮蔽底尺上三枚亮金 #FFD43B 的字母 r；下轨将 17 字符的 .DefaultCellStyle 焊成整块深橙 #F25C3B 琉璃长条，右侧弹出珊瑚红 #E84C5C 错误计数 3 ≠ 4 与乱序反转串，随即在插入空格拆成 17 个独立单字格后平滑镜像翻转为翠绿 #2EC492 正确序列。
   - **双语锚点**：超长词元 · Giant Token | 字母计数 · Letter Count | 拆字反转 · Unpack & Flip

75. **`arithmetic_digit_slicing`**（Act 7.3 · `number`）
   - **视觉装置**：聚光下移至算术行：左区立起 127 + 677 = 804 竖式，亮金 #FFD43B 虚线垂直贯通个、十、百位；右区展示 GPT-2 真实切分 127(16799) 与 ␣6(718)|77(3324) 的错位琉璃格，并令四位数 1277 在 12|77（#19B5FE/#B87BFF）、1|277（#F25C3B/#58C4DD）与整块四位之间随机跳变，中轴亮起珊瑚红 #E84C5C 不等号 ≠。随后切刀落下，分别整齐归位为 Llama 2 的翠绿 #2EC492 单数位格与 GPT-4 的亮金 #FFD43B 三位上限格。
   - **双语锚点**：数位对齐 · Place Value | 错位切分 · Arbitrary Split | 逐位规则 · Digit Rule

76. **`python_whitespace_crisis`**（Act 7.4 · `number`）
   - **视觉装置**：画面展开双轨 Python FizzBuzz 真实缩进代码台：上轨 GPT-2 将 `    for` 与 `        if` 前的每个空格逐格炸裂为一串珊瑚红 #E84C5C 琉璃小格 `220 | 220 | 220 | 220`，右侧 A 类高饱和实心 `1024` 上下文容量条（#E84C5C 配 1px #FFFFFF 锐边）瞬间濒临爆满；下轨 GPT-4 将四格与八格连续空白各自收拢为单只翠绿 #2EC492 琉璃块，上下文占用条回落大半并释放出亮青 #58C4DD 有效代码视野。
   - **双语锚点**：孤立空格 · Token 220 | 缩进膨胀 · Indent Bloat | 空白合并 · Whitespace Run

77. **`multilingual_fertility_tax`**（Act 7.5 · `number`）
   - **视觉装置**：四行同义语料在纯黑 #000000 画布左对齐铺开：首行英文 `Thank you` 仅占 `10449 | 345` 两格青色 #19B5FE 琉璃块，`Hello how are you?` 占 5 格；次行中文 `谢谢` 裂解为 `164, 108, 95, 164, 108, 95` 六格亮金 #FFD43B 字节块并由下括号每三格归拢一字；下两行韩语（15 tokens，#F25C3B）与印地语/缅甸语词元条向右剧烈拉长 2×–4×，右侧联动三根 A 类实心柱（上下文消耗、解码步数、API 费用）同步飙升为珊瑚红 #E84C5C。
   - **双语锚点**：分词膨胀 · Fertility Tax | 多字节 · Multi-Byte | 上下文账单 · Token Cost

78. **`trailing_space_bug`**（Act 7.6 · `number`）
   - **视觉装置**：直接驱动 return-bench.ts 的 trailingSpace 双轨分布台：顶部标尺打出 `ice␣cream␣shop` 并以亮金 #FFD43B 托起第二个空格 `␣`。上轨「整串 Joint」渲染 `ice(501)`、`␣cream(8566)`（#58C4DD）与 `␣shop(6128)`（#2EC492），引出一条翠绿 #2EC492 贝塞尔轨迹精准登顶右侧训练分布密度峰；下轨「分开 Split」在亮金虚线 `Prompt` 处截断，析出孤立红格 `␣(220)`（#E84C5C）与紫色 `shop(24643)`（#B87BFF），轨迹骤然坠入右侧扁平珊瑚红 #E84C5C 分布外长尾。
   - **双语锚点**：前导空格 · Leading Space | 孤立 220 · Lone Space | 分布外 · Out of Distribution

79. **`glitch_token_mystery`**（Act 7.7 · `question`）
   - **视觉装置**：直接驱动 glitch.ts 的 glitchMystery 实测散点与复述工作台：左半区在 #666666 坐标轴上绘制 GPT-J 6B 真实嵌入投影（横轴范数 `‖e‖₂` 自 1.75 至 2.00，纵轴 `e[0]`），正常青色 #19B5FE 点群左侧浮现一簇紧贴 1.74 附近的亮金 #FFD43B 离群点，30 倍放大镜锁定 `␣SolidGoldMagikarp (ID 43453)`。右半区输入金色琉璃框 `Repeat: ␣SolidGoldMagikarp`，输出导线激起一道阻尼震荡的珊瑚红 #E84C5C 失真波形并跳出异常词 `distribute`，尾音落入 1.5s 悬念留白。
   - **双语锚点**：幽灵词元 · Glitch Tokens | 范数离群点 · Norm Outlier | 复述崩坏 · Derailment

80. **`glitch_token_cause`**（Act 7.8 · `reveal`）
   - **视觉装置**：直接驱动 glitch.ts 的 glitchCause 上下双漏斗破案装置：上方青色 #19B5FE「Tokenizer Corpus」漏斗密集流过 `␣SolidGoldMagikarp` 脉冲（#58C4DD），在右上词表铸出亮金 #FFD43B 琉璃槽 `43453`；下方翠绿 #2EC492「LLM Corpus」漏斗出口被一道珊瑚红 #E84C5C 竖闸截断并亮出 `n = 0`。右侧紫色 #B87BFF 嵌入表第 `43453` 行保持锯齿状随机实心柱不变，左下方点亮亮金公式 `W[i] = W₀[i]`，推理读取线将该原始随机向量原封不动拷入右下 `Forward` 通道。
   - **双语锚点**：语料错配 · Corpus Mismatch | 冻结初值 · W[i] = W₀[i] | 野内存 · Raw Noise

81. **`json_vs_yaml_token_bill`**（Act 7.9 · `number`）
   - **视觉装置**：直接驱动 closing.ts 的 cost 双栏序列化计费台：左栏以青色 #19B5FE 展开真实 T 恤商品 JSON 代码片段及词元切分底线，下方 32 列 A 类实心方格阵列逐一填满全部 `116 tokens`；右栏以紫色 #B87BFF 展开完全等价的 YAML 记录，实心阵列仅填至 `99 tokens`，末尾整齐留出 17 个 #666666 空心省钱格，左下角清晰锚定 `cl100k_base`。
   - **双语锚点**：JSON · 116 Tokens | YAML · 99 Tokens | 编码密度 · Token Density

82. **`why_not_delete_tokenizer`**（Act 7.10 · `prose`）
   - **视觉装置**：中央金色 `Tokenizer` 切刀向上虚化抽离（以亮金 #FFD43B 虚线框标记缺席），原本紧凑的翠绿 #2EC492 `N` 词元条瞬间横向弹开 4 倍，化作 `0..255` 亮青 #58C4DD 原始字节长带。左侧 `N × N` 青色 #19B5FE 自注意力方阵同步向右下剧烈扩张 16 倍为 `4N × 4N` 珊瑚红 #E84C5C 实心巨阵；下方一排等高深橙 #F25C3B FLOPs 算力柱在确定性字节 `q → u` 与高熵推理位上机械消耗着完全相同的高度。
   - **双语锚点**：二次注意力 · N² Attention | 序列拉长 · 4× Bytes | 均摊算力 · Uniform FLOPs

83. **`tokenizer_free_architectures`**（Act 7.11 · `prose`）
   - **视觉装置**：顶栏沿 #666666 时间轴依次亮起 `ByT5 (2022) → MegaByte (2023) → BLT (2024) → H-Net (2025)`（#58C4DD）。左侧三条低信噪比原始流并行汇入：UTF-8 文本字节（#19B5FE）、视频像素块（#B87BFF）与 DNA `A C G T` 碱基序列（#2EC492）。穿过中央亮金 #FFD43B 层级动态切块透镜后，平坦可预测区自动融合成宽块、高惊喜度边界保留窄块，精准点亮右侧两座核心法则立柱：青色 #19B5FE「序列抽象」与翠绿 #2EC492「自适应计算」。
   - **双语锚点**：无分词探索 · Byte Models | 序列抽象 · Abstraction | 自适应计算 · Adaptive Compute

84. **`closing_end`**（Act 7.12 · `prose`）
   - **视觉装置**：承接 closing.ts 终幕门控：`Token | ization` 经金色切刀化作 `30642 | 1634` 两块琉璃词元后，镜头缓缓拉远，这扇亮金 #FFD43B 分词门控严丝合缝嵌回 CS336 五大垂直立柱（Basics · Systems · Scaling · Data · Alignment）首柱底座，顶冠亮起等式 `Accuracy = Efficiency × Resources`（#FFD43B / #19B5FE），右侧微亮翠绿 #2EC492 接力节点 `L02 · Resource Accounting`。旁白落音瞬间背景结构轻柔退暗，中央浮现亮金 #FFD43B 宋体主标题 `课程全景与分词：把字拼成词元` 与纯白副标 `CS336 · L01`，以 1.00 → 1.03 极轻推镜沉静定格 1.5s 后收黑。
   - **双语锚点**：效率定律 · Efficiency | 课程全景与分词：把字拼成词元 | 下节 · L02 FLOPs

