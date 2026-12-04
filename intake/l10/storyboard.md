# L10 分镜 · 下一个词元要等多久？ · LLM Inference from First Principles

> **7 幕 · 84 镜 · 44 分钟目标。** 英文 Percy Liang 风格口播（`Orus`），底部纯中文字幕，画面关键锚点 `中文 · English` 双语对照。一条实时用户请求线贯穿全片：先量清三只钟与自回归串行瓶颈，再算透每字节算术强度与 Llama 2 13B 单卡账本，继而拆解 KV Cache 压缩、量化剪枝、无损推测解码与 Orca / vLLM 实时调度。

**材质、构图与时钟**：正文纯黑 `#000000` 暗色琉璃舞台，严格使用 3B1B 16+1 色板（A 类纯数据几何 `fillOpacity: 0.78~0.92` + `1–1.5px #FFFFFF` 锐边；B 类载字玻璃框 `fillOpacity: 0.32~0.40` + `2px` 高饱和描边 + `#FFFFFF` 纯白字；零圆角卡片、零 3D 立方体、零汉字描边动画）。核心装置占安全区宽 `62%–86%`、高 `52%–78%`，图元下界不超过 `y=890`，字幕居 `y=930–1060`；每镜严格配 **3 组 `中文 · English` 双语锚点**。全片仅在第 **17、32、47、64、80** 镜切入 5 次 `#F2F1EC` 文献暖纸切面（间距 `15/15/17/16` 镜 ≥ 5 分钟，1px `#C8C6BE` 纸边，右下角 `≥18px` 作者年份，图号不入画）。7 个 `question` 镜（第 8、21、34、44、58、66、82 镜）在口播结束后挂载 `180f`（`3.0s`）金色倒计时圆弧。

---

## Act 1 · 谁在等下一个词元？ · Whose Clock?

> 原录 `[00:00:05–00:14:22]` · 第 1–12 镜。本幕全程为纯黑 `#000000` 暗色琉璃舞台，不切暖纸；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

1. **`prompt_waits_for_an_answer`**（Act 1.1 · `prose`）
   - **视觉装置**：纯黑 `#000000` 画布顶部滑出三讲脉络条（`L09 Scaling Laws I` → `#FFD43B` 亮金点亮 `L10 Inference` → `L11 Scaling Laws II`），0.4s 展开占安全区 84% 宽高的主舞台：中央矗立一座带冰蓝锁扣的 B 类玻璃矩阵 `Frozen Weights (Trained Once)`；左侧一条 `#19B5FE` 青蓝提示请求线射入矩阵，右侧时间轴标尺停在等待空白区，随即依次冒出多枚 `#2EC492` 翠绿回答词元；下方并排对照两根账单条——上方 `#B87BFF` `Training · One-Time Cost` 单次脉冲，下方 `#FFD43B` `Inference · Paid Every Single Day` 永续延伸的亮金柱列。
   - **双语锚点**：第十讲推理专题 · Lecture 10 Inference | 冻结权重服务请求 · Frozen Weights Serving | 一次性训练与每日推理 · One-Time vs Daily Cost

2. **`generation_inside_training`**（Act 1.2 · `prose`）
   - **视觉装置**：承接主矩阵向右展开五条高对比扁平推理工作流泳道（占安全区 84% 宽、72% 高）：上方四条并列点亮 `#19B5FE` `Chat Assistant`、`#2EC492` `Code Completion`、`#FFD43B` `Autonomous Agents` 与 `#29ABCA` `Batch Data & Generative Eval`；最下方特写展开 `#B87BFF` `RL Training Loop` 闭环轨——模型先跑推理吐出多条 `Rollout` 轨迹，经 `#F25C3B` `Reward / Verifier Score` 打分门后才回流触发 `Weight Update`（明确展示采样途中权重锁定、打分后才更新），直观证明推理已深嵌训练本身。
   - **双语锚点**：五大推理场景全貌 · 5 Inference Workloads | 生成式评测依赖推理 · Generative Evals | 强化学习内嵌推理 · RL Rollouts Need Inference

3. **`four_days_of_tokens`**（Act 1.3 · `number`）
   - **视觉装置**：0.4s 净切为纯黑双轨量级对照坐标台（占安全区 84% 宽、74% 高）：横轴标 `Days (0 → 5)`，纵轴标 `Trillion Tokens (0 → 40T)`；水平高悬一条 `#FFD43B` 亮金参考线 `DeepSeek-V4 Training Total: ~32T Tokens`，左下原点射出一道锐利攀升的 `#19B5FE` 青蓝斜线 `OpenAI Daily Inference: ~8.6T / day`（实心阶梯日增量柱同步填充）；亮白交点游标精准停在 `3.72 Days` 处突破 `32T` 红线并继续向右延展至第 5 天，顶部附清白注记 `Raw Token Count (Not FLOPs Equivalence)`。
   - **双语锚点**：日产八点六万亿词元 · ~8.6T Tokens / Day | 对比三十二万亿训练 · vs ~32T Training Tokens | 不到四天追平总训练 · < 4 Days to Match

4. **`reader_and_agent`**（Act 1.4 · `prose`）
   - **视觉装置**：上下双层对比舞台打破人类阅读天花板（占安全区 84% 宽、72% 高）：上层 `Chatbot Mode` 一条平缓的 `#2EC492` 可见输出流被右侧 `#666666` 竖直虚线 `Human Reading Speed Ceiling` 温和截住；下层 `Agentic World` 从同一条 `User Query` 爆发展开长达五倍的内部高密度词元流水线——`#19B5FE` `Think & Reason` → `#FFD43B` `Tool Call` → `#B87BFF` `Inspect & Loop`（均标 `Hidden From User`），直到最末端才输出一小段 `#2EC492` 最终可见答复，右侧亮出无上限箭头 `Tokens = Compute · No Reading Ceiling`。
   - **双语锚点**：人类阅读速度上限 · Human Reading Ceiling | 智能体隐藏思考链 · Hidden Agentic Trace | 词元即无上限算力 · Tokens = Compute

5. **`where_inference_runs`**（Act 1.5 · `prose`）
   - **视觉装置**：纯黑舞台构建四轨推理生态架构矩阵（占安全区 84% 宽、74% 高）：顶部左右并列双商业扇区 `Closed API Providers` 与 `Open-Weight Serving Providers`；主体横向铺开四条高饱和 B 类引擎泳道——`#19B5FE` `vLLM`（`General-Purpose Go-To`）、`#FFD43B` `SGLang`（`Agentic Workloads`）、`#2EC492` `NVIDIA TensorRT-LLM`（`Fast Specialized GPU`）与 `#B87BFF` `llama.cpp`（`Local CPU Inference`），四轨右侧汇入一枚共同的 `#FFFFFF` 计时器徽标，严禁伪造跑分柱，顺势引出「快」的精确度量。
   - **双语锚点**：闭源与开源服务生态 · Closed vs Open Serving | 四大主流推理引擎 · vLLM · SGLang · TRT · llama.cpp | 提速十趴即巨额红利 · Even 10% Speedup Matters

6. **`first_visible_token`**（Act 1.6 · `prose`）
   - **视觉装置**：镜头拉近一条单用户实时请求时间轴（占安全区 84% 宽、68% 高）：左端落点 `t₀` 亮起 `#19B5FE` `Query Sent`，右侧大段空黑屏幕标着刺眼的 `#E84C5C` `Blank Screen · Waiting...`；一枚 `#FFD43B` 亮金游标从 `t₀` 连续右移，直至首个 `#2EC492` 翠绿词元块 `Token 1` 在 `t₁` 猛然点亮，上方卡尺立刻锁死区间 `TTFT = t₁ − t₀ (Seconds)`；随后 `Token 2, 3, 4…` 沿右侧流淌出来，下方同步浮现人眼阅读波浪带，直观区分「死等首字」与「边读边生」。
   - **双语锚点**：首词元等待延迟 · Time to First Token (TTFT) | 空白屏幕静默痛点 · Blank-Screen Wait | 交互体验首要指标 · Key Interactive Metric

7. **`two_rates_one_stream`**（Act 1.7 · `number`）
   - **视觉装置**：纯黑上下双屏并列拆解两只钟（占安全区 86% 宽、74% 高）：上屏 `Latency (Single User)` 聚焦单条词元流，一枚 `#FFD43B` 精密卡尺精准夹在相邻两枚词元之间标出 `Δt (sec / token)`，右标 `Interactive Reader`；下屏 `Throughput (All Concurrent Queries)` 铺开 `6` 条并行用户词元轨，一道宽大的 `#19B5FE` 亮青 `1-Second Window` 竖直读窗同步清点窗内全部词元总数标出 `Total Tokens / sec`，右侧切换至 `#B87BFF` `1 PB Offline Batch Job` 强调只看总完工时间，预告两者即将对立。
   - **双语锚点**：单请求词元间隔 · Latency (sec / token) | 全服总产出速率 · Throughput (tokens / sec) | 交互体验对离线批处理 · Interactive vs 1 PB Batch

8. **`missing_sequence_axis`**（Act 1.8 · `question`）
   - **视觉装置**：左右双区对称展示训练与推理的结构悬念（占安全区 84% 宽、72% 高）：左区 `Supervised Training` 将一整行 `8` 枚青蓝实心词元一次并行压入共享 B 类 `Transformer` 权重块，瞬间产出满幅矩阵乘高光；右区 `Inference Generation` 拥有一模一样的 `Transformer` 权重块与等宽槽位，然而前缀之后全是一排悬停的 `#FFD43B` 亮金空虚线框 `[ ? ] [ ? ] [ ? ] [ ? ]`，金色游标停在首个空框前（绝不提前画依赖箭头或剧透答案）。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
   - **双语锚点**：训练整序列并行 · Parallel Training Sequence | 推理同权重同形状 · Same Model, Same Shapes | 为何不能并行生成？ · Why Not Parallelize?
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

