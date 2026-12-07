# 真实课堂原录底稿 · Stanford CS229 L02（线性回归、梯度下降与正规方程）

> **Stanford CS229 · Machine Learning · Autumn 2018 · Lecture 2: Linear Regression and Gradient Descent**。主讲 **Andrew Ng**；[Stanford Online 课堂原片](https://www.youtube.com/watch?v=4b4MUYve_U8)（全长 `01:18:17`）。完整英文字幕原录存于 `local/transcripts/cs229-l02/cs229-l02-2018.en.txt`（1,264 行，`[00:00:03]` 至 `[01:18:10]`），配套公式与数值核对见 [sources.md](sources.md) 及官方教材 `local/sources/cs229/main_notes.pdf`（Part I pp. 7–16）。
>
> 下列区间为原录首末行时间戳，引句均为逐字稿原话；镜号对应本片 6 幕 60 镜精编版。

---

## Act 1 · 从房价散点到线性假设空间 · From Portland Houses to the Hypothesis Space

- **`[00:00:03–00:00:44]`（镜 01 · First in-depth learning algorithm）**：吴恩达开场预告本讲将首次深入拆解一个学习算法——线性回归，依次推进批量与随机梯度下降以及正规方程，同时奠定整学期通用的符号与概念地基。原话（`00:00:10`）：*“the first in-depth discussion of a learning algorithm, linear regression”*。
- **`[00:00:44–00:01:55]`（镜 02 · From ALVINN to continuous regression）**：回顾周一播放的 ALVINN 自动驾驶汽车视频：输入 $x$ 是车前路况图像，输出 $y$ 是连续转向角，构成典型的监督学习回归问题（区别于离散输出的分类问题）。原话（`00:01:22`）：*“because the output Y that you want is a continuous value, right?”*。
- **`[00:01:55–00:03:01]`（镜 03 · Portland housing dataset）**：为化繁为简，改用从 Craigslist 采集的俄勒冈州波特兰真实房价数据（面积平方英尺与千美元标价，如 2,104 平方英尺对应 400 千美元），并顺口笑称岳父住在波特兰郊外且热衷房地产。原话（`00:02:25`）：*“there's a house that is 2,104 square feet whose asking price was $400,000.”*。
- **`[00:03:01–00:04:43]`（镜 04 · Supervised learning workflow）**：画出监督学习标准工作流：训练集送入学习算法，算法输出假设函数 $h$，再由 $h$ 接收新房面积并给出预测价格；强调把这套结构讲清能为整学期更复杂算法打底。原话（`00:03:50`）：*“the job of the learning algorithm is to input a training set, and output a hypothesis.”*。
- **`[00:04:43–00:05:35]`（镜 05 · Linear / affine hypothesis）**：讨论算法设计的第一个决策——如何表示假设 $h$，先取单特征直线 $h(x) = \theta_0 + \theta_1 x$，并顺带致意在座数学系同学：严格来说含截距项应称仿射函数，机器学习习惯统称线性函数。原话（`00:05:17`）：*“technically this is an affine function.”*。
- **`[00:05:35–00:06:48]`（镜 06 · Adding number of bedrooms）**：扩展至多特征情形，引入第二个特征 $x_2$（卧室数量），得到 $h(x) = \theta_0 + \theta_1 x_1 + \theta_2 x_2$。原话（`00:06:34`）：*“h of x equals, theta 0 plus theta 1, X1, plus theta 2, X2”*。
- **`[00:06:48–00:08:20]`（镜 07 · Dummy feature $x_0 = 1$）**：为使记号紧凑，约定恒等于 1 的哑特征 $x_0 = 1$，将假设写成求和 $\sum_{j=0}^{n}\theta_j x_j = \theta^T x$，此时 $\theta$ 与 $x$ 均为 $n+1$ 维向量。原话（`00:07:41`）：*“a dummy feature that always takes on the value of 1”*。
- **`[00:08:20–00:12:51]`（镜 08 · Standard CS229 notation）**：系统确立整学期符号：$m$ 为训练样本数，$n$ 为特征数，$x$ 为输入特征，$y$ 为目标变量，$(x^{(i)}, y^{(i)})$ 为第 $i$ 个训练样本（强调括号上标不是幂次，如 $x_1^{(1)} = 2104$）；并坦诚「hypothesis」是沿用几十年的历史旧名。原话（`00:10:37`）：*“So the superscript parentheses i, that's not exponentiation.”*。
- **`[00:12:51–00:14:17]`（镜 09–10 · $h_\theta(x)$ and choosing $\theta$）**：补充脚标记号 $h_\theta(x)$ 以强调假设同时依赖参数 $\theta$ 与特征 $x$，明确学习算法的任务就是挑选参数 $\theta$ 使训练集上的预测值尽可能逼近真实房价。原话（`00:13:23`）：*“let's choose Theta such that h of x is close to y, for the training examples.”*。

---

## Act 2 · 最小二乘代价面与三维损失碗 · Least-Squares Cost & the 3D Loss Bowl

- **`[00:14:17–00:16:39]`（镜 11–12 · Ordinary least squares cost function）**：逐步搭出最小二乘代价函数 $J(\theta) = \frac{1}{2}\sum_{i=1}^{m}(h_\theta(x^{(i)}) - y^{(i)})^2$，解释前面乘 $\frac{1}{2}$ 不改变极小值点，只为后续求导时把平方落下的 2 抵消掉。原话（`00:16:03`）：*“putting a one-half there would make some of the math a little bit simpler.”*。
- **`[00:16:43–00:17:20]`（镜 12 · Why squared error?）**：回应常见疑问——为什么用平方误差而非绝对误差或四次方误差，预告下周广义线性模型与高斯噪声假设将给出概率层面的严密解释。原话（`00:17:06`）：*“using squared error corresponds to a Gaussian”*。
- **`[00:17:41–00:22:03]`（镜 13–14 · Gradient descent on a 3D surface）**：引入梯度下降：从全零向量 $\vec{0}$ 或随机值初始化 $\theta$，想象站在以 $(\theta_0, \theta_1)$ 为水平面、$J(\theta)$ 为高度的山坡上，环顾 360 度寻找最陡下坡方向迈出一小步，周而复始。原话（`00:20:51`）：*“turn around all 360 degrees and look all around you”*。
- **`[00:22:03–00:22:49]`（镜 15 · Local optima vs. linear regression）**：演示一般非凸山坡上稍微右移初始点就会滑入另一处局部极小谷底，随即预告线性回归的特殊性质——不存在多余的局部极小值。原话（`00:22:41`）：*“when you run gradient descents on linear regression, it turns out that there will not be local optimum”*。
- **`[00:22:49–00:25:56]`（镜 16、20 · Formal update rule & assignment `:=`）**：写下梯度下降更新式 $\theta_j := \theta_j - \alpha \frac{\partial}{\partial \theta_j} J(\theta)$（对 $j=0,\dots,n$ 同步更新），区分赋值符号 `:=` 与事实等号 `=`，介绍学习率 $\alpha$ 与偏导数的最陡下降含义。原话（`00:24:12`）：*“a colon equals a plus 1. This means increment the value of a by 1.”*。
- **`[00:26:04–00:26:41]`（镜 19 · Student Q&A on learning rate $\alpha$）**：现场学生追问如何定学习率 $\alpha$；吴恩达笑答理论归理论，实战把特征缩放到 $[-1, 1]$ 后通常先试 $0.01$ 再按需放大或缩小。原话（`00:26:13`）：*“In practice, you set to 0.01.”*。
- **`[00:39:08–00:40:28]`（镜 17–18 · Student Q&A: why minus instead of plus?）**：现场学生追问为何减去 $\alpha$ 倍梯度而非加上；吴恩达以一维抛物线 $J(\theta) = \theta^2$ 演示正导数处必须左移减小 $\theta$ 才能下坡。原话（`00:39:30`）：*“Why are you subtracting Alpha times the gradient rather than adding Alpha times the gradient?”*。

---

## Act 3 · LMS 推导、等高线正交与批量梯度下降 · LMS Derivation, Orthogonal Contours & BGD

- **`[00:26:48–00:31:40]`（镜 21–23 · Single-example derivative & LMS rule）**：先假设只有 1 条样本 $(x, y)$，用链式法则对 $\frac{1}{2}(h_\theta(x) - y)^2$ 求关于 $\theta_j$ 的偏导：2 与 $\frac{1}{2}$ 抵消，展开求和后仅 $\theta_j x_j$ 一项存活，得 $(h_\theta(x) - y)x_j$，代入梯度下降即得 LMS 更新规则。原话（`00:30:01`）：*“the only term that even depends on Theta J is the term Theta JXJ.”*。
- **`[00:31:43–00:33:52]`（镜 24 · Extending to all $m$ examples）**：利用和的导数等于导数的和，补回 $i=1 \dots m$ 的全部训练样本，得到完整批量梯度下降更新循环。原话（`00:32:07`）：*“the derivative of a sum is the sum of the derivatives, right?”*。
- **`[00:33:52–00:36:03]`（镜 25–26 · Convex bowl, elliptical contours & orthogonality）**：指出线性回归代价 $J(\theta)$ 是平方项之和构成的凸二次大碗，唯一局部极小即全局极小；水平切片得到同心椭圆等高线，且最陡下降步永远与等高线方向成 90 度正交。原话（`00:35:39`）：*“the direction of steepest descent is always at 90 degrees, is always orthogonal, to the contour direction”*。
- **`[00:36:03–00:37:12]`（镜 29 · Learning rate overshoot & exponential search）**：解释 $\alpha$ 过大越过谷底甚至导致 $J(\theta)$ 反升，过小则迭代极慢；分享自己常用指数倍增网格（$0.01, 0.02, 0.04, 0.08$）试出最快下降步长。原话（`00:36:56`）：*“usually try them on an exponential scale.”*。
- **`[00:37:14–00:39:06]`（镜 27–28 · Visualizing Portland 49-point fit）**：在真实波特兰 49 点数据集上同步演示：$\theta = (0, 0)$ 对应水平零线，第 1、2、3、4 轮迭代直至收敛，直线逐步贴合数据点；对应 `main_notes.pdf` pp. 12–13 给出单特征 $(\theta_0=71.27, \theta_1=0.1345)$ 与双特征 $(\theta_0=89.60, \theta_1=0.1392, \theta_2=-8.738)$ 实测结果。原话（`00:37:23`）：*“there are actually 49 points in this dataset. So m the number of training examples is 49”*。
- **`[00:40:33–00:41:59]`（镜 30 · Naming Batch Gradient Descent）**：揭示此版本算法又名「批量梯度下降」——因为每走一步都把全部 $m$ 个样本打包当作一个整批求和。原话（`00:41:54`）：*“I'm gonna process all the data as a batch, so hence the name batch gradient descent.”*。

---

## Act 4 · 千万样本的瓶颈与随机梯度下降 · Big-Data Bottleneck & Stochastic Gradient Descent

- **`[00:42:00–00:44:13]`（镜 31 · Big-data scanning cost）**：举例美国人口普查全美房价数据集或上亿样本、几十上百 TB 数据集，指出 BGD 每更新一次参数就要全盘扫一遍磁盘，跑几百上千轮代价难以承受。原话（`00:43:43`）：*“every single step of gradient descent requires that you read through your entire data-set”*。
- **`[00:44:13–00:47:58]`（镜 32–35 · Stochastic gradient descent & oscillation）**：写出随机梯度下降（SGD）伪代码（内层按 $i = 1 \dots m$ 逐条更新全体 $\theta_j$），在椭圆等高线上画出带噪声的曲折路径：平均朝向全局极小值、初期进展神速，但永远不会严格停在极小点，而是围绕谷底持续来回振荡。原话（`00:47:17`）：*“stochastic gradient descent will actually, never quite converge.”*。
- **`[00:48:12–00:50:30]`（镜 36–38 · Q&A: switching to BGD, mini-batch & decaying $\alpha$）**：回答学生关于先 SGD 再切 BGD 的提问：提到了 CS230 中每次取约 100 条样本的 Mini-Batch GD；解释 TB 级语音数据实战从不跑完整 BGD，谷底附近参数已足够好用，而最常用的收敛技巧是随时间缓慢衰减学习率 $\alpha$ 来缩小振荡区域。原话（`00:50:05`）：*“The thing that actually is more common, is to slowly decrease the learning rate.”*。
- **`[00:50:39–00:52:46]`（镜 39–40 · Stopping criterion, $\alpha$ scaling & rule of thumb）**：回答何时停训（监控 $J(\theta)$ 曲线趋平）、SGD 学习率不应简单除以 $m$（否则退化得和 BGD 一样慢），并总结实战准则：几百几千条小数据直接用 BGD 省心，超大数据集果断用 SGD。原话（`00:52:12`）：*“I would almost always just use batch gradient descent because it's one less thing to fiddle with”*。

---

## Act 5 · 矩阵求导与迹算子工具箱 · Matrix Calculus & Trace Operator Toolkit

- **`[00:52:46–00:56:02]`（镜 41 · Normal equations preview）**：指出 GLM 与神经网络必须靠迭代梯度下降，唯独线性回归有一步直达全局最优的解析解——正规方程；好的矩阵求导记号能把几黑板繁琐代数压缩成短短四行。原话（`00:55:10`）：*“allows you to derive the normal equation in roughly four lines of linear algebra”*。
- **`[00:56:02–01:01:35]`（镜 42–44 · Vector gradient & matrix derivative definition）**：定义列向量梯度 $\nabla_\theta J(\theta) \in \mathbb{R}^{n+1}$ 与一般矩阵导数 $\nabla_A f(A)$（保持与 $A$ 相同维数，逐元素取偏导），现场演算 $f(A) = A_{11} + A_{12}^2$ 的 $2\times 2$ 矩阵导数，并回答学生确认向量梯度是 $(n+1)\times 1$ 矩阵的特例。原话（`00:59:24`）：*“this itself will be a matrix with the same dimension of a”*。
- **`[01:01:49–01:03:23]`（镜 42 · High-level derivation blueprint）**：给出总路线图：求 $\nabla_\theta J(\theta)$、令其等于零向量 $\vec{0}$、解出 $\theta$ 即一步到位。原话（`01:02:38`）：*“You take derivatives with respect to Theta and set it equal to 0.”*。
- **`[01:03:27–01:04:54]`（镜 45–46 · Trace operator & transpose invariance）**：定义方阵的迹 $\operatorname{tr}(A) = \sum_i A_{ii}$；借 45 度主对角线翻转直觉说明 $\operatorname{tr}(A) = \operatorname{tr}(A^T)$。原话（`01:04:38`）：*“you're just flipping it along the 45 degree axis. And so the diagonal entries actually stay the same”*。
- **`[01:04:54–01:07:22]`（镜 47–50 · Cyclic permutation & trace derivatives）**：列出迹的循环置换性 $\operatorname{tr}(AB) = \operatorname{tr}(BA)$、$\operatorname{tr}(ABC) = \operatorname{tr}(CAB)$，以及核心求导公式 $\nabla_A \operatorname{tr}(AB) = B^T$ 与二次型矩阵迹导数（类比标量 $\frac{d}{da}(a^2 c) = 2ac$）。原话（`01:06:15`）：*“this is a cyclic permutation property.”*。

---

## Act 6 · 四行推导正规方程、正交投影与奇异矩阵 · Normal Equations, Orthogonal Projection & Singularity

- **`[01:07:44–01:12:36]`（镜 51–52 · Design matrix $X$ & vectorized $J(\theta)$）**：构造按行堆叠样本的设计矩阵 $X$ 与目标列向量 $y$，验证 $X\theta - y$ 恰好包含全部 $m$ 个预测误差，并借 $z^T z = \sum_i z_i^2$ 将代价函数写为 $J(\theta) = \frac{1}{2}(X\theta - y)^T(X\theta - y)$。原话（`01:09:13`）：*“the capital X called the design matrix.”*。
- **`[01:13:08–01:16:48]`（镜 53–56 · Expanding & solving the normal equations）**：展开四项二次式，利用迹与矩阵导数法则得出 $\nabla_\theta J(\theta) = X^T X \theta - X^T y$，令其为零得到正规方程 $X^T X \theta = X^T y$ 与闭式解 $\theta = (X^T X)^{-1} X^T y$。原话（`01:16:34`）：*“And the optimum value for Theta is Theta equals X transpose X inverse, X transpose y.”*。
- **`[01:17:07–01:17:32]`（镜 57–58 · Non-invertible $X^T X$ & redundant features）**：主动回应常见疑问——若 $X^T X$ 不可逆怎么办？通常源于冗余线性相关特征（或样本数不足，见 `main_notes.pdf` p. 16 脚注 3）；数值上可用伪逆（pseudoinverse），但更治本的是查出重复特征。原话（`01:17:11`）：*“what that usually means is you have redundant features, that your features are linearly dependent.”*。
- **`[01:17:35–01:18:10]`（镜 59–60 · Final Q&A & closing）**：回答末尾学生关于学习率选择的追问（偏经验试探，试几个值挑表现最好的），宣布下课并留给助教继续答疑。原话（`01:17:58`）：*“It's quite empirical, I think. So most people would try different values, and then just pick one.”*。
