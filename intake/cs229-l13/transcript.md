# 真实课堂原录底稿 · CS229 L13（Diffusion Models II & Foundation Models — Continuous-Time Reverse Diffusion, Linear Probe, Finetuning & LoRA）

> **Stanford CS229 · Machine Learning · Spring 2026 · Lecture 12: Diffusion Models II & Foundation Models Overview**（本系列第 13 讲 `cs229-l13`）。主讲 **Tengyu Ma（马腾宇）**；[Stanford Online 官方课堂原片](https://www.youtube.com/watch?v=_kREM2UAiJ8)。原课总时长约 **01:15:50**；官方人工精校英文字稿 `local/transcripts/cs229-spring2026/cs229-l12-spr26.en.txt`，共 **2,390 行**（`[00:00:05]` 至 `[01:15:47]`）。
>
> 注：本讲同步深度融合官方 Spring 2026 课程笔记 `local/sources/cs229/main_notes.pdf`（Ch. 14.3 pp. 184–188、Ch. 14.4 Continuous-Time View of Reverse Diffusion pp. 188–190、Ch. 15 Foundation Models Overview pp. 191–195），全部公式编号、符号约定与课堂口算/字幕勘误均详列于 [sources.md](sources.md)。

---

## Act 1 · Completing the Diffusion ELBO: Mean Matching to Noise Prediction (s01–s10)

- **`[00:00:05–00:02:11]`（镜 01 · `s01_diffusion_to_foundation_arc`）**：马腾宇预告后半学期路线图：今天收尾扩散模型并转入 4–5 讲基础模型与大语言模型序列（先讲前 ChatGPT 范式与适配，后续讲自回归 LLM、强化学习基础、LLM 后训练 RL 与机器人示例，另穿插一节大规模 GPU 系统客座讲座）。原话（`00:00:05`）：*“Today, we are going to finish our discussion about diffusion models. And then we're going to move on to a sequence of lectures on foundation models, large language model stuff.”*
- **`[00:02:15–00:03:40]` + `main_notes.pdf` Ch. 14.1–14.2 pp. 182–184（镜 02 · `s02_forward_reverse_chain_recap`）**：回顾前向加噪链 $x_0 \to x_1 \to \cdots \to x_T \sim \mathcal{N}(0, I)$ 与神经网络参数化的逆向高斯核 $p_\theta(x_{t-1}\mid x_t) = \mathcal{N}(\mu_\theta(x_t, t), \tilde{\beta}_t I)$。原话（`00:02:25`）：*“The forward is kind of a bunch of noising steps... And we have a model that we parameterize for the reverse direction, which is p theta xt minus 1 given xt.”*
- **`[00:03:44–00:05:18]` + `main_notes.pdf` Ch. 14.3 pp. 184–185 Eqs. (14.14)–(14.17)（镜 03 · `s03_elbo_three_parts_decomposition`）**：以极大化 $\log p_\theta(x_0)$ 为目标引入 ELBO，由 KL 链式法则拆分为先验匹配项 $L_T$、主去噪 KL 项 $\sum_{t=2}^T L_{t-1}$ 与终步重建项 $L_0$。原话（`00:03:49`）：*“you want to maximize the log likelihood of p theta x0... And then there's an elbow lower bound.”*
- **`[00:07:23–00:08:19]` + `main_notes.pdf` p. 185（镜 04 · `s04_prior_kl_vanishes`）**：阐明先验项 $L_T = \mathrm{KL}(q(x_T\mid x_0)\,\|\,p_\theta(x_T))$ 无 $\theta$ 依赖且随 $T \to \infty$、$\bar{\alpha}_T \to 0$ 时噪声洗去信号而趋于 $0$。原话（`00:08:06`）：*“the noise just wash out the signal. So that's why both of these are the standard normal Gaussian... and the KL is 0.”*
- **`[00:20:23–00:22:02]` + `main_notes.pdf` p. 185 Eqs. (14.18)–(14.19)（镜 05 · `s05_joint_gaussian_posterior`）**：推导真实逆向条件分布 $q(x_{t-1}\mid x_t, x_0)$ 为高斯的根本原因：固定 $x_0$ 后整条链联合高斯，故任意条件分布皆为高斯（Lemma A.1.2）。原话（`00:21:11`）：*“if the joint is Gaussian, then any condition is Gaussian.”*
- **`[00:05:18–00:07:21]`、`[00:16:13–00:17:59]` + `main_notes.pdf` pp. 185–186 Eqs. (14.20)–(14.21)（镜 06 · `s06_equal_variance_kl_means`）**：令模型方差与真实后验方差匹配 $\sigma_t^2 = \tilde{\beta}_t$，同方差高斯 KL 化为均值欧氏距离平方 $L_{t-1} = \mathbb{E}_q[\frac{1}{2\tilde{\beta}_t}\|\tilde{\mu}_t(x_t, x_0) - \mu_\theta(x_t, t)\|_2^2]$，对应在 $x_0$ 与 $x_t$ 间线性插值重建 $x_{t-1}$。原话（`00:05:57`）：*“we chose the variance to match. And that's why the KL between two Gaussian distribution is really just comparing the mean.”*
- **`[00:22:31–00:26:34]` + `main_notes.pdf` p. 186 Eqs. (14.22)–(14.24)（镜 07 · `s07_reparameterize_to_noise`）**：利用前向闭式展开消去 $x_0$，在 $\mu_\theta$ 中硬编码已知项 $x_t$，令神经网络 $\epsilon_\theta(x_t, t)$ 仅预测注入噪声 $\hat{\epsilon}_t$。原话（`00:24:45`）：*“I just hardcode the part I already know. And only the part I don't know, I'm going to use the network to predict.”*
- **`[00:08:19–00:14:29]` + `main_notes.pdf` p. 187 Eqs. (14.25)–(14.26)（镜 08 · `s08_boundary_l0_unification_plate` · 档案棉纸卡 #1）**：用马尔可夫性简化 $p_\theta(x_0\mid x_{1:T}) = p_\theta(x_0\mid x_1)$，取高斯负对数似然并令 $\tilde{\mu}_1(x_1, x_0) = x_0$，将 $t=1$ 边界项 $L_0$ 统一进与 $t\ge 2$ 完全一致的加权噪声预测公式。原话（`00:13:52`）：*“there's a clean way to just organize everything into one formula.”*
- **`[00:15:10–00:16:10]`、`[00:26:34–00:26:52]`、`[00:28:45–00:29:18]` + `main_notes.pdf` pp. 186–187（镜 09 · `s09_dropping_weights_marginal_noise`）**：实战中舍弃复杂步长权重系数保留无权噪声 MSE；单步采样仅需边缘分布 $\hat{\epsilon}_t \sim \mathcal{N}(0, I)$，故教材省去下标直接写 $\epsilon$。原话（`00:26:34`）：*“And then people drop this coefficients and only focus on this.”*
- **`[00:18:01–00:18:43]` + `main_notes.pdf` p. 185（镜 10 · `s10_denoising_is_generation_bridge`）**：收束 ELBO 全推导，确立「逐级去噪即概率生成」的核心桥梁。

---

## Act 2 · Diffusion Training, Sampling & Why Small Steps Work (s11–s20)

- **`[00:26:52–00:29:28]` + `main_notes.pdf` pp. 187–188 Eqs. (14.27)–(14.28)（镜 11 · `s11_training_loop_five_steps`）**：完整五步 DDPM 训练循环（抽 $x_0$、均匀抽 $t \in \{1,\dots,T\}$、抽 $\epsilon \sim \mathcal{N}(0,I)$、一步构造 $x_t$、对 $\|\epsilon - \epsilon_\theta(x_t, t)\|_2^2$ 做梯度更新）。原话（`00:27:33`）：*“The really objective is sum of the T terms, capital T terms and you sample one term.”*
- **`[00:29:28–00:32:01]` + `main_notes.pdf` p. 188 Eq. (14.29)（镜 12 · `s12_sampling_loop_reverse_time`）**：测试时自右向左逆时采样（由 $x_T \sim \mathcal{N}(0, I)$ 经 $t=T\to 1$ 算 $\epsilon_\theta \to \mu_\theta$ 再采样 $x_{t-1} = \mu_\theta + \sigma_t \xi$）。原话（`00:29:40`）：*“you run this p theta from the right-hand side to the left-hand side.”*
- **`[00:31:18–00:32:01]` + `main_notes.pdf` p. 188 Eq. (14.29)（镜 13 · `s13_why_add_noise_in_reverse`）**：解析为何逆向采样仍需在 $t > 1$ 每步补加高斯噪声 $\sigma_t \xi$（$\sigma_t = \sqrt{\tilde{\beta}_t}$），直至末步 $t=1$ 方置 $\xi = 0$。原话（`00:31:25`）：*“because even the reverse process still has some noise.”*
- **`[00:34:27–00:36:50]`（镜 14 · `s14_loss_architecture_optimizer_stack`）**：回应两位学生关于参数更新机制的现场提问，拆解机器学习全栈分层（数据/架构/损失 vs 通用自动微分反传与跨任务通用优化器 SGD/Adam）。原话（`00:35:48`）：*“it's a whole stack... if you change the optimizer, you can do it for diffusion models, you do it for large language models, you can do it for maybe like linear regression as well.”*
- **`[00:32:17–00:32:58]`（镜 15 · `s15_why_thousand_steps_question` · 提问镜 #1）**：抛出马腾宇在课堂提出的核心直觉追问：相较于双边可学少数步，为何拉长到 $T = 1000$ 步固定微加噪反而更易学、生成更强？原话（`00:32:53`）：*“the cost is that you have to stretch the timeline to be longer. So the t is actually big. So at the beginning, it's 1,000.”*
- **`[00:32:21–00:32:49]` + `main_notes.pdf` p. 183（镜 16 · `s16_fixed_forward_halves_burden`）**：第一层直觉——前向加噪过程固定已知，无需双边神经网络互相追逐，极大简化优化。原话（`00:32:31`）：*“one direction of this process is known, is a fixed noising function so that you don't have to parameterize both the forward and backward.”*
- **`[00:32:58–00:33:42]`（镜 17 · `s17_local_easy_coarse_to_fine`）**：第二层直觉——拉长时间线让每步局部重建极易学习，从纯白噪先勾勒粗糙轮廓再逐级锐化精细细节。原话（`00:33:21`）：*“At the beginning, probably you only have to get the contour and the rough idea of the image, and then gradually, you sharpen.”*
- **`[00:33:42–00:34:02]`（镜 18 · `s18_representation_and_learnability`）**：提炼深层共性规律：理论表达力并不等于可学习性，将宏大生成任务分解为易学局部步骤决定优化成败。原话（`00:33:48`）：*“But how do you represent still matters. And how do you learn matters.”*
- **`main_notes.pdf` Ch. 14.2 p. 184（镜 19 · `s19_gaussian_reverse_assumption_puzzle`）**：回扣笔记第 184 页伏笔——为何用单峰高斯参数化逆向核 $p_\theta(x_{t-1}\mid x_t)$ 并非权宜之计？
- **`main_notes.pdf` Ch. 14.2 p. 184 & Ch. 14.4 p. 188（镜 20 · `s20_bridge_to_continuous_time`）**：步长 $h\to 0, T\to\infty$ 过渡至连续时间随机微分方程与 Anderson 1982 定理。

---

## Act 3 · Continuous-Time View of Reverse Diffusion & Anderson's Theorem (s21–s30)

- **`main_notes.pdf` Ch. 14.4 p. 188 Eq. (14.30)（镜 21 · `s21_forward_sde_wiener`）**：建立连续时间前向 SDE $dX_t = f(X_t, t)\,dt + g(t)\,dW_t$ 与维纳过程（标准布朗运动）$W_t$。
- **`main_notes.pdf` Ch. 14.4 p. 188（镜 22 · `s22_drift_and_diffusion_dictionary`）**：确立离散—连续词典：$f(X_t, t)\,dt \leftrightarrow (\sqrt{\alpha_t}-1)x_{t-1}$，$g(t)^2 dt \leftrightarrow \beta_t$。
- **`main_notes.pdf` Ch. 14.4 p. 188 Eq. (14.31)（镜 23 · `s23_defining_reverse_time_tau`）**：引入边际密度 $p_t$ 与逆时变量 $Y_\tau = X_{T-\tau}$（$0 \le \tau \le T$）。
- **`main_notes.pdf` Ch. 14.4 p. 189（镜 24 · `s24_reverse_drift_not_enough_question` · 提问镜 #2）**：苏格拉底追问：为何逆转随机微分方程时，仅翻转确定性漂移为 $-f$ 远不足以复原原始数据分布？
- **`main_notes.pdf` Ch. 14.4 p. 189 Theorem 14.4.1 & Eq. (14.32)（镜 25 · `s25_anderson_theorem_score_reveal`）**：揭晓 Anderson (1982) 逆时扩散定理（Theorem 14.4.1），阐明得分项 $g(T-\tau)^2 \nabla_x \log p_{T-\tau}(Y_\tau)$ 的概率引力作用。
- **`main_notes.pdf` Ch. 14.4 p. 189 Footnote 6 & Eq. (14.33)（镜 26 · `s26_original_time_sde_equivalent`）**：给出原时间轴逆向积分形式 $t: T\to 0$ 与负微元 $dt = -d\tau$ 的严格等价转换。
- **`main_notes.pdf` Ch. 14.4 p. 189 Eqs. (14.34)–(14.36)（镜 27 · `s27_oned_bayes_taylor_plate` · 档案棉纸卡 #2）**：展开一维 $g\equiv 1$ 推导起点：小步长 $h$ 近似高斯前向步 Eq. (14.35) 与条件贝叶斯法则 Eq. (14.36)。
- **`main_notes.pdf` Ch. 14.4 pp. 189–190 Eqs. (14.37)–(14.39)（镜 28 · `s28_completing_the_square_gaussian`）**：利用 $u = z - y = O(\sqrt{h})$ 局部性对 $\log p_{T-\tau-h}(z)$ 做一阶泰勒展开并在 $u$ 中完成配方。
- **`main_notes.pdf` Ch. 14.4 p. 190 Eq. (14.40)（镜 29 · `s29_why_reverse_kernels_are_gaussian`）**：读出 Eq. (14.40) 局部高斯分布与一般方差 $g(T-\tau)^2 h$ 推广，彻底破解 Section 14.2 高斯逆向核之谜。
- **`[00:36:51]` + `main_notes.pdf` pp. 190–191（镜 30 · `s30_diffusion_complete_paradigm_shift`）**：扩散模型双重视角圆满收官，过渡至基础模型时代。

---

## Act 4 · The Foundation Model Paradigm: Pretraining, Adaptation & Multi-Minima Landscapes (s31–s40)

- **`[00:36:51–00:37:59]`（镜 31 · `s31_summer_2020_playground_origin`）**：2020 年夏 GPT-3 发布后斯坦福 SAIL 教授齐聚一室试玩原始单文本框 OpenAI Playground（输入与生成共处一框、调节 temperature 与模型下拉菜单）的亲历故事。原话（`00:37:35`）：*“It's just a playground with one text box and what you write and what model generates actually are written in the same text box.”*
- **`[00:37:59–00:39:23]` + `main_notes.pdf` p. 191（镜 32 · `s32_coining_foundation_models`）**：Percy Liang 牵头撰写 2021 综述论文命名「foundation model」，从「emergent paradigm」成为「the new paradigm」；锚定 BERT (2019)、GPT-3 (2020) 与 2019–2022 适配方法区间。原话（`00:38:37`）：*“It's the new paradigm.”*
- **`[00:39:23–00:41:23]`、`[00:46:17–00:47:03]` + `main_notes.pdf` pp. 191–192 Eq. (15.1)（镜 33 · `s33_two_phases_massive_unlabeled`）**：形式化两阶段范式之预训练——高数量级多样无标签网文（含原始 HTML 标签、Word 文档乃至百个连续换行符逐步清洗）与自监督目标 $L_{\mathrm{pre}}(\theta) = \frac{1}{n}\sum \ell_{\mathrm{pre}}(x^{(i)}, \theta)$。原话（`00:40:45`）：*“you have 100/n. Consecutively, in some of the documents, that's even possible, but that's fine.”*
- **`[00:41:23–00:42:41]`（镜 34 · `s34_unlimited_downstream_tasks`）**：第二阶段适配把单任务或 3 任务多任务拓展至 GPT-3 的 `100+` 任务乃至任务与领域边界消融。原话（`00:42:12`）：*“Here, the number of tasks are unlimited in some sense... even the GPT paper probably have 100 tasks.”*
- **`[00:42:45–00:46:09]` + `main_notes.pdf` p. 192（镜 35 · `s35_few_shot_and_zero_shot`）**：划分有标下游集 $n_{\mathrm{task}} \ll n$、少样本 Few-shot（`5–10` 条，如情感分类）与零样本 Zero-shot（$n_{\mathrm{task}} = 0$，自然语言描述），区隔本讲参数更新适配与后续提示词适配。原话（`00:44:06`）：*“if n is small, let's say 5 to 10, maybe, then you call this few shot.”*
- **`[00:47:26–00:49:49]`、`[00:57:45–00:58:52]` + `main_notes.pdf` p. 192（镜 36 · `s36_representation_learning_phi`）**：引入表征学习 $\phi_\theta: x \mapsto \mathbb{R}^m$（feature / embedding / representation），并融入课堂学生追问的澄清：固定网络结构、预训练交付与该结构绑定的具体参数 $\hat{\theta}$。原话（`00:58:01`）：*“the deliverable here is the theta hat, which is a concrete set of numbers under this architecture.”*
- **`[00:53:01–00:54:48]`（镜 37 · `s37_domain_specific_to_omni`）**：回应学生关于单域 vs 通用模型的提问：从 3–4 年前的视觉/语言分治（医学影像小样本分类仍广泛采用视觉表征+线性头）演进至 2026 年前沿全模态 / Omni 模型。原话（`00:53:45`）：*“in 2026, many of the models are... Omni model or multimodal model.”*
- **`[00:49:49–00:52:49]`、`[00:58:52–00:59:37]` + `main_notes.pdf` pp. 192–193 Eq. (15.2)（镜 38 · `s38_linear_probing_formulation`）**：冻结 $\phi_{\hat{\theta}}$、仅训线性头 $w \in \mathbb{R}^m$ 的线性探测 Eq. (15.2)；结合学生追问解释为何线性可分合理，并指出其在 LLM 机制可解释性中的持续价值。原话（`00:50:12`）：*“this is still a useful techniques for mechanistic interpretability of large language models.”*
- **`[00:54:49–00:56:47]` + `main_notes.pdf` p. 193 Eqs. (15.3)–(15.5)（镜 39 · `s39_finetuning_same_loss_question` · 提问镜 #3）**：全量微调联合优化 $(w, \theta)$，目标函数本身不含任何预训练项却远胜从头随机训练——抛出关于同损失不同初始化的深刻追问。原话（`00:56:41`）：*“it's kind of interesting because it's the same loss function. Just initialization are different.”*
- **`[00:56:47–00:57:45]` + `main_notes.pdf` pp. 193–194（镜 40 · `s40_millions_of_global_minima`）**：揭晓过参数化损失地形存在数百万个零训练误差全局极小值、测试泛化天差地别的本质，并关联继续预训练（continued pretraining）。原话（`00:56:55`）：*“You can find maybe millions of global minimum and not all of them are the same.”*

---

## Act 5 · Feature Distortion, LP-FT & The Birth of LoRA (s41–s50)

- **`[00:59:43–01:00:09]`（镜 41 · `s41_joint_optimization_nonlinearity`）**：回应学生追问：线性探测对 $w$ 线性凸优、无需交替；全量微调同时更新 $(w, \theta)$ 打破线性结构。原话（`01:00:00`）：*“when you do fine-tuning, you jointly train both of them. So it's not linear anymore.”*
- **`[01:01:33–01:01:51]` + `main_notes.pdf` p. 194（镜 42 · `s42_random_head_distorts_features`）**：揭示随机初始头 $w$ 在全量微调初期回传剧烈失配梯度、破坏预训练表征（feature distortion）的机理。原话（`01:01:45`）：*“Sometimes the random w will destroy the representation a little bit.”*
- **`[01:00:09–01:01:21]` + `main_notes.pdf` p. 194（镜 43 · `s43_lp_ft_two_stage_protocol`）**：介绍 Kumar et al. (2022) 两阶段 LP-FT：先固定 $\hat{\theta}$ 训线性头得 $w_0$，再以 $(w_0, \hat{\theta})$ 初始化联合微调。原话（`01:00:22`）：*“LP-FT means that you first do linear... linear probe and then fine-tuning.”*
- **`[01:01:51–01:02:13]` + `main_notes.pdf` p. 194（镜 44 · `s44_why_lp_ft_preserves_ood`）**：解释先对齐 $w_0$ 如何显著减小第二阶段表征漂移、保护分布外（OOD）泛化能力。原话（`01:02:02`）：*“the change of the representation after the LP step is smaller compared when you just use the random weights.”*
- **`[01:02:26–01:04:15]` + `main_notes.pdf` p. 194（镜 45 · `s45_why_change_billions_overkill`）**：切入通用适配策略 LoRA：底座极其强大、下游数据很少，改动数十亿参数属杀鸡用牛刀且易过拟合。原话（`01:03:50`）：*“it's questionable why you have to change so many billions of parameters to do your task.”*
- **`[01:04:15–01:04:43]`（镜 46 · `s46_choosing_subset_vs_low_rank`）**：阐明为何难以手选参数子集，转而允许全矩阵元素变动但将更新自由度约束为低秩。原话（`01:04:38`）：*“even though I change all the parameters, but I restrict the degree of freedom in my change.”*
- **`[01:04:43–01:05:11]` + `main_notes.pdf` pp. 194–195 Eqs. (15.6)–(15.7)（镜 47 · `s47_lora_matrix_factorization`）**：建立 LoRA 矩阵分解 $\Delta W = BA$ 与缩放前向式 $h = W_0 x + \frac{\alpha}{r}BAx$（Hu et al. 2022）。
- **`[01:05:11–01:05:48]` + `main_notes.pdf` pp. 194–195 Eq. (15.8)（镜 48 · `s48_lora_parameter_count_50x`）**：对比 $d_{\mathrm{out}} d_{\mathrm{in}}$ 与 $r(d_{\mathrm{out}}+d_{\mathrm{in}})$，演示课堂算例 $d = 1000, r = 10$ 下 `1,000,000` 压缩至 `20,000`（`50×`）。原话（`01:05:24`）：*“maybe d is like a 1,000 and r is only 10, then 2dr is much smaller than d squared.”*
- **`[01:06:20–01:07:36]` + `main_notes.pdf` p. 195（镜 49 · `s49_lora_zero_init_full_rank`）**：澄清三项细节：一侧置零初始化（$B = 0$）保证起点与 $W_0$ 一致；最终权重矩阵 $W_0 + \frac{\alpha}{r}BA$ 保持满秩；回应学生提问确认 $A\ne B$ 无对称偏置、仅低秩偏置。原话（`01:07:34`）：*“Yeah, but low-rank is a bias.”*
- **`[01:07:42–01:08:12]`（镜 50 · `s50_lora_compute_myth_question` · 提问镜 #4）**：马腾宇灵魂发问：可训参数缩减 50 倍后，LoRA 真的大幅节省训练算力和显存吗？原话（`01:08:00`）：*“So do you save the compute? Is it faster to optimize this?”*

---

## Act 6 · Systems Truth of LoRA, Multi-Tenant Serving & Synthesis (s51–s60)

- **`[01:08:12–01:09:55]` + `main_notes.pdf` p. 195（镜 51 · `s51_lora_forward_backward_compute`）**：打破算力迷思：前向必算 $W_0 x$、反向必乘 $W_0^\top$ 传激活梯度，仅权重梯度分支微缩，总算力几乎不省。原话（`01:09:31`）：*“For the derivative with respect to activations, you don't save anything at all.”*
- **`[01:09:55–01:11:29]` + `main_notes.pdf` p. 195（镜 52 · `s52_optimizer_states_and_activations`）**：结合课堂学生补充的 Adam 动量显存（约 `6–12×` 权重倍数），逐项盘点常驻 $W_0$、反向激活与可省下的 $W_0$ 梯度及优化器状态。原话（`01:10:56`）：*“typically, the gradient and the momentum actually cost much more than the number of parameters.”*
- **`[01:11:29–01:13:41]` + `main_notes.pdf` p. 195（镜 53 · `s53_fsdp_sharding_and_edge_case`）**：阐明多卡 FSDP 已将梯度与动量分片，故大规模单任务省显存并非天壤之别；但在资源极紧时省下 `10%` 即可由 2 卡降至 1 卡。原话（`01:13:32`）：*“if you save even 10%, you actually can use one GPU as opposed to two GPUs.”*
- **`main_notes.pdf` Ch. 15.2 pp. 194–195 Eqs. (15.6)–(15.8)（镜 54 · `s54_lora_architecture_and_scaling_plate` · 档案棉纸卡 #3）**：凝练 LoRA 完整数学规格（$\Delta W = BA$、$h = W_0 x + \frac{\alpha}{r}BAx$、$r(d_{\mathrm{out}}+d_{\mathrm{in}})$、$B=0$ 初始化及超参 $r,\alpha$ 分工）。
- **`[01:13:41–01:14:45]` + `main_notes.pdf` p. 195（镜 55 · `s55_multi_tenant_serving_killer_app`）**：揭晓 LoRA 成为 OpenAI / Gemini 商用微调 API 标配的头号杀手锏：多租户共享唯一底座 $W_0$，每位用户仅存轻量 $(A_k, B_k)$。原话（`01:14:01`）：*“if you look at the fine-tuning services, GPT and the Gemini offers, they only offer you fine-tune for LORA.”*
- **`[01:14:45–01:15:10]` + `main_notes.pdf` p. 195（镜 56 · `s56_thousand_users_memory_math`）**：多租户千人显存账与 GPU 利用率收益（按严谨算术 `10M × 1,000 = 10B` 勘正课堂口算笔误，详见 `sources.md`）。
- **`[01:15:10–01:15:47]` + `main_notes.pdf` p. 195（镜 57 · `s57_fast_adapter_swapping_and_training`）**：GPU 预加载瞬时切换、CPU 极速流式载入适配器，以及多租户并发训练共享底座算力。原话（`01:15:14`）：*“you can actually swap between them very fast... loading a small matrix or low-rank matrix is much faster than loading the full matrix.”*
- **`main_notes.pdf` Ch. 15.2 p. 195（镜 58 · `s58_lora_expressivity_tradeoff`）**：落笔 LoRA 表达力权衡：近分布适配极佳，大分布偏移或高容量需求仍宜全量微调。
- **`main_notes.pdf` Ch. 15.1 p. 193 Figure 15.1（镜 59 · `s59_four_adaptation_methods_atlas`）**：复现 Figure 15.1，横向总览 Linear Probing、Full Finetuning、LP-FT 与 LoRA 四种适配路径。
- **`[00:52:49–00:53:00]` + `main_notes.pdf` Ch. 16 p. 196（镜 60 · `s60_bridge_to_representation_pretraining`）**：全景回扣并衔接课堂学生悬而未决的追问——如何设计预训练目标 $\ell_{\mathrm{pre}}$ 学习优质表征 $\phi_{\hat{\theta}}$，引出下一讲监督预训练与对比学习。