9. **`known_text_unknown_text`**（Act 1.9 · `reveal`）
   - **视觉装置**：金色圆弧收束瞬间展开上下对照揭晓真相（占安全区 86% 宽、74% 高）：上轨 `Supervised Training` 亮出清晰的 `#19B5FE` 下三角因果掩码网格，所有已知文本输入同步就位，整行 `8` 列输出在单拍内齐刷刷点亮；下轨 `Autoregressive Generation` 则逐拍推进——第 1 步采样出的 `#FFD43B` 实心词元 `x_t` 必须先沿回传弧线落回底部输入槽，第 2 步计算通道才解锁亮起，一步扣一步串行推进，底部大字铭刻 `Core Takeaway: Sequential Dependency → Low Compute Utilization`。
   - **双语锚点**：训练输入全部就位 · All Inputs Already Known | 自回归逐词串行依赖 · Autoregressive Dependency | 算力难以吃满根源 · Root of Low Utilization

10. **`red_dimension_disappears`**（Act 1.10 · `prose`）
    - **视觉装置**：0.4s 切入借鉴 Google Scaling Book 的纯黑张量流图解舞台（占安全区 84% 宽、70% 高，右下角 `18px` 宋体标 `Austin et al. · Scaling Book`）：左侧 B 类玻璃张量 `[B, T, D]` 与中央权重矩阵 `[D, H]` 并列，共有维度 `D` 以耀眼的 `#E84C5C` 珊瑚红脉冲同步扫描并做点积累加；向右生成输出 `[B, T, H]` 瞬间，两个红色 `D` 边沿化作微光消散，而黑色普通维度 `B, T, H` 稳稳留存，右侧色卡图例锁定 `Red = Contracting (Summed Away)` 与 `Black = Regular (Kept)`。
    - **双语锚点**：红色收缩维求和消去 · Red = Contracting Dim | 黑色普通维原样保留 · Black = Regular Dim | 凭形状读出权重共享 · Shapes Reveal Reuse

11. **`blue_dimension_survives`**（Act 1.11 · `prose`）
    - **视觉装置**：承接上一镜色卡，在纯黑舞台隆重引入第三色 `#19B5FE` 亮青 `Blue = Batching Dimension`（占安全区 84% 宽、72% 高）：左右展开 `4` 条彼此隔开的并行配对条带（`Seq 0 .. Seq 3`），每条的 `B` 标记均发蓝光并成对对齐——金色点积光标仅在各自同一条 `Seq i` 内部做独立点积，绝不跨行混乘，结果依然保留完整的蓝色 `B` 维；右侧弹出醒目预警标牌 `Blue B = No Cross-Sequence Sharing (Foreshadow: Attention Bottleneck)`。
    - **双语锚点**：蓝色配对批处理维 · Blue = Batching Dim | 逐行独立无跨序复用 · Paired, Not Summed | 埋下注意力瓶颈伏笔 · Attention Bottleneck Ahead

12. **`block_shapes_set_the_stage`**（Act 1.12 · `number`）
    - **视觉装置**：完整展开占安全区 86% 宽高的扁平 `Transformer Block` 张量电路图（零 3D 块）：输入 `X[B, T, D]` 先进入左半 `Attention` 模块（分出 `Q[B, T, N, H]`、`K/V[B, S, K, H]`，点亮蓝色 `B` 配对符号），再流向右半 `Gated MLP`（`Up/Gate: D → F` 汇合后 `Down: F → D`）；底部四枚高对比常数标尺依次亮起 `D = N·H`、`F ≈ 4D`、`S = History Tokens`、`T = New Query Tokens (Decode: T = 1)`，为第二幕算术强度推导铺平全部符号。
    - **双语锚点**：完整块级张量电路 · Transformer Block Shapes | 头宽与前馈约定 · D = N·H, F ≈ 4D | 历史长 S 与新查询 T · History S vs Query T

---

## Act 2 · 一份权重能用几次？ · Arithmetic per Byte

> 原录 `[00:14:22–00:25:22]` · 第 13–24 镜。本幕仅在第 17 镜切入全片首张 `#F2F1EC` 文献/规格暖纸切面（`NVIDIA · H100 SXM`），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

13. **`one_weight_matrix`**（Act 2.1 · `number`）
    - **视觉装置**：纯黑 `#000000` 画布构建等比例二维扁平矩阵乘法热身台（占安全区 84% 宽、70% 高）：左侧 `#19B5FE` 青蓝激活矩阵 `X[B, D]` 与中央 `#2EC492` 翠绿权重矩阵 `W[D, F]` 共享等长的红色收缩边 `D`，右侧立起 `#FFD43B` 亮金输出矩阵 `Y[B, F]`；一束亮白光标同时扫过 `X` 的第 `i` 行与 `W` 的第 `j` 列，在 `Y[i, j]` 交点精准落下一枚实心金点，三大矩阵严锁原点为下镜面积计账铺路。
    - **双语锚点**：扁平矩阵乘法热身 · X[B,D] · W[D,F] → Y[B,F] | 共享收缩维边长 D · Shared Contracting D | 行列点积落位输出 · Dot Product per Entry

14. **`multiply_add_and_write`**（Act 2.2 · `number`）
    - **视觉装置**：锁定三块矩阵原位，在底部架起一条清晰的 `#B87BFF` `HBM ↔ SRAM` 显存总线（占安全区 86% 宽、74% 高）：左侧几何区依次点亮三笔 BF16（`2 Bytes/Param`）流量箭头——向上读 `X`（`2BD Bytes`）、向上读 `W`（`2DF Bytes`）、以及反方向向下写回 `Y`（`2BF Bytes`）；右侧公式区同步亮出 `FLOPs = 2BDF (Cubic)` 对 `Bytes = 2(BD + DF + BF) (Quadratic)`，用面积对比突出「读写二次项、计算三次项」。
    - **双语锚点**：一乘一加计二倍 · 2BDF FLOPs (Cubic) | 读入与写回均耗带宽 · Read X, W & Write Y | 内存二次对计算三次 · Quadratic IO vs Cubic

15. **`three_rectangles_one_ratio`**（Act 2.3 · `number`）
    - **视觉装置**：把上一镜三块矩形按真实比例平移至分数线下方的分母槽，上方分子槽点亮 `2BDF`（占安全区 84% 宽、72% 高）：分子分母的系数 `2` 齐刷刷亮红划去，清晰定格 `Arithmetic Intensity I = BDF / (BD + DF + BF) FLOP/byte`；右侧展开特殊对称验证窗——令 `B = D = F = n` 时三块面积齐平，公式瞬间化简为 `I = n / 3`（方阵越大越划算），随即开始将左侧输入矩阵 `X` 的高度 `B` 向上压薄。
    - **双语锚点**：算术强度精确比值 · I = BDF / (BD+DF+BF) | 每字节榨出浮点算力 · FLOPs per HBM Byte | 大方阵强度达 n/3 · Square Limit: n / 3

16. **`thin_batch_limit`**（Act 2.4 · `reveal`）
    - **视觉装置**：锁定薄条宽度 `B`，同步将 `D = F = c·B` 的倍数滑块 `c` 从 `1 → 5 → 20 → 100` 连续拉大（占安全区 84% 宽、74% 高）：左侧分母三块面积里，`#2EC492` 巨型权重面积 `DF` 迅速膨胀吞占超过 `98%` 视野，把 `BD` 与 `BF` 挤成两根极细边线；右侧曲线同步绘出 `I = B·c / (c + 2)` 平滑向上逼近 `#FFD43B` 亮金水平渐近线 `I → B`，直观揭示「大模型瘦批次下，算术强度约等于批量大小 B」！
    - **双语锚点**：权重面积主导分母 · Weight DF Dominates | 瘦批次极限收敛至 B · Thin-Batch Limit: I ≈ B | 每字节权重复用 B 次 · Reuse Scales With B

17. **`hardware_balance`**（Act 2.5 · `number`）
    - **视觉装置**：镜首切入全片首张 `#F2F1EC` 浅米白规格暖纸切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标 `NVIDIA · H100 SXM`），高对比框出硬件规格关键行 `HBM3 Bandwidth = 3.35 TB/s`，右侧黑板并列锁定课堂密集算力分子 `Dense BF16 = 989 TFLOP/s`（严禁拿稀疏加速标称值混充）；秒单位对位相消后，一道 `#FFD43B` 亮金标杆精准钉死在 `295.22 FLOP/byte` 处，纸面平滑退回纯黑画布并把 `295` 竖直红线横亘于算术强度数轴中央——左标 `#E84C5C` `Memory-Bound (Bad)`、右标 `#2EC492` `Compute-Bound (Good)`。
    - **双语锚点**：H100 密集算力与带宽 · 989 TFLOP/s ÷ 3.35 TB/s | 硬件平衡线二九五 · Balance ≈ 295 FLOP/byte | 计算受限对显存受限 · Compute vs Memory Bound

18. **`one_row_against_hbm`**（Act 2.6 · `number`）
    - **视觉装置**：锁住上一镜的 `295.22` 亮金硬件平衡线，在左侧演示 `B = 1` 极端单请求矩阵向量乘（占安全区 86% 宽、74% 高）：整张庞大厚重的 `#2EC492` `W[D, F]` 矩阵轰隆隆跨过 HBM 总线搬入 SRAM，却只服务上方一根纤细如针的 `#19B5FE` 单行向量 `x[1, D]`；下方对数算术强度数轴上，一枚孤零零的 `#E84C5C` 珊瑚红实心点跌落在最左端 `I ≈ 1 FLOP/byte`（距离 `295` 足足相差近三百倍！），顶部张量核心阵列超过 `99%` 暗淡闲置，定格单流推理的残酷现实。
    - **双语锚点**：单请求矩阵向量乘 · B = 1 MatVec Workload | 强度暴跌至一左右 · I ≈ 1 (300× Below Peak) | 张量核心大片闲置 · Tensor Cores Starved

19. **`heads_per_group`**（Act 2.7 · `prose`）
    - **视觉装置**：0.4s 切换为纯黑分组查询注意力 `GQA` 纠偏连线台（占安全区 84% 宽、70% 高）：顶部横向排开 `N` 枚 `#19B5FE` 青蓝查询头 `Q Heads`，下方排开 `K` 枚 `#FFD43B` 亮金键值头组 `KV Heads`；每连续 `G` 条查询线精准汇入同一枚键值头节点（亮起清晰分组括号 `G Queries / Group` 与底栏大括号 `K Groups`），右侧大字固定三字母恒等式 `N = K · G`，并以温和勾选标牌记录课堂实时订正，确保后续缓存账本零歧义。
    - **双语锚点**：分组查询精确口径 · Clean GQA Convention | K 组键值与每组 G 头 · K Groups, G Queries Each | 总查询头数 N 等于 KG · Exact Identity N = K·G

