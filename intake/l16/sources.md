# 资料来源与事实核对 · L16（只验答案，模型怎样学会推理？从 GRPO 到智能体）

## 一手视频、逐字稿与课程材料

- Tatsunori Hashimoto，[Stanford CS336 · Spring 2026 · Lecture 16: Post-Training – RLVR](https://www.youtube.com/watch?v=dIFAi87Ws4E)。[当季课表](https://cs336.stanford.edu/)列为 5 月 20 日，紧接 5 月 18 日 SFT/RLHF，发布 Assignment 5。[官方课堂 PDF，固定版本](https://github.com/stanford-cs336/lectures/blob/de53a9f979a6ee35f7d13a5e1aadee5ea1afc58e/lecture_16.pdf)共 61 页，以下页码从封面算第 1 页。[作业仓库](https://github.com/stanford-cs336/assignment5-alignment)是实现背景，没把作业扩展题补入原课。
- 课堂次序、设问、犹豫与自我更正取自 `local/transcripts/l16/cs336-l16-2026.en.txt`。其 2,054 个带秒码文本行从 00:00:05 至 01:15:42；`local/transcripts/l16/dIFAi87Ws4E.en.vtt` 末字幕出点 01:15:45.159。[原话与定位](transcript.md)逐条对应 [84 镜](storyboard.md)。以下秒码是原片位置，数据来自与该位置对应的原图、公式或实验条件。

## 分类文献与实现出处

**奖励与策略梯度。** Leo Gao, John Schulman & Jacob Hilton（ICML 2023），[Scaling Laws for Reward Model Overoptimization，arXiv:2210.10760](https://arxiv.org/abs/2210.10760)：开场回顾为何偏好代理随优化失真。David Silver et al.（2016），[Mastering the Game of Go with Deep Neural Networks and Tree Search，Nature 529, 484–489](https://doi.org/10.1038/nature16961)：围棋以胜负为目标。课堂当天的背景是 OpenAI [2026-05-20 的离散几何公告](https://openai.com/index/model-disproves-discrete-geometry-conjecture/)：给出了单位距离问题中一个猜想的反例，区别于完整刻画该问题的极值。课堂只说 Erdős 的开放问题，没有报问题编号。

- Ronald J. Williams（1992），[Simple Statistical Gradient-Following Algorithms for Connectionist Reinforcement Learning，Machine Learning 8, 229–256](https://doi.org/10.1007/BF00992696)；Richard S. Sutton & Andrew G. Barto（2018），[Reinforcement Learning: An Introduction，第 2 版](https://incompleteideas.net/book/the-book-2nd.html)，§13.4。前者是 REINFORCE，后者给出状态基线不改变期望梯度的条件。
- John Schulman et al.（ICML 2015），[Trust Region Policy Optimization，arXiv:1502.05477](https://arxiv.org/abs/1502.05477)；Schulman et al.（ICLR 2016），[High-Dimensional Continuous Control Using Generalized Advantage Estimation，arXiv:1506.02438](https://arxiv.org/abs/1506.02438)；Schulman, Wolski, Dhariwal, Radford & Klimov（2017），[Proximal Policy Optimization Algorithms，arXiv:1707.06347，Eq. 7](https://arxiv.org/abs/1707.06347)。分别对应信赖域、GAE 与 PPO-Clip。
- Ralph A. Bradley & Milton E. Terry（1952），[Rank Analysis of Incomplete Block Designs: I. The Method of Paired Comparisons，Biometrika 39, 324–345](https://doi.org/10.1093/biomet/39.3-4.324)；Rafael Rafailov et al.（NeurIPS 2023），[Direct Preference Optimization，arXiv:2305.18290](https://arxiv.org/abs/2305.18290)：同题两份回答的偏好似然，亦是理解 Kimi 移项思路的参照。

**从伪代码到运行的 PPO。** [Spinning Up · PPO-Clip](https://spinningup.openai.com/en/latest/algorithms/ppo.html)给出逐次采样、拟合价值函数的伪代码。OpenAI & Christopher Berner et al.（2019），[Dota 2 with Large Scale Deep Reinforcement Learning，arXiv:1912.06680](https://arxiv.org/abs/1912.06680)是 OpenAI Five 的例子，和画面中的行走控制分开。
- Shengyi Huang et al.（ICLR Blog Track 2022），[The 37 Implementation Details of Proximal Policy Optimization](https://iclr-blog-track.github.io/2022/03/25/ppo-implementation-details/)；Logan Engstrom et al.（ICLR 2020），[Implementation Matters in Deep Policy Gradients，arXiv:2005.12729](https://arxiv.org/abs/2005.12729)。前者是标题中的 37，后者是课堂 PDF 第 8 页的论文。
- Rui Zheng et al.（2023），[Secrets of RLHF in Large Language Models Part I: PPO，arXiv:2307.04964](https://arxiv.org/abs/2307.04964)：经验缓存、采样策略、固定参考和估值网络。Yann Dubois et al.（NeurIPS 2023），[AlpacaFarm，arXiv:2305.14387](https://arxiv.org/abs/2305.14387)；[课堂所指的 PPO 实现，固定代码版本](https://github.com/tatsu-lab/alpaca_farm/blob/30717ddae735365de756ee2085191b491a71788d/src/alpaca_farm/rl/ppo_trainer.py)。离开原实现，不把局部的截零当作 KL 的定义。

**GRPO、偏差与过程监督。**
- Zhihong Shao et al.（2024），[DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models，arXiv:2402.03300](https://arxiv.org/html/2402.03300v1)：§4.1 的 Eqs. 3–4、结果/过程监督，以及 Fig. 5 的 1.3B 对照。另见 [McGill-NLP · nano-aha-moment](https://github.com/McGill-NLP/nano-aha-moment)，实际授课版本的代码截面固定在课程 PDF pp. 19–20。
- Zichen Liu et al.（2025），[Understanding R1-Zero-Like Training: A Critical Perspective，arXiv:2503.20783v1](https://arxiv.org/html/2503.20783v1)：§2.3 的基座自我检查、§3.1–3.2 的两个归一化、Fig. 6 的正误拆分、附录 A 的有限组推导。Arash Ahmadian et al.（2024），[Back to Basics: Revisiting REINFORCE Style Optimization for Learning from Human Feedback in LLMs，arXiv:2402.14740](https://arxiv.org/abs/2402.14740)为留一估计的对照读物。
- Hunter Lightman et al.（2023；ICLR 2024），[Let's Verify Step by Step，arXiv:2305.20050](https://arxiv.org/abs/2305.20050)：过程奖励与 PRM800K（步骤反馈），不是 R1 蒸馏的八十万条训练样本。

**推理模型与智能体。**
- DeepSeek-AI, Daya Guo et al.（2025），[DeepSeek-R1，arXiv:2501.12948v1](https://arxiv.org/html/2501.12948v1)，§§2.2–2.4、§4.2、Tables 2–5；DeepSeek-AI, Aixin Liu et al.（2024），[DeepSeek-V3 Technical Report，arXiv:2412.19437](https://arxiv.org/abs/2412.19437)。前者区分 R1-Zero、完整 R1 与蒸馏学生，后者是底座及通用偏好对齐的背景。
- Niklas Muennighoff et al.（2025），[s1: Simple Test-Time Scaling，arXiv:2501.19393](https://arxiv.org/abs/2501.19393)及[作者仓库](https://github.com/simplescaling/s1)：s1K 的 1,000 个问题与长解法；原始 s1 的 Gemini 轨迹和后续 s1.1 的 R1 轨迹要区别。此例用来说明监督冷启动，不据此反推 DeepSeek 的私有数据。
- Kimi Team et al.（2025），[Kimi k1.5: Scaling Reinforcement Learning with LLMs，arXiv:2501.12599v1](https://arxiv.org/html/2501.12599v1)：§§2.1–2.3 的猜题筛选、监督预热、平方替代目标、长度奖励、课程与判分；Fig. 5、Fig. 10 的训练动态与算法对照。Caglar Gulcehre et al.（2023），[Reinforced Self-Training (ReST) for Language Modeling，arXiv:2308.08998](https://arxiv.org/abs/2308.08998)，是 Kimi 比较的筛正例训练方法。
- An Yang et al.（2025），[Qwen3 Technical Report，arXiv:2505.09388](https://arxiv.org/html/2505.09388v1)：§§4.1–4.5、Fig. 2、Table 22。Ruisheng Cao et al.（2026），[Qwen3-Coder-Next Technical Report，arXiv:2603.00729](https://arxiv.org/html/2603.00729v1)：§§2–4 的任务合成、数据与四专家，Fig. 7、Table 3 的不同实验。
- Carlos E. Jimenez et al.（ICLR 2024），[SWE-bench: Can Language Models Resolve Real-World GitHub Issues?，arXiv:2310.06770](https://arxiv.org/abs/2310.06770)。Margaret Li et al.（2022），[Branch-Train-Merge，arXiv:2208.03306](https://arxiv.org/abs/2208.03306)：是桥本口头联想到的并行专家工作，不是 Coder-Next 实施的专家蒸馏算法。

## 逐幕关键数值与术语勘误核对表

时间指向原话；PDF 页码与论文图表指向能核数的画面。πθ 为待更新策略，πold 为此次采样快照，πref 为用于约束的参照；下列优化目标按**最大化奖励**书写，用损失下降实现时整体取负号。

### Act 1 · 胜负、旧策略与参考策略（镜 01–12；课程 PDF pp. 2–17）

| 原片位置 | 核对对象 | 定稿采用的含义 / 可复算的量 |
|---|---|---|
| `00:00:30`、`00:00:54`、`00:01:02`、`00:01:59`、`00:02:07` | 开场专名 | 自动字幕 `herdish` → **Erdős**；`chat GPG` → ChatGPT；`coot` → CoT（chain of thought）；`Alph Go` → AlphaGo；`RHF` → RLHF。RLVR 全称 **reinforcement learning from verifiable rewards**，区别于根据偏好训练一个可被过优化的模型。 |
| `00:04:10`–`00:04:35` | 带权 SFT，PDF p. 5 | 固定评分器、按当前策略抽 y：`∇θ Eπ[R]=Eπ[R∇θlogπθ(y∣x)]`。R 可正可负；右边是采样估计的期望。比较的是期望奖励与加权的对数似然方向，不是对离散奖励值反传。 |
| `00:03:26`、`00:04:50`–`00:05:00`、`00:07:01` | TRPO、PPO、GRPO 的名字 | `gpo, like how does PO work` 分别指 GRPO、PPO；`PP EPO` 位于文章标题中的 PPO，**37** 是实现细节数。TRPO 的信赖域约束和 PPO 的裁剪替代目标不相同。 |
| `00:06:02`–`00:06:44`、`00:09:22`–`00:09:32` | PPO-Clip，PDF pp. 5、7、12 | 给定同一前缀和采样词元，`ρ=πθ/πold`；最大化 `min(ρA, clip(ρ,1−ε,1+ε)A)`。A>0 时上端平台从 1+ε 起，A<0 时下端平台到 1−ε 止。AlpacaFarm 此例 ε=0.2，故边界为 **0.8、1.2**；没有规定策略的实际概率比一定不能越界。 |
| `00:07:55`–`00:08:22`、`00:09:43`–`00:10:04` | 缓存与逐词 KL，PDF pp. 9、14 | 价值网络预测前缀的预期回报，又靠已实现回报拟合。AlpacaFarm 在每个生成位置算 `d=logπ−logπref`，实际扣 `β max(d,0)`，终端另加任务分。KL 的非负性是分布期望性质，单个 d 可以为负。与 PPO 概率比的 πold 分开。 |
| `00:10:32`–`00:10:55`、`00:11:03`–`00:11:15` | GAE 与回报，PDF pp. 15–16 | `δt=rₜ+γV(sₜ₊₁)−V(sₜ)`，`Ât=Σⱼ(γλ)ʲδₜ₊ⱼ`。γ=λ=1、终止态价值为零时，中间价值项消去，剩 `Gₜ−V(sₜ)`。仅有终端任务奖时，每个前缀共享该结局；保留逐词 KL 时，回报还包含后续 KL 成本。训练图的“负 KL 下降”指惩罚项变得更负。 |
| `00:11:54`–`00:13:00` | 显存与 DPO 输入 | p. 17 的价值模型在这类实现中可与策略同量级；没有固定额外显存 GB 数。`00:12:27` 的 `Bradley Perry` → **Bradley–Terry**。DPO 需要同一提示的偏好对；正确/错误的单答检查不天然给出这对输入。 |

### Act 2 · 一组采样怎样替代估值（镜 13–24；pp. 18–21）

| 原片位置 | 核对对象 | 定稿采用的含义 / 可复算的量 |
|---|---|---|
| `00:14:18`–`00:15:18` | 两个不同的“五” | `00:14:51`：价值网预计 **5**、实际 **6**，差 **+1**；`00:15:00`–`00:15:05`：换一份得 **5** 的回答，与另外 **10** 次同题采样比较。没有这十份的具体分，不为它们填数。`00:14:34` 的 `zcore` → **z-score**。 |
| `00:15:21`–`00:16:04` | DeepSeekMath Eqs. 3–4 | 同题 G 条输出 oᵢ，奖励 Rᵢ，样本组均值 μ 与组标准差 σ；结果监督 `Aᵢₜ=(Rᵢ−μ)/σ` 对该回答内所有生成位置相同。令 Lᵢ 为生成长度、ρᵢₜ 为在相同前缀处的新/旧策略比。目标是在旧策略样本上，对组取 `(1/G)Σᵢ(1/Lᵢ)Σₜ[min(ρᵢₜAᵢₜ,clip(ρᵢₜ,1−ε,1+ε)Aᵢₜ)−βkᵢₜ]` 的期望。没有额外学习的 critic。 |
| `00:15:30`–`00:15:45`、`00:16:06`–`00:16:30` | 哪两个比；何时等于 1 | Eq. 4 另取 `u=πref/πθ`，`k=u−log u−1`；在当前策略下抽样、支撑相同，其期望为正向 KL。立即更新的求值点 πθ=πold，所以 ρ=1，不等于 k 也为零，更不等于梯度消失。πold 当常数，故此点 `∇ρ=∇logπθ`。重用更新前样本便可能触发裁剪。 |
| `00:17:10`–`00:18:42` | 分组、停梯度与数值稳定，p. 20 | `logπ(y∣x)=Σₜlogπ(yₜ∣x,y<ₜ)`；对奖励、统计量和采样概率停止求导，保留当前词元概率的梯度。`00:18:29` 的 `1g4` 是 **1e−4=0.0001**，代码为组内 NumPy 标准差**之后**再加此数。全组同分（包括单条、总体型标准差为零）时分子为零，结果为 0；不会凭微小分母生出对比信息。 |
| `00:19:12`–`00:20:02` | RFT 对照与证据范围 | `00:19:29` 的 `RFP` → **RFT**，rejection fine-tuning。DeepSeekMath Fig. 5 是 **DeepSeekMath-Instruct 1.3B**、GSM8K 与 MATH，横轴训练步、纵轴准确率；比 RFT、Online RFT、GRPO+OS、GRPO+PS，不能换成 Fig. 6 的 7B。OS 每答一个结果；PS 在步骤边界评分，原文 §4.1.3 将当前及其后步骤的标准化分数累加为相应词元的优势。 |

### Act 3 · 两项归一化不是减基线（镜 25–36；pp. 22–25）

| 原片位置 | 核对对象 | 定稿采用的含义 / 可复算的量 |
|---|---|---|
| `00:20:51`、`00:21:08`–`00:21:40` | REINFORCE with baseline | `Senardo` → **Sutton and Barto**（p. 22）。给定题目 x，`Eπ[b(x)∇logπ]=b(x)∑ᵧ∇π(y∣x)=b(x)∇1=0`。基线不依赖本次所选动作；合适的基线可降方差，不是随便减什么都有效。 |
| `00:21:17`–`00:21:53` | 含自身 vs. 留一（补核 Liu et al. 附录 A） | 独立同题采样、固定 G>1：`μ=(Rᵢ+(G−1)μ₋ᵢ)/G`，故 `Rᵢ−μ=((G−1)/G)(Rᵢ−μ₋ᵢ)`。含自身带来固定倍率；留一项对当前回答独立。换成随题变化的 1/σ 不能用这个常数吸收。 |
| `00:21:48`–`00:23:30` | Dr. GRPO 去掉什么 | `00:22:50` 的 `gpo` 指 GRPO。由完整回答的对数概率导出的是词元**和**。原版另除单答长度 Lᵢ，并用奖励标准差缩放；Liu 等 §3.2 同时去掉这两处，可用固定最大生成预算作全局归一化，保留减组均值。比较局部策略梯度时须说明是否在采样点、有无裁剪/正则。 |
| `00:23:46`–`00:24:55`；问答 `00:38:41`–`00:39:55` | 负一与错答变长 | 讲者极限：固定优势 −1 时，单个词元系数 `−1/L→0⁻`。不是总梯度等于 −1/L，也不是末端判错突然变成判对。Liu 等 v1 **Fig. 6**（Qwen2.5-1.5B，纵轴分别是训练回报、平均/条件输出长度等）可见错答长度分离更明显；R1-Zero Fig. 3 是另一模型的聚合图。 |
| `00:24:57`–`00:25:53` | 二元奖励的两端 | 若 R∈{0,1} 且 P(R=1)=p，则 `Var(R)=p(1−p)`；p=½ 时方差 ¼，两端为零。分母是该量的平方根或对应样本标准差。低方差放大**非零偏差**，全组同分时中心化信号为零。不能把“极难题偶尔的正例被放大”说成“永远答错也能学”。 |

### Act 4 · R1-Zero、R1 与蒸馏学生（镜 37–48；pp. 26–38）

| 原片位置 | 核对对象 | 定稿采用的含义 / 可复算的量 |
|---|---|---|
| `00:26:32`–`00:27:33`、`00:28:05`–`00:29:20` | o1、R1-Zero 与两种检查 | `00:28:42` 的 `R10` → **R1-Zero**，`00:29:37` 的 `OpenAI 01` → **OpenAI o1**。Zero 在 DeepSeek-V3-Base 上直接做 RL，无前置长思考 SFT；准确性与格式是两项奖励，`<think>…</think>` 只定义区域，并不保证正确。 |
| `00:29:35`–`00:29:58` | “只差一点”具体是哪一格 | R1 v1 **Table 2** / 课程 p. 28：AIME 2024，R1-Zero / o1-0912 的 **pass@1 为 71.0% / 74.4%**，**cons@64 为 86.7% / 83.3%**。后者是 64 答取多数，不是 64 答中答对一次就算过，也不是模型加训。 |
| `00:30:04`–`00:31:36` | 长度与“回头重算” | R1-Zero Fig. 3 为训练中平均回答长度；Table 3 在 a>1 时问 `√(a−√(a+x))=x` 的实根之和，轨迹出现 `Wait`。Liu 等 v1 §2.3/Figs. 3–4 在 **DeepSeek-V3-Base** 也查到重审表达；这削弱“此类措辞由 RL 首创”的归因，并不否认数学成绩提高。 |
| `00:32:03`–`00:33:10`、`00:33:14`–`00:34:58` | 冷启动来源与语言一致性 | 原报告 §2.3.1 说明收集、整理可读的长链，未坐实所有样本来自某一模型。独立的 s1 对照（课程 p. 33）是 **1,000 题**，不是 R1 冷启动的计数。§2.3.2 的一致性奖励按目标语言词所占比例计算；`00:35:04` 处口头 `minus` 接前文 `00:32:30` 的 `added`，完整 R1 是**增设**这一奖励。 |
| `00:35:01`–`00:36:40` | 中间检查点、SFT、最终对齐 | R1 §2.3.3 / p. 35：用推理 RL 后的检查点等来源收集、筛选约 **600k 推理**，配约 **200k 非推理**；在约 **800k 混合样本**上对 **V3-Base 做 2 epochs SFT**。样本传递不等于从生成它们的权重继续 SFT；最终再混合可验推理奖励与一般任务的偏好奖励。完整 R1 的 AIME 2024 pass@1 在 Table 4 为 **79.8%**，参照 o1-1217 为 **79.2%**，不可错配给 Zero。 |
| `00:36:09`–`00:36:40` | 谁在模仿谁 | `00:36:12` 的 `Quent 2.5` → **Qwen2.5**。R1 §2.4、Table 5：同一批约 800k 混合样本用于直接 SFT 学生；AIME 2024 pass@1，R1-Distill-Qwen-32B **72.6%**、R1-Distill-Llama-70B **70.0%**。此学生实验未做单独 RL；不是说教师发现轨迹时也没有 RL。 |
| `00:36:48`–`00:38:13`、`00:38:41`–`00:39:55` | 弃用方案；现场追问 | R1 §4.2 记录 PRM 步骤难定、判对困难、额外成本，以及 MCTS 扩展不理想。`00:39:32` 的 `doctor gpo` → **Dr. GRPO**。学生问正优势下短解为何没有拉低整体均值；看正误分组，别把不同实验拼成因果对照。 |


### Act 5 · Kimi 的筛法、更新和核验器（镜 49–60；pp. 39–44）

| 原片位置 | 核对对象 | 定稿采用的含义 / 可复算的量 |
|---|---|---|
| `00:40:05`、`00:41:32`–`00:43:48` | `Kimmy K1.5` → **Kimi k1.5** | §2.1：广覆盖、平衡难度、可准确评估。`00:42:54`–`00:43:02` 的 best-of-8 对应防猜题筛选：要求模型**不展开 CoT**作猜测，8 次中猜对任一次即移除；不是只留下连完整推理都永远答不对的题。选择/判断题可能获得假阳性。§2.2 交代 prompt engineering 与验证长链，没有给出隐藏教师的身份。 |
| `00:44:12`–`00:45:16` | 换一个推导出发点 | Kimi Eq. 2：每轮固定此次起始策略 πᵢ，最大化 `Eπθ[r]−τ KL(πθ∥πᵢ)`，τ>0。固定 x，记 u 为完整推理和答案；最优解 `π*(u∣x)=πᵢ(u∣x)exp(r/τ)/Z(x)`，故 `r−τlogZ(x)=τlog(π*/πᵢ)`。用 πθ 替换 π* 后，在 πᵢ 样本上最小化 `E[(r−τlogZ−τlog(πθ/πᵢ))²]`，是替代目标。 |
| `00:45:45`–`00:46:22` | 回到组均值，但没有照抄 GRPO | §2.3.2 / Eq. 3：实践中用同题样本均值 r̄ 近似 τlogZ，不是恒等。令 `ℓ=log(πθ/πᵢ)`，更新方向除去正常数为同题样本平均 `(r−r̄)∇logπθ−(τ/2)∇ℓ²`。第二项约束相对采样参照的移动，并非 PPO-Clip，也不是字面上的 KL 梯度。无逐答 1/L。 |
| `00:47:02`–`00:47:53`、`00:47:59`–`00:49:05` | 推理成本与几何反例 | `00:47:39`–`00:47:48` 的月费 **200 美元**、思考 **1 小时 / 5 分钟**是讲者假设的成本对照，不是实验耗时。§2.3.3：同题长度范围不为零时，`λ=0.5−(L−Lmin)/(Lmax−Lmin)`，从 +0.5 到 −0.5。对答加权用 λ，错答用 min(0,λ)；等长时全为 0。零点为 **(Lmin+Lmax)/2**，不是所有样本的算术平均。起初不加长度项，之后再启用；短错答不获得正奖金，留出尝试纠错的余地。 |
| `00:49:08`–`00:49:53` | 学会的题退出哪一种采样 | §2.3.4 区分由易到难的课程与按 `P(i)∝1−sᵢ` 的优先采样，sᵢ 为该题实测成功率，sᵢ=1 时其权重为零。`00:49:47` 的 `ground solutions` 指已知参考程序；§2.3.5 利用多个参考提交的输出一致性筛候选测试，不把运行完毕等同于答案正确。 |
| `00:49:51`–`00:51:15` | 数学等价与另外的八十万 | §2.3.5 的原例 `a²−4=(a+2)(a−2)` 抽取后在语义上等价；`00:50:41` 的 `latte` 后接 `boxed`，指 LaTeX 的方框答案。约 **800k** 带判断推理过程的样本训练 CoT 等价裁判（另有约等量样本用于 classic RM），不是生成策略在这批题上做 RL。裁判输入为题目、参考答案、候选回答。 |

### Act 6 · 训练集群与 Qwen3 思考预算（镜 61–72；pp. 45–54）

| 原片位置 | 核对对象 | 定稿采用的含义 / 可复算的量 |
|---|---|---|
| `00:51:44`–`00:52:32` | 同步批次看谁的时钟 | `00:51:57` 的 `Remon` → **Riemann**；这是黎曼猜想拖住整批的假设，不是训练集或解题宣称。共同起跑、同步等待时，本轮生成耗时 `Tbatch=maxᵢTᵢ`，非各题时长平均值。截短改变了轨迹；移交未完任务改变的是调度。 |
| `00:52:33`–`00:54:14` | 共机、分机、旧策略 | 先采后更对应同策略首步；重用旧样本或重叠计算要跟踪 πold 的版本。训练端给推理端权重，推理端给训练端轨迹。没有课堂吞吐量、GPU 数或加速倍数可从架构箭头读出。 |
| `00:54:19`–`00:55:31` | 小模型与 ReST 对照 | `00:54:23` 的 `openio1` 指 o1。Kimi **Fig. 5** / p. 47 是比 k1.5 long-CoT 更小的内部模型；OMNI-MATH-500 面板对照迭代、答对率与输出长度，教师观察后段正确率仍升而长度增幅有限。**Fig. 10** / p. 48 是 ReST 与 Kimi 方法的另一组比较，讨论样本效率与负向更新；未在原图上标明的端点不另估小数。 |
| `00:55:34`–`00:57:15`、`00:57:17`–`00:57:54` | 不是用四千份回答从头训练 | `Quen/Quinn/Quent` 在这里均指 **Qwen**。Qwen3 §§4.1–4.5 / pp. 50–51：长 CoT 冷启 → reasoning RL → thinking mode fusion → general RL；小模型另从教师蒸馏。`00:57:47` 原话 **4,000** 是约数，§4.2 为 **3,995 对 query/verifier**，排除冷启已用查询。题目可以多次 rollout；不可当作总回答数或整个后训练集大小。 |
| `00:58:18`–`00:59:56` | 模式标记与测试时算力 | §4.3/Table 9：`/think` 与 `/no_think`；直接回答示范保留空思考段，提前结束则在已有推理后附结束指令再作答。**Fig. 2** 展示 **Qwen3-235B-A22B**，预算 **1、2、4、8、16、32 K tokens**，对照非思考模式的水平线；AIME’24/’25、LiveCodeBench v5、GPQA Diamond 面板分别读。1K 是测到的最小预算，不外推为零。 |
| `01:00:00`–`01:01:08` | 模式融合与通用对齐的取舍 | **Table 22** / p. 54 是 **Qwen3-32B，thinking 列**，不同于 Fig. 2 的模型。Stage 2/3/4：Arena-Hard **86.8/89.4/93.8**；CounterFactQA **50.4/61.3/68.1**；AIME’24 **83.8/81.9/81.4**；LiveCodeBench v5 **68.4/67.2/65.7**。桥本对后续版本拆分模式的说法带有 `I think`；这些实测行只属于 Qwen3。 |

### Act 7 · Coder-Next 的环境、数据与课末答问（镜 73–84；pp. 55–61）

| 原片位置 | 核对对象 | 定稿采用的含义 / 可复算的量 |
|---|---|---|
| `00:55:46`、`00:56:06`、`01:01:19`–`01:01:21` | 讲者自己的更正 | `Quen 3.5 Next Coder` / `Asentic` → 此段指 **Qwen3-Coder-Next** 的 **agentic** RL。讲者随后明确说 `coder next` 而非 `next coder`；报告的底座为 Qwen3-Next。不是把另一系列产品改名。 |
| `01:02:17`–`01:03:47` | 长上下文先于工具使用 | 报告 §3.1：约 **600B tokens** 只计仓库级数据；同库多文件串联，PR 检索当时仓库上下文。另含网页文本–代码、合成单轮问答、多轮工具轨迹、指令与 fill-in-the-middle。`01:03:21` 的 `mid-raining` → **mid-training**。 |
| `01:03:50`–`01:05:38` | 四个专家和一位学生 | §4.2：**Web Development / User Experience / Single-turn Question Answering / Software Engineering** 四种领域教师，在共同模型基础上按各自数据与目标训练，再蒸馏入一套部署权重。`01:04:51` 的 `branch train merge` 是方法类比，不是本报告把四套参数合并的实现。 |
| `01:05:44`–`01:06:10`、`01:06:21`–`01:07:38` | 任务数量与奖励跳变 | `Swebench` → **SWE-bench**。§2.1/p. 59 为约 **800k** 可核验软件工程任务实例，不是八十万个仓库或已修好问题。`01:07:00` 的 `gate history` → **Git history**。Fig. 7/p. 60：横轴训练步；无加强防护的终点 **84.6** 带有未来信息污染，有加强防护的分支标 **75.1**。这两条是训练研究曲线，不是最终统一模型的发布成绩。 |
| `01:07:43`–`01:09:06` | 核验边界与正确榜单列 | Lean 是桥本转述的自身项目经历，`01:08:06` 限定为特定模式下出现误接受。`01:08:32` 的 **70.6%** 后接 `01:08:35` 的 `6% on uh SweetBench`：是跨行转写黏连，不是 70.66% 或另一个 6%。正式数字来自 Coder-Next **Table 3**：SWE-bench Verified，**SWE-Agent 70.6%、MiniSWE-Agent 71.1%、OpenHands 71.3%**；模型 **80B 总参数、每 token 激活 3B**。不要与 Fig. 7 的泄漏峰值混用，也不据单域基准推断通用能力。 |
| `01:10:33`–`01:11:12`、`01:11:15`–`01:12:43` | Q&A：一种模式，一套权重？缺数据怎么办？ | 第一问指原始融合版 Qwen3，控制位置是提示而非按 API 参数改派另一模型。第二问有条件：预训练无代码要补覆盖，已经有代码与仓库分布时，SFT 可能就能把策略送进有正反馈的区域；中期训练可改善泛化，非一律必要或一律无用。 |
| `01:12:49`–`01:13:42`、`01:13:52`–`01:14:35` | Q&A：专家如何合一？长链是否属于 mid-training？ | 蒸馏需选择提示与数据配比，按不同团队分工是讲者的推测。`01:13:59`–`01:14:04` 的 `Kimmy K5 / 1.1` 回指当堂讨论的 **Kimi k1.5**；长 CoT SFT 是行为监督，长上下文扩展则可用书、代码、合成长文、长轨迹，二者不能凭材料很长就等同。 |
| `01:14:38`–`01:15:42` | Q&A：数学和化学一起训还是分开训？ | 讲者返回四阶段图：多类推理题在 **stage 2** 的 reasoning RL 一起处理，健谈程度等一般行为在 **stage 4** 的最终对齐中处理。回答给出真实分桶，没有给出按学科逐一训练、防止遗忘的保证。 |

## 素材与许可

课堂视频、原字幕和论文图文的权利归各自权利人。文献切面限镜 **6 / 30 / 52 / 71**：各自重排 PPO Eq. 7、Dr. GRPO 两个目标、Kimi §2.3.2 的原等式、Qwen3 Fig. 2 的预算曲线，并在画面右下角署作者与年。其余图以自绘坐标、原表数据或所引的短公式呈现；实验曲线保持原横纵轴、样本及方法身份。原话短摘存于 [transcript.md](transcript.md) 供定位；不打包录像、课堂音轨、整页 PDF 或论文截图。若后续改用原图或第三方录音，要另核该素材的许可。
