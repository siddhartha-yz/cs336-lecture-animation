# 资料来源与事实核对 · CS229 L17（Reinforcement Learning I: MDPs, Bellman Optimality & Policy Gradient Foundations）

## 一手课堂原录与官方课程笔记

- **一手视频原录**：Tengyu Ma（马腾宇），[Stanford CS229: Machine Learning · Spring 2026 · Lecture 18: Reinforcement Learning & Policy Gradient](https://www.youtube.com/watch?v=xveNBYVTrqw)，总时长 `01:16:18`（`4,578s`）。本地人工精校英文字稿 `local/transcripts/cs229-spring2026/cs229-l18-spr26.en.txt`（2,449 行，`[00:00:05]`–`[01:16:18]`）。在本季 CS229 动画流水线中映射为 **`cs229-l17`**（Reinforcement Learning I）。
- **一手官方课程笔记**：Tengyu Ma & Andrew Ng，[Stanford CS229 Lecture Notes (`main_notes.pdf`, Spring 2026)](https://cs229.stanford.edu/main_notes.pdf)（本地存档 `local/sources/cs229/main_notes.pdf`，278 PDF 页；纯文本 `local/sources/cs229/main_notes.txt`，15,902 行）。本讲直接锚定：
  - **Part VI · Chapter 19 Reinforcement learning**（印刷 pp. 227–243）：
    - 引言（p. 227）：监督学习标签 vs 强化学习标量奖励、四足行走机器人例与应用场景；
    - **§19.1 Markov decision processes**（pp. 228–230）：五元组 $(S, A, \{P_{sa}\}, \gamma, R)$、状态转移与折扣总回报、价值函数 $V^\pi(s)$、固定策略贝尔曼线性方程组、最优价值函数 Eq. (19.1)、贝尔曼最优性方程 Eq. (19.2)、最优策略 Eq. (19.3) 及全域最优性；
    - **§19.2 Value iteration and policy iteration**（pp. 230–232）：Algorithm 4 Value Iteration & Eq. (19.4)（同步/异步更新与 Bellman backup operator）、Algorithm 5 Policy Iteration（线性求解器精确求值、有限步精确收敛 vs 值迭代渐近收敛、状态空间规模权衡）；
    - **§19.3 Learning a model for an MDP**（pp. 232–234）：倒立摆试验轨迹、经验频率最大似然转移估计 Eq. (19.5)（含 `0/0 → 1/|S|` 均匀回退）、增量计数与热启动值迭代循环；
    - **§19.4 Continuous state MDPs**（pp. 234–241）：汽车 $\mathbb{R}^6$、倒立摆 $\mathbb{R}^4$、直升机 $\mathbb{R}^{12}$；§19.4.1 离散化与维度灾难 $k^d$（$100^{10} = 10^{20}$）；§19.4.2 物理引擎（Open Dynamics Engine）与拟合线性动力学 Eq. (19.6)（及 Luo et al. 2018 $\ell_2$ 范数）、Fitted Value Iteration（Eqs. 19.7–19.8）与确定性近似动作选择（Eqs. 19.9–19.11）；
    - **§19.5 Connections between Policy and Value Iteration**（pp. 241–243）：Algorithm 6 `VE(π, k)` 统一 $k=1$（值迭代）与 $k=\infty$（策略迭代）。
  - **Chapter 21 Policy Gradient and its Variants**（印刷 pp. 258–263）：
    - **§21.1 REINFORCE**（pp. 258–263）：无模型有限时域轨迹 $\tau$、随机神经网络策略 $\pi_\theta(a|s)$、目标函数 $\eta(\theta)$ Eq. (21.1)–(21.2)、对数导数恒等式 Eq. (21.3)、经验采样梯度估计 Eq. (21.4)–(21.5)、轨迹似然分解与环境动力学消去 Eq. (21.6)–(21.8)、零均值分数恒等式 Eq. (21.9)、因果律未来累积回报 Eq. (21.10)、无偏状态基线 Eq. (21.11) 与脚注 3（`1000+1` / `1000-2` 降方差数值算例）、Algorithm 7 Vanilla Policy Gradient with Baseline（Eqs. 21.12–21.13）；
    - **§21.2 PPO 引言**（p. 263）：同策略（on-policy）数据复用瓶颈，衔接下讲 CS229 L18。
- **逐镜定位对应**：全部 60 镜（`s01..s60`）逐一映射至 [transcript.md](transcript.md) 与 [storyboard.md](storyboard.md)。

## 经典文献与笔记引用出处

- **REINFORCE 与策略梯度**：Ronald J. Williams（1992），*Simple Statistical Gradient-Following Algorithms for Connectionist Reinforcement Learning*，Machine Learning 8: 229–256（马腾宇 `00:56:52` 提及全大写 `REINFORCE` 历史命名来源；Ch. 21 §21.1 核心算法）。
- **动态规划与贝尔曼方程**：Richard E. Bellman（1957），*Dynamic Programming*（Ch. 19 §§19.1–19.2 理论基石）。
- **模型学习 $\ell_2$ 范数损失**：Yuping Luo, Huazhe Xu, Yuanzhi Li, Yuandong Tian, Trevor Darrell & Tengyu Ma（2018），*Algorithmic Framework for Model-based Deep Reinforcement Learning with Theoretical Guarantees*（`main_notes.pdf` §19.4.2 p. 238 直接引用 `Luo et al. [2018]`）。
- **物理模拟引擎**：Open Dynamics Engine（`http://www.ode.com`，`main_notes.pdf` §19.4.2 p. 237 fn. 4 直接引用）。

## 逐幕关键数值、公式与人工字幕勘误核对表

### Act 1 · Sequential Decision Making & MDPs（`s01`–`s10`）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的精确含义与数值 |
|---|---|---|
| `00:00:05–00:01:08` | 模块布局 | 本讲借机器人场景打牢 RL 基础与 Policy Gradient；下周衔接 LLM long chain of thought。 |
| `00:03:09–00:04:34` | 探索与利用 | 新城市选餐厅例；exploitation vs. exploration trade-off。 |
| `00:08:01–00:10:26` | 1D 纸带与围棋 | 1D 纸带 `1..10`（后续扩至 `20`、目标格 `9`）；围棋状态数 $3^{361}$。 |
| `00:14:28–00:16:14` | 转移概率算例 | 单元格 `7` 选左 `L`：$P_{7,L}(6) = 0.9$、$P_{7,L}(7) = 0.1$，其余状态 `0`，$\sum_{s'} P_{sa}(s') = 1$。 |
| `00:12:43–00:12:46` | 字幕勘误 | 原字幕 `conquest state / conquest action` → 实为 `current state / current action`。 |
| `00:20:08–00:23:46` | 奖励与奖励塑形 | $R(9) = +1$、$R(s \ne 9) = -0.1$；奖励塑形反例：`2 -> 9` 传送通道与机器人直线障碍物。 |
| `00:26:58–00:29:30`；p. 229 | 折扣因子上界 | $\gamma \in [0, 1)$（如 `0.99`）、`$1` 今天 vs `100` 年后；$|R| \le M \implies |\text{return}| \le M / (1 - \gamma)$。 |

### Act 2 · Value Functions & Bellman Equations（`s11`–`s20`）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的精确含义与数值 |
|---|---|---|
| `00:40:25–00:43:12`；pp. 229–230 | $V^\pi$、$V^*$、$\pi^*$ | $V^\pi(s) = \mathbb{E}[\sum \gamma^t R(s_t) \mid s_0 = s, \pi]$；$V^*(s) = \max_\pi V^\pi(s)$（Eq. 19.1）。 |
| `00:44:24–00:46:01` | 几何级数递归 | $V = 1 + \gamma + \gamma^2 + \cdots = 1 + \gamma V \implies V = 1/(1-\gamma)$（原字幕 `00:45:57` 漏读分数线作 `1 minus gamma` → 核定为 `1 / (1 - gamma)`）。 |
| `00:46:55–00:51:16`；p. 229 | 固定策略贝尔曼方程 | $V^\pi(s) = R(s) + \gamma \sum_{s' \in S} P_{s\pi(s)}(s') V^\pi(s')$；原字幕 `00:46:55` `Vs` 勘误为 `R(s)`，`00:51:13` `x0` 勘误为 `s0`。 |
| `00:51:41–00:55:27`；p. 229 | 线性方程组与索引 | 状态索引 `0, 1, ..., n-1`（原字幕 `00:54:43` `[? SDF? ?]` 实为 `|S|`），组成 $|S|$ 元线性方程组。 |
| `main_notes.pdf` p. 230 | 贝尔曼最优性与全域 $\pi^*$ | Eqs. (19.2)–(19.3)，$V^*(s) = V^{\pi^*}(s) \ge V^\pi(s)$ 对全部状态同步成立（提问镜 #1 `s18`）。 |

### Act 3 · Value/Policy Iteration, Model Learning & Continuous MDPs（`s21`–`s30`）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的精确含义与数值 |
|---|---|---|
| `main_notes.pdf` pp. 230–232 | Alg. 4 & Alg. 5 | Value Iteration（Eq. 19.4，同步/异步备份，渐近收敛）vs Policy Iteration（线性求解器精确求值，有限步精确收敛）。 |
| `main_notes.pdf` pp. 241–243 | Alg. 6 统一桥梁 | `VE(π, k)` 热启动：$k=1$ 等价 Value Iteration，$k=\infty$ 等价 Policy Iteration。 |
| `main_notes.pdf` pp. 232–234 | 模型学习 Eq. 19.5 | 经验转移计数比，`0/0` 回退至 $1/|S|$，配合上一轮 $V$ 热启动。 |
| `00:30:45–00:31:50`；p. 234 | 连续状态维度 | 原字幕 `00:31:03` `Jones` 勘误为 `drones`；汽车 $\mathbb{R}^6$、倒立摆 $\mathbb{R}^4$、直升机 $\mathbb{R}^{12}$。 |
| `main_notes.pdf` pp. 234–236 | 离散化与维度灾难 | 分段常数无泛化；$k^d$ 爆炸（`d=10, k=100` → $100^{10} = 10^{20}$；提问镜 #2 `s26`）；经验法则 1D–2D 极佳，4D–6D 上限。 |
| `main_notes.pdf` pp. 237–241 | 拟合值迭代 | $s_{t+1} = As_t + Ba_t + \epsilon_t$（Eq. 19.6）、$V(s) = \theta^T \phi(s)$、Eqs. (19.7)–(19.11) 及确定性 $k=1$ 简化。 |

### Act 4 · Stochastic Policies & Direct Policy Optimization（`s31`–`s40`）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的精确含义与数值 |
|---|---|---|
| `00:35:54–00:38:31` | 确定性最优性证明 | `0.9` 选动作 1（回报 `1.0`）+ `0.1` 选动作 2（回报 `2.0`），混合必逊于确定选动作 2。 |
| `00:38:35–00:39:34` | 随机策略光滑性 | 提问镜 #3 `s37`；连续概率光谱平滑演化 `50/50 -> 40/60 -> 30/70` 避免硬跳变。 |
| `00:57:59–01:00:50`；pp. 258–259 | 神经网络策略与 $\eta(\theta)$ | $\pi_\theta(a|s)$ 需支持评估密度与采样；$\eta(\theta) = \mathbb{E}[\sum_{t=0}^{T-1}\gamma^t R(s_t, a_t)] = \mathbb{E}_{s_0\sim\mu}[V^{\pi_\theta}(s_0)]$（Eqs. 21.1–21.2）。 |
| `01:01:21–01:04:27`；p. 259 | 采样分布求导难点 | 对比固定高斯期望 $\mathbb{E}_W[f(\theta, W)]$；VAE 重参数化因未知不可微 $f(\tau)$ 而失效。 |

### Act 5 · Log-Derivative Trick & Deriving REINFORCE（`s41`–`s50`）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的精确含义与数值 |
|---|---|---|
| `01:04:30–01:07:44`；p. 259 | 对数导数推导 | 勒贝格积分换序 → 提问镜 #4 `s44` → $\nabla_\theta P_\theta(\tau) = P_\theta(\tau)\nabla_\theta \log P_\theta(\tau)$ → Eq. (21.3)。 |
| `01:08:59–01:13:34`；p. 260 | 动力学消去与 REINFORCE | Eqs. (21.4)–(21.8)；$\nabla_\theta \log \mu(s_0) = 0$ 与 $\nabla_\theta \log P_{s_t a_t}(s_{t+1}) = 0$，仅余 $\sum_{t=0}^{T-1}\nabla_\theta \log \pi_\theta(a_t|s_t)$。 |

### Act 6 · Causality, Baselines & Bridge to PPO / LLM RL（`s51`–`s60`）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的精确含义与数值 |
|---|---|---|
| `01:14:29–01:16:18` | LLM 序列采样 Q&A | 从不枚举 $2^T$，采样 `1`、`5` 或 `10` 条轨迹求经验均值；方差不随 $T$ 指数爆炸，但仍需降方差。 |
| `main_notes.pdf` pp. 261–262 | 零均值、因果律与基线 | Eq. (21.9) $\mathbb{E}[\nabla_\theta \log \pi_\theta] = 0$ → Eq. (21.10) reward-to-go ($j \ge t$) → Eq. (21.11) 无偏基线 $B(s_t)$。 |
| `main_notes.pdf` p. 262 fn. 3 | 基线降方差数值算例 | 未来回报 `1000+1` / `1000-2` 配反向分数 `+z` / `-z`：无基线 `+1001z / -998z`，减基线 `1000` 后缩为 `+z / +2z`。 |
| `main_notes.pdf` p. 263 | Algorithm 7 & §21.2 PPO | 最小二乘拟合基线 Eq. (21.12) + 策略更新 Eq. (21.13)；同策略单步丢弃瓶颈引出下讲 PPO。 |

## 素材与许可声明

课堂视频、官方人工英文字幕与官方 PDF 课程笔记版权归斯坦福大学及原作者（Tengyu Ma、Andrew Ng 等）所有。全片全部几何动画、三维优化与价值曲面（`cinema3d.ts`）、300gsm 档案棉纸推导卡与知识星图均以代码原生绘制（True 3B1B v4 · Remotion Canvas 2D），不打包任何课堂录像片段、原声音轨或整页 PDF 截图。全片共设 **3 处** 300gsm 档案棉纸推导切面——**`s07`**（Act 1 · `Ma & Ng, CS229 Notes, §19.1, pp. 228–229`）、**`s22`**（Act 3 · `Ma & Ng, CS229 Notes, §§19.1–19.2, pp. 230–232`）、**`s52`**（Act 6 · `Ma & Ng, CS229 Notes, §21.1, pp. 259–263`）——间距 `15` 镜（约 `11 min`）与 `30` 镜（约 `22 min`），均远大于 `5 分钟` 下限，且 100% 纯英文、零汉字。