20. **`rerunning_the_prefix`**（Act 2.8 · `number`）
    - **视觉装置**：纯黑舞台重现经典歌词前缀朴素生成演示（占安全区 86% 宽、74% 高）：顶部固定原始词元条 `Never | going | to | give | you`，首次过模型采出 `#FFD43B` `up`；第二行拼接后重新从头送入黑箱，整片已算过的下三角注意力矩阵再次刺眼地全盘泛红重算（标出每步 `O(t²)`）；右侧同步堆叠起陡峭窜升的 `#E84C5C` 三次方柱状累积计算量 `Σ t² = O(T³) FLOPs`，直观呈现无缓存朴素推理的算力灾难。
    - **双语锚点**：经典前缀朴素重算 · Naive Prefix Recompute | 每步平方级重复开销 · O(t²) Per Step | 累计飙升至三次方 · O(T³) Total Compute

21. **`which_prefix_entries_change`**（Act 2.9 · `question`）
    - **视觉装置**：把上一镜的两次前向传播并排对齐放大（占安全区 84% 宽、72% 高）：上排 `Step t: [Never, going, to, give, you]` 与下排 `Step t+1: [Never, going, to, give, you, up]` 逐词对齐，左侧附小窗对比 `Bidirectional Encoder`（末尾新词向前回传波纹染亮全部旧词）；主区右侧的 `Causal Transformer` 中，前五个前缀槽的键与值框统一蒙上悬念金雾 `[ ? ]`（绝不提前揭示是否改变）。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：双向模型全盘牵动 · Bidirectional Shifts All | 因果掩码单向隔离 · Causal Mask Isolation | 旧前缀键值会变吗？ · Do Old Prefix KVs Change?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

22. **`causal_prefix_is_immutable`**（Act 2.10 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间驱散迷雾，前五个前缀槽齐刷刷点亮璀璨的 `#2EC492` 翠绿等号链 `K₁..K₅, V₁..V₅ = 100% Identical!`（同时在末尾 `up` 与前五词之间竖起一道不可逾越的 `#FFD43B` 单向因果防火墙）；随即这五对不可变的键值矢量平滑滑入下方高饱和 B 类 `#19B5FE` `HBM KV Cache` 储藏槽并打上复用印章，一举将 `O(T³)` 灾难剪落。
    - **双语锚点**：因果前缀永不改变 · Immutable Causal Prefix | 历史键值存入显存 · Store K, V in HBM | 引入 KV Cache 复用 · Reuse via KV Cache

23. **`prefill_then_append`**（Act 2.11 · `prose`）
    - **视觉装置**：左右双阶段流水舞台清晰剖开推理两半生（占安全区 86% 宽、72% 高）：左区 `Stage 1 · Prefill (Parallel)` 整条五词提示一次并行冲过 Transformer，瞬间填满初始五格 `#19B5FE` KV Cache 并采出 `#FFD43B` `up`；跨过竖直分隔线进入右区 `Stage 2 · Generation (Sequential)`，唯有单个新词 `up` 进入窄通道，一边读取左侧已有缓存，一边在缓存右端优雅追加第 6 格新键值，再逐拍依次采出下一词元。
    - **双语锚点**：预填充并行建缓存 · Prefill (Parallel) | 逐词解码单步追加 · Decode & Append KV | 推理天然两阶段 · Two Distinct Stages

24. **`what_one_cache_slot_holds`**（Act 2.12 · `number`）
    - **视觉装置**：推镜特写 `HBM KV Cache` 五维张量账本（占安全区 84% 宽、72% 高）：扁平层级展开五条清晰实体标尺——`B Sequences` × `S Positions` × `L Layers` × `K KV Heads` × `(Key[H] + Value[H])`；左侧绿色勾号标出 `O(T³) Recompute Eliminated`，右侧却亮起一道来回奔涌的 `#E84C5C` 珊瑚红显存读取浪潮，标注 `Hidden Catch: Must Re-Read Entire Cache Every Decode Step!`，精准衔接到第三幕字节审计。
    - **双语锚点**：缓存五维精确结构 · B × S × L × K × 2H | 消灭三次方重算 · Eliminates O(T³) | 每步仍须整块重读 · Re-Read Every Step

---

## Act 3 · 为什么加一批用户也救不了注意力？ · The Private History

> 原录 `[00:25:22–00:35:07]` · 第 25–36 镜。本幕仅在第 32 镜切入 `#F2F1EC` 文献暖纸切面（`Dao et al., 2022 · FlashAttention`，距第 17 镜相隔 15 镜 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

25. **`four_workloads_one_notation`**（Act 3.1 · `prose`）
    - **视觉装置**：纯黑画布搭建一座占安全区 82% 宽的空白 `2 × 2` 推理剖析矩阵（行：`MLP` / `Attention`，列：`Prefill (T = S)` / `Generation (T = 1)`），四格暂留高亮空槽等待填数；顶部固定两枚共享尺标——`#19B5FE` `S = History Tokens` 与 `#FFD43B` `T = New Query Tokens`，左侧小标牌注明 `Focus on Dominant MatMuls Only`，以清晰总览开启逐格推导。
    - **双语锚点**：四象限统一记号 · 2×2 Workload Matrix | 预填充 T 等于 S · Prefill: T = S | 生成解码 T 等于 1 · Generation: T = 1

26. **`three_projections_same_rows`**（Act 3.2 · `number`）
    - **视觉装置**：镜头切入 `MLP` 象限，展开三联扁平投影引擎（占安全区 86% 宽、72% 高）：左侧 `B × T` 排独立词元行并行冲入三座 `#2EC492` 翠绿共享权重矩阵——`W_up [D, F]`、`W_gate [D, F]` 与 `W_down [F, D]`（标明各词元行之间零交叉连线）；每座矩阵上方同步跳出 `2BTDF FLOPs`，右侧汇总框亮出醒目亮金总和 `Total MLP Compute = 6 B T D F FLOPs`。
    - **双语锚点**：三张共享前馈权重 · Up, Gate & Down MatMuls | 词元间完全独立 · Independent Token Rows | 前馈总算力六倍积 · Total: 6 B T D F FLOPs

27. **`feedforward_byte_ledger`**（Act 3.3 · `number`）
    - **视觉装置**：承接三联投影引擎在底部展开 `HBM ↔ SRAM` 精确字节流水账（占安全区 86% 宽、74% 高）：三组不同色块的 A 类实心流量条依次入账——`#19B5FE` 输入输出 `X + Y = 4 B T D Bytes`、`#B87BFF` 上投影与门控中间写回 `4 B T F Bytes`、`#2EC492` 三张权重矩阵读取 `6 D F Bytes`；右侧同步拼出完整分数式 `I_MLP = 6BTDF / (4BTD + 4BTF + 6DF)`，各项单位对齐无误。
    - **双语锚点**：输入输出四倍流量 · In/Out: 4 B T D Bytes | 中间激活写回账本 · Intermediates: 4 B T F | 三权重矩阵六 DF · Weights: 6 D F Bytes

28. **`reuse_across_tokens_and_users`**（Act 3.4 · `reveal`）
    - **视觉装置**：在 `I_MLP` 分式左侧展开动态面积比较仪（占安全区 84% 宽、72% 高）：当 `B·T ≪ D, F` 时，分母里的 `#2EC492` 巨型权重块 `6DF` 压倒性占满舞台，将 `4BTD` 与 `4BTF` 压缩为近乎隐形的窄边（柔和淡出）；分子 `6BTDF` 与分母 `6DF` 同消 `6DF` 瞬间，中央璀璨绽放亮金结果 `I_MLP ≈ B · T`！上方动画展示全批次每位用户的每个词元齐刷刷共享同一块翠绿权重块。
    - **双语锚点**：大权重项主导分母 · 6DF Swamps Activations | 前馈强度化简为 BT · I_MLP ≈ B · T | 跨用户跨词元复用 · Shared Across Users

29. **`prefill_has_two_axes`**（Act 3.5 · `number`）
    - **视觉装置**：回到 `2 × 2` 矩阵上排 `MLP` 两格并同步点亮算术强度数轴（占安全区 86% 宽、74% 高）：左格 `Prefill (T = S)` 填入亮绿 `#2EC492` `I ≈ B · S`，数轴光标轻松冲过 `295` 硬件平衡线进入宽广的 `Compute-Bound` 绿区；右格 `Generation (T = 1)` 填入亮金 `#FFD43B` `I ≈ B`，随着 `T` 塌缩为 `1`，光标跌回平衡线左侧，唯留一根竖向 `Batch Size B` 拉杆指向右侧平衡线。
    - **双语锚点**：预填充前馈达 BS · Prefill MLP: B · S | 解码前馈仅剩 B · Decode MLP: B | 批量成唯一救命杆 · Batch B Is Only Lever

30. **`who_supplies_the_batch`**（Act 3.6 · `prose`）
    - **视觉装置**：左右双场景对照拆解批量 `B` 的真实来源（占安全区 84% 宽、70% 高）：左屏 `Offline Batch Processing` 展示整齐划一的 `#2EC492` 大矩形队列，工程师手控滑块直接把 `B` 拉到 `320 > 295` 稳稳吃满算力；右屏 `Live Chatbot Serving` 的请求流却忽疏忽密剧烈起伏（`B = 3 → 48 → 12 → 190` 实时跳动），标注 `Unpredictable Concurrent Users` 与预告角标 `Act 7: Continuous Batching`，随后视线移向 `2 × 2` 矩阵下排 `Attention`。
    - **双语锚点**：离线批量可控凑满 · Offline: Controllable B | 线上并发剧烈波动 · Online: Fluctuating B | 前馈可救再看注意力 · MLP Salvageable, Next Attn

