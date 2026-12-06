# 资料来源与事实核对 · L09 缩放定律基础 · 一万张卡，该训多大的模型？从学习曲线到 Chinchilla

## 一手原录与同版授课材料

- **主实录**：[Stanford Online · CS336 Spring 2026 Lecture 9: Scaling Laws](https://www.youtube.com/watch?v=Q15rhEWZPQ4)，Tatsunori Hashimoto。视频 ID `Q15rhEWZPQ4`，片长 4,677 秒（01:17:57）。`local/transcripts/l09/cs336-l09-2026.en.txt` 共 2,390 行；`local/transcripts/l09/Q15rhEWZPQ4.en.vtt` 的字幕区间为 00:00:05.040–01:17:50.240。文本行首时间取整到秒，末行的 01:17:47 是起点。
- **同一学期**：[2026 官方课表](https://cs336.stanford.edu/)：4 月 27 日 L09 Scaling laws（Tatsu）；4 月 29 日 L10 Inference（Percy Liang）；5 月 4 日 L11 Scaling laws（Tatsu）。[Hashimoto · Lecture 9: Scaling Laws — Basics，57 页](https://github.com/stanford-cs336/lectures/blob/de53a9f979a6ee35f7d13a5e1aadee5ea1afc58e/lecture_09.pdf)。下文「课件 p.」为此 PDF 的一基页码。分幕和问答以本年的口述为准。
- **计量约定**：小写 n 是统计例子里的独立样本数，d 是输入维数；大写 N、D、C 在训练分配中分别为参数量、训练词元数、总浮点运算次数。B 作数字后缀为十亿，T 为万亿；单独的 B 在批量推导中表示每步处理的样本数。数据复读时另计独有词元位置数；词表大小不是这个数。

## 核心文献库

### 数据的学习曲线、组成与复读

- Corinna Cortes, L. D. Jackel, Sara A. Solla, Vladimir Vapnik & John S. Denker（1993），[Learning Curves: Asymptotic Values and Rate of Convergence](https://papers.neurips.cc/paper_files/paper/1993/file/1aa48fc4880bb0c9b8a3bf979d3b917e-Paper.pdf)。小样本分类器误差曲线的渐近值、振幅与指数。
- Michele Banko & Eric Brill（ACL 2001），[Scaling to Very Very Large Corpora for Natural Language Disambiguation](https://aclanthology.org/P01-1005/)。§2 的真实混淆词包括 *then / than*；§3 比较四种学习器。Prasanth Kolachina, Nicola Cancedda, Marc Dymetman & Sriram Venkatapathy（ACL 2012），[Prediction of Learning Curves in Machine Translation](https://aclanthology.org/P12-1003/)，表 1 为候选曲线族。
- Joel Hestness, Sharan Narang, Newsha Ardalani, Gregory Diamos, Heewoo Jun, Hassan Kianinejad, Md. Mostofa Ali Patwary, Yang Yang & Yanqi Zhou（2017），[Deep Learning Scaling is Predictable, Empirically · arXiv:1712.00409](https://arxiv.org/abs/1712.00409)。跨任务的误差衰减指数、精度与算力的关系；图 3 是循环公路网络的优化器对照。
- Yasaman Bahri, Ethan Dyer, Jared Kaplan, Jaehoon Lee & Utkarsh Sharma（2021 预印本），[Explaining Neural Scaling Laws · arXiv:2102.06701](https://arxiv.org/abs/2102.06701)。内在维数是课上讨论的一种斜率解释。
- Tatsunori Hashimoto（ICML 2021），[Model Performance Scaling with Multiple Data Sources](https://proceedings.mlr.press/v139/hashimoto21a.html)。数据组成改变超额误差曲线的系数；课件 p.22 两来源例子。
- Jiasheng Ye, Peiju Liu, Tianxiang Sun, Jun Zhan, Yunhua Zhou & Xipeng Qiu（2024 预印本，ICLR 2025），[Data Mixing Laws: Optimizing Data Mixtures by Predicting Language Modeling Performance · arXiv:2403.16952](https://arxiv.org/abs/2403.16952)。Ian Magnusson 等（2025），[DataDecide: How to Predict Best Pretraining Data with Small Experiments · arXiv:2504.11393](https://arxiv.org/abs/2504.11393)。前者拟合配比、模型大小、训练长度；后者检验小规模排序这一竞争基线。
- Niklas Muennighoff, Alexander M. Rush, Boaz Barak, Teven Le Scao, Aleksandra Piktus, Nouamane Tazi, Sampo Pyysalo, Thomas Wolf & Colin Raffel（2023），[Scaling Data-Constrained Language Models · arXiv:2305.16264](https://arxiv.org/abs/2305.16264)。图 1、4 与有效数据量公式。
- Konwoo Kim, Suhas Kotha, Percy Liang & Tatsunori Hashimoto（2025），[Pre-training under infinite compute · arXiv:2509.14786](https://arxiv.org/abs/2509.14786)。有限语料下的正则化与集成；§5 的横轴是种子词元数，最优可达损失由有限实验估计。
- Sachin Goyal, Pratyush Maini, Zachary C. Lipton, Aditi Raghunathan & J. Zico Kolter（CVPR 2024），[Scaling Laws for Data Filtering — Data Curation cannot be Compute Agnostic · arXiv:2404.07177](https://arxiv.org/abs/2404.07177)。原实验是图文对比学习；桥本借其重复与质量的权衡讨论文本筛选，未给语言模型的通用阈值。

### 参数、架构、更新与评测

- Jared Kaplan, Sam McCandlish, Tom Henighan, Tom B. Brown, Benjamin Chess, Rewon Child, Scott Gray, Alec Radford, Jeffrey Wu & Dario Amodei（2020），[Scaling Laws for Neural Language Models · arXiv:2001.08361](https://arxiv.org/abs/2001.08361)。图 1：同一资源的不同切面；图 5、6：形状和参数口径；§5–6：临界批量与最优分配。
- Yi Tay 等（2022 预印本，Findings of EMNLP 2023），[Scaling Laws vs Model Architectures: How does Inductive Bias Influence Scaling? · arXiv:2207.10551](https://arxiv.org/abs/2207.10551)。T5 变体对照。另见同一作者组的 [Scale Efficiently: Insights from Pre-training and Fine-tuning Transformers · arXiv:2109.10686](https://arxiv.org/abs/2109.10686)（2021 预印本，ICLR 2022）；附录的上游／下游散点及表 3 可核对 SuperGLUE。两组图解决的问题不同。
- 架构段一笔带过的当代对照：Albert Gu & Tri Dao（2023），[Mamba: Linear-Time Sequence Modeling with Selective State Spaces · arXiv:2312.00752](https://arxiv.org/abs/2312.00752)；Songlin Yang, Jan Kautz & Ali Hatamizadeh（2024），[Gated Delta Networks: Improving Mamba2 with Delta Rule · arXiv:2412.06464](https://arxiv.org/abs/2412.06464)。本讲用它们说明为何要画对照曲线，没有为两者重排榜单。
- Samira Abnar, Harshay Shah, Dan Busbridge, Alaaeldin El-Nouby, Joshua M. Susskind & Vimal Thilak（ICML 2025），[Parameters vs FLOPs: Scaling Laws for Optimal Sparsity for Mixture-of-Experts Language Models · arXiv:2501.12370](https://proceedings.mlr.press/v267/abnar25a.html)。总参数量、激活参数量和固定计算量下的损失切面。
- Sam McCandlish, Jared Kaplan, Dario Amodei & OpenAI Dota Team（2018），[An Empirical Model of Large-Batch Training · arXiv:1812.06162](https://arxiv.org/abs/1812.06162)。梯度噪声尺度与样本数／步数双曲线。
- Greg Yang 等（2022），[Tensor Programs V: Tuning Large Neural Networks via Zero-Shot Hyperparameter Transfer · arXiv:2203.03466](https://arxiv.org/abs/2203.03466)。Yiqun Yao 等（2023 预印本，2024 修订），[nanoLM: an Affordable LLM Pre-training Benchmark via Accurate Loss Prediction across Scales · arXiv:2304.06875](https://arxiv.org/abs/2304.06875)。课件 p.40 对比宽度变化时的学习率谷底，并区分矩阵型权重与其他权重。

### 联合定律、复现实验与推理成本

- Jonathan S. Rosenfeld, Amir Rosenfeld, Yonatan Belinkov & Nir Shavit（2019 预印本，ICLR 2020），[A Constructive Prediction of the Generalization Error Across Scales · arXiv:1909.12673](https://arxiv.org/abs/1909.12673)。数据量与模型规模的联合误差模型；图 6 为小规模角落拟合、大范围外推。
- Jordan Hoffmann, Sebastian Borgeaud, Arthur Mensch 等（2022），[Training Compute-Optimal Large Language Models · arXiv:2203.15556](https://arxiv.org/abs/2203.15556)。§3.1–3.3、图 2–4、表 2 区分三种拟合方法和实际 Chinchilla 训练。
- Tomer Porian, Mitchell Wortsman, Jenia Jitsev, Ludwig Schmidt & Yair Carmon（NeurIPS 2024），[Resolving Discrepancies in Compute-Optimal Scaling of Language Models · arXiv:2406.19146](https://arxiv.org/abs/2406.19146)。**重新训练**，分别考察输出层成本、预热时长、随规模调整优化器。
- Tim Pearce & Jinyeop Song（2024），[Reconciling Kaplan and Chinchilla Scaling Laws · arXiv:2406.12907](https://arxiv.org/abs/2406.12907)。**模拟**，研究改变参数计数以及缩小拟合区间会产生的偏差。
- Tamay Besiroglu, Ege Erdil, Matthew Barnett & Josh You（Epoch AI，2024），[Chinchilla Scaling: A replication attempt · arXiv:2404.10102](https://arxiv.org/abs/2404.10102)。**图形反取与回归**：图 1、2 给取点来源与重建结果，图 3 比残差，图 5 比 D/N 策略。
- Tom B. Brown 等（2020），[Language Models are Few-Shot Learners · arXiv:2005.14165](https://arxiv.org/abs/2005.14165)。§2.1–2.2 核对 GPT-3 最大模型参数量与训练词元总数。
- Ishaan Gulrajani & Tatsunori B. Hashimoto（NeurIPS 2023），[Likelihood-Based Diffusion Language Models · arXiv:2305.18619](https://arxiv.org/abs/2305.18619)。片尾的扩散语言模型等算力实例；另一个实例是上列 Abnar 等的专家模型。

---

## 逐幕数值与公式核对

### Act 1 · 一万张卡与误差上界（镜 1–12；00:00:05–00:11:22）

- **10,000 × B200 × 一个月**是主讲人给定的假设，不指定利用率、精度、卡时单价或美元总额。开场 100×100 点阵只编码卡的数量。课件 p.2 的 A2 是分布式框架，A4 是预训练语料。
- **有限假设类，p.6**：设候选数 k、样本数 m、失败概率 δ；页上给出风险界 ε(ĥ) ≤ minₕ ε(h) + 2√(log(2k/δ)/m)。口述从训练误差与真实误差的差讲起；图中的保证界和测得的误差必须用不同标记。
- **1993 → 2001 → 2012 → 2017**：分别是分类器、混淆词、机器翻译、跨域神经缩放。Kolachina 表 1：Pow3 可写成 y=c−a·x⁻ᵅ；Pow4 多一个横向偏移参数（原表 y=c−(−ax+b)⁻ᵅ）。两者不是三次／四次多项式。BLEU 越高越好，与损失的方向相反。

### Act 2 · 从一维均值到二维格子（镜 13–24；00:11:22–00:21:33）

- **课件 p.14–18**：在可拟合区间 L(n)=L∞+A·n⁻ᵅ，故 log(L−L∞)=log A−α log n；每翻倍一次，超出底值的部分乘 2⁻ᵅ。若 L∞ 不可忽略，原始损失的双对数图趋平。任务不可约噪声、固定模型的容量平台是两个不同的上限来源。
- **高斯均值**：独立同分布 Xᵢ∼N(μ,σ²)，μ̂=ΣXᵢ/n；Eμ̂=μ，Var(μ̂)=nσ²/n²=σ²/n。均方误差的斜率为 −1；分布的标准差是 σ/√n，两者不可画成相同的收缩速度。固定维数的回归中可出现 d/n。
- **神经网络实测**：约 −0.1（翻译）、−0.3（语音）、−0.1（语言建模）是讲者 00:17:41–00:17:53 的近似读数，前两图来自 Hestness，后一图来自 Kaplan。比较归一化斜率，不能共享三项任务的原始误差单位。
- **非参数类比，p.19–20**：二维均匀输入、y=f(x)+高斯噪声，h=n⁻¹⁄⁴，格数 1/h²=√n，每格期望 nh²=√n 个样本；噪声均方项约 σ²/(nh²)。忽略格内变化会有平滑偏差。口述的 n⁻¹⁄ᵈ 用于说明维数拖慢收敛；d=10 给斜率 −0.1，不能据此测出语言的内在维数，也不作为任意光滑度下的通用最优率。
- **容量问答，00:20:36–00:21:33**：避开模型已到平台的区域，或显式估计平台。讲者随口给的“约十倍”在这里形容选实验区间，和后文 Chinchilla 的 **D/N≈20** 回答的不是一个问题。

### Act 3 · 成分、遍数、筛选（镜 25–36；00:21:33–00:30:13）

- **两来源，p.22–23**：超额误差可近似写作 A(q)·n⁻ᵅ；在所示回归例子里 q=0.00、0.22、0.56 对应不同高度，log A(q) 两端高、中间低。新闻／维基百科是主讲人用来说明如何扫 q 的假设，不是 Data Mixing Laws 的实测最优配比。DataDecide 的实际对照为 25 套语料策略；150M 模型对目标 1B 的成对排序约八成正确，说明单尺度选择是强基线，不是保证。
- **重复，p.24**：U 是不重复的语料位置数，D 是处理过的词元次数，额外重复量 R=D/U−1（第一遍 R=0）。原式 D′=U+U·R★·(1−exp(−R/R★))，R★ 是拟合的衰减尺度。四遍是**含第一遍在内约四个 epoch**。Muennighoff 图 4：8.7B 参数，约 44B 独有词元读四遍，相比约 178B 独有词元读一遍，验证损失只高约 0.5%；之后边际收益下降，不等同于第五遍必然使绝对损失上升。
- **有限文本，无界算力，p.25**：Kim 等分别改变遍数、参数、正则化与独立模型数；集成平均 logits。右图按种子词元量比较标准配方与外推的正则化／集成最优损失。数据规模约从 0.2B、0.4B、0.8B 到 1.6B，横轴逐格翻倍；相似斜率、不同高度是这里的观察。图上“无限”是取拟合渐近值，不是实际运行无限遍。
- **质量筛选，p.26–27**：固定优质语料池时，更多算力意味着更多重读。Goyal 等原任务中的最佳筛选强度随预算变；讲话把它转成收文本的决策问题。00:28:56 后学生质疑坐标，讲者指出窄损失区间内线性和对数刻度近似，不能靠局部直线识别函数族。

### Act 4 · 架构、宽深比与专家参数（镜 37–48；00:30:13–00:41:02）

- **架构／优化器，p.30–32**：在同一算力横坐标读 Transformer 和 LSTM 多种深度；Tay 的跨架构图纵轴为**负对数困惑度**，越高越好。保留 Performer、GLU、Switch 最后一跑的偏离和 mixture of softmaxes 的区别。Hestness 图 3 的实数：十层字符级 RHN，SGD 斜率 −0.0936、Adam −0.0954，Adam 的曲线更低；不是 Transformer 上的普遍排序。
- **深宽，p.33–35**：1 层对 2 层损失差很大，之后要看规模。横轴为 d_model/n_layer（宽度除以层数）；图 5 中间面板是约 50M、274M、1.5B 三档非嵌入参数，谷底较宽。口述“约 100 或略低”不等于所有规模精确最优在 100。图 6 左右取同一模型含／不含嵌入的坐标，测到的纵向损失不变；无主体参数的零层点不能画在非嵌入参数的对数轴上。
- **专家，p.36**：N_total 是存储的全部参数，N_active 是每词元实际使用的参数。同等训练计算量做稀疏度扫描；在原实验区间内，呈现更大的专家池可以改善损失。比较的是每词元激活量近似不变，不表示路由、内存或网络通信免费。

### Act 5 · 同一目标损失下的实验（镜 49–60；00:41:02–00:56:45）

- **临界批量，p.37–39，Kaplan 式 5.1–5.2**：每档 B 记录首次达到指定损失时的步数 S、样本数 E=BS。拟合 (S/Smin−1)(E/Emin−1)=1；让两项超额相等，就得 S=2Smin、E=2Emin，Bcrit=Emin/Smin，单位为样本／更新。Smin、Emin 是两端的渐近极限，不是同一跑同时拿到的两个最小记录。
- **为什么能放大批量**：简化噪声尺度为 tr(Σ)/‖g‖²，其中 Σ 是单样本梯度的协方差，g 是其均值。这个估计量与临界批量相关，并非逐步恒等。p.39 语言模型图以词元为批量单位，图例给出 Bcrit≈2.1×10⁸·L^(−4.8) 词元，对应 WebText2 的训练损失；这项拟合不规定别的任务用多少样本。
- **学习率，p.40**：固定深度，只增加宽度 w。约按 1/w 下降是课上常规设置的经验起点；μP 改初始化和各参数组步长，让最优**基础**学习率随宽度较稳定，不能把所有层的更新都理解为相同。
- **迁移，p.41–42**：上游纵轴为负对数困惑度，下游为微调后 SuperGLUE。口述“NL-12”对应图右端十二层点；回看 Tay 的完整图为 NL12-XXXL，下游最高是 NL32-XL。另一个可精确读数的对子来自论文表 3：NL12-XXL 为 −1.46、76.5，NL32-XL 为 −1.49、79.9（依次是负对数困惑度、SuperGLUE）。**XXL 与 XXXL 是不同的点。**
- **问答**：00:53:35 起谈单点有多少次训练，“小数点后第二位”是讲者对困惑度重跑波动的经验说法，不是误差棒；00:54:42 起谈为何不直接拟合下游；00:55:48 左右转入训练／测试损失。单遍时新批次与留出集可接近；高重复率不是这个条件。

### Act 6 · 预算内最优，而非尺寸最大（镜 61–72；00:56:45–01:07:27）

- **稠密成本与两种极限，p.43–44**：C≈6ND FLOPs 是近似预算（每参数每词元前向约 2、反向约 4 次浮点运算），不是所有注意力、嵌入及硬件开销的精密计时。p.43 的损失曲线从约 393.2K 到 708M 参数，最小模型在大量数据下早早变平。Rosenfeld 的中间区可写 ê=E∞+A/Nᵅ+B/Dᵝ；原论文还处理随机猜测区。Kaplan 的联合式为 L(N,D)=[(Nc/N)^(αN/αD)+Dc/D]^αD。分别取 D→∞、N→∞，留下单独的模型项或数据项。Rosenfeld 图 6 单独标出拟合角落与外推点。
- **口述自纠，p.45**：Nopt∝C^0.73，Dopt∝C^0.27，故 Dopt/Nopt∝C^(0.27−0.73)=C^(−0.46)。双指数都是相对于**训练计算量**的分配指数，不是损失本身的指数。
- **同一目标预算下比较方法**（p.46–49；Hoffmann 表 2、图 2–4）。Gopher 原预算约 **5.76×10²³ FLOPs**，三种 B 级大小都是预算处的预测：

  | 方法 | 一次观测是什么 | N、D 对 C 的指数 | Gopher 预算的 N 预测 |
  | --- | --- | --- | --- |
  | 下包络 | 所有训练轨迹在同一 C 的最低损失及其模型身份 | 0.50，0.50 | 约 67B |
  | 等算力剖面 | 固定 C、扫描 N 并反调 D 的各次**终点**损失，在谷底取极小 | 0.49，0.51 | 约 63B |
  | 原始联合回归 | 拟合各 (N,D) 处的终点损失 L=E+A/Nᵅ+B/Dᵝ | 0.46，0.54 | 约 40B |

  第二法的 9 档实测预算为 6×10¹⁸ 至 3×10²¹ FLOPs，外推到 Gopher 预算才读出 63B。第三法的论文实现用预测与观测**对数损失之差的 Huber 损失**和 L-BFGS；页上的泛称“least squares”不能代替复现目标。最终真正训练的是 **70B 参数、约 1.4T 词元**的 Chinchilla；1.4T/70B≈20，对照 Gopher 为 280B 参数。
- **为何会有配比指数**：沿 C≈6ND 代入 D=C/(6N)。对加性曲面取谷底得到 αA/Nᵅ=βB/Dᵝ，因而 Nopt∝C^[β/(α+β)]、Dopt∝C^[α/(α+β)]。这是由上述联合式推出的核算，能区分 L 的指数与最优分配的指数；不用它反推前两种独立估计。

### Act 7 · 配方、复现与使用成本（镜 73–84；01:07:27–01:17:50）

- **重训与模拟分栏，p.51–52**：Porian 等在 Kaplan 式设置下先复现趋势，再加入最后一层的计算账、更短且随规模调整的预热，以及包含批量在内的优化器调优。输入查词表 V×d；输出用 d×V 投影所有词，两者可共享权重，工作量却不相等。Pearce 与 Song 则从 Chinchilla 关系**生成**训练曲线；较小算力区间与非嵌入计数合起来即可产生明显偏差。两者没有各自测出同一份因果百分比。
- **重拟合，p.53**：原联合方法给 D/N∝C^(0.54−0.46)=C^0.08，与近乎常数的配比渐渐分离。Besiroglu 等从 Hoffmann 图 4 的矢量坐标及点色恢复大小、算量、损失；在同一重建点集上，重拟合的残差较小，原回归存在拟合优化器提前停止、发表系数被舍入的问题。原方法三的策略在龙猫规模附近约 70 词元／参数；重拟合接近 20。这里减少的是**回归拟合误差**，并非又训出一个损失更低的大模型。
- **历史比值，p.54**：01:15:19–01:15:23 口述 GPT-3 约 **3**，同版课件列 **2**；按 Brown 等最大配置 300B/175B=1.714…，取整约 **2**。Chinchilla 的约 20 是训练算力目标下的经验值。若还要多次推理，在同等能力下应比较“一次训练成本 + 使用量 × 单次推理成本”；两种模型的回本点取决于实际使用量，正片不编造次数。
- **实验方法与交接，p.55–57**：等算力剖面还用于扩散语言模型与 MoE。01:17:41–01:17:50 明确下一讲是 Percy 的推理，之后才是更深入的缩放。44 分钟为按文字量编排的目标，录像时码、精编口播帧数、GPU 训练预算是三种不同的时钟。

## 自动字幕勘误索引

| 原录定位 | 自动字幕／口头简写 | 拍摄用字与核对依据 |
| --- | --- | --- |
| 00:00:36–00:00:47；00:49:34–00:50:03 | “new P” | μP，maximal update parameterization；Yang 等、课件 p.40。 |
| 00:07:18–00:07:49 | “Branco and Bril”；“Collobert et al”；“blue scores” | Banko & Brill；Kolachina et al.；BLEU。课件 p.8–9 与两篇 ACL 论文。 |
| 00:08:33–00:08:42；00:17:41–00:17:47 | “Hassabis”／“Hessness” | Joel **Hestness**；2017 论文及 p.10、18、32。 |
| 00:19:41–00:20:16 | “Barri et al.” | **Bahri** et al.；p.20 指向 2021 工作。 |
| 00:24:45–00:25:05；00:26:12–00:26:24 | “data decide”；“with Perseus” | **DataDecide**；后者说的是与 Percy 及共同指导的学生做的工作，论文署名 Kim、Kotha、Liang、Hashimoto，并没有一位名叫 Perseus 的作者。 |
| 00:33:14–00:33:28；00:51:13–00:51:24 | “E T”／“ETE” | **Yi Tay**；p.31 为跨架构实验，p.41 为迁移对照。 |
| 00:55:54–00:56:08 | “Kaplan 2021” | 该课反复使用的 *Scaling Laws for Neural Language Models* 为 **2020** 预印本。 |
| 01:00:29–01:00:48；01:01:22–01:01:32 | N、D 先说反，随后自纠；“Hoffman” | 参数 N 对应 0.73，数据 D 对应 0.27；Chinchilla 第一作者为 **Hoffmann**。 |
| 01:07:59–01:08:10；01:10:54–01:11:07 | “Y Yi”；“Pearson and Song” | **Yair Carmon** 是 Porian 等文末位作者；另文为 **Tim Pearce & Jinyeop Song**。 |
| 01:13:53–01:14:00 | “D over 20 is 20” | 应为 **D/N≈20**；见 Hoffmann 的真实配置与 Besiroglu 图 5，分母为参数量。 |

**文献切面取材（镜号 → 原件）**：16 → Kaplan 图 1 数据量面板；31 → Muennighoff 图 1 左；45 → Kaplan 图 6；64 → Rosenfeld 图 6；79 → Besiroglu 图 1–2 的取点对照。只取对应的原图局部、保留署名；教学重绘用黑底和原坐标。
