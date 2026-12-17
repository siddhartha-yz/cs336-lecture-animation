# 真实课堂原录底稿 · CS229 L07（泛化理论、偏差-方差权衡、双重下降、正则化与模型选择）

> **Stanford CS229 · Machine Learning · Spring 2026 · Lecture 6**。主讲 **Chris Ré**；[Stanford Online 官方课堂原片](https://www.youtube.com/watch?v=llnEgyyuYkQ)。原课总时长 **01:18:20**；人工精校英文字稿 `local/transcripts/cs229-spring2026/cs229-l06-spr26.en.txt`，共 **3,577 行**（`[00:00:05]` 至 `[01:18:20]`）。配套官方笔记 `local/sources/cs229/main_notes.pdf`（Spring 2026，Tengyu Ma & Andrew Ng），Ch. 8 Generalization（pp. 115–136）与 Ch. 9 Regularization and model selection（pp. 137–145）。
>
> 注：全部 60 镜忠实保留 Chris Ré 课堂主线、学生现场问答与幽默注记，同时系统补全官方笔记 Ch. 8.3 样本复杂度与 VC 维、Ch. 9.2 隐式正则化及 Ch. 9.4 贝叶斯 MAP 推导。公式、数值与字幕勘误核对见 [sources.md](sources.md)。

---

## Act 1 · The Generalization Puzzle: Overfitting, Underfitting & Sampling Randomness (Scenes 01–10)

- **`[00:00:05–00:03:17]`（镜 01 · `s01_central_question`）**：Chris Ré 开场点出全讲核心命题——给定有限、含噪训练样本，如何选出能真正泛化到未来未知测试集的模型；预告从过拟合/欠拟合、偏差-方差分解与岭回归，一路延展到双重下降、ImageNet-V2 自适应过拟合、交叉验证与 Hyperband。原话（`00:02:47`）：*“Given a finite, noisy sample, how do we pick a model that will generalize?”*
- **`[00:03:24–00:04:38]` + Notes Ch. 8.1 p. 117（镜 02 · `s02_true_quadratic_forward_model`）**：建立前向数据生成模型：世界存在我们永远无法直接看见的真实二次曲线 $h^*(x) = \theta_0 + \theta_1 x + \theta_2 x^2$，观测标签 $y^{(i)} = h^*(x^{(i)}) + \xi^{(i)}$ 叠加零均值高斯噪声 $\mathcal{N}(0, \sigma^2)$。原话（`00:03:42`）：*“So this is a forward model for our data, but we never ever get to see h.”*
- **`[00:04:39–00:06:56]`（镜 03 · `s03_random_training_sets`）**：完成关键视角转换——不再将训练集视为固定表格，而视为从总体分布随机抽取的样本 $S$；设想独立抽取三份数据集 $S^{(1)}, S^{(2)}, S^{(3)}$，并指出仅靠单份运气抽样（如重复采同一点）无法提供可靠保证。原话（`00:05:24`）：*“But now, we're thinking about the training set itself is going to be a sample from some population.”*
- **`[00:07:00–00:08:36]` + Notes pp. 117–118 Figs. 8.2–8.4（镜 04 · `s04_linear_underfitting_high_bias`）**：在三份抽样上拟合最简单的直线模型；无论再怎么增加样本甚至消除噪声，直线都无法弯曲贴合抛物线，由此定义高偏差（high bias）与欠拟合（underfitting）。原话（`00:08:21`）：*“Our model is just not expressive enough to capture the phenomenon we're after.”*
- **`[00:08:37–00:09:56]` + Notes pp. 118–120 Figs. 8.5, 8.7（镜 05 · `s05_high_degree_overfitting_variance`）**：改用高次多项式（讲义 5 次，课堂 9 次）；由拉格朗日插值，参数足够多时训练误差直降至零，但 $S^{(1)}, S^{(2)}, S^{(3)}$ 上拟合出的曲线面目全非、同一 $x$ 处预测剧烈震荡。原话（`00:09:12`）：*“Here, on the training set that I give you, I'm getting down to zero error.”*
- **`[00:10:55–00:11:48]` + Notes p. 119 Fig. 8.6（镜 06 · `s06_fitting_noise_not_signal`）**：阐明高方差与过拟合本质是拟合噪声而非信号（用 $S^{(1)}$ 预测 $S^{(2)}$ 误差巨大），对比高次多项式包含二次函数（令高阶权重为零即可）、在超大数据集上可恢复真抛物线，且高维线性模型同样高发方差问题。原话（`00:10:55`）：*“the model is fitting noise, not signal.”*
- **`[00:11:51–00:12:56]` + Notes p. 121 Fig. 8.9（镜 07 · `s07_just_right_inductive_bias`）**：二次模型自由度恰与真函数匹配，引入「归纳偏置（inductive bias）」及 Chris Ré 让同行现场定义的幽默调侃；指出「恰到好处」并非零误差，引出噪声、偏差、方差三源拆分。原话（`00:12:07`）：*“Inductive bias. It's the right inductive bias.”*
- **`[00:12:59–00:16:50]` + Notes p. 121 Fig. 8.8（镜 08 · `s08_classical_u_curve_and_interpolation`）**：画出经典 U 形偏差-方差曲线（$d$ 越过 $d^*$ 后嵌套多项式偏差消失、方差攀升）；精确定义插值（interpolation，即零训练误差），并首次点名好友 Ben Recht 的 *Rethinking Generalization* 预告过参数化反转。原话（`00:14:26`）：*“Interpolation means the ability to fit the training set with zero loss.”*
- **`[00:16:57–00:17:46]` + Notes Ch. 8 pp. 115–116 Eq. 8.1（镜 09 · `s09_training_vs_test_risk_plate` · 棉纸板 #1）**：结合学生课堂提问（训练误差是否对应偏差、测试误差是否对应方差）与笔记 Eq. 8.1，区分经验训练风险 $J(\theta)$ 与总体测试风险 $L(\theta)$ 及泛化差距，说明训练误差主要反映偏差（假设优化成功）而测试误差综合偏差平方、方差与噪声。原话（`00:17:00`）：*“Is it true that train error reflects bias and test error variance?”*
- **`[00:17:53–00:20:02]`（镜 10 · `s10_classification_wiggly_islands`）**：推广至分类问题——过拟合决策面会在孤立噪点周围挖出扭曲孤岛导致微扰即翻类，并细致回应学生追问：真实决策边界附近本就存在翻类，真正警示信号是贴合噪声的不连续孤立口袋。原话（`00:18:12`）：*“You see how there's these strange, weird islands that are there.”*

---

## Act 2 · Exact Mathematical Decomposition: Noise, Bias Squared & Variance (Scenes 11–20)

- **`[00:20:04–00:21:54]` + Notes p. 122 Eq. 8.2（镜 11 · `s11_thought_experiment_protocol`）**：建立四步统计风险思想实验：固定通用测试点 $x$、随机抽 $n$ 个训练点 $S$、拟合任意假设 $h_S$（不必限于线性回归）、在 $x$ 处采样新观测 $y = h^*(x) + \epsilon$ 并度量平方损失 $(y - h_S(x))^2$。原话（`00:20:17`）：*“We're going to fix a test point x.”*
- **`[00:22:29–00:28:32]`（镜 12 · `s12_two_independent_randomness_sources`）**：区分期望中的两路独立随机源——经 SGD / L-BFGS / 矩阵求逆产出的高度复杂随机变量 $h_S(x)$，与极其简洁的零均值高斯测试噪声 $\epsilon$；回应学生提问阐明其复杂性对比。原话（`00:26:06`）：*“So there are two independent sources of randomness, the training set size and then epsilon.”*
- **`[00:23:53–00:26:03]`（镜 13 · `s13_no_realizability_assumption_needed`）**：完整回应课堂两位学生关于可实现性（$h^* \in \mathcal{H}$）与特征坐标全使用的追问——分解全程不需要该假设，若模型类错配，代价自然落入偏差项。原话（`00:24:15`）：*“We don't have to assume that to get here. We'll see where we pay for that.”*
- **`[00:28:33–00:32:03]`（镜 14 · `s14_irreducible_noise_question` · 提问镜 #1）**：整合学生关于测试集为何同样含测量噪声 $\epsilon$ 的连环发问，代入 $y = h^*(x) + \epsilon$ 后向观众抛出核心提问：独立零均值噪声下交叉项如何变化，任何算法能否压破 $\sigma^2$ 下限？原话（`00:29:10`）：*“you don't get rid of measurement error at test time.”*
- **`[00:32:10–00:33:44]` + Notes p. 122 Claim 8.1.1 & Eqs. 8.3–8.4（镜 15 · `s15_peeling_off_sigma_squared`）**：运用 Claim 8.1.1 展开平方并消去交叉项 $2\mathbb{E}[\epsilon(h^*(x)-h_S(x))]=0$，干净剥离不可避免噪声基线 $\sigma^2$。原话（`00:32:34`）：*“This is the unavoidable error. So this is the error that's just in the data.”*
- **`[00:33:49–00:34:29]`、`[00:37:50–00:38:30]` + Notes pp. 122–123（镜 16 · `s16_long_run_average_predictor`）**：定义假想长期平均预测器 $\bar{h}(x) = h_{\mathrm{avg}}(x) = \mathbb{E}_S[h_S(x)]$，并回应学生提问辨析「对所有 $n$ 样本抽样求期望」与「一次拟合全体数据」及一致估计量的关系。原话（`00:33:49`）：*“So we're going to define the long-run average prediction at x”*。
- **`[00:34:31–00:35:08]` + Notes p. 123 Eqs. 8.5–8.6（镜 17 · `s17_add_and_subtract_hbar`）**：在平方内加减 $\bar{h}(x)$ 拆出常数差 $h^*(x) - \bar{h}(x)$ 与零均值波动 $\bar{h}(x) - h_S(x)$，再次用 Claim 8.1.1 推论消去交叉项。原话（`00:34:54`）：*“this term here is going to be zero, because this is the expected value of this guy under S.”*
- **`[00:35:09–00:39:31]` + Notes p. 123 Eq. 8.7（镜 18 · `s18_three_term_identity`）**：写下经典三项恒等式 $\mathrm{MSE}(x) = \sigma^2 + (h^*(x) - \bar{h}(x))^2 + \mathrm{Var}_S(h_S(x))$，并以直线拟合 $ax^2 + bx + c$ 说明 $\bar{h}$ 固定缺失弯曲项、方差刻画跨训练集跳动。原话（`00:36:13`）：*“So the bias is how far the average prediction is from the truth.”*
- **`[00:39:32–00:40:59]`（镜 19 · `s19_changing_procedure_changes_hbar`）**：回应学生关于「更优估计器与 $\bar{h}$ 关系」及「正则化是否改变偏差」的追问——更换算法即更换 $\bar{h}$，正则化的标准交易是以微小偏差增量换取巨大方差削减。原话（`00:40:56`）：*“You trade a little bit of bias for a big variance reduction.”*
- **`[00:41:02–00:42:30]`（镜 20 · `s20_dev_set_and_bridge_to_regularization`）**：由理论恒等式导出两大实战杠杆——用独立开发/留出集（dev/holdout set）在不污染测试集的前提下经验估计总误差，并用正则化直接削减方差。原话（`00:41:16`）：*“can be measured empirically with a dev or a holdout set.”*

---

## Act 3 · Regularization, Ridge Regression & Spectral Geometry (Scenes 21–30)

- **`[00:42:32–00:43:40]` + Notes Ch. 9.1 pp. 137–138 Eq. 9.1（镜 21 · `s21_regularization_framework`）**：建立正则化经验风险 $J_\lambda(\theta) = J(\theta) + \lambda R(\theta)$，对照频率派偏差-方差交易与贝叶斯「直线不应过陡、权重不宜过大」先验直觉。原话（`00:42:55`）：*“So the Bayesian view is what we're really doing is encoding prior knowledge.”*
- **`[00:43:42–00:46:46]`（镜 22 · `s22_ridge_regression_objective`）**：引入岭回归目标 $\sum (y^{(i)} - \theta^T x^{(i)})^2 + \rho \|\theta\|_2^2$；剖析 $\rho = 0$（OLS）与 $\rho \to \infty$（$\theta \to 0$）两端极限及中间甜蜜点。原话（`00:45:48`）：*“So this is going to shrink theta toward the origin.”*
- **`[00:47:36–00:48:26]`（镜 23 · `s23_underdetermined_nullspace_question` · 提问镜 #2）**：考察欠定情形 $X \in \mathbb{R}^{n \times d}, n < d$，此时 $X^T X$ 秩亏、存在非平凡零空间 $v \in \mathrm{Null}(X)$ 使得无穷多解 $\theta_0 + v$ 预测全同；向观众抛出核心提问：加上 $\rho\|\theta\|_2^2$ 会迫使优化选出哪一个唯一解？原话（`00:48:08`）：*“So the question in the underdetermined case is, which of theta among all of these should we pick?”*
- **`[00:48:26–00:49:44]`、`[00:51:38–00:51:53]`（镜 24 · `s24_orthogonality_minimum_norm`）**：利用行空间与零空间正交性分解 $\|\theta_0 + v\|_2^2 = \|\theta_0\|_2^2 + \|v\|_2^2$，$v$ 对拟合零贡献却严格增大惩罚，迫使 $v = 0$ 并选出唯一最小范数解（呼应 Moore-Penrose 伪逆）。原话（`00:49:25`）：*“the penalty is trying to force us to pick what's called the minimum norm solution.”*
- **`[00:49:44–00:51:36]` + Notes p. 138 Eq. 9.2（镜 25 · `s25_ridge_spectral_shrinkage_plate` · 棉纸板 #2）**：求导得闭式岭估计 $\hat{\theta}_\rho = (X^T X + \rho I)^{-1} X^T y$；学生点出 $X^T X$ 半正定（$\lambda_i \ge 0$），加 $\rho I$ 将全谱特征值抬至 $\lambda_i + \rho > 0$ 确保满秩可逆；同步衔接梯度下降权重衰减 Eq. 9.2。原话（`00:51:12`）：*“We're using this X T X is positive semi-definite.”*
- **`[00:51:56–00:56:45]`（镜 26 · `s26_weak_eigenvalues_and_conditioning`）**：即使满秩，极小特征值（$10^{-5}, 10^{-10}$）在求逆后以 $1/\lambda_i = 10^{10}$ 剧烈放大噪声；加 $\rho = 0.1$ 仅增微偏却把放大倍数由 $10^{10}$ 骤降至 $10$。原话（`00:56:19`）：*“If I take something that's 10 to the minus 10 and I add to it 0.1, it's really 0.1.”*
- **`[00:56:47–00:58:28]`（镜 27 · `s27_numerical_precision_and_fp8`）**：回应学生关于 $10^{-5}$ 小正则常数的问题，穿插 Karpathy 常数趣谈，连接高条件数与现代低精度硬件训练（从 `FP64` / `FP32` 降至 `FP8` 时数值舍入误差剧烈复合）。原话（`00:57:58`）：*“But we may train in FP8. That means we only have 8 bits of precision.”*
- **`[00:44:30–00:45:05]`、`[00:58:30–00:58:39]`、`[01:00:57–01:01:45]` + Notes pp. 138–139（镜 28 · `s28_l1_lasso_and_sparsity`）**：整合学生关于系数大小 vs 阶数及 $p < 1$ 范数的提问——$L_0$ 非凸离散，以凸松弛 $L_1$（LASSO，引 Trevor Hastie 的 Lasso path）诱导稀疏，并点明 $L_2$ 独具核技巧兼容性。原话（`01:01:15`）：*“Traditionally, in machine learning, you'll use the 1-norm, because it's convex.”*
- **`[00:45:08–00:45:35]`、`[00:58:43–01:00:05]` + Notes p. 139（镜 29 · `s29_modern_regularizers_toolkit`）**：列举现代深度学习正则化百宝箱——权重衰减、Dropout（引 Percy Liang 论文与 Yann LeCun 的 *Optimal Brain Damage*）、LayerNorm 与数据增强（猫图微旋缩放仍为猫）。原话（`00:59:54`）：*“If I take a picture of a cat and I rotate it a little bit, it's still a cat.”*
- **`[01:02:16–01:02:28]` + Notes Ch. 9.4 pp. 144–145 Eqs. 9.3–9.5（镜 30 · `s30_bayesian_map_equivalence`）**：补全课堂点题「in the notes」的贝叶斯视角：由频繁主义 MLE 转向随机参数先验 $p(\theta)$ 与后验 $p(\theta|S)$，以最大后验 MAP 近似高维积分，高斯先验 $\theta \sim \mathcal{N}(0, \tau^2 I)$ 精确导出 $L_2$ 正则化（应用于 $d \gg n$ 文本分类）。原话（`01:02:19`）：*“I can motivate that theta comes from Bayesian distribution.”*

---

## Act 4 · The Modern Twist: Double Descent, Implicit Bias & Adaptive Overfitting (Scenes 31–40)

- **`[01:01:48–01:03:50]`（镜 31 · `s31_classical_warning_broken`）**：切入现代反转——经典统计学警告跨越过参数化阈值必将崩坏，但近十年大模型与深度网络在参数远超样本数时插值训练集并越变越强。原话（`01:03:22`）：*“this puzzle for practitioners was not, how do we avoid overfitting, like I told you, but why aren't we overfitting.”*
- **`[01:02:44–01:03:27]`、`[00:14:46–00:15:35]`（镜 32 · `s32_interpolation_paradox_question` · 提问镜 #3）**：对比 15 点插值多项式的剧烈震荡与 *Rethinking Generalization* / Belkin 实验的零训练误差强泛化，抛出核心追问：究竟是什么隐藏机制让严重过参数化模型实现零训练误差却依然平滑泛化？原话（`01:02:46`）：*“A high-degree polynomial that interpolates 15 points should be a complete disaster.”*
- **`[01:03:51–01:05:38]` + Notes Ch. 8.2 pp. 123–124 Fig. 8.10（镜 33 · `s33_model_wise_double_descent`）**：呈现 Misha Belkin 等人（及早期 Opper、Hastie 等）的模型维度双重下降曲线：经典 U 谷 → 插值阈值 $d \approx n$ 方差尖峰 → 过参数化区第二下降甚至低于经典谷底。原话（`01:05:01`）：*“So this phenomenon is called double descent.”*
- **`Notes Ch. 8.2 pp. 125–126 Fig. 8.11`（镜 34 · `s34_sample_wise_double_descent`）**：展开 Nakkiran 样本维度双重下降——固定 $d = 500, \sigma = 0.5, \|\beta\|_2 = 1$，增加样本数 $n$ 竟在 $n = 500$ 处拉高测试误差尖峰，揭示无正则算法在阈值处次优，且逐 $n$ 最优调参岭回归即可彻底抚平尖峰。
- **`Notes Ch. 8.2 pp. 126–127 Fig. 8.12`（镜 35 · `s35_norm_vs_parameter_count`）**：结合 Fashion-MNIST $n = 500$ 随机 ReLU 特征三联图，说明模型权重 $L_2$ 范数本身在 $n \approx d$ 处飙升、过参数化后回落；若以权重范数而非裸参数量作横轴，双重下降尖峰即回归经典单调复杂度关系。
- **`[01:05:04–01:05:35]`、`[01:09:40–01:10:05]` + Notes Ch. 9.2 pp. 139–140（镜 36 · `s36_implicit_regularization_optimizers`）**：揭晓第二下降机理——优化器的隐式正则化（implicit bias）；零初始化梯度下降在线性过参数化模型中自动收敛至最小范数插值解（同伪逆），在无穷多零损失解中挑出平滑解。原话（`01:09:40`）：*“beyond the interpolation threshold, implicit bias from the optimizer plays a role”*。
- **`Notes Ch. 9.2 pp. 140–141 Figs. 9.1–9.2`（镜 37 · `s37_flat_minima_and_sgd_knobs`）**：结合 Woodworth 等与 HaoChen 等 CIFAR-10 及合成数据实验，说明相同损失函数与零训练误差下，学习率调度、初始化尺度、批量大小与动量决定泛化差异，随机性偏向更平坦、更 Lipschitz 的极小值谷。
- **`[01:06:06–01:07:29]`（镜 38 · `s38_adaptive_overfitting_and_fda_trials`）**：引入第二个现代反转——跨论文自适应过拟合；类比斯坦福 John Ioannidis 推动 FDA 临床试验预注册以遏制 p-hacking，引出学界对 ImageNet 十年公开刷榜泄露测试信息的担忧。原话（`01:06:53`）：*“secretly, we're taking bits from the test set and leaking them back into our setup”*。
- **`[01:07:30–01:09:30]`（镜 39 · `s39_imagenet_v2_linear_ranking`）**：详述 Ben Recht、Rebecca Roelofs、Ludwig Schmidt 与 Vaishaal Shankar 十年后从零重建 ImageNet-V2 测试集的结果：全系列模型因分布微移统一掉点约 11 个百分点，但散点近乎笔直共线、相对排序丝毫未乱。原话（`01:08:15`）：*“All the models dropped by almost the same amount. And in fact, since they're in a linear order, they didn't change ranking.”*
- **`[01:10:05–01:10:45]`（镜 40 · `s40_open_frontier_generalization`）**：总结双重教训——微小分布偏移即可损失双位数准确率，但跨架构相对泛化远比经典担忧更稳健；强调机器学习远非定型教科书领域，基础定律仍在持续刷新。原话（`01:10:27`）：*“You may want to think that machine learning is like this giant solved space. It is not.”*

---

## Act 5 · Model Selection: Hold-Out Validation, k-Fold CV & Hyperband (Scenes 41–50)

- **`[01:10:48–01:11:18]` + Notes Ch. 9.3 p. 141（镜 41 · `s41_sacred_test_set_and_splits`）**：进入模型与超参数选择（候选集合 $\mathcal{M} = \{M_1, \dots, M_d\}$，覆盖多项式次数、$\rho$、带宽 $\tau$、SVM $C$ 与架构比较），确立训练/开发/神圣测试三划分纪律。原话（`01:11:06`）：*“Your test set is sacred. Every time you peek at it, you could leak information”*。
- **`[01:11:19–01:11:36]` + Notes p. 142（镜 42 · `s42_data_allocation_tension`）**：分析数据划分张力——尽量把样本塞进训练集以提升模型，同时保证验证集绝对规模足够（中小数据集常用 25%–30%，ImageNet 约 100 万训练集下 5 万验证集仅占 5% 即已充分）。原话（`01:11:28`）：*“we want to cram as much as we can in the training set”*。
- **`[01:11:42–01:11:57]` + Notes pp. 142–143（镜 43 · `s43_holdout_cross_validation_algo`）**：给出简单留出交叉验证三步算法（70% $S_{\mathrm{train}}$ / 30% $S_{\mathrm{cv}}$、仅在训练集拟合、选最小验证误差 $\hat{\varepsilon}_{S_{\mathrm{cv}}}(h_i)$），并说明可选全量重训及对初值敏感算法的例外。
- **`[01:12:26–01:12:56]` + Notes p. 143（镜 44 · `s44_kfold_cross_validation`）**：针对小样本（如 $n = 20$）下 30% 浪费问题，讲解 $k$ 折交叉验证（课堂举 5 折，笔记典型值 $k = 10$）：轮流留出每折 $S_j$ 评估后求均值选优并全量重训。原话（`01:12:43`）：*“You say you have five pieces. You train on four to predict the fifth.”*
- **`Notes pp. 143–144`（镜 45 · `s45_leave_one_out_cv`）**：将 $k$ 折推至极端 $k = n$ 得到留一交叉验证（LOOCV），以 $n$ 倍训练算力换取最小数据损失，同时指出交叉验证本身也是评估单一新算法泛化性能的标准工具。
- **`[01:11:58–01:12:25]` + Notes p. 142（镜 46 · `s46_why_not_pick_on_train_question` · 提问镜 #4）**：复现 Chris Ré 明确标出的「唯一核心提问」——为何不能直接在完整训练集 $S$ 上拟合所有候选模型并挑选训练误差最小者？原话（`01:11:58`）：*“Now, why don't you pick on the train set? This is the only key question I care about.”*
- **`[01:12:14–01:12:25]`、`[01:13:08–01:13:26]`、`[01:15:08–01:15:20]`（镜 47 · `s47_compute_bottleneck_and_hyperband`）**：揭晓答案（训练误差恒选最复杂零正则高方差模型），随即切入现代算力瓶颈（单配置 2 天 × 8 配置 = 16 计算日），引出 CMU 与 UW 团队的 Successive Halving / Hyperband。原话（`01:15:13`）：*“We have eight configurations of that model. So we could either rate 16 compute days”*。
- **`[01:13:27–01:14:46]`（镜 48 · `s48_successive_halving_tournament`）**：逐步动画演绎 8 配置 `A–H` 淘汰赛：首轮全跑短步数、淘汰表现较差一半（保留 `A, C, E, G`），次轮幸存者步数翻倍；每轮总算力恒定而优胜者获指数级更多资源。原话（`01:13:52`）：*“each round is going to reuse roughly the same amount of total compute, but better models are going to receive exponentially more of it.”*
- **`[01:14:48–01:16:18]`（镜 49 · `s49_continuing_runs_and_compute_budget`）**：回应学生追问确认幸存模型从检查点续训而非重头开始（损失单调下降），第 2 轮 `A` 已获 3 倍于 `B` 的算力、随后 `A, C` 胜出直至 `A` 夺冠，实现简洁且具理论最优性的算力分配。原话（`01:14:27`）：*“So A is getting actually three times as much compute as B.”*
- **`[00:47:07–00:47:26]`、`[01:00:08–01:00:55]`（镜 50 · `s50_data_vs_compute_efficiency_map`）**：总览数据效率（k-fold / LOOCV）与算力效率（Successive Halving / Hyperband）双轴对照，并呼应课堂关于特征尺度差异与数据标准化/白化（standardization & whitening）的伏笔，自然转入学习理论严格证明。

---

## Act 6 · Statistical Learning Theory: Hoeffding, Uniform Convergence & VC Dimension (Scenes 51–60)

- **`[00:02:51–00:03:07]` + Notes Ch. 8.3.1 pp. 128–130（镜 51 · `s51_from_intuition_to_guarantees`）**：回归开场承诺，进入 PAC 统计学习理论二分类设定：独立同分布抽样自 $\mathcal{D}$、经验训练误差 $\hat{\varepsilon}(h)$ 与泛化误差 $\varepsilon(h)$ 及经验风险最小化 ERM。
- **`Notes Ch. 8.3.1 pp. 128–129`（镜 52 · `s52_two_lemmas_hoeffding_union`）**：给出全套学习理论的两块极简基石——联合界（Union Bound，不需独立性）与霍夫丁/切尔诺夫不等式 $P(|\phi - \hat{\phi}| > \gamma) \le 2\exp(-2\gamma^2 n)$。
- **`Notes Ch. 8.3.2 pp. 130–132`（镜 53 · `s53_finite_hypothesis_uniform_convergence`）**：对有限假设类 $|\mathcal{H}| = k$ 联合应用霍夫丁与联合界，证得一致收敛 $P(\forall h \in \mathcal{H}, |\varepsilon(h) - \hat{\varepsilon}(h)| \le \gamma) \ge 1 - 2k\exp(-2\gamma^2 n)$ 及仅随 $\log k$ 对数增长的样本复杂度 $n \ge \frac{1}{2\gamma^2}\log\frac{2k}{\delta}$。
- **`Notes Ch. 8.3.2 pp. 132–133`（镜 54 · `s54_erm_excess_risk_triangle`）**：三行不等式证得 $\varepsilon(\hat{h}) \le \varepsilon(h^*) + 2\gamma$，代入 $\gamma$ 得到完整泛化界，精准对应扩大假设类时「最小类误差下降（降偏）」与「对数复杂度惩罚上升（增方差）」的形式化偏差-方差权衡。
- **`Notes Ch. 8.3.3 pp. 133–134`（镜 55 · `s55_vc_uniform_convergence_plate` · 棉纸板 #3）**：由有限类迈向无限假设类：先以 IEEE 64 位双精度浮点计数 $k \le 2^{64d}$ 给出线性样本复杂度直觉，再以 $\theta_i = u_i^2 - v_i^2$ 揭穿参数数量依赖的缺陷，自然引出参数无关的 Vapnik-Chervonenkis 维。
- **`Notes Ch. 8.3.3 pp. 134–136`（镜 56 · `s56_shattering_and_vc_dimension`）**：定义集合打散（shattering）与 $\mathrm{VC}(\mathcal{H})$；几何演示二维线性分类器打散 3 个不共线点的全部 8 种标注（解释 3 点共线失败不妨碍 $\mathrm{VC} \ge 3$）且无法打散任何 4 点，得 $\mathrm{VC}(\mathcal{H}) = 3$。
- **`Notes Ch. 8.3.3 p. 136`（镜 57 · `s57_vapnik_theorem_linear_scaling`）**：陈述并解读 Vapnik 一致收敛定理与推论 $n = O_{\gamma,\delta}(\mathrm{VC}(\mathcal{H}))$，既确立经典线性样本复杂度，也点明为何具备强隐式偏置的非 ERM 过参数化深度网络超越最坏情况一致收敛。
- **`[01:16:20–01:18:14]`（镜 58 · `s58_unifying_classical_and_modern`）**：统筹全讲六大支柱，将插值阈值左侧经典理论（偏差-方差、岭谱条件、VC 维）与右侧现代图景（权重范数、隐式偏置与平坦极小值、ImageNet-V2 分布稳健性）拼合为一张统一泛化地图。
- **`[01:16:23–01:17:33]`（镜 59 · `s59_practitioner_diagnostic_playbook`）**：提炼 Chris Ré 结课实战清单——把训练集视作随机抽样、靠 train/dev 诊断偏差与方差、以显式与隐式正则化控方差、严守测试集、按数据或算力瓶颈择优采用 k-fold 或 Hyperband。
- **`[01:17:33–01:18:20]`（镜 60 · `s60_closing_and_horizon`）**：以 Chris Ré 结课寄语收束——现代机器学习核心机制仍在不断被发现与改写，带着古典数学底座与现代实证直觉继续深入 CS229 后续篇章。原话（`01:17:38`）：*“Modern models have this twist that pass the U curve that I showed you... lives this other regime.”*