31. **`queries_meet_their_histories`**（Act 3.7 · `number`）
    - **视觉装置**：切入 `Attention` 象限展开标准多头注意力计算引擎（占安全区 86% 宽、74% 高）：顶部 `#FFD43B` 查询 `Q[B, T, D]` 与左侧 `#19B5FE` 缓存键 `K[B, S, D]` 相遇计算 `Q·Kᵀ`（点亮 `2BSTD FLOPs`），随后归一化权重乘上右侧 `#2EC492` 缓存值 `V[B, S, D]`（再点亮 `2BSTD FLOPs`）写出输出 `O[B, T, D]`；右下总计框定格 `Total Attention Compute = 4 B S T D FLOPs`，中间悬停半透明 `S × T` 分数矩阵待下镜处置。
    - **双语锚点**：查询碰撞历史键值 · Q Meets Cached K, V | 两次核心矩阵乘法 · QKᵀ & Attn·V | 注意力总算力四倍积 · Total: 4 B S T D FLOPs

32. **`attention_without_score_spill`**（Act 3.8 · `number`）
    - **视觉装置**：镜首从半透明 `S × T` 分数矩阵切入本幕唯一 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标 `Dao et al., 2022 · FlashAttention`，图号不入画），清晰呈现分块片上融合核心机制——`S × T` 巨型分数矩阵在高速 SRAM 内原地消化、绝不溢写到慢速 HBM；退纸回纯黑舞台后，底部 HBM 流量账本干净划去 `S × T` 项，仅留 `Q + O = 4BTD` 与 `K + V = 4BSD`，汇总得 `Bytes = 4 B D (S + T)`。
    - **双语锚点**：FlashAttention 片上融合 · On-Chip SRAM Tiling | 分数矩阵不落显存 · No S×T HBM Spill | 理想流量四 BD 乘和 · Bytes = 4BD(S + T)

33. **`cancel_to_two_lengths`**（Act 3.9 · `number`）
    - **视觉装置**：纯黑大舞台中央展开震撼约分动画（占安全区 84% 宽、74% 高）：分子 `4 B S T D` 与分母 `4 B D (S + T)` 居中对齐，`4` 与 `D` 先相继消去，随即那枚发着蓝光的批量符号 `B` 在分子分母两侧同时闪烁并轰然化零消逝！最终仅余 `I_Attn = S·T / (S + T)`；下方立即代入双分支——左支 `Prefill (T = S) → S / 2`（长上下文健康），右支 `Generation (T = 1) → S / (S + 1) < 1` 跌入醒目的 `#E84C5C` 珊瑚红警戒槽！
    - **双语锚点**：批量 B 从公式蒸发 · Batch B Cancels Out | 预填充注意力为 S/2 · Prefill Attn: S / 2 | 解码注意力恒小于一 · Decode Attn: S/(S+1) < 1

34. **`can_more_users_help_attention`**（Act 3.10 · `question`）
    - **视觉装置**：左右分屏制造强烈视觉冲突（占安全区 84% 宽、72% 高）：左屏 `Generation MLP` 拖动并发用户滑块 `B = 1 → 64 → 512`，绿色强度指针欢快向右冲破 `295` 平衡线；右屏 `Generation Attention` 拖动完全相同的滑块 `B = 1 → 64 → 512`，珊瑚红强度指针却像被铁链锁死在 `< 1` 刻度纹丝不动！中间悬停亮金悬念槽 `Why Does B Rescue MLP Yet Fail Attention?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：堆用户救活前馈层 · More Users Rescue MLP | 堆用户救不了注意力 · Attention Stuck < 1 | 为何出现冰火反差？ · Why the Stark Split?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

35. **`weights_shared_histories_private`**（Act 3.11 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，左右同步剖开 HBM 搬运内幕（占安全区 86% 宽、74% 高）：左屏 `MLP` 底部仅搬来**一套** `#2EC492` 共享权重矩阵，上方 `User 1..4` 四道查询束全部汇聚共用同一块数据（`Reuse = B×`）；右屏 `Attention` 底部却被迫拖出四块互不相同的彩色私有缓存盒——`User 1 KV`、`User 2 KV`、`User 3 KV`、`User 4 KV`，每条查询各自撞向专属的蓝色 `B` 私有通道（`1:1 Private Traffic · Zero Sharing`），彻底揭晓 `B` 被约掉的物理根源。
    - **双语锚点**：前馈权重全员共享 · Shared MLP Weights | 缓存历史每人私有 · Private Per-User KV | 无跨用户复用红利 · Zero Cross-User Reuse

36. **`the_slowest_quadrant`**（Act 3.12 · `prose`）
    - **视觉装置**：拉回完整的 `2 × 2` 四象限总结棋盘（占安全区 84% 宽、74% 高）：左上 `Prefill MLP (B·S)` `#2EC492` 绿灯、左下 `Prefill Attn (S/2)` `#2EC492` 绿灯、右上 `Decode MLP (B)` `#FFD43B` 黄灯（批大可救）；唯独右下角 `Decode Attention (S/(S+1) < 1)` 剧烈泛起 `#E84C5C` 珊瑚红高饱和警报框，标定「自回归推理显存受限」的终极底座，平滑导入第四幕真实 GPU 数值实测。
    - **双语锚点**：四象限强度全景图 · Full 2×2 Intensity Map | 预填充稳居计算受限 · Prefill: Compute-Bound | 解码注意力致命瓶颈 · Decode Attn: Memory Wall

---

## Act 4 · 一辆车，两只钟 · Latency and Throughput

> 原录 `[00:35:07–00:45:47]` · 第 37–48 镜。本幕仅在第 47 镜切入 `#F2F1EC` 文献/教材暖纸切面（`Austin et al. · Scaling Book`，距第 32 镜相隔 15 镜 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

37. **`llama_on_one_h100`**（Act 4.1 · `prose`）
    - **视觉装置**：纯黑舞台构建 `Llama 2 13B × Single NVIDIA H100` 实算仪表台（占安全区 84% 宽、74% 高）：左侧勾勒单卡 `80 GB HBM · 3.35 TB/s` 物理边界框，右侧以整洁 B 类玻璃铭牌亮出全部精确参数——`S = 1024`、`D = 5120`、`F = 13824`、`L = 40`、`N = K = 40 (MHA)`、`H = 128`、`V = 32,000`；底部特别划叉清空训练遗留项 `Gradients = 0 · Optimizer = 0`，声明「假设搬运与计算完全重叠，总字节直定耗时」。
    - **双语锚点**：单卡 H100 实算平台 · Llama 2 13B on 1×H100 | 零梯度零优化器态 · No Grads or Optimizer | 总搬运字节定步时 · Bytes Govern Step Time

38. **`fixed_weight_intercept`**（Act 4.2 · `number`）
    - **视觉装置**：在单卡 `80 GB` 竖直显存槽底部逐层码放 A 类实心静态权重积木（占安全区 84% 宽、74% 高）：依次堆叠 `#B87BFF` `Embeddings (2VD)`、`#2EC492` `40× MLP (3DFL)` 与 `#19B5FE` `40× Attention Projections`，左侧求和跳出精确参数量 `P = 13.02B`，乘以 `2 Bytes/Param (BF16)` 后在显存槽内稳稳落位 `W = 26.03 GB`；右侧同步在 `(Batch B, Total Memory M)` 坐标纵轴钉死固定截距横线 `W = 26.03 GB`，任凭 `B` 增大也纹丝不动。
    - **双语锚点**：精确清点一百三十亿参 · P ≈ 13.02B Params | 静态权重二十六 GB · W ≈ 26.03 GB (BF16) | 纵轴固定截距基线 · Fixed Weight Intercept

39. **`two_different_twos`**（Act 4.3 · `number`）
    - **视觉装置**：镜头聚焦单条序列的 KV Cache 乘法解体台（占安全区 84% 宽、70% 高）：主公式 `C = S · K · H · L · 2 · 2` 居中展开，前四项代入 `1024 × 40 × 128 × 40`；尾部两枚因子 `2` 分别拉出独立高对比注解气泡——第一个 `#FFD43B` `× 2` 拆出并排的 `Key Vector` 与 `Value Vector` 实心块，第二个 `#19B5FE` `× 2` 展示单个标量占据 `Byte 0 + Byte 1 (BF16)`，彻底区分两个 `2` 的物理身份。
    - **双语锚点**：单序列缓存六因子 · C = S·K·H·L·2·2 | 第一个二计键与值 · First ×2: Key & Value | 第二个二计 BF16 字节 · Second ×2: BF16 Bytes

40. **`private_cache_slope`**（Act 4.4 · `number`）
    - **视觉装置**：把上一镜算出的精确单序列缓存 `C = 838.86 MB (800 MiB)` 化作一块亮青 A 类实心积木，随 `Batch B` 滑块向右递增逐块叠压在 `26.03 GB` 静态权重上方（占安全区 86% 宽、74% 高）：右区 `(Batch B, Memory M)` 坐标系从截距 `26.03 GB` 出发拉出笔直斜升的 `#19B5FE` 线性方程 `M(B) = W + B·C`，斜率卡尺清晰标出 `+0.839 GB / Request`，直观呈现每多一位活跃用户的显存增量。
    - **双语锚点**：单请求八三九兆字节 · C ≈ 838.9 MB / Seq | 总流量呈线性攀升 · Linear M = W + B·C | 每增用户加私有斜率 · Private Cache Slope

41. **`bandwidth_sets_step_time`**（Act 4.5 · `number`）
    - **视觉装置**：将总字节直线 `M(B)` 整体除以 `#FFD43B` 常量带宽 `β = 3.35 TB/s`，无缝转化为左半区单步延迟曲线 `t(B) = (W + B·C) / β`（单位 `ms / token`，占安全区 84% 宽、72% 高）：保留完全相同的截距形态与线性上升斜率；上方辅窗演示每一步所有用户齐步只拿 `1 Token`，随着 `B` 右推，单个用户的相邻词元间隔明显拉长。
    - **双语锚点**：字节除以三点三五 TB/s · t(B) = M(B) / β | 延迟随批量线性变差 · Latency Rises Linearly | 每步每人仅得一词 · 1 Token / User / Step

