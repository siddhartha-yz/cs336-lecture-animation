# 资料来源与事实核对 · CS229 L18（Reinforcement Learning II & Reasoning in LLMs: PPO, Long Chain-of-Thought & RLVR）

## 一手课堂原录与官方课程笔记

- **一手视频原录**：Tengyu Ma（马腾宇），[Stanford CS229: Machine Learning · Spring 2026 · Lecture 20 (Final Lecture of Quarter): Policy Gradient, PPO, CISPO, Chain-of-Thought & RLVR](https://www.youtube.com/watch?v=J7CossjMvEg)，总时长 `01:18:48`（`4,728s`）。本地人工精校英文字稿 `local/transcripts/cs229-spring2026/cs229-l20-spr26.en.txt`（2,598 行，`[00:00:05]`–`[01:18:48]`；官方人工英文字幕）。
- **一手官方课程笔记**：Tengyu Ma & Andrew Ng，[Stanford CS229 Lecture Notes (`main_notes.pdf`, Spring 2026 Edition)](https://cs229.stanford.edu/main_notes.pdf)（本地存档 `local/sources/cs229/main_notes.pdf`，278 PDF 页；纯文本 `local/sources/cs229/main_notes.txt`，15,901 行）。页码换算：`PDF 页码 = 印刷页码 + 1`。本讲直接锚定：
  - **Ch. 21 Policy Gradient and its Variants — §21.1 REINFORCE**：印刷 pp. 258–263 / PDF pp. 259–264（有限时域轨迹 $\tau$、Eq. 21.1–21.2 期望回报 $\eta(\theta)$、Eq. 21.3–21.8 对数导数技巧与转移概率消去、Eq. 21.9 与 Footnote 2 零期望得分恒等式 $\mathbb{E}_{x\sim p_\theta}[\nabla_\theta \log p_\theta(x)] = 0$、Eq. 21.10 全期望定律与马尔可夫性推出 Reward-to-Go、Eq. 21.11 状态基线无偏性、Footnote 3 `1000+1 / 1000-2` 巨幅方差缩减算例、Algorithm 7 与 Eq. 21.12–21.13 基线最小二乘拟合、Footnote 4 实践去 $\gamma^t$ 说明）；
  - **Ch. 21 Policy Gradient and its Variants — §21.2 PPO**：印刷 pp. 263–265 / PDF pp. 264–266（同策略样本浪费痛点、Eq. 21.14–21.16 局部似然比 $r_t(\theta)$ 与重要性加权局部代理 $J_{\mathrm{IS}}(\theta)$、优势估计 $\hat{A}_t = R_{\ge t} - V_{\mathrm{old}}(s_t)$ 与 KL 正则化、Eq. 21.17–21.19 PPO 截断代理 $C_t(\theta) = \min(r_t(\theta)\hat{A}_t, \mathrm{clip}_{[1-\epsilon_{\mathrm{clip}}, 1+\epsilon_{\mathrm{clip}}]}(r_t(\theta))\hat{A}_t)$ 与正负优势四象限解析、GAE 衔接）；
  - **Ch. 18 Reasoning in LLMs — §18.1 Chain of thoughts**：印刷 pp. 220–221 / PDF pp. 221–222（Roger `5 + 2 × 3 = 11` 网球算例、自回归多步算力与工作记忆机理、Few-Shot CoT 格式 $(x^{(1)}, z^{(1)}, a^{(1)}), \dots, x$ 与 Zero-Shot CoT `"Let's think step by step"`）；
  - **Ch. 18 Reasoning in LLMs — §18.2 RLVR with long chain-of-thought reasoning**：印刷 pp. 221–225 / PDF pp. 222–226（RLVR 范式、Figure 18.1 OpenAI o1 双计算轴与 DeepSeek-R1-Zero 0–10,000 步 AIME 准确率及平均响应长度飙升曲线、LLM 有限时域 MDP 形式化 $s_t = (x, y_{<t}), a_t = y_t, s_{t+1} = (x, y_{\le t})$、终端二元验证器 $R(x, y) \in [0, 1]$、Eq. 18.1–18.2 目标与 KL 正则化、Eq. 18.3–18.6 词元级策略梯度与 PPO、Eq. 18.7–18.8 GRPO 组相对优势 $\hat{A}_i = (R_i - \bar{R})/(s_R + \epsilon)$、Eq. 18.9 与 Footnote 1 单侧 CISPO `stopgrad` 目标函数）。
- **逐镜定位对应**：全部 60 镜（`s01`–`s60`）逐一映射至 [transcript.md](transcript.md) 与 [storyboard.md](storyboard.md)。

## 经典与前沿学术文献出处（均锚定课堂原述与官方笔记 Bibliography）

- **策略梯度、GAE 与 PPO**：
  - John Schulman, Philipp Moritz, Sergey Levine, Michael Jordan & Pieter Abbeel（2016），*High-Dimensional Continuous Control Using Generalized Advantage Estimation*，ICLR 2016（`main_notes.pdf` p. 265, p. 275）。
  - John Schulman, Filip Wolski, Prafulla Dhariwal, Alec Radford & Oleg Klimov（2017），*Proximal Policy Optimization Algorithms*，arXiv:1707.06347（课堂 `[00:23:42]` 起详述；`main_notes.pdf` p. 263, p. 275）。
- **思维链提示（Few-Shot & Zero-Shot CoT）**：
  - Jason Wei, Xuezhi Wang, Dale Schuurmans, Maarten Bosma, Brian Ichter, Fei Xia, Ed H. Chi, Quoc V. Le & Denny Zhou（2022），*Chain-of-Thought Prompting Elicits Reasoning in Large Language Models*，NeurIPS 2022（课堂 `[00:58:34–00:59:27]`；`main_notes.pdf` p. 221, p. 276）。
  - Takeshi Kojima, Shixiang Shane Gu, Machel Reid, Yutaka Matsuo & Yusuke Iwasawa（2022），*Large Language Models are Zero-Shot Reasoners*，NeurIPS 2022（课堂 `[00:59:32–01:00:25]`；`main_notes.pdf` p. 221, p. 272）。
- **推理模型、RLVR、GRPO 与 CISPO**：
  - OpenAI（2024），*Learning to Reason with LLMs*（o1 报告，train-time RL compute 与 test-time thinking compute 双轴扩展；`main_notes.pdf` p. 221–222 Fig. 18.1a, p. 274）。
  - Zhihong Shao et al.（2024），*DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models*，arXiv:2402.03300（GRPO 原论文；`main_notes.pdf` p. 224, p. 275）。
  - DeepSeek-AI（2025），*DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning*，arXiv:2501.12948（DeepSeek-R1-Zero 纯 RLVR 轨迹与长度涌现；课堂 `[00:57:54]`、`[01:14:14]`；`main_notes.pdf` pp. 221–224 Fig. 18.1b, p. 271）。
  - MiniMax（2025），*MiniMax-M1: Scaling Test-Time Compute Efficiently with Lightning Attention*，arXiv:2506.13585（CISPO 算法原论文；课堂 `[00:51:20–00:56:07]`；`main_notes.pdf` p. 225 Eq. 18.9 & Footnote 1, p. 273）。

## 逐幕关键数值、符号与字幕勘误核对表

### Act 1 · Policy Gradient, Zero-Score Lemma & Reward-to-Go（镜 01–10；原片 `00:00:05–00:17:07` + `main_notes.pdf` pp. 258–262）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的含义与精确数值 |
|---|---|---|
| `00:00:06–00:00:46` | 讲次定位与议程 | 本季最后一讲（Final Lecture of Quarter）：Policy Gradient 收尾 → PPO / CISPO → LLM Long CoT & RLVR。 |
| `00:01:08–00:02:48`；Notes pp. 258–260 | REINFORCE 公式 | $\eta(\theta) = \mathbb{E}_{\tau \sim P_\theta}[\sum_{t=0}^{T-1}\gamma^t R(s_t, a_t)]$；不可直接交换 $\nabla_\theta$ 与 $\mathbb{E}$，且无法用 VAE 重参数化技巧；对数导数使 $\log \mu(s_0)$ 与 $\log P_{s_t a_t}(s_{t+1})$ 梯度归零。 |
| `00:04:09–00:08:12`；Notes p. 261 Eq. 21.9 | 零期望得分与字幕勘误 | $\mathbb{E}_{x\sim p_\theta}[\nabla_\theta \log p_\theta(x)] = \nabla_\theta(1) = 0$。原字幕 `00:06:51`、`00:14:23` 将 `weighting` 误写为 `waiting`，定稿按数学原意核正为 **weighting**。 |
| `00:08:13–00:15:54`、`00:20:38–00:21:47`；Notes p. 261 Eq. 21.10 | Reward-to-Go 与学生追问 | 全期望定律固定历史 $(s_0, a_0, \dots, s_t)$ 后，过去回报和成为常数可提至内层期望之外，而非误用 $\mathbb{E}[AB] = \mathbb{E}[A]\mathbb{E}[B]$；再由马尔可夫性得内层期望为 $0$，仅留 $R_{\ge t}$。 |

### Act 2 · Baselines, Variance Reduction & On-Policy Bottleneck（镜 11–20；原片 `00:17:07–00:29:25` + `main_notes.pdf` pp. 262–264）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的含义与精确数值 |
|---|---|---|
| `00:17:35–00:20:30`、`00:22:25–00:23:35` | 课堂实数与学生追问 | 回报 `10` vs `11` 减去基线 `10.5` → `-0.5` vs `+0.5`；状态 1（`[10, 11]`）减 `10.5`、状态 2（`[0, 1]`）减 `0.5`，归至同尺度；原字幕 `00:19:09` 将 `control variates` 误写为 `control variance`，定稿核正为 **control variate**。 |
| Notes p. 262 Footnote 3 & p. 263 Alg. 7 | 千级方差坍缩与算法 7 | 回报 `1000+1 = 1001` 与 `1000-2 = 998`、得分 `z` 与 `-z`：无基线在 `+1001z` 与 `-998z` 间摆动，减 `1000` 后缩为 `+z` 与 `+2z`（均值同为 `1.5z`）。Algorithm 7 以最小二乘拟合 $B(s_t) \approx V^{\pi_\theta}(s_t)$。 |
| `00:26:39–00:29:25`；Notes p. 263 | 同策略单步浪费 | 示例批次 `120` 条轨迹；更新一步 $\theta$ 后旧轨迹即过期，无法做第 2 步更新；采样与切换开销极高。 |
| `00:23:42–00:24:59` | PPO 科学审慎声明 | 讲者明确指出 PPO 的理论解释尚非完全无懈可击，开源界对后训练稳定化尚未达成唯一共识。 |

### Act 3 · Importance Sampling & PPO Clipping（镜 21–30；原片 `00:29:25–00:51:20` + `main_notes.pdf` pp. 264–265）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的含义与精确数值 |
|---|---|---|
| `00:30:33–00:35:41`；Notes p. 264 Eqs. 21.15–21.16 | 重要性采样与局部代理 | 动作部分以 $r_t(\theta) = \pi_\theta(a_t\mid s_t)/\pi_{\theta_{\text{old}}}(a_t\mid s_t)$ 精确校正；状态访问分布近似沿用 $d_{\theta_{\text{old}}, t}$，故策略必须保持近端邻域内。 |
| `00:39:18–00:48:59`；Notes p. 265 Eqs. 21.18–21.19 | PPO 四象限与实数验算 | 紧凑式 $C_t(\theta) = \min(r_t\hat{A}_t, \mathrm{clip}_{[1-\epsilon_{\mathrm{low}}, 1+\epsilon_{\mathrm{high}}]}(r_t)\hat{A}_t)$；原字幕 `00:44:30` 与 `00:46:58` 将 `min` 误写为 `mean`，按数学定义核正为 **minimum**。课堂实数：$\epsilon_{\mathrm{low}} = 0.2$、$\epsilon_{\mathrm{high}} = 0.28$；$\hat{A}_t > 0$ 时 $r_t = 10$ 落入常值截断 $1.28\hat{A}_t$（零梯度），$r_t = 0.5$ 选中未截断 $0.5\hat{A}_t$（保留梯度）。 |
| `00:49:01–00:51:20` | 不对称裁剪与多样性 | 放宽 $\epsilon_{\mathrm{high}}$（如 `0.28`）加速好动作学习；收紧 $\epsilon_{\mathrm{low}}$（如 `0.2`）防止过度惩罚坏动作导致多样性丧失、塌缩至局部极小。 |

### Act 4 · CISPO & Chain of Thought（镜 31–40；原片 `00:51:20–01:02:39` + `main_notes.pdf` pp. 220–221, 225）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的含义与精确数值 |
|---|---|---|
| `00:51:20–00:56:16`；Notes p. 225 Eq. 18.9 | CISPO 与比值爆炸 | MiniMax-M1 (2025) 提出，讲者课题组主力算法；$\mathcal{L}_{\mathrm{CISPO}} = -\mathbb{E}_{i,t}[\mathrm{stopgrad}(\min\{r_t^{(i)}(\theta), \epsilon_{\mathrm{high}}\})\hat{A}_i \log \pi_\theta(y_t^{(i)}\mid x, y_{<t}^{(i)})]$；课堂举例概率比值 `0.6 / 0.2 = 3`、`0.6 / 0.01 = 60`；负优势侧仍持续更新，实践中可能伴随一定多样性下降。 |
| `00:56:36–01:00:25`；Notes pp. 220–221 | CoT、Roger 算例与零样本增益 | Roger 网球：`5` 球 + `2` 筒 × `3` 球 → `2 × 3 = 6`, `5 + 6 = 11`；Few-Shot CoT（Wei et al. 2022，示例 `3` 个样本）；Zero-Shot CoT（Kojima et al. 2022，`"Let's think step by step"`，课堂原述准确率提升 `5%`、`10%` 乃至 `20%+`）。 |
| `01:00:27–01:02:39` | SFT 瓶颈与真实思考特征 | 开源模型真实思考词元充满回溯、简写、质疑与反思；相关研究发现过于精简的推导反而降低模型表现，人工标注难以规模化。 |

### Act 5 · RLVR, Token MDP & GRPO（镜 41–50；原片 `01:02:39–01:13:18` + `main_notes.pdf` pp. 221–224）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的含义与精确数值 |
|---|---|---|
| Notes pp. 221–222 Fig. 18.1 | 双计算扩展轴 | OpenAI o1 (2024) train-time RL 与 test-time compute 扩展；DeepSeek-R1-Zero (2025) `0–10,000` 步内 AIME `pass@1 / cons@16` 上升，平均响应长度同步攀升至 `10,000+` tokens。 |
| `01:03:47–01:08:50`；Notes pp. 222–223 | LLM MDP 与终端验证 | $s_t = (x, y_{<t})$、$a_t = y_t$、$s_{t+1} = (x, y_{\le t})$（完全确定性拼接）；仅终态给二元奖励 $R(x, y) \in \{0, 1\}$；以 XML `<answer>...</answer>` 标签与确定性解析器提取校验；Eq. 18.2 KL 约束项（早期关键、当前是否必需存讨论）。 |
| `01:10:47–01:13:18`；Notes p. 224 Eqs. 18.7–18.8 | GRPO 八路算例 | 每题采样 `G = 8` 条轨迹：困难题 `(1,0,0,0,0,0,0,0)` → $\bar{R} = 1/8$ → `+7/8` 与 `-1/8`；中等题四 `1` 四 `0` → $\bar{R} = 0.5$ → `+0.5` 与 `-0.5`；标准 GRPO 进一步除以标准差 $s_R + \epsilon$ 并广播至整条回复全部词元。 |

### Act 6 · Cold Start, Reward Hacking & Systems Compute（镜 51–60；原片 `01:13:18–01:18:48`）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的含义与精确数值 |
|---|---|---|
| `01:13:22–01:15:37` | 冷启动、模型对照与字幕勘误 | 初始策略必须能偶尔获得非零奖励；课堂对比 **Llama 4**（初始几乎无思考能力、长期零奖励停滞）与 **Qwen / DeepSeek**（少量初始思考 → `1/8` 触发 `+7/8` 自举）。原字幕 `01:14:46` 将 `SFTs` 误转写为 `SFDs`，核正为 **SFT**（注入自我反思数据）与预训练长推导语料。 |
| `01:15:37–01:16:54` | LLM-as-a-Judge 与奖励黑客 | 无标准答案任务采用 LLM 作奖励函数，面临 Reward Hacking（钻风格/格式空子）；课堂原述 `4B` 小裁判极易被 hack，超大裁判能否免疫仍为开放问题。 |
| `01:16:55–01:18:45` | 三阶段算力与字幕勘误 | Generation → Reward Evaluation → Training；区别于无生成阶段的预训练，RLVR 生成阶段需逐 token 串行解码且常驻增长的 **KV cache**（原字幕 `01:18:14` 误转写为 `KB cache`，此处按一手系统术语核正）。 |

## 素材与许可声明

课堂视频、原英文字幕与官方 Spring 2026 PDF 课程笔记版权归斯坦福大学及原作者（Tengyu Ma、Andrew Ng 等）所有。全片全部几何舞台、3D 曲面、截断函数曲线与算法架构图均以代码原生绘制（True 3B1B v4 · Remotion Canvas 2D / Skia Native），不打包任何课堂录像片段、原声音轨或整页 PDF 截图。全片恰好设 **3 处** 300gsm 档案棉纸推导切面（`g.paper` + `PAPER_INK`，100% 纯英文与数学公式，严禁汉字）——镜 **07**（`s07_causality_proof_plate`）、镜 **27**（`s27_ppo_four_cases_plate`）、镜 **54**（`s54_unified_rlvr_derivation_plate`）——间距 `20 / 27` 镜（约 `14.5 / 19.5` 分钟 `>> 5` 分钟），右下角规范英文署名出处。
