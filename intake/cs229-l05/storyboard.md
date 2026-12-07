# 分镜 · Stanford CS229 L05（生成学习算法：高斯判别分析 GDA 与朴素贝叶斯 · Refined 3B1B Cinema v3）

> **体量与风格**：6 幕 · 60 镜 · 60 fps · 目标成片约 34 分钟（`standard` 28–42 min）· 中文教授原声 `gemini:Algieba`（Vertex `gemini-3.8-flash-tts` + 规范化 `speechMetadata.style`，约 300–350 字/分钟自然授课语速）+ 解耦外挂双语字幕（`subtitle_mode: "external"`，`--no-subtitles` 无硬字幕母片）+ 克制中英/数学双语锚点（`on_screen_terms: "bilingual"`）。100% 忠实于 Stanford CS229 Autumn 2018 Lecture 5 原录（`01:18:52`，`nt63k3bfXS0`）与 `main_notes.pdf` Ch. 4（pp. 35–48）。
>
> **Refined 3B1B Cinema v3 视觉宪章（12 条 Hard Bans 零容忍 + 饱满 3D 数学舞台）**：
> - **纯黑丝绒画布 + 55%–70% 呼吸负空间**：除 3 处间距远超 5 分钟的 `#F2F1EC` 学术文献暖纸切面（仅限镜 `#05`、`#27`、`#52`，间距分别为 22 镜 ≈ 12 分钟与 25 镜 ≈ 14 分钟）外，全程严守 `#000000` 纯黑底色；**严禁**左上角 PPT 顶栏标题、严禁 `ACT`/`FIG`/`Stage`/`Step` 药丸角标、严禁顶部闪烁横幅、严禁 `g.glass()` 毛玻璃卡片、严禁灰线占位框、严禁画面或口播出现 `"Act N"`、`"第 X 幕"` 或 `"Next:"` 报幕路标。
> - **统一语义色板（16+1 锁死 `palette.ts`）**：青 `P.cyan`（正类 $y=1$：恶性肿瘤 / 大象 / 垃圾邮件、均值 $\mu_1$、输入特征 $x$）、珊瑚 `P.coral`（负类 $y=0$：良性肿瘤 / 狗 / 正常邮件、均值 $\mu_0$、`0/0` 坍塌警示与模型失配风险）、金 `P.gold`（先验 $\phi$、协方差矩阵 $\Sigma$、决策超平面与 3 秒提问倒计时圆弧）、绿 `P.green`（后验概率 $p(y=1|x)$、涌现的逻辑 Sigmoid 悬崖、拉普拉斯平滑抬升与稳健性）、紫 `P.purple`（贝叶斯分母 $p(x)$、联合似然、指数族分布群与词表维度 $|V|$）。
> - **四大 3D 数学核心装置（`src/cinema3d.ts`）**：(1) 镜 `#13`–`#19` 的三维多元高斯山丘（$\Sigma = I \to 0.6I \to 2I$ 体积守恒、正/负非对角项挤压倾斜、特征向量主轴与 $\mu$ 平移）；(2) 镜 `#21`、`#28`–`#35` 的**双峰三维高斯钟形交切出直线边界并拔起绿色逻辑 Sigmoid 悬崖**（并对照独立 $\Sigma_0 \neq \Sigma_1$ 二次曲面）；(3) 镜 `#36`–`#39` 的单向蕴含指数族漏斗与样本量效率—鲁棒性三维地形；(4) 镜 `#50`–`#54` 的高维连乘 `0/0` 骤塌与**拉普拉斯平滑托举零地板**三维概率柱阵列。
> - **统一 `g.tex` 与安全净空铁律**：每条连续数学公式必须合并为单个 `g.tex()` 并用 `\textcolor{...}` 分色联动，严禁横向拆散硬拼、严禁 `g.tex()` 内嵌汉字、严禁给 `write:` 设非零静止底值；同位公式替换严格相位互斥（旧式完全淡出至 `a=0` 后新式再入）；所有元素与标注严守 `x ∈ [40, 1880]`、`y ≤ 890`，`y = 890..1080` 绝对留空给外挂字幕；仅 3 个提问镜（`#16`、`#34`、`#50`）在口播结束后定格并挂载 `180f / 3.0s` `#FFD43B` 倒计时圆弧于 `(960, 843)`。

---

## 第一部分 · 判别式 vs 生成式：直觉翻转与贝叶斯推断（镜 01–10）

> 原录 `[00:00:03–00:09:30]`、`[00:24:07–00:25:32]`、`[00:34:34–00:36:35]` · `main_notes.txt` Ch. 4 pp. 35–36。镜 `#05` 为全片第 1 处 `#F2F1EC` 暖纸切面（`Ma & Ng, CS229 Notes Ch. 4, pp. 35–36`）。本部分无提问镜。

1. **`l05_01_generative_opening`**（`prose`）
   - **视觉舞台**：纯黑丝绒画布中央浮现一条纤细发光金色分水岭，左侧柔和点亮判别式家族微缩剪影（斜线、Sigmoid 曲线与决策边界），右侧展开生成式世界微缩双影（双峰三维高斯轮廓与垃圾邮件词元矩阵），两条 `g.bezier` 光丝从中心分流，零顶栏、零药丸。
   - **双语锚点**：判别式 · Discriminative | 生成式 · Generative | 两大分支 · GDA & Naive Bayes

2. **`l05_02_discriminative_boundary_search`**（`prose`）
   - **视觉舞台**：二维特征平面（肿瘤大小 vs 细胞粘附度）散落青色恶性样本（`×`）与珊瑚良性样本（`○`）；一条初始随机偏斜的金色决策直线在梯度下降微光脉冲推动下平滑旋转平移，逐步切入两类点云之间并稳稳分开正负区域。
   - **双语锚点**：恶性肿瘤 · Malignant (y = 1) | 良性肿瘤 · Benign (y = 0) | 决策边界 · Decision Boundary

3. **`l05_03_generative_two_analogies`**（`reveal`）
   - **视觉舞台**：撤去中间切割直线，画面左右同步呈现双类独立建模：上方青色恶性点群外温柔浮起发光椭圆等高环、下方珊瑚良性点群外浮起各自等高环（侧旁以极简几何轮廓微缩呼应教材大象 $y=1$ 与狗 $y=0$ 双特征分布）；随后一枚金色新测试点落入平面，两条光束分别量测到两座模型的匹配度并点亮更近一侧。
   - **双语锚点**：逐类建模 · Model Each Class | 肿瘤与动物对照 · Tumors / Elephants & Dogs | 测试匹配 · Match Closest Model