42. **`batch_over_step_time`**（Act 4.6 · `number`）
    - **视觉装置**：右半区并排展开系统吞吐量曲线 `R(B) = B / t(B) = β / (W/B + C)`（占安全区 86% 宽、74% 高）：随 `B` 从 `1` 向右增大，下方分母里的摊薄权重项 `#2EC492` `W / B` 迅速萎缩归零，推动亮青吞吐量曲线陡峭起飞；但在高处一根不可逾越的 `#FFD43B` 亮金水平虚线 `Asymptote β / C ≈ 3,994 tok/s` 稳稳封顶，曲线平滑趋近却永不冲向无穷大。
    - **双语锚点**：整机吞吐 B 除步时 · Throughput R = B / t | 权重开销随 B 摊薄 · W/B Amortizes Away | 渐近天花板近四千 · Asymptote β/C ≈ 3994

43. **`one_request_on_the_curve`**（Act 4.7 · `number`）
    - **视觉装置**：在并排的延迟与吞吐量双曲线上同时点亮最左端锚点 `B = 1`（占安全区 86% 宽、72% 高）：顶部 HBM 条显示 `26.03 + 0.84 = 26.87 GB`；左图延迟指针精准落位 `#2EC492` `8.02 ms / token`（口读 `~0.008 s`），右图吞吐量指针落位 `#19B5FE` `124.7 tokens / sec`（口读 `~124`），一条亮白等号桥连起两图读数标出 `At B = 1: User Speed = Server Throughput`。
    - **双语锚点**：单请求仅占二十七 G · B=1: 26.87 GB Total | 步时八毫秒飞快流淌 · ~8.02 ms / token | 单人速度等于总吞吐 · 124.7 tok/s Baseline

44. **`which_clock_gets_better`**（Act 4.8 · `question`）
    - **视觉装置**：保留 `B = 1` 起点锚标，将共享批量推杆一路向右滑至 `B = 64`（HBM 流量柱同步攀升至 `79.7 GB` 贴近 `80 GB` 红线，占安全区 84% 宽、72% 高）：左右两张坐标图的 `B = 64` 竖直截面都被 `#FFD43B` 亮金悬念幕布遮住，顶部挂出两枚待解指针表 `Per-User Latency (ms) → ?` 与 `Server Throughput (tok/s) → ?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：并发批量推至六十四 · Crank Batch B: 1 → 64 | 两只钟谁升谁降？ · How Do Both Clocks Move? | 快字背后的隐藏张力 · Hidden Tension in "Fast"
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

45. **`sixty_four_riders`**（Act 4.9 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间拉开双幕布，剧烈反差震撼呈现（占安全区 86% 宽、74% 高）：左图延迟攀升至 `#E84C5C` `23.8 ms / token`（变慢 `~3×`，标向下红箭 `Worse Latency`），右图吞吐量狂飙至 `#2EC492` `2,689 tokens / sec`（猛增 `~21.6×`，标向上绿箭 `Better Throughput`）！下方同步展开精炼的扁平「公交车比喻」图解——单个乘客等车更久，但整辆 64 座公交每小时运力碾压私家车。
    - **双语锚点**：单人延迟慢近三倍 · Latency: 8 → 23.8 ms | 整机吞吐猛涨廿一倍 · Throughput: 125 → 2689 | 公交车运力经典隐喻 · The Bus Tradeoff

46. **`capacity_stops_the_curve`**（Act 4.10 · `number`）
    - **视觉装置**：继续将 `B` 推杆拉向 `B = 256`（占安全区 86% 宽、74% 高）：右侧公式虚线继续外推出 `71.9 ms / token` 与 `3,562 tok/s`，可左侧的 `80 GB H100` 显存槽瞬间被冲上 `240.8 GB` 的刺眼 `#E84C5C` 珊瑚红巨柱猛然撞破，爆出 `OOM · Exceeds 80 GB H100!` 警报墙；旁侧用虚线框示意更大容量的 `B200` 可把红墙右移，但容量墙永远横亘在 `3,994 tok/s` 理论渐近线之前。
    - **双语锚点**：二五六批需二四一 G · B=256 Needs 240.8 GB | 撞破八十 G 显存墙 · Hits 80 GB H100 OOM | 容量截断渐近吞吐 · Memory Caps Asymptote

47. **`replicas_and_the_asymptote`**（Act 4.11 · `prose`）
    - **视觉装置**：镜首切入本幕唯一 `#F2F1EC` 浅米白教材暖纸切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标 `Austin et al. · Scaling Book`），呈现多机推理扩展脉络；暖纸退回纯黑舞台后，横向铺开 `M` 张独立 `H100` 副本槽（`Replica 1 .. Replica M`，占安全区 84% 宽、70% 高），每张卡各自稳守低延迟小批量 `t`，右侧汇总仪表盘同步亮出 `Per-User Latency = 1× (Unchanged)` 与 `Total Throughput = M×`，直观展示数据副本的水平扩展法则。
    - **双语锚点**：部署 M 份独立副本 · M Independent Replicas | 单卡延迟原封不动 · Same Per-Replica Latency | 总吞吐干净倍增 M 倍 · M× Total Throughput

48. **`first_token_rejoins_the_picture`**（Act 4.12 · `prose`）
    - **视觉装置**：在纯黑舞台拼合完整三指标决策罗盘（占安全区 84% 宽、72% 高）：上方 `#19B5FE` `TTFT (Prefill-Dominated)` 与左侧 `#FFD43B` `Decode Latency` 共同指向 `Small Batch`，右侧 `#2EC492` `Throughput` 指向 `Large Batch`，三股拉力将中心推杆绷紧；尾帧一根亮金箭头刺向最下方的 `KV Cache Size C`，揭示「只要把单序列缓存缩小，就能同时解放延迟、吞吐与容量」，完美推门进入第五幕。
    - **双语锚点**：首字延迟归属预填充 · TTFT Driven by Prefill | 小批保交互大批冲量 · Small B vs Large B | 缩缓存打破三难死结 · Shrink KV Cache (Act 5)

---

## Act 5 · 缓存能从哪里挤？ · Compressing the Cache

> 原录 `[00:45:47–01:04:29]` · 第 49–60 镜。本幕全程为纯黑 `#000000` 暗色琉璃舞台，不切暖纸；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

49. **`many_queries_fewer_memories`**（Act 5.1 · `prose`）
   - **视觉装置**：纯黑 `#000000` 画布延续第四幕显存柱，高对比对比「完整 KV Cache」与「分组查询注意力 `GQA`」压缩机制（占安全区 84% 宽、74% 高）：左区 `MHA` 每个词元下方并排挂满 `8` 组独立 `#19B5FE` `Q` 头与 `8` 组厚重 `#FFD43B` `K, V` 缓存盒；一道金色压缩束扫过右区 `GQA`，顶部 `8` 组 `#19B5FE` 查询头悉数保留，底部 `K, V` 缓存盒却精炼合并为仅 `2` 组共享节点（每 `4` 个查询共享 `1` 组键值），右侧同步标出压缩比 `N / K`。
   - **双语锚点**：显存瓶颈直指缓存 · KV Cache Dominates HBM | 保留全部查询头 · Keep All N Query Heads | 共享少数键值分组 · Share K KV Groups (GQA)

50. **`endpoints_of_grouping`**（Act 5.2 · `number`）
   - **视觉装置**：构建 `Ainslie et al. (2023)` 分组连续谱双区舞台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Ainslie et al., 2023 · GQA`）：上轨滑块横跨三座路标——左端 `#E84C5C` `K = 1 (MQA · Fast Yet Hurts Quality)`、中段 `#2EC492` `K = 8 (GQA Sweet Spot)`、右端 `#B87BFF` `K = N (MHA · Slow & Heavy)`；下区主坐标系按原图重绘 `Time per Sample` 随 `K` 变化趋势——从 `K = 1` 到 `K = 8` 耗时曲线几乎贴底保持飞快，越过 `8` 向 `MHA` 迈进时才骤然抬升，亮金框锁定 `K ≈ 8` 甜点区。
   - **双语锚点**：从单头到全多头谱系 · MQA (K=1) → GQA → MHA | 八组仍紧贴极致速度 · K=8 Stays Near MQA Speed | 速度与精度黄金甜点 · Speed-Quality Sweet Spot

51. **`forty_heads_eight_groups`**（Act 5.3 · `number`）
   - **视觉装置**：回到第四幕熟悉的 `Llama 2 13B on H100 (B = 64)` 仪表台，实时演示 `K = 40 → K = 8` 的五倍瘦身震撼（占安全区 86% 宽、74% 高）：左侧单序列缓存块从 `839 MB` 猛缩五倍至 `#2EC492` `168 MB`，总 HBM 占用柱从 `79.7 GB` 骤降至 `33.4 GB`；右侧两只钟同步跃迁——延迟指针从 `23.8 ms` 直线落到 `#2EC492` `9.97 ms`（快 `2.4×`），吞吐指针从 `2,689` 冲上 `#FFD43B` `6,417 tok/s`（翻倍暴涨），顶部亮起醒目标牌 `Less Memory → BOTH Clocks Win!`。
   - **双语锚点**：缓存直砍五分之一 · 40 → 8 KV Heads (5× Cut) | 显存骤降一半有余 · 79.7 → 33.4 GB @ B=64 | 延迟吞吐双双起飞 · 9.97 ms & 6,417 tok/s

52. **`spend_the_recovered_bytes`**（Act 5.4 · `reveal`）
   - **视觉装置**：利用刚刚在 `80 GB H100` 槽内腾出的 `46.6 GB` 翠绿空域，再次把批量推杆一路推上此前 OOM 崩溃的 `B = 256`（占安全区 86% 宽、74% 高）：这次 `65.6 GB` 总显存稳稳落在 `80 GB` 顶线之内绿灯亮起！右侧吞吐量仪表盘一举飙破 `#FFD43B` `13,068 tokens / sec`（延迟 `19.6 ms`，仍快于此前 `B = 64` 的 MHA！）；左下角弹出谨慎评估提示牌 `Grain of Salt: DeepSeek Showed GQA Can Hurt Quality`，顺势引出 MLA。
   - **双语锚点**：腾出显存解锁二五六批 · B=256 Now Fits (65.6 GB) | 吞吐冲破一万三千词元 · 13,068 tok/s @ 19.6 ms | 谨慎审视精度评测 · Salt on Accuracy Evals

