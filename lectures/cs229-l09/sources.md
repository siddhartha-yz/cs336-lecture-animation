# 资料来源与事实核对 · CS229 L09（深度学习 II：反向传播、计算图与批量向量化）

## 一手课堂原录与官方课程笔记

- **一手视频原录**：Tengyu Ma，[Stanford CS229: Machine Learning · Spring 2026 · Lecture 8: Backpropagation](https://www.youtube.com/watch?v=ne2ngVAoMG8)，在全季中对应 `cs229-l09`（Deep Learning II），原片总时长 `01:02:07`（`3,727s`）。本地人工精校英文字稿 `local/transcripts/cs229-spring2026/cs229-l08-spr26.en.txt`（1,842 行，`[00:00:05]`–`[01:02:07]`，manual human CC）。
- **一手官方课程笔记**：Tengyu Ma & Andrew Ng，[Stanford CS229 Lecture Notes (`main_notes.pdf`, Spring 2026)](https://cs229.stanford.edu/main_notes.pdf)（本地存档 `local/sources/cs229/main_notes.pdf`，278 PDF 页；纯文本 `local/sources/cs229/main_notes.txt`，15,902 行）。页码换算：`PDF 页码 = 印刷页码 + 1`。本讲直接锚定 **Chapter 7 Deep Learning**：
  - **§7.3 建筑模块衔接**：印刷 pp. 94–95 / PDF pp. 95–96（Eq. 7.39–7.40 MLP 定义、Eq. 7.41–7.42 残差连接 `Res(z)`、Eq. 7.43 层归一化 `LN-S`）；
  - **§7.4 Backpropagation**：印刷 pp. 99–101 / PDF pp. 100–102（可微电路定义、Theorem 7.4.1、Footnote 5 未用坐标零梯度记账、二阶推论 $\nabla_\theta \ell(\theta - \eta \nabla \ell(\theta))$ 与海森向量积 $\nabla^2 f(x)v = \nabla g(x)$）；
  - **§7.4.1 Preliminaries on partial derivatives**：印刷 pp. 101–103 / PDF pp. 102–104（标量对张量同形导数约定、Remark 7.4.2 避免多元高阶张量雅可比、Eqs. 7.56–7.59 链式法则与矩阵索引版、Eq. 7.60 马尔可夫局部性、Eqs. 7.61–7.63 反向算子 $B[g, z]$）；
  - **§7.4.2 General strategy of backpropagation**：印刷 pp. 103–106 / PDF pp. 104–107（Eq. 7.64 模块组合与 Footnote 6、Eq. (F) 前向传播与缓存、Eq. (B1) / 7.65 激活梯度、Eq. (B2) 参数梯度、Remark 7.4.3 粒度分析与 Theorem 7.4.1 证明、Figure 7.5 三栏蓝图）；
  - **§7.4.3 Backward functions for basic modules**：印刷 pp. 106–108 / PDF pp. 107–109（Eqs. 7.66–7.67 $B[\mathrm{MM}, z](v) = W^\top v$、Eqs. 7.68–7.69 $B[\mathrm{MM}, W](v) = v z^\top$、Eq. 7.70 $B[\mathrm{MM}, b](v) = v$、Eqs. 7.71–7.73 $B[\sigma, z](v) = \sigma'(z) \odot v$、MSE / Eq. 7.74 Logistic 损失引用 Eq. 2.6 / Eq. 7.75 交叉熵损失引用 Eq. 2.17）；
  - **§7.4.4 Back-propagation for MLPs**：印刷 pp. 109–111 / PDF pp. 110–112（Eq. 7.76 $r$ 层 MLP 前向、Eq. 7.77 顶层种子、Eq. 7.78 隐藏层递推、Eq. 7.79 参数梯度、Algorithm 3 Eqs. 7.80–7.84 交错循环）；
  - **§7.5 Vectorization over training examples**：印刷 pp. 111–113 / PDF pp. 112–114（方括号层号 vs 圆括号样本号、Eqs. 7.85–7.87 列主序堆叠与偏置广播 $\tilde{b}^{[1]}$、Eq. 7.88 行主序 PyTorch/NumPy 规范与转置翻转规则、Footnote 7 数学左乘习惯）；
  - **Ch. 8 Generalization 衔接**：印刷 p. 115 / PDF p. 116（Eq. 8.1 测试误差 $L(\theta)$ 自然衔接）。
- **逐镜定位对应**：全部 60 镜逐一映射至 [transcript.md](transcript.md) 与 [storyboard.md](storyboard.md)。

## 逐幕关键公式、数值与一手文本勘误核对表

### Act 1 · Differentiable Circuits & The Complexity Miracle（镜 01–10；`00:00:05–00:19:13` + `main_notes.pdf` pp. 99–101）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的精确内容 |
|---|---|---|
| `00:00:42–00:01:36` | 损失函数与 SGD | $J(\theta)$ 为单样本损失 $J^{(i)}(\theta) = \ell(h_\theta(x^{(i)}), y^{(i)})$ 均值；SGD 更新 $\theta \leftarrow \theta - \eta \nabla_\theta J^{(i_k)}(\theta)$。 |
| `00:05:30–00:06:34` | 白板电路复用算例 | 共享节点 $x_1 + x_2$ 分别连入 $(x_1+x_2)x_3$ 与 $(x_1+x_2)+x_4$，避免展开公式重复计算。 |
| `main_notes.pdf` p. 100；`00:07:01–00:10:27` | Theorem 7.4.1 与 Footnote 5 | 规模 $N$ 的可微电路计算 $f:\mathbb{R}^\ell \to \mathbb{R}$，其梯度 $\nabla f \in \mathbb{R}^\ell$ 可由规模 $O(N)$ 电路在 $O(N)$ 时间内算出；未用输入坐标默认梯度为 $0$ 不计入运行时间。 |
| `00:11:19–00:12:28` | 参数规模与操作数 | $d \times d$ 矩阵向量乘含 $d^2$ 参数与 $d^2$ 算术操作，前后向均为 $O(\#\text{Params})$。 |
| `main_notes.pdf` p. 100；`00:12:57–00:19:13` | 二阶推论与 HVP | 对 $\ell(\theta - \eta \nabla \ell(\theta))$ 二次反传支撑元学习与测试时训练；令 $g(x) = \langle \nabla f(x), v \rangle$，则 $\nabla g(x) = \nabla^2 f(x) v$ 可在 $O(N+\ell)$ 时间内求得，无需构造 $N \times N$ 海森矩阵。 |

### Act 2 · Partial Derivatives, The Chain Rule & Local Backward Operators（镜 11–20；`00:19:21–00:27:25` + `main_notes.pdf` pp. 101–103）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的精确内容 |
|---|---|---|
| `main_notes.pdf` p. 101 | 标量导数同形约定与 Remark 7.4.2 | $\partial J / \partial z$ 与 $z$ 严格同形；若 $z \in \mathbb{R}^{m\times n}$，则 $(\partial J/\partial z)_{ij} = \partial J/\partial z_{ij}$；避免构造非标量对非标量的高阶张量雅可比。 |
| `main_notes.pdf` pp. 101–102；`00:19:35–00:24:38` | Eqs. 7.56–7.59 | $z \in \mathbb{R}^m \xrightarrow{g} u \in \mathbb{R}^n \xrightarrow{f} J \in \mathbb{R}$；坐标链式法则 $\frac{\partial J}{\partial z_i} = \sum_{j=1}^n \frac{\partial J}{\partial u_j}\frac{\partial g_j}{\partial z_i}$；向量化左乘转置雅可比矩阵；矩阵索引版 Eq. 7.59。 |
| `main_notes.pdf` pp. 102–103；`00:24:40–00:27:25` | Eq. 7.60 与 Eqs. 7.61–7.63 | 马尔可夫性质：给定 $\partial J/\partial u$ 后可彻底忘却下游 $f$，仅需局部 $g$ 与 $z$；定义反向算子 $\frac{\partial J}{\partial z} = B[g, z](\frac{\partial J}{\partial u})$，对应 PyTorch 模块的 `forward` / `backward`。 |

### Act 3 · General Modular Backpropagation, Memory & Systems Dependencies（镜 21–30；`00:27:25–00:42:40` + `main_notes.pdf` pp. 103–106）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的精确内容 |
|---|---|---|
| `main_notes.pdf` pp. 103–105；`00:27:35–00:36:35` | Eq. 7.64、Eqs. (F), (B1), (B2) | $J = M_k(\cdots M_1(x))$，Footnote 6 将常量标签 $y$ 折入 $M_k$；前向保存 $u^{[0]}, \dots, u^{[k]}$；反向交错算 $\frac{\partial J}{\partial u^{[i-1]}} = B[M_i, u^{[i-1]}](\frac{\partial J}{\partial u^{[i]}})$ 与 $\frac{\partial J}{\partial \theta^{[i]}} = B[M_i, \theta^{[i]}](\frac{\partial J}{\partial u^{[i]}})$。 |
| `main_notes.pdf` p. 106；`00:40:47–00:42:28` | Figure 7.5 与系统依赖 | 三栏结构展示激活缓存依赖；激活梯度串行回传，参数梯度可旁路并行计算，用毕即可释放缓存显存并与多 GPU 通信重叠。 |
| `main_notes.pdf` p. 105 | Remark 7.4.3 模块粒度 | 原子门 `+`, `-`, `*`, `/`, `ReLU` 的 $O(1)$ 反向证得 Theorem 7.4.1；工程上采用 `MM`, `\sigma`, `Conv2D`, `LN` 等宏模块保持同阶复杂度。 |

### Act 4 · Backward Functions for Basic Modules（镜 31–40；`00:42:47–01:02:07` + `main_notes.pdf` pp. 106–108）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的精确内容 |
|---|---|---|
| `main_notes.pdf` pp. 106–107；`00:43:21–00:48:26` | Eqs. 7.66–7.67、7.70 | 对 $u = Wz + b$（$W \in \mathbb{R}^{n\times m}$），$\partial(Wz+b)_j/\partial z_i = W_{ji} \implies B[\mathrm{MM}, z](v) = W^\top v$；偏置雅可比为 $I_n \implies B[\mathrm{MM}, b](v) = v$。 |
| `main_notes.pdf` p. 107；`00:48:34–00:55:35` | Eqs. 7.68–7.69、赫布法则与秩 1 | $(B[\mathrm{MM}, W](v))_{ij} = v_i z_j \implies B[\mathrm{MM}, W](v) = v z^\top$；二部图突触边 $W_{ij}$ 梯度等于下游误差乘上游激活（Hebbian rule）；单样本权重梯度恒为 rank 1，多样本平均后秩升高。 |
| `main_notes.pdf` pp. 107–108；`00:55:49–01:02:00` | Eqs. 7.71–7.75 与复杂度核验 | $B[\sigma, z](v) = \mathrm{diag}(\sigma'(z))v = \sigma'(z) \odot v$，复杂度由 $O(m^2)$ 降至 $O(m)$；$\mathrm{MM}$ 前后向均 $O(mn)$；MSE $(z-y)v$、Logistic Eq. 7.74 $(1/(1+e^{-t})-y)v$、交叉熵 Eq. 7.75 $(\phi - e_y)v$；Q&A 涵盖快速一维激活与双线性门控乘积。 |

### Act 5 · Full Backpropagation for MLPs — Algorithm 3（镜 41–50；`main_notes.pdf` pp. 109–111）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的精确内容 |
|---|---|---|
| `main_notes.pdf` pp. 109–111 | Eqs. 7.76–7.84 与 Algorithm 3 | $r$ 层 MLP 前向保存 $z^{[k]}$ 与 $a^{[k]}$；顶层种子 $\partial J/\partial z^{[r]} = 1/(1+\exp(-z^{[r]})) - y$；单循环 `k = r-1..0` 交错计算 $W^{[k+1]}, b^{[k+1]}$ 梯度与 $a^{[k]}, z^{[k]}$ 梯度。 |
| 具象校验（镜 47） | $r=3$ 形状追踪 | 以教学维度 $4 \to 5 \to 3 \to 1$ 严格验证 Algorithm 3 每一步矩阵乘法与外积维数守恒。 |

### Act 6 · Vectorization Over Training Examples & Synthesis（镜 51–60；`main_notes.pdf` pp. 111–113）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的精确内容 |
|---|---|---|
| `main_notes.pdf` pp. 111–112 | Eqs. 7.85–7.87 | 方括号 `[l]` 表层号、圆括号 `(i)` 表样本号；3 样本列堆叠 $X \in \mathbb{R}^{d\times 3}$，$Z^{[1]} = W^{[1]}X + \tilde{b}^{[1]} \in \mathbb{R}^{4\times 3}$ 借由广播无需显式分配 $\tilde{b}^{[1]}$。 |
| `main_notes.pdf` p. 113 | Eq. 7.88 与 Footnote 7 | 框架行主序将样本置第 0 维：$X \in \mathbb{R}^{3\times d}, W^{[1]} \in \mathbb{R}^{d\times m}, b^{[1]} \in \mathbb{R}^{1\times m}, Z^{[1]} = X W^{[1]} + b^{[1]} \in \mathbb{R}^{3\times m}$；四步转置翻转法则。 |

## 一手文本与原字幕勘误记录

1. **官方笔记 Algorithm 3 Eq. (7.83) 印刷笔误**：`main_notes.pdf` p. 111（`main_notes.txt` 第 7159 行）将 $\partial J/\partial a^{[k]}$ 误印为 $B[\sigma, a^{[k]}](\partial J/\partial z^{[k+1]})$，实为 $B[\mathrm{MM}, a^{[k]}](\partial J/\partial z^{[k+1]})$（下一行展开式 $W^{[k+1]\top}\partial J/\partial z^{[k+1]}$ 与正文 Eq. 7.78 均正确）。本讲严格按正确公式 `B[MM, a^{[k]}]` 与 $W^{[k+1]\top}$ 呈现。
2. **官方笔记 Eq. (7.62) 上标范围笔误**：`main_notes.txt` 第 6585 行求和上限误印为 $m$（实为输出维度 $n$，与 Eq. 7.57 一致；Eq. 7.68 同样将 $k$ 范围写作 $n$）。本讲严格采用正确求和上限 $n$。
3. **课堂人工英文字幕听写笔误勘误**：原字幕 `00:37:07` `my nose is vertical` 实为 `my notes are vertical`；`00:54:05` `hybrid rule` 与 `synopsis` 实为 `Hebbian rule` 与 `synapses`（`00:52:36` 已正确转写为 `Hebbian rule`）；`00:55:29` `ramk 1` 实为 `rank 1`；`00:16:34` `[INAUDIBLE] of f` 对照上下文 `00:16:59` 核定为 `Hessian of f`。

## 素材与许可声明

课堂视频、人工英文字幕与官方课程笔记版权归斯坦福大学及原作者（Tengyu Ma、Andrew Ng 等）所有。全片全部电路图、3D 曲率曲面、矩阵变换与算法执行动画均由代码原生绘制（True 3B1B v4 Canvas 2D / `cinema3d.ts`），不打包任何课堂录像片段、原声音轨或 PDF 截图。全片共设 **3 处** 300gsm 档案棉纸推导卡——镜 **06**（`Thm. 7.4.1, p. 100`）、镜 **26**（`Fig. 7.5, pp. 104–106`）、镜 **54**（`Eqs. 7.85–7.88, pp. 112–113`）——间隔 `20 / 28` 镜（约 `14.5 / 20` 分钟 `>> 5` 分钟），全英文数学排版，零汉字。