4. **`l05_04_formalizing_pxy_and_prior`**（`prose`）
   - **视觉舞台**：左右无框对照排版：左侧单个 `g.tex` 写 `\textcolor{green}{p(y \mid x)}` 与 `x \mapsto y`（下方微缩直箭头穿透输入空间到 `{0, 1}`）；右侧并列点亮两个发光核心项 `\textcolor{cyan}{p(x \mid y)}`（类条件特征分布）与 `\textcolor{gold}{p(y)}`（类先验比例条 `g.gradRect`，呈现未体检前的先验赔率）。
   - **双语锚点**：类条件分布 · Class-Conditional p(x|y) | 类先验 · Class Prior p(y) | 范式分叉 · Paradigm Shift

5. **`l05_05_bayes_rule_framework`**（`reveal` · **暖纸切面 #1**）
   - **视觉舞台**：平滑切入 `#F2F1EC` 暖纸文献切面（`1px #C8C6BE` 细框，宽 84%，底止 `y=860`，右下角署 `Ma & Ng, CS229 Notes Ch. 4, pp. 35–36`）：居中优雅排版贝叶斯反推公式 `p(y=1 \mid x) = \frac{p(x \mid y=1)p(y=1)}{p(x)}` 与全概率展开 `p(x) = p(x \mid y=1)p(y=1) + p(x \mid y=0)p(y=0)`，并用青色与金色细边框标出已学得的两大构件如何逐一填入分子分母。
   - **双语锚点**：贝叶斯定理 · Bayes' Rule | 全概率分母 · Total Probability p(x) | 后验推断 · Posterior Inference

6. **`l05_06_joint_vs_conditional_likelihood`**（`reveal`）
   - **视觉舞台**：回归纯黑画布，上下分色对比两条极大似然目标函数（各自单个 `g.tex` 书写）：上方暗绿高亮判别式条件似然 `\prod_{i=1}^m p(y^{(i)} \mid x^{(i)}; \theta)`，下方耀眼紫青高亮生成式联合似然 `\prod_{i=1}^m p(x^{(i)}, y^{(i)}) = \prod_{i=1}^m p(x^{(i)} \mid y^{(i)})p(y^{(i)})`，一条柔和弧线指出生成式同时解释特征 $x$ 与标签 $y$ 的联合生成过程。
   - **双语锚点**：条件似然 · Conditional Likelihood | 联合似然 · Joint Likelihood p(x, y) | 训练目标 · Objective Split

7. **`l05_07_argmin_argmax_notation`**（`prose`）
   - **视觉舞台**：洁净坐标平面绘出金色开口向上的抛物线 `f(z) = (z - 5)^2`，底部顶点 `(5, 0)` 亮起柔和辉光：一条水平虚线指向纵轴 `0` 标明 `\min_z (z-5)^2 = 0`（最低高度），一条垂直虚线落向横轴 `5` 标明 `\arg\min_z (z-5)^2 = 5`（达成最低点的自变量位置）。
   - **双语锚点**：极值高度 · min = 0 | 极值位置 · argmin = 5 | 类别决策 · argmax over y

8. **`l05_08_dropping_denominator_px`**（`reveal`）
   - **视觉舞台**：上方单个 `g.tex` 逐步变形 `\arg\max_y p(y \mid x) = \arg\max_y \frac{p(x \mid y)p(y)}{\textcolor{purple}{p(x)}} = \arg\max_y p(x \mid y)p(y)`；下方两组 `g.gradRect` 比例柱同步除以同一个正标量 `p(x)`，两根柱子等比缩放但高低次序纹丝不动，并清晰标注“仅判类可省分母，要校准概率须归一”。
   - **双语锚点**：正缩放常数 · Positive Constant p(x) | 排序不变 · Order Preserved | 校准概率 · Calibrated Probability

9. **`l05_09_continuous_vs_discrete_roadmap`**（`prose`）
   - **视觉舞台**：左区展示连续实值特征向量 `x ∈ ℝⁿ`（微缩肿瘤尺寸游标与平滑高斯轮廓）指向青色 **GDA**；右区展示离散二值词向量 `x ∈ {0, 1}ⁿ`（微缩邮件词元与垃圾邮件开关脉冲）指向金色 **Naive Bayes**，两条 `g.zoomRibbon` 流带对称展开。
   - **双语锚点**：连续特征 · Continuous x ∈ ℝⁿ (GDA) | 离散特征 · Discrete Text (Naive Bayes)

10. **`l05_10_dropping_intercept_x0`**（`prose`）
    - **视觉舞台**：一枚微缩特征向量 `[x_0 = 1, x_1, x_2, \dots, x_n]^T` 浮于黑板中央，顶部冗余项 `x_0 = 1` 轻轻淡出消融，向量干净收缩为 `x = [x_1, \dots, x_n]^T \in \mathbb{R}^n`；右侧柔和升起一团三维高斯轮廓虚影，衔接多元高斯几何。
    - **双语锚点**：省略截距项 · Drop x₀ = 1 | 特征空间 · x ∈ ℝⁿ | 高斯假设 · p(x|y) ~ Gaussian

---

## 第二部分 · 多元高斯分布与协方差几何（镜 11–20）

> 原录 `[00:09:31–00:18:15]` · `main_notes.txt` §4.1.1 pp. 36–39。镜 `#13`–`#19` 为全片标志性 **`cinema3d.ts` 核心 3D 舞台 #1**（三维多元高斯山丘与等高椭圆实时交互演变）；镜 `#16` 为全片第 1 个提问镜（`(960, 843)` 留空给 `3.0s` 倒计时圆弧）。本部分无暖纸切面。

11. **`l05_11_multivariate_gaussian_def`**（`prose`）
    - **视觉舞台**：左侧一维青色高斯钟形曲线沿纵轴旋转 360° 扫掠成二维基底上的半透明三维钟形山丘；右侧单个 `g.tex` 书写 `z \sim \mathcal{N}(\textcolor{cyan}{\mu}, \textcolor{gold}{\Sigma})`，同步标明维度 `\mu \in \mathbb{R}^n` 与对称半正定 `\Sigma \in \mathbb{R}^{n\times n}, \; \Sigma \succeq 0`。
    - **双语锚点**：多元高斯 · Multivariate Gaussian N(μ, Σ) | 均值向量 · Mean μ ∈ ℝⁿ | 协方差矩阵 · Covariance Σ ⪰ 0