53. **`a_latent_instead_of_full_heads`**（Act 5.5 · `number`）
   - **视觉装置**：展开 `DeepSeek-V2 Multi-head Latent Attention (MLA)` 瓶颈漏斗结构图（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `DeepSeek-V2, 2024`）：左侧高耸的 `#19B5FE` 完整多头宽度 `N·H = 16,384` 通过下投影漏斗骤压为一枚纤巧璀璨的 `#FFD43B` 共享潜向量 `Latent c = 512`（标明仅存这 `512` 维进 HBM，不再分别存两份 K/V），旁挂独立纤细的 `#B87BFF` `Decoupled RoPE = 64`（总计 `576 / layer / token`）；计算时右侧升维矩阵在线即时还原全套 `K` 与 `V` 向量，右下角辅表对照 `MHA vs GQA vs MLA` 质量优势。
   - **双语锚点**：低维共享潜向量缓存 · 16,384 → 512 Latent c | 解耦六十四维位置键 · +64 Decoupled RoPE | 在线升维还原全键值 · Reconstruct K, V On-the-Fly

54. **`where_to_squeeze`**（Act 5.6 · `prose`）
   - **视觉装置**：纯黑双栏对照回应课堂提问（占安全区 84% 宽、70% 高）：左栏演示 `#E84C5C` `Shrink Global Width D`——整座 Transformer 的嵌入、MLP 与注意力全线同步缩窄，标注 `Indiscriminate Cut (Unverified Control)`；右栏演示 `#2EC492` `Targeted Bottleneck Compression (MLA / GQA)`——MLP 与主体表征保持全宽丰满，唯独在 KV Cache 通道精准收腰，底部标牌点题 `Ablations Don't Compare Global D · Experiment to Find Tolerant Bottlenecks`。
   - **双语锚点**：全局变窄无差别削弱 · Shrink Global D vs MLA | 精准定位可压缩瓶颈 · Squeeze Right Bottleneck | 消融空白须实验验证 · Empirical Craft Required

55. **`borrow_a_previous_layer`**（Act 5.7 · `prose`）
   - **视觉装置**：将压缩视角旋转九十度切换至纵向深度轴，展现 `Cross-Layer Attention (CLA)`（占安全区 84% 宽、74% 高，右下角 `18px` 宋体标 `Brandon et al., 2024 · CLA`）：左区竖排 `Layer 1 → Layer 2 → Layer 3 → Layer 4`，传统模型每层各自伸出一块厚重 KV 块，开启 CLA 后 `Layer 2` 与 `Layer 4` 熄灭自身 KV 槽，直接拉出 `#FFD43B` 亮金借用导管连回 `Layer 1` 与 `Layer 3` 的缓存；右区同步绘出 `(KV Budget, Accuracy)` 帕累托前沿，CLA 翠绿曲线整体抬升压过基线。
   - **双语锚点**：跨层共享键值缓存 · Cross-Layer Sharing (CLA) | 偶层借用前层缓存 · Reuse Earlier Layer KV | 推高显存精度前沿 · Better Pareto Frontier

56. **`a_window_moves_with_the_token`**（Act 5.8 · `number`）
   - **视觉装置**：构建第四压缩维度——序列位置轴上的 `Sliding Window Attention` 联动台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Sparse Transformer · Longformer · Mistral 7B`）：左区下三角注意力网格中，除紧贴主对角线的 `#19B5FE` 亮青斜带 `Window Width w` 保持高饱和实心外，左下方庞大远古三角区悉数清空变黑（旁标 `KV Cache = O(w) · Independent of S!`）；右区叠起 `L` 层滑窗阶梯，一道 `#FFD43B` 亮金信息脉冲逐层向右跳跃传播，覆盖总跨度直达 `L · (w − 1)`。
   - **双语锚点**：局部滑动窗口斜带 · Sliding Window Width w | 缓存与总长彻底脱钩 · Cache O(w), Fixed vs S | 多层接力扩感受野 · L Layers Reach L(w−1)

57. **`holes_windows_and_global_layers`**（Act 5.9 · `prose`）
   - **视觉装置**：三联变体矩阵展示稀疏与混合注意力谱系（占安全区 86% 宽、72% 高）：左上小格绘出 `#29ABCA` `Strided / Dilated Holes` 间隔跳格连边；左下小格绘出 `#B87BFF` `Pinned Global Anchors + Sliding Window` 首列与斜带复合模式；右侧主舞台则重点展示前沿标配 `Interleaved Hybrid Stack`——每 `3–4` 层轻巧的 `#19B5FE` `Local Window Layer` 后穿插 `1` 层全幅 `#FFD43B` `Full Global Attention Layer`，直观平衡显存节省与远距直连通路。
   - **双语锚点**：空洞与全局锚点变体 · Strided & Global Anchors | 纯局部损伤长程精度 · Local Only Hurts Accuracy | 局全交错混合主干 · Interleaved Local + Global

58. **`window_or_summary`**（Act 5.10 · `question`）
   - **视觉装置**：纯黑舞台左右对峙展开长上下文记忆大考（占安全区 84% 宽、72% 高）：上方一条漫长文档流在远古位置藏着一枚耀眼 `#FFD43B` `Needle (Key Fact)`；左屏 `#19B5FE` `Sliding Window` 保留近处高清原字窗却眼看那根针滑出左边界；右屏 `#B87BFF` `Linear Attention / SSM (Mamba · DeltaNet)` 把整条历史折叠进一枚固定尺寸的紧凑递推状态盒 `Fixed Recurrent State`；底部悬停问号天平 `Sharp Local Buffer vs Compressed Global State?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
   - **双语锚点**：近处高清原字窗口 · Verbatim Sliding Window | 固定尺寸递推状态 · Fixed-Size SSM State | 大海捞针谁更占优？ · Needle Retrieval Tradeoff?
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

59. **`the_needle_and_the_state`**（Act 5.11 · `reveal`）
   - **视觉装置**：金色圆弧收束瞬间，左右双栏同时亮出透明利弊体检单（占安全区 86% 宽、74% 高）：左栏 `Sliding Window` 标 `#2EC492` `Exact Local Detail ✓` 与 `#E84C5C` `Zero Memory Past w ✗`；右栏 `Linear Attn / Mamba / DeltaNet` 标 `#2EC492` `Global Summary + Learnable Gating ✓` 与 `#E84C5C` `Compression Can Drop the Needle ✗`；下方两条进化箭头对比死板的固定窗与自带可学遗忘门的 `Mamba / Gated DeltaNet`，标明后者拥有更大潜力。
   - **双语锚点**：两派各守不同记忆 · No Free Lunch Tradeoff | 压缩状态难保精准捞针 · Compression Risks Needle | 动态门控潜力更大 · Mamba / DeltaNet Room

60. **`compress_then_select`**（Act 5.12 · `prose`）
   - **视觉装置**：构建 `DeepSeek` 序列级压缩-索引三级流水线并预告非自回归分支（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `DeepSeek-V4 Preview`）：上轨演示三级序列漏斗——原长词元串经 `#19B5FE` `CSA` 每 `m` 个合为一压缩块 → 经轻量高速 `#FFD43B` `DSA Indexer` 极速打分只选中亮金 Top-K 稀疏块送入主注意力 → 接入 `#B87BFF` `HCA` 更深压缩分支；底角另辟小窗展示 `#2EC492` `Diffusion LM` 整句并行去噪跃迁，随后平滑转入第六幕量化与推测解码。
   - **双语锚点**：每 m 词元压缩成块 · CSA: Compress m → 1 | 轻量索引极速挑块 · DSA Fast Sparse Indexer | 扩散模型非自回归 · Diffusion Parallel Path

---

## Act 6 · 有损的小模型，无损的抽样 · Shortcuts and Checks

> 原录 `[01:04:29–01:16:55]` · 第 61–72 镜。本幕仅在第 64 镜切入 `#F2F1EC` 文献暖纸切面（`Lin et al., 2023 · AWQ`，距第 47 镜相隔 17 镜 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

61. **`fewer_bits_per_entry`**（Act 6.1 · `number`）
   - **视觉装置**：纯黑舞台展开位宽阶梯压缩台（占安全区 84% 宽、72% 高）：左侧一根代表单个权重的 A 类实心比特条逐级折半——`#19B5FE` `BF16 (16 bits · 2.0 B)` → `#2EC492` `FP8 / INT8 (8 bits · 1.0 B)` → `#FFD43B` `INT4 (4 bits · 0.5 B · 4× Smaller)`（注记仅计净载荷不含尺度元数据）；右侧同步显示 HBM 总线流量瞬间减半再减半，带动延迟下降与吞吐上升两枚翠绿箭头齐头并进。
   - **双语锚点**：削减每项比特位宽 · BF16 → FP8 → INT4 | 显存搬运直砍四倍 · 2.0 B → 0.5 B (4× Less) | 延迟吞吐同步受益 · Faster Latency & Throughput

62. **`learn_with_rounding_or_after`**（Act 6.2 · `prose`）
   - **视觉装置**：上下双轨对照两条量化工程路线（占安全区 84% 宽、72% 高）：上轨 `QAT (Quantization-Aware Training)` 在庞大的 `#E84C5C` 昂贵预训练循环前向中嵌入 `Quantize → Dequantize` 阶梯舍入模块，权重在梯度洗礼下提前适应量化误差；下轨 `PTQ (Post-Training Quantization)` 直接接住已定型的冻结权重，仅用一小撮 `#2EC492` `Calibration Set` 低成本算出 `Scale s` 与 `Zero-Point z`，标出 `Cheap & Widely Adopted`。
   - **双语锚点**：量化感知训练昂贵 · QAT: Simulate in Training | 训练后量化低成本 · PTQ: Cheap Calibration | 尺度与零点映射网格 · Scale & Zero-Point Grid

