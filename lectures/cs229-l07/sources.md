# 资料来源与事实核对 · CS229 L07（泛化理论、偏差-方差权衡、双重下降、正则化与模型选择）

## 一手课堂原录与官方课程笔记

- **一手视频原录**：Chris Ré，[Stanford CS229: Machine Learning · Spring 2026 · Lecture 6: Bias-Variance, Regularization, Double Descent & Model Selection](https://www.youtube.com/watch?v=llnEgyyuYkQ)，总时长 `01:18:20`。本地人工精校英文字稿 `local/transcripts/cs229-spring2026/cs229-l06-spr26.en.txt`（3,577 行，`[00:00:05]`–`[01:18:20]`，人工字幕源 `manual_en`）。
- **一手官方课程笔记**：Tengyu Ma & Andrew Ng，[Stanford CS229 Lecture Notes (`main_notes.pdf`)](https://cs229.stanford.edu/main_notes.pdf)（Spring 2026 官方 278 页讲义；本地纯文本 `local/sources/cs229/main_notes.txt`）。本讲精确锚定 Part III（pp. 114–145）：
  - **Chapter 8 · Generalization**：印刷 pp. 115–136
    - 引言与 Eq. 8.1：pp. 115–116（经验训练风险 $J(\theta)$、总体测试风险 $L(\theta)$、泛化差距、欠拟合与过拟合定义）；
    - Section 8.1 Bias-variance tradeoff：pp. 117–121（Figs. 8.1–8.9，二次真函数 $h^*$、直线欠拟合、5 次多项式过拟合与大样本恢复、U 形权衡曲线）；
    - Section 8.1.1 A mathematical decomposition for regression：pp. 122–123（Claim 8.1.1、Eqs. 8.2–8.7，三项分解 $\mathrm{MSE}(x) = \sigma^2 + (h^*(x) - h_{\mathrm{avg}}(x))^2 + \mathrm{Var}(h_S(x))$）；
    - Section 8.2 The double descent phenomenon：pp. 123–127（Figs. 8.10–8.12，模型维度双重下降、样本维度双重下降 $d = 500, \sigma = 0.5$、最优岭正则消除尖峰、Fashion-MNIST $n = 500$ 权重范数与参数量对比）；
    - Section 8.3 Sample complexity bounds：pp. 128–136（8.3.1 PAC 与 ERM、Union Bound、Hoeffding 不等式；8.3.2 有限假设类一致收敛与三行超额风险证明；8.3.3 64 位浮点计数、重参数化陷阱、打散与 VC 维、2D 线性分类器 $\mathrm{VC}(\mathcal{H}) = 3$ 与 Vapnik 定理）。
  - **Chapter 9 · Regularization and model selection**：印刷 pp. 137–145
    - Section 9.1 Regularization：pp. 137–139（Eq. 9.1 正则化损失 $J_\lambda(\theta) = J(\theta) + \lambda R(\theta)$、Eq. 9.2 梯度下降权重衰减、$L_0$ / $L_1$ LASSO 与 $L_2$ 核技巧兼容性）；
    - Section 9.2 Implicit regularization effect：pp. 139–141（Figs. 9.1–9.2，零初始化梯度下降最小范数偏置、CIFAR-10 学习率调度差异与平坦极小值）；
    - Section 9.3 Model selection via cross validation：pp. 141–144（留出交叉验证 70%/30% 与 ImageNet 1M/50K 5%、$k$ 折交叉验证 $k = 5 / 10$、留一交叉验证 $k = n$）；
    - Section 9.4 Bayesian statistics and regularization：pp. 144–145（Eqs. 9.3–9.5，MLE vs. 贝叶斯后验、MAP 估计与高斯先验 $\theta \sim \mathcal{N}(0, \tau^2 I)$ 导出 $L_2$ 正则化）。
- **逐镜定位对应**：全部 60 镜逐一映射至 [transcript.md](transcript.md) 与 [storyboard.md](storyboard.md)。

## 经典学术文献与实验出处

- **现代泛化与双重下降**：
  - Chiyuan Zhang, Samy Bengio, Moritz Hardt, Benjamin Recht & Oriol Vinyals（2017），*Understanding deep learning requires rethinking generalization*，ICLR 2017。课堂 `00:15:06–00:15:35` Chris Ré 提及 Ben Recht 及其 *Rethinking Generalization*。
  - Mikhail Belkin, Daniel Hsu, Siyuan Ma & Soumik Mandal（2019），*Reconciling modern machine-learning practice and the classical bias–variance trade-off*，PNAS 116(32): 15849–15854。课堂 `01:03:51–01:05:35` 与笔记 p. 124 援引。
  - Manfred Opper（1995, 2001），早期统计物理视角下的双重下降现象（笔记 p. 124 脚注 7）。
  - Trevor Hastie, Andrea Montanari, Saharon Rosset & Ryan J. Tibshirani（2022），*Surprises in high-dimensional ridgeless least squares interpolation*，Annals of Statistics；Song Mei & Andrea Montanari（2022）。笔记 pp. 124, 126 援引。
  - Preetum Nakkiran, Gal Kaplun, Yamini Bansal, Tristan Yang, Boaz Barak & Ilya Sutskever（2020），*Deep Double Descent: Where Bigger Models and More Data Hurt*，ICLR 2020。笔记 pp. 125–127 Figs. 8.11–8.12 出处。
- **隐式正则化、Dropout 与 LASSO**：
  - Blake Woodworth et al.（2020）与 Jeff Z. HaoChen et al.（2020），优化器初始化与学习率调度的隐式偏置实验（笔记 p. 140 Fig. 9.2）。
  - Stefan Wager, Sida Wang & Percy Liang（2013），*Dropout Training as Adaptive Regularization*，NeurIPS 2013（课堂 `00:45:27–00:45:35` 提及 Percy Liang 论文）。
  - Yann LeCun, John S. Denker & Sara A. Solla（1990），*Optimal Brain Damage*，NeurIPS 1989（课堂 `00:59:29–00:59:36` 提及）。
  - Bradley Efron, Trevor Hastie, Iain Johnstone & Robert Tibshirani（2004），*Least Angle Regression*，Annals of Statistics（课堂 `00:58:30–00:58:38` 提及 Trevor Hastie 的 LASSO path）。
- **自适应过拟合与 ImageNet-V2**：
  - John P. A. Ioannidis（2005），*Why Most Published Research Findings Are False*，PLoS Medicine，及推动 FDA 临床试验预注册工作（课堂 `01:06:17–01:06:44`）。
  - Benjamin Recht, Rebecca Roelofs, Ludwig Schmidt & Vaishaal Shankar（2019），*Do ImageNet Classifiers Generalize to ImageNet?*，ICML 2019（ImageNet-V2 约 11 个百分点统一偏移但模型排序近乎线性不变，课堂 `01:07:30–01:09:30`）。
- **算力高效超参调优与统计学习理论**：
  - Lisha Li, Kevin Jamieson, Giulia DeSalvo, Afshin Rostamizadeh & Ameet Talwalkar（2018），*Hyperband: A Novel Bandit-Based Approach to Hyperparameter Optimization*，JMLR 18(185): 1–52（课堂 `00:02:11–00:02:36`、`01:13:08–01:16:18` 详述 8 配置 `A–H` Successive Halving 演示）。
  - Vladimir N. Vapnik & Alexey Ya. Chervonenkis（1971），*On the Uniform Convergence of Relative Frequencies of Events to Their Probabilities*（笔记 pp. 134–136 VC 维与一致收敛定理）。

## 逐幕关键数值、符号与字幕勘误核对表

| 位置 / 页码 | 核对对象 | 定稿采用的精确内容 |
|---|---|---|
| `00:03:26–00:04:10`；Notes p. 117 | 前向数据模型 | 真函数为二次曲线 $h^*(x) = \theta_0 + \theta_1 x + \theta_2 x^2$，观测含零均值高斯噪声 $\xi^{(i)} \sim \mathcal{N}(0, \sigma^2)$。 |
| `00:08:47–00:08:52`；Notes p. 119 | 高次过拟合多项式 | 讲义使用 5 次多项式（Figs. 8.5–8.7），课堂 Chris Ré 演示 9 次多项式并口述「notes said 5」，成片如实兼顾两者。 |
| `00:15:32` | 字幕勘误 | 原英文字幕 `00:15:32` 误转写为 `Ben Rex`，实为 UC Berkeley 教授 **Ben Recht**（*Rethinking Generalization* 与 ImageNet-V2 资深作者）。 |
| `00:20:04–00:36:15`；Notes pp. 122–123 | 三项误差分解 | Claim 8.1.1 + Eq. 8.7：$\mathrm{MSE}(x) = \sigma^2 + (h^*(x) - \bar{h}(x))^2 + \mathrm{Var}_S(h_S(x))$；不依赖可实现性假设 $h^* \in \mathcal{H}$。 |
| `00:43:53–00:56:36`；Notes pp. 137–138 | 岭回归与谱条件 | $\hat{\theta}_\rho = (X^T X + \rho I)^{-1} X^T y$；$X^T X \succeq 0$ 特征值平移 $\lambda_i \mapsto \lambda_i + \rho > 0$；课堂例 $\lambda_i = 10^{-10}$ 倒数 $10^{10}$ 加 $\rho = 0.1$ 降至 $10$；权重衰减 $\theta \leftarrow (1 - \eta\lambda)\theta - \eta \nabla J(\theta)$。 |
| `00:57:07–00:58:14` | 数值精度与 FP8 | 对比 `FP64`、`FP32` 与 `FP8` 低精度训练中的病态条件数误差放大，及课堂关于 Karpathy 常数的幽默注记。 |
| `01:02:46–01:06:04`；Notes pp. 123–127 | 双重下降实证数值 | 课堂提及 15 点插值多项式；笔记 Fig. 8.11 取 $d = 500, \sigma = 0.5, \|\beta\|_2 = 1$；Fig. 8.12 取 Fashion-MNIST 随机 ReLU 特征 $n = 500$。 |
| `01:07:30–01:09:30` | ImageNet-V2 结果 | 10 年后重建新测试集，全系列模型准确率统一下滑约 **11 个百分点**，但散点呈直线排列、相对排名几乎完全保持。 |
| `01:11:01–01:16:18`；Notes pp. 141–144 | 模型选择与 Hyperband | Hold-out 经典 70% / 30%，ImageNet 约 1M 训练配 50K 验证（5%）；$k$-fold 课堂举 5 折、笔记取 $k = 10$；LOOCV 取 $k = n$；Hyperband 课堂例 8 配置 `A–H`、单配置 2 天共 16 计算日，第 2 轮 `A` 获 3 倍于 `B` 的算力。 |
| Notes pp. 128–136 | 学习理论与 VC 维 | Hoeffding $2\exp(-2\gamma^2 n)$、Union Bound、有限类 $n \ge \frac{1}{2\gamma^2}\log\frac{2k}{\delta}$、64 位浮点 $k \le 2^{64d}$、2D 线性分类器打散 3 点 8 种标注且无法打散 4 点得 $\mathrm{VC}(\mathcal{H}) = 3$、Vapnik 样本复杂度 $n = O_{\gamma,\delta}(D)$。 |

## 素材与许可声明

课堂视频、原人工英文字幕与官方课程笔记版权归斯坦福大学及原作者（Chris Ré、Tengyu Ma、Andrew Ng 等）所有。全片全部几何图形、三维数学曲面、谱柱图、淘汰赛图与推导板均以代码原生绘制，不打包任何课堂录像片段、原声音轨或整页 PDF 截图。全片恰好设 **3 处** 300gsm 档案棉纸推导板（`g.paper`）——镜 **09**（Act 1）、镜 **25**（Act 3）、镜 **55**（Act 6）——间距分别为 16 镜（约 11.5 分钟）与 30 镜（约 22 分钟），均远超 5 分钟最低间距，且画布 100% 纯英文零汉字。
