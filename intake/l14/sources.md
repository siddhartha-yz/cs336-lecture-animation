# 资料来源与事实核对 · L14（哪些数据值得再读：从网页过滤、MinHash 去重到混合与后训练）

**原录定顺序，代码核数。** Percy Liang，Stanford CS336，Spring 2026，Lecture 14: *Training Data II / Data II*。[原视频](https://www.youtube.com/watch?v=5sxHosTLPF8)；逐字转录 `local/transcripts/l14/cs336-l14-2026.en.txt`（1,811 行）；字幕轨 `local/transcripts/l14/5sxHosTLPF8.en.vtt`（00:00:05.279–01:24:39.639）。以下时间都是**原片时间**，不是成片节拍。[原话与时界](transcript.md) · [英中声稿](narration.json) · [物件与动作](storyboard.md)。

两份代码要分清。**L** 指本包指定的 `local/transcripts/l14/lecture_14.py`，共 **656 行**。它详细展开 KenLM、fastText、DSIR、布隆过滤器；最后一个函数讲 LSH。**R** 指[同课 2026 年冻结源码，464 行](https://github.com/stanford-cs336/lectures/blob/de53a9f979a6ee35f7d13a5e1aadee5ea1afc58e/lecture_14.py)，用于核对录像所讲、L 版未载的转换、混合和后训练；[该版执行记录](https://github.com/stanford-cs336/lectures/blob/de53a9f979a6ee35f7d13a5e1aadee5ea1afc58e/var/traces/lecture_14.json)保存了演示输出及引用元数据。数字和图均以本地留存版本核对，以下链接供定位原作。

## 行号地图：哪些是口述，哪些是代码补充

| 原录 / 成片 | L：656 行伴随代码 | R：与本次录像相合的冻结版 |
|---|---|---|
| 1 · 00:00:05–00:11:27，转换与筛选 | L1–36 为导入、调用及归纳；L39–53 为 T、R 与速度要求；L56–101 为 KenLM、四种测试输入及 CCNet；L104–140 为 fastText 与哈希特征；L143–183、185–205 为 DSIR 和重采样；L209–229 并列三种分数 | R11–57：真实流程是转换 → 筛选 → 去重 → 混合 → 后训练。R60–87 只展开生成式、判别式两种打分。镜 1.9、1.10 用 L 的小实现解释原声，镜 1.11 的 DSIR 来自 L，不给它伪造一段课堂时间 |
| 2 · 00:11:27–00:22:55，什么算好文本 | L232–255 语种，L256–278 语种测试输入，L280–285 数学；L288–304 通用质量，L306–318 教育价值；L321–355、358–364 评论标签与预测调用 | R89–132 对应 fastText、OpenWebMath、GPT-3、LLaMA、Phi-1、Jigsaw；R134–142 对应阈值与训练尺度。Michael Ryan 实验、提问和回答以录像为准 |
| 3 · 00:22:55–00:31:21，副本的单位 | L367–400 重复、61,036、三种设计选择；L403–413 哈希；L416–439 六个字符串与 C4；L442–478 为位表测试，L481–511 为误报分析，L514–546 为写入与查询 | R145–214 与原录同序。**R 与原录均从精确去重进入 Jaccard，没有布隆过滤器段落**。镜 3.8–3.11 在字符串例之后另取 L 作技术补充；镜 3.12 回到原录的 C4 接缝 |
| 4 · 00:31:21–00:49:19，从集合到候选 | L549–566 为 Jaccard；L568–595 为 MinHash、矩阵和百个种子；L597–627 为带内与、带间或；L629–642 为参数扫描；L644–652 为 9,000 行；L655–656 是入口 | R217–265、268–321；百种子比例和阈值均有执行记录。00:48:55 起的跨语料去重提醒来自录像 |
| 5 · 00:49:19–00:59:59，把权重换算成轮数 | 无对应函数 | R324–365：Marin 清单、The Pile、三源假设配方、1T 预算；R367–371：UniMax。批内按序列抽样以 00:57:10–00:58:25 的问答为准 |
| 6 · 00:59:59–01:12:57，代理模型与规模 | 无对应函数 | R373–381：RegMix、Olmix、试跑设计与两层外推；R383–406：封顶、按比例缩库。01:10:43 起的极小来源、01:11:45 起的来源内分组是现场问答 |
| 7 · 01:12:57–01:24:39，题、回答与轨迹 | 无对应函数 | R409–423：任务与 OpenThoughts；R425–442：SWE-smith、SWE-Zero、SWE-Hero；R444–454：SWE-rebench 与 12M 轨迹；R456–464：题源归纳与入口。此幕不是 L 版最后一节的延长 |

## 原始文献与数据

### 从网页到打分函数

- [Common Crawl](https://commoncrawl.org/)；Li 等（2024），[DataComp-LM: In Search of the Next Generation of Training Sets for Language Models](https://arxiv.org/abs/2406.11794)。解析器是 [Resiliparse](https://resiliparse.chatnoir.eu/) 和 [Trafilatura](https://trafilatura.readthedocs.io/)；不要把解析器和 DCLM 的质量分类器当作同一道工序。Hugging Face 的 [FinePDFs 项目原文](https://huggingface.co/spaces/HuggingFaceFW/FinePDFsBlog)是 PDF 重抓取、版面和识别的例子；R51–57 列 RolmOCR / Docling。
- Kneser 与 Ney（1995），[Improved Backing-Off for M-Gram Language Modeling](https://doi.org/10.1109/ICASSP.1995.479394)；Heafield（2011），[KenLM: Faster and Smaller Language Model Queries](https://aclanthology.org/W11-2123/)，[实现与模型格式](https://kheafield.com/code/kenlm/)。计数为零时借低阶上下文分配概率，不能把整个模型简化为一张未经平滑的频率表。
- Joulin、Grave、Bojanowski、Mikolov（2016 预印本，2017 会议），[Bag of Tricks for Efficient Text Classification](https://arxiv.org/abs/1607.01759)；[fastText 语种模型说明](https://fasttext.cc/docs/en/language-identification.html)。词及词组特征、均值嵌入、分类头与现成的多语模型分别查 L104–138、249–271。
- Xie、Santurkar、Ma、Liang（2023），[Data Selection for Language Models via Importance Resampling](https://arxiv.org/abs/2302.03169)。在便宜的哈希特征空间中拟合目标分布和原始分布，以比值重采样。L176 记录的是该工作在 GLUE 对照中略优于启发式分类筛选，不推广到一切数据选择。背景综述：Albalak 等（2024），[A Survey on Data Selection for Language Models](https://arxiv.org/abs/2402.16827)。
- Wenzek 等（2019/2020），[CCNet: Extracting High Quality Monolingual Datasets from Web Crawl Data](https://arxiv.org/abs/1911.00359)。按段去重、语种识别、用各语种 Wikipedia 的 KenLM 五元模型评价文本；L94–99 的小例把段落按困惑度升序取前三分之一，原工作对文档作质量分桶。两种表述的单位分开。

### 分数用来判断什么

- Paster 等（2023），[OpenWebMath: An Open Dataset of High-Quality Mathematical Web Text](https://arxiv.org/abs/2310.06786)。口述与两份代码写作 OpenMathText，但链接指向 **OpenWebMath**；[Proof-Pile](https://huggingface.co/datasets/hoskinson-center/proof-pile) 是训练数学语言模型的参照。论文报告 14.7B 词元及 1.4B 参数模型的数学比较。
- Brown 等（2020），[Language Models are Few-Shot Learners](https://arxiv.org/abs/2005.14165)，附录 A；Touvron 等（2023），[LLaMA: Open and Efficient Foundation Language Models](https://arxiv.org/abs/2302.13971)，§2.1；[RedPajama 一代数据](https://huggingface.co/datasets/togethercomputer/RedPajama-Data-1T)。前者正例含 Wikipedia、WebText2、Books1、Books2；后者用 **Wikipedia 引用的页面**来界定优质网页。DCLM 是学习质量筛选的另一个例子（Li 等，同上）。
- Raffel 等（2019/2020），[Exploring the Limits of Transfer Learning with a Unified Text-to-Text Transformer](https://arxiv.org/abs/1910.10683)，§2.2 C4；Rae 等（2021），[Scaling Language Models: Methods, Analysis & Insights from Training Gopher](https://arxiv.org/abs/2112.11446)；Penedo 等（2023），[The RefinedWeb Dataset for Falcon LLM](https://arxiv.org/abs/2306.01116)；Penedo 等（2024），[The FineWeb Datasets](https://arxiv.org/abs/2406.17557)。L288–290 列的是**网页质量**环节的规则路线；基础 FineWeb 与另做教育筛选的 FineWeb-Edu 不可互换。
- Soldaini 等（2024），[Dolma: An Open Corpus of Three Trillion Tokens for Language Model Pretraining Research](https://arxiv.org/abs/2402.00159)。Dolma 的网页质量规则、语种识别、评论毒性分类与段落去重是四件事。L242–247 对多语训练的对照另引 Laurençon 等，[The BigScience ROOTS Corpus](https://arxiv.org/abs/2303.03915)；这是伴随代码的讨论，不是本次录课逐个比较过的模型榜单。
- Gunasekar 等（2023），[Textbooks Are All You Need](https://arxiv.org/abs/2306.11644)；Kocetkov 等（2022），[The Stack](https://arxiv.org/abs/2211.15533)；Chen 等（2021），[Evaluating Large Language Models Trained on Code](https://arxiv.org/abs/2107.03374)（HumanEval）。镜 2.7 比的是筛选步骤所用的两次 **1.3B** 对照；不是整个 Phi-1 配方最后的 HumanEval 成绩。
- Jigsaw / Conversation AI（2018），[Toxic Comment Classification Challenge：数据与标签](https://www.kaggle.com/competitions/jigsaw-toxic-comment-classification-challenge/data)。标注对象是 Wikipedia **讨论页评论**，六类为 toxic、severe toxic、obscene、threat、insult、identity hate。L335–337 写了两个不同的二元分组：hate 行把无标签或 obscene 列为 positive，其余列为 negative；NSFW 行把 obscene 列为 positive。正负是该处的标签约定，不可直接把第一行的 positive 解释为「有仇恨」；L345–355 实际加载并测试的是 **NSFW** 分类器。
- Michael Ryan 在原录中展示的初步实验：[当年课堂图（含条件、评估轴及每轮词元数）](https://github.com/stanford-cs336/lectures/blob/de53a9f979a6ee35f7d13a5e1aadee5ea1afc58e/images/data-filtering-scale.png)。图题为 d512（157M）、100 WARCs；纵轴 **eval/lima/loss**，横轴为训练词元数（对数）。这是一张特定训练池的比较，没有给误差棒。

### 查重：一次碰撞的三种含义

- Lee 等（2021 预印本，2022 ACL），[Deduplicating Training Data Makes Language Models Better](https://arxiv.org/abs/2107.06499)：重复段落、分布、记忆与近重复查找；课堂援引其 20 带 × 450 行配置。Dodge 等（2021），[Documenting Large Webtext Corpora: A Case Study on C4](https://arxiv.org/abs/2104.08758)，可对照语料审计工作。课上那段婚礼文案及其精确次数出自 **L377–379 / R155–157**，不能把出现次数写成独立商品数。其他实物：[古登堡镜像目录](https://www.gutenberg.org/MIRRORS.ALL)、[MIT License](https://opensource.org/license/mit)、Chelba 等的 [One Billion Word Benchmark](https://arxiv.org/abs/1312.3005)。
- Appleby，[MurmurHash3 参考实现](https://github.com/aappleby/smhasher/blob/master/src/MurmurHash3.cpp)。L403–433 用快速非密码学哈希作分组键；不同文本同键是可能的。代码排序再分组，没有在每组内再比全文。
- Bloom（1970），[Space/Time Trade-offs in Hash Coding with Allowable Errors](https://doi.org/10.1145/362686.362692)；L507 所引 [Berkeley CS170 概率分析](https://people.eecs.berkeley.edu/~daw/teaching/cs170-s03/Notes/lecture10.pdf)。共享位表回答**成员查询**：有一位为零即可判未插入，全一仍可能误报。普通布隆过滤器不能为删除某项而清共享位。
- Broder（1997），[On the Resemblance and Containment of Documents](https://doi.org/10.1109/SEQUEN.1997.666900)，以随机排列最小值估计集合相似度。Indyk 与 Motwani（1998），[Approximate Nearest Neighbors: Towards Removing the Curse of Dimensionality](https://doi.org/10.1145/276698.276876) 是 LSH 的经典背景；Leskovec、Rajaraman、Ullman，[Mining of Massive Datasets，第 3 章 Finding Similar Items](https://infolab.stanford.edu/~ullman/mmds/ch3n.pdf) 是 L601 指向的签名、分带与候选概率讲解。MinHash 同值是相似度信号；整带同值只说明这对集合值得进一步核查。

### 混合：预算花在哪个来源

- [Marin 的词元库存查看器](https://huggingface.co/spaces/marin-community/token-count-viewer)，镜 5.1 按**录课所见**列举来源；Gao 等（2020/2021），[The Pile: An 800GB Dataset of Diverse Text for Language Modeling](https://arxiv.org/abs/2101.00027)，区分来源库存与训练权重。NVIDIA（2024），[Nemotron-CC](https://arxiv.org/abs/2412.02595)；录课 01:12:09–01:12:53 还提及 OLMo、Ai2 的 Web Organizer，把同一网页库按主题与质量分区，再与其他来源共同配比。
- Chung 等（2023），[UniMax: Fairer and More Effective Language Sampling for Large-Scale Multilingual Pretraining](https://arxiv.org/abs/2304.09151)。把每种语言允许重复的轮数明确写入约束；硬上限限制的是重复，不是给每种语言规定同一个词元总数。
- Liu 等（2024），[RegMix: Data Mixture as Regression for Language Model Pre-training](https://arxiv.org/abs/2407.01492)；Chen 等（2026），[Olmix: A Framework for Data Mixing Throughout LM Development](https://arxiv.org/abs/2602.12237)。[课堂对照表](https://github.com/stanford-cs336/lectures/blob/de53a9f979a6ee35f7d13a5e1aadee5ea1afc58e/images/data-mixing-methods.png)亦并列 DML、toScale、BiMix、ADMIRE-BayesOpt、CLIMB。镜 6.6 只取 RegMix 与 OlmixBase 同一行的观测单位。
- Held 等（2025），[Optimizing Pretraining Data Mixtures with LLM-Estimated Utility](https://arxiv.org/abs/2501.11747)，R392 在模拟重复一节所引。讲者提到 μP，只作「小实验应保留大实验的关键条件」的类比；参数化的原工作为 Yang 等（2022），[Tensor Programs V: Tuning Large Neural Networks via Zero-Shot Hyperparameter Transfer](https://arxiv.org/abs/2203.03466)。

### 后训练：谁出题，谁作答，谁执行

- Guha 等（2025），[OpenThoughts: Data Recipes for Reasoning Models](https://arxiv.org/abs/2506.04178)；[OpenThoughts3 的课堂流程原图](https://github.com/stanford-cs336/lectures/blob/de53a9f979a6ee35f7d13a5e1aadee5ea1afc58e/images/openthoughts-pipeline.png)。R415–422 提及 **27** 个人工与合成来源，包含 Stack Exchange、NuminaMath 等；27 是题源数，75K 是最后抽取的问题数。QwQ-32B 与 DeepSeek-R1 比的是此实验的**教学结果**。
- Yang 等（2025），[SWE-smith: Scaling Data for Software Engineering Agents](https://arxiv.org/abs/2504.21798)。真实仓库配合成任务，约 50K 个任务来自 128 个 GitHub 仓库；可运行环境与能触发、能检验的任务修改缺一不可。
- Ludwig 等（2026），[From SWE-ZERO to SWE-HERO: Execution-free to Execution-based Fine-tuning for Software Engineering Agents](https://arxiv.org/abs/2604.01496)；[课上采用的执行对照表](https://github.com/stanford-cs336/lectures/blob/de53a9f979a6ee35f7d13a5e1aadee5ea1afc58e/images/swezero-noexec.png)。用 [OpenHands](https://github.com/OpenHands/OpenHands) 框架，以真实 PR 为任务源，从 Qwen3-Coder-480B 蒸馏。过滤不合采集限制的轨迹；300K 无仓库专属执行反馈、13K 有反馈，是前后两段微调的数据。
- Badertdinov 等（2025），[SWE-rebench: An Automated Pipeline for Task Collection and Decontaminated Evaluation of Software Engineering Agents](https://arxiv.org/abs/2505.20411)。R444–448：初版约从 450K 个 PR、3.4K 个仓库形成 21K 个交互式 Python 任务。另一个发布者的 [SWE-ZERO-12M-trajectories 数据集](https://huggingface.co/datasets/AlienKevin/SWE-ZERO-12M-trajectories)使用 **SWE-rebench-v2** 任务、mini-coder-1.7b 与 mini-swe-agent；不要将 12M 写成初版论文中的任务数。

## 逐幕读数、算式和字幕勘误

B 表十亿，T 表万亿。词元、参数、文档、数据库中的独立项目与实际训练读入量分别计数。以下标为「复算」的数字从给定输入和公式得到，不冒充讲者逐字报数。

| 幕 / 原录 | 核定输入 → 量与单位 | 自动字幕、口述与代码的区别 |
|---|---|---|
| 1 · 00:01:17–00:06:53 | HTML 的 h1 / p 带结构语义；扫描 PDF 可能只有排版与字形。重抓截断字节与 OCR 解读完整文件是两步。Resiliparse 与 Trafilatura 的比较指扩展 DCLM 评测，不填图中未读出的分差 | `Chromic Crawl / Brazil parse / Traflera / find PDFs` → **Common Crawl / Resiliparse / Trafilatura / FinePDFs**。有时导航本身有用；讲者称 PDF 往往值得处理是经验判断，不是全网质量估计 |
| 1 · 00:06:53–00:11:27；L39–67、209–229 | R 为原始池，T 为小目标集，T′ 是从 R 选出的新文本；约 **100T 输入词元**是讲者举的规模。三种打分分别是目标似然 pT(x)、判别后验 P(T∣x)、密度比 pT(x)/pR(x)。后者按归一化权重重采样 | `klm` → **KenLM**；字幕中的 `R&amp;T` 是 R 和 T。原声此处讲了前两项；第三项和下面的细部是 L 版补充 |
| 1 · 镜 1.9；L63–99 | 三元最大似然 P(in∣the cat)=count(the cat in)/count(the cat)。稀疏时 Kneser-Ney 从高阶计数折扣出概率质量，结合以不同前置上下文计数的低阶分布；不能把未见三元组一律打零分。CCNet 小例按困惑度**从低到高**取前三分之一 | 口述是 **5-gram**，L64 为了写出计数用了 **3-gram**，不是同一个 n。L89–92 是输入和检查点，没有在这四行硬编码四个模型分数 |
| 1 · 镜 1.10；L110–138 | L=32 个词元、V=8192 词、K=64 类；基线 V×K=524288。取 H=16，嵌入与输出权重 H(V+K)=132096；PyTorch 的 Linear 默认另有 K=64 个偏置。输出是先对词向量取均值，再分类。并行异步 SGD，学习率线性降到零 | L131 的词对 the cat、cat in、in the、the hat，MurmurHash 模 **8** 依次为 **2、2、3、4**；例中前两对碰桶。注释的实际量级是 10M 桶，不能把 8 当系统设置。两类质量判断是另一种 K，不能替换前述 64 类算例 |
| 1 · 镜 1.11；L159–176、185–205 | 四种取值的目标 p=(0.1,0.2,0.3,0.4)，原始 q=(0.4,0.3,0.2,0.1)，比值依次为 **1/4、2/3、3/2、4**。先从 q 抽 100 次，按抽到的每个样本的 p/q 归一，再抽 100 次。另一个哈希例：the cat in the hat → 桶 [2,3,1,2,0]；频率 (0.2,0.2,0.4,0.2)；the text → [2,0]，模型概率 **0.4×0.2=0.08** | 两个例子分别解释重采样和特征模型。p/q 可大于一，本身不是入选概率。L196、205 没有固定抽样种子，不声称某次抽出的样本列表是课堂实测 |
| 2 · 00:11:27–00:14:26；L249–285 | fastText 覆盖 **176** 种语言；Dolma 保留 P(英语)≥0.5 的页面。OpenWebMath：Proof-Pile KenLM 困惑度 **<15000**；有数学标记时分类门槛 **0.17**、无标记时 **0.8**。**14.7B 词元，1.4B 参数**；课堂比较为别的训练用了约 **20 倍**数据，论文摘要写“over 20x”通用语料 | `latte / fastax / open math text` → **LaTeX / fastText / OpenWebMath**。00:13:40–00:13:49 讲者当场纠正有标记的一支门槛较低；近似 15B 指语料，不指参数量。短文本、方言及一页两种语言不能简单解释为分类器犯错 |
| 2 · 00:14:26–00:17:26；L292–318、327–355 | GPT-3 伴随代码的保留条件为 **Pareto(9) > 1−score**（NumPy 版本，以 0 为起点）。LLaMA 的正例来自被引页。Phi-1：GPT-4 标 **100K** 个 Python 样本，用预训练 CodeGen 表示训练随机森林；**96K 步 / 12.19% → 36K 步 / 17.68%**，后者高 **5.49 个百分点**。Jigsaw 是讨论页人工标签；Dolma 训练两个分类器 | `51 / GPD4` → **Phi-1 / GPT-4**。L307 的 1.5B 是介绍时的粗写，L317–318 的比较与原论文模型均为 **1.3B**。两次的步数不同，不将差额说成同一步数的因果效应；草莓评论只在 L 版，不是讲者在此报过的预测 |
| 2 · 00:17:26–00:22:55；R134–138、课堂原图 | **157M 参数 / 100 个 WARC**；看一轮而非看一步：DCLM **97.6M** 词元，Resiliparse **4.42B** 词元。早期比较与长训练比较指向不同的选择。图上每个观测点是一趟训练，竖线是各数据池完整遍历的边界 | `100 works / resilient pars / the machine returns` → **100 WARCs / Resiliparse / diminishing returns**。该实验的未严格筛选池和 DCLM 筛后池来自有限原料；若另添高质量新数据，条件便变了。没有点的区间不添测量值 |
| 3 · 00:22:55–00:29:38；L367–413 | C4 商品描述是 **61,036 次出现**，口头四舍五入为 61,000。只有许可证相同与整页相同是不同条件；与保留的评测集作去污染又是另一类比较。SHA-256 用于说明抗碰撞与速度的取舍；MurmurHash3 对小写 hello 返回 **613153351**（R188 执行记录） | `dduplication / LM1B / same age` 分别指 **deduplication / One Billion Word Benchmark / same hash**；`paralyzed` 在 00:28:08 指可并行。fork 中 99% 文件相同是讲者的假设情景，不是实测总体比例 |
| 3 · 00:29:38–00:31:21；L416–439 | 原输入依次为 **Hello!、hello、hello there、hello、hi、bye**。按带符号哈希键排序、每组留首项，得到 **hi、bye、hello、hello there、Hello!**，六进五出。实际代码按键相同便分组；若要求无碰撞误删，应再比原串。C4 的单位是**连续三句**，移走其中一份会留下接缝 | 录课说的是 MapReduce 风格，L426 的本机演示实际调了排序，并非声称比较排序是线性的。下两行与录课之间没有另一个未列出的时间段 |
| 3 · 代码补充；L442–478、514–546 | 零位表 m=8，插入 the、cat、in、the、hat（5 次写入，4 个异词）。种子 0 占位 {1,2,4,7}；种子 0、1 合用占位 {1,2,4,5,6,7}。七个未入词 what、who、why、when、where、which、how 中，k=1 误判 what、who、where、which；k=2 误判 what、where、which。who 查 (4,0) 被暗位 0 排除；what 查 (1,4) 仍通过 | 复算以**位均初始为零**为前提。L462、475 的显示量是 FP/(len(items)+FP)，两次为 **4/9、3/8**；按标准「已知不在集合的查询中误报的比例」，样本实测应为 **4/7、3/7**。这两种分母与下行理论误报率各有含义 |
| 3 · 代码补充；L481–511 | m 位、n 个不同插入项、k 个均匀独立哈希；固定一位未亮的概率 (1−1/m)^(kn)。查询无关新项，把其 k 位的占用近似独立，**F ≈ [1−(1−1/m)^(kn)]^k ≈ (1 - e^(-kn/m))^k**。固定 m/n 时连续最优 **k = (m/n) ln 2**，此时位占用约 1/2、F≈(1/2)^k。取 m=1000、n=100、k=10：位占用 0.632305，第一种 F 近似 0.010216、指数简式 0.010186；连续最优 6.931，实用整数 7，F≈0.0082 | L498 之后按 k×n 次落位，不能按注释误读成总共只哈希一次。L502 的“约一半”是**位占用**，不是总体误报率。固定 m 并非无限增加 k 就会更好。L509–511 给 Dolma 段落的目标 F=10⁻¹⁵，不是八位演示测得的误差 |
| 4 · 00:31:21–00:38:00；L549–597 | A={1,2,3,4}，B={1,2,3,5}；交 3 并 5，J(A,B)=3/5=0.6。理想均匀排列且无并列时，并集中第一个元素均匀落在五行之一；双列同停当且仅当它属于交集。故 **Pr[h_min(A) = h_min(B)] = J(A, B)**。代码以种子 0…99 对字符串形式的数字求带符号哈希的最小值，这一组恰有 **60/100** 匹配 | `jakard / chakard / your card` → **Jaccard**；`minash` → **MinHash**；`sarcastic` 在此指 stochastic。恒等式说的是随机选择排列的概率，不保证每批有限种子都恰等于 0.6。讲者举 **0.99** 作为相似度目标，不是此集合的数值 |
| 4 · 00:38:00–00:46:37；L610–642 | n=b×r；先示 **12=3×4** 的签名布局，再换数计算：s=0.8、b=5、r=10，单带概率 **s^r=0.107374**；带内逐行相等、带间取或，候选概率 **P = 1 - (1 - s^r)^b = 0.433308**。独立性针对行；并不要求某一行的值等于下一行 | `you know four / beach tries` → 此例为 **0.4333、b 次机会**，不是 4 或 0.8。00:45:46 的 `08` 由给定输入复算是 **0.00795**；00:46:12 的 `72 … 0.92` 是 **0.72645 → 0.92517**。下表保留完整扫描 |
| 4 · 00:46:37–00:49:19；L644–652 | 以期望一带命中 b·s^r=1 定位转折，**t ≈ (1/b)^(1/r)**。b=20、r=450、n=9000：t=**0.993365**；单带匹配 1/20=0.05；总候选概率 1−(19/20)^20=**0.641514**，b 增大时该参照点的纵坐标趋于 1−1/e≈0.6321。相似度低于 t 仍可进候选 | `probability of collision is 64` → **约 64%**；t 不是 64%，也不是 P=0.5 的精确解。固定 r 增 b 易命中；固定 b 增 r 更难命中。扩大范围要跨来源比对，不能只拼接各自已做过去重的库 |
| 5 · 00:49:19–00:55:36；R331–365 | 三源假设权重 (Wikipedia, Common Crawl, GitHub)=(0.3,0.5,0.2)。在随后的**不同**算例中，训练用量 T=1T，各分 p=0.5；大源 D低=10T，小源 D高=10B。同一需求 pT=500B，E=pT/D，故 **E低=0.05 轮，E高=50 轮**。数的是已处理词元，重复读仍计入 T | `neatron` → **Nemotron**；`fine PDFs` → **FinePDFs**。00:54:16 先说除以批量又纠正；固定每步词元数时，总读入量=步数×每步读入词元数。0.05 轮是 5% 的等效遍历量，不是每个词都读了 5 次 |
| 5 · 00:55:36–00:59:59；R367–371 | 通常每条**序列**抽一个来源，批内可混；不是逐词改源。平滑库存 pᵢ∝Dᵢ^α，α=0 对非空源均匀，α=1 按库存。UniMax 的 C 以轮为单位，**pᵢT/Dᵢ≤C**，等价于 **pᵢT≤C·Dᵢ**。口述示例 C=20；若仍用 D高=10B，小源可供训练的上限就是 200B 词元 | `epox / epoing` → **epochs / epoching**。R371 及口头速记把 pᵢT 与 cap 直接比较；若右端用词元表示，就必须乘该源库存 Dᵢ。预算与各源总容量应相容，饱和的源不再承接余量 |
| 6 · 00:59:59–01:06:24；R373–381 | 回归输入是混合权重向量，输出是选定的目标表现或损失。**300M 参数**是口头设想；原表 RegMix 为 **1M 参数、512 个试跑、17 个领域、LightGBM**；OlmixBase 为 **30M、3(m+1) 次试跑、逐任务对数线性回归**，m 为领域数。两道外推分别在优化后的最小点、从小模型到大模型时发生 | `ragmix / durlay / dishlay / Omix` → **RegMix / Dirichlet / Dirichlet / Olmix**。一张配方是来源的分布；Dirichlet 是这些配方的抽样分布。用纯代码评估训练通用模型可能忽略写诗等能力，不能把回归拟合好解释为泛化已获验证 |
| 6 · 01:06:24–01:12:57；R383–406 | 缩放因子 c=10B/1T=0.01。大源 10T→100B，小源 10B→100M；固定权重有 **p(cT)/(cD)=pT/D**。R389 假设高质量源占 0.9，则小试与长跑等效重复都为 **90 轮**（9B/100M=900B/10B）；若小试不缩库则仅 **0.9 轮**。R401 的 0.7/0.3 是另一个说明性分配，不是跑出的优化结果 | `downstream your sources` 指 **downsample**；`Neotron / OMO` 指 **Nemotron / OLMo**。极小源取整后从一次变成零次，等效轮数的连续等式就不能保证实际抽到样本。按主题×质量细分，可以对同库内的格子分权重 |
| 7 · 01:12:57–01:17:43；R409–423 | OpenThoughts3 末端抽取 **53K 数学 + 16K 代码 + 6K 科学 = 75K 题**，每题 **16** 个回答，得到 **1.2M 条**。在所述比较中 QwQ-32B 是比 DeepSeek-R1 更合适的教师，基本答案过滤未有帮助 | `01 / sack exchange / num math / 1.2 two million` → **o1 / Stack Exchange / NuminaMath / 1.2M**。`duplicate` 所在的出题流程实为先 **deduplicate questions** 再抽题、多次作答；不是把同一个答案复制十六次 |
| 7 · 01:17:43–01:21:43；R425–442 | SWE-smith：**128 仓库、约 50K 合成任务**。SWE-Zero：**150K 真实 PR、300K 轨迹**。执行对照为 **MiniMax-M2.5 / SWE-bench Verified**：有执行 **80.2%**，无执行 **69.5%**，相差 **10.7 个百分点**。SWE-Hero：另有 **13K** 带执行反馈轨迹，后接微调 | `Swiss mith / sweet zero / sweet hero / education` → **SWE-smith / SWE-Zero / SWE-Hero / execution**。无执行指不运行仓库代码取得反馈，仍可读文件、编辑与记录轨迹；不是把教师的动作都删掉 |
| 7 · 01:21:43–01:24:39；R444–460 | 初版 SWE-rebench 与 12M 发布分开：后者取 **v2 的 32K 可执行任务 + 120K 不可执行任务**，用小模型采集约 **12M 轨迹**。真 PR、合成任务、模型回答各位于不同环节；同一任务可生成多条轨迹 | `rebench / sweet ben rebench / three zero` 根据 R444–453 校正为 **SWE-rebench / SWE-rebench-v2 / SWE-Zero**；01:22:42 的 `120 of them` 漏了 **thousand**。讲者片尾把判断落在查看具体样本上，没有宣称轨迹数等于已验证的修复数 |

### LSH 扫描：共同的横轴，不同的门槛

按 L634–641 的七个相似度直接代入上式。表内为**候选概率**（五位小数；末列高端显示 1.00000 是舍入）。同列上下比相似度，同一行横比换参数的效果。

| Jaccard s | b=10，r=10 | b=10，r=20 | b=20，r=20 |
|---:|---:|---:|---:|
| 0.70 | 0.24914 | 0.00795 | 0.01584 |
| 0.75 | 0.43988 | 0.03126 | 0.06155 |
| 0.80 | 0.67886 | 0.10949 | 0.20699 |
| 0.85 | 0.88836 | 0.32653 | 0.54643 |
| 0.90 | 0.98626 | 0.72645 | 0.92517 |
| 0.95 | 0.99989 | 0.98820 | 0.99986 |
| 0.98 | 1.00000 | 0.99998 | 1.00000 |

### 代码里有输入，哪些才有可报的分数

- **KenLM，L69–92**：模型为英语 Wikipedia 的 `en.arpa.bin`。第一句是 Stanford 建校（1885、Leland 与 Jane Stanford）；第二句说在 Gradescope 上申诉成绩（成绩公布后三天内）；另外两句分别是五个 `asdf` 和十六个 `the`。L78 分隔逗号、句点并加入句界，L81 取 score，L84 用返回的 token 数作分母，L85 原式 `exp(-score / num_tokens)`。KenLM 的 score 用 **log₁₀**，若要给同一 score、N 算通常定义的困惑度，应为 **10^(−score/N)**；不能把演示里的自然指数读数标作标准困惑度。这四个调用在给定文本里没有数值输出，画面只用输入与评分方向。
- **语言 / 评论分类，L263–271、339–355**：语种输入从 “The quick brown fox jumps over the lazy dog.” 到重复一遍、非正式英语、德语、数学式、C++ 循环、Hello!、Bonjour!、英西混合歌词。NSFW 测试是讨论页两条有标注的样本，再试 “I love strawberries” 与 “I hate strawberries”。该文件没有固化逐条预测标签或概率；两个训练样本上的 label=0/1 也不能移作模型得分。画面不转载辱骂段落或整段歌词。
- **有输出的一侧**：R188 的 hello 哈希，R204 的去重顺序，R230 与 R262 的 0.6，R298 的 0.4333078204，R316、R321 的 0.9933649271 与 0.6415140776，R363–364 的 0.05 与 50，均在该版执行记录中。散列桶、布隆位表与上方 LSH 扫描是按 L 的输入复算；HumanEval、课堂初步实验及 SWE 的表现则来自明确列出的训练对照。

## 素材与署名

- 文档边界、集合矩阵、位占用尺、LSH 曲线、混合配额及提问环均为原创平面重绘。数值曲线从公式求值；Michael Ryan 的损失趋势按课堂图的真实点位和坐标重描，标明其为同一有限池的初步比较。涉及来源名时用文字，不移用站点标识、商品照片、原视频帧或整页论文图。
- **镜 10 / Act 1.10**：暖纸只排 L123 的 PyTorch 原行 `y = softmax(U(W(x).mean(dim=0)))`，右下署 Stanford CS336 · fastText。这是课程对分类器的短实现，非 fastText 库的原生源码。
- **镜 66 / Act 6.6**：暖纸自排 Chen 等（2026）Olmix 对照表的两个方法、两个原始数据行；角标 Olmix, 2026。镜 10 与镜 66 之间的净间距按[分镜](storyboard.md)计算，其余镜不使用暖纸。
- 短引、程序片段和表格数据逐项标明出处。原视频、论文、代码及数据中的第三方文本各依原权利和许可；本包不转授权第三方音视频或整幅图版。英文是给 Orus 的精编稿，四段 Lyria 纯器乐提示词和预期混音路径见 [music.json](music.json)；没有将原讲者的声音或已生成音轨当作交付素材。
