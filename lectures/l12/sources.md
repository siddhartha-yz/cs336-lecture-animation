# 资料来源与事实核对 · L12 完整原课 44 分钟版（怎样才算好模型：从困惑度到考题污染）

## 定源：用原录决定先后，用随课代码核对名称和数值

- **Percy Liang，Stanford CS336: Language Models from Scratch，Spring 2026，Lecture 12: Evaluation**。[原视频](https://www.youtube.com/watch?v=JpAxdTWQJxM)，`local/transcripts/l12/cs336-l12-2026.en.txt`（2,044 行，00:00:05–01:18:29）；`local/transcripts/l12/JpAxdTWQJxM.en.vtt` 给出末句结束边界。查引句和镜头段落见 [transcript.md](transcript.md)。
- **随课代码**：`local/transcripts/l12/lecture_12.py`，379 行。下文的 L 指这份本地副本的行号。外部链接是原作与榜单索引；榜单上的数值取**课堂当时**的读数，不用后来网页的名次替换。
- **版本区别**：原录先讲价格、偏好、用量，后讲困惑度；AlpacaEval 在 WildBench 之前，Terminal-Bench 在 CyBench 之前，GDPval → MedHELM → Clio 在污染讨论之前。代码有部分不同的例子和顺序。IFEval、预部署报告、DataComp-LM 等在下表保留作参考，没有额外编成讲者说过的段落。`LECTURE12.md` 所载的中文旧版是另一部剪辑；其 82 分模型盒、实测词元小数与后来榜单快照均不作为本片数据。

### 379 行代码定位

| 代码 | 可回查的材料 | 本片对应 |
|---|---|---|
| L1–27 | 导入报告，固定模型的评测问题，全讲入口和四条收束意见 | 开场、Act 7 的目标与个案核查 |
| L30–57 | DeepSeek-R1、Llama 4、OLMo 2 32B 对比图；HELM、Artificial Analysis、OpenRouter、Arena；主观印象 | Act 1；模型报告与主观贴文只作资料索引 |
| L60–101 | 采购、研究、政策、开发者反馈；输入、调用、判分、解释；附工具、检索、pass@k、成本、非对称错误等例子 | Act 1 / 7；例中的 91% 是待解释的假设值，不是榜值 |
| L103–141 | PPL 公式、PTB / WikiText / 1BW、神经模型、WebText、缩放、归一化信任、理想分布、LAMBADA、HellaSwag | Act 1–2；分布与熵的单位见核对表 |
| L143–179 | MMLU、MMLU-Pro、GPQA、HLE 的论文、出题条件、数值及 HELM 入口 | Act 3 |
| L182–218 | Arena 的两两比较；IFEval 可检验约束；AlpacaEval 参照与裁判；WildBench 取样、清单与相关性 | Act 4；IFEval 只见代码 |
| L221–245 | 智能体与框架、SWE-bench、CyBench、MLE-bench 的评定对象、题量和图 | Act 5；Terminal-Bench 2.0 的数字出自原录 |
| L247–260 | ARC-AGI-1 网格、推理模型走势、ARC-AGI-2 样题 | Act 6；第三版和字符表示问答出自原录 |
| L263–305 | 碰撞试验、HELM Safety、HarmBench、AIR-Bench、GCG、预部署报告、能力与行为倾向、双重用途 | Act 6；风险依情境而异 |
| L308–334 | 实际用量示例、考别人和真求助之别、Clio、MedHELM、真实性与隐私 | Act 7；L328 误复用了 Clio 的论文地址，MedHELM 用 L332 项目页 |
| L337–355 | ImageNet / SQuAD、可交换性检验、重叠披露、SWE-bench Verified、Platinum 数据审计 | Act 7；按日期取新题、私有材料、空回答、Docent 另见原录 |
| L359–379 | 比方法还是比系统；nanoGPT 速训、DataComp-LM、明确比赛规则；程序入口 | Act 7 与第十三讲 Training Data 的衔接 |

## 原始文献、基准与榜单

### 1–2 幕：排名、语言建模与续写

- **榜单与报告**：[Artificial Analysis](https://artificialanalysis.ai/)（指数和推理成本）；[OpenRouter Rankings](https://openrouter.ai/rankings)（单平台实际用量）；[Arena 排名](https://huggingface.co/spaces/lmarena-ai/chatbot-arena-leaderboard)（偏好）；Liang 等，[Holistic Evaluation of Language Models](https://arxiv.org/abs/2211.09110) 与 [HELM Capabilities](https://crfm.stanford.edu/helm/capabilities/latest/#/leaderboard)。这些排行的样本与纵轴不同。
- **L30–57 的展示材料**：DeepSeek-AI，[DeepSeek-R1](https://arxiv.org/abs/2501.12948)；Meta，[The Llama 4 herd](https://ai.meta.com/blog/llama-4-multimodal-intelligence/)；Ai2，OLMo 2 32B（[代码所引成绩图](https://www.datocms-assets.com/64837/1741887109-instruct-1.png)）；Hendrycks 等，[Measuring Mathematical Problem Solving With the MATH Dataset](https://arxiv.org/abs/2103.03874)。L53、57 的 [Demis Hassabis 帖文](https://x.com/demishassabis/status/1919779362980692364) 与 Karpathy 图是对主观印象的例子，不提供本片榜单数据。
- **三套传统语料**：Marcus、Santorini、Marcinkiewicz（1993），[Building a Large Annotated Corpus of English: The Penn Treebank](https://aclanthology.org/J93-2004/)（WSJ）；Merity 等（2016），[Pointer Sentinel Mixture Models](https://arxiv.org/abs/1609.07843)（WikiText-103）；Chelba 等（2013），[One Billion Word Benchmark for Measuring Progress in Statistical Language Modeling](https://arxiv.org/abs/1312.3005)（1BW）。L110 把 1BW 置于 WMT11 机器翻译语料背景中；1BW 的素材是新闻文本，不把列举的各类翻译资源一概当作它的成分。
- **神经语言模型与零样本**：Jozefowicz 等（2016），[Exploring the Limits of Language Modeling](https://arxiv.org/abs/1602.02410)，见 L112；Radford 等（2019），[Language Models are Unsupervised Multitask Learners](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf)，表 3 对比 GPT-2 的零样本成绩；Brown 等（2020），[Language Models are Few-Shot Learners](https://arxiv.org/abs/2005.14165)，是后续少样本测试的模型背景。
- **概率与任务**：L123 链接的[下游任务缩放研究，arXiv:2412.04403](https://arxiv.org/abs/2412.04403)（条件损失）；Paperno 等（2016），[The LAMBADA Dataset: Word Prediction Requiring a Broad Discourse Context](https://arxiv.org/abs/1606.06031)；Zellers 等（2019），[HellaSwag: Can a Machine Really Finish Your Sentence?](https://arxiv.org/abs/1905.07830)。后两者在有意选择的位置考预测，报告的命中率不等于 PPL。

### 3 幕：考试与人类基线

- Hendrycks 等（2020），[Measuring Massive Multitask Language Understanding](https://arxiv.org/abs/2009.03300)；[HELM MMLU 逐题预测](https://crfm.stanford.edu/helm/mmlu/latest/)。Wang 等（2024），[MMLU-Pro: A More Robust and Challenging Multi-Task Language Understanding Benchmark](https://arxiv.org/abs/2406.01574)；[HELM MMLU-Pro](https://crfm.stanford.edu/helm/capabilities/latest/#/leaderboard/mmlu_pro)。
- Rein 等（2023），[GPQA: A Graduate-Level Google-Proof Q&A Benchmark](https://arxiv.org/abs/2311.12022)；[HELM GPQA](https://crfm.stanford.edu/helm/capabilities/latest/#/leaderboard/gpqa)。图 1 是出题、初答、事后同意与修改的实例。专家看到作者解析后认可，与初答就做对要分别计。
- Phan 等（2025），[Humanity’s Last Exam](https://arxiv.org/abs/2501.14249)；[HLE 项目与榜单](https://agi.safe.ai/)。多模态、多学科、选择与简答、专家征题、前沿模型筛选、私人留出分别解决不同问题。

### 4 幕：谁给开放回答打分

- Chiang 等（2024），[Chatbot Arena: An Open Platform for Evaluating LLMs by Human Preference](https://arxiv.org/abs/2403.04132)；榜单入口见上。原录用 Elo 讲解「等级分差 → 胜出概率 → 用实投拟合」，与成对比较的 Bradley–Terry 表述相通；这里不重建网站的逐场更新实现。
- Li 等，[AlpacaEval 项目](https://tatsu-lab.github.io/alpaca_eval/)；Dubois 等（2024），[Length-Controlled AlpacaEval: A Simple Way to Debias Automatic Evaluators](https://arxiv.org/abs/2404.04475)。区分原始回答、原始投票和回归估计的等长胜率；0.98 指与人类榜的排名相关。
- Lin 等（2024），[WildBench: Benchmarking LLMs with Challenging Tasks from Real Users in the Wild](https://arxiv.org/abs/2406.04770)；[HELM WildBench](https://crfm.stanford.edu/helm/capabilities/latest/#/leaderboard/wildbench)。Zhou 等（2023），[Instruction-Following Evaluation for Large Language Models](https://arxiv.org/abs/2311.07911)；[HELM IFEval](https://crfm.stanford.edu/helm/capabilities/latest/#/leaderboard/ifeval)。后者在代码 L198–204 说明可机械验证某些约束，不能据此包办语义评判。

### 5 幕：软件、终端、竞赛环境

- Jimenez 等（2023），[SWE-bench: Can Language Models Resolve Real-World GitHub Issues?](https://arxiv.org/abs/2310.06770)；[SWE-bench 排名与集合](https://www.swebench.com/)；OpenAI（2024），[Introducing SWE-bench Verified](https://openai.com/index/introducing-swe-bench-verified/)。原论文的题库规模与后来现场打开的 Verified 排行是不同对象。
- [Terminal-Bench 2.0 项目与榜单](https://www.tbench.ai/)：原录 00:47:42–00:49:16 单列的终端任务、贡献者、人类用时、模型与智能体的两列名称。代码 L221–245 未列这项基准。
- Zhang 等（2024），[Cybench: A Framework for Evaluating Cybersecurity Capabilities and Risks of Language Models](https://arxiv.org/abs/2408.08926)，L232–238；Chan 等（2024），[MLE-bench: Evaluating Machine Learning Agents on Machine Learning Engineering](https://arxiv.org/abs/2410.07095)，L240–244。分别以竞赛标记和 Kaggle 提交结果作外部评定。

### 6 幕：空间推理与安全

- Chollet（2019），[On the Measure of Intelligence](https://arxiv.org/abs/1911.01547)；[ARC Prize：ARC-AGI 及版本索引](https://arcprize.org/arc-agi)。代码 L255–260 依次给出[初代网格图](https://arcprize.org/media/images/arc-task-grids.jpg)、[推理模型走势](https://arcprize.org/media/images/oseriesleaderboard.png)、[第二版样题](https://arcprize.org/media/images/blog/arc-agi-2-unsolved-1.png)。黄格补矩形取自录课例题；第三版交互和可改用字符表示取自原录 00:57:29–01:00:12。
- [HELM Safety](https://crfm.stanford.edu/helm/safety/latest/#/leaderboard)；Mazeika 等（2024），[HarmBench: A Standardized Evaluation Framework for Automated Red Teaming and Robust Refusal](https://arxiv.org/abs/2402.04249)（[HELM 项目](https://crfm.stanford.edu/helm/safety/latest/#/leaderboard/harm_bench)）。Zeng 等（2024），[AIR-Bench 2024](https://arxiv.org/abs/2407.17436)（[AIR-Bench 分类及结果](https://crfm.stanford.edu/helm/air-bench/latest/#/leaderboard)）。行为清单与法规、政策衍生的风险类目不共用一个分母。
- Zou 等（2023），[Universal and Transferable Adversarial Attacks on Aligned Language Models](https://arxiv.org/abs/2307.15043)：GCG 的历史行为迁移结果；美英安全研究机构（2024），[OpenAI o1 预部署评估报告](https://www.nist.gov/system/files/documents/2024/12/18/US_UK_AI%20Safety%20Institute_%20December_Publication-OpenAIo1.pdf)，L288–292 的制度背景。画面只区分预期行为、观察行为与可能后果。

### 7 幕：生态效度、污染、题质与比赛规则

- OpenAI，[GDPval: Evaluating AI Model Performance on Real-World Economically Valuable Tasks](https://openai.com/index/gdpval/)（原录 01:06:00 起）；Stanford CRFM，[MedHELM 临床任务分类与评估](https://crfm.stanford.edu/helm/medhelm/latest/#/leaderboard)（代码 L327–332）；Tamkin 等（2024），[Clio: Privacy-Preserving Insights into Real-World AI Use](https://arxiv.org/abs/2412.13678)。**L328 的 arXiv:2412.13678 属于 Clio，不是 MedHELM**；正文据 L330、L332 和录课确认临床数量。L309–311 另列了 [OpenAI 用量贴文](https://x.com/sama/status/1756089361609981993)、[Cursor 用量贴文](https://x.com/amanrsanger/status/1916968123535880684)。
- Deng 等（2009），[ImageNet](https://www.image-net.org/)；Rajpurkar 等（2016），[SQuAD: 100,000+ Questions for Machine Comprehension of Text](https://arxiv.org/abs/1606.05250)。两者是录课中用来对照互联网训练的传统共享划分例子。
- Oren 等（2023），[Proving Test Set Contamination in Black-Box Language Models](https://arxiv.org/abs/2310.17623)：整题置换、原序偏好和可交换性。另见 L349–350 的[模型提供方披露训练测试重叠的立场论文，arXiv:2410.08385](https://arxiv.org/abs/2410.08385)。前者从模型输出寻找证据，后者由掌握训练数据的一方报告。
- Jain 等（2024），[LiveCodeBench: Holistic and Contamination Free Evaluation of Large Language Models for Code](https://arxiv.org/abs/2403.07974) 与[项目](https://github.com/LiveCodeBench/LiveCodeBench)：与课上所述「按发布日期取新题」对应。01:11:35 的自动字幕另有不清楚的项目名 `Untreated Eval`，随课代码没列第二个名称；声稿保留可核实的方法及网页、论文、代码三种材料，不猜另一篇论文。
- L352–356：[SWE-bench Verified 复核记录](https://openai.com/index/introducing-swe-bench-verified/) 与 [Platinum Benchmarks 数据审计，arXiv:2502.03461](https://arxiv.org/abs/2502.03461)。原录另点到 Mialon 等的 [GAIA](https://arxiv.org/abs/2311.12983)、Cobbe 等的 [GSM8K](https://arxiv.org/abs/2110.14168)、前列的 MMLU。01:14:19–01:15:38 还提到智能体环境的评分漏洞及 [Docent 轨迹检查工具](https://github.com/TransluceAI/docent)；这段没有报「空回答得 38%」所涉论文或基准名，不能把案例指派给 SWE-bench、GAIA 或 Docent。
- **控制变量的比赛**：[nanoGPT speedrun](https://github.com/KellerJordan/modded-nanogpt) 及 [L368 引用的 Karpathy 记录](https://x.com/karpathy/status/1846790537262571739)：固定数据与目标验证损失，比达到目标所需时间。Li 等（2024），[DataComp-LM: In Search of the Next Generation of Training Sets for Language Models](https://arxiv.org/abs/2406.11794)，是 L370 另举的固定训练流程比较数据方法。原录只展开了速训赛，随即转向下一讲。

## 逐幕核对：数值、分母与自动字幕误听

| 幕 / 原录定位 | 可以写在屏幕上的值或关系 | 读数边界与更正 |
|---|---|---|
| 1 · 00:02:31–00:05:12；L36–50 | 智能指数、推理费用、Arena 偏好、OpenRouter 用量是四种观测 | `artificialanalysis` → **Artificial Analysis**；原录提 GPT-5.5，但没报其精确指数或价格。平台内用量既不是全球市占也不是营收 |
| 1 · 00:06:26–00:09:43；L110–117 | 1BW 困惑度 **51.3 → 30.0**（越低越好）；GPT-2 训练 **40 GB** WebText，最大约 **1.5B** 参数；PTB 约 **46 → 35**，零样本迁移在 1BW 未胜同分布最佳 | 首组精确数来自 L112；PTB 两值是讲者取整。不能拿 30.0 当作 GPT-2 成绩。`soda`（00:08:50）→ **SOTA**，即当时最佳结果 |
| 2 · 00:09:43–00:13:07；L103–108、129–134 | n 个受评词元：`PPL = exp(−ln p(D)/n)`；若真分布为 t，模型为 p，期望对数损失为 `H(t)+KL(t‖p)`，p=t 时最低。自然对数下，最低总体 PPL 是 `exp(H(t))` | 00:10:14 的口头简写及 L131 以熵称最低困惑度：取指数前后须分开。**1885** 是口播原句的年份；给定前缀只计后续词元，不假定年份一定被切成一个词元 |
| 2 · 00:13:07–00:18:13；L119–127、136–140 | LAMBADA 判末词；HellaSwag 选续文。恒报 **p=1 / log p=0** 会算出 PPL=1，却不能给同一前缀下的每个互斥候选都分配 1 | `closed tasks` → **cloze tasks**；`log prop` → **log prob**。二者的准确率与平均对数损失不是同一数值 |
| 3 · 00:18:13–00:23:16；L143–160 | MMLU **57** 科，原卷四选一机会水平 **1/4=25%**；Pro 最多 **10** 项，全十项时猜测为 **1/10=10%**。L158 把跨卷比较记作正确率下降 **16%–33%** | 00:22:47 后的 **约 33%、约 88%** 是 Pro 榜先后两个水平，不是下降幅度。原卷的“in the '90s”指得分区间，不是年份。`Hendricks at all` → **Hendrycks et al.** |
| 3 · 00:23:16–00:27:23；L162–169 | GPQA **61** 位博士级承包人员；专家 **65%**，可用搜索的外行 **34%**（课上约半小时），GPT-4 **39%**。Diamond：两位专家认可，非专家中至多一人答对 | 外行 34% 精确数见 L167；图 1 的初答与看解析后认可分开。现场读的 **约 94%** 是后来的榜值，原录没有确认与早期人类组同版本同题集。`GBQA` → **GPQA** |
| 3 · 00:27:23–00:31:52；L171–179 | HLE **2,500** 题、总奖金 **$500,000**；首批个位数，录课所读 **64.7%** | 题量及奖金总额据 L173、175，不是每题奖金。`Humanities Last Exam` → **Humanity’s Last Exam**；此处 `Methos` 与稍后原录 `Mythos` 拼法不一，保留成绩，不据此推定具体型号或测试配置 |
| 4 · 00:31:52–00:38:17；L187–196 | 同一提示、两份匿名回答、方向性投票；同分时对称比较的获选概率为 **1/2**（不计平票的二元模型） | **Elo** 是等级分；不是正确率，也不是所有人对同一题偏好的百分比。`chat about arena`（01:05:37 回提）→ **Chatbot Arena / Arena AI** |
| 4 · 00:38:17–00:44:58；L206–218 | AlpacaEval **805** 条指令；此处 GPT-4 Preview 同任参照和裁判。长度控制后的排名与 Arena **0.98**；WildBench 从 **1,000,000** 段人机对话取 **1,024** 例，用逐题清单和 GPT-4 系裁判，对应 **0.95** | 0.98 为 00:40:42 明读，0.95 由 L216 补全。`Alpaca Eval` 规范写作 **AlpacaEval**。两个数是各研究在各自模型集上的相关系数，绝非逐题一致率；**7/10、8/10** 是讲者说明绝对评分难的例子 |
| 5 · 00:44:58–00:47:42；L221–230、352–353 | 原版 SWE-bench **2,294** 项、**12** 个 Python 仓库；**Verified** 现场图：2024 年约 **16%**，录课时约 **93%** | 原任务要求修好失败测试，同时不破坏原本通过的测试。`SweetBench`、`SWE bench` → **SWE-bench**。不得用 2,294 乘 Verified 的百分比换算解决数 |
| 5 · 00:47:42–00:53:56；L232–244 | Terminal-Bench **2.0：93 人、89 任务**；人类约 **1 小时至超过 1 周**。CyBench **40** 项，早期最佳约 **10%**，讲者说到录课时已全解。MLE-bench **75** 项 Kaggle 竞赛 | `I bench`、`side bench` → **CyBench**；难度参照是人类首解时间，和模型的成功率不同。同一模型搭不同框架，榜上可以有不同结果 |
| 6 · 00:53:56–01:00:12；L247–260 | ARC **2019**；**2024** 年起 o 系列走势改变；录课时一代已接近解决、二代进步、三代最初很低。设计目标是题目 **100% human-solvable**，不是所有受试者的实测通过率 | `01 and 03` → **o1、o3**；`our AGI` → **ARC-AGI**。00:59:46 的“I think it's 64 by 64”带保留语气，不锁网格尺寸 |
| 6 · 01:00:12–01:05:09；L263–305 | HarmBench **510** 种行为；AIR-Bench **314** 类风险、**5,694** 条提示（L271、277）。GCG 是历史研究的简称 | `Airbench` → **AIR-Bench**；`Sickle fancy` → **sycophancy**（迎合），`betting crimes` 按语境为 **abetting crimes**（协助犯罪）。观察到的服从、真实危害与合法防护用途分别讨论 |
| 7 · 01:05:09–01:08:43；L321–334 | GDPval **9** 大行业，专业人员约 **14 年**经验；MedHELM **29** 位临床人员、**121** 项临床任务。Clio 根据对话归纳使用模式 | `GDP Val` → **GDPval**。经验年数不是任务用时，121 不是临床样本数。L328 的重复链接按上文更正 |
| 7 · 01:08:43–01:13:09；L337–350 | 比较同一组整题的公开原序与乱序的对数似然；成立条件是无顺序信息时整题可交换。另有提供方披露、按截止日期取新题、私有留出三条路 | `train task overlap` → **train–test overlap**。新发布日期不保证内容新。原录与代码**没有给出某模型的训练集污染比例**，也不能把原序偏好换算成见过几成题 |
| 7 · 01:13:09–01:18:29；L352–375 | 空回答仍得 **约 38%**（01:14:56–01:14:58），用来揭示智能体评分漏洞；不能当污染率。nanoGPT 比固定目标下的用时，未在此报目标损失数或秒数 | `Gia` → **GAIA**；`genetic benchmarks` → **agentic benchmarks**；末句下一主题是 **training data** |

## 素材、署名与使用边界

正文用原创矢量图形重排事实：概率尺、公开数值对照、投票图、测试状态、整题置换均可由上述值和关系重画。曲线缺逐点读数时只绘课中可确认的关系；临床对话、私人手稿、未公布的训练语料不取真实内容作装饰。

- **纸面① Act 3.7**：据 Rein 等 GPQA 图 1 的评审记录，重排 A/B 初答、事后认可 B、外行 C/B/A 的答项关系，角标 `Rein et al., 2023`；不嵌入整页论文或整道化学题。
- **纸面② Act 6.8**：AIR-Bench 原题名中的短语与 314 类、5,694 条两个事实数，使用本片自排版，角标 `AIR-Bench, 2024`。其他镜头不借纸面模拟文献。
- 原录、论文、题库、榜单图及站点标识各归原权利人。链接用于定位与署名，不视为图像、音频或整库的再发行许可。本包仅含六份文字；无视频下载、截图转载、第三方音乐或旧片声轨。Orus 与四段 Lyria 只在此指定声稿和配乐方案；音频不是此次交付物。
