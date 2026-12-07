# 真实课堂原录底稿 · Stanford CS229 L03（局部加权回归、最小二乘的概率解释、逻辑回归与牛顿法）

> **Stanford CS229 · Machine Learning · Autumn 2018 · Lecture 3: Locally Weighted & Logistic Regression**。主讲 **Andrew Ng**；[Stanford Online 课堂原片](https://www.youtube.com/watch?v=het9HFqo1TQ)（全长 `01:19:34`）。完整英文字幕原录存于 `local/transcripts/cs229-l03/cs229-l03-2018.en.txt`（1,208 行，`[00:00:03]` 至 `[01:19:27]`），配套公式与数值核对见 [sources.md](sources.md) 及官方教材 `local/sources/cs229/main_notes.pdf`（Ch. 1.3–1.4, Ch. 2.1, Ch. 2.4, pp. 16–24, 28–29）。
>
> 下列区间为原录首末行时间戳，引句均为逐字稿原话；镜号对应本片 6 幕 60 镜精编版。

---

## Act 1 · 局部加权回归与非参数建模 · Locally Weighted Regression & Non-Parametric Learning

- **`[00:00:03–00:01:18]`（镜 01 · Lecture roadmap）**：吴恩达承接上一讲线性回归（问题建模、梯度下降与正规方程），勾勒本讲四块环环相扣的主线：局部加权回归（让线性回归拟合高度非线性曲线）、线性回归的概率解释、第一套分类算法逻辑回归，以及加速优化的牛顿法。原话（`00:00:25`）：*“talk about locally weighted regression which is a way to modify linear regressions and make it fit very non-linear functions so you aren't just fitting straight lines.”*。
- **`[00:01:19–00:04:45]`（镜 02 · Notation recap & feature engineering dilemma）**：快速回顾 $x^{(i)}\in\mathbb{R}^{n+1}$（含哑特征 $x_0=1$）、$h_\theta(x)=\theta^T x$ 与代价函数 $J(\theta)$；指出遇到弯曲房价数据时，添加二次项 $x^2$ 最终会向下弯回，改试 $\sqrt{x}$ 或 $\log x$ 则暴露了手工挑选特征的难题。原话（`00:03:19`）：*“the problem with quadratic functions is that quadratic functions eventually start, you know, curving back down”*。
- **`[00:04:45–00:05:52]`（镜 03 · Complex nonlinear curve & underfit/overfit）**：画出一组起伏更复杂的散点曲线，指出手工猜测 $x^3$、$\sqrt[3]{x}$ 或 $x^{2/3}$ 极其困难（对应 `main_notes.pdf` p. 19 一次欠拟合、二次恰当、五次过拟合三联对比），由此引出绕开繁琐选特征的局部加权回归。原话（`00:05:25`）：*“it's actually quite difficult to find features, is it square root of x, log of x, x cube, like third root of x, x the power of 2/3.”*。
- **`[00:05:53–00:08:21]`（镜 04 · Parametric vs. non-parametric algorithms）**：正式区分参数学习算法（拟合固定有限组参数 $\theta_i$ 后即可从内存中抹去训练集）与非参数学习算法（以局部加权回归为首例：预测时须保留全部训练样本，存储开销随训练集规模线性增长）。原话（`00:07:26`）：*“Then you could erase a training set from your computer memory and make predictions just using the parameters Theta i”*。
- **`[00:08:22–00:11:05]`（镜 05 · Local neighborhood straight-line fitting）**：对比普通线性回归全局拟合一条直线与局部加权回归的做法：每当要在查询点 $x$ 处预测，就在 $x$ 轴邻近区域聚焦附近样本拟合一条局部直线（绿线），再评估该点值；换到另一个查询点时再重新聚焦新邻域拟合新直线（红线）。原话（`00:09:48`）：*“What you do is you look in a local neighborhood at the training examples close to that point x where you want to make a prediction.”*。
- **`[00:11:05–00:15:25]`（镜 06–07 · Weighted cost & Gaussian-shaped kernel）**：写下加权最小二乘目标 $\sum_i w^{(i)}(y^{(i)}-\theta^T x^{(i)})^2$ 与默认权重函数 $w^{(i)} = \exp\left(-\frac{(x^{(i)}-x)^2}{2\tau^2}\right)$；分析近点 $|x^{(i)}-x|$ 小时 $w^{(i)}\approx e^0 = 1$、远点 $|x^{(i)}-x|$ 大时 $w^{(i)}\approx 0$，从而等效只对邻近点的误差求和。原话（`00:12:09`）：*“If xi - x is small, then the weight will be close to 1.”*。
- **`[00:15:25–00:16:33]`（镜 08 · Not a Gaussian probability density）**：强调权重曲线虽呈高斯钟形，但与高斯概率密度无关——它积分不为 $1$，也不是随机变量的分布，纯粹是一个取值在 $0$ 到 $1$ 之间的加权函数。原话（`00:15:30`）：*“this is the shape of a Gaussian bell curve. But this has nothing to do with a Gaussian density, right, so this thing does not integrate to 1.”*。
- **`[00:16:33–00:18:50]`（镜 09 · Bandwidth parameter $\tau$ & overfitting/underfitting）**：回答学生关于窗宽选择的提问，引入带宽超参数 $\tau$（现场学生提醒补上分母平方 $\tau^2$）：$\tau$ 过大导致窗太宽而过度平滑（欠拟合），$\tau$ 过小导致窗太窄而拟合出锯齿状曲线（过拟合）。原话（`00:18:11`）：*“if tau is too broad, you end up over-smoothing the data and if tau is too thin you end up fitting a very jagged fit to the data.”*。
- **`[00:18:51–00:21:24]`（镜 10 · Q&A: extrapolation, kernels & scaling）**：回应三连问：LWR 不擅长数据范围外的外推；文献中存在自适应 $\tau$ 与三角紧支核；算法最适合低维（$n=2,3,4$）配数百至数千条样本（单次预测求解类似正规方程的线性系统），面对百万级数据时则需 KD-tree 等加速结构。原话（`00:20:01`）：*“locally weighted linear regression when you have a relatively low dimensional data set... when n is quite small like 2 or 3 or something and we have a lot of data.”*。

---

## Act 2 · 最小二乘的概率解释：高斯噪声与极大似然 · Probabilistic Interpretation of Least Squares

- **`[00:21:24–00:23:42]`（镜 11–12 · Why squared error? Generative noise model）**：兑现上一讲的承诺，追问为何选平方误差而非四次方或绝对误差。提出概率生成模型 $y^{(i)} = \theta^T x^{(i)} + \varepsilon^{(i)}$，其中误差项 $\varepsilon^{(i)}$ 囊括未建模因素（如卖家当天心情好坏、街道特征）与随机噪声。原话（`00:23:25`）：*“maybe one day that seller is in an unusually good mood or an unusually bad mood and so that makes the price go higher or lower.”*。
- **`[00:23:42–00:26:30]` & `[00:35:30–00:36:35]`（镜 13 · Gaussian IID noise & Central Limit Theorem）**：假设 $\varepsilon^{(i)} \stackrel{\text{IID}}{\sim} \mathcal{N}(0, \sigma^2)$，写出真高斯密度 $\frac{1}{\sqrt{2\pi}\sigma}\exp\left(-\frac{(\varepsilon^{(i)})^2}{2\sigma^2}\right)$ 并强调它确实积分为 $1$；答问时以中心极限定理解释为何众多弱相关小扰动之和趋近高斯，并坦诚同街房价并非严格独立但 IID 足够实用。原话（`00:35:45`）：*“because of central limit theorem, from statistics, most error distributions are Gaussian”*。
- **`[00:26:30–00:30:30]`（镜 14–15 · Conditional density & semicolon notation）**：推得 $p(y^{(i)}|x^{(i)};\theta) = \frac{1}{\sqrt{2\pi}\sigma}\exp\left(-\frac{(y^{(i)}-\theta^T x^{(i)})^2}{2\sigma^2}\right)$ 即 $y^{(i)}|x^{(i)};\theta \sim \mathcal{N}(\theta^T x^{(i)}, \sigma^2)$；解释分号 `;` 读作「以 $\theta$ 参数化」，因为频率学派中 $\theta$ 不是随机变量，不应对其做条件概率。原话（`00:28:56`）：*“theta is not a random variable. So you shouldn't condition on theta, which is why I'm gonna write a semicolon.”*。
- **`[00:30:30–00:35:29]`（镜 16 · Likelihood of parameters vs. probability of data）**：借 IID 独立性把联合分布拆成连乘 $L(\theta) = p(\vec{y}|X;\theta) = \prod_{i=1}^m p(y^{(i)}|x^{(i)};\theta)$；细讲「似然」与「概率」的视角区别：数值完全相同，固定数据变 $\theta$ 称参数的似然，固定 $\theta$ 变数据称数据的概率。原话（`00:32:51`）：*“the likelihood of the parameters is exactly the same thing as the probability of the data”*。
- **`[00:36:36–00:42:36]`（镜 17–20 · Log-likelihood, MLE, $\sigma^2$ cancellation & Q&A）**：引入极大似然估计（MLE），利用对数严格单调递增把连乘化为求和 $\ell(\theta) = m\log\frac{1}{\sqrt{2\pi}\sigma} - \frac{1}{2\sigma^2}\sum_{i=1}^m (y^{(i)}-\theta^T x^{(i)})^2$；指出常数首项与正缩放系数 $\frac{1}{\sigma^2}$ 均不改变最优点，证明最大化 $\ell(\theta)$ 严格等价于最小化最小二乘代价 $J(\theta)$，且与 $\sigma^2$ 取值无关。原话（`00:40:30`）：*“choosing the value of theta to minimize the least squares errors... that's just finding the maximum likelihood estimate for the parameters theta”*。

---

## Act 3 · 二分类困境与逻辑函数（Sigmoid）的诞生 · Binary Classification & the Sigmoid Function

- **`[00:42:36–00:44:08]`（镜 21–22 · Extending the probabilistic framework to binary classification）**：总结刚刚的两步通用框架（1. 设定 $p(y|x;\theta)$ 分布假设，2. 执行极大似然估计），正式切入目标 $y\in\{0, 1\}$ 的二分类问题。原话（`00:43:04`）：*“take this framework, and apply it to our first classification problem... where the value of Y is now either 0 or 1.”*。
- **`[00:44:08–00:46:18]`（镜 23–25、27 · Why linear regression fails for classification）**：演示拿线性回归配合 $0.5$ 阈值做二分类为何危险：只需在极右方再添一个理所当然标为 $1$ 的样本，最小二乘直线就会被大幅拽偏（蓝线变绿线），使 $0.5$ 决策边界严重错位；况且线性函数还会输出小于 $0$ 或大于 $1$ 的不自然数值。原话（`00:45:25`）：*“somehow adding this one example, it really didn't change anything, right? But somehow the straight line fit moved from the blue line to the green line.”*。
- **`[00:46:18–00:49:25]`（镜 26–29 · Logistic regression & Sigmoid function）**：引出吴恩达最常用的分类算法「逻辑回归」：要求 $h_\theta(x)\in[0, 1]$，定义 $h_\theta(x) = g(\theta^T x) = \frac{1}{1+e^{-\theta^T x}}$，其中 $g(z) = \frac{1}{1+e^{-z}}$ 称 Sigmoid 或 Logistic 函数（完全同义），过 $(0, 0.5)$ 且两端渐近于 $0$ 与 $1$（并结合 `main_notes.pdf` p. 22 推导 $g'(z)=g(z)(1-g(z))$）。原话（`00:46:35`）：*“the two learning algorithms I probably use the most often are linear regression and logistic regression.”*。
- **`[00:49:25–00:50:25]`（镜 30 · Preview of Generalized Linear Models）**：回应为何偏偏选 Sigmoid 而非其他从 $0$ 升到 $1$ 的曲线，预告下讲广义线性模型（GLM）将从底层原理统一推导出它。原话（`00:49:48`）：*“there's a broader class of algorithms called generalized linear models... of which this is a special case.”*。

---

## Act 4 · 伯努利似然、对数似然与三维凹山峰 · Bernoulli Likelihood & Concave Log-Likelihood

- **`[00:50:30–00:52:35]`（镜 31 · Probabilistic assumptions for binary labels）**：借第一讲乳腺癌肿瘤预测为例设定分布：$P(y=1|x;\theta) = h_\theta(x)$，$P(y=0|x;\theta) = 1 - h_\theta(x)$（若恶性概率 $10\%$，良性必为 $90\%$）。原话（`00:51:50`）：*“if a tumor has a 10% chance of being malignant, that means it must have a 90% chance of being benign.”*。
- **`[00:52:35–00:55:25]`（镜 32 · Nifty exponentiation trick）**：利用 $y\in\{0, 1\}$ 把两条等式压缩成一行 $p(y|x;\theta) = (h_\theta(x))^y (1-h_\theta(x))^{1-y}$：无论 $y$ 取 $1$ 还是 $0$，其中一项因指数为 $0$ 而等于 $1$，精准切换出对应概率。原话（`00:54:56`）：*“one of these two terms switches off, because it's exponentiated to the power of 0.”*。
- **`[00:55:53–00:58:54]`（镜 33–36 · Likelihood, log-likelihood & clinical prediction）**：写出独立样本连乘似然 $L(\theta)$ 与对数似然 $\ell(\theta) = \sum_{i=1}^m [y^{(i)}\log h_\theta(x^{(i)}) + (1-y^{(i)})\log(1-h_\theta(x^{(i)}))]$，勾勒从训练集最大化 $\ell(\theta)$ 到为明日新患者预测恶性概率的完整闭环。原话（`00:58:35`）：*“when a new patient walks into the doctor's office you would take the features of the new tumor and then use H of theta to estimate the chance”*。
- **`[00:58:55–01:00:40]` & `[01:02:15–01:03:06]`（镜 37–40 · Gradient ascent & concavity）**：推出梯度上升 $\theta_j := \theta_j + \alpha\frac{\partial}{\partial\theta_j}\ell(\theta)$，解释为何从减号变为加号（向上爬凹山峰而非向下滑凸碗）；答问确认 $\ell(\theta)$ 是凹函数，绝无多余局部极大值。原话（`01:02:29`）：*“this is a concave function. So there are no local op. The only maximum is a global maxima.”*。

---

## Act 5 · 精确求导、批量梯度上升与“同形不同神”之谜 · Gradient Ascent Derivation & the LMS Lookalike

- **`[01:00:40–01:02:14]`（镜 41–45 · Calculus derivation & Batch Gradient Ascent）**：指出完整求导步骤详载于课程笔记（`main_notes.pdf` p. 23 Eq. 2.2），通过链式法则与 $g'(z)=g(z)(1-g(z))$ 化简得 $\frac{\partial\ell}{\partial\theta_j} = (y-h_\theta(x))x_j$，写出批量梯度上升更新规则 $\theta_j := \theta_j + \alpha\sum_{i=1}^m (y^{(i)}-h_\theta(x^{(i)}))x_j^{(i)}$（并现场补回学习率 $\alpha$）。原话（`01:01:41`）：*“actually I'm sorry, I forgot the learning rate. Yeah, it's your learning rate Alpha.”*。
- **`[01:03:06–01:04:45]`（镜 46–48 · The lookalike paradox & historical anecdote）**：向全班抛出核心思考题：明明刚证明线性回归不适合分类，绕了一大圈却得到与 LMS 表面一模一样的更新式，究竟变了什么？揭示答案在于 $h_\theta(x)$ 已换成非线性 Sigmoid 函数，并笑谈早期学界曾因式子长得太像而争论谁先发明。原话（`01:04:01`）：*“what happened is the definition of H of theta is now different than before but the surface level of the equation turns out to be the same.”*。
- **`[01:04:47–01:05:25]`（镜 49–50 · No closed-form solution & bridge to Newton）**：回答学生提问确认逻辑回归没有类似正规方程的闭式解，必须用迭代优化算法，顺势引入比梯度上升大步得多的牛顿法。原话（`01:05:06`）：*“There is no known way to just have a close form equation... which is why you always have to use an iterative optimization algorithm”*。

---

## Act 6 · 牛顿法、二次收敛与黑塞矩阵的 $O(n^3)$ 代价 · Newton's Method, Quadratic Convergence & the Hessian

- **`[01:05:30–01:08:33]`（镜 51 · From baby steps to root finding）**：对比梯度上升每次迈“小碎步”（常需 100 或 1000 轮）与牛顿法大约 10 轮收敛的跃升；将最大化 $\ell(\theta)$ 转化为寻找一阶导数零点 $f(\theta) = \ell'(\theta) = 0$。原话（`01:06:00`）：*“it takes a baby step, takes a baby step, take a baby step, it takes a lot of iterations for gradient ascent to converge.”*。
- **`[01:08:33–01:14:22]`（镜 52–54 · Tangent line iteration & 1D update rule）**：在一维曲线 $f(\theta)$ 上从 $\theta^{(0)}$ 出发画切线求横轴交点，经四步迅速逼近零点（结合 `main_notes.pdf` p. 28 数值 $4.5\to 2.8\to 1.8\to 1.3$）；由直角三角形斜率 $f'(\theta^{(0)}) = f(\theta^{(0)})/\Delta$ 推出 $\theta^{(t+1)} := \theta^{(t)} - f(\theta^{(t)})/f'(\theta^{(t)})$，代入 $f=\ell'$ 得 $\theta^{(t+1)} := \theta^{(t)} - \ell'(\theta^{(t)})/\ell''(\theta^{(t)})$。原话（`01:14:16`）：*“So it's really, uh, the first derivative divided by the second derivative.”*。
- **`[01:14:22–01:15:55]`（镜 55 · Quadratic convergence）**：解释牛顿法的二次收敛特性：在极值附近每迭代一次，精确小数位数约翻一倍，举例误差从 $0.01$ 骤降至 $0.0001$ 再到 $0.00000001$。原话（`01:15:32`）：*“the number of significant digits that you have converged, the minimum doubles on a single iteration.”*。
- **`[01:15:55–01:18:56]`（镜 56–59 · Multidimensional Hessian & $O(n^3)$ rule of thumb）**：推广至向量参数 $\theta\in\mathbb{R}^{n+1}$ 得 $\theta^{(t+1)} := \theta^{(t)} - H^{-1}\nabla_\theta\ell(\theta)$，定义 $(n+1)\times(n+1)$ 二阶偏导黑塞矩阵 $H$；给出清晰工程准则：参数约 $10$ 或 $50$ 维时黑塞求逆轻松，牛顿法常在 $10$ 至 $15$ 轮内完胜；若达 $10,000$、$50,000$ 乃至 $100,000$ 维，构造与求逆巨阵过于昂贵，应转用梯度法。原话（`01:18:11`）：*“if you have 10 parameters, or 50 parameters, I would very likely use Newton's method... if you have 10,000 parameters... I will use gradient descent then.”*。
- **`[01:18:56–01:19:27]`（镜 60 · Closing & GLM preview）**：结束牛顿法讨论，预告周三将由 Anand 讲授广义线性模型（GLM），自己因赴华盛顿出差下周回归。原话（`01:19:05`）：*“On Wednesday, you'll hear about generalized linear models.”*。
