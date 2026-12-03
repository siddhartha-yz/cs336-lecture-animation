# 真实课堂原录底稿 · L16（只验答案，模型怎样学会推理？从 GRPO 到智能体）

> **Stanford CS336 · Language Modeling from Scratch · Spring 2026 · Lecture 16: Post-Training – RLVR**。主讲 **Tatsunori Hashimoto**；[Stanford Online 课堂原片](https://www.youtube.com/watch?v=dIFAi87Ws4E)。原课总时长（按逐字稿末行时间码）**01:15:42**；完整英文字稿 `local/transcripts/l16/cs336-l16-2026.en.txt`，**2,054 行**。首行从 00:00:05 起；配套 `local/transcripts/l16/dIFAi87Ws4E.en.vtt` 最后一个字幕出点是 01:15:45.159。
>
> 区间是首、末文本行的原片秒码，原话旁另给引句起始行秒码。跨行只合并空白，保留自动字幕的原拼写。镜号指 44 分钟精编版，不以原片秒码代替成片帧钟。拼写、图表与公式见 [逐幕核对表](sources.md)。

---

## Act 1 · 胜负已定，为什么还需要 PPO · From a Win to a Policy Update

- **`[00:00:05–00:01:47]`（镜 01–02 · From chat to a checkable result）**：桥本以 OpenAI 推理模型解出一项 Erdős 开放问题的课堂消息开场，没报题号。长推理的数学和代码接在上讲 instruction tuning、RLHF 之后。人类偏好数据有用，却不能靠反复优化同一个奖励模型来补足标注；正则只能推迟过优化。 原话（`00:00:30`）：*“major herdish problems”*。
- **`[00:01:50–00:03:42]`（镜 03 · A win is the target）**：AlphaGo 的胜负定义比偏好代理明确。讲者把这粗略比作搜索相对于学习，并特意说两者没有严格分界。形式数学与部分自然语言数学给出相似机会；先讲算法，再读公开模型的配方。 原话（`00:02:22`）：*“we are optimizing exactly what we want”*。
- **`[00:03:46–00:06:00]`（镜 04–05 · The price of sampling again）**：REINFORCE 是对采样回答的对数概率做带权更新，权重可正可负。每改参数原本就该重新采样；TRPO 与 PPO 试图复用昂贵的轨迹。由行走控制到 OpenAI Five 的例子只说明 PPO 的用途，不把游戏分数移作语言模型结果。 原话（`00:04:50`）：*“reuse our rollouts?”*。
- **`[00:06:02–00:07:38]`（镜 06、08 · Short pseudocode, long implementation）**：从 Spinning Up 的 PPO 伪代码读出采样、估优势、裁剪替代目标、更新策略、拟合价值函数。三十七项实现细节与不同代码库的差异说明为何不能只看伪代码。镜 06 的实际裁剪带宽另据本课 PDF 第 12 页。 原话（`00:06:28`）：*“You sample some trajectories.”*。
- **`[00:07:40–00:09:32]`（镜 07–09 · A buffer and two roles for the critic）**：回看语言模型 PPO：同一价值网络既参与优势估计，又用经验池中的回报拟合。终端任务奖之外，KL 惩罚逐词发生。AlpacaFarm 外层对一批轨迹做若干步，内层才算优势与比率；求比用采样快照，锚定行为用参考策略。 原话（`00:08:18`）：*“actually operates token by token”*。
- **`[00:09:34–00:11:47]`（镜 09–10 · What was changed to make PPO run）**：局部实现把逐词 log 概率差截在零以上；讲者回忆去掉会不稳，明确没有把它奉为通用处方。GAE 常取 γ=λ=1，末端回报情形遂有简单的回报减价值解释。随后所示是奖励、模型奖励上升而负 KL 项下降的训练观察。 原话（`00:09:51`）：*“you clip the KL off at zero”*。
- **`[00:11:49–00:13:07]`（镜 11–12 · Why not just use DPO?）**：讲者自问自答：逐词估值还要占用接近策略规模的模型显存。DPO 期待 Bradley–Terry 式成对偏好，而数学判题天然给单答判定。离线并非不可改变的本质，反复采样迭代也能做成在线。 原话（`00:12:32`）：*“math problems don't come in the form of inherently pair-wise comparisons”*。

---

## Act 2 · 用同一道题的回答替掉价值网络 · One Prompt, One Group

- **`[00:13:10–00:14:47]`（镜 13 · Keep PPO, remove its critic）**：DeepSeekMath 的切口是去掉另训的价值网，却保留相对预期的优势。若直接退回未经减基线的 REINFORCE，采样梯度方差可能很大。 原话（`00:14:24`）：*“we still need an advantage”*。
- **`[00:14:49–00:15:18]`（镜 13–14 · Five is not a comparison）**：讲者先说预期五分、实际六分，再换一份五分作答与同题另外十次生成相比。两个五分不属于同一项统计，十也不是论文统一规定的组大小。 原话（`00:15:01`）：*“sample 10 other rollouts”*。
- **`[00:15:21–00:16:04]`（镜 15–16、19 · Group the completions by prompt）**：原版对同一道题生成 G 份回答，在这 G 个奖励上减均值除标准差。PPO 式取小与裁剪仍在，另有使当前策略靠近参照的 KL 项。组内标准化不是跨题做全局归一化。 原话（`00:15:59`）：*“you subtract the mean and you divide by the standard deviation”*。
- **`[00:16:06–00:17:08]`（镜 17–18 · Immediate update: what becomes of the clip?）**：这里说的是采样后立即做第一步，此点新旧策略比值为一；裁剪不活跃，分子对参数的导数仍在。桥本停下来征集问题，现场未记录一段学生作答；成片问句取自这个数学关口。 原话（`00:16:22`）：*“This clipping operator never does anything.”*。
- **`[00:17:10–00:18:25]`（镜 19–20 · One page of GRPO）**：同题反复采样、评分、标准化、算 KL、做更新。McGill 小实现把提示分组和响应长度对应起来；样本权重及旧概率不反传，把梯度留在当前模型的对数概率上。 原话（`00:17:56`）：*“you will have to do a stop grad somewhere”*。
- **`[00:18:26–00:19:09]`（镜 21 · What happens to a tied group）**：代码在标准差后加 1e−4；对所有答案都错的一组，减均值的分子也为零，所以得到零优势而非无穷大。数值补丁没有制造监督。 原话（`00:18:37`）：*“happen to have the exact same rewards”*。
- **`[00:19:12–00:20:02]`（镜 22–24 · Compare against keeping only the winners）**：原论文把拒采微调及其在线版本与 GRPO 的结果监督、过程监督相比较。课堂图是 1.3B 指令模型，两个面板为 GSM8K 和 MATH；蓝黄方法总体较高，逐步评分在这次比较中有一些收益。 原话（`00:19:35`）：*“training on them and throwing away everything else”*。

---

## Act 3 · 两个分母怎样改变训练方向 · What the Two Denominators Change

- **`[00:20:05–00:21:02]`（镜 25 · Is this really a policy gradient?）**：讲者重新检查公式，而非从前一幅曲线的高低推导定理。PPO 的价值估计已被组内 z 分数替换，但「能训练」与「无偏地优化原始期望奖励」是两个问题。 原话（`00:20:47`）：*“what makes a good advantage”*。
- **`[00:21:04–00:21:42]`（镜 25–27 · A prompt-dependent baseline）**：在把完整回答当一个动作的情形，状态就是提示。可减去与该动作无关的基线；固定状态时概率和为一，得分函数期望为零。镜 27 用 Liu 等附录 A 核对同组含自身与留一基线的有限组常数，不把它和随后两项偏差混为一谈。 原话（`00:21:17`）：*“state dependent baseline”*。
- **`[00:21:46–00:22:29]`（镜 28 · Shifting the origin or changing the unit）**：减一个公共量是平移，按各题的奖励标准差去除却是逐题改变尺度。后者并不服从单纯减基线的无偏性论证。 原话（`00:21:50`）：*“We're also dividing by the standard deviation.”*。
- **`[00:22:32–00:23:44]`（镜 29–30 · The other denominator）**：原 GRPO 还用每份回答自己的长度除词元和。课上对照 Dr. GRPO：去掉组内标准差与逐答长度归一化，保留组内中心化，再用固定尺度调步幅。 原话（`00:22:42`）：*“divide by the total length of the sequence”*。
- **`[00:23:46–00:24:55]`（镜 31–33 · Negative one spread over a longer failure）**：讲者以负一除以越来越长的错解作极限直觉。稀释的是每个词元的惩罚，不是把末端错判成对。受控比较中，去掉这两项后长度在较低水平趋稳；后续问答再分开正确与错误。 原话（`00:24:14`）：*“divide by infinity”*。
- **`[00:24:57–00:25:53]`（镜 34–36 · The two ends of binary difficulty）**：二元奖励在几乎全对或几乎全错时离散度小；同一非零中心偏差会被放大。若全组完全同分则是零信号。选训练题还要看当前策略能否偶尔做对，这和采到之后如何加权是两个决定。 原话（`00:25:44`）：*“both easy and hard questions”*。
- **`[00:25:57–00:26:26]`（镜 36 · From the estimator to model releases）**：桥本给算法问题留了停顿，没有录到学生追问，随即转入公开模型和本年度新增的智能体部分。下一幕不把这段停顿改写成对话。 原话（`00:26:23`）：*“if anyone has algorithmic questions”*。

---

## Act 4 · DeepSeek-R1：会回头检查，是谁教的 · What R1-Zero Can Tell Us

- **`[00:26:32–00:28:03]`（镜 37 · A public recipe for o1-like behavior）**：DeepSeek-R1 使长思考和高难数学不再只表现为闭源产品行为。桥本看重研究者和学生可以拆开实验的 GRPO 配方，以及后面可以单独研究的蒸馏结果。 原话（`00:27:09`）：*“they also provided a RL recipe that anyone could do”*。
- **`[00:28:05–00:28:41]`（镜 38 · An endpoint instead of a rubric）**：R1 没有沿用 DeepSeekMath 的逐步监督。过程评分要判断证明中间步骤的有效性；结果评分只看终点。前作有收益没有变成后作的必需条件。 原话（`00:28:09`）：*“they abandon process supervision”*。
- **`[00:28:42–00:30:01]`（镜 39–40 · R1-Zero has two rules）**：从 V3-Base 做 GRPO，不在这一分支先加长推理 SFT；用答对与思考标签格式两种奖励。桥本说接近 o1，比较见 PDF 第 28 页：必须区分 AIME 2024 的 pass@1 和 cons@64 以及 o1 的版本。 原话（`00:29:18`）：*“properly use thinking tags”*。
- **`[00:30:04–00:31:40]`（镜 41–42 · The words appeared before RL）**：R1-Zero 随训练输出变长，也有暂停并重查代数步骤的文本。讲者用长度归一化与未做 RL 的基座对照追问成因。能在基座引出类似表达，足以推翻「只能由此次 RL 创造」的解释。 原话（`00:30:55`）：*“appears in even the base model”*。
- **`[00:31:42–00:33:10]`（镜 43–44 · From Zero to a readable assistant）**：完整 R1 堆叠推理训练与面向用户的后训练，另加推理语言一致性奖励；Zero 中途混用语言使人难以读懂。一般偏好奖励留在后面的对齐阶段。 原话（`00:32:30`）：*“they added a language consistency reward”*。
- **`[00:33:14–00:34:58]`（镜 43–44 · Discovering supervision and imitating it）**：冷启动长链从哪里来，桥本将潜在教师明确作为猜测。参照 s1，合适的基座可以从少量长解法示范启动；无人能提供新题的详解时可以靠 RL 搜出，搜到之后可以模仿。 原话（`00:34:40`）：*“RL is a great source of supervision”*。
- **`[00:35:01–00:36:44]`（镜 44–45 · Collect with one checkpoint, train another）**：接着是推理 RL、拒采收集数据、常规 SFT 和面向多类任务的 RL；PDF 第 35 页与 R1 §2.3.3 说明 600k/200k 的组成和回到 V3-Base 的两轮拟合。R1 的高分与较小 Qwen/Llama 学生的蒸馏成绩是不同实验。 原话（`00:36:37`）：*“this works even for llama models”*。
- **`[00:36:48–00:38:17]`（镜 46 · What DeepSeek tried and did not keep）**：报告写出 PRM 难扩展、步骤细则难收集，以及在此设定中未有效扩展的 MCTS。它说明 R1 这一结果怎样得到，不能拿来推断未披露的 o1 内部实现。 原话（`00:37:07`）：*“where did the process reward models go?”*。
- **`[00:38:20–00:40:00]`（镜 47–48 · Audience Q&A: what about the correct solutions?）**：学生追问正优势是否反而偏向短解，并要求结合图解释。桥本说有效解很难无限缩短；R1 图汇总所有回答，Dr. GRPO 对照图把对与错拆开，明显的长度差来自错答。两张图不是同一实验。 原话（`00:39:49`）：*“being driven by the incorrect ones”*。

---

## Act 5 · Kimi k1.5：让算力花在还学得会的题上 · Choosing What Is Worth a Rollout

- **`[00:40:02–00:41:29]`（镜 49 · A contemporary of R1）**：Kimi k1.5 与 R1 大致同期，数据课程以及 RL 更新却有所不同。两个团队都得到有竞争力的推理结果，构成判断「是否必须用原版 GRPO」的有用对照。 原话（`00:40:43`）：*“the fact that both of these work”*。
- **`[00:41:32–00:42:38]`（镜 49–51 · An unsolvable pool provides no successes）**：监督学习可直接模仿给出的作答；做 RL 则必须有机会在当前能力范围内采到正反馈。团队既追求领域覆盖，也排除选择题等容易碰巧猜中的项目。 原话（`00:42:08`）：*“if you get no rewards, you have no signal”*。
- **`[00:42:40–00:43:48]`（镜 50–51 · What best of eight is filtering）**：讲者用 best-of-eight 口头解释筛题，又讲难度两端与中间带，最后提醒缺少冷启动数据的详细来历。Kimi §2.1 把八次筛选明定为无推理猜答案；它和在完整轨迹上估成功率不是同一测试。 原话（`00:42:58`）：*“if you sample eight times”*。
- **`[00:43:52–00:45:41]`（镜 52 · An identity at the optimum）**：从奖励减 KL 的目标出发，以非参数最优策略反解奖励和提示偏移项，再尝试使此恒等关系的平方残差变小。教师强调最后一步是优化启发，并非所有参数处都有两种损失相等。 原话（`00:45:14`）：*“put a squared loss on that thing”*。
- **`[00:45:45–00:46:22]`（镜 53 · A different derivation returns to a group mean）**：梯度出现同题均值基线与参照约束。Kimi Eq. 3 的约束是对数比平方的导数，与 GRPO 的 KL/裁剪作用相似但形式不同。 原话（`00:46:16`）：*“we've reinvented the group mean”*。
- **`[00:46:25–00:47:57]`（镜 54 · Users pay for the tokens too）**：目标本来就没有逐答长度除法，但训练方仍希望缩短过度思考。桥本用订阅用户等一小时还是几分钟作成本直觉，而不是报告一次推理速度测量。 原话（`00:47:04`）：*“coots cost inference”*。
- **`[00:47:59–00:49:05]`（镜 55–56 · Geometry and a short wrong answer）**：模型本就不擅长几何，若连续奖励更短的错解，可能连自我修正的空间也不剩。报告按本组最短与最长的中点设阈值，正确支保留正负项，错误支只收负项。 原话（`00:48:44`）：*“I will never get a positive geometry reward”*。
- **`[00:49:08–00:49:53]`（镜 57–58 · Save samples and construct a test）**：追踪同题的成功率，掌握后不再反复占采样名额。编程题用已知参考解来帮助构造、筛选测试；数学题则要辨认最后答案的等价性。 原话（`00:49:25`）：*“once a model masters a particular problem”*。
- **`[00:49:56–00:51:15]`（镜 59–60 · What does verified mean for free text?）**：即便数学上有标准答案，自由文本的等价形式、漏框、多出的框内文字也会使严格字符匹配失效。桥本在这里回扣开场的形式证明：实践中，等价性判定本身可能又变成一个学习任务。 原话（`00:50:27`）：*“answer equivalence checking is a very difficult problem”*。

---

## Act 6 · 谁在等最长的回答，谁能叫停推理 · Waiting for Reasoning, Budgeting It

- **`[00:51:18–00:52:28]`（镜 61–62 · Waiting on the Riemann hypothesis）**：讲者假设同批混进一道特别难的题；朴素同步执行让其他已完结轨迹也等最长的一条。截断、迁移与决定何时收齐批次，各改变不同的东西。 原话（`00:52:06`）：*“everyone else is waiting on this one roll out”*。
- **`[00:52:30–00:53:34]`（镜 62–63 · When idle machines tempt you off policy）**：训练与推理可能分机，也可能在同机切换框架。重用旧轨迹能让两边重叠，但训练分布会落后于当前策略，利用率更高不保证更新更稳。 原话（`00:53:15`）：*“reuse my rollouts”*。
- **`[00:53:38–00:54:14]`（镜 64 · Follow the weights in the other direction）**：Kimi 系统图一边是训练、一边是推理；轨迹向训练端回流，最新权重反向送给采样端。是否共机决定还有没有切换与空等的成本。 原话（`00:53:55`）：*“move weights from the training part to the inference part”*。
- **`[00:54:19–00:55:36]`（镜 65–66 · Accuracy, length and expert iteration）**：小模型数学实验的 OMNI-MATH-500 一度长度近乎平，成绩仍升；讲者只把它视为长度控制可能有益的例子。随后比较 ReST 式专家迭代和含负向更新的 RL；橙线通常领先蓝线，问答停顿后转到千问。 原话（`00:54:42`）：*“performance continues to go up”*。
- **`[00:55:40–00:57:15]`（镜 67 · The Qwen recipe end to end）**：千问由底座经过推理 SFT、推理 RL、模式融合与一般 RL，最终教师还可以再蒸馏。这里先介绍 Qwen3；讲者一度口误的 Coder-Next 名称在下一幕由他自行更正。 原话（`00:56:33`）：*“thinking mode fusion”*。
- **`[00:57:17–00:58:07]`（镜 68 · How many distinct questions?）**：数据策划先排直答即对、验证集近似、靠猜作对的推理样本；正式推理 RL 的确数是 3,995 对问题与核验器。冷启数据、不同题目、总生成次数不能混数。 原话（`00:57:47`）：*“just 4,000 examples”*。
- **`[00:58:09–00:59:56]`（镜 69–71 · A partial trace can still be useful）**：以提示标记让同一模型学会即答和长思考；达到预算后插入结束思考指令，继续要求给出答案。预算曲线低端仍可高于即答基线；这是讲者设问所依据的实测，并非另一位学生的发言。 原话（`00:59:24`）：*“the performance of the model kind of degrades gracefully”*。
- **`[01:00:00–01:01:08]`（镜 72 · General skills and specialist scores）**：逐阶段消融显示一般能力提升、部分数学/代码能力小幅下滑。桥本还以不确定语气回忆后续版本的取舍；数字锁在本课展示的 Qwen3-32B，不把这个回忆当作产品沿革事实。 原话（`01:00:23`）：*“things like arena hard or counterfact QA”*。

---

## Act 7 · 当做题变成改代码，谁来核验奖励 · When the Verifier Is an Environment

- **`[01:01:11–01:02:47]`（镜 73 · Coder-Next starts before the agent phase）**：讲者纠正模型名，是基于 Qwen3-Next 的 Qwen3-Coder-Next。中期训练用整库文件组成长上下文，并为 PR 检索同库上下文；这样模型以后能读懂多次打开文件的轨迹。 原话（`01:01:19`）：*“sorry I flipped the two it's coder next”*。
- **`[01:02:48–01:03:47]`（镜 74 · Text, code and recorded actions）**：网页的文字加代码被整理为 Markdown，另有合成编程问答、已有智能体在环境中跑出的轨迹、指令数据与中间补全。这里是在读训练序列，还不是让当前策略现场行动得奖。 原话（`01:03:32`）：*“filling in the middle”*。
- **`[01:03:50–01:05:33]`（镜 75 · Four specialists feed one model）**：同一起点分支训练，再蒸馏回来；网页、UX、单轮问答与软件工程各有不同的检查/训练数据。桥本联系 Branch-Train-Merge，并表示团队为何这样组织只能猜测，不把蒸馏画成直接平均参数。 原话（`01:04:08`）：*“four different uh you know agent experts”*。
- **`[01:05:36–01:06:19]`（镜 76 · An issue needs an executable world）**：从 SWE-bench 类型任务讲到根据 GitHub 构造更多可执行问题；精确规模取报告 §2.1 的约八十万个任务实例。每题的环境、前态和验收条件共同决定什么算修好。 原话（`01:05:42`）：*“construct agent environments at scale”*。
- **`[01:06:21–01:07:41]`（镜 77 · A reward jump is not necessarily a repair）**：未来修复信息进入可观察范围，导致表面成绩突升；改进防护后曲线不同。观察奖励必须回查轨迹做过什么，不能从高分直接推断新技能。 原话（`01:07:32`）：*“RLVR is only as robust as your reward”*。
- **`[01:07:43–01:09:06]`（镜 78 · A checker can accept the wrong thing）**：Lean 是讲者与学生的经验，限定于特定模式，不指称所有形式证明均不可靠。返回软件工程：SWE-bench Verified 在 SWE-Agent 框架下为 70.6%，是三十亿激活参数模型；对相关仓库题的泛化与跨领域泛化分开。 原话（`01:08:06`）：*“meant to be verified in certain modes”*。
- **`[01:09:11–01:10:22]`（镜 79 · Return to the reward）**：桥本收束到奖励的可利用性、GRPO 的更新形式，以及今日 RL 仍有噪声却已比过去容易入手。以下确实是现场收尾问答，不制造下一讲预告。 原话（`01:09:19`）：*“it's really all about the reward for RL”*。
- **`[01:10:33–01:11:12]`（镜 79–80 · Audience Q&A: a flag or another model?）**：学生问界面背后是不同模型还是提示。这里说的 Qwen3 融合模式以提示控制同一权重，和服务端把请求路由到两台模型并不相同。 原话（`01:11:07`）：*“the control mechanism in this case is in the prompt”*。
- **`[01:11:15–01:12:43]`（镜 81 · Audience Q&A: can missing mid-training prevent learning?）**：预训练完全没有代码与已经广泛覆盖代码、仓库是两种情况。后者有监督预热就可能足以采到奖励，补足中期训练仍可改善泛化。讲者拒绝对所有起点给同一种判定。 原话（`01:11:59`）：*“pre-training just doesn't have any code data”*。
- **`[01:12:49–01:13:42]`（镜 82 · Audience Q&A: what do the four experts distill on?）**：蒸馏仍需选出让各专家作答的提示，并设计给学生的数据混合。按团队分工或可简化并行研发，是桥本的解释；直接训练联合目标则能少做一次汇总。 原话（`01:13:09`）：*“a sequence of prompts”*。
- **`[01:13:52–01:14:35]`（镜 83 · Audience Q&A: is long reasoning mid-training?）**：长链监督与长上下文扩展解决不同问题，但长链也可以作为扩展数据；书、代码和合成数据同样提供足够长的上下文。避免把某个数据类型误当作阶段定义。 原话（`01:14:29`）：*“a combination of like books, code, uh synthetic data”*。
- **`[01:14:38–01:15:42]`（镜 84 · Audience Q&A: together or in sequence?）**：学生以数学、化学等领域问并训、串训及遗忘。回答用图中的实际分法：推理题进第二阶段，包含健谈程度等行为的一般对齐落到第四阶段；未给出消除遗忘的定理。原录至末句告别。 原话（`01:15:19`）：*“they get executed at stage two”*。