12. **`l05_12_mean_and_covariance_matrix`**（`prose`）
    - **视觉舞台**：居中清晰展开两个核心定义式（单个 `g.tex` 分行对齐）：`\mathbb{E}[z] = \mu` 与 `\operatorname{Cov}(z) = \mathbb{E}[(z-\mathbb{E}[z])(z-\mathbb{E}[z])^T] = \mathbb{E}[zz^T] - (\mathbb{E}[z])(\mathbb{E}[z])^T = \Sigma`；下方微缩 2×2 矩阵热力格用 `g.gradRect` 展示对角方差与非对角协方差对称分布。
    - **双语锚点**：向量期望 · Expected Value E[z] = μ | 协方差定义 · Cov(z) = Σ | 展开恒等式 · Equivalent Form

13. **`l05_13_gaussian_pdf_anatomy`**（`reveal` · **`cinema3d.ts` 核心 3D 舞台 #1 启幕**）
    - **视觉舞台**：上方单个 `g.tex` 以优雅 `write: 0 -> 1` 书写完整密度公式 `p(x; \mu, \Sigma) = \frac{1}{(2\pi)^{n/2}\textcolor{gold}{|\Sigma|^{1/2}}}\exp\left(-\frac{1}{2}(x-\textcolor{cyan}{\mu})^T \textcolor{gold}{\Sigma^{-1}}(x-\textcolor{cyan}{\mu})\right)`；下方 `cinema3d.ts` 缓慢旋转一座标准正态三维半透明青金高斯山丘（$\mu=(0,0)^T, \Sigma=I$），底部网格标出 $z_1, z_2$ 轴与行列式归一化意义。
    - **双语锚点**：概率密度 · Density p(x; μ, Σ) | 行列式归一 · Determinant |Σ| | 标准正态 · Standard Normal N(0, I)

14. **`l05_14_scaling_covariance_volume`**（`number` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：承接上镜 3D 高斯山丘，左侧联动展示 2×2 矩阵参数并实时变形：从 `\Sigma = I` 平滑收缩为 `\Sigma = 0.6I`（山体急剧收窄并**拔高冲顶**，旁侧体积指示器稳稳锁定 `Volume = 1.00`），再平滑扩张为 `\Sigma = 2I`（山体铺展低平，总体积依旧恒为 `1.00`）。
    - **双语锚点**：收缩变高 · Σ = 0.6I (Taller) | 扩张变平 · Σ = 2I (Flatter) | 体积守恒 · Integrates to 1

15. **`l05_15_positive_off_diagonals`**（`prose` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：左半区 3D 山丘与右半区俯视二维等高线双联同步：矩阵非对角项从 `0` 平滑升至 `0.5` 再升至 `0.8`，三维山脊与右侧等高圆同步沿着 $45^\circ$ 直线 `z_1 = z_2` 压缩拉长成修长青金椭圆，展现强正相关。
    - **双语锚点**：非对角项 · Off-Diagonal 0 → 0.5 → 0.8 | 正相关 · Positive Correlation | 等高椭圆 · 45° Contour Ridge

16. **`l05_16_negative_offdiag_question`**（`question` · **提问镜 #1** · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：左区展示矩阵 `\Sigma = \begin{bmatrix} 1 & -0.5 \\ -0.5 & 1 \end{bmatrix}`（负号闪烁柔和金光），右区二维坐标平面留下标准圆虚影与两条待定斜轴虚线；所有图形止于 `y=775`，为 `(960, 843)` 留足净空，口播结束后定格并挂载 `180f / 3.0s` `#FFD43B` 倒计时圆弧。
    - **双语锚点**：负非对角项 · Negative −0.5 / −0.8 | 预测倾斜方向 · Predict Contour Tilt | 思考时间 · Pause & Think

17. **`l05_17_negative_correlation_contours`**（`reveal` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：倒计时落幕，三维山丘与右侧等高线果断反转，沿着 $135^\circ$ 直线 `z_1 = -z_2` 顺滑压扁（依次演示 `-0.5` 到 `-0.8`），两枚采样光点展示“$z_1$ 偏大时 $z_2$ 往往偏小”的负相关几何。
    - **双语锚点**：负相关 · Negative Correlation | 反向压缩 · 135° Axis (z₁ = −z₂) | 协方差方向 · Off-Diagonal Sign

18. **`l05_18_symmetry_and_eigenvectors`**（`prose` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：展示教材一般椭圆协方差 `\Sigma = \begin{bmatrix} 3 & 0.8 \\ 0.8 & 1 \end{bmatrix}`：矩阵右上与左下对称项 `0.8` 亮起金弧强调严格对称性；右侧倾斜椭圆内部射出两根正交发光矢量——长轴与短轴精确重合于 `\Sigma` 的**特征向量**（Eigenvectors），埋下后续 PCA 伏笔。
    - **双语锚点**：对称矩阵 · Symmetric Σᵀ = Σ | 椭圆主轴 · Principal Axes | 特征向量 · Eigenvectors of Σ

19. **`l05_19_shifting_mean_vector`**（`number` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：锁定 `\Sigma = I` 保持山丘形状完全不变，金色坐标箭头拖动中心点 `\mu` 从 `(0, 0)` 平滑滑移至 `(0, 1.5)`，再滑移至 `(-1.5, -1)`（底部坐标网格忠实跟拍），整座三维高斯峰随 `\mu` 刚性平移。
    - **双语锚点**：固定形状 · Fixed Σ = I | 刚性平移 · μ: (0, 0) → (0, 1.5) → (−1.5, −1) | 中心定位 · Center Control

20. **`l05_20_gaussian_ready_for_gda`**（`prose`）
    - **视觉舞台**：极简双参数控制环并排悬于纯黑中央：左侧 `\mu` 控位十字准星、右侧 `\Sigma` 控形椭圆旋钮，二者化作两束光带向右汇聚，准备为正负两类数据雕塑两座高斯钟形。
    - **双语锚点**：定位均值 · Position via μ | 塑形协方差 · Shape via Σ | 迈入模型 · Enter GDA

