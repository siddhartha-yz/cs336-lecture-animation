# 资料来源与事实核对 · CS229 L10（Unsupervised Learning I: K-Means Clustering & Gaussian Mixture Models）

## 一手课堂原录与官方课程笔记

- **一手视频原录**：**Chris Ré**，[Stanford CS229: Machine Learning · Spring 2026 · Lecture 9: Unsupervised Learning — K-Means, Gaussian Mixture Models & Introduction to EM](https://www.youtube.com/watch?v=bSmIGBCoffA)，总时长 `01:16:23`（`4,583s`）。本地官方人工英文字稿 `local/transcripts/cs229-spring2026/cs229-l09-spr26.en.txt`（3,262 行，`[00:00:05]`–`[01:16:23]`；人工字幕源 `manual_en`）。
  - 注：在本仓库 CS229 全系列排期中，Spring 2026 Lecture 9 对应 **`cs229-l10`**（`lecture: 10`，Unsupervised Learning I — K-Means Clustering & Gaussian Mixture Models）。
- **一手官方课程笔记**：Tengyu Ma & Andrew Ng，[Stanford CS229 Lecture Notes (`main_notes.pdf`, Spring 2026)](https://cs229.stanford.edu/main_notes.pdf)（本地存档 `local/sources/cs229/main_notes.pdf`，278 PDF 页；纯文本 `local/sources/cs229/main_notes.txt`，15,902 行）。页码换算：`PDF 页码 = 印刷页码 + 1`。本讲直接锚定：
  - **Part IV 引言（Unsupervised learning）**：印刷 p. 146 / PDF p. 147；
  - **Ch. 10 Clustering and the k-means algorithm**：印刷 pp. 147–149 / PDF pp. 148–150（无标签集 $\{x^{(1)}, \dots, x^{(n)}\} \subset \mathbb{R}^d$、两步 K-means 算法、Figure 10.1 Michael Jordan 两步迭代示意图、畸变函数 $J(c, \mu) = \sum_{i=1}^n \|x^{(i)} - \mu_{c^{(i)}}\|^2$、块坐标下降单调收敛、非凸性与随机重启）；
  - **Ch. 11.1 EM for mixture of Gaussians**：印刷 pp. 150–153 / PDF pp. 151–154（隐变量 $z^{(i)} \sim \mathrm{Multinomial}(\phi)$、$x^{(i)} \mid (z^{(i)} = j) \sim \mathcal{N}(\mu_j, \Sigma_j)$、边缘对数似然 $\ell(\phi, \mu, \Sigma)$ 无闭式解、已知 $z^{(i)}$ 退化为多类异协方差 GDA、E 步贝叶斯后验软权重 $w_j^{(i)}$、M 步加权更新与局部极值）；
  - **Ch. 11.2 Jensen's inequality**：印刷 pp. 153–154 / PDF pp. 154–155（二阶导数 $f''(x) \ge 0$ 与 Hessian $H \succeq 0$ 凸性判据、Jensen 不等式 $\mathbb{E}[f(X)] \ge f(\mathbb{E}[X])$、严格凸等号充要条件、凹函数反转 $\mathbb{E}[\log X] \le \log \mathbb{E}[X]$）；
  - **Ch. 11.3 General EM algorithms（几何下界与前瞻）**：印刷 pp. 154–156 / PDF pp. 155–157（Eqs. 11.1–11.7，隐变量边缘对数似然 $\ell(\theta)$ 与切线凹下界代理 $L_t(\theta)$ 攀升图景，衔接下一讲完整 ELBO 推导）。
- **逐镜定位对应**：全部 60 镜（`s01..s60`）逐一映射至 [transcript.md](transcript.md) 与 [storyboard.md](storyboard.md)。

## 经典学术文献与课堂实名引用出处

- **K-Means 与 K-Means++**：
  - Stuart P. Lloyd（1982，1957 贝尔实验室技术备忘录），*Least Squares Quantization in PCM*，IEEE Transactions on Information Theory 28(2): 129–137；James MacQueen（1967），*Some Methods for Classification and Analysis of Multivariate Observations*。
  - David Arthur & Sergei Vassilvitskii（2007），*k-means++: The Advantages of Careful Seeding*，SODA 2007，pp. 1027–1035。课堂 `00:18:49–00:20:18` Chris Ré 重点介绍斯坦福博士生提出的 `k-means++` 及其 `scikit-learn` 默认实现与近似比理论保障。
  - Figure 10.1 两步迭代示意图署名 **Michael I. Jordan**（`main_notes.pdf` p. 148）。
- **高斯混合模型、EM 与 Jensen 不等式**：
  - A. P. Dempster, N. M. Laird & D. B. Rubin（1977），*Maximum Likelihood from Incomplete Data via the EM Algorithm*，Journal of the Royal Statistical Society: Series B 39(1): 1–38。
  - Johan L. W. V. Jensen（1906），*Sur les fonctions convexes et les inégalités entre les valeurs moyennes*，Acta Mathematica 30: 175–193。
  - 天文光子板（quasars & stars）案例：课堂 `00:30:12–00:34:54` Chris Ré 引述华盛顿大学（University of Washington）同行研究——在二维空间光子探测底板上通过高斯混合模型分辨致密高密度类星体与延展倾斜恒星/星系盘。

## 字幕实名勘误与口误核定表

| 原片时间戳 | 原英文字幕转写 | 核定正名与说明 |
|---|---|---|
| `00:01:15–00:01:18` | `what's called an elbow` | **ELBO（Evidence Lower Bound）**——Chris Ré 谈及博士生为扩散风格估计器推导 ELBO，同音误转写为 `elbow`。 |
| `00:19:32` | `Vasily did it when they were grad students` | **David Arthur & Sergei Vassilvitskii**（2007，斯坦福博士生发明 `k-means++`）。 |
| `00:32:22` | `60% in cluster 1, 60% in cluster 2` | 课堂口误；概率向量须满足和为 1，成片采用合理软分配 **`60% / 40%`**（呼应课堂 `00:37:02` 明确给出的 `60% in 1 and 40% in 2`）。 |
| `01:04:23` | `f prime of x is greater than or equal to 0` | 课堂白板实际写二阶导数 $f''(x) \ge 0$（与 `main_notes.pdf` p. 153 一致）；字幕漏读 second/double prime。 |
| `01:06:14–01:06:40` | 学生现场指出泰勒余项缺少 `1/2` 系数 | 课堂实录确认须含 $\frac{1}{2} f''(\xi)(x - z)^2 \ge 0$，成片严格采用完整正确系数。 |

## 逐幕核心数学公式与事实核对表

### Act 1 · Unsupervised Learning & The K-Means Mechanics（`s01`–`s10`；原录 `00:00:05–00:14:07` + Notes pp. 146–148）

| 位置 | 核对对象 | 定稿采用的精确表述与公式 |
|---|---|---|
| `00:00:05–00:02:14` | 无监督学习动机与教学目标 | 无标签数据近 10 年复兴；k-means（ad hoc 硬分配）与 GMM（概率软分配）对偶；核心追问「我们在建模什么、注入何种结构、提取何种信号」。 |
| `00:02:16–00:05:25` | 监督 vs 无监督与 NP 难 | 抹去 `+/-` 标签后无唯一规范分离边界；基本权衡为**更强建模假设、更弱理论保证**；k-means 全局寻优为 **NP-hard**。 |
| `00:06:27–00:14:07`；Notes pp. 147–148 | K-Means 两步算法与对称性 | $\{x^{(1)}, \dots, x^{(n)}\} \subset \mathbb{R}^d$；分配 $c^{(i)} := \arg\min_j \|x^{(i)} - \mu_j\|^2$；质心 $\mu_j := \frac{\sum_{i=1}^n \mathbf{1}\{c^{(i)}=j\} x^{(i)}}{\sum_{i=1}^n \mathbf{1}\{c^{(i)}=j\}}$；簇标号置换对称；不重复初始化，分配稳定即停。 |

### Act 2 · Convergence, NP-Hardness, Local Minima & K-Means++（`s11`–`s20`；原录 `00:14:08–00:21:17` + Notes pp. 148–149）

| 位置 | 核对对象 | 定稿采用的精确表述与公式 |
|---|---|---|
| `00:14:14–00:16:38`；Notes pp. 148–149 | 畸变函数与单调下降 | $J(c, \mu) = \sum_{i=1}^n \|x^{(i)} - \mu_{c^{(i)}}\|^2 \ge 0$；固定 $\mu$ 最小化 $c$ 得最近质心，固定 $c$ 令 $\nabla_{\mu_j} J = 0$ 得算术均值；$J$ 单调不增必收敛。 |
| `00:16:40–00:18:48`；Notes p. 149 | 非凸性、局部极小与随机重启 | 提问镜 #1（`s14`）；$J(c,\mu)$ 非凸且全局寻优 NP-hard；循环内完全确定性，唯一随机源为初始质心，故用多次随机重启取最小 $J$。 |
| `00:18:49–00:20:18` | K-Means++ 与近似比 | 按距已选最近质心的平方距离加权采样新初始点；`scikit-learn` 默认方案；具备理论近似比，但低几何代价不等价于真实科学语义。 |

### Act 3 · High Dimensions, Model Assumptions & Choosing K（`s21`–`s30`；原录 `00:21:19–00:29:45` + Notes pp. 148–149）

| 位置 | 核对对象 | 定稿采用的精确表述与公式 |
|---|---|---|
| `00:16:00–00:16:35`；Notes p. 149 | 慢收敛与理论等值振荡 | 单调下降不保证收敛速率，远端边缘点拉锯可导致慢尾；实战可设最大步数；理论上等 $J$ 僵局几乎不发生。 |
| `00:21:19–00:23:55` | 高维几何与无结构噪声 | 高维随机点最近邻与最远邻几乎等距、球体体积集中于薄外壳；无结构均匀噪声强行切片无意义；生物基因表达同源群与恒星光谱发射为真实应用，须外部验证。 |
| `00:23:55–00:29:45` | 选择 $k$ 与过渡至 GMM | 提问镜 #2（`s26`）；四团成对分布（$k=2$ vs $k=4$ vs $k=3$）；$J(k)$ 随 $k$ 单调下降至 $k=n$ 时 $J=0$；选 $k$ 是世界模型假设；预告下讲 PCA 特征值方差解释率，并引出概率模型 GMM。 |

### Act 4 · Gaussian Mixture Models & Latent Variables（`s31`–`s40`；原录 `00:29:47–00:50:04` + Notes pp. 150–151）

| 位置 | 核对对象 | 定稿采用的精确表述与公式 |
|---|---|---|
| `00:30:12–00:36:12` | 天文光子板与协方差形态 | UW 类星体（致密高密度）与延展倾斜恒星盘（低强度广分布）二维空间光子底板；软分配概率和为 1；球面/对角/全协方差 $\Sigma_j$；未知源占比 $\phi_j$ 与空簇退化警示。 |
| `00:36:14–00:46:03`；Notes p. 150 | 1D 前向生成与隐变量 $z^{(i)}$ | $p(x^{(i)}, z^{(i)}) = p(x^{(i)} \mid z^{(i)}) p(z^{(i)})$；$z^{(i)} \sim \mathrm{Multinomial}(\phi)$（$k-1$ 自由度，$\phi$ 为待估参数而非固定先验）；$x^{(i)} \mid (z^{(i)}=j) \sim \mathcal{N}(\mu_j, \Sigma_j)$；课堂例 `60%/40%`、`0.7/0.3`。 |
| `00:38:02–00:49:43`；Notes pp. 150–151 | 已知 $z$（GDA）vs 边缘对数似然 | 提问镜 #3（`s39`）；已知 $z$ 时闭式解同多类异协方差 GDA；未知 $z$ 边缘化产生 $\ell(\phi, \mu, \Sigma) = \sum_{i=1}^n \log \sum_{z^{(i)}=1}^k p(x^{(i)} \mid z^{(i)}; \mu, \Sigma) p(z^{(i)}; \phi)$，对数内求和耦合全部参数，无闭式解。 |

### Act 5 · The E-Step, M-Step & Exact K-Means Duality（`s41`–`s50`；原录 `00:46:17–00:59:22` + Notes pp. 151–153）

| 位置 | 核对对象 | 定稿采用的精确表述与公式 |
|---|---|---|
| `00:46:17–00:47:40` | 交叉点百倍先验直觉 | 两高斯密度交点处若簇 2 产量为簇 1 的 `100` 倍，后验明显偏向簇 2——即贝叶斯法则对混合权重 $\phi_j$ 的加权作用。 |
| `00:50:05–00:53:54`；Notes pp. 151–152 | E 步贝叶斯逆向推理 | $w_j^{(i)} := p(z^{(i)} = j \mid x^{(i)}; \phi, \mu, \Sigma) = \frac{p(x^{(i)} \mid z^{(i)}=j; \mu, \Sigma)\,\phi_j}{\sum_{l=1}^k p(x^{(i)} \mid z^{(i)}=l; \mu, \Sigma)\,\phi_l}$。 |
| `00:53:58–00:59:22`；Notes p. 152 | M 步加权 MLE 与 K-Means 对偶 | $\phi_j := \frac{1}{n}\sum_i w_j^{(i)}$、$\mu_j := \frac{\sum_i w_j^{(i)} x^{(i)}}{\sum_i w_j^{(i)}}$、$\Sigma_j := \frac{\sum_i w_j^{(i)} (x^{(i)}-\mu_j)(x^{(i)}-\mu_j)^T}{\sum_i w_j^{(i)}}$；以 $w_j^{(i)}$ 一一替换 GDA 指示函数 $\mathbf{1}\{z^{(i)}=j\}$；窄椭圆沿法向指数衰减将离轴点踢向邻簇；$w_j^{(i)} \in \{0,1\}$ 硬极限退化为 K-Means；提问镜 #4（`s49`）。 |

### Act 6 · Convexity, Jensen's Inequality & The EM Lower-Bound Architecture（`s51`–`s60`；原录 `00:59:24–01:16:23` + Notes pp. 153–156）

| 位置 | 核对对象 | 定稿采用的精确表述与公式 |
|---|---|---|
| `01:00:40–01:07:03`；Notes p. 153 | 凸集、凸函数、上方图与二阶导 | 凸集 $\lambda a + (1-\lambda)b \in \Omega$；上方图 $y \ge f(x)$ 凸 $\iff$ 弦在曲线上方；$x^2$ vs 非凸四次多项式；$f''(x) \ge 0$（$H \succeq 0$）及泰勒余项 $\frac{1}{2}f''(\xi)(x-z)^2 \ge 0$ 证明。 |
| `01:07:06–01:09:35`；Notes pp. 153–154 | Jensen 不等式与凹函数对数反转 | 凸函数 $\mathbb{E}[f(X)] \ge f(\mathbb{E}[X])$（严格凸等号当且仅当 $X$ 为常数）；凹函数 $-x^2$ 与 $\log x$（$(\log x)'' = -1/x^2 < 0$）反转得 $\mathbb{E}[\log X] \le \log \mathbb{E}[X]$；线性函数退化为期望线性性。 |
| `01:09:36–01:16:23`；Notes pp. 154–156 | EM 下界代理攀升与局部极大 | 打包 $\theta = (\phi, \mu, \Sigma)$ 与 i.i.d. 求和；全局下界 $L_t(\theta) \le \ell(\theta)$ 且切点紧致 $L_t(\theta^{(t)}) = \ell(\theta^{(t)})$；E 步构造 $L_t$，M 步取 $\theta^{(t+1)} = \arg\max_\theta L_t(\theta)$，证得 $\ell(\theta^{(t+1)}) \ge \ell(\theta^{(t)})$；仅保证局部极大，衔接下讲一般 EM 与 ELBO 完整推导。 |

## 素材与许可声明

课堂视频、官方人工英文字幕与官方 PDF 课程笔记版权归斯坦福大学及原作者（Chris Ré、Tengyu Ma、Andrew Ng 等）所有。全片全部几何动画、三维数学曲面（`cinema3d.ts`）、高斯轮廓与公式排版均以代码原生绘制（Remotion Canvas 2D / True 3B1B v4），不打包任何课堂录像片段、原声音轨或整页 PDF 截图。全片共设 **3 处** 300gsm 档案棉纸推导切面（`g.paper`，100% 纯英文零汉字）——**`s08`**（Act 1，`Ma & Ng, CS229 Notes, Ch. 10, p. 147`）、**`s22`**（Act 3，`Ma & Ng, CS229 Notes, Ch. 10, pp. 148–149`）、**`s56`**（Act 6，`Ma & Ng, CS229 Notes, Ch. 11.2–11.3, pp. 153–156`）——间距分别为 14 镜（约 10.0 分钟）与 34 镜（约 24.5 分钟），远大于 5 分钟最小间隔。
