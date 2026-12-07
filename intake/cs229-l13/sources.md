# 资料来源与事实核对 · CS229 L13（Diffusion Models II & Foundation Models — Continuous-Time Reverse Diffusion, Linear Probe, Finetuning & LoRA）

## 一手课堂原录与官方课程笔记

- **一手视频原录**：Tengyu Ma（马腾宇），[Stanford CS229: Machine Learning · Spring 2026 · Lecture 12: Diffusion Models II & Foundation Models Overview](https://www.youtube.com/watch?v=_kREM2UAiJ8)，总时长约 `01:15:50`。官方人工英文字稿 `local/transcripts/cs229-spring2026/cs229-l12-spr26.en.txt`（2,390 行，`[00:00:05]`–`[01:15:47]`；人工精校 CC 字幕源）。
  - *注（讲次映射）*：在本系列规划中，Spring 2026 Lecture 12 对应全季第 13 讲（`cs229-l13`）。
- **一手官方课程笔记**：Tengyu Ma & Andrew Ng，[Stanford CS229 Lecture Notes (`main_notes.pdf`, Spring 2026)](https://cs229.stanford.edu/main_notes.pdf)（本地存档 `local/sources/cs229/main_notes.pdf`，278 PDF 页；纯文本 `local/sources/cs229/main_notes.txt`，15,902 行）。本讲严格锚定以下章节、定理与公式：
  - **Ch. 14.1–14.2 Forward & Reverse Diffusion（回顾锚点）**：印刷 pp. 181–184，Eqs. (14.1)–(14.13)（前向高斯马尔可夫链、$\alpha_t = 1 - \beta_t$、$\bar{\alpha}_t = \prod_{s=1}^t \alpha_s$、闭式展开 $x_t = \sqrt{\bar{\alpha}_t} x_0 + \sqrt{1 - \bar{\alpha}_t}\hat{\epsilon}_t$、逆向高斯参数化 $p_\theta(x_{t-1}\mid x_t) = \mathcal{N}(\mu_\theta(x_t, t), \sigma_t^2 I)$）；
  - **Ch. 14.3 Training diffusion models by maximizing the ELBO**：印刷 pp. 184–188，Eqs. (14.14)–(14.29)（ELBO 拆分 $L_T, L_{t-1}, L_0$、条件高斯后验 $q(x_{t-1}\mid x_t, x_0) = \mathcal{N}(\tilde{\mu}_t(x_t, x_0), \tilde{\beta}_t I)$、等方差 KL 化为均值平方差、消去 $x_0$ 重参数化为噪声预测 $\epsilon_\theta(x_t, t)$、边界项 $L_0$ 统一、丢弃权重系数后的五步训练算法与逆时采样算法）；
  - **Ch. 14.4 Continuous-time view of reverse diffusion**：印刷 pp. 188–190，**Theorem 14.4.1** 与 Eqs. (14.30)–(14.40)（前向 SDE $dX_t = f(X_t, t)\,dt + g(t)\,dW_t$、维纳过程 $W_t$、逆时变量 $Y_\tau = X_{T-\tau}$、Anderson 1982 逆时扩散定理及原时逆向等价形式 Eq. 14.33、一维 $g\equiv 1$ 贝叶斯法则 + $\sqrt{h}$ 局部泰勒展开 + 配方法推导 Eq. 14.40）；
  - **Ch. 15 Foundation models overview**：印刷 pp. 191–195，**Figure 15.1** 与 Eqs. (15.1)–(15.8)（预训练与适配两阶段、Eq. 15.1 通用预训练损失 $L_{\mathrm{pre}}(\theta)$、Few-shot `5–10` 与 Zero-shot `n_{\mathrm{task}} = 0`）；
  - **Ch. 15.1 Linear Probe and Finetuning with Representation Learning**：印刷 pp. 192–194，Eqs. (15.2)–(15.5)（表征 $\phi_{\hat{\theta}}(x) \in \mathbb{R}^m$、线性探测 Eq. 15.2、全量微调 Eqs. 15.3–15.5、继续预训练与两阶段 LP-FT）；
  - **Ch. 15.2 Low-rank adaptation (LoRA)**：印刷 pp. 194–195，Eqs. (15.6)–(15.8)（$\Delta W = BA$、$h = W_0 x + \frac{\alpha}{r}BAx$、参数量 $r(d_{\mathrm{out}} + d_{\mathrm{in}})$、$B=0$ 初始化、最终矩阵保持满秩、算力与显存真相、多租户推理/训练共享 $W_0$ 与表达力权衡）；
  - **Ch. 16 Representation Learning（结尾衔接预告）**：印刷 p. 196（16.1 Supervised pretraining 与 16.2 Contrastive learning）。
- **逐镜定位对应**：全部 60 镜逐一映射至 [transcript.md](transcript.md) 与 [storyboard.md](storyboard.md)。

---

## 经典学术文献出处（全数核对自 `main_notes.pdf` 参考文献 pp. 269–274）

- **逆时随机微分方程与扩散模型**：
  - Brian D. O. Anderson (1982), *Reverse-time diffusion equation models*, Stochastic Processes and their Applications, 12(3):313–326（Ch. 14.4 Theorem 14.4.1 理论根基）。
  - Jonathan Ho, Ajay Jain & Pieter Abbeel (2020), *Denoising diffusion probabilistic models*, NeurIPS 33:6840–6851（Ch. 14.3 噪声预测重参数化与离散观测注释）。
  - Alex Nichol & Prafulla Dhariwal (2021), *Improved denoising diffusion probabilistic models*, ICML 2021, pp. 8162–8171（Ch. 14.2 可学习逆向方差注释）。
- **基础模型范式与预训练里程碑**：
  - Jacob Devlin, Ming-Wei Chang, Kenton Lee & Kristina Toutanova (2019), *BERT: Pre-training of deep bidirectional transformers for language understanding*, ACL 2019, pp. 4171–4186（Ch. 15 引言）。
  - Tom Brown, Benjamin Mann, Nick Ryder et al. (2020), *Language models are few-shot learners*, NeurIPS 33:1877–1901（GPT-3；课堂 `00:37:12`、`00:42:15`、`00:44:21` 与 Ch. 15 引言）。
  - Rishi Bommasani, ..., Tengyu Ma, ..., Percy Liang (2021), *On the opportunities and risks of foundation models*, arXiv:2108.07258（课堂 `00:37:59–00:38:37` 斯坦福团队命名「Foundation Models」出处）。
  - Diederik P. Kingma & Jimmy Ba (2014), *Adam: A method for stochastic optimization*, arXiv:1412.6980（Ch. 15 Eq. 15.1 优化器与课堂 `01:10:22` Adam 动量显存分析）。
- **适配理论与参数高效微调**：
  - Ananya Kumar, Aditi Raghunathan, Robbie Jones, Tengyu Ma & Percy Liang (2022), *Fine-tuning can distort pretrained features and underperform out-of-distribution*, arXiv:2202.10054（Ch. 15.1 LP-FT 缓解特征畸变与 OOD 提升）。
  - Edward J. Hu, Yelong Shen, Phillip Wallis, Zeyuan Allen-Zhu, Yuanzhi Li, Shean Wang, Lu Wang & Weizhu Chen (2022), *LoRA: Low-rank adaptation of large language models*, ICLR 2022（Ch. 15.2 LoRA 原始论文）。

---

## 逐幕关键数值、符号与课堂口误勘误核对表

### Act 1 · 完成扩散 ELBO 与噪声预测（镜 01–10；原录 `00:00:05–00:26:52` + `main_notes.pdf` pp. 182–187）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的精确记号与数值 |
|---|---|---|
| `00:00:05–00:02:11` | 课程路线图 | 先收尾扩散模型，随后 **4–5 讲** 基础模型 / 自回归 LLM / RL 基础与后训练 RL（含机器人案例）及 **1 讲** GPU 规模化系统客座讲座。 |
| `00:04:03–00:08:18`；pp. 184–185 Eqs. (14.15)–(14.17) | ELBO 三项拆分 | $L_T = \mathrm{KL}(q(x_T\mid x_0)\,\|\,p_\theta(x_T)) \to 0$（独立于 $\theta$）；主项 $\sum_{t=2}^T L_{t-1}$；边界重建项 $L_0 = -\mathbb{E}[\log p_\theta(x_0\mid x_1)]$（课堂口述按部分文献惯例亦称 $L_1$，成片按官方笔记统一作 $L_0$）。 |
| `00:20:23–00:22:31`；p. 185 Eqs. (14.18)–(14.19) | 条件高斯后验 | 给定 $x_0$ 时 $(x_{t-1}, x_t)$ 联合高斯；$\tilde{\beta}_t = \frac{1-\bar{\alpha}_{t-1}}{1-\bar{\alpha}_t}\beta_t$，$\tilde{\mu}_t(x_t, x_0)$ 为 $x_0$ 与 $x_t$ 的线性组合；取 $\sigma_t^2 = \tilde{\beta}_t$ 使等方差 KL 化为 $\frac{1}{2\tilde{\beta}_t}\|\tilde{\mu}_t - \mu_\theta\|_2^2$。 |
| `00:23:12–00:26:42`；pp. 186–187 Eqs. (14.22)–(14.26) | 噪声重参数化与 $L_0$ 统一 | $\tilde{\mu}_t = \frac{1}{\sqrt{\alpha_t}}(x_t - \frac{\beta_t}{\sqrt{1-\bar{\alpha}_t}}\hat{\epsilon}_t)$，令 $\mu_\theta$ 硬编码已知项并由 $\epsilon_\theta(x_t, t)$ 预测 $\hat{\epsilon}_t$；$L_0$ 在定义 $\tilde{\mu}_1(x_1, x_0)=x_0$ 后与 $t\ge 2$ 共享相同加权噪声预测形式。 |

### Act 2 · 训练采样循环与千步直觉（镜 11–20；原录 `00:26:52–00:36:50` + `main_notes.pdf` pp. 187–188）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的精确记号与数值 |
|---|---|---|
| `00:26:58–00:29:18`；pp. 187–188 Eqs. (14.27)–(14.28) | 五步训练循环 | 采样 $x_0$、$t \sim \mathrm{Unif}\{1,\dots,T\}$、$\epsilon \sim \mathcal{N}(0,I)$；构造 $x_t = \sqrt{\bar{\alpha}_t}x_0 + \sqrt{1-\bar{\alpha}_t}\epsilon$；对 $L_t(\theta) = \|\epsilon - \epsilon_\theta(x_t, t)\|_2^2$ 做梯度更新。 |
| `00:29:34–00:32:01`；p. 188 Eq. (14.29) | 逆时采样循环 | 采样 $x_T \sim \mathcal{N}(0, I)$；对 $t = T, \dots, 1$ 计算 $\epsilon_\theta \to \mu_\theta$，采样 $x_{t-1} = \mu_\theta(x_t, t) + \sigma_t \xi$（$\sigma_t = \sqrt{\tilde{\beta}_t}$，末步 $t=1$ 置 $\xi = 0$）。 |
| `00:32:17–00:34:02` | 扩散为何有效 | 固定已知前向加噪避免双边协同优化；拉长时间线至 $T = 1000$ 使每步局部去噪由粗轮廓到精细细节渐进易学。 |
| `00:34:27–00:36:48` | 课堂答疑 · 模块栈 | 区分数据/架构/损失与通用底层（自动微分反传 + SGD/Adam 通用优化器）。 |

### Act 3 · 连续时间逆向扩散与 Anderson 定理（镜 21–30；`main_notes.pdf` Ch. 14.4 pp. 188–190）

| 笔记页码 / 公式编号 | 核对对象 | 定稿采用的精确记号与数值 |
|---|---|---|
| p. 188 Eq. (14.30) | 前向 SDE | $dX_t = f(X_t, t)\,dt + g(t)\,dW_t$（$0 \le t \le T$），$W_t$ 为维纳过程 / 标准布朗运动；漂移对应 $(\sqrt{\alpha_t}-1)x_{t-1}$，噪声方差 $g(t)^2 dt$ 对应 $\beta_t$。 |
| pp. 188–189 Eq. (14.31)–(14.33), **Theorem 14.4.1** | Anderson (1982) 逆时定理 | $Y_\tau = X_{T-\tau}$ 满足 $dY_\tau = [-f(Y_\tau, T-\tau) + g(T-\tau)^2 \nabla_x \log p_{T-\tau}(Y_\tau)]\,d\tau + g(T-\tau)\,d\bar{W}_\tau$；脚注 Eq. (14.33) 给出原时逆向等价形式 $t: T \to 0$。 |
| pp. 189–190 Eqs. (14.34)–(14.40) | 一维非正式推导 | 取 $g \equiv 1$、小步长 $h$；由贝叶斯法则 Eq. (14.36)、$u = z - y = O(\sqrt{h})$ 一阶泰勒展开 Eq. (14.37) 及配方 Eqs. (14.38)–(14.39)，得局部高斯 $Y_{\tau+h}\mid (Y_\tau = y) \approx \mathcal{N}(y + h[-f(y, T-\tau) + \partial_x \log p_{T-\tau}(y)], h)$（Eq. 14.40），严格解释了为何逆向核局部为高斯。 |

### Act 4 · 基础模型范式、线性探测与微调地形（镜 31–40；原录 `00:36:51–00:57:45` + `main_notes.pdf` pp. 191–194）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的精确记号与数值 |
|---|---|---|
| `00:37:12–00:38:42`；p. 191 | 斯坦福起源与命名 | **2020 年夏** GPT-3 发布后 SAIL 教授聚在一室测试单框 OpenAI Playground（字幕 `00:37:15` 误作 `sale` → 实指 **SAIL**, Stanford AI Lab）；**Percy Liang** 领衔 2021 综述（Bommasani et al. 2021），由「emergent paradigm」确立为「the new paradigm」。 |
| `00:39:43–00:46:51`；pp. 191–192 Eq. (15.1) | 两阶段与数据规模 | 预训练用海量多样无标签网文（含 HTML 标签、甚至 100 个连续 `\n`），最小化 $L_{\mathrm{pre}}(\theta) = \frac{1}{n}\sum \ell_{\mathrm{pre}}(x^{(i)}, \theta)$ 得 $\hat{\theta}$；适配面向 `100+` 乃至无限任务，Few-shot 为 `5–10` 条样本（如情感分类），Zero-shot 为 $n_{\mathrm{task}} = 0$。 |
| `00:48:03–00:54:43`；pp. 192–193 Eq. (15.2) | 表征学习与线性探测 | 固定架构 $\phi_\theta: x \mapsto \mathbb{R}^m$，冻结 $\hat{\theta}$ 仅训线性头 $w \in \mathbb{R}^m$ 预测 $w^\top \phi_{\hat{\theta}}(x)$；仍广泛用于医学影像及 LLM 机制可解释性；2026 年前沿趋向多模态 / Omni 模型。 |
| `00:54:49–00:57:45`；pp. 193–194 Eqs. (15.3)–(15.5) | 全量微调与百万极小值 | 与从头训练共享完全相同的下游损失却有悬殊测试精度，证明过参数化损失地形含数百万个零训练误差全局极小值，预训练初始化 $\hat{\theta}$ 落入高泛化盆地；兼及继续预训练（continued pretraining）。 |

### Act 5 · 特征畸变、LP-FT 与 LoRA 公式（镜 41–50；原录 `00:59:43–01:07:42` + `main_notes.pdf` pp. 193–195）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的精确记号与数值 |
|---|---|---|
| `00:59:43–01:02:13`；p. 194 | LP-FT（Kumar et al. 2022） | Stage 1 冻结 $\hat{\theta}$ 线性探测得对齐头 $w_0$；Stage 2 以 $(w_0, \hat{\theta})$ 初始化联合微调，避免随机头初始梯度冲击造成的特征畸变（feature distortion），提升 OOD 表现。 |
| `01:02:37–01:07:36`；pp. 194–195 Eqs. (15.6)–(15.8) | LoRA 公式与记号统一 | 课堂白板随手写作 $W_0 + AB$（$A=0$）；官方笔记严格定稿为 $\Delta W = BA$（$B \in \mathbb{R}^{d_{\mathrm{out}}\times r}, A \in \mathbb{R}^{r \times d_{\mathrm{in}}}, B=0$）、$h = W_0 x + \frac{\alpha}{r}BAx$，成片与官方笔记保持完全一致。参数量由 $d_{\mathrm{out}} d_{\mathrm{in}}$ 降至 $r(d_{\mathrm{out}} + d_{\mathrm{in}})$；课堂算例 $d = 1000, r = 10$：`1,000,000` 降至 `20,000`（`50×` 压缩）；最终权重矩阵保持满秩；$A \ne B$ 故仅引入低秩偏置而非对称偏置。 |

### Act 6 · LoRA 系统真相、多租户服务与综合图谱（镜 51–60；原录 `01:07:42–01:15:47` + `main_notes.pdf` pp. 194–196）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的精确记号与数值 |
|---|---|---|
| `01:07:58–01:09:55`；p. 195 | 算力真相 | 前向仍需执行 $W_0 x$，反向仍需乘 $W_0^\top$ 计算激活梯度（仅权重梯度分支微缩），训练总算力几乎不降。 |
| `01:09:55–01:13:41`；p. 195 | 显存与 FSDP | 仍需常驻冻结 $W_0$ 与反向传播激活；仅省去 $W_0$ 的梯度与 Adam 优化器状态（约 `6–12×` 权重倍数），而在多卡 FSDP 下优化器状态本已分片；但在极紧硬件预算下，节省 `10%` 峰值显存即可由 `2` 卡压缩至 `1` 卡。 |
| `01:13:41–01:15:47`；p. 195 | 多租户服务与口算勘误 | OpenAI / Gemini 商用微调 API 默认 LoRA 的核心原因：所有租户共享唯一冻结 $W_0$，仅保存各自 $(A_k, B_k)$ 实现 GPU 预载或 CPU 极速切换与多租户并发训练。*课堂口算勘误*：原录 `01:14:45–01:14:53` 口述“单用户 100M × 1,000 用户 = 10B”存在 10 倍心算笔误（实为 `10M × 1,000 = 10B`）；成片采用严格自洽的 `10M × 1,000 = 10B` 表述。 |
| p. 193 Fig. 15.1、p. 195、p. 196 | 表达力权衡与下讲衔接 | 大分布偏移或高容量需求仍宜全量微调；以 Figure 15.1 汇总四法并自然衔接 Ch. 16 监督预训练与对比学习。 |

---

## 素材与许可声明

课堂视频、官方人工英文字稿与 Spring 2026 官方 PDF 课程笔记版权归斯坦福大学及原作者（Tengyu Ma、Andrew Ng 等）所有。全片全部几何动画、3D 数学曲面、矩阵分解图谱与架构舞台均以原生代码绘制（Remotion Canvas 2D / True 3B1B v4），不打包任何课堂录像片段、原声音轨或整页 PDF 截图。全片共设 **3 处** 300gsm 档案棉纸推导卡（`g.paper`）——**镜 08**（Act 1）、**镜 27**（Act 3）与 **镜 54**（Act 6），间距约 `14` 与 `19.5` 分钟（均远超 `5` 分钟），卡内纯英文与数学公式（零汉字），右下角规范署名出处。
