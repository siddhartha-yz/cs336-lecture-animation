# L11 事实核对 · 小模型选的学习率，大模型还能用吗？

[Stanford Online 原片](https://www.youtube.com/watch?v=vTfEyOyzV9E) 决定讲述次序、现场追问与收场；[当季课表](https://cs336.stanford.edu/)列为 2026-05-04、Scaling laws、Tatsu。视频 ID `vTfEyOyzV9E`，总长 4,624 秒（01:17:04）。`local/transcripts/l11/cs336-l11-2026.en.txt` 共 2,356 行，行首是字幕**起始**秒；`local/transcripts/l11/vTfEyOyzV9E.en.vtt` 首段起于 00:00:05.080，末段止于 01:16:58.640。原话的时间、行号见 [七幕原录索引](transcript.md)。

以下「课件 p.」均是一基页码，指 Hashimoto 的[当季 Lecture 11: Scaling — Case Study and Details，58 页](https://github.com/stanford-cs336/lectures/blob/de53a9f979a6ee35f7d13a5e1aadee5ea1afc58e/lecture_11.pdf)。它用于辨识屏上的实体、坐标、公式，不替换课堂口述。正文中的“最佳”指指定配方、预算、测量指标和搜索范围里的最佳；同算力、同参数量、同词元量是三种不同条件。

## Act 1 · 基础学习率为何可能不动 [00:00:05–00:10:05] · 镜 1–12

- **从何处接续。** 桥本回顾 Hestness 等的[经验学习曲线](https://arxiv.org/abs/1712.00409)、Kaplan 等的[语言模型缩放定律](https://arxiv.org/abs/2001.08361)、Hoffmann 等的 [Chinchilla：Training Compute-Optimal Large Language Models](https://arxiv.org/abs/2203.15556)。Chinchilla 是 2022 年的计算最优分配工作，不是本讲后来选择 48 倍稀疏度的模型。批量随目标损失的读法也与 McCandlish 等的[大批量训练经验模型](https://arxiv.org/abs/1812.06162)相接。开场的标准参数化谷底移动可核对课件 p.44 的宽度扫描；不把它画成 MiniCPM 的基线实测。
- **代理阶梯。** Hu 等，[MiniCPM: Unveiling the Potential of Small Language Models with Scalable Training Strategies](https://arxiv.org/html/2404.06395v2)，表 8、图 3–5；课件 p.6–12。阶梯规格名依次为 9M、30M、70M、0.1B、0.17B、0.2B、0.5B，表内精确的非嵌入参数数为 0.009、0.036、0.066、0.109、0.166、0.241、0.499 十亿。较大目标约 2.4B，2.4/0.499≈4.81，即课堂所说“约五倍”。“训几百个”是桥本说不愿付的代价，不是跑数。口头的 1–2B 是当年型号所在的粗略档位；他顺带举 [Gemma 家族](https://ai.google.dev/gemma) 说明竞争格局已经变化，未指定某版对照分数。
- **MiniCPM 实际改了五处。** 原报告附录 A、表 7；课件 p.8。令 r=d_model/d_base，L 为层数：嵌入输出 ×12；各层残差**增量** ×1.4/√L；二维矩阵的初始化**标准差**为 0.1/√r；矩阵学习率为 η₀/r；输出 logits 除以 r。报告所用基础学习率 η₀=0.01。这里的 r 是相对基准宽度，不是 Act 7 相邻两层的扇出/扇入。
- **两个不同的“最优”。** 模型大小不同，损失曲线高度不同，底部却大致在 10⁻² 一列，最小模型略偏。批量图则固定模型，横轴 B、纵轴累计词元数 D，颜色给损失；竖列是同一次训练，横比较才是固定 D 选 B。课件按约 9M、30M、170M 称呼三组；p.12 图中拟合写作 log(B)=−6.24 log(损失)+20.91。上镜重点是斜率为负，不向图外延伸这个系数。

## Act 2 · 从复用前缀到外推星号 [00:10:05–00:22:34] · 镜 13–24

- **余弦的重复账。** 课件 p.13–15；[MiniCPM 第 4 节及图 15](https://arxiv.org/html/2404.06395v2)。原课举 **4M 与 8M sequences**：短程余弦已经衰减，不能用作长程余弦的同位置状态。长度若为 t,2t,…,kt，分开从头训练的总长度为 t·k(k+1)/2；这是选取等间距终点后的求和，不是说每个模型的训练成本随参数量平方增长。WSD 固定预热步数、恒定平台共用、各终点各付衰减尾段。镜 16 文献切面只取论文图 15 的曲线主体。
- **两个百分比不可混用。** 11:35–12:37：衰减通常占整轮约 10%–20%的**时长**；末端可趋零，或停在峰值约 10%的**速率**。桥本估算若尾段约占一成，重复支付的主要是这一成，不是整轮。平台期损失看似落后，衰减后可赶上余弦，偶尔更好；并未说 WSD 总胜。桥本提到 Jaggi 一组的研究，相关原文为 Hägele、Bakouch、Kosson 等（含 Martin Jaggi）的 [Scaling Laws and Compute-Optimal Training Beyond Fixed Training Durations](https://arxiv.org/abs/2405.18392)。这不是 MiniCPM 原图的署名。
- **分配的证据与争议。** 课件 p.16–18。MiniCPM 采用 Chinchilla 方法一（训练曲线下包络）和方法三（联合拟合），后者的模型可写作 L(N,D)=E+A/N^α+B/D^β。报告 §4.5 跨语料平均 α≈0.29、β≈0.23，并报平均 D_opt/N_opt≈192；这是作者拟合的结果。课堂只说会建议比 Chinchilla 多得多的数据，并质疑究竟是训练条件不同还是联合拟合不稳。不能把 192 或前作常用的约 20 画成通用常数。
- **网格是如何变成直线的。** [DeepSeek-AI，DeepSeek LLM: Scaling Open-Source Language Models with Longtermism](https://arxiv.org/html/2401.02954v1)，§§2.3、3.1–3.2，图 2–5；课件 p.19–24。是早期稠密 7B、67B 模型，两者训练词元量均为 2T；[DeepSeek-R1](https://arxiv.org/abs/2501.12948) 只是讲者回望团队历程时提到的后作。C 是训练的非嵌入 FLOPs，M 是非嵌入 FLOPs/token，D 是训练词元数，**C=MD**。报告保留相对误差距最小值不超过 0.25% 的近优设置，不只保留唯一最小格。其式 (1)：**η_opt=0.3118 C^(−0.1250)，B_opt=0.2920 C^0.3271**，B 按每批词元计。η 点的竖向离散明显，桥本提醒网格分辨率会影响外推；学生问同算力为何多个点，他答模型大小可以不同。
- **阶梯和端点。** DeepSeek 原报告中峰值前预热 2,000 步，读完 80% 词元降至峰值的 31.6%，读完 90% 再降至 10%；即尾部有两级，不是每一级都乘 0.1。等算力方法二在固定 C 下找验证损失谷底。图 3 星号是两次大跑的超参数，图 5 星号是这两次大跑的验证 **bits/byte**；图 5 的虚线来自小跑拟合。它们检验的是两个不同的预测。

## Act 3 · 报告中真正要做的决定 [00:22:34–00:30:29] · 镜 25–36

- **千问。** [Qwen2.5 Technical Report](https://arxiv.org/html/2412.15115v2) 的预训练超参数部分结合 N、D 和稀疏结构；[Qwen3 Technical Report](https://arxiv.org/html/2505.09388v1) 承接前作，以模型、数据和训练阶段预测稠密/MoE 的学习率和批量。课件 p.25 是这两段文字；桥本说思路近于 DeepSeek，不等于三个团队的拟合系数相同。
- **Moonshot 的 48 与腾讯的 96，分母完全不同。** [Kimi K2: Open Agentic Intelligence](https://arxiv.org/html/2507.20534v1)，Sparsity Scaling Law、图 5；课件 p.26。固定激活 8 个路由专家、1 个共享专家，变可选路由专家总数。最终 **384/8=48**，共享专家另计；不是 48 个激活专家，也不是 48%。在验证损失 1.5，稀疏比 48 相较 8、16、32 的所需 FLOPs 改善因子依次为 1.69、1.39、1.15，越往后边际回报越小。报告首发 2025；授课是 2026。
- **[Hunyuan-Large: An Open-Source MoE Model with 52 Billion Activated Parameters by Tencent](https://arxiv.org/html/2411.02265v1)**，§3、图 3–4；课件 p.27。固定稀疏度做等算力扫描。拟合建议 **5.6T tokens / 58.1B 激活参数≈96.4 tokens/激活参数**。团队利用谷底较平的区间，实选约 7T tokens 和 52B 激活参数（总数 389B）。镜 29 的 96 是拟合配比，不是实跑 7T/52B，也不以总参数为分母。
- **从连续分数到离散正确率。** Dubey 等，[The Llama 3 Herd of Models](https://arxiv.org/html/2407.21783v3)，§3.2.1、图 2–4；课件 p.28。等算力比较的预算为 6×10¹⁸ 至 10²² FLOPs。课件将词元参数配比约记为 39:1；原报告区分目标预算处的拟合（约 402B、16.55T）与实跑（405B、15.6T，约 38.5:1）。镜 32 的原图是 **ARC-Challenge**：左区算力→正确答案按字符归一的负对数似然，右区该分数→准确率，概率分数提高不必立刻改变答案选择。S 形是拟合，紫色观测点有系统偏离；不是所有基准的唯一映射。
- **架构比较。** [MiniMax-01: Scaling Foundation Models with Lightning Attention](https://arxiv.org/html/2501.08313v1)，Scaling Law、图 6；课件 p.29。70M–7B 范围对 full softmax、Lightning、hybrid-lightning 比较损失、合适的参数量和词元数。桥本强调在所示范围内总体可比，这是支持部署混合架构的一项证据；不能因此把三条曲线画得完全重合。
- **29:26–30:22 现场追问。** 是否把后训练也纳入优化？桥本说预训练需要的覆盖、多样性可能取决于下游后训练，但成熟的联合缩放做法仍缺；未点出具体论文或给出新的配比、成功率。

## Act 4 · 分清沿哪根轴在走 [00:30:29–00:41:39] · 镜 37–48

- **Step Law 的实验单位。** Houyi Li 等，[Predictable Scale: Part I, Step Law](https://arxiv.org/abs/2503.04715) 及[作者图解与公式](https://step-law.github.io/)；课件 p.31–37。N 为模型非嵌入参数数，D 为已训练词元总数，B 为词元/步，η 是峰值步长。固定 N≈1B、D=100B 的切片中，实点对应独立训练；网站标明 120 个组合。沿单轴切出的损失曲线在低点附近像碗，谷底有宽度；这是实验地形，不是损失关于网络权重的数学凸性证明。
- **固定 N 与联合放大并不矛盾。** 该配方的 **B_opt=0.58 D^0.571，η_opt=1.79 N^(−0.713) D^0.307**。D、N 用原始计数，不能把 100B 和 1B 分别直接代为 100 和 1。口述“差不多平方根”指 0.571。固定 D 增大 N，η 降；沿最优配置、固定 N 增大 D，η 升。若令 N 与 D 同倍增长，η 的合成指数是 −0.713+0.307=−0.406，B 的方向仍向上。这是镜 46 对**一条特定路径**的推算，不是 DeepSeek 的算力指数。镜 46 的文献切面只取原报告中并列的两条拟合式。
- **不同配方的对照。** 课件 p.33 的来源是 Step Law 表 1：Kaplan 以目标损失定批量，DeepSeek 取算力，Step Law 取 D。表中另列 [Bjorck 等的 token horizon 研究](https://arxiv.org/abs/2409.19913)、[Porian 等的计算最优复核](https://arxiv.org/abs/2406.19146)、[Wang 等对稠密与 MoE 的比较](https://aclanthology.org/2024.emnlp-main.319/)；桥本没有逐行讲解。p.36 另提示 Zhou 等的 [How to Set the Learning Rate for Large-Scale Pre-training?](https://arxiv.org/abs/2601.05049)：配方或调度不同，尤其不宜把 D 的正指数当常数。
- **迁移与真问题。** p.37 对比预测星与实测叉：按激活规模解释 MoE，跨稀疏度能接近低谷；换双语、混入代码、代码占主导的语料，最优区可移动。10⁻³ 和 10⁻⁴ 是桥本问全班会从哪里开始时给的候选。39:55 起学生问是否干脆沿用已发表曲线；讲者答要看预算、来源实验与自己的距离、强衰减等配方差异，未发明一个“必须离原区间多少”的阈值。

## Act 5 · 优化器的样本效率与实耗时间 [00:41:39–00:54:45] · 镜 49–60

- **从速训到跨尺度对照。** Keller Jordan 的 [nanoGPT speedrun](https://github.com/KellerJordan/modded-nanogpt) 与 [Muon 原作者说明及计时图](https://kellerjordan.github.io/posts/muon/)；课件 p.38、42–43。按实耗时间看小模型比 Adam 更快到目标损失。桥本没记准具体目标，旁白只说目标损失。Wen、Hall、Ma、Liang，[Fantastic Pretraining Optimizers and Where to Find Them](https://arxiv.org/abs/2509.02046)，课件 p.39–40。C4/EN、130M 对照中，只换 AdamW 的 η=6×10⁻⁴ 与 8×10⁻³，到图示损失的**步数**约差两倍；另一张图 Lion 的合适权重衰减约 0.6。不同优化器各自调，而非所有优化器使用相同数值。
- **两条轴。** p.40 左区固定 8× Chinchilla 词元预算，比 130M、300M、520M、1.2B 的相对样本效率；AdamW 基线=1。Muon 约从 1.4× 走到 1.1×，中间并非逐点单调。右区固定 520M，比较 1、2、4、8× Chinchilla 预算下的终点损失；此处随配比的排序大体保持。前者的样本/计算收益不能直接写成后者的损失差，或硬件秒数。
- **没有藏起失败的外推。** 课件 p.41 指向 [Will Held 的 Delphi 记录](https://oa.williamheld.com/blog/delphi/)；另有[作者署名的 Marin 完整实验记录](https://marin.community/blog/2026/05/11/delphi/)。初版 Cautious AdamC 配合学习率随批量平方根缩放；留出区先有偏差，然后发散。作者后来报告重做参数化、换 AdamH 等；课堂只据此说明好看的小规模拟合仍可能失效，没有把多项改动分解成单独的功劳。
- **矩阵优化器。** 课件 p.42 的简化算法：Gₜ 为梯度，Bₜ=μBₜ₋₁+Gₜ，Oₜ≈polar(Bₜ)，Wₜ=Wₜ₋₁−ηOₜ。对紧致 SVD，Bₜ=UΣVᵀ，理想极因子为 UVᵀ，即所有**非零**奇异值变为 1；所保留的是左右奇异子空间。NewtonSchulz5 用有限次仅含矩阵乘的近似，不在 GPU 上做精确 SVD。归一化的向量参数可另用 AdamW。对比背景：[AdaGrad](https://jmlr.org/papers/v12/duchi11a.html)、[Adam](https://arxiv.org/abs/1412.6980)、[AdamW 的解耦衰减](https://arxiv.org/abs/1711.05101)、[Lion 的符号更新](https://arxiv.org/abs/2302.06675)。
- **Kimi 到底验证了什么。** [Kimi K2 报告的 MuonClip 段](https://arxiv.org/html/2507.20534v1)把注意力 logit 的不稳定性与 QK-Clip 联系起来；[Liu 等，Muon is Scalable for LLM Training](https://arxiv.org/abs/2502.16982)是同一研究线的早期 Moonlight 实验，不能为 K2 的最终规模补一组对照。K2 实际训成说明可行，未给同等终局规模的 AdamW 配对消融，不能从该训练曲线得出相对快了多少。

## Act 6 · 宽度、单元与整层的三把尺 [00:54:45–01:05:18] · 镜 61–72

- **原录的三轮问答。** 55:03 复述“SVD 在 GPU 上快吗”；55:30 左右问 Muon 与 AdamW 是否共享超参数，答案是否；56:15 起问其他超参数的交互。桥本先说各层各用学习率，随后明确把 Bernstein 的设想改口为**各层各用优化器**。如果 k 个旋钮各有 m 档，穷举 m^k 个组合；实际先搜学习率、批量，再试单变量衰减，是局部检查。
- **Cerebras 实验范围。** Dey 等，[Cerebras-GPT: Open Compute-Optimal Language Models Trained on the Cerebras Wafer-Scale Cluster](https://arxiv.org/abs/2304.03208)，μP 小节、图 5 及附录；课件 p.45。标准系列 111M–13B。μP 在 **40M 代理**上调参，迁移到 **111M–2.7B**；不能把标准系列的 13B 也标成 μP 实跑。桥本比较的是各点偏离预测趋势的幅度。
- **理论源头及本课采用的推法。** Yang、Hu，[Feature Learning in Infinite-Width Neural Networks](https://arxiv.org/abs/2011.14522)；Yang 等，[Tensor Programs V: Tuning Large Neural Networks via Zero-Shot Hyperparameter Transfer](https://arxiv.org/abs/2203.03466)。课件 p.44–50 的主推导采用 Yang、Simon、Bernstein 的 [A Spectral Condition for Feature Learning](https://arxiv.org/abs/2310.17813)。镜 67 只取这篇论文中权重与更新的谱条件。桥本拿[神经切线核极限](https://arxiv.org/abs/1806.07572)作对照：只稳定初始激活，仍可能让单个特征的更新在宽度极限消失。
- **A1 与 A2。** 只放大宽度，典型激活坐标的尺度与走一步后的典型改变量均要求 Θ(1)，即都不随宽度爆炸或消失。若一层有 q 个这样的坐标，∑hᵢ²=Θ(q)，所以 ∥h∥₂=Θ(√q)，Δh 同理。这里的 1 是单位量级，不是每个激活的数值都是 1。均方根幅度与整条向量的欧氏长度不能用同一常数线表示。
- **A1 初始化复算。** 令 p=扇入、q=扇出，W∈ℝ^(q×p)，元素独立、均值为零、方差 σ²。高斯矩阵典型谱范数的尺度是 σ(√p+√q)；对任意 h 严格成立的是 ∥Wh∥₂≤∥W∥op∥h∥₂。课堂用上界估量级；实际方向未必取到上界。指定 ∥W∥op≍√(q/p)，可取 **σ=√(q/p)/(√p+√q)**。代回得 ∥W∥op·√p≍√q。它与 **p^(−1/2) min(1,√(q/p))** 同阶，不是两种表达式对任意有限宽度精确相等。σ 是标准差，不是方差。

## Act 7 · 一步更新的推导与反例 [01:05:18–01:17:04] · 镜 73–84

- **A2 从单样本的线性层出发（课件 p.48–49）。** h 为旧输入，g 为损失对该层输出的梯度：G=ghᵀ、ΔW=−ηG，秩至多一。精确展开 **Δh_out=WΔh+ΔWh+ΔWΔh**。对中间一项，旧输入沿 ΔW 的右奇异方向，故 ∥ΔWh∥₂=∥ΔW∥op∥h∥₂；混合项只有 ≤ 上界。由前层 ∥h∥₂、∥Δh∥₂ 均为 Θ(√p)，希望输出改变量为 Θ(√q)，且主项不抵消，得到 **∥ΔW∥op=Θ(√(q/p))**。这不是把每个交叉项都强定为同样大小。
- **损失与步长。** 额外假设一步有单位量级、非消失的损失进展。固定深度下按层追踪，Δℓ 的一阶贡献约为 〈G,ΔW〉，SGD 令二者反向；秩一时 ∥G∥F=∥G∥op，ΔW 也一样。因此乘积的量级要求 ∥G∥op=Θ(√(p/q))，再由 ∥ΔW∥op/∥G∥op 得 **η_SGD=Θ(q/p)**。课件 p.50 另给 **η_Adam∝1/p**；归一化改变了推导，不能把后式当作前式的代数化简。标准参数化的初始化标准差 ∝1/√p，通常以不随宽度变的基础率作比较。桥本明说这里在追各项量级，非严格的无条件等式。
- **复现与拆件。** Lucas Lingle，[课上显示的首版 A Large-Scale Exploration of μ-Transfer](https://arxiv.org/abs/2404.05728v1)，[修订稿 An Empirical Study of μP Learning Rate Transfer](https://arxiv.org/abs/2404.05728)，是同一份研究；课件 p.51–57。宽度 128、512、2048，扫描基础率 2⁻¹⁰、2⁻⁸、2⁻⁶、2⁻⁴、2⁻²。基线最小格同在 2⁻⁶（损失分别 3.695、2.953、2.511）；加投影偏置仍同列。损失数值是否相等不是这里的判据，**判据是谷底列是否迁移**。
- **哪些部件破坏这项检验。** 门控激活（SwiGLU）、平方 ReLU 等在这组测量里仍可迁移；可学习的 RMSNorm 向量／标量增益会让最小模型不能可靠预测较大模型，移除增益在此处代价较小。镜 81 取 Lingle 原表相应行而非重造分数。Lion 的符号更新也错位，但桥本对 Muon 的类比不是另一个 Muon 失败实验。解耦衰减 λ=0.1 时三行最佳率分别是 **2⁻⁸、2⁻⁶、2⁻⁶**：最小宽度不转移，不等于后两个也都错开。
- **终点。** 01:15:11 起桥本仍保留 μP 与直接拟合两条路；01:15:53 起指出真实外推的判断成分。01:16:46 说还没有银弹，01:16:48 打趣也许明年才有一节宣告解决；01:16:53 道谢，01:16:55 表示可课后答问。没有安排新的作业、下一讲预告或未记录的课后答案。

## 自动字幕勘误与容易错读的坐标

| 原底本时间 | 实际字幕写法 | 本片采用及判据 |
|---|---|---|
| 00:01:29、00:58:42 | Hessness | Joel Hestness；前述经验缩放论文与 Cerebras-GPT 作者表可核。 |
| 00:02:10、00:23:34、00:23:50、00:53:37 | Kimmy K2；Chinchilla 2 | 此处均为 Kimi K2；p.26 的 48 倍稀疏度与 p.43 的 Muon 训练指向同一模型。原课中 Hoffmann 的 Chinchilla 仍保留原名。 |
| 00:23:14–00:23:19、00:28:32 | Gwen 2.5；Gwen 3；Quen | 分别是 Qwen2.5、Qwen3 和 Qwen 家族，见两份技术报告标题。 |
| 00:29:28–00:29:31 | pre-finished stage | 学生指前面几份报告的预训练阶段，下一句明确转问 post-training；不另造“预完成”训练阶段。 |
| 00:33:00、00:40:27 | Step One；step on | StepFun（阶跃星辰），研究名 Step Law；不是另一家做综述的团队。 |
| 00:43:40、00:53:24 | Kaya；Kai Yu | 此处回指 Kaiyue Wen 与 Hall、Ma、Liang 的比较研究，并非另一位作者或另一份 Kimi 消融。 |
| 00:47:37 | Moraine | Marin，Percy Liang 参与的开放模型项目；图出自 Will Held。 |
| 00:51:25、00:55:05 后 | Newton-Schultz；Newton-Schulz | 规范写作 Newton–Schulz；五次近似迭代不是五次奇异值分解。 |
| 00:58:51、00:59:40 | new P；many CPM | μP（maximal update parametrization）与 MiniCPM；μP 是参数化，Muon 是矩阵优化器。 |
| 01:03:50–01:04:05 | square root of L minus 1；square root of N over L | 此处比较的是前层宽度 n_(ℓ−1) 和本层宽度 n_ℓ 的平方根，ℓ 为层号，不是拿层号或 N/ℓ 开方。 |
| 01:14:03 | Swiglu | SwiGLU；与可学习 RMSNorm 增益、Lion、强解耦衰减是分别测试的部件。 |

逐词读音与屏上写法分工：英文把 μP 读作 “mu P”，把 10⁻² 读作 “ten to the minus two”；画面保留数学符号。字幕整句译意，术语沿用中文及通行的模型、算法名。