63. **`where_rounding_error_goes`**（Act 6.3 · `prose`）
   - **视觉装置**：纯黑双区拆解 `Naive PTQ` 与 `GPTQ` 的本质差异（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Frantar et al., 2022 · GPTQ`）：左区 `Naive Per-Tensor` 把矩阵所有权重同时盲目四舍五入，残留的 `#E84C5C` 误差向量层层叠加导致输出偏离；右区 `GPTQ` 逐列推进——刚把第 `j` 列权重舍入到离散格，立刻借 `#FFD43B` 近似二阶 `Hessian` 曲率箭头把舍入误差实时补偿推送给右侧尚未量化的绿列权重，令整层输出误差几近归零！
   - **双语锚点**：朴素逐张量误差累积 · Naive Rounding Drifts | GPTQ 二阶海森补偿 · GPTQ Hessian Error Push | 误差转移未量化列 · Compensate Remaining Weights

64. **`which_channels_deserve_precision`**（Act 6.4 · `number`）
   - **视觉装置**：镜首切入本幕唯一 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标 `Lin et al., 2023 · AWQ`，图号不入画），高对比再现 `AWQ` 激活异常通道与权重精度对照直觉；退纸回纯黑舞台后，上方横排激活向量柱里绝大多数通道低矮平庸，唯独极少数 `#FFD43B` 亮金 `Outlier Activation Channels` 高耸入云！下方权重矩阵随之分层着装——`99%` 通道安心压至 `#19B5FE` `INT3`，唯独与金柱相乘的极少数关键列亮起 `#FFD43B` 高精度/通道缩放护盾，稳守精度。
   - **双语锚点**：异常大激活主导误差 · Outlier Activation Channels | 极少数关键通道护盾 · Protect Salient Channels | 其余压至三比特保真 · Rest INT3, Accuracy Intact

65. **`cut_first_then_heal`**（Act 6.5 · `prose`）
   - **视觉装置**：构建 `NVIDIA` 结构化剪枝与蒸馏三步手术台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Muralidharan et al., 2024 · NVIDIA`）：第一步 `Score & Prune` 用校准集给 `15B` 大模型的隐藏单元、注意力头与整层打分，金色剪刀精准剪除低分灰色模块瘦身至 `8B`（旁标准确率骤降的红灯 `Broken Frankenstein`）；第二步 `Post-Train & Distill` 注入远少于从零训练的翠绿修复数据流，准确率仪表盘迅速回满逼近原版 `15B` 水平。
   - **双语锚点**：十五 B 剪枝瘦身八 B · Structured Prune: 15B → 8B | 剪除低分头与整层 · Drop Units, Heads & Layers | 少量蒸馏快速疗伤 · Cheap Distillation Healing

66. **`always_one_hundred`**（Act 6.6 · `question`）
   - **视觉装置**：聚焦单个隐藏神经元在四条不同真实提示下的激活波形仪（占安全区 84% 宽、72% 高）：左侧对照一枚近零 `Dead Unit (≈ 0)` 已打红叉删除；中央特写一枚极其诡异的 `#FFD43B` 亮金神经元，横跨四条风马牛不相及的提示（`Prompt 1 .. Prompt 4`），它的输出读数死死停在一条笔直高位水平线 `Output ≡ 100.0`！右侧悬停高对比问号诊断牌 `High Magnitude (100) ⇒ Must Keep as Full Neuron?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
   - **双语锚点**：近零死神经元可删 · Near-Zero Dead Units | 恒定输出一百反例 · Constant Output ≡ 100 | 高幅度必有信息量？ · Does 100 Mean Useful?
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

67. **`constant_can_be_a_bias`**（Act 6.7 · `reveal`）
   - **视觉装置**：金色圆弧收束瞬间展开两步外科手术揭晓（占安全区 86% 宽、74% 高）：顶部统计表亮出诊断 `High Mean (100) · Zero Variance (σ² = 0) → Zero Input Discrimination`；左下小窗先演示粗暴归零 `Set to 0` 导致下游激活当场爆红崩坏；右主区则优雅执行数学折叠——把该神经元恒定乘出的 `100 · w_out` 整块平移吸收进下游线性层的 `#2EC492` 翠绿偏置向量 `b' = b + 100 · w_out`，随即干净删去该神经元，下游输出分毫不差！
   - **双语锚点**：高均值零方差无信息 · High Mean, Zero Variance | 粗暴归零会毁掉下游 · Blind Deletion Breaks Math | 常数吸收进下游偏置 · Fold Constant Into Bias

68. **`checking_beats_generating`**（Act 6.8 · `prose`）
   - **视觉装置**：0.4s 切入纯黑无损魔法开篇对比台（顶部亮起 `#2EC492` `100% Lossless Acceleration`，占安全区 84% 宽、72% 高）：上轨 `Generate 4 Tokens (Serial Decode)` 必须分四拍把庞大目标模型 `q` 从 HBM 搬运四整遍，耗时条漫长刺眼；下轨 `Verify 4 Tokens (Parallel Prefill)` 把四枚候选词元一次性并行塞进 `q`，只搬运权重一遍便同步吐出四组完整概率分布，中央大字定格核心洞察 `Checking Is Far Faster Than Generating!`。
   - **双语锚点**：百分百无损加速魔法 · 100% Lossless Speedup | 逐词生成搬四遍权重 · Serial Decode: 4× HBM | 并行核查仅搬一遍 · Parallel Check: 1× HBM

69. **`score_together_accept_in_order`**（Act 6.9 · `prose`）
   - **视觉装置**：上下协同流水线动态演示推测解码的「成串爆发」（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Leviathan et al. 2023 · Chen et al. 2023`）：上轨纤巧 `#19B5FE` `Tiny Draft Model p` 快速连猜 `4` 枚草稿词元 `[x₁, x₂, x₃, x₄]`（轻载低延迟）；随即四枚词元并行打包送入下轨宏伟 `#FFD43B` `Target Model q` 一次前向同时打出四组概率柱；右侧时间轴对比普通解码匀速缓爬与推测解码「一次跳出 3–4 词」的亮绿爆发阶梯。
   - **双语锚点**：小草稿模型连猜四词 · Tiny Draft p Guesses K | 大目标模型并行打分 · Big Target q Checks All | 验收过关成串爆发 · Bursty Multi-Token Output

70. **`proposal_target_ratio`**（Act 6.10 · `number`）
   - **视觉装置**：推镜特写单步核查概率天平（占安全区 84% 宽、72% 高）：左右并列同一词元 `x` 的两根高饱和概率柱——`#19B5FE` 草稿概率 `p(x)` 与 `#FFD43B` 目标概率 `q(x)`；顶部点亮核心公式 `Accept Prob α(x) = min(1, q(x) / p(x))`；左侧演示 `q(x) ≥ p(x)` 时比值封顶于 `1.0`，亮起 `#2EC492` `100% Accept ✓`；右侧演示 `q(x) < p(x)` 时按精确比值 `q(x)/p(x)` 掷均匀骰子，低于阈值放行、高于阈值触发 `#E84C5C` 拒绝铃。
   - **双语锚点**：从左至右顺次核查 · Verify Left to Right | 接受率取一与比值小 · α(x) = min(1, q(x)/p(x)) | 目标更看好必放行 · q ≥ p ⇒ Always Accept

71. **`replace_from_the_shortfall`**（Act 6.11 · `reveal`）
   - **视觉装置**：金色聚焦拒绝瞬间的无损补抽机制（占安全区 86% 宽、74% 高）：主区将目标分布 `q(y)`（`#FFD43B` 轮廓）与草稿分布 `p(y)`（`#19B5FE` 轮廓）叠在同一词表数轴上——草稿高估区 `p > q` 已被拒绝过滤，目标高估区 `q > p` 浮现出高饱和 `#2EC492` 翠绿正差面积 `max(q(y) − p(y), 0)`！系统将其归一化为精确残差分布 `r(y)` 并当场抽出一枚替代词元、同时把后方未审草稿灰化丢弃；右上辅窗亮出全通过时的 `Bonus Token from q`，底栏封印 `Exact Target Distribution q(x)`。
   - **双语锚点**：正残差分布精确补抽 · Sample max(q − p, 0) | 丢弃拒点后续草稿 · Drop Remaining Drafts | 严格无损等价目标分布 · Exact Target Distribution q

72. **`how_far_to_draft`**（Act 6.12 · `prose`）
   - **视觉装置**：左右双区收束第六幕全部压缩与加速技术（占安全区 86% 宽、74% 高）：左区绘出推测解码提速曲线随草稿步长 `K = 1 → 8` 先升后降的清晰拱形——左侧标 `K Too Small: Underuses q Parallelism`，右侧标 `K Too Large: Wasted Rejected Drafts`，亮金框圈住 `K ≈ 3–4` 实战甜点；右区绘制技术合流决策树：`Prune / Quantize → Good Enough?` 选 `Yes` 直接上线，选 `No` 则经 `Distill → Draft Model p` 喂给推测解码，完美衔接第七幕在线服务器。
   - **双语锚点**：草稿步长三至四甜点 · Sweet Spot K ≈ 3–4 | 蒸馏小模型贴近目标 · Distill Draft Close to q | 有损压缩赋能无损解码 · Lossy Feeds Lossless

---

## Act 7 · 请求随时进场，缓存在哪里？ · A Live Server

> 原录 `[01:16:55–01:25:30]` · 第 73–84 镜。本幕仅在第 80 镜切入 `#F2F1EC` 文献暖纸切面（`Kwon et al., 2023 · vLLM / PagedAttention`，距第 64 镜相隔 16 镜 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

73. **`arrivals_do_not_make_rectangles`**（Act 7.1 · `prose`）
   - **视觉装置**：纯黑 `#000000` 画布左右强烈反差切入在线服务世界（占安全区 86% 宽、72% 高）：左小窗回顾整齐划一的 `#29ABCA` `Training: Neat Rectangular Batches`；右主舞台展开实时网站流量瀑布——五条不同色彩的用户请求在不同时刻陆续飞入，提示长度参差不齐、输出终点未知闪烁，其中三条头部还带着同一截 `#FFD43B` `Shared System Prompt` 金条，展现真实在线负载的动态凌乱全貌。
   - **双语锚点**：告别工整训练矩形 · Beyond Neat Rectangles | 错落到达长短参差 · Staggered & Variable Length | 共享前缀动态洪流 · Shared Prefixes Live