---

## 第三部分 · 高斯判别分析（GDA）模型与极大似然闭式解（镜 21–30）

> 原录 `[00:18:49–00:40:25]`、`[00:58:02–00:58:42]` · `main_notes.txt` §4.1.2 pp. 39–40。镜 `#27` 为全片第 2 处 `#F2F1EC` 暖纸切面（`Ma & Ng, CS229 Notes §4.1.2, p. 40`，距暖纸 #1 达 22 镜 ≈ 12 分钟）；镜 `#21`、`#28`–`#30` 启动 **`cinema3d.ts` 核心 3D 舞台 #2**（双峰高斯与决策边界）。本部分无提问镜。

21. **`l05_21_gda_model_equations`**（`reveal` · **`cinema3d.ts` 核心 3D 舞台 #2 启幕**）
    - **视觉舞台**：左区 `cinema3d.ts` 升起两座形态与倾斜完全一致、但坐落于不同中心 `\mu_0`（珊瑚）与 `\mu_1`（青）的三维半透明高斯钟形；右区单个 `g.tex` 整齐写出三行生成式设定：`y \sim \operatorname{Bernoulli}(\phi)`、`x \mid y=0 \sim \mathcal{N}(\mu_0, \Sigma)`、`x \mid y=1 \sim \mathcal{N}(\mu_1, \Sigma)`，并用金色括号连线点出共享同一个 `\Sigma`。
    - **双语锚点**：伯努利先验 · y ~ Bernoulli(φ) | 共享协方差 · Shared Covariance Σ | 四组参数 · φ, μ₀, μ₁, Σ

22. **`l05_22_joint_log_likelihood`**（`prose`）
    - **视觉舞台**：纯黑居中单个 `g.tex` 丝滑展开联合对数似然：`\ell(\phi, \mu_0, \mu_1, \Sigma) = \log \prod_{i=1}^m p(x^{(i)}, y^{(i)}) = \log \prod_{i=1}^m p(x^{(i)} \mid y^{(i)})p(y^{(i)})`；下方示意微缩求解路径“取对数 → 分别求偏导 → 令偏导等于 `0`”，零迭代符号直接点亮闭式解目标。
    - **双语锚点**：联合对数似然 · Joint Log-Likelihood | 求导置零 · Set Gradients to 0 | 闭式求解 · Closed-Form MLE

23. **`l05_23_indicator_function_phi`**（`prose`）
    - **视觉舞台**：左侧一排 `m` 个正负样本徽章依次掠过金色扫描线，正类（`y=1`）弹出 `1`、负类（`y=0`）弹出 `0`，直观解释指示函数 `\mathbf{1}\{y^{(i)}=1\}`；右侧单个 `g.tex` 写出 `\phi = \frac{1}{m}\sum_{i=1}^m \mathbf{1}\{y^{(i)}=1\}`，旁附微缩硬币正面频率对照条。
    - **双语锚点**：指示函数 · Indicator 1{·} | 先验估计 · φ = Positive Fraction | 硬币直觉 · Coin Bias Analogy

24. **`l05_24_mle_means_mu0_mu1`**（`prose`）
    - **视觉舞台**：二维平面上珊瑚样本群与青色样本群分别向各自重心发出纤细光丝，重心处亮起实心标记 `\mu_0` 与 `\mu_1`；右侧单个 `g.tex` 对齐写出 `\mu_0 = \frac{\sum_{i=1}^m \mathbf{1}\{y^{(i)}=0\}x^{(i)}}{\sum_{i=1}^m \mathbf{1}\{y^{(i)}=0\}}` 与 `\mu_1 = \frac{\sum_{i=1}^m \mathbf{1}\{y^{(i)}=1\}x^{(i)}}{\sum_{i=1}^m \mathbf{1}\{y^{(i)}=1\}}`，分子高亮特征向量和、分母高亮同类计数。
    - **双语锚点**：负类质心 · Class-0 Centroid μ₀ | 正类质心 · Class-1 Centroid μ₁ | 样本均值 · Empirical Means

25. **`l05_25_mle_shared_covariance`**（`reveal`）
    - **视觉舞台**：平面上每个珊瑚点连向 `\mu_0` 画出偏差向量 `x^{(i)}-\mu_0`，每个青点连向 `\mu_1` 画出 `x^{(i)}-\mu_1`，随后所有中心化残差向量平移叠合到原点，共同撑开一张统一的金色共享协方差椭圆 `\Sigma`；上方单个 `g.tex` 写出 `\Sigma = \frac{1}{m}\sum_{i=1}^m (x^{(i)}-\mu_{y^{(i)}})(x^{(i)}-\mu_{y^{(i)}})^T`。
    - **双语锚点**：各自去均值 · Subtract Own Mean μ_{y(i)} | 合并协方差 · Pooled Covariance Σ | 同形椭圆 · Shared Shape

26. **`l05_26_intuition_vs_rigorous_mle`**（`prose`）
    - **视觉舞台**：左右双流汇聚：左侧“直觉经验平均”虚线流与右侧“联合对数似然偏导置零 `\nabla \ell = 0`”实线金流汇入同一组闭式参数 `(\phi, \mu_0, \mu_1, \Sigma)`；底部以极简时钟徽标对比“一步闭式解析”与“多轮梯度迭代”。
    - **双语锚点**：直觉启发 · Intuitive Centroids | 严格证明 · Calculus MLE Proof | 无需迭代 · Zero Iterations

27. **`l05_27_gda_mle_formulas_card`**（`reveal` · **暖纸切面 #2**）
    - **视觉舞台**：平滑切入 `#F2F1EC` 暖纸文献切面（`1px #C8C6BE` 细框，宽 84%，底止 `y=860`，右下角署 `Ma & Ng, CS229 Notes §4.1.2, p. 40`）：清晰排版 GDA 全套四项闭式 MLE（`\phi, \mu_0, \mu_1, \Sigma`）与测试预测式 `\arg\max_y p(x \mid y)p(y)`，形成一目了然的学术速查卡。
    - **双语锚点**：闭式参数总表 · GDA Closed-Form MLE | 贝叶斯预测 · Bayes Prediction Rule

