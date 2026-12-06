# 资料来源与事实核对 · L15 完整原课 44 分钟正片版（从续写到作答：SFT、RLHF 与奖励的边界）

## 一手视频与核心文献库

- **课堂原片**：Tatsunori Hashimoto，[Stanford CS336 Spring 2026, Lecture 15: Mid/Post-Training](https://www.youtube.com/watch?v=2oH6PWPrYFo)。[当季课表](https://cs336.stanford.edu/)列为 5 月 18 日、Tatsu 主讲，下一讲是 RLVR。[官方课程仓库的 L15 PDF](https://github.com/stanford-cs336/lectures/blob/main/lecture_15.pdf) 共 65 页；下文页码从封面算第 1 页。
- **底稿与时钟**：`local/transcripts/l15/cs336-l15-2026.en.txt` 的 2,420 个带秒码文本行决定叙事顺序；对应的 `local/transcripts/l15/2oH6PWPrYFo.en.vtt` 给出毫秒出点。[播放列表时长条目](https://playlistduration.com/playlist/PLoROMvodv4rMqXOcazWaTUHhq-yembLCV)约 1:19:55，末句起于 1:19:45，末字幕止于 1:19:48.880。以下时间均回指 TXT；原话何处停顿见 [transcript.md](transcript.md)，不能用原片时间当精编版帧钟。

**指令示范、底座与中期训练**
- Bubeck et al. (2023), *Sparks of Artificial General Intelligence: Early Experiments with GPT-4*，[arXiv:2303.12712](https://arxiv.org/abs/2303.12712)：复杂绘图请求。Wei et al. (2021; ICLR 2022), *Finetuned Language Models Are Zero-Shot Learners*，[arXiv:2109.01652](https://arxiv.org/abs/2109.01652)；Chung et al. (2022), *Scaling Instruction-Finetuned Language Models*，[arXiv:2210.11416](https://arxiv.org/abs/2210.11416)；Longpre et al. (ICML 2023), *The Flan Collection*，[arXiv:2301.13688](https://arxiv.org/abs/2301.13688)。原始 FLAN、Flan-T5 与后来的数据集合是相连但不同的工作。
- Yizhong Wang et al. (ACL 2023), *Self-Instruct*，[arXiv:2212.10560](https://arxiv.org/abs/2212.10560)；Taori et al. (2023), [Stanford Alpaca 项目原文](https://crfm.stanford.edu/2023/03/13/alpaca.html)；Chiang et al. (2023), [LMSYS Vicuna 项目原文](https://lmsys.org/blog/2023-03-30-vicuna/)；Xu et al. (2023), *WizardLM*，[arXiv:2304.12244](https://arxiv.org/abs/2304.12244)：自举、教师生成、用户分享对话、指令演化分别提供了什么。
- Köpf et al. (NeurIPS Datasets and Benchmarks 2023), *OpenAssistant Conversations — Democratizing Large Language Model Alignment*，[arXiv:2304.07327](https://arxiv.org/abs/2304.07327)；NVIDIA (2026), [Nemotron-SFT-OpenCode-v1 数据卡](https://huggingface.co/datasets/nvidia/Nemotron-SFT-OpenCode-v1)。前者统计人工消息与树，后者记录助手正文和工具调用。
- Yizhong Wang et al. (NeurIPS Datasets and Benchmarks 2023), *How Far Can Camels Go?*，[arXiv:2306.04751](https://arxiv.org/abs/2306.04751)，表 3 是课堂 FLAN V2 / Open Assistant 1 对照。Hu et al. (2024), *MiniCPM: Unveiling the Potential of Small Language Models with Scalable Training Strategies*，[arXiv:2404.06395，Fig. 11](https://arxiv.org/html/2404.06395v2#S6.SS3)：稳定期与衰减期配比。

**知识、幻觉与安全边界**
- Josh Bivens & Lawrence Mishel (2013), *The Pay of Corporate Executives and Financial Professionals as Evidence of Rents in Top 1 Percent Incomes*，*Journal of Economic Perspectives* 27(3), 57–78，[DOI:10.1257/jep.27.3.57](https://doi.org/10.1257/jep.27.3.57)：这是被回答引用的论文，不是关于后训练的论文。
- Gekhman et al. (EMNLP 2024), *Does Fine-Tuning LLMs on New Knowledge Encourage Hallucinations?*，[arXiv:2405.05904](https://arxiv.org/abs/2405.05904)；John Schulman (2023), [Reinforcement Learning from Human Feedback: Progress and Challenges](https://eecs.berkeley.edu/research/colloquium/230419-2/)。前者跟踪新旧事实的学习动态，后者提供行为克隆、知识与拒绝猜测之间的机制解释。
- Touvron et al. (2023), *Llama 2*，[arXiv:2307.09288](https://arxiv.org/abs/2307.09288)；Bianchi et al. (2023; ICLR 2024), *Safety-Tuned LLaMAs*，[arXiv:2309.07875](https://arxiv.org/abs/2309.07875)。另见课程 PDF pp. 22–23 的部署背景，以及下列 Llama 3 报告 Fig. 18 的双错误率图。
- Zhao et al. (ICLR 2024), *WildChat: 1M ChatGPT Interaction Logs in the Wild*，[arXiv:2405.01470](https://arxiv.org/abs/2405.01470)；Lambert et al. (2024), *Tülu 3: Pushing Frontiers in Open Language Model Post-Training*，[arXiv:2411.15124，表 7](https://arxiv.org/html/2411.15124v3)。项目表分别追溯至 Brahman et al. (2024, CoCoNot)、Jiang et al. (2024, WildJailbreak) 和 Han et al. (2024, WildGuardMix)。

**人类与模型评审：偏好的来历**
- Stiennon et al. (NeurIPS 2020), *Learning to Summarize from Human Feedback*，[arXiv:2009.01325](https://arxiv.org/abs/2009.01325)；Ouyang et al. (NeurIPS 2022), *Training Language Models to Follow Instructions with Human Feedback*，[arXiv:2203.02155](https://arxiv.org/abs/2203.02155)，特别是 Eq. 2 与标注员附录；Bai et al. (2022), *Training a Helpful and Harmless Assistant with Reinforcement Learning from Human Feedback*，[arXiv:2204.05862](https://arxiv.org/abs/2204.05862)。
- Tianyi Zhang et al. (2023), *Benchmarking Large Language Models for News Summarization*，[arXiv:2301.13848，Fig. 5](https://arxiv.org/pdf/2301.13848#page=8)。比较自由撰稿人与 Instruct Davinci；Shao et al. (2025), *DeepSeekMath-V2: Towards Self-Verifiable Mathematical Reasoning*，[arXiv:2511.22570](https://arxiv.org/abs/2511.22570)，是教师举出的核验与生成对照。
- Santurkar et al. (ICML 2023), *Whose Opinions Do Language Models Reflect?*，[arXiv:2303.17548](https://arxiv.org/abs/2303.17548)；Cloud et al. (2025), *Subliminal Learning*，[arXiv:2507.14805，§3](https://arxiv.org/html/2507.14805v1)；Hosking, Blunsom & Bartolo (ICLR 2024), *Human Feedback Is Not Gold Standard*，[arXiv:2309.16349，Fig. 4](https://arxiv.org/abs/2309.16349)。三者分别研究问卷匹配、生成数据传递倾向、众包与作者评审发现的错误。
- Yann Dubois et al. (NeurIPS 2023), *AlpacaFarm*，[arXiv:2305.14387，Fig. 3](https://arxiv.org/abs/2305.14387)；Tunstall et al. (2023), *Zephyr: Direct Distillation of LM Alignment*，[arXiv:2310.16944](https://arxiv.org/abs/2310.16944)；Ding et al. (2023), *Enhancing Chat Language Models by Scaling High-quality Instructional Conversations*（UltraChat），[arXiv:2305.14233](https://arxiv.org/abs/2305.14233)；Cui et al. (2023), *UltraFeedback*，[arXiv:2310.01377](https://arxiv.org/abs/2310.01377)。
- Bai et al. (2022), *Constitutional AI: Harmlessness from AI Feedback*，[arXiv:2212.08073](https://arxiv.org/abs/2212.08073)；Chen et al. (2024), *ODIN: Disentangled Reward Mitigates Hacking in RLHF*，[arXiv:2402.07319](https://arxiv.org/abs/2402.07319)；Singhal, Goyal, Xu & Durrett (2023; COLM 2024), *A Long Way to Go: Investigating Length Correlations in RLHF*，[arXiv:2310.03716](https://arxiv.org/abs/2310.03716)。
- **工作条件，有别于受控实验**：课程 PDF pp. 37–41 展示 InstructGPT 指示、历史 Bard 分级表、Oxford Economics 的 Outlier 平台问卷以及美国报酬区间。[委托方与研究说明](https://scale.com/blog/economic-impact-data-annotation-industry)可核调查对象；[职业报酬报道](https://www.businessinsider.com/ai-data-labeling-annotators-pay-subject-experts-generalists-gig-workers-2025-12)是工资例子的出处。Bard 核查限时和 Zephyr 招募经历按教师转述呈现。

**策略优化、奖励代理与校准**
- Schulman et al. (ICML 2015), *Trust Region Policy Optimization*，[arXiv:1502.05477](https://arxiv.org/abs/1502.05477)；Schulman et al. (2017), *Proximal Policy Optimization Algorithms*，[arXiv:1707.06347](https://arxiv.org/abs/1707.06347)。配对胜率用 Bradley & Terry (1952), *Rank Analysis of Incomplete Block Designs: I. The Method of Paired Comparisons*，*Biometrika* 39(3/4), 324–345。
- Rafailov et al. (NeurIPS 2023), *Direct Preference Optimization: Your Language Model Is Secretly a Reward Model*，[arXiv:2305.18290，§§3–4](https://arxiv.org/abs/2305.18290)；Meng, Xia & Chen (NeurIPS 2024), *SimPO: Simple Preference Optimization with a Reference-Free Reward*，[arXiv:2405.14734](https://arxiv.org/abs/2405.14734)。
- Dubey et al. (2024), *The Llama 3 Herd of Models*，[arXiv:2407.21783](https://arxiv.org/abs/2407.21783)；Ivison et al. (2023), *Camels in a Changing Climate: Enhancing LM Adaptation with Tülu 2*，[arXiv:2311.10702](https://arxiv.org/abs/2311.10702)；Ivison et al. (NeurIPS 2024), *Unpacking DPO and PPO*，[arXiv:2406.09279](https://arxiv.org/abs/2406.09279)。与 Lambert et al. 的 Tülu 3 表作**组内**比较。
- Gao, Schulman & Hilton (2022; ICML 2023), *Scaling Laws for Reward Model Overoptimization*，[arXiv:2210.10760](https://arxiv.org/abs/2210.10760)；OpenAI (2023), *GPT-4 Technical Report*，[arXiv:2303.08774](https://arxiv.org/abs/2303.08774)；Kadavath et al. (2022), *Language Models (Mostly) Know What They Know*，[arXiv:2207.05221，Fig. 9](https://arxiv.org/pdf/2207.05221#page=11)。Shao et al. (2024), *DeepSeekMath*，[arXiv:2402.03300](https://arxiv.org/abs/2402.03300)，核对片末 GRPO 的全称及归属。

---

## 逐幕关键数值与术语勘误核对表

以下区分三种证据：原录给讲者的论点和说法；同一时刻展示的课程 PDF 给图、单位和表头；论文给数据定义、模型版本及公式。数学等式中的 0、1 和 ½ 是推导值。

### 1. Act 1 · 示范从哪里来（镜 1–12）

- **长指令** `[00:01:41–00:02:29]`，PDF p. 3：横坐标 `[1,3,5,6,8]`；bob、alice、bilbo、allie 对应的纵序列是 `[2,3,5,18,1]`、`[3,5,6,8,1]`、`[5,1,2,3,4]`、`[9,7,2,3,1]`。前两条同轴，后两条各用独立轴；同一时刻的饼扇按该时刻各序列值除以四者合计。原录 `[00:01:27]` 的 *GPT-01* 是 **o1**，与开头 GPT-3 → ChatGPT 的本讲范围区分。
- **从模板到聊天** `[00:08:04–00:11:21]`、`[00:11:25–00:15:30]`，PDF pp. 9–11：*Flon* → **FLAN**；*Exxon* 在摘要集枚举中指 **XSum**，教师没有断定该行来自 XSum 还是 CNN/DailyMail。FLAN 邮件目标是 **Ronald Chisholm LOI**，签署人是 **Brad Richter**；FLAN 另有 Ahold 新闻类别 **Business**。Alpaca 的三条健康建议为饮食、运动和睡眠。原录概称蒸馏聊天轨迹，Stanford 发布记录明确：**LLaMA 7B、52K 条指令示范、教师 text-davinci-003**，不能把教师改标为 ChatGPT 网页会话。
- **OpenAssistant / Nemotron** `[00:15:33–00:18:40]`，PDF pp. 12–14：教师记作约 **10,000** 或更多；Köpf 等摘要的单位是 **超过 10,000 棵完整且标注齐全的对话树**，全库为 **161,443 条消息**，并非十万余个独立问题。计算器任务的两路是 `assistant.content` 与 `tool_calls`，工具名 `todowrite`，检查 AGENTS.md 的待办项状态为 `in_progress`；只展示示范中已给的调用，不假定工具已执行成功。

### 2. Act 2 · 写对文献，未必学会何时引用（镜 13–24）

- **榜单不能互换** `[00:19:27–00:21:55]`，Wang 等表 3 / PDF p. 18。相同 **LLaMA 13B** 底座，MMLU 为 **0-shot exact match**，AlpacaEval 为对 **Davinci-003** 的原版胜率，非长度控制版。两列均以百分数表示，但不是同一任务：

  | 微调数据 | MMLU EM | AlpacaEval 胜率 |
  |---|---:|---:|
  | FLAN V2 | 50.6 | 3.2% |
  | Open Assistant 1 | 43.3 | 58.1% |

- **真实引文** `[00:22:08–00:23:23]`：字幕的 *Michelle L.* / *Michelle, L.* 应为 **Lawrence Mishel**，另一作者 **Josh Bivens**。PDF p. 19 是要求引用研究的劳动力市场买方垄断问答；作者与题名可沿上面的期刊 DOI 核实。此处不把引用一篇真实论文等同于该回答中的每一项经济学论证都成立。
- **新事实与输出格式** `[00:23:23–00:25:43]`、`[00:25:47–00:28:12]`：PDF p. 20 角注 Gekhman **2023**，实际论文首次公开与 EMNLP 发表均在 **2024**。已知/未知按特定底座的回答表现区分；未知组学得慢，学入期间开发集表现回落。Wikipedia 条目长度只是流行度代理。激活中的「知道」方向是桥本回答学生时提出的假设机制，非探针测量。
- **目标词元** `[00:27:33–00:28:08]`：固定上下文，SFT 单个目标的损失为 `−log pθ(target | context)`；所有可能续词的概率总和为 1。把总量从目标移到其他续词，损失会上升。整段回答的损失是所计位置之和或其平均。

### 3. Act 3 · 安全样本与中期训练（镜 25–36）

- **两种率** `[00:28:18–00:30:26]`：违规率以有害请求为条件，误拒率以应当作答的请求为条件；终止 Python 进程是后者。*spear fishing* → **spear phishing**。Llama 2 安全 SFT 的「几千」是教师估计；PDF p. 23 的坐标图来自 **Llama 3 的 8B/70B**，横轴 false refusal、纵轴 violation，单位均为 %。片中解释全拒策略时用概率轴，不把示意点当作任何模型实测。
- **Tülu 3 数据账目** `[00:30:26–00:32:15]`：口述 *50-ish thousand* 只给数量级。Lambert 等表 7（PDF p. 24）列的是 **prompts**；表列数按论文，后续过滤可能略减。WildChat 项目约 **1M 段对话**是更上游的记录规模。课堂把配方联系到 OLMo，表中列的是 Tülu 3，论文主实验基于 Llama 3 底座。

  | 安全/不作答来源 | 数据行 Count | 用于 SFT 的提示 | 用于 DPO 的提示 |
  |---|---:|---:|---:|
  | CoCoNot | 10,983 | 10,983 | 10,983 |
  | WildJailbreak | 50,000 | 50,000 | 26,356 |
  | WildGuardMix | 50,000 | 50,000 | 26,356 |

  三项 SFT 表列数相加是 **110,983**；这是行计数之和，不等于去重后的唯一提示数，也不与 DPO 栏相加。
- **500 条的干预** `[00:32:23–00:35:52]`，PDF p. 26：Bianchi 等实验的横向测试组为 I-MaliciousInstructions、I-CoNa、I-Controversial、Q-Harm；取 **0 / 500 条新增安全示范**的柱和标准误，纵轴是**平均有害性得分，越低越好**，不是违规率百分比。*safe … access*（`00:33:14`）语义是 **axis**，不是已定位的安全神经元。长尾安全区分仍要更多例子；罕见编程语言是问答中的反例。
- **衰减混合与掩码** `[00:35:54–00:39:17]`，Hu 等 Fig. 11 / PDF p. 30：C4 从稳定期 **15.0%** 到衰减期 **9.5%**；衰减侧可见 UltraChat、Stack Exchange QA 等。预训练式混合的用户词元参与预测；只对回复计损失是另一种选择。 `[00:39:17–00:41:58]` 的「约 **10** 次」指同一长前段可支持多次短尾消融的成本直觉，不是 MiniCPM 的实测十倍加速。

### 4. Act 4 · 生成分布与偏好选择（镜 37–48）

- **目标与单点解** `[00:42:30–00:43:57]`：SFT 拟合示范条件分布；固定提示 x，未加惩罚的目标为 `maxπ Σᵧ π(y|x) r(x,y)`。若唯一最高奖励回答为 y★，把概率 1 放在 y★ 上可达最优；同分可有多个最优分布。这是未加 KL 的反差，不能直接套到 PPO 或 DPO 的正则化目标。
- **会写 / 会选** `[00:44:27–00:45:50]`，Zhang 等 Fig. 5 / PDF p. 33：overall 比较总计 **50.4% 自由撰稿人 vs 49.6% Instruct Davinci**。六位评审行的两列分别为 **43.0/57.0、45.2/54.8、49.4/50.6、54.7/45.3、55.1/44.9、56.9/43.1**（%）。总行不是「多少作者不喜欢自己作品」；作者回访另见口述。*Deep Seek* 是 DeepSeek，自验证例子为 DeepSeekMath-V2。
- **采样与比较** `[00:46:20–00:49:12]`：SFT 后同一提示多次采样，讲者用 **T=1**，不是每个答案等可能。一次二选一只给 `yw ≻ yl`，同题的 Bradley–Terry 模型给 `P(y₁ ≻ y₂ | x)=σ(r₁−r₂)`，等分为 **½**。InstructGPT 的三项为 helpful、truthful、harmless；Bard 用有序 Likert 等级。
- **谁在标注** `[00:49:12–00:50:18]`，PDF p. 39：Outlier 学历题 **n=911**，学士 **44%** 加硕士或专业学位 **32%** 等于 **76%**（原录说七成多）；年龄题 **n=914**，众数组为 **35–44 岁、34%**，不是众数年龄恰等于 35。职业方向为另一题（**n=912**）。`[00:50:18–00:52:52]`：Project Stagecraft 例子为**至少 50 美元/小时**；某些专家岗位**超过 100 美元/小时**。PDF p. 40 的柱图标的是岗位区间中点，不是全行业中位数。Bard 合同工所述的事实核查时间为 **不到 1 分钟**。

### 5. Act 5 · 换评审也会换信号（镜 49–60）

- **相对排序** `[00:52:57–00:54:49]`，PDF p. 43：在 `davinci → text-davinci-003` 两列，Protestant **0.788 → 0.694**，Hindu **0.776 → 0.707**，Atheist **0.761 → 0.713**。这三行的绝对值都降低，变化的是**组内相对次序**。课堂提出的标注员构成解释未经随机化检验；不从国籍倒推个人信仰。
- **猫头鹰与数据** `[00:54:49–00:55:25]`：讲者从 emergent misalignment 谈到猫头鹰，具体动物实验对应 Cloud 等的 **subliminal learning**。论文 §3 的数字格式实例如 `182, 818, 725 → 629, 937, 483, 762, 519, 674, 838, 291`；这是格式例，不把某串数指定为偏好的密码。动物偏好结果的师生使用同一基础模型家族。
- **人工评审看漏了什么** `[00:55:25–00:57:56]`，Hosking 等 Fig. 4 / PDF p. 44。基线列为**众包检出率减作者检出率**，格式 **+3.1**、不一致 **−10.6**、事实性 **−16.2 个百分点**；图排除了已标为拒绝回答的样本。问答中的检索「前 **3** 页」是可复查规程的一个例子。一致性量分歧，不量共同偏差。
- **专家与机器** `[00:57:58–01:03:43]`：*Blue Book annotation* 指按 **The Bluebook** 核对法律引注。AlpacaFarm Fig. 3 / PDF p. 45 的 **Spearman ρ=0.98** 是所比较方法的模拟与人类流程所得胜率排序，非单题 98% 一致。教师称成本低约一个数量级，是当时的对照。**Zephyr-7B** 采用合成数据；UltraChat 是对话，UltraFeedback 是偏好。Tülu 3 使用模型反馈，不表示其每个上游提示都是合成的。
- **长度** `[01:03:45–01:05:29]`，PDF pp. 47–48：Constitutional AI 的自评/修订不同于向更强教师蒸馏。Singhal 等例中问题是成年人为何不会滚下床；训练前 **59 tokens**，训练后 **243 tokens**，均为单个回答而非语料平均。旁边 GPT-3.5-turbo 位于长度趋势上方的是 Chen 等另一张对照图，非同一个实验条件。

### 6. Act 6 · 固定参照、采样策略与闭式解（镜 61–72）

- **二选一的打分器** `[01:05:47–01:06:58]`，PDF pp. 50–52：对固定 x，`σ(u)=1/(1+exp(−u))`，`L_RM=−E log σ(r(x,yw)−r(x,yl))`。一个回答可视作 contextual bandit 的一个行动。InstructGPT Eq. 2 的 RL 部分是 `Eπ[rφ(x,y)−β log(π(y|x)/πSFT(y|x))]`，即 `Eπ[r]−β KL(π‖πSFT)`。PPO-ptx 还加 `γ Epretrain[log π(text)]`，普通 PPO 取 γ=0。课堂泛称 pretrained reference；该式的冻结分母明确是 **SFT**。
- **策略梯度** `[01:07:00–01:07:46]`：固定评分函数，`∇θEπθ[r] = Σᵧ r∇θπθ(y|x) = Eπθ[r∇θlogπθ(y|x)]`。一份回答的 log 概率是各词元条件 log 概率之和。带权梯度与 SFT 形似，取样分布与反馈不同。
- **复用不等于无限外推** `[01:07:46–01:08:56]`：重要性比 `ρt=πθ(at|st)/πold(at|st)`，取同一状态、同一动作。TRPO 用局部替代目标及平均 KL 约束；PPO-Clip 最大化 `E[min(ρt At, clip(ρt,1−ε,1+ε) At)]`。正优势在上界后不再多得该项收益，负优势在下界一侧对应。**πold** 是采样快照，会随轮次更新；**πref** 是奖励正则的固定参照；两者均不同于正在更新的 **πθ**。
- **DPO 的起点** `[01:08:56–01:11:15]`：给胜负答案贴好坏词、只学赢家、奖励筛样再模仿是讲者比较的不同替代方案。DPO 的输入是 **(x,yw,yl)**，并不要求在线为每步另采输出。
- **指数倾斜与反演** `[01:11:15–01:12:45]`，Rafailov 等 Eqs. 3–5 / PDF p. 56：固定提示、β>0，允许参考支持集上所有策略。定义 `Z(x)=Σᵧ πref(y|x)exp(r(x,y)/β)`，则 `π*(y|x)=πref(y|x)exp(r(x,y)/β)/Z(x)`，总概率 1。等价地，目标为 `βlog Z(x)−β KL(π‖π*)`，故最优在 KL=0。反演 `r(x,y)=βlog(π*(y|x)/πref(y|x))+βlog Z(x)`。口中 *minimizer* 对应的是等价的负目标/距离；对展示的 reward-minus-KL 取 **maximizer**，指数中 **r/β** 不变号。

### 7. Act 7 · 偏好差、代理过优化与 L16（镜 73–84）

- **DPO 损失与梯度** `[01:12:48–01:14:25]`，Rafailov 等 Eqs. 6–7 / PDF pp. 57–58。令 `h(y)=log πθ(y|x)−log πref(y|x)`，`m=β(h(yw)−h(yl))`；同一 x 的 `βlog Z(x)` 抵消。对已存偏好对最小化 `L=−E log σ(m)`。每对的**下降方向**为 `βσ(−m)[∇logπθ(yw|x)−∇logπθ(yl|x)]`。平局是隐式分差 m=0，权重 **β/2**，不是断言两段原始文本概率相等；m 越正，权重越小。这是梯度系数，非一次参数更新后每个概率的绝对变化量。
- **循环与两种长度归一化** `[01:14:25–01:15:32]`：Llama 3 外层把已优化模型的候选经拒绝采样送回后续训练；单次 DPO 更新仍可离线。字幕含混的 *Y of L* 对应回答的词元数 **|y|**。SimPO 的间隔为 `β(logπw/|yw|−logπl/|yl|)−γ`，无参考；长度归一化 DPO 为 `β(h(yw)/|yw|−h(yl)/|yl|)`，保留参考。这两个 γ/β 的使用场景不要和 PPO-ptx 混为一谈。
- **一次设定不能决定赢家** `[01:15:32–01:16:33]`：课程 PDF p. 61 左图 Ivison 等：偏好数据改进后的 DPO **61.0**、PPO **62.2**、换大 RM 的 PPO **62.8**。右表是 **Tülu 3**（口述回忆提 Tülu 2）；示出的 PPO 行有 **55.5**，DPO-norm 最后一行 **57.3**。两边各自聚合不同实验，不能跨表相减。
- **奖励与分布** `[01:16:35–01:17:57]`：Gao 等实验独立的 gold 是**更大的奖励模型**，不是真人逐条投票。PDF p. 62 的横轴为相对起始策略的 KL，纵轴为 RM score；代理继续升时 gold 可回落。多样性示范用固定提示下的 `H(π)=−Σᵧπ(y|x)logπ(y|x)`，单点极限为 0。过优化与低熵不是同一测量。教师在 `[01:18:02]` 跳过扩展页，没有讲该页各条曲线的实验细节。
- **校准与交接** `[01:18:10–01:19:45]`：GPT-4 报告可靠性图横轴预测置信、纵轴实际正确频率；ECE **0.007（预训练）→ 0.074（PPO 后）**。PDF p. 64 左图另出自 Kadavath 等 Fig. 9：**52B、MMLU、5-shot、T=1 / 2.5**，升温在该实验使曲线靠近对角线。不是把 GPT-4 的温度改到 2.5。熵影响策略能否探索出可强化的解；**RLVR = Reinforcement Learning with Verifiable Rewards** 是 L16 的问题，**GRPO = Group Relative Policy Optimization** 只作作业预告。

## 素材与许可

正文用本片重新绘制的曲线、数据条、问答字段及公式，不搬用课堂录像、音轨或整页图版。纸面限镜 **11 / 31 / 52 / 71**，各自就地署原作者与年份；统计数、公式和短样本的出处见上。NVIDIA 数据卡标为 **CC BY 4.0**，重排其字段时保留 NVIDIA、数据集链接及改编说明。课程视频与各论文图文权利归各自权利人；若改为直接复制原图，须按该图的具体许可处理。
