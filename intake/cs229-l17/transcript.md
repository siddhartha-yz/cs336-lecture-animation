# 真实课堂原录底稿 · CS229 L17（Reinforcement Learning I: MDPs, Bellman Optimality & Policy Gradient Foundations）

> **Stanford CS229 · Machine Learning · Spring 2026 · Lecture 18: Reinforcement Learning & Policy Gradient**（对应本季 CS229 动画编号 **`cs229-l17`**）。主讲 **Tengyu Ma（马腾宇）**；[Stanford Online 官方课堂原片](https://www.youtube.com/watch?v=xveNBYVTrqw)。原课总时长 **01:16:18**（`4,578s`）；官方人工英文字稿 `local/transcripts/cs229-spring2026/cs229-l18-spr26.en.txt`，共 **2,449 行**（`[00:00:05]` 至 `[01:16:18]`）。
>
> **官方课程笔记联合锚定**：Tengyu Ma & Andrew Ng，Stanford CS229 Spring 2026 Lecture Notes（`local/sources/cs229/main_notes.pdf` / `main_notes.txt`），**Ch. 19 Reinforcement learning**（§19.1 MDPs pp. 228–230、§19.2 Value & Policy Iteration pp. 230–232、§19.3 Model Learning pp. 232–234、§19.4 Continuous State MDPs pp. 234–241、§19.5 Connections pp. 241–243）及 **Ch. 21 Policy Gradient and its Variants**（§21.1 REINFORCE pp. 258–263，衔接 §21.2 PPO p. 263）。全部公式、符号与原字幕勘误详见 [sources.md](sources.md)。

---

## Act 1 · Sequential Decision Making & The Markov Decision Process（`s01`–`s10`）

- **`[00:00:05–00:01:17]`（`s01`）**：马腾宇开场宣布进入强化学习（Reinforcement Learning）模块：今天讲强化学习基础，下周讲大模型长思维链（long chain of thought）强化学习；今天先以机器人与序列决策场景建立清晰直觉，再引入同时贯穿机器人与大模型后训练的核心算法 Policy Gradient。原话（`00:00:55`）：*“we're going to introduce this algorithm called policy gradient, which is one of the core algorithm for both the robotics case and the large language model case.”*
- **`[00:01:19–00:02:47]`（`s02`）**：拆解「sequential decision making」两层含义：决策（decision-making）不是一次性预测，而是会改变世界、产生后续影响的行动（如操作机器人或下 Amazon 订单）；序列性（sequential）指每步持续下达指令（向左、向右、抬臂），因此贪心算法（greedy algorithm）往往失效。原话（`00:02:32`）：*“greedy algorithm wouldn't work. What is the optimal for the moment may not be optimal for the future.”*
- **`[00:02:47–00:04:38]`（`s03`）**：以初到陌生城市选餐厅为例阐明探索与利用权衡（exploitation versus exploration trade-off）：探索短期未必最优却能收集信息，利用则是给定当前信息的近视最优；说明为何课堂主线优先聚焦长期序列影响。原话（`00:03:34`）：*“the technical term is called exploitation versus exploration trade off.”*
- **`[00:04:41–00:07:13]` + `main_notes.pdf` Ch. 19 p. 227（`s04`）**：强化学习与监督学习的根本分野——几乎没有人类显式最优动作标签，只依赖标量奖励（reward）评价动作序列好坏，结合笔记 p. 227 四足机器狗行走例与课堂试错采集-训练闭环（trial and error / data collection and training loop）。原话（`00:05:26`）：*“So we are learning from reward as opposed to labels.”*
- **`[00:07:18–00:11:55]`（`s05`）**：引入马尔可夫决策过程（MDP）建模框架与全课主线算例——一维纸带（1D tape）上编号 `1..10`（后续扩至 `20`、目标格 `9`）的机器人导航；定义状态空间 $S$，并对照真实机器人关节角/相机图像与围棋 $3^{361}$ 种棋盘状态。原话（`00:10:21`）：*“for Go is like 3 to the power of 361.”*
- **`[00:11:58–00:18:10]`（`s06`）**：定义动作集合 $A$ 与状态转移动力学 $P_{sa}(s')$；以控制器带噪声的单元格 `7` 向左指令为例给出精确概率：$P_{7,L}(6) = 0.9$、$P_{7,L}(7) = 0.1$、其余格点为 `0` 且总和为 `1`；写出交互采样循环 $s_0 \to a_0 \to s_1 \sim P_{s_0 a_0} \to a_1 \to s_2$。原话（`00:14:45`）：*“the chance to go to 6 is probably 0.9 ... P7L7 is 0.1. And these two sum up to 1.”*
- **`[00:18:12–00:20:00]`、`[00:25:09–00:29:59]` + `main_notes.pdf` §19.1 pp. 228–229（`s07` · Cotton-Paper Plate #1）**：正式汇聚 MDP 五元组 $(S, A, \{P_{sa}\}, \gamma, R)$、状态奖励 $R(s)$ 与状态-动作奖励 $R(s, a)$、整条轨迹（trajectory / episode）的折扣总回报 $R(s_0) + \gamma R(s_1) + \gamma^2 R(s_2) + \cdots$。原话（`00:29:43`）：*“the MDP is pretty much a tuple of all of this. The state set, the action set, the transition dynamics, the reward function, and the discount factor.”*
- **`[00:20:00–00:24:57]`（`s08`）**：一维纸带目标格 `9` 的奖励设定（$R(9) = 1$、其余格点 $-0.1$）与学生关于渐进奖励的追问，引出奖励塑形（reward shaping）及其潜在隐患——若存在未知 `2 -> 9` 传送通道或障碍物阻挡，人为设计的临近奖励反而会误导机器人。原话（`00:22:14`）：*“that's like a definition of reward is called reward shaping.”*；原话（`00:22:53`）：*“what if you have a teleporting tunnel from state 2 to state 9”*。
- **`[00:26:30–00:29:33]` + `main_notes.pdf` §19.1 p. 229（`s09`）**：折扣因子 $\gamma \in [0, 1)$（常取 `0.99`）的两层作用：经济学利率类比（今天 `$1` 胜过 `100` 年后 `$1`、促使机器人走最短路径抓杯子），以及当单步奖励有界 $|R| \le M$ 时保证无限时域回报绝对值不超过几何级数上界 $M / (1 - \gamma)$。原话（`00:28:23`）：*“the total payoff is bounded by m over 1 minus gamma in absolute value.”*
- **`[00:31:57–00:35:28]` + `main_notes.pdf` §19.1 p. 229（`s10`）**：阐述马尔可夫性质（Markov property）——未来转移仅依赖当前状态 $s_t$ 与动作 $a_t$，与历史无关（「The past is the past」），因此最优动作只需是当前状态的函数，定义策略 $\pi: S \mapsto A$ 并在无传送通道纸带上给出直觉最优策略。原话（`00:33:56`）：*“The past is the past. How you arrive at ST doesn't really matter”*。

---

## Act 2 · Value Functions & The Bellman Equation（`s11`–`s20`）

- **`[00:39:45–00:41:51]` + `main_notes.pdf` §19.1 p. 229（`s11`）**：引入固定策略 $\pi$ 的价值函数 $V^\pi(s) = \mathbb{E}[R(s_0) + \gamma R(s_1) + \cdots \mid s_0 = s, \pi]$，澄清它与轨迹回报的关系：显式固定起点 $s_0 = s$ 并指定动作由 $\pi$ 生成。原话（`00:40:25`）：*“you can define the value function of a policy at state S as the expected total payoff starting from state S.”*
- **`[00:41:55–00:43:12]` + `main_notes.pdf` §19.1 Eq. 19.1 p. 230（`s12`）**：定义最优价值函数 $V^*(s) = \max_\pi V^\pi(s)$ 与最优策略 $\pi^* = \arg\max_\pi V^\pi$，确立强化学习优化的终极目标。原话（`00:42:00`）：*“This is just the max over all the possible policy V pi S.”*
- **`[00:43:16–00:46:09]`（`s13`）**：引出贝尔曼方程（Bellman equation）的递归核心，并用无限几何级数 $V = 1 + \gamma + \gamma^2 + \cdots$ 演示「抽离首项 + 提取 $\gamma$ 还原自身」的纯代数技巧：$V = 1 + \gamma V \implies V = 1/(1 - \gamma)$。原话（`00:45:30`）：*“you get the so-called recursion which means that you have a formula for V where on the right hand side also V is involved.”*
- **`[00:46:11–00:48:24]`（`s14`）**：将同款剥离技巧应用于 $V^\pi(s)$：由于 $s_0 = s$ 已确定，首项 $R(s)$ 直接移出期望，对后续全部项提出一个 $\gamma$ 得到从随机次态 $s_1$ 出发的未来折扣回报期望。原话（`00:47:21`）：*“I take a first term and then I have the rest of them and I remove the gamma.”*
- **`[00:48:24–00:51:16]` + `main_notes.pdf` §19.1 p. 229（`s15`）**：按转移概率 $P_{s,\pi(s)}(s')$ 枚举全部可能次态 $s_1 = s'$，由马尔可夫性质将内层条件期望识别为 $V^\pi(s')$，完整推导出 $V^\pi(s) = R(s) + \gamma \sum_{s' \in S} P_{s\pi(s)}(s') V^\pi(s')$，并回应学生关于常量 $R(s)$ 与随机变量 $s_0$ 取值 $s$ 的提问。原话（`00:50:05`）：*“So basically this is just the RS plus gamma times V pi S1.”*
- **`[00:51:30–00:55:27]` + `main_notes.pdf` §19.1 p. 229（`s16`）**：揭示有限状态（索引 $0, 1, \dots, n-1$）下固定策略贝尔曼方程组的本质——$n$ 个未知数的 $n$ 元线性方程组，可直接交由线性求解器求得全部 $V^\pi(s)$，同时回应学生对无限状态（线性泛函方程）与末态索引记号的提问。原话（`00:51:41`）：*“And also this recursion is a linear system of equations.”*
- **`main_notes.pdf` §19.1 Eq. 19.2 p. 230（`s17`）**：由固定策略价值方程自然升格为最优价值函数贝尔曼最优性方程：$V^*(s) = R(s) + \max_{a \in A} \gamma \sum_{s' \in S} P_{sa}(s') V^*(s')$。
- **`main_notes.pdf` §19.1 p. 230（`s18` · Question #1）**：苏格拉底追问——为什么存在单一全域通用的最优策略 $\pi^*$ 能对任意初始状态 $s$ 同时达到 $V^*(s)$，而无需为不同起点分别制定不同策略？
- **`main_notes.pdf` §19.1 Eq. 19.3 p. 230（`s19`）**：给出 Eq. 19.3 贪心提取公式 $\pi^*(s) = \arg\max_{a \in A} \sum_{s' \in S} P_{sa}(s') V^*(s')$，由马尔可夫性质确认 $V^*(s) = V^{\pi^*}(s) \ge V^\pi(s)$ 对所有状态 $s$ 与策略 $\pi$ 同步成立。
- **`main_notes.pdf` §§19.1–19.2 pp. 230–231（`s20`）**：点破 $\max_{a \in A}$ 引入的非线性如何打破直接线性求解，自然引出值迭代与策略迭代两类经典动态规划算法。

---

## Act 3 · Value Iteration, Policy Iteration, Model Learning & Continuous MDPs（`s21`–`s30`）

- **`main_notes.pdf` §19.2 Algorithm 4 & Eq. 19.4 p. 231（`s21`）**：详述值迭代（Value Iteration）：初始化 $V(s):=0$，循环执行贝尔曼最优性更新；对比同步更新（Bellman backup operator）与异步更新，两者均收敛至 $V^*$。
- **`main_notes.pdf` §19.2 Algorithm 4 & Algorithm 5 pp. 230–232（`s22` · Cotton-Paper Plate #2）**：并排对照值迭代（渐近逼近 $V^*$、始终留有微小误差）与策略迭代（随机初始化 $\pi$，交替执行线性方程精确求值 $V := V^\pi$ 与贪心改进，有限步精准锁定 $\pi^*$ 与 $V^*$）。
- **`main_notes.pdf` §19.2 p. 232 & §19.5 Algorithm 6 pp. 241–243（`s23`）**：工程权衡（小状态空间选策略迭代、大状态空间选值迭代）及 §19.5 统一视角：Algorithm 6 以 $k$ 步迭代求值 `VE(π, k)` 连接 $k=1$（等价值迭代）与 $k=\infty$（等价策略迭代）。
- **`main_notes.pdf` §19.3 Eq. 19.5 pp. 232–234（`s24`）**：未知转移与奖励的 MDP 模型学习：从倒立摆等试验轨迹统计经验转移计数（`0/0` 回退至均匀分布 $1/|S|$）、累积增量计数与平均奖励，并结合上一轮 $V$ 热启动（warm-start）值迭代构成基于模型的 RL 循环。
- **`[00:30:31–00:31:55]` + `main_notes.pdf` §19.4 p. 234（`s25`）**：呼应课堂学生关于无人机高度连续无穷状态的提问（原字幕 `Jones` 勘误为 `drones`），并引入笔记 §19.4 连续状态空间 $S = \mathbb{R}^d$：汽车 $\mathbb{R}^6$、倒立摆 $\mathbb{R}^4$、自主直升机 $\mathbb{R}^{12}$。原话（`00:31:29`）：*“But you have continuous states. So this state doesn't have to be discrete.”*
- **`main_notes.pdf` §19.4.1 pp. 234–236（`s26` · Question #2）**：离散化网格法（$\bar{S}$）的两大缺陷——分段常数表缺乏平滑与跨格泛化，以及维度灾难 $k^d$（10 维状态每维 100 格达 $100^{10} = 10^{20}$ 个状态），抛出连续高维价值逼近之问。
- **`main_notes.pdf` §19.4.2 Eq. 19.6 pp. 237–238（`s27`）**：引入价值函数逼近与模拟器（物理引擎如 Open Dynamics Engine，或由 $n$ 条长度 $T$ 的轨迹拟合线性模型 $s_{t+1} = As_t + Ba_t + \epsilon_t$、非线性特征映射 $A\phi_s(s_t) + B\phi_a(a_t)$ 及 Luo et al. 2018 未平方 $\ell_2$ 损失）。
- **`main_notes.pdf` §19.4.2 Eqs. 19.7–19.8 pp. 239–240（`s28`）**：拟合值迭代（Fitted Value Iteration）：以 $V(s) = \theta^T \phi(s)$ 逼近连续贝尔曼积分，在随机采样的 $n$ 个状态上为每个离散动作采样 $k$ 个次态求平均估计 $q(a)$ 与目标 $y^{(i)} = \max_a q(a)$，再以监督最小二乘回归拟合 $\theta$。
- **`main_notes.pdf` §19.4.2 Eqs. 19.9–19.11 pp. 240–241（`s29`）**：拟合值迭代的实践特性：确定性模拟器设 $k=1$、部署选动作 $\arg\max_a \mathbb{E}[V(s')]$ 与确定性近似 $V(f(s, a))$；指出缺乏模拟器或大动作空间时 $k|A|$ 采样成为瓶颈。
- **`[00:55:44–00:57:25]` + `main_notes.pdf` §21.1 p. 258（`s30`）**：紧扣马腾宇在 `00:56:02` 的课堂转折——面向大模型训练，跳过不常用于 LLM 的部分表格法，直接切入现代大模型 RL 共同先驱：Policy Gradient / REINFORCE。原话（`00:56:15`）：*“jump directly to one algorithm, which is the precursor for all the other algorithms for training large language models. So it's called policy gradient, also called reinforce.”*

---

## Act 4 · Stochastic Policies & The Direct Policy Optimization Setup（`s31`–`s40`）

- **`[00:35:28–00:38:31]`（`s31`）**：确定性策略最优性证明——课堂原例：动作 1 回报 `1.0`（概率 `0.9`）、动作 2 回报 `2.0`（概率 `0.1`），混合对冲（hedging）收益严格介于 `1.0` 与 `2.0` 之间，绝不可能超越直接确定选取动作 2。原话（`00:37:57`）：*“there's no point of hedging in some sense.”*
- **`[00:36:26–00:37:18]`（`s32`）**：引入随机策略（randomized / stochastic policy）$\pi(a|s)$——给定状态 $s$ 输出动作集合 $A$ 上的条件概率分布。原话（`00:36:44`）：*“The alternate notation is pi of a given S. So basically, you're saying that, given a state S, I need to generate a distribution of actions.”*
- **`[00:57:39–00:58:49]` + `main_notes.pdf` §21.1 p. 258（`s33`）**：用神经网络参数化随机策略 $\pi_\theta(a|s)$，强调其极简两项接口要求：对任意 $(s, a)$ 可评估概率密度，且给定 $s$ 可采样动作 $a$（即便 $A$ 连续或极大而无法枚举全分布）。原话（`00:58:35`）：*“the minimum requirement is that the neural network will give you the density for a given S. And you have a way to sample from this density as well.”*
- **`[00:56:50–00:57:36]` + `main_notes.pdf` §21.1 p. 258（`s34`）**：阐明 REINFORCE 无模型（model-free）优势：无需价值函数、Q 函数、转移解析式或奖励解析式，仅需环境交互采样与标量奖励查询。
- **`[00:58:49–01:00:26]` + `main_notes.pdf` §21.1 Eq. 21.1 pp. 258–259（`s35`）**：构建有限时域轨迹 $\tau = (s_0, a_0, \dots, s_{T-1}, a_{T-1}, s_T)$、初始分布 $\mu$（课堂记 $D_0$）与标量目标函数 $\eta(\theta) = \mathbb{E}[\sum_{t=0}^{T-1} \gamma^t R(s_t, a_t)]$。原话（`00:59:57`）：*“I'm using the letter eta as opposed to the value function here, just because in this literature people use eta more often.”*
- **`[00:59:54–01:00:50]` + `main_notes.pdf` §21.1 p. 259（`s36`）**：建立 $\eta(\theta) = \mathbb{E}_{s_0 \sim \mu}[V^{\pi_\theta}(s_0)]$ 的等价桥梁，将强化学习归结为对参数 $\theta$ 直接做梯度上升。
- **`[00:37:19–00:39:30]`（`s37` · Question #3）**：直接源自学生课堂追问——既然确定性最优策略永不弱于随机策略，为何 REINFORCE 却强制要求训练阶段使用随机策略？原话（`00:38:35`）：*“For training you do want to have some kind of stochasticity.”*
- **`[00:38:35–00:39:34]`（`s38`）**：揭晓连续光滑性原理——确定性策略在动作切换处存在硬跳变（hard switch），无法求导；概率分布构成连续光谱，梯度步让动作概率由 `50/50` 平滑滑向 `40/60`、`30/70`。原话（`00:39:11`）：*“this moment you are at 50/50. And then next time, you update your parameter and you move to 40/60. And next time you move to 30/70.”*
- **`[01:01:21–01:02:58]` + `main_notes.pdf` §21.1 Eq. 21.2 p. 259（`s39`）**：将目标抽象为 $\eta(\theta) = \mathbb{E}_{\tau \sim P_\theta}[f(\tau)]$，对比固定高斯噪声期望 $\mathbb{E}_{W \sim \mathcal{N}}[f(\theta, W)]$（梯度可直接移入期望内）。原话（`01:02:35`）：*“You just move nabla inside and you are done, because this expectation is over a fixed random thing.”*
- **`[01:02:58–01:04:27]` + `main_notes.pdf` §21.1 p. 259（`s40`）**：指出为何梯度移入期望直接归零（$f(\tau)$ 不显式含 $\theta$），且此前 VAE 所用的重参数化技巧（reparameterization trick）在此彻底失效（未知环境物理且不可对 $f$ 求导）。

---

## Act 5 · The Log-Derivative Trick & Deriving REINFORCE（`s41`–`s50`）

- **`[01:04:30–01:05:14]` + `main_notes.pdf` §21.1 p. 259（`s41`）**：将期望显式展开为勒贝格积分 $\int P_\theta(\tau) f(\tau)\, d\tau$，使外层积分测度彻底剥离 $\theta$ 依赖。原话（`01:05:08`）：*“The integration is with respect to Lebesgue measure ... is the very, very usual integration.”*
- **`[01:05:14–01:05:47]` + `main_notes.pdf` §21.1 p. 259（`s42`）**：合法交换 $\nabla_\theta$ 与积分符号，并因 $f(\tau)$ 无 $\theta$ 依赖将其作为常数留出，得到 $\int (\nabla_\theta P_\theta(\tau)) f(\tau)\, d\tau$。
- **`[01:05:47–01:06:16]`（`s43`）**：剖析中间积分的计算卡点——高维轨迹空间无法直接解析或数值求积，而目前被积函数是 $\nabla_\theta P_\theta(\tau)$ 而非概率密度 $P_\theta(\tau)$，无法直接采样估计。原话（`01:06:10`）：*“I want to actually come back to some sampling version so that I can sample the gradient.”*
- **`[01:06:10–01:06:38]` + `main_notes.pdf` §21.1 p. 259（`s44` · Question #4）**：核心微积分悬念——用哪条恒等式才能把 $\nabla_\theta P_\theta(\tau)$ 变回 $P_\theta(\tau)$ 乘以一个可计算向量，从而重新坍缩回可采样的期望形式？
- **`[01:06:16–01:07:44]` + `main_notes.pdf` §21.1 Eq. 21.3 p. 259（`s45`）**：揭晓对数导数技巧（log-derivative trick）：由链式法则 $\nabla_\theta \log P_\theta(\tau) = \frac{\nabla_\theta P_\theta(\tau)}{P_\theta(\tau)}$，回代后还原为 $\mathbb{E}_{\tau \sim P_\theta}[(\nabla_\theta \log P_\theta(\tau)) f(\tau)]$（Eq. 21.3）。原话（`01:06:54`）：*“This is my very simple chain rule. And then you multiply this P theta with this P theta they got canceled.”*
- **`[01:08:59–01:09:15]` + `main_notes.pdf` §21.1 Eqs. 21.4–21.5 pp. 259–260（`s46`）**：由 $n$ 条采样轨迹 $\tau^{(1)}, \dots, \tau^{(n)}$ 构造无偏经验梯度估计器，并重申课堂特别提示：这是对梯度的估计而非对原目标值的估计。原话（`01:09:09`）：*“note that this is the estimate for the gradient, not for the original function.”*
- **`[01:09:19–01:11:03]` + `main_notes.pdf` §21.1 Eq. 21.6 p. 260（`s47`）**：展开轨迹联合概率分解 $P_\theta(\tau) = \mu(s_0)\pi_\theta(a_0|s_0)P_{s_0 a_0}(s_1)\cdots P_{s_{T-1}a_{T-1}}(s_T)$。
- **`[01:11:38–01:12:48]` + `main_notes.pdf` §21.1 Eq. 21.7 p. 260（`s48`）**：取对数将整条轨迹乘积拆解为初始分布对数、策略对数和、以及环境转移对数和。原话（`01:12:10`）：*“this is the log of a product, which is the sum of the log of each of the terms.”*
- **`[01:12:48–01:13:34]` + `main_notes.pdf` §21.1 p. 260（`s49`）**：对 $\theta$ 求梯度，所有未知环境转移概率与初始分布项因不含 $\theta$ 梯度恒零而神奇消去，仅存神经网络可自动微分的 $\sum_{t=0}^{T-1} \nabla_\theta \log \pi_\theta(a_t|s_t)$。原话（`01:13:02`）：*“you can drop this term because the gradient with respect to theta is 0 because they don't depend on theta.”*
- **`[01:13:34–01:14:25]` + `main_notes.pdf` §21.1 Eq. 21.8 pp. 260–261（`s50`）**：合入完整 Vanilla REINFORCE 策略梯度定理（Eq. 21.8），并按笔记 p. 261 阐明轨迹分数向量（score）乘以回报 $f(\tau)$ 的几何直觉：高回报轨迹获强力推升，低回报轨迹获弱推或抑制。

---

## Act 6 · Causality, Variance-Reducing Baselines & Bridge to Modern LLM RL（`s51`–`s60`）

- **`[01:14:29–01:15:35]`（`s51`）**：完整回应课堂末尾学生关于 LLM 长序列是否要枚举 $2^T$ 种输出的追问——从不枚举，直接采样 `1`、`5` 或 `10` 条轨迹取经验均值，方差不会随 $T$ 指数爆炸，但降方差在实践中至关重要。原话（`01:15:01`）：*“Oh, but you never enumerate all of them. You just sample from it. You just sample one trajectory. Sometimes you sample five or 10.”*
- **`main_notes.pdf` §21.1 Eqs. 21.3, 21.8, 21.10, 21.11 pp. 259–263（`s52` · Cotton-Paper Plate #3）**：全片终极推导总览棉纸卡，串联 Eq. 21.3 → Eq. 21.8 → Eq. 21.10（未来累积回报）→ Eq. 21.11（状态基线降方差）。
- **`main_notes.pdf` §21.1 Eq. 21.9 p. 261（`s53`）**：由常数回报 $f(\tau) = 1$ 两行证明零均值分数恒等式 $\mathbb{E}_{\tau \sim P_\theta}[\sum_t \nabla_\theta \log \pi_\theta(a_t|s_t)] = 0$ 及单步条件版本 $\mathbb{E}_{a_t \sim \pi_\theta(\cdot|s_t)}[\nabla_\theta \log \pi_\theta(a_t|s_t)] = 0$。
- **`main_notes.pdf` §21.1 Eq. 21.10 pp. 261–262（`s54`）**：因果律与未来累积回报（reward-to-go）：以全期望定律条件于至 $s_t$ 的历史，证明 $j < t$ 的过去奖励乘以当前动作分数期望恒零，将 Eq. 21.8 精确收紧为 $j \ge t$ 未来回报之和。
- **`main_notes.pdf` §21.1 Eq. 21.11 p. 262（`s55`）**：无偏状态基线（baseline）$B(s_t)$：同样借全期望定律证明 $\mathbb{E}[\nabla_\theta \log \pi_\theta(a_t|s_t) \cdot B(s_t)] = 0$，因此减去任意仅依赖 $s_t$ 的基线完全保持梯度无偏。
- **`main_notes.pdf` §21.1 p. 262 fn. 3（`s56`）**：笔记脚注 3 经典数值演示：未来回报等概率取 `1000 + 1` 与 `1000 - 2`、对应反向分数 `+z` 与 `-z`；无基线估计值剧烈震荡于 `+1001z` 与 `-998z`，减去基线 `1000` 后立刻收敛为 `+z` 与 `+2z`，均值丝毫不变而方差雪崩式下降。
- **`main_notes.pdf` §21.1 p. 262（`s57`）**：近最优基线即当前策略价值函数 $B(s_t) \approx V^{\pi_\theta}(s_t)$，且即便拟合粗糙也绝不引入偏差，只影响方差缩减幅度。
- **`main_notes.pdf` §21.1 Algorithm 7 & Eqs. 21.12–21.13 p. 263（`s58`）**：带基线的标准策略梯度算法（Algorithm 7）：采样轨迹并算 $R_{\ge t}$、最小二乘拟合基线 $B(s_t)$（Eq. 21.12）、按基线中心化回报更新 $\theta$（Eq. 21.13）。
- **`[01:15:35–01:16:18]` + `main_notes.pdf` §21.2 p. 263（`s59`）**：剖析标准策略梯度的同策略（on-policy）数据低效瓶颈——每采样一批轨迹仅能做一次梯度更新，采样代价高昂时急需复用旧样本做多步更新，引出下一讲核心算法 PPO。
- **`[00:00:05–00:01:08]`、`[01:15:35–01:16:18]` + `main_notes.pdf` Ch. 19 & §21.1–21.2（`s60`）**：全课收束：从序列决策、MDP 五元组、贝尔曼方程与经典迭代法，一路贯通到随机策略、对数导数 REINFORCE 与基线方差缩减，自然衔接下周 PPO 与大语言模型长思维链强化学习。