28. **`l05_28_gda_vs_logreg_visual_race`**（`reveal` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：同一二维散点双屏对照（无卡片框，纤细中线分隔）：左侧逻辑回归从随机斜线出发，经 `1 -> 2 -> 4 -> 20` 步梯度下降收敛至亮绿直线；右侧 GDA 一步画出两族同形同向高斯等高椭圆并经贝叶斯等概率线导出金色直线；结尾将绿线叠映至右图，清晰可见两条直线**角度与截距略有差异**。
    - **双语锚点**：逻辑回归 · Logistic (20 GD Steps) | 高斯判别分析 · GDA (Closed-Form) | 边界差异 · Distinct Boundaries

29. **`l05_29_why_shared_sigma_linear`**（`prose` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：`cinema3d.ts` 俯斜视角展示两座完全同形同向的三维高斯钟形交汇，交线正下方在平面上投射出一道笔直耀眼的金色直线边界 `p(y=1 \mid x) = 0.5`；上方单个 `g.tex` 用删除弧线直观标出对数几率中 `-\frac{1}{2}x^T\Sigma^{-1}x` 与 `+\frac{1}{2}x^T\Sigma^{-1}x` 精准抵消。
    - **双语锚点**：二次项抵消 · Quadratic Terms Cancel | 线性边界 · Linear Decision Boundary | 参数减半 · Fewer Parameters

30. **`l05_30_separate_sigmas_quadratic`**（`reveal` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：将右峰协方差从 `\Sigma` 拉宽倾斜为独立 `\Sigma_1 \neq \Sigma_0`：两座异形高斯钟形相交，底面原本笔直的金色决策边界平滑弯折成一条优雅发光的抛物/双曲二次曲线，同时上方 `g.tex` 显现保留的二次项 `x^T(\Sigma_0^{-1}-\Sigma_1^{-1})x`。
    - **双语锚点**：独立协方差 · Separate Σ₀, Σ₁ | 二次边界 · Quadratic Decision Boundary | 参数翻倍 · 2× Covariance Params

---

## 第四部分 · GDA 与逻辑回归的深层对决：Sigmoid 涌现与假设强弱（镜 31–40）

> 原录 `[00:40:51–01:03:45]` · `main_notes.txt` §4.1.3 pp. 41–42。镜 `#31`–`#35` 为 **`cinema3d.ts` 核心 3D 舞台 #2 高潮**（双峰高斯交切拔起绿色 3D 逻辑 Sigmoid 悬崖）；镜 `#34` 为全片第 2 个提问镜（`(960, 843)` 留空给 `3.0s` 倒计时圆弧）；镜 `#36`–`#39` 为 **`cinema3d.ts` 核心 3D 舞台 #3**（单向蕴含指数族漏斗与样本量效率地形）。本部分无暖纸切面。

31. **`l05_31_plotting_posterior_setup`**（`prose` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：回归一维黑板经典演示：数轴左侧排布珊瑚负样本（`y=0`）并罩上珊瑚钟形 `p(x|y=0)`，右侧排布青色正样本（`y=1`）并罩上等方差青色钟形 `p(x|y=1)`，平衡先验标明 `\phi = 0.5`；上方竖起一条空白纵轴 `p(y=1 \mid x) \in [0, 1]` 准备逐点描图。
    - **双语锚点**：一维双高斯 · 1D Twin Gaussians | 平衡先验 · Prior φ = 0.5 | 逐点描摹 · Plot p(y = 1 | x)

32. **`l05_32_sweeping_left_mid_right`**（`number` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：一枚发光金色探针沿 `x` 轴依次停驻三点并实时结算贝叶斯比值：(1) 极左点：青钟高度近 `0`，纵轴点亮近 `0.00`；(2) 正中点：珊瑚与青钟等高交汇，纵轴精确点亮 `0.50`；(3) 极右点：珊瑚高度近 `0`，纵轴点亮近 `1.00`。
    - **双语锚点**：极左端 · Far Left ≈ 0 | 对称中点 · Midpoint = 0.50 | 极右端 · Far Right ≈ 1

33. **`l05_33_twin_bells_intersection_3d`**（`prose` · **`cinema3d.ts` 3D 舞台高潮铺垫**）
    - **视觉舞台**：镜头平滑拉升进入 `cinema3d.ts` 完整 3D 视角：二维基底上耸立两座共享 `\Sigma` 的半透明三维高斯山峰（珊瑚与青），两山相交的脊谷处闪耀一道笔直的 `0.5` 金线，沿着垂直于金线的密集切片，无数绿色光点如浪潮般浮起，勾勒出一面蓄势成形的 S 形曲面。
    - **双语锚点**：三维双峰 · Twin 3D Gaussian Bells | 等高交线 · p = 0.5 Seam | 密集采样 · Dense Posterior Sweep

34. **`l05_34_posterior_shape_question`**（`question` · **提问镜 #2** · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：金色探针密集扫过全轴，留下一串熠熠生辉的绿色 S 形散点（尚未连成实线），上方浮现柔和待定轮廓；画面主体严格止于 `y=775`，为 `(960, 843)` 留足净空，口播结束后定格并挂载 `180f / 3.0s` `#FFD43B` 倒计时圆弧。
    - **双语锚点**：后验形状 · Exact Posterior Shape | 只是近似还是严格相等 · Approximate or Exact | 思考时间 · Pause & Think

35. **`l05_35_exact_sigmoid_proof_sketch`**（`reveal` · **`cinema3d.ts` 核心 3D 舞台 #2 高潮**）
    - **视觉舞台**：绿色光点瞬间贯通成一面晶莹剔透的三维 **Logistic Sigmoid 悬崖**，上方单个 `g.tex` 以优雅 `write` 给出精确等式 `p(y=1 \mid x; \phi, \mu_0, \mu_1, \Sigma) = \frac{1}{1+\exp(-\theta^T x)}`（旁注增广 `x_0=1`），并在下侧快速拆解分子分母同除 `y=1` 项、二次项 `-\frac{1}{2}x^T\Sigma^{-1}x` 完美消去的代数魔术。
    - **双语锚点**：严格 Sigmoid · Exact Logistic Sigmoid | 二次项消去 · Quadratic Cancellation | 增广特征 · Augmented x₀ = 1

