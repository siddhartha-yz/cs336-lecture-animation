# 真实课堂原录底稿 · CS229 L10（Unsupervised Learning I: K-Means Clustering & Gaussian Mixture Models）

> **Stanford CS229 · Machine Learning · Spring 2026 · Lecture 9**（本系列编排为 **`cs229-l10`**）。主讲 **Chris Ré**；[Stanford Online 官方课堂原片](https://www.youtube.com/watch?v=bSmIGBCoffA)。原课总时长 **01:16:23**（`4,583s`）；官方人工英文字稿 `local/transcripts/cs229-spring2026/cs229-l09-spr26.en.txt`，共 **3,262 行**（`[00:00:05]` 至 `[01:16:23]`）。配套官方笔记 `local/sources/cs229/main_notes.pdf`（Ch. 10 pp. 147–149、Ch. 11.1 pp. 150–153、Ch. 11.2–11.3 pp. 153–156）。
>
> 注：全部 60 镜（`s01..s60`）100% 忠实锚定课堂实录时间戳与官方讲义公式，无任何脱离真源的虚构内容；少量字幕同音误写与口误勘误（如 `elbow` → `ELBO`、`Vasily` → `Sergei Vassilvitskii`）详记于 [sources.md](sources.md)。

---

## Act 1 · Unsupervised Learning & The K-Means Mechanics（`s01`–`s10`）

- **`[00:00:05–00:01:39]`（`s01`）**：Chris Ré 开场宣布进入无监督学习（无标签数据），点出过去十年无标签与弱标签学习的复兴，并确立本讲两大经典对偶算法——k-means 与 Gaussian Mixture Models（GMM），预告期望最大化（EM）与 ELBO（原字幕误转写为 *elbow*，提及博士生为扩散风格估计器写 ELBO）。原话（`00:00:36`）：*“which are k-means and the Gaussian mixture model.”*
- **`[00:01:39–00:02:14]`（`s02`）**：阐明教学核心目标——算法本身五分钟就能查到，真正价值在于逼迫学习者直面机器学习最根本的建模追问：我们在建模什么、如何向模型注入结构、又从中提取出什么。原话（`00:01:58`）：*“What are we modeling? How are we putting structure into our models? What are we pulling out of it?”*
- **`[00:02:16–00:04:06]`（`s03`）**：白板并置监督学习与无监督学习——监督世界有正负标签给出唯一规范分隔边界；抹去标签后仅余光秃点云，需要从数据自身发现凝聚簇与定性结构。原话（`00:03:22`）：*“This is unsupervised. There are no labels.”*
- **`[00:04:06–00:05:25]`（`s04`）**：确立无监督学习基本权衡——更强的建模假设、更弱的理论保证；回应学生追问，指出困难既有定性层面（失去类别标签结构），也有计算复杂度层面——寻找 k-means 全局最优解是 NP-hard。原话（`00:04:39`）：*“So we'll make stronger assumptions and accept weaker guarantees.”*
- **`[00:06:27–00:08:25]` + Notes Ch. 10 p. 147（`s05`）**：形式化聚类问题输入：无标签训练集 $\{x^{(1)}, \dots, x^{(n)}\} \subset \mathbb{R}^d$ 与簇数整数 $k$（以 $k=2$ 为例），目标是为每个点求出离散分配 $c^{(i)} \in \{1, \dots, k\}$。原话（`00:07:43`）：*“So that's what this Ci equals j is going to mean, says point i goes to cluster j.”*
- **`[00:08:26–00:09:40]` + Notes p. 147（`s06`）**：引入 $k$ 个可移动簇质心 $\mu_1, \dots, \mu_k \in \mathbb{R}^d$ 并随机初始化（笔记 p. 147 亦注可随机抽取 $k$ 个样本作初始点）；阐释 k-means 之“means”即收敛后质心落于各自簇的算术中心。原话（`00:09:17`）：*“And so the means here refers to the mean of their cluster.”*
- **`[00:10:07–00:11:30]` + Notes p. 147（`s07`）**：详解迭代第 1 步——固定质心，将每个 $x^{(i)}$ 分配给最近质心 $c^{(i)} := \arg\min_j \|x^{(i)} - \mu_j\|^2$；解释平方项不改变最近邻排序，仅为后续最小二乘目标埋下便利。原话（`00:11:17`）：*“You could say, does it matter that it's squared? Not really, but I'll use the square later in a convenience”*。
- **`[00:12:20–00:13:18]` + Notes p. 147（`s08` · Cotton-Paper Plate #1）**：详解迭代第 2 步——固定分配，重算每个质心 $\mu_j$ 为该簇全部样本的算术平均 $\frac{\sum_i \mathbf{1}\{c^{(i)}=j\} x^{(i)}}{\sum_i \mathbf{1}\{c^{(i)}=j\}}$，在档案棉纸卡上完整定格官方笔记第 147 页两步算法。原话（`00:12:54`）：*“It is really their arithmetic average.”*
- **`[00:11:46–00:12:11]`（`s09`）**：课堂互动点出无监督标号置换对称性——若 $\mu_1$ 与 $\mu_2$ 最终互换所占簇位置毫无影响，因无真实标签，唯一重要的是质心位置与划分本身。原话（`00:12:01`）：*“I don't know which cluster's mu 1 or which cluster's mu 2. There are no labels.”*
- **`[00:13:18–00:14:07]`、`[00:20:21–00:21:17]` + Notes Fig. 10.1 p. 148（`s10`）**：完整走完两轮迭代轨迹（对应笔记 Figure 10.1 Michael Jordan 插图）；阐明停止条件为簇分配不再改变（或工程上设最大步数），并向学生明确循环内绝不重新随机初始化。原话（`00:13:51`）：*“the cluster assignments are the same across timestep, then it's not going to change the center.”*

---

## Act 2 · Convergence, NP-Hardness, Local Minima & K-Means++（`s11`–`s20`）

- **`[00:14:08–00:15:39]`（`s11`）**：抛出“k-means 是否必然终止”的课堂讨论：学生 1 提出有限状态加确定性更新，Chris Ré 指出仍可能无限振荡；学生 2 提出高度分散点云无清晰边界时质心可能永不收敛。原话（`00:14:45`）：*“The challenge with that is it could oscillate back and forth.”*
- **`[00:15:41–00:15:56]` + Notes p. 148（`s12`）**：揭示藏在启发式外表之下的精确最小二乘目标——畸变函数 $J(c, \mu) = \sum_{i=1}^n \|x^{(i)} - \mu_{c^{(i)}}\|^2$。原话（`00:15:41`）：*“It turns out that underneath the covers, which is amazing, is this functional, this least squares functional, this is actually monotonically decreasing.”*
- **`[00:15:51–00:16:00]` + Notes pp. 148–149（`s13`）**：证明两步分别在各自变量块上精确最小化 $J$：固定 $\mu$ 逐项独立取最近邻；固定 $c$ 对 $\mu_j$ 求梯度置零得唯一算术均值，故每半步必不增大 $J$。
- **`[00:16:38–00:17:09]` + Notes p. 149（`s14` · Question #1）**：既知 $J \ge 0$ 且单调不增必收敛，顺势抛出课堂核心追问：k-means 能否保证找到全局最小畸变聚类？原话（`00:16:42`）：*“Does it find the global minimum?”*
- **`[00:16:47–00:17:44]` + Notes p. 149（`s15`）**：揭晓否定答案——$J(c,\mu)$ 非凸且全局寻优 NP-hard；应学生提问通俗解释 NP-hard（多项式时间易验证、极难高效求全局最优）。原话（`00:17:20`）：*“a problem is easy to verify in polynomial time, but takes potentially much longer to get the right answer.”*
- **`[00:17:45–00:18:05]` + Notes p. 149（`s16`）**：回应学生追问确认存在多个局部极小值，几何呈现陷入糟糕局部极小且两步均已静止的稳定陷阱。原话（`00:17:53`）：*“there are these local minima that it can get locked into.”*
- **`[00:18:05–00:18:48]`（`s17`）**：指出循环内全部计算均严格确定，唯一引入随机性的环节正是第 1 步初始质心放置，初始化直接决定最终落入哪个局部吸引盆。原话（`00:18:39`）：*“That point of where you start the mu 1s and the mu 2s can have a difference on what kind of solution you get at the end.”*
- **`[00:18:06–00:18:18]`、`[00:29:35–00:29:43]` + Notes p. 149（`s18`）**：给出官方笔记第 149 页推荐的经典工程对策——多次随机重启运行 k-means，比较各次收敛畸变值 $J(c, \mu)$ 并选取最小者。
- **`[00:18:49–00:19:38]`（`s19`）**：重点介绍斯坦福博士生（David Arthur & Sergei Vassilvitskii）发明的 **k-means++** 智能初始化（按距已选最近质心的平方距离加权采样），现为 `scikit-learn` 默认初始化。原话（`00:19:28`）：*“called sklearn, it's actually implemented there. And it is actually the default now.”*
- **`[00:19:39–00:20:18]`（`s20`）**：回应学生解释「近似比（approximation ratio）」即对所得代价与最优代价之比给出理论界，同时警示低几何代价不等于有真实语义结构。原话（`00:20:02`）：*“The cost may not be a meaningful structure.”*

---

## Act 3 · High Dimensions, Model Assumptions & Choosing K（`s21`–`s30`）

- **`[00:16:00–00:16:38]`、`[00:20:49–00:21:05]` + Notes p. 149（`s21`）**：剖析慢收敛边缘拉锯现象——单调下降不承诺速度，远端边缘点拉扯大团质量时迭代可能极慢，且理论存在罕见等 $J$ 僵局，故实战常配最大迭代步数。原话（`00:16:00`）：*“But it doesn't say the rate at which it's shrinking. It could shrink very slowly.”*
- **`[00:15:41–00:16:00]` + Notes pp. 148–149（`s22` · Cotton-Paper Plate #2）**：在第二张 300gsm 档案棉纸卡上完整定格畸变函数 $J(c,\mu)$ 与块坐标下降单调不等式链 $J(c^{(t+1)}, \mu^{(t+1)}) \le J(c^{(t+1)}, \mu^{(t)}) \le J(c^{(t)}, \mu^{(t)})$。
- **`[00:21:19–00:22:07]`（`s23`）**：回应学生高维非凸性提问——高维空间中随机点的最近邻与最远邻距离几乎相等，球体体积几乎全集中在薄外壳上，低维欧氏直觉失效。原话（`00:22:00`）：*“Your nearest neighbor and your farthest neighbor are about the same distance.”*
- **`[00:22:08–00:23:11]`（`s24`）**：回到无结构散点问题——对均匀随机噪声跑 k-means 依然会输出看似整洁的划分，却毫无意义；聚类仅在数据确含潜在簇结构时才合理。原话（`00:23:07`）：*“k-means will return something, but it won't be meaningful.”*
- **`[00:22:31–00:23:55]`（`s25`）**：举出课堂两大真实科研场景——当天讲座听到的基因表达同源群（gene expression homologs）与天文恒星发射光谱模式，强调须借探索性检查或外部领域证据验证。原话（`00:22:35`）：*“different gene types for different expression... We believe there are homologs.”*
- **`[00:23:55–00:26:17]`（`s26` · Question #2）**：探讨如何选定簇数 $k$：画出成对排列的 4 个点团（$k=2$ 与 $k=4$ 皆合理，$k=3$ 别扭），引出学生提议用平均畸变代价比较不同 $k$，顺势抛出核心追问为何最小化 $J(k)$ 会彻底失效。原话（`00:26:05`）：*“what challenge with the average cost function can you imagine comparing across values of k?”*
- **`[00:26:09–00:26:17]`（`s27`）**：揭示 $J(k)$ 随 $k$ 增大单调下降，直至 $k = n$ 每点自成一簇使 $J = 0$，只看畸变无法确定真实 $k$。原话（`00:26:11`）：*“As you increase k, you're getting finer and finer clusters. But is it really better?”*
- **`[00:26:19–00:27:40]`（`s28`）**：高度认同学生总结——选择 $k$ 与解读聚类结果本质上都是对世界状态的建模假设（如已知存在 5 个物理源或探索多粒度结构）。原话（`00:25:22`）：*“Machine learning only works under assumptions.”*
- **`[00:27:45–00:29:45]`（`s29`）**：回应学生关于拐点/拟合优度检验的提问——纯 k-means 缺乏概率结构，二次指标价值有限，外部先验（如簇应呈新月形）更可靠；预告下讲 PCA 借特征值度量方差解释率，并引出带概率结构的高斯混合模型。原话（`00:28:17`）：*“We're going to see something Gaussian mixture in a second that loads up a probabilistic structure onto it that allows you to talk about likelihoods”*。
- **`[00:29:47–00:30:11]`（`s30`）**：过渡至第二大主角——诊断 k-means 球形等尺与硬边界局限，戏称高斯混合模型就是「加一点数学和贝叶斯法则的 k-means」。原话（`00:29:51`）：*“This is basically going to be k-means with a little bit of annoying math and Bayes' rule.”*

---

## Act 4 · Gaussian Mixture Models & Latent Variables（`s31`–`s40`）

- **`[00:30:12–00:32:00]`（`s31`）**：引入华盛顿大学同行天文实例——在二维空间光子探测底板（photon plate）上观测来自类星体与恒星的无标签光子撞击点。原话（`00:31:53`）：*“I've taken a picture of some region of the sky, and this is the plate where the photons are hitting me.”*
- **`[00:31:09–00:31:44]`（`s32`）**：刻画不同天体光源的几何与强度差异——类星体呈高密度紧致光子束，延展星盘呈宽广倾斜低强度分布，等半径圆形 k-means 难以适配。原话（`00:31:27`）：*“They'll have high density, but they don't have a ton of spread.”*
- **`[00:32:02–00:33:13]`（`s33`）**：由硬分配转向软概率分配 $p(z^{(i)} = j \mid x^{(i)})$：核心光子高置信归属单一光源，边界模糊光子以连续概率（如 `60% / 40%`）平滑分摊。原话（`00:33:08`）：*“But now we're going to do these probabilistic assignment.”*
- **`[00:33:14–00:33:36]`、`[00:35:11–00:35:24]`（`s34`）**：回顾多元高斯三种协方差几何形态——球面（spherical）、对角（diagonal）与全协方差矩阵（full covariance，任意缩放与旋转椭圆）。原话（`00:35:18`）：*“Remember, you have sphericals. You have diagonals. And you have the full meal deal.”*
- **`[00:33:45–00:36:12]`（`s35`）**：明确 GMM 模型假设（已知源数 $k$，各源均值 $\mu_j$ 与协方差 $\Sigma_j$ 未知，各源光子占比 $\phi_j$ 亦未知须从数据学习），并记录学生追问「若某假设源未分配到任何点会发生什么」以埋下退化伏笔。原话（`00:35:56`）：*“When we run through the arithmetic, you're going to see exactly what happens.”*
- **`[00:36:14–00:37:54]`、`[00:44:08–00:45:00]`（`s36`）**：在一维实数轴上完整演绎前向生成过程——先按混合比例（课堂例 `60%/40%` 与 `0.7/0.3`）抛偏置硬币选定光源 $z^{(i)}$，再从对应高斯 $\mathcal{N}(\mu_j, \sigma_j^2)$ 采样落点 $x^{(i)}$。原话（`00:37:02`）：*“So we flip a coin, say that 60% in 1 and 40% in 2.”*
- **`[00:40:39–00:44:05]`、`[00:47:41–00:47:59]` + Notes Ch. 11.1 p. 150（`s37`）**：写出严格联合分布 $p(x^{(i)}, z^{(i)}) = p(x^{(i)} \mid z^{(i)}) p(z^{(i)})$，其中 $z^{(i)} \sim \mathrm{Multinomial}(\phi)$（$k-1$ 自由度）、$x^{(i)} \mid (z^{(i)} = j) \sim \mathcal{N}(\mu_j, \Sigma_j)$，正式命名未观测变量 $z^{(i)}$ 为隐变量（latent variable）。原话（`00:42:39`）：*“So we call zi the hidden or latent variable.”*
- **`[00:37:54–00:40:38]` + Notes p. 151（`s38`）**：对比仅见底层无标签点与“若已知红蓝标签 $z^{(i)}$”的理想世界——后者退化为多类、每类独立协方差 $\Sigma_j$ 的高斯判别分析（GDA），立即可得闭式最大似然解。原话（`00:38:22`）：*“well, this gets you back to your favorite GDA.”*
- **`[00:45:05–00:46:15]`、`[00:48:08–00:49:43]` + Notes pp. 150–151（`s39` · Question #3）**：对隐变量 $z^{(i)}$ 求和边缘化得到观测边缘对数似然 $\ell(\phi, \mu, \Sigma) = \sum_{i=1}^n \log \sum_{z^{(i)}=1}^k p(x^{(i)} \mid z^{(i)}; \mu, \Sigma) p(z^{(i)}; \phi)$，抛出核心追问：为何一旦隐藏 $z$ 便无法求导置零得闭式解？
- **`[00:48:08–00:49:43]` + Notes pp. 150–151（`s40`）**：揭示“对数内求和”耦合并壁——对数无法穿透内部求和抵消高斯指数项，求导将全部 $k$ 个分量耦合在一起，无闭式代数解，迫使算法转向迭代交替估计。

---

## Act 5 · The E-Step, M-Step & Exact K-Means Duality（`s41`–`s50`）

- **`[00:43:13–00:43:55]`、`[00:46:17–00:47:40]`（`s41`）**：澄清 $\phi$ 非固定先验而是待估参数，并以两高斯交点处“簇 2 产量为簇 1 的 `100` 倍”生动演示贝叶斯法则如何借助源频率 $\phi_j$ 翻转后验归属。原话（`00:47:31`）：*“That inference you just did is Bayes' rule.”*
- **`[00:50:05–00:52:30]`（`s42`）**：建立 E 步高阶心智模型——前向生成给出 $p(x^{(i)} \mid z^{(i)})$，推理则须借贝叶斯法则将其反演为给定当前参数的后验 $p(z^{(i)} = j \mid x^{(i)})$。原话（`00:52:24`）：*“We have a model that's forward. We want to invert it conceptually so that we can go estimate the parameters.”*
- **`[00:52:34–00:53:54]` + Notes pp. 151–152（`s43`）**：逐步推导 E 步精确公式 $w_j^{(i)} := p(z^{(i)} = j \mid x^{(i)}; \phi, \mu, \Sigma) = \frac{p(x^{(i)} \mid z^{(i)}=j; \mu, \Sigma)\,\phi_j}{\sum_{l=1}^k p(x^{(i)} \mid z^{(i)}=l; \mu, \Sigma)\,\phi_l}$，确认右端每一项均可直接代入高斯密度与 $\phi_j$ 计算。原话（`00:53:01`）：*“all of these terms are computable directly from the parameters we saw in the last slide.”*
- **`[00:53:58–00:55:19]` + Notes p. 152（`s44`）**：进入 M 步，先推混合权重更新 $\phi_j := \frac{1}{n}\sum_{i=1}^n w_j^{(i)}$，用 50/50 落于簇 1、簇 2 而不在簇 3 的点各计半票阐释软计数直觉。原话（`00:55:14`）：*“50% accounts a half to one cluster and a half to another.”*
- **`[00:55:23–00:56:14]` + Notes p. 152（`s45`）**：推导均值更新 $\mu_j := \frac{\sum_{i=1}^n w_j^{(i)} x^{(i)}}{\sum_{i=1}^n w_j^{(i)}}$，强调分母按有效软权重总和归一化，同时呼应前文空簇退化警示（分母趋零）。原话（`00:55:49`）：*“So we get a proper mean, a weighted mean.”*
- **`[00:56:29–00:57:05]` + Notes p. 152（`s46`）**：呼应课堂学生当场抓包“把 $\Sigma$ 藏起来了”，补全协方差矩阵加权外积更新公式 $\Sigma_j := \frac{\sum_{i=1}^n w_j^{(i)} (x^{(i)}-\mu_j)(x^{(i)}-\mu_j)^T}{\sum_{i=1}^n w_j^{(i)}}$。原话（`00:56:55`）：*“you're going to look at the outer products of the xi's weighted. And you're going to take their average.”*
- **`[00:55:51–00:56:07]` + Notes pp. 151–152（`s47`）**：并排对照已知 $z$ 的 GDA 闭式解与 GMM M 步更新，点明二者结构完全一致，仅把硬指示函数 $\mathbf{1}\{z^{(i)}=j\}$ 逐位替换为软责任权重 $w_j^{(i)} \in [0, 1]$。
- **`[00:57:06–00:59:22]` + Notes p. 152（`s48`）**：演播 Chris Ré 白板红/蓝/紫点与椭圆动态重塑案例：若红色椭圆拉成窄针，紧缩的垂直方差使指数项急剧衰减并将离轴紫点踢入蓝簇；而将 $w_j^{(i)}$ 冻结为 $\{0,1\}$ 即精确退化回 k-means。原话（`00:59:01`）：*“that variance gets so tight that this thing gets kicked over there.”*
- **`[00:59:24–01:00:08]` + Notes pp. 152–153（`s49` · Question #4）**：指出 GMM 同受局部极值与初始化影响，随即抛出驱动全讲压轴理论的核心追问——既无简单欧氏畸变函数，究竟是什么数学机制保证交替 E/M 真正提升观测边缘对数似然？原话（`00:59:56`）：*“What are we actually minimizing underneath?”*
- **`[01:00:08–01:00:38]`（`s50`）**：揭示理论钥匙——借助凸分析与 **Jensen 不等式** 将对数推入期望内部，用易优化的下界代理函数替代难以直接求导的边缘对数似然。原话（`01:00:18`）：*“allow us to go from something that's hard to compute, something that's an easier surrogate to compute.”*

---

## Act 6 · Convexity, Jensen's Inequality & The EM Lower-Bound Architecture（`s51`–`s60`）

- **`[01:00:40–01:01:41]`（`s51`）**：以圆盘与凹陷图形对比定义凸集 $\Omega$：任意两点 $a, b \in \Omega$ 连线 $\lambda a + (1-\lambda)b$ 均在集内；哪怕存在一条跨出边界的弦即判非凸。原话（`01:01:31`）：*“It has to be for all of them.”*
- **`[01:01:44–01:03:55]`（`s52`）**：借上方图（epigraph，$y \ge f(x)$）与典型碗形函数 $f(x) = x^2$ 将凸性提升至函数：任意两点弦位于函数曲线上方，即 $f(\lambda a + (1-\lambda)b) \le \lambda f(a) + (1-\lambda)f(b)$。原话（`01:02:55`）：*“that means that this chord is above the rest of what happens.”*
- **`[01:03:39–01:07:03]` + Notes Ch. 11.2 p. 153（`s53`）**：以双谷四次曲线作非凸反例，引入二阶导数判据 $f''(x) \ge 0$（高维 $H \succeq 0$）与严格凸 $f''(x) > 0$（$H \succ 0$），并以带 $\frac{1}{2}$ 系数的泰勒余项定理（采纳课堂学生纠偏）给出完整论证。原话（`01:06:36`）：*“you're 100% right that there should be a one half here normalizing it.”*
- **`[01:07:06–01:08:21]` + Notes pp. 153–154（`s54`）**：点破 Jensen 不等式 $\mathbb{E}[f(X)] \ge f(\mathbb{E}[X])$ 本质上就是概率语言写就的凸性定义：两点分布（$a$ 概率 $\lambda$、$b$ 概率 $1-\lambda$）直接还原弦不等式，数学归纳法推广至有限与连续分布，严格凸时等号当且仅当 $X$ 为常数。原话（`01:07:43`）：*“Jensen's inequality is the definition of convexity.”*
- **`[01:08:23–01:09:35]` + Notes p. 154（`s55`）**：定义凹函数（$-f$ 为凸），锁定机器学习最关键的凹函数 $\log(x)$（二阶导数 $-1/x^2 < 0$），翻转不等号得 $\mathbb{E}[\log X] \le \log(\mathbb{E}[X])$，并用线性函数验证期望线性性作健全性检查。原话（`01:08:38`）：*“We're going to use logs a lot.”*
- **`[01:07:06–01:13:16]` + Notes pp. 153–156（`s56` · Cotton-Paper Plate #3）**：在第三张 300gsm 档案棉纸卡上将凸/凹 Jensen 不等式与 EM 代理下界两条公理（全局下界 $L_t(\theta) \le \ell(\theta)$、切点紧致 $L_t(\theta^{(t)}) = \ell(\theta^{(t)})$）铸成一体。
- **`[01:09:36–01:11:01]` + Notes Ch. 11.3 p. 154（`s57`）**：将 $(\phi, \mu, \Sigma)$ 打包为单一参数向量 $\theta$，引用 i.i.d. 假设（含 Chris Ré 课堂幽默）写出一般隐变量模型的边缘对数似然 $\ell(\theta) = \sum_{i=1}^n \log \sum_{z^{(i)}} p(x^{(i)}, z^{(i)}; \theta)$（连续隐变量换积分）。原话（`01:09:56`）：*“Just say i.i.d. Even if you don't know... Anyway, it happens to be correct.”*
- **`[01:11:04–01:15:15]` + Notes pp. 155–156（`s58`）**：演绎 Chris Ré 压轴白板图景——在非凸似然曲线 $\ell(\theta)$ 上从 $\theta^{(0)}$ 出发，E 步构造切于 $\theta^{(0)}$ 的凹下界 $L_0(\theta)$，M 步直奔峰值 $\theta^{(1)} = \arg\max_\theta L_0(\theta)$，再在 $\theta^{(1)}$ 处竖立新紧下界 $L_1(\theta)$ 交替攀升。原话（`01:12:15`）：*“it's an underestimate of the green curve. Moreover, it meets the original function exactly at theta 0.”*
- **`[01:15:15–01:15:46]`（`s59`）**：由下界与切点性质直接读出单调上升链 $\ell(\theta^{(t+1)}) \ge L_t(\theta^{(t+1)}) \ge L_t(\theta^{(t)}) = \ell(\theta^{(t)})$，并坦诚回答 EM 绝不保证全局极大——正如其 $0/1$ 极限 k-means，它依初始化爬向局部极大值。原话（`01:15:30`）：*“No, most certainly not... when we reduce it to that 0, 1 case, we saw that was a problem for k-means.”*
- **`[01:15:46–01:16:23]` + Notes Eq. 11.7 p. 155（`s60`）**：收束全讲并自然衔接下一讲——回到同一幅切线攀升图景，引入变分分布 $Q(z)$ 显式写出 ELBO 下界 $\sum_z Q(z)\log\frac{p(x,z;\theta)}{Q(z)}$，证明令 $Q$ 取精确后验即可达成紧致，并验证 GMM 的 E/M 步正是一般 EM 的精确特例。原话（`01:15:57`）：*“we're going to start to see the entire derivation for how this algorithm works in terms of this EM framework.”*