74. **`who_waits_for_whom`**（Act 7.2 · `prose`）
   - **视觉装置**：聚焦朴素静态请求级批处理时间轴（占安全区 86% 宽、72% 高）：四条请求捆在同一静态批次盒内推进——短小的 `Req 2` 在第 5 步早早吐出 `EOS` 完结，后方拖出长达 `35` 格刺眼的 `#E84C5C` 珊瑚红斜线空转气泡 `Idle Bubble Waiting for Req 3`；同时盒子右门外挤满焦急排队的 `#B87BFF` `Blocked New Arrivals`，被迫苦等整批彻底清空才能进场，直观揭示静态批处理的双重浪费。
   - **双语锚点**：静态请求级批处理 · Static Request Batching | 早完槽位大片空转 · Idle Slots Wait for Longest | 新请求遭锁门外排队 · New Arrivals Blocked

75. **`iteration_is_the_boundary`**（Act 7.3 · `reveal`）
   - **视觉装置**：迎来第七幕首轮系统突破——`Orca` 连续批处理动态时间轴（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Yu et al., 2022 · Orca`）：一道亮金竖直扫描线 `Iteration Step t` 逐拍右移，所有活跃请求齐步解码一词；就在 `Req 2` 吐出 `#2EC492` `EOS` 的同一瞬间，它当场滑出泳道，门外等候的 `#19B5FE` `Req 5` 在下一拍 `t+1` 无缝顶进空位，红色空转气泡瞬间清零，GPU 利用率柱拉满至顶部！
   - **双语锚点**：迭代级细粒度调度 · Iteration-Level Scheduling | 结束即退新请求即进 · Evict Done, Admit New | 彻底消灭空转气泡 · Orca Continuous Batching

76. **`ragged_sequences_keep_boundaries`**（Act 7.4 · `number`）
   - **视觉装置**：展开 `Orca Selective Batching` 注意力层解剖台（占安全区 86% 宽、74% 高）：左侧竖排三条长短不一的实时活跃序列——`Req A`（`#19B5FE` 长 `3`）、`Req B`（`#FFD43B` 长 `9`）、`Req C`（`#2EC492` 长 `5`）；进入 `Attention` 通道时，三把清晰边界隔离闸牢牢将它们分开，右侧各自独立亮出 `3×3`、`9×9` 与 `5×5` 三块互不干扰的注意力方阵，直观说明注意力为何必须严守请求边界。
   - **双语锚点**：三长参差实时批次 · Ragged Lengths: 3, 9, 5 | 注意力严守请求边界 · Attention Splits by Request | 独立计算各自方阵 · 3×3, 9×9 & 5×5 Matrices

77. **`seventeen_rows_one_projection`**（Act 7.5 · `number`）
   - **视觉装置**：镜头顺流进入紧随其后的 `MLP / Linear` 非注意力阶段（占安全区 86% 宽、74% 高）：三道边界闸门轰然打开，来自 `Req A (3)`、`Req B (9)` 与 `Req C (5)` 的词元向量首尾紧贴垂直堆叠，瞬间融合成一整块零填充废元的 `#2EC492` `Packed Mega-Tensor [17, H]`（顶部算式 `3 + 9 + 5 = 17 Rows` 闪亮，标明 `H = Shared Model Width`）！整块 `17 × H` 矩阵一次猛冲过共享 `MLP` 权重，零 Padding 浪费榨干张量核心。
   - **双语锚点**：拍扁拼接零填充 · Pack 3 + 9 + 5 = 17 Rows | 单次融合前馈矩阵乘 · One 17×H MLP MatMul | 零浪费吃满非注意算力 · Zero Padding Waste

78. **`reserve_the_maximum`**（Act 7.6 · `number`）
   - **视觉装置**：0.4s 切入一条横向铺满舞台的 `HBM Contiguous Memory Bar` 显存条（占安全区 86% 宽、72% 高）：新请求 `Req A` 刚进场，系统因不知何时结束被迫一口气划出最大上限 `Max = 1024 Tokens` 的超长连续虚线预留框；随着生成推进，`Req A` 仅写到第 `128` 词就早早吐出 `EOS` 停下，后方整整 `896` 格未被触碰却仍被锁死的空槽迅速染成刺眼的 `#E84C5C` 斜纹区，标出 `Internal Fragmentation (~87% Wasted)`。
   - **双语锚点**：预留最大上限缓冲区 · Reserve Max 1024 Slots | 提前结束锁死大片空尾 · Early Stop Wastes Tail | 严重显存内部碎片 · Massive Internal Fragmentation

79. **`between_reservations`**（Act 7.7 · `prose`）
   - **视觉装置**：拉宽视野观察整条 HBM 显存条上多条请求的动态进出（占安全区 86% 宽、70% 高）：随着老请求陆续释放，活跃的连续显存块之间残留出四段窄小的 `#B87BFF` 孤立缝隙（合起来明明够大，单看每道缝却都太窄）；上方一条新到达的 `#FFD43B` 连续请求块来回尝试塞进每道缝隙却处处碰壁爆红，右侧标明 `External Fragmentation (Like Old Hard Drives)`，逼出操作系统分页终极解。
   - **双语锚点**：活跃块间残留窄缝 · Gaps Between Slabs | 总空余够却放不下 · Free Total, Too Narrow | 经典显存外部碎片 · External Fragmentation

80. **`four_words_per_block`**（Act 7.8 · `prose`）
   - **视觉装置**：镜首切入全片第五张也是最后一张 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标 `Kwon et al., 2023 · vLLM / PagedAttention`，图号不入画），呈现虚拟内存分页映射原图；退纸回纯黑双区映射台（占安全区 86% 宽、74% 高）：左区逻辑块表整齐排开每块 4 词元（非 4 字节）的经典句子——`Block 0: [Four | score | and | seven]`、`Block 1: [years | ago | our | fathers]`、`Block 2: [brought | forth | _ | _]`；三条彩色指针跨向右侧物理 HBM 池，精准落在完全不相邻的物理帧 `Frame 7`、`Frame 1`、`Frame 3`，一举粉碎内外双碎片。
   - **双语锚点**：操作系统分页启示 · OS Virtual Memory Paging | 每块四词元逻辑连续 · 4-Token Logical Blocks | 物理显存任意散放 · Non-Contiguous Physical HBM

81. **`share_the_system_prefix`**（Act 7.9 · `prose`）
   - **视觉装置**：延续逻辑块表与物理 HBM 池双区结构（占安全区 86% 宽、74% 高）：左区上下并列三组并发请求——`User 1`、`User 2`、`User 3`（或同提示并行多采样），它们的逻辑块 `Block 0` 与 `Block 1`（承载相同的 `#FFD43B` `System Prompt`）各自射出金色指针，全部精准汇入右侧物理池里**唯一**的物理块 `Physical Block A & B`（挂上引用计数牌 `RefCount = 3`）；唯独各人独有的后续对话块才指向彼此独立的物理帧，直观实现零重复前缀显存。
   - **双语锚点**：多请求同指物理块 · Shared Physical Blocks | 系统提示只算存一次 · Compute System Prompt Once | 同提示多采样零冗余 · Multi-Sample Zero Duplication

82. **`two_writers_one_partial_block`**（Act 7.10 · `question`）
   - **视觉装置**：放大同提示双路采样的物理块临界时刻（占安全区 84% 宽、72% 高）：`Sample A`（`#19B5FE`）与 `Sample B`（`#B87BFF`）共享物理 `Block 0: [Four | score | and | seven]`（已满）以及未满的物理 `Block 1: [years | ago | our | ___ ]`（引用计数 `RefCount = 2`）；就在第 4 个空槽上方，两条分支突然采出截然不同的新词——左支亮出 `#19B5FE` `"fathers"`，右支亮出 `#B87BFF` `"mothers"`，两支写指针同时冲向那唯一空槽触发 `#FFD43B` 冲突警报 `?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
   - **双语锚点**：双分支共享未满尾块 · Shared Partial Block (Ref=2) | 采出分叉词元撞槽 · Divergent Writes Collide | 共享块写入冲突咋办？ · How to Handle Collision?
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

83. **`split_only_on_write`**（Act 7.11 · `reveal`）
   - **视觉装置**：金色圆弧收束瞬间优雅演示块粒度 `Copy-on-Write (CoW)` 分裂动画（占安全区 86% 宽、74% 高）：顶部先以一小拍绿光演示若两分支碰巧采出同词则 `RefCount = 2` 原地继续零拷贝共享；随即切入分叉写入——物理 `Block 0 (Full)` 稳如泰山保持 `RefCount = 2` 永久共享，唯独未满的物理 `Block 1` 原地裂变复制出一份新块 `Block 1'`，让 `Sample A` 安全写入 `[years | ago | our | fathers]`、`Sample B` 安全写入 `[years | ago | our | mothers]`，最大限度压榨共享收益。
   - **双语锚点**：块粒度写时复制语义 · Block Copy-on-Write (CoW) | 满前缀块永久共享 · Full Earlier Blocks Shared | 仅分叉写入瞬间裂变 · Split Partial Block on Write

84. **`closing_end`**（Act 7.12 · `prose`）
   - **视觉装置**：全景收束回到开场请求线与四柱推理工程全景图（占安全区 86% 宽、74% 高）：左侧冻结的 `Transformer` 权重在右侧展开四面高饱和发光护盾——`① Shrink KV (GQA · MLA · Window)`、`② Cut Bits & Size (Quant · Prune)`、`③ Lossless Speedup (Speculative)`、`④ OS Serving (Orca · PagedAttention)`，全部汇聚指向一条中央金标 `Move Fewer HBM Bytes, Keep Accuracy`；底部一栏前瞻亮出 `#2EC492` 推理原生未来架构 `SSMs · Linear Attention · Diffusion`，顶栏课程脉络条平滑右移点亮下一棒 `#FFD43B` `L11 Scaling Laws Part Two (Tatsu)`；尾音结束后平稳定格 `120f`，配乐自然收黑。
   - **双语锚点**：四路合围显存带宽墙 · 4 Pillars Beat HBM Wall | 推理原生架构新前沿 · SSM · Linear Attn · Diffusion | 预告进阶缩放定律二 · Next: L11 Scaling Laws II