36. **`l05_36_one_way_implication_logic`**（`reveal` · **`cinema3d.ts` 核心 3D 舞台 #3 启幕**）
    - **视觉舞台**：纯黑中央两枚发光逻辑域：左侧青金圆域标示“共享 `\Sigma` 高斯 + 伯努利”，右侧大面积绿色圆域标示“`p(y=1 \mid x)` 为逻辑函数”；一条耀眼单向箭 `⇒` 从左直指右，反向虚线箭 `⇏` 划上珊瑚色叉号，清晰镌刻“GDA 强假设 vs 逻辑回归弱假设”。
    - **双语锚点**：单向蕴含 · One-Way Implication (⇒) | 强假设 · Stronger (GDA) | 弱假设 · Weaker (Logistic)

37. **`l05_37_poisson_and_exp_family_funnel`**（`reveal` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：`cinema3d.ts` 三维漏斗舞台：上方并列三束不同分布族的光源——高斯 `\mathcal{N}(\mu_0/\mu_1, \Sigma)`、泊松 `\operatorname{Poisson}(\lambda_0/\lambda_1)` 与一般共享族指数族（仅自然参数 `\eta` 不同），三束彩色 `g.bezier` 光流经贝叶斯漏斗后全部精确汇成同一条绿色逻辑 Sigmoid 曲线。
    - **双语锚点**：泊松分布 · Poisson(λ₀) / Poisson(λ₁) | 同族指数族 · Shared Exponential Family | 同一后验 · Same Logistic Form

38. **`l05_38_efficiency_vs_robustness_tradeoff`**（`prose` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：左右对照双曲线图（无卡片框）：左图（真实数据服从高斯）青色 GDA 误差曲线在极小样本下迅速贴底并达到渐近最优，优于绿色逻辑回归；右图（真实数据服从偏态泊松）青色 GDA 错配卡在高误差平台，绿色逻辑回归稳步下降并彻底反超。
    - **双语锚点**：渐近有效 · Asymptotically Efficient | 数据效率 · Higher Data Efficiency | 模型鲁棒性 · Robust to Misspecification

39. **`l05_39_small_data_vs_big_data_craft`**（`number` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：下方横轴采用对数样本量标尺，标出两端真实课堂数字：左端 `50` 条医疗记录 / `100` 个样本（金色天平倾向“先验假设与领域知识”），右端 `1,000,000` 张 ImageNet 图像（绿色天平倾向“海量数据 + 弱假设模型”）；旁附多分类 GDA ↔ Softmax 对应微光注脚。
    - **双语锚点**：小数据优势 · 50–100 Examples | 大数据趋势 · 1,000,000 Examples | 知识双源 · Assumptions + Data

40. **`l05_40_computational_speed_bridge`**（`prose`）
    - **视觉舞台**：左侧展示 GDA 单趟闭式计算条（算均值 + 算协方差瞬间填满），呼应 Landing.AI 快速拟合海量模型的工程实用性；随即画面右侧实数轴平滑坍缩为离散 `{0, 1}` 词元矩阵，自然切换至文本分类与朴素贝叶斯。
    - **双语锚点**：闭式极速 · Fast Closed-Form Fit | 连续转离散 · Continuous → Discrete | 踏入文本 · Enter Naive Bayes

---

## 第五部分 · 朴素贝叶斯：垃圾邮件词典表示与条件独立性（镜 41–50）

> 原录 `[01:03:59–01:18:30]` · `main_notes.txt` §4.2 pp. 42–46。镜 `#50` 为全片第 3 个提问镜（也是最后一个提问镜，`(960, 843)` 留空给 `3.0s` 倒计时圆弧）并启幕 **`cinema3d.ts` 核心 3D 舞台 #4**。本部分无暖纸切面。

41. **`l05_41_text_classification_motivation`**（`prose`）
    - **视觉舞台**：纯黑中央浮现三行真实文本片段（不用灰线占位框，直接展示真实词元）：一封促销垃圾邮件、一条 Twitter 情感短句、一条 eBay 二手 Roomba 扫地机器人描述，三道纤细 `g.bezier` 光丝分别导向类别标签（垃圾/正常、正/负情感、电子/电视/服装）。
    - **双语锚点**：自然语言处理 · First Foray into NLP | 垃圾邮件过滤 · Spam Filter | 文本分类 · Text Classification

42. **`l05_42_vocabulary_feature_vector`**（`prose`）
    - **视觉舞台**：左侧一封微缩邮件中词语 `"a"` 与 `"buy"` 亮起青光；一条 `g.zoomRibbon` 将邮件映射为右侧细长二值特征列向量 `x \in \{0, 1\}^n`：逐行真实列出 `1 (a)`、`0 (aardvark)`、`0 (aardwolf)`、`...`、`1 (buy)`、`...`、`0 (CS229)`、`...`、`0 (zymurgy)`，并标注实战常用前 `10,000` 高频词（纳入 `CS229`，剔除 `the`/`of`/`and` 停用词）。
    - **双语锚点**：词表向量 · Vocabulary Vector x ∈ {0, 1}ⁿ | 出现指示 · xⱼ = 1{word j appears} | 语料词表 · Top 10,000 Words

43. **`l05_43_curse_of_exponential_params`**（`number`）
    - **视觉舞台**：二进制翻转计数器沿 `1` 词（`2` 态）→ `10` 词（`1,024` 态）→ `100` 词急速飙升，指数曲线直冲云霄，中央单个 `g.tex` 震撼浮现 `2^{10,000} - 1` 与教材标杆 `2^{50,000} - 1`（珊瑚警示柔光），与下方微小的宇宙原子数 `10^{80}` 刻度形成悬殊对比，直击维数灾难。
    - **双语锚点**：指数爆炸 · 2^{50,000} − 1 Parameters | 维数灾难 · Combinatorial Explosion | 无法直接建模 · Intractable Joint

44. **`l05_44_chain_rule_and_nb_assumption`**（`reveal`）
    - **视觉舞台**：上方单个 `g.tex` 先写无损精确的概率链式法则 `p(x_1, \dots, x_n \mid y) = p(x_1 \mid y)p(x_2 \mid y, x_1)\cdots p(x_n \mid y, x_1,\dots,x_{n-1})`；随后所有多余条件变量 `x_1, x_2, \dots` 依次淡出消隐，整式俐落坍缩为耀眼的连乘积 `\prod_{j=1}^n p(x_j \mid y)`。
    - **双语锚点**：概率链式法则 · Chain Rule (Exact) | 朴素贝叶斯假设 · Conditional Independence | 连乘分解 · Factorized Product

