# 资料来源与事实核对 · Stanford CS229 L04（感知机、指数族分布与广义线性模型 / Softmax 多分类）

## 一手课堂原录与官方教材真源

- **课堂原片与逐字稿**：Stanford CS229 Autumn 2018 课程（由 Andrew Ng 领衔主讲系列，本讲为 Autumn 2018 课堂原录），[Stanford CS229: Machine Learning · Autumn 2018 · Lecture 4: Perceptron & Generalized Linear Model](https://www.youtube.com/watch?v=iZTeva0WSTQ)，全长 `01:22:02`（4,922 秒）。完整人工英文字幕逐字稿存于 `local/transcripts/cs229-l04/cs229-l04-2018.en.txt`（1,197 行，`[00:00:03]` 至 `[01:21:53]`）。
- **原录开篇核验（关于牛顿法）**：经逐行核对 `cs229-l04-2018.en.txt` 第 1–40 行，本讲开场仅做 PS1 作业提交提醒（`[00:00:03–00:01:12]`）即直接进入感知机（`[00:01:16]`），**开篇不包含牛顿法收尾**（牛顿法已于第 3 讲完成）。牛顿法在本讲仅于 `[00:50:50–00:51:12]` 课堂问答中作为 GLM 最常用二阶优化器提及（当特征维数少于数千维时优先选用），本片于镜 `#38` 忠实还原该原录细节，绝不凭空杜撰开场内容。
- **官方课程教材**：Tengyu Ma & Andrew Ng，[Stanford CS229 Main Lecture Notes](https://cs229.stanford.edu/main_notes.pdf)（本地备份 `local/sources/cs229/main_notes.pdf` 与 `local/sources/cs229/main_notes.txt`，共 278 PDF 页）。本讲精确覆盖：
  - **§2.2 Digression: the perceptron learning algorithm**（pp. 24–25）
  - **§2.3 Multi-class classification / Softmax regression & cross-entropy loss**（pp. 25–27，Eqs. 2.9–2.19）
  - **Chapter 3 Generalized linear models**：§3.1 The exponential family（pp. 30–32，Eq. 3.1）、§3.2 Constructing GLMs、§3.2.1 Ordinary least squares、§3.2.2 Logistic regression（pp. 32–34），并结合课堂 `[01:08:33–01:09:05]` 显式引用的经典 CS229 GLM 多项分布 Softmax 推导（$k-1$ 组独立参数与 $\theta_k = \vec{0}$ 归一化约简），与 §2.3 交叉熵视角互为等价印证。
- **理论溯源（`main_notes.pdf` p. 30 fn. 1）**：本章广义线性模型与指数族呈现体系源自 Michael I. Jordan《Learning in Graphical Models》与 McCullagh & Nelder《Generalized Linear Models (2nd ed.)》。

## 符号体系统一说明（2018 课堂原录 vs. 2026 修订教材）

| 数学量 | Autumn 2018 课堂板书（本片主记号） | Spring 2026 `main_notes.txt` | 说明 |
| :--- | :---: | :---: | :--- |
| 训练样本数 | $m$ | $n$ | 延续本系列 L02–L03 及 2018 课堂口述习惯，记训练样本数为 $m$ |
| 输入特征维数 | $n$（$x, \theta \in \mathbb{R}^n$ 或含截距 $x_0=1$ 的 $\mathbb{R}^{n+1}$） | $d$（$\theta_1, \dots, \theta_k \in \mathbb{R}^d$） | 本片统一以 $n$ 表输入维数，并在 Softmax 矩阵写明 $n \times k$ |
| 自然参数 / 充分统计量 / 基础测度 / 对数配分函数 | $\eta,\; T(y),\; b(y),\; a(\eta)$ | $\eta,\; T(y),\; b(y),\; a(\eta)$ | 原录与教材完全一致：$p(y;\eta) = b(y)\exp(\eta^T T(y) - a(\eta))$ |
| 规范响应函数与规范连接函数 | $g(\eta) = \mathbb{E}[T(y);\eta] = \nabla_\eta a(\eta)$，$g^{-1}$ | $g(\eta)$（response），$g^{-1}$（link）（p. 34 fn. 3） | 明确注明 CS229 沿用早期机器学习文献约定，部分统计学教材互换 $g$ 与 $g^{-1}$ 记号 |
| 多分类 Softmax 参数化 | 课堂白板：$k$ 组 $\theta_c$（$\theta_\triangle, \theta_\square, \theta_\circ$）；经典 GLM 笔记：$k-1$ 组 $\theta_1\dots\theta_{k-1}$ 配 $\theta_k = \vec{0}$ | §2.3 对称 $k$ 组 $\theta_1,\dots,\theta_k$，logits $t_i = \theta_i^T x$ | 本片第 5 幕通过平移不变性（$\theta_i \mapsto \theta_i - c$）严格证明两种参数化概率分布完全一致 |

## 逐幕数学公式、数据与原录核对表

### Act 1 · 感知机：硬阈值阶跃与超平面旋转（镜 01–10；`[00:00:03–00:14:25]`；`main_notes.txt` §2.2 pp. 24–25）

| 原片位置 / 教材页码 | 核对对象 | 定稿采用的精确事实与公式 |
| :--- | :--- | :--- |
| `[00:01:12–00:01:35]` | 课程路线预告 | 跳过 PS1 行政通知后直接预告三大主题：感知机（Perceptron）、指数族与广义线性模型（Exponential Family & GLM）、多分类 Softmax 回归。 |
| `[00:02:01–00:04:10]` / p. 25 | Sigmoid vs 硬阈值阶跃 | 逻辑回归使用平滑 Sigmoid $g(z) = \frac{1}{1+e^{-z}}$（$z=0$ 时为 $0.5$，$z\to-\infty$ 趋 $0$，$z\to+\infty$ 趋 $1$）；感知机改用硬阈值函数 $g(z) = 1$（若 $z \ge 0$），$0$（若 $z < 0$），记作 $\mathbf{1}\{z \ge 0\}$。 |
| `[00:04:10–00:05:59]` / p. 25 | 感知机假设与更新规则 | $h_\theta(x) = g(\theta^T x) \in \{0, 1\}$；更新规则 $\theta_j := \theta_j + \alpha (y^{(i)} - h_\theta(x^{(i)})) x_j^{(i)}$，与线性回归、逻辑回归外形一致但 $h_\theta(x)$ 含义不同。 |
| `[00:05:59–00:07:27]` | 三种误差取值 | $y^{(i)} - h_\theta(x^{(i)})$ 仅取三种标量值：预测正确为 $0$（不更新）；错分且 $y^{(i)}=1$ 为 $+1$（$\theta := \theta + \alpha x^{(i)}$）；错分且 $y^{(i)}=0$ 为 $-1$（$\theta := \theta - \alpha x^{(i)}$）。 |
| `[00:07:27–00:11:52]` | 超平面与法向量旋转几何 | 二维输入空间中方形（$y=1$）与圆形（$y=0$）两类样本，决策边界为 $\theta^T x = 0$，法向量 $\theta$ 垂直于超平面；新来方形样本落于负侧被错分时，$\theta' = \theta + \alpha x$ 缩小 $\theta$ 与 $x$ 的夹角（使点积由负转正），带动垂直超平面旋转跨过 $x$。 |
| `[00:12:39–00:14:25]` / p. 25 | 历史局限、Minsky 与停训 | 1950–1960 年代被视为大脑神经元粗糙模型；Marvin Minsky 指出单层感知机无法划分线性不可分构型（如异或 XOR）；无概率解释且非极大似然算法；线性不可分时不保证收敛，停训属设计选择（如逐步衰减学习率 $\alpha$）。 |

### Act 2 · 指数族分布：一张母公式的解剖与伯努利证明（镜 11–20；`[00:14:29–00:28:15]`；`main_notes.txt` §3.1 pp. 30–31）

| 原片位置 / 教材页码 | 核对对象 | 定稿采用的精确事实与公式 |
| :--- | :--- | :--- |
| `[00:14:29–00:16:49]` / p. 30 | 指数族统一形式（Eq. 3.1） | $p(y;\eta) = b(y)\exp(\eta^T T(y) - a(\eta))$；连续情形为概率密度函数 PDF，离散情形为概率质量函数 PMF；数据变量写作 $y$ 是因为稍后用于 GLM 建模监督学习输出。 |
| `[00:16:49–00:20:12]` / p. 30 | 四大构件与配分函数 | $\eta$ 为自然参数，$T(y)$ 为充分统计量（本课几乎全部例子满足 $T(y)=y$），$b(y)$ 为仅依赖 $y$ 的基础测度，$a(\eta)$ 为仅依赖 $\eta$ 的对数配分函数；改写为 $\frac{b(y)\exp(\eta^T T(y))}{\exp(a(\eta))}$ 可见 $e^{a(\eta)}$ 正是使总概率积分为 $1$ 的归一化配分函数。 |
| `[00:20:15–00:22:09]` | 维度匹配与分布族定义 | $\eta$ 与 $T(y)$ 维度相同（可为标量或向量）使 $\eta^T T(y)$ 为标量，$b(y)$ 与 $a(\eta)$ 为标量；固定 $(T, a, b)$ 即定义一个分布族，改变 $\eta$ 遍历族内不同成员。 |
| `[00:22:31–00:26:43]` / p. 31 | 伯努利分布归入指数族 | 二值 $y \in \{0, 1\}$，PMF 写为数学 if-else $p(y;\phi) = \phi^y (1-\phi)^{1-y} = \exp\big(\log(\frac{\phi}{1-\phi}) y + \log(1-\phi)\big)$；比对得 $b(y)=1$、$T(y)=y$、$\eta = \log\frac{\phi}{1-\phi}$；反解自然参数即自然涌现 Sigmoid 函数 $\phi = \frac{1}{1+e^{-\eta}}$。 |
| `[00:26:43–00:28:15]` / p. 31 | 伯努利对数配分函数 | $a(\eta) = -\log(1-\phi) = -\log\big(1 - \frac{1}{1+e^{-\eta}}\big) = \log(1 + e^\eta)$，完全表示为 $\eta$ 的纯函数。 |

### Act 3 · 高斯、分布图谱与指数族的三大数学奇迹（镜 21–30；`[00:28:18–00:40:30]`；`main_notes.txt` §3.1 pp. 31–32）

| 原片位置 / 教材页码 | 核对对象 | 定稿采用的精确事实与公式 |
| :--- | :--- | :--- |
| `[00:28:18–00:32:18]` / pp. 31–32 | 固定方差高斯归入指数族 | 令 $\sigma^2 = 1$（第 3 讲已证 $\sigma^2$ 不影响线性回归最优 $\theta$）：$p(y;\mu) = \frac{1}{\sqrt{2\pi}}\exp(-\frac{1}{2}(y-\mu)^2) = \frac{1}{\sqrt{2\pi}}e^{-y^2/2}\cdot\exp(\mu y - \frac{1}{2}\mu^2)$；匹配得 $b(y)=\frac{1}{\sqrt{2\pi}}e^{-y^2/2}$、$T(y)=y$、$\eta=\mu$、$a(\eta)=\frac{1}{2}\mu^2=\frac{1}{2}\eta^2$。 |
| `[00:32:24–00:32:51]` / p. 31 fn. 2 | 未知方差高斯问答 | 若 $\sigma^2$ 未知，高斯仍属指数族，此时 $\eta = (\eta_1, \eta_2)^T \in \mathbb{R}^2$ 为二维向量（教材脚注亦给出含离散度参数 $\tau$ 的推广形式 $c(\tau)=\sigma^2$）。 |
| `[00:38:21–00:40:15]` / p. 32 | 指数族完整分布图谱 | 实数 $\mathbb{R} \to$ 高斯；二值 $\{0,1\} \to$ 伯努利；非负整数计数 $\to$ 泊松（Poisson）；正实数/等待时间 $\to$ 伽马（Gamma）与指数分布（特别区分“指数分布”与“指数族”）；概率分布上的分布 $\to$ 贝塔（Beta）与狄利克雷（Dirichlet）；$k$ 类离散输出 $\to$ 多项分布（Multinomial）。 |
| `[00:32:58–00:36:22]` | 指数族三大数学性质 | （1）关于自然参数 $\eta$ 的 MLE 恒为凹优化，等价地负对数似然 NLL 恒为凸函数；（2）$\mathbb{E}[y;\eta] = \frac{\partial a(\eta)}{\partial \eta}$、$\operatorname{Var}(y;\eta) = \frac{\partial^2 a(\eta)}{\partial \eta^2}$，求矩只需微分无需积分；（3）多维 $\eta$ 问答：二阶导推广为 Hessian 矩阵 $\nabla^2_\eta a(\eta) = \operatorname{Cov}(T(y)) \succeq 0$，直接保证 $a(\eta)$ 与 NLL 凸性。 |

### Act 4 · 广义线性模型（GLM）：三条公理统一最小二乘与逻辑回归（镜 31–40；`[00:36:35–01:07:57]`；`main_notes.txt` §3.2 pp. 32–34）

| 原片位置 / 教材页码 | 核对对象 | 定稿采用的精确事实与公式 |
| :--- | :--- | :--- |
| `[00:59:21–00:59:35]` / p. 32 | 商店客流 / 网页访问计数动机 | 根据促销、广告、天气、星期等特征 $x$ 预测每小时到店人数或网站访问量（非负计数 $y$），可用泊松分布构造 GLM。 |
| `[00:37:21–00:42:34]` / p. 33 | GLM 三条核心假设 / 设计选择 | ① $y \mid x; \theta \sim \operatorname{ExponentialFamily}(\eta)$；② 测试时输出期望充分统计量 $h_\theta(x) = \mathbb{E}[T(y) \mid x; \theta]$（常为 $\mathbb{E}[y \mid x; \theta]$）；③ 设计选择：线性连接 $\eta = \theta^T x$（向量情形 $\eta_i = \theta_i^T x$）。 |
| `[00:43:40–00:46:33]`, `[00:51:46–00:56:13]` / p. 34 | 三层参数空间与响应/连接函数 | 模型参数 $\theta$（训练阶段唯一被优化的变量）$\xrightarrow{\theta^T x}$ 自然参数 $\eta$ $\xrightarrow{g(\eta)=\nabla_\eta a(\eta)}$ 规范参数（$\mu, \phi, \lambda$）；$g$ 称规范响应函数，$g^{-1}$ 称规范连接函数。 |
| `[00:42:34–00:42:55]`, `[00:56:33–00:58:21]` / pp. 33–34 | 推演 OLS 与逻辑回归 | 高斯 GLM：$h_\theta(x) = \mathbb{E}[y|x;\theta] = \mu = \eta = \theta^T x$（恒等响应）；伯努利 GLM：$h_\theta(x) = \mathbb{E}[y|x;\theta] = \phi = \frac{1}{1+e^{-\eta}} = \frac{1}{1+e^{-\theta^T x}}$（Sigmoid 响应自然推导而出）。 |
| `[00:46:33–00:51:45]` | 统一训练法则与优化器问答 | 对 $\log p(y^{(i)}|x^{(i)};\theta)$ 执行极大似然梯度上升，无论选哪种指数族分布均导出同一更新式 $\theta_j := \theta_j + \alpha (y^{(i)} - h_\theta(x^{(i)})) x_j^{(i)}$；全样本求和即批量梯度上升，实战中当特征维数低于数千时最常用牛顿法。 |
| `[01:01:12–01:07:57]` | 回归与分类的数据生成可视化 | 回归：每个 $x$ 处以 $\theta^T x = \eta = \mu$ 为均值立起单位方差高斯钟形密度并采样 $y$；分类：$\eta = \theta^T x$ 经 Sigmoid 映射为概率 $\phi(x)$（$\eta=0$ 处为 $0.5$）并按局部伯努利采样 $0/1$；MLE 从散点反向反推最可能的 $\theta$。 |

### Act 5 · 多分类 Softmax 回归：从多项分布 GLM 到 Logits 管线（镜 41–50；`[01:07:58–01:18:35]`；`main_notes.txt` §2.3 pp. 25–26）

| 原片位置 / 教材页码 | 核对对象 | 定稿采用的精确事实与公式 |
| :--- | :--- | :--- |
| `[01:07:58–01:11:34]` / p. 25 | 多分类设定与独热向量 | $y \in \{1,\dots,k\}$（教材邮件三分类：垃圾邮件/个人邮件/工作邮件；课堂三类几何图形：三角、方块、圆，推广至数千类）；标签用独热向量 $y \in \{0,1\}^k$ 表示，条件分布为多项分布（$\sum_{i=1}^k \phi_i = 1$）。 |
| `[01:11:34–01:15:00]` / pp. 25–26 | 逐类参数向量与线性划分 | 每类配独立参数向量 $\theta_c \in \mathbb{R}^n$（合为 $n \times k$ 矩阵），各自定义超平面 $\theta_c^T x = 0$ 与正负半空间；得分最高者胜出，将特征平面切分为 $k$ 个线性决策区域。 |
| `[01:15:00–01:18:35]` / p. 26 Eqs. 2.9–2.11 | Logits → Exp → 归一化管线 | 原始得分 $t_i = \theta_i^T x \in (-\infty, +\infty)$ 称 logits，存在非 $[0,1]$ 与和不为 $1$ 两大障碍；经指数化 $\exp(t_i)>0$ 与归一化得 $\phi_i = \frac{\exp(\theta_i^T x)}{\sum_{j=1}^k \exp(\theta_j^T x)}$，输出落在概率单纯形上的完整分布 $\hat{p}(y|x)$。 |
| `[01:08:33–01:09:05]` & 经典 GLM §3.3 | 多项分布归入指数族与 $\theta_k=0$ 约简 | 令 $\phi_k = 1 - \sum_{i=1}^{k-1}\phi_i$，指示充分统计量 $(T(y))_i = \mathbf{1}\{y=i\} \in \mathbb{R}^{k-1}$，$b(y)=1$，自然参数 $\eta_i = \log(\phi_i/\phi_k)$（并约定 $\eta_k=0$），$a(\eta) = \log(1+\sum_{j=1}^{k-1}e^{\eta_j})$；代入 $\eta_i = \theta_i^T x$ 配 $\theta_k = \vec{0}$。利用平移不变性 $\theta_i \mapsto \theta_i - c$（公因子 $e^{-c^T x}$ 上下约去）证明 $k-1$ 向量与对称 $k$ 向量完全等价，且 $k=2$ 时退化为逻辑回归 Sigmoid。 |

### Act 6 · 交叉熵损失、极大似然梯度与统一大一统图景（镜 51–60；`[01:18:35–01:21:53]`；`main_notes.txt` §2.3 pp. 26–27）

| 原片位置 / 教材页码 | 核对对象 | 定稿采用的精确事实与公式 |
| :--- | :--- | :--- |
| `[01:18:35–01:21:23]` / pp. 26–27 Eqs. 2.12–2.15 | 交叉熵损失与单样本坍缩 | 真实独热分布 $p(y)$ 与预测分布 $\hat{p}(y)$ 间的交叉熵 $H(p, \hat{p}) = -\sum_{c=1}^k p(c)\log\hat{p}(c)$；因独热向量仅在真实类 $y$ 处为 $1$，直接坍缩为单样本负对数似然 $\ell_{\text{ce}}(t, y) = -\log\frac{\exp(\theta_y^T x)}{\sum_{j=1}^k \exp(\theta_j^T x)}$；全训练集求和得总损失 $\ell(\theta)$。 |
| `[01:21:23–01:21:37]` / p. 27 Eqs. 2.16–2.19 | Logits 梯度与链式法则更新 | $\frac{\partial \ell_{\text{ce}}(t, y)}{\partial t_i} = \phi_i - \mathbf{1}\{y = i\}$（向量写法 $\frac{\partial \ell_{\text{ce}}}{\partial t} = \phi - e_y$）；由链式法则得 $\frac{\partial \ell_{\text{ce}}}{\partial \theta_i} = (\phi_i - \mathbf{1}\{y=i\}) x$，全训练集梯度 $\nabla_{\theta_i}\ell(\theta) = \sum_{j=1}^m (\phi_i^{(j)} - \mathbf{1}\{y^{(j)}=i\}) x^{(j)}$，以梯度下降更新参数。 |
| `[01:21:43–01:21:53]` / Ch. 4 p. 35 | 判别式总结与生成式预告 | 线性回归、逻辑回归、GLM 与 Softmax 均直接建模 $p(y|x)$（判别式学习算法）；下一讲将转向建模 $p(x|y)$ 与 $p(y)$ 再借贝叶斯定理反推后验的生成式学习算法（GDA 与朴素贝叶斯）。 |

## 素材与许可

课堂原片与字幕版权归 Stanford University / Stanford Online 所有；官方教材版权归 Tengyu Ma & Andrew Ng 所有。全片 3 处 `#F2F1EC` 暖纸学术文献切面仅限镜 **03**（感知机阶跃与更新规则，`Ma & Ng, CS229 Notes §2.2`）、镜 **24**（伯努利与固定方差高斯指数族对照表，`Ma & Ng, CS229 Notes §3.1`）与镜 **49**（Softmax 交叉熵方程与 $\theta_k=0$ 约简对照，`Ma & Ng, CS229 Notes §2.3 & §3.2`），相邻间距分别为 21 镜（约 13 分钟）与 25 镜（约 15 分钟），均远超 5 分钟红线，右下角规范署名。本仓库不提交课堂录像、音轨或整页 PDF 截图。
