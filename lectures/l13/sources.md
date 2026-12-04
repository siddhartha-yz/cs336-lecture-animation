# 资料来源与事实核对 · L13（训练数据从哪来：一个网页怎样走进语言模型）

**原录定顺序，代码核名称、数量和单位。** Percy Liang，Stanford CS336: Language Models from Scratch，Spring 2026，Lecture 13: *Training Data I*。[课堂录像](https://www.youtube.com/watch?v=-qm0ln33G24)；全文 `local/transcripts/l13/cs336-l13-2026.en.txt`（2,133 行），时界 `local/transcripts/l13/-qm0ln33G24.en.vtt`（00:00:04.640–01:21:56.640）。[原话与分段](transcript.md)按整秒覆盖 00:00:04–01:21:56；[双语声稿](narration.json)是精编，不冒充逐字引语。

录像先讲获取权限与版权，再讲公共抓取和语料谱系；收在 The Stack v2、Common Pile 与下一讲预告。**下表 L 均指** `local/transcripts/l13/lecture_13.py`（591 行；[Stanford 课程代码库](https://github.com/stanford-cs336/lectures)）。这份代码先列语料、后列版权，且额外展开中期与后训练；镜 1.4–1.6 明示取自随课代码。第十四讲开头的承接单独查 `local/transcripts/l14/cs336-l14-2026.en.txt` 00:00:48–00:01:12 及 `local/transcripts/l14/lecture_14.py` L18–30。下面的链接是原作与历史案例的索引，数字对应所列版本或当时的口述。

## 591 行代码怎样对应七幕

| 代码行 | 可查的对象与用途 | 对应位置 |
|---|---|---|
| L1–42 | 引用入口、语料清单、版权、中期与后训练、在线服务到处理后文本 | 全片；L12–35 是程序调用次序 |
| L45–78；81–102 | Llama 3 披露、长尾人工清理、基座与指令模型、OLMo 2 / Dolmino / Tulu；在线服务、快照、处理文本、集合的区别 | 1.1–1.8；7.12 |
| L105–145 | BERT 的文档、Smashwords / BookCorpus、Wikipedia 编辑政策与转储 | 3.7–3.8、4.1–4.2 |
| L148–156；159–188 | WebText 与 OpenWebText；Common Crawl 历史、种子队列、礼貌与重访、WARC / WET 和抽取器 | 3.1–3.6、4.3–4.4 |
| L191–204；207–234 | CCNet 的规范化、语言与百科五元模型；T5 / C4 规则、规模、专利来源、按 Reddit 链接复取 | 4.5–4.11 |
| L237–248 | GPT-3 的五组材料、质量分类器、模糊去重 | 4.12；570 GB 的分母见下表 |
| L251–269；272–294 | The Pile 的 22 个来源；Enron、PG-19、Books3、影子图书馆 | 1.12、5.1–5.3 |
| L297–306；309–329 | Stack Exchange 问答、得票和 XML；GitHub 文件、事件流；初版 The Stack 的采集漏斗 | 3.9–3.10、5.4、7.1–7.2 |
| L332–349 | MassiveText 的组成、MassiveWeb 规则与 SafeSearch、库存与训练用量 | 5.5–5.6 |
| L352–366 | 初代 LLaMA 七类语料、Wikipedia 的被引页面、RedPajama v1、SlimPajama、RedPajama v2 | 5.7–5.9；v2 不是重做 LLaMA 的那一版 |
| L369–385 | RefinedWeb 的提取器、五元组去近重、公开部分；FineWeb 的快照、英语门槛与隐私处理 | 5.10–5.11 |
| L388–402 | Dolma 的 Reddit、PeS2o、C4 等来源；语种、质量、有害内容、布隆过滤器各司其职 | 5.12、7.9 |
| L404–421 | DCLM-pool、DCLM-Baseline；两类样本的具体来源、数量与下游比较 | 6.1–6.7 |
| L424–440 | Nemotron-CC 的提取、分类器组合、低分改写、高分造任务、总集与子集；Llama 3 / Qwen 3 的训练读入量 | 6.8–6.12 |
| L443–470；472–484；485–516 | 固定表达、许可、四因素、Google Books、市场影响、网站条款与延伸文献 | 2.1–2.12；Bartz、Kadrey 的裁判细节据录像 |
| L519–531；534–546 | LongLoRA 长文本；Super-NaturalInstructions、Flan 的任务转提示 | 1.4–1.5，补充录像 00:02:19–00:04:27 的阶段概览 |
| L549–576；578–587；590–591 | Alpaca、Vicuna / ShareGPT、Baize、WizardLM、MAmmoTH2、OpenHermes；Llama 2 chat 与 Llama-Nemotron 指令来源；程序入口 | 1.6、6.5。未展开的项目列在下方，片尾保留原录交接 |

## 原始文献与数据索引

### 为什么能看到某些页面，又看不到另一些

- Dubey 等（2024），[The Llama 3 Herd of Models](https://arxiv.org/abs/2407.21783)：开放权重、架构与训练说明不等于公布逐项数据清单。OLMo Team，[2 OLMo 2 Furious](https://arxiv.org/abs/2501.00656)；Ai2 的 [OLMo 2 预训练混合物](https://huggingface.co/datasets/allenai/olmo-mix-1124)、[Dolmino 中期训练混合物](https://huggingface.co/datasets/allenai/dolmino-mix-1124)；Lambert 等（2024），[TÜLU 3: Pushing Frontiers in Open Language Model Post-Training](https://arxiv.org/abs/2411.15124)。这是可沿数据逐阶段追踪的对照。
- Longpre 等（2024），[Consent in Crisis: The Rapid Decline of the AI Data Commons](https://arxiv.org/abs/2407.14933)：已进入语料的网站也会改变抓取政策与书面条款。Common Crawl 的[项目说明](https://commoncrawl.org/)、[2018 年种子与抓取公告](https://commoncrawl.org/blog/march-2018-crawl-archive-now-available)、[2025 年 4 月快照公告](https://commoncrawl.org/blog/april-2025-crawl-archive-now-available)是 L159–183 的历史参照。原始 HTTP 响应在 WARC；派生的 WET 是文本，WAT 是元数据。
- [Wikimedia 转储](https://dumps.wikimedia.org/enwiki/)、[显著性](https://en.wikipedia.org/wiki/Wikipedia:Notability)、[内容范围](https://en.wikipedia.org/wiki/Wikipedia:What_Wikipedia_is_not)；Carlini 等，[Poisoning Web-Scale Training Datasets is Practical](https://arxiv.org/abs/2302.10149)：归档版本与后来修订的在线版可不一致。片中关注质量复核，不展示破坏流程。
- [GH Archive](https://www.gharchive.org/) 归档公共 GitHub 事件，[Software Heritage](https://www.softwareheritage.org/) 归档软件源代码；[arXiv 批量数据访问](https://info.arxiv.org/help/bulk_data/index.html)与[arXiv 许可说明](https://info.arxiv.org/help/license/index.html)区分元数据、PDF、可用的 LaTeX 源与文章权利。HTML 转文本工具：[Trafilatura](https://trafilatura.readthedocs.io/) 与 [Resiliparse](https://resiliparse.chatnoir.eu/)。

### 第一批配方：文档、外链、语言模型和明文规则

- Devlin 等（2018 预印本，2019 会议），[BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding](https://arxiv.org/abs/1810.04805)，§3.1；Zhu 等（2015），[Aligning Books and Movies: Towards Story-like Visual Explanations by Watching Movies and Reading Books](https://arxiv.org/abs/1506.06724)，BookCorpus 原作；[Smashwords](https://www.smashwords.com/) 是自出版平台。对照 Chelba 等（2013），[One Billion Word Benchmark](https://arxiv.org/abs/1312.3005)：独立句子与连续文档提供不同上下文。
- Radford 等（2019），[Language Models are Unsupervised Multitask Learners](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf)，§2.1 WebText；Gokaslan、Cohen（2019），[OpenWebText Corpus](https://skylion007.github.io/OpenWebTextCorpus/)。外链对应帖子上的得票；抓回的是被链页面，不是 Reddit 评论。
- Wenzek 等（2019），[CCNet: Extracting High Quality Monolingual Datasets from Web Crawl Data](https://arxiv.org/abs/1911.00359)：段落去重、fastText 语种识别、用在目标语种 Wikipedia 上训练的 KenLM 五元模型给网页评分；CCNet 既是工具名也是语料名。
- Raffel 等（2019/2020），[Exploring the Limits of Transfer Learning with a Unified Text-to-Text Transformer](https://arxiv.org/abs/1910.10683)，§2.2 *Colossal Clean Crawled Corpus* 与 WebText-like 对照。Dodge 等（2021），[Documenting Large Webtext Corpora: A Case Study on the Colossal Clean Crawled Corpus](https://arxiv.org/abs/2104.08758)：检查实际文本、域名与排除项。课上比较的是已发布的数据，不只是重新运行代码。
- Brown 等（2020），[Language Models are Few-Shot Learners](https://arxiv.org/abs/2005.14165)，§2.2、表 2：Common Crawl（过滤后）、WebText2、Books1、Books2、Wikipedia；训练采样各有权重。Books1 和 Books2 没有公开书目，不能仅凭编号认定与 Books3 同源。

### 哪些集合继承了哪些材料

- Gao 等（2020/2021），[The Pile: An 800GB Dataset of Diverse Text for Language Modeling](https://arxiv.org/abs/2101.00027)。[PubMed Central](https://pmc.ncbi.nlm.nih.gov/)（论文全文档案）、[Enron Email Dataset](https://www.cs.cmu.edu/~enron/)（调查后公开的邮件）、[Project Gutenberg](https://www.gutenberg.org/) 与 [PG-19](https://github.com/google-deepmind/pg19)（既有馆藏的长文集合，按原书出版年份而非电子版入库年份筛选）。Presser（2020）的 Books3 溯及 Bibliotik；L281–285 及 The Pile 的 Books3 条目记载其来源和后续下架，不提供副本。
- Stack Exchange 的[站点目录](https://stackexchange.com/sites)、[匿名 XML 导出](https://archive.org/details/stackexchange)与[课堂代码 L301 所引英语用法问题](https://ell.stackexchange.com/questions/351826/is-he-not-the-carpenters-son-v-s-is-not-he-the-carpenters-son)：答案得票是可用元数据。镜 5.4 只用题名中的短句，不生成一段冒充用户的回答。
- Rae 等（2021），[Scaling Language Models: Methods, Analysis & Insights from Training Gopher](https://arxiv.org/abs/2112.11446)：MassiveText 是混合物，MassiveWeb 是其中的网页部分。手写质量规则、查重与 SafeSearch 的筛查对象不同。
- Touvron 等（2023），[LLaMA: Open and Efficient Foundation Language Models](https://arxiv.org/abs/2302.13971)，摘要及 §2.1。Together，[RedPajama-Data-1T（v1）](https://huggingface.co/datasets/togethercomputer/RedPajama-Data-1T)；Cerebras，[SlimPajama](https://www.cerebras.ai/blog/slimpajama-a-627b-token-cleaned-and-deduplicated-version-of-redpajama)；[RedPajama-Data 项目](https://github.com/togethercomputer/RedPajama-Data)另列 v2。可公开取得、可按说明重做、作品属于公有领域，是三种不同的判断。
- Penedo 等（2023），[The RefinedWeb Dataset for Falcon LLM](https://arxiv.org/abs/2306.01116)，[发布子集](https://huggingface.co/datasets/tiiuae/falcon-refinedweb)：WARC 提取正文、规则与模糊去重。Penedo 等（2024），[The FineWeb Datasets: Decanting the Web for the Finest Text Data at Scale](https://arxiv.org/abs/2406.17557)，[FineWeb](https://huggingface.co/datasets/HuggingFaceFW/fineweb) 与 [FineWeb-Edu](https://huggingface.co/datasets/HuggingFaceFW/fineweb-edu)；后者是加了教育价值筛选的子集。
- Soldaini 等（2024），[Dolma: An Open Corpus of Three Trillion Tokens for Language Model Pretraining Research](https://arxiv.org/abs/2402.00159)。来源包括 Pushshift 的 Reddit 提交和评论、Semantic Scholar 衍生的 PeS2o、The Stack、C4、Project Gutenberg，以及 Wikipedia / Wikibooks。Dolma 不等于 OLMo 2 中期训练的 Dolmino。
- Li 等（2024），[DataComp-LM: In Search of the Next Generation of Training Sets for Language Models](https://arxiv.org/abs/2406.11794)，[DCLM-Baseline 语料](https://huggingface.co/datasets/mlfoundations/dclm-baseline-1.0)。正例：[OpenHermes 2.5](https://huggingface.co/datasets/teknium/OpenHermes-2.5) 与 [ELI5 问答](https://www.reddit.com/r/explainlikeimfive/)；负类来自 RefinedWeb。正负号是分类器的对照，不是对每一页质量的人工判决。
- NVIDIA（2024），[Nemotron-CC: Transforming Common Crawl into a Refined Long-Horizon Pretraining Dataset](https://arxiv.org/abs/2412.02595)。与 FineWeb-Edu、DCLM 的筛选力度作比较；以教育价值教师打分蒸馏一条分类器，同 DCLM 组合，再对原页改述或据其生成任务。对照 [Llama 3](https://arxiv.org/abs/2407.21783) 与 [Qwen3 Technical Report](https://arxiv.org/abs/2505.09388) 时使用的是训练读入量。
- Kocetkov 等（2022），[The Stack: 3 TB of Permissively Licensed Source Code](https://arxiv.org/abs/2211.15533)。Lozhkov 等（2024），[StarCoder 2 and The Stack v2: The Next Generation](https://arxiv.org/abs/2402.19173)：软件归档、开发事件与中间表示。Common Pile 团队（2025），*The Common Pile v0.1: An 8TB Dataset of Public Domain and Openly Licensed Text*；[项目数据、来源分集与模型](https://huggingface.co/common-pile)。这是片尾的 8 TB 集合，不是前面的 The Pile。

### 版权、授权与课堂讨论的案件

- 历史起点：英国《安妮法令》（1709/1710 的历年称呼可见同一法令）；美国 *Copyright Act of 1976*。参见美国法典第 17 编[第 102 条：保护对象](https://www.law.cornell.edu/uscode/text/17/102)、[第 107 条：合理使用](https://www.law.cornell.edu/uscode/text/17/107)、[第 302 条：特定作品的期限](https://www.law.cornell.edu/uscode/text/17/302)及[第 411 条：登记与诉讼](https://www.law.cornell.edu/uscode/text/17/411)。电话号码簿的法律背景是 *Feist Publications v. Rural Telephone Service*, 499 U.S. 340 (1991)；录课用了这个例子，没有念案名。
- [Creative Commons 许可条款](https://creativecommons.org/share-your-work/cclicenses/)：有条件地授权使用与权利到期要分开。L480–483 给出 [Google / Reddit](https://www.reuters.com/technology/reddit-ai-content-licensing-deal-with-google-sources-say-2024-02-22/)、[OpenAI / Shutterstock](https://investor.shutterstock.com/news-releases/news-release-details/shutterstock-expands-partnership-openai-signs-new-six-year)、[OpenAI / Stack Overflow](https://stackoverflow.co/company/press/archive/openai-partnership) 的协议例子。作品许可与平台提供的获取方式各有适用范围。
- **Authors Guild v. Google, Inc.**, 804 F.3d 202 (2d Cir. 2015)。Google Books 全文索引与面向读者的有限片段展示；2005 年起诉，2013 年地区法院作出裁判、2015 年上诉判决，2016 年最高法院拒绝受理复审。L495 的年份速记不能代替这条案件时间线。录课 00:23:40–00:24:30 的重点是检索能否替代读书。
- **The New York Times Co. v. Microsoft Corp. et al.**, No. 1:23-cv-11195（S.D.N.Y.，2023 年起诉，包括 OpenAI）。原录 00:27:35–00:27:56：报社主张提示能诱出与报道高度接近的文字；这是诉状中的主张，讲者描述的是录课时的程序状态。
- **Bartz v. Anthropic PBC**, No. 3:24-cv-05417（N.D. Cal.，2025 年 6 月 23 日裁定）；**Kadrey v. Meta Platforms, Inc.**, No. 3:23-cv-03417（N.D. Cal.，2025 年 6 月 25 日裁定）。可用案号定位[美国联邦法院卷宗](https://pcl.uscourts.gov/)。Bartz 分开考察训练用途、购书转换载体和盗版副本入库；后来的和解额与法院就训练用途的认定是两件事。Kadrey 就当案原告提出的主张和证据作出裁判，讲者把另涉传播的争议单独提出。课堂没有给出适用于一切模型的免责结论。
- 延伸阅读来自 L512–516：[CS324: Legality](https://stanford-cs324.github.io/winter2022/lectures/legality/)；Lemley 与 Casey，[Fair Learning](https://texaslawreview.org/fair-learning/)；Henderson 等，[Foundation Models and Fair Use](https://arxiv.org/abs/2303.15715)；[The Files are in the Computer（arXiv:2404.12590）](https://arxiv.org/abs/2404.12590)。四项权衡须联系具体作品、用途、取用的数量及实质、市场影响；训练集与输出文本的重复率只回答其中很窄的问题。

### 中期、任务与对话：代码中的实物例子

- Chen 等（2023），[LongLoRA: Efficient Fine-tuning of Long-Context Large Language Models](https://arxiv.org/abs/2309.12307)。L519–531 的问题是给整本书做问答；普通全注意力计算随长度平方增长，故可在后面用长文做适配。例子为 Llama 2 7B 从 4K 到 100K 词元、移位稀疏注意力、位置插值；PG-19 供书，Proof-Pile 供数学长文。
- Wang 等（2022），[Super-NaturalInstructions: Generalization via Declarative Instructions on 1600+ NLP Tasks](https://arxiv.org/abs/2204.07705)：社区从已有任务制作带说明的提示。Longpre 等（2023），[The Flan Collection: Designing Data and Methods for Effective Instruction Tuning](https://arxiv.org/abs/2301.13688)：Flan 2022 汇集 1.8K+ 项任务，含零样本、少样本与推理过程版本。任务数不是提示条数。
- Taori 等（2023），[Stanford Alpaca](https://crfm.stanford.edu/2023/03/13/alpaca.html)；Wang 等（2022），[Self-Instruct](https://arxiv.org/abs/2212.10560)。Alpaca 用 text-davinci-003 产生约 52K 条指令样本，微调 LLaMA 7B。Chiang 等（2023），[Vicuna 项目原文](https://lmsys.org/blog/2023-03-30-vicuna/)；[ShareGPT](https://sharegpt.com/) 是用户主动分享原对话的来源，Vicuna 初版约 70K 段对话。**52K 条指令和 70K 段对话不是同一个单位。**
- Xu 等（2023），[Baize](https://arxiv.org/abs/2304.01196)（111.5K 条自对话样本，Quora / Stack Overflow 提问为种子）；Xu 等（2023），[WizardLM](https://arxiv.org/abs/2304.12244)（Evol-Instruct 改变指令难度与广度）；Yue 等（2024），[MAmmoTH2](https://arxiv.org/abs/2405.03548)（WebInstruct：10M 条网页指令，先筛选再抽取）；[OpenHermes 2.5](https://huggingface.co/datasets/teknium/OpenHermes-2.5) 汇集多份指令数据，又被 DCLM 取作正例。分别见 L559–576。
- Touvron 等（2023），[Llama 2: Open Foundation and Fine-Tuned Chat Models](https://arxiv.org/abs/2307.09288)，L578–581 的 **27,540** 条是供应商人工标注的高质量指令样本。Zhao 等（2024），[WildChat: 1M ChatGPT Interaction Logs in the Wild](https://arxiv.org/abs/2405.01470)；[NVIDIA Llama-Nemotron 后训练数据](https://huggingface.co/datasets/nvidia/Llama-Nemotron-Post-Training-Dataset)。L583–587 说明提示可来自 WildChat 或合成后筛选，回答可由 Llama、Mixtral、DeepSeek-R1、Qwen 等重写，也可含推理轨迹。不要将它与做网页预训练处理的 Nemotron-CC 混为一项。

## 逐幕核对：要数什么，自动字幕错在哪里

B = 十亿，T = 万亿；GB / TB 表文本体量，token 表分词后的数量，页面、文档、文件、仓库另计。只在对象和单位都相同的两端求比例。下列原录时间一律为课堂时间，不用于推算镜长。

| 幕 / 原录 | 读数、分母与对应依据 | 转录校正与使用条件 |
|---|---|---|
| 1 · 00:00:04–00:04:27；L45–78、519–587 | 预训练 → 中期 → 后训练。长上下文例 L529 为 **Llama 2 7B / 4K → 100K**。Tulu 3 是后训练配方，Dolmino 是中期混合，不是给所有模型规定三条固定分界 | 原字幕 `paralyze that effort` 按上下文是分摊、并行做人工数据工作；`Olmo` → **OLMo**。原录只在开头概览这些能力，LongLoRA 等的精确值来自代码 |
| 1 · 00:04:27–00:14:20 | Discord 等应用、登录、robots.txt、限速与服务条款是不同边界；研究图的变化约在 **2023 年中**。讲者在图的一部分读到接近 **50%**，不外推为全网一半禁止抓取 | `Shane Lampray` → **Shayne Longpre**，`Consent Consent in Crisis` → **Consent in Crisis**；`a capture` 随后讲的是人机验证 CAPTCHA。某站负载的口述未指明站名，不配给另一家被提到的网站 |
| 2 · 00:14:20–00:21:12；L443–484 | **1976** 年法案；门槛是固定下来的独创表达。L463 的 **65 美元**是讲者列举的登记费用，不是取得版权的开价。录课/L464 的 **75 年**不能当作美国所有作品统一的保护期限 | `trade trademarks and secrets` 随即更正为 **trademarks and trade secrets**。寿命、创作或发表年代、作品类别会改变期限；镜 2.4 只表现保护期届满与公有领域的关系 |
| 2 · 00:21:12–00:27:35；L485–510 | §107 **四项**：使用目的和性质、原作性质、取用的数量与实质、对原作潜在市场或价值的影响。Google Books 展示的是片段，不是全文读本；角色或情节的借用也未必逐字相同 | `four fair use` 为口头停顿；不能做“四中三即通过”的表决器。索引端取用的量与用户可读的量分开，另查平台条款 |
| 2 · 00:27:35–00:32:17 | 《纽约时报》**2023** 年起诉；Anthropic 和解按课上读数 **15 亿美元、约每本 3000 美元**；Meta 的训练裁判与涉传播争议另列。听众关于许可证变化的讨论区分既有材料和新增材料 | `cop- pirating` 处讲者在区分取得与训练两种行为。近似逐字输出是诉方证据主张，和解额不是训练费率；案件状态按录课时表述 |
| 3 · 00:32:17–00:35:00；L159–179 | 非营利组织 **2007** 年创立；代码历史范围 2008–2025 约 **100** 轮，2016 年一轮约 **100 台机器、10–12 天**。原录先举一轮 **3–5B** 页，后举单份约 **2B 页 / 372 TB**；是不同描述，快照互有重叠 | 累计 **300B** 页面是讲者转述网站且当场质疑的量；他提到搜索索引至少 **100 PB** 也是另一种对象。二者均不当独立 URL 总数或全网文本分母 |
| 3 · 00:35:00–00:39:50；L181–188、127–145 | **WARC** 的 response 记录存 HTTP 响应（例如 HTML）；**WET** 存有损抽出的文本；**WAT** 存元数据。Wikipedia：代码的 **2024 年 62M 条 / 329 种语言版本**与课堂当时的**约 67M 条**各带日期。转储以数周为间隔 | 转录在转换段写 `WAT`，这里实际比较 **WET 文本与自行从 WARC 抽取的文本**；`Brazilia Parser` → **Resiliparse**；`Data Comp at WLM` → **DataComp-LM**。没有精确准确率就不画差值 |
| 3 · 00:39:50–00:45:07；L309–326 | **GH Archive 按小时记录公开事件**；代码 L314 的 **至少 28M 个公开仓库**明指 2018 年，不同于所有仓库数。arXiv **1991** 年起步，录课约 **3M** 投稿；元数据、PDF、可选 LaTeX 源分开 | 字幕的 `archive` 在预印本语境是 **arXiv**，不是 GH Archive；`fear it` 出现在听众问版权处，按上下文是 **fair use**。能批量取得论文不代表一份许可覆盖所有全文 |
| 4 · 00:45:07–00:46:50；L105–124 | Smashwords：**2008** 创办，代码 2024 年 **150K 作者 / 500K 图书**；BookCorpus 取**标价为零**的自出版作品。L123 课堂简写 **7K 本 / 985M 词**；Zhu 等原始统计为 **11,038 本 / 984,846,357 词**，BERT §3.1 将其使用的书籍语料记作 **800M 词** | 书的样本范围并未由录课统一。目录书数、原始书库和 BERT 用量各标其名；不要把代码的 7K 当作 Zhu 原表书数，也不要把 word 改写成 token。BERT 预印本年份 **2018**，会议为 2019 |
| 4 · 00:46:50–00:49:31；L148–156、191–204 | WebText：**≥3 karma → 外链 → 约 8M 文档 / 40 GB**；OpenWebText 是复做。CCNet 按规范化段落去重、fastText 识别语种、Wikipedia 上的 **KenLM 5-gram** 衡量文本相似性 | 录课字幕的 `greater than three`、`a million pages` 以代码 L150–151 与 GPT-2 §2.1 校正为**至少 3、约 800 万**。投票投给 Reddit 帖子；进入模型的是站外目标文本 |
| 4 · 00:49:31–00:52:42；L207–234 | C4：**2019-04 单次快照 1.4T → 156B 词元 / 806 GB**；同词元数粗算保留约 **11%**。按代码 L219–220，行须有句末标点、**≥5 词/行、≥3 句/页**；T5 §2.2 原文却为 **≥3 词/行、≥5 句/页**，镜 4.8 分别署名。语言识别门槛 **0.99** | 录课口述 `more than five words` 不作严格边界，约 `800 gigabytes` 取 L225 的 **806 GB**。另一次按外链查找用 **12** 份快照得到 **17 GB**，不能和单快照产出合并，也不能用 17/40 当全网覆盖率。代码 L208 的 `Collosal` → **Colossal** |
| 4 · 00:52:42–00:54:05；L237–248 | GPT-3 §2.2：过滤后网页约 **570 GB / 400B 词元**；表 2 的 Common Crawl 行 **410B**。另四行 **19B、12B、55B、3B**，五行相加约 **499B**；实际训练读入 **300B**。代码 L244 只写“Result”，声稿明确约 400B 是抓取部分 | `web text` 在配方中是扩充的 **WebText2**；两套图书叫 **Books1、Books2**。不把压缩文本的字节数当未压缩存储率，也不把五行库存之和当作实际用量 |
| 5 · 00:54:05–00:58:05；L251–306 | The Pile **22** 个来源；课程记 **825 GB / 约 275B 词元**（论文用 **GiB** 报体积，不拿两单位作精确等式）。PubMed Central 约 **5M** 篇；Enron 约 **500K 封 / 150 位用户**。Gutenberg **1971** 创办，代码记 2025 年约 **75K 本**；PG-19 在原录与 L278 中简写为 **2019 年以前**；项目说明的选书条件实际是**原书出版于 1919 年之前**，镜 5.3 据此区分年份 | `Bibliotek` → **Bibliotik**；Books3 口述约 `200K`，L283 为 **196K 本**。这些数不是 BERT 的书量。Stack Exchange 的 Q&A、投票与其他元数据随 XML 提供 |
| 5 · 00:58:05–01:01:53；L332–366 | Gopher：**10.5 TB** 是 MassiveText 库；模型训练 **300B 词元**，课程折作可用词元的**约 12%**；例规为 **≥80% 的词含字母字符**。初代 LLaMA：**20** 种语言的 Wikipedia、Stack Exchange 最大的 **28** 个站；录课及 L361 报 **1.2T** | Gopher 网页部分是 **MassiveWeb**。LLaMA 口称 2022，预印本是 **2023**；论文 §2.1 报其分词后的混合语料约 **1.4T**，不与课堂 1.2T 混作同一精确数。`Red Pajama` → **RedPajama**；v1 复做配方，SlimPajama 是去重后 **627B** 子集；v2 则是 **84** 次快照、约 **30T**，并非 v1 的这部分 |
| 5 · 01:01:53–01:04:37；L369–402 | RefinedWeb：WARC → Trafilatura，Gopher 规则，**5-gram MinHash**；**5T** 中发布约 **600B**。FineWeb：**95** 次抓取、**p(en)>0.65**、去近重与匿名化 → **15T**。Dolma：Pushshift **2005–2023** 提交与评论分别保留；PeS2o 源自 Semantic Scholar，L393 记 **40M** 篇；**3T** 是全混合物 | `fine-web` → **FineWeb**；`PI removal` → **PII 处理**（电子邮箱与公网 IP）。Dolma 有害内容筛查用规则和 Jigsaw 分类器，网页质量用 Gopher / C4 规则，不能从一次模型调用推出质量筛选也用了模型 |
| 6 · 01:04:37–01:07:25；L404–421 | DCLM-pool **240T** → DCLM-Baseline **3.8T**；**200K 正例合计**取自 OpenHermes 2.5 与 ELI5，**200K 负例**来自 RefinedWeb。图上口述保留 **1.4%**；用两组取整的词元数算 **3.8 ÷ 240 × 100 ≈ 1.58%** | `DCLAM` / `DCL M` → **DCLM**，`Open or Hermes` → **OpenHermes**，`Eli5` → **ELI5**，`fast class classifier` → **fastText classifier**。图上读数与词元总量的比值分别保留，未给分母细节不强行归一 |
| 6 · 01:07:25–01:11:00；L424–440 | Nemotron-CC：L426 所说 **去掉约 90%** 是对前述激进筛选的概括，不是 240T→3.8T 的同分母计算。jusText 侧重提取量；**Nemotron-340B-Instruct** 的教育打分蒸馏为快速模型，与 DCLM 分类器组合。**6.3T 总量中含 1.1T 高质量子集** | `Nematron` → **Nemotron-CC**，`Gwen 3` → **Qwen 3**；口述约 6T 依 L438 细化。Llama 3 **15T**、Qwen 3 **36T** 指训练读入，读两轮可以计两遍；不据此反推独立文档量 |
| 7 · 01:11:00–01:14:44；L320–329、The Stack v2 论文 | 初版按 **2015–2022** 仓库名，克隆 **137M 仓库**，**51B 文件 / 5B 不同文件**；宽松许可、MinHash 与 Jaccard 近重处理后约 **3.1 TB**。v2 的事件、二进制和机器人筛查、Nim 与 **LLVM IR** 配对、PR 上下文选取见原录 | `137 new repos` → **137 million repositories**；口述约 **3 TB**，L329 为 **3.1 TB**。51B 与 5B 是文件数而非字节，两者之差不能直接推算节约了几 TB |
| 7 · 01:14:44–01:21:56；L37–42、Common Pile 原作及 L14 开头 | Common Pile 约 **8 TB**，只纳入公有领域和开放许可材料。外层集合授权、个别作品权利、模型权重许可分别考察；此项目放弃合成文本。基准比较只陈述相对早期模型及较强 Qwen 的表现，不造精确成绩 | `Doma` → **Dolma**，比较处 `MBT` 对应 **MPT**；`common pile` 是 **Common Pile** 而非 The Pile。01:21:45 后讲者明确预告 post-training data 和 filtering；**去重**见 L14 开头 00:00:48–00:01:12 与代码 L23–26 |

## 哪些素材可以交给下游

正文以本片原创平面图重排上述事实：同一条引用的两端、WARC 与 WET 的内容边界、DCLM 的同分母尺、The Stack 的文件计数都可据文字和数值重画。单页、PR、邮件与对话只用已指明的公开字段、短题名或课程代码行；不用私人对话、原书段落、站点截图、标识图或未披露样本作填充。

- **镜 18 / Act 2.6**：只重排 17 U.S.C. §107 两项法条中的短语，角标 `17 U.S.C. § 107`。法条的四因素落在黑底上的不同观察位置；没有移用现成图版。
- **镜 56 / Act 5.8**：初代 LLaMA 摘要短语 “using publicly available datasets exclusively”，角标 `Touvron et al., 2023`。它与 Books3 的上游并置，说明论文中 “publicly available” 的含义，不转载论文截图或书库。两张暖纸之间相隔 37 个完整镜头。
- 学术短引逐项署名，原视频、论文与各语料中作品的权利仍归相应权利人，合集页面的许可不能替代逐作品授权。配音采用本片英文精编稿供 Orus 送读，配乐为四段纯器乐 Lyria 委托词；[music.json](music.json) 中是拟交付路径，本包不含可播放音轨、母片或原课音视频。