45. **`l05_45_conditional_vs_marginal_indep`**（`prose`）
    - **视觉舞台**：左侧绘制经典的 CS228 星形概率图模型：顶部金色节点 `y` 向下方放射出直线箭头指向 `x_1, x_2, \dots, x_{2087}\text{ (buy)}, \dots, x_{39831}\text{ (price)}`（词与词之间零连边）；右侧单个 `g.tex` 清晰对照条件独立 `p(x_{2087} \mid y) = p(x_{2087} \mid y, x_{39831})` 与边际独立 `p(x_{2087}) \neq p(x_{2087} \mid x_{39831})`。
    - **双语锚点**：条件独立 · Conditional Independence | 非边际独立 · Not Marginal Independence | 星形图模型 · Naive Bayes Graph

46. **`l05_46_nb_parameters_linear_savings`**（`number`）
    - **视觉舞台**：震撼的压缩对比条（`g.gradRect`）：上方暗珊瑚标出失控的 `2^{50,000} - 1`，下方亮绿稳稳锁定线性的 `2n + 1`（50,000 词仅需 `100,001` 个参数！）；三列清晰标出三类参数 `\phi_{j \mid y=1}`（垃圾词频）、`\phi_{j \mid y=0}`（正常词频）与 `\phi_y`（垃圾先验）。
    - **双语锚点**：参数骤降 · 2^{50,000} → 100,001 | 线性复杂度 · 2n + 1 Parameters | 三组概率 · φ_{j|y=1}, φ_{j|y=0}, φ_y

47. **`l05_47_nb_joint_mle_counting`**（`reveal`）
    - **视觉舞台**：左区展示微缩邮件训练库（青色垃圾邮件堆 + 珊瑚正常邮件堆），一道扫描光数出各堆含词 `buy` 的比例；右区单个 `g.tex` 整齐写出联合似然导出的三项计数闭式 MLE：`\phi_{j \mid y=1} = \frac{\sum_{i=1}^m \mathbf{1}\{x_j^{(i)}=1 \wedge y^{(i)}=1\}}{\sum_{i=1}^m \mathbf{1}\{y^{(i)}=1\}}`、`\phi_{j \mid y=0}` 与 `\phi_y = \frac{1}{m}\sum_{i=1}^m \mathbf{1}\{y^{(i)}=1\}`。
    - **双语锚点**：联合极大似然 · Joint MLE | 逻辑与计数 · Conjunction ∧ | 纯计数闭式解 · Simple Counting

48. **`l05_48_nb_prediction_and_speed`**（`prose`）
    - **视觉舞台**：上方单个 `g.tex` 写出贝叶斯预测分式 `p(y=1 \mid x) = \frac{\left(\prod_{j=1}^n p(x_j \mid y=1)\right)p(y=1)}{\left(\prod_{j=1}^n p(x_j \mid y=1)\right)p(y=1) + \left(\prod_{j=1}^n p(x_j \mid y=0)\right)p(y=0)}`；下方展示一封新邮件被用户点击“标为垃圾邮件”后，对应词条计数 `+1` 瞬间在线刷新，强调零迭代、极速更新。
    - **双语锚点**：后验连乘 · Posterior Product | 零迭代极速 · Non-Iterative Speed | 在线更新 · Instant Online Update

49. **`l05_49_discretizing_continuous_features`**（`prose`）
    - **视觉舞台**：一根连续房屋居住面积数轴（单位平方英尺）被四条金色切刀划分为教材精确五档：`< 400 (1)`、`400–800 (2)`、`800–1200 (3)`、`1200–1600 (4)`、`> 1600 (5)`；一枚 `890` 平方英尺的亮青标记精准落入第 `3` 桶，下方平滑切出五柱多项分布 `p(x_j \mid y)`。
    - **双语锚点**：连续离散化 · Discretize Continuous Features | 五档分箱 · 890 sq. ft. → Bin 3 | 多项替换 · Multinomial p(xⱼ|y)

50. **`l05_50_unseen_word_crash_question`**（`question` · **提问镜 #3** · **`cinema3d.ts` 核心 3D 舞台 #4 启幕**）
    - **视觉舞台**：一封五月投稿确认邮件携新词 `"neurips"`（词表第 `35,000` 号词）飞入垃圾邮件过滤器；三维词概率柱阵列中，其他词条皆散发青绿微光，唯独第 `35,000` 号词在两类下均死寂贴地：`0` 与 `0`；待求分式悬停上方，主体严格止于 `y=775`，为 `(960, 843)` 留足净空，口播结束后定格并挂载 `180f / 3.0s` `#FFD43B` 倒计时圆弧。
    - **双语锚点**：未见新词 · Unseen Word "neurips" (#35,000) | 训练零计数 · φ_{35000|y} = 0 | 思考时间 · Pause & Think

---

## 第六部分 · 拉普拉斯平滑、文本事件模型与生成式大一统（镜 51–60）

> 原录 `[01:18:14–01:18:45]` + 官方教材 `main_notes.txt` §4.2.1–§4.2.2（pp. 45–48）。镜 `#52` 为全片第 3 处 `#F2F1EC` 暖纸切面（`Ma & Ng, CS229 Notes §4.2.1, pp. 46–47`，距暖纸 #2 达 25 镜 ≈ 14 分钟）；镜 `#51`–`#54` 完成 **`cinema3d.ts` 核心 3D 舞台 #4**（`0/0` 骤塌与拉普拉斯平滑地板托举）。本部分无提问镜。

51. **`l05_51_zero_over_zero_collapse`**（`reveal` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：连乘链条中所有正常词的概率信号向右疾驰，撞上第 `35,000` 号词的珊瑚色 `0` 墙后瞬间全线归零；分子变 `0`、分母两项也双双变 `0`，中央单个 `g.tex` 震撼显现珊瑚红警示式 `p(y=1 \mid x) = \frac{0}{0 + 0} = \frac{0}{0}`，整个分类器陷入瘫痪。
    - **双语锚点**：一票否决 · Single Zero Annihilates Product | 零除零崩溃 · 0 / 0 Singularity | 有限样本陷阱 · Finite-Sample Trap

52. **`l05_52_laplace_smoothing_card`**（`reveal` · **暖纸切面 #3** · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：平滑切入 `#F2F1EC` 暖纸文献切面（`1px #C8C6BE` 细框，宽 84%，底止 `y=860`，右下角署 `Ma & Ng, CS229 Notes §4.2.1, pp. 46–47`）：上半区排版通用 $k$ 值多项拉普拉斯平滑 `\phi_j = \frac{1 + \sum_{i=1}^m \mathbf{1}\{z^{(i)}=j\}}{k + m}`（高光标注 `+1` 与 `+k`），下半区排版二值朴素贝叶斯（$k=2$）的 `+1 / +2` 估计式 `\phi_{j \mid y=1}` 与 `\phi_{j \mid y=0}`。
    - **双语锚点**：拉普拉斯平滑 · Laplace Smoothing (+1 / +k) | 二值情形 · Binary Naive Bayes (+1 / +2)

53. **`l05_53_laplace_properties_and_simplex`**（`number` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：`cinema3d.ts` 三维概率柱阵列：一层晶莹绿色底板从 `0` 平面平缓向上托起所有柱子（每项分子 `+1`），同时整排柱子按分母 `k + m` 优雅重新归一；旁侧总和标尺始终精准停驻 `\sum_{j=1}^k \phi_j = \frac{k + m}{k + m} = 1.00`，且每根柱子严格 `> 0`。
    - **双语锚点**：严格为正 · Every φⱼ > 0 | 概率守恒 · Sum Equals 1.00 | 先验无需强求 · Prior φ_y Already Safe

54. **`l05_54_neurips_rescued_walkthrough`**（`reveal` · **`cinema3d.ts` 3D 舞台高潮**）
    - **视觉舞台**：回到 `"neurips"`（词 #35,000）邮件现场：原本死寂贴地的第 35,000 号柱被拉普拉斯地板稳稳托起至 `\frac{1}{2+m_1}` 与 `\frac{1}{2+m_0}`；零墙消散，邮件中其余正常线索词的乘积顺利穿过贝叶斯公式，输出清晰可靠的后验概率。
    - **双语锚点**：零地板抬升 · Zero Floor Lifted | 恢复推断 · Posterior Restored | 告别崩溃 · No More 0 / 0

55. **`l05_55_bernoulli_event_model_review`**（`prose`）
    - **视觉舞台**：上方呈现多元伯努利事件模型的生成动画：先抛先验硬币定 `y`，再逐词遍历整本词表开关 `0/1`；下方一封连续出现 5 次 `"buy"` 的垃圾邮件在映射成二值向量时被粗暴压扁成单个 `1`，以珊瑚微光点出“丢失词频信息”的盲区。
    - **双语锚点**：伯努利事件模型 · Multivariate Bernoulli Model | 遍历词表 · Loop Over Vocabulary | 忽略词频 · Ignores Word Counts

56. **`l05_56_multinomial_event_model`**（`reveal`）
    - **视觉舞台**：切换至**多项事件模型**：一封含 `d` 个词的邮件 `"A NeurIPS ..."` 直接编码为可变长度词序号序列 `(x_1 = 1, x_2 = 35000, \dots, x_d)`（每个位置独立从同一套 `|V|` 词多项分布抽取）；上方单个 `g.tex` 写出 `p(y)\prod_{j=1}^d p(x_j \mid y)`，与伯努利外观酷似但连乘下标变为文档长度 `d`。
    - **双语锚点**：多项事件模型 · Multinomial Event Model | 词序号序列 · Word Indices xⱼ ∈ {1..|V|} | 保留词频 · Captures Repeats

57. **`l05_57_multinomial_mle_and_laplace`**（`number`）
    - **视觉舞台**：居中单个 `g.tex` 优雅书写带拉普拉斯平滑的多项事件模型参数估计：`\phi_{k \mid y=1} = \frac{1 + \sum_{i=1}^m \sum_{j=1}^{d_i} \mathbf{1}\{x_j^{(i)} = k \wedge y^{(i)} = 1\}}{|V| + \sum_{i=1}^m \mathbf{1}\{y^{(i)}=1\} d_i}`，用紫色柔光聚光分母关键差异——从 `+2` 升级为整个词表规模 `+|V|`（分母累加所有垃圾邮件总词数）。
    - **双语锚点**：词频总计 · Total Token Count | 词表平滑 · +1 / +|V| Laplace | 位置无关 · Position-Invariant

58. **`l05_58_bernoulli_vs_multinomial_text`**（`prose`）
    - **视觉舞台**：极简左右双轨对照（无卡片框，用纤细金线与 `g.gradRect` 区分）：左轨伯努利事件模型（固定长度 `|V|`、二值存在、分母 `+2`）；右轨多项事件模型（可变长度 `d_i`、统计重复词频、分母 `+|V|`，亮绿标识在文本分类中通常更胜一筹且是最省心的首选基线）。
    - **双语锚点**：伯努利 vs 多项 · Bernoulli vs. Multinomial | 文本更优 · Better for Text | 首选基线 · Best First Thing to Try

59. **`l05_59_generative_vs_discriminative_panorama`**（`reveal`）
    - **视觉舞台**：全片全景知识图谱在纯黑星幕上完整展开：左翼判别式（逻辑回归、Softmax、感知机：直接学 `p(y|x)`，弱假设、大样本更稳健）；右翼生成式（连续特征 GDA 双峰高斯、离散文本朴素贝叶斯伯努利/多项 + 拉普拉斯平滑：学 `p(x|y)` 与 `p(y)`，联合 MLE 闭式极速、强假设小样本高效），中央金色贝叶斯桥梁贯通两岸。
    - **双语锚点**：判别式阵营 · Discriminative (p(y|x)) | 生成式阵营 · Generative (p(x|y), p(y)) | 贝叶斯桥梁 · Bayes' Bridge

60. **`l05_60_closing_and_svm_preview`**（`prose`）
    - **视觉舞台**：三维双峰高斯与 Sigmoid 悬崖缓缓退远并淡出，黑板中央唯留一条发光金色线性决策边界，两侧最近样本点悄然浮起一对最大间隔平行虚线（几何间隔轮廓），在沉静丝绒纯黑中平稳收束，自然开启支持向量机（SVM）与核方法新篇章。
    - **双语锚点**：生成与判别闭环 · Both Probabilistic Views | 下一步 · Maximum Margin & SVMs
