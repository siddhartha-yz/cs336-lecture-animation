# 分镜 · Stanford CS229 L03（局部加权回归、最小二乘的概率解释、逻辑回归与牛顿法 · True 3B1B v4 Master Edition）

> **True 3B1B v4 视觉与声画锁定规范（不可妥协 · Zero Chinese On Screen）**：
> - **ZERO CHINESE ON SCREEN（`on_screen_terms: "en"` · `[V4-NO-ON-SCREEN-CJK]` 硬门禁）**：**1920×1080 视频画布上（包括全部 300gsm 典藏棉纸插页）严禁出现任何单个汉字！** 画面内容 **100% 仅由大尺寸动态几何、清晰 `g.tex` 数学公式，以及超克制的 1–3 个英文词短标构成**；中文 100% 仅存在于外挂/软封装字幕（`.zh.srt` / `.zh.vtt` / `zho mov_text`）中；
> - **0-jitter 锁定 2D 镜头**：全程采用零抖动锁定镜头（禁止漂移/微颤/呼吸式镜头晃动），让观众注意力 100% 集中在几何与公式演化本身；
> - **4× 无 Hinting 清晰文字渲染**：所有画布文字与矢量公式遵循 4× hinting-free 超采样渲染标准，字形边缘平滑锐利；
> - **300gsm 典藏棉纸 + 水彩/墨线插页**：仅在 3 处间距远超 5 分钟的学术文献切面（镜 `#03`、`#27`、`#53`，分别间距 24 镜与 26 镜）切入 300gsm 典藏棉纸质感（`#F2F1EC`）+ 精绘水彩/墨线卡片（同样严守 100% 英文/数学零汉字），其余全程纯黑丝绒底色；
> - **画布极简零废话铁律（ZERO Clutter）**：**ZERO 底部三栏总结横幅**（严禁 bottom 3-column summary banners）、**ZERO 顶部幻灯片标题栏**（严禁 top slide headers / `ACT` / `FIG` / `Stage` 药丸角标）、**ZERO 解释性散文整句上屏**（画布上**只允许**大尺寸纯几何动画、清晰 `g.tex` 矢量公式，以及超克制的 1–3 个英文词物件短标）。
>
> **体量与风格（Option A · Master Edition）**：6 幕 · 60 镜 · 60 fps · **Master Edition 目标成片 42–46 分钟**（`format: "master"`，`target_minutes: 44`，`duration_minutes: [38.0, 50.0]`，约 6,300–7,000 英文词，每镜约 105–118 词，对齐 CS336 深度）· 英文教授原声 `gemini:Orus`（Vertex AI `gemini-3.8-flash-tts`，标准 CS336 学者人设）+ 解耦外挂双语字幕（`subtitle_mode: "external"`，`--no-subtitles` 无硬字幕母片，后置生成 EN + ZH 字幕）+ **100% 纯英文/数学极简画布**（`on_screen_terms: "en"`）。100% 忠实于 Stanford CS229 Autumn 2018 Andrew Ng Lecture 3 课堂原录（`01:19:34`）与 `main_notes.pdf` §1.3–§1.4、§2.1、§2.4。
>
> **True 3B1B v4 / Cinema v3 视觉宪章（Hard Bans 零容忍 + 饱满几何与 3D 数学舞台）**：
> - **纯黑丝绒画布 + 55%–70% 呼吸负空间**：除 3 处间距远超 5 分钟的 300gsm 典藏棉纸 `#F2F1EC` 学术文献切面（仅限镜 `#03`、`#27`、`#53`）外，全程严守 `#000000` 纯黑底色；**严禁**画布汉字、严禁顶部幻灯片标题栏、严禁底部三栏总结横幅、严禁画面解说长句、严禁 `g.glass()` 仪表盘卡片、严禁灰线占位框、严禁画面/口播出现 `"Act N"`、`"第 X 幕"` 或 `"Next:"` 报幕路标。
> - **统一语义色板（16+1 锁死 `palette.ts`）**：青 `P.cyan`（输入特征 $x$、Sigmoid 曲线 $g(z)$、梯度上升轨迹）、金 `P.gold`（参数 $\theta$、高斯权重窗 $w^{(i)}$、带宽 $\tau$、牛顿法切线跃迁、3 秒提问倒计时圆弧）、绿 `P.green`（目标值 $y$、正类 $y=1$、局部拟合直线、最优解 $\theta^*$）、珊瑚 `P.coral`（残差与误差噪声 $\varepsilon^{(i)}$、负类 $y=0$、线性分类崩坏线、过拟合震荡与 $O(n^3)$ 黑塞壁垒）、紫 `P.purple`（高斯密度曲面、伯努利似然 $L(\theta)$ 与对数似然 $\ell(\theta)$、黑塞矩阵 $H$）。
> - **四大 3D 数学核心装置（`src/cinema3d.ts`）**：(1) 镜 `#05`–`#09` 的滑动高斯钟形权重窗与局部切线扫频生成非线性包络；(2) 镜 `#14`/`#16`/`#20` 的三维高斯噪声概率管道 $p(y|x;\theta)$ 沿回归直线隆起与对数似然联动；(3) 镜 `#28` 的二维特征三维 Sigmoid 概率悬崖 $h_\theta(x_1, x_2) = g(\theta^T x)$；(4) 镜 `#38`/`#39`/`#56` 的三维凹对数似然山峰 $\ell(\theta_0, \theta_1)$（对照 L02 凸碗 $J(\theta)$，并实时渲染牛顿法局部二次曲面与巨步跃迁 vs 梯度上升小碎步）。
> - **统一 `g.tex` 与安全净空铁律**：每条连续数学公式**必须**合并为单个 `g.tex()` 并用 `\textcolor{...}` 分色联动，严禁横向拆散硬拼、严禁 `g.tex()` 内嵌汉字、严禁给 `write:` 设非零底值；同位公式切换须严格相位互斥（旧式 `a=0` 后新式再入）；所有元素与标注留白严守 `x ∈ [40, 1880]`、`y ≤ 890`，`y = 890..1080` 绝对留空给外挂字幕；仅 3 个提问镜（`#19`、`#47`、`#57`）在口播结束后定格并挂载 `180f / 3.0s` `#FFD43B` 倒计时圆弧于 `(960, 843)`。

---

## 第一部分 · 局部加权回归与非参数建模（镜 01–10）

> 原录 `[00:00:03–00:21:24]` · `main_notes.pdf` §1.4 pp. 18–20。镜 `#03` 为全片第 1 处 `#F2F1EC` 文献暖纸切面（`main_notes.pdf` p. 19 一次/二次/五次多项式欠拟合与过拟合三联对比，`Ma & Ng, CS229 Notes §1.4`）；镜 `#05`–`#09` 呈现标志性滑动高斯钟形窗与局部线性扫频包络。无提问镜。

1. **`l03_01_lecture_roadmap`**（`prose`）
   - **视觉舞台**：纯黑丝绒画布中央四枚发光几何剪影沿优雅 `g.bezier` 细光流依次点亮（无卡片框、无章节栏）：局部滑动钟形曲线 → 竖直高斯噪声波峰 → S 形概率跃迁曲线 → 切线直指零点的金色射线，以因果流线串联全讲主线。
   - **画布极简英标（Zero CJK）**：Locally Weighted Regression | Probabilistic View | Logistic Regression

2. **`l03_02_nonlinear_feature_dilemma`**（`prose`）
   - **视觉舞台**：左侧二维坐标显示弯曲上升的房价散点，一条青色直线先显露出明显残差，随后平滑变形为珊瑚色二次抛物线并在高面积右端突兀下弯，紧接着淡入柔和绿色的 $\sqrt{x}$ 弧线；右上方相位互斥依次单次 `g.tex` 书写 `h_\theta(x)=\theta^T x`、`h_\theta(x)=\theta_0+\theta_1 x+\theta_2 x^2` 与 `x_2=\sqrt{x}`。
   - **画布极简英标（Zero CJK）**：Nonlinear Trend | Quadratic Bending | Feature Engineering

3. **`l03_03_underfit_overfit_polynomials`**（`number` · **暖纸切面 #1**）
   - **视觉舞台**：平滑切入 `#F2F1EC` 浅米白学术文献暖纸切面（`1px #C8C6BE` 细框，宽 86%、底止 `y=860`，右下角署 `Ma & Ng, CS229 Notes §1.4`）：并排重排 `main_notes.pdf` p. 19 三联坐标图（横轴 `0..7`、纵轴 `0..4.5`）——左图一次直线 $y=\theta_0+\theta_1 x$（欠拟合）、中图二次弧线 $y=\theta_0+\theta_1 x+\theta_2 x^2$（贴合）、右图五次多项式 $y=\sum_{j=0}^5 \theta_j x^j$ 剧烈穿点震荡（过拟合）。
   - **画布极简英标（Zero CJK）**：Underfitting | Good Fit | Overfitting

4. **`l03_04_parametric_vs_nonparametric`**（`prose`）
   - **视觉舞台**：回归纯黑底，以一条纤细中央竖虚线左右分镜（无卡片）：左侧「参数算法」中大块青色散点矩阵流经拟合算子压缩为仅 $n+1$ 枚亮金色参数珠 $\theta_0\dots\theta_n$，原数据集随之淡出消失，预测仍可独立运行；右侧「非参数算法」中整个散点集保持常亮并随样本量 $m$ 增大而线性延展（真实微缩坐标点阵列，非灰框）。
   - **画布极简英标（Zero CJK）**：Parametric | Nonparametric | Linear Storage O(m)

5. **`l03_05_local_neighborhood_intuition`**（`reveal`）
   - **视觉舞台**：中央宽幅二维非线性波浪散点图上，先以极淡虚线展示普通线性回归的全局僵硬直线，随后切入局部加权视角：查询点 $x_A$ 处展开柔和金色聚光环，邻近散点亮起、远处点压暗至 `0.2`，一条带柔光的绿色局部直线精准贴合该邻域并在 $x_A$ 处点亮预测点；随后查询游标平滑移至 $x_B$，重新照亮右侧邻域并拟合出一条珊瑚色局部直线。
   - **画布极简英标（Zero CJK）**：Query Point x | Local Neighborhood | Local Linear Fit

6. **`l03_06_weighted_cost_and_kernel`**（`reveal`）
   - **视觉舞台**：顶部偏中单次 `g.tex` `write: 0 -> 1` 分色书写 `\min_{\theta} \sum_{i=1}^{m} \textcolor{gold}{w^{(i)}} \left(\textcolor{green}{y^{(i)}} - \theta^T \textcolor{cyan}{x^{(i)}}\right)^2`；下方相位互斥展开权重核函数 `\textcolor{gold}{w^{(i)}} = \exp\!\left(-\frac{(\textcolor{cyan}{x^{(i)}} - x)^2}{2\textcolor{gold}{\tau}^2}\right)`，右侧同步呈现一维到多维向量内积 `(x^{(i)}-x)^T(x^{(i)}-x)` 的柔光延展。
   - **画布极简英标（Zero CJK）**：Weighted Least Squares | Weight Kernel | Vector Norm

7. **`l03_07_weight_decay_mechanics`**（`prose`）
   - **视觉舞台**：全片标志性动态扫频装置！下方宽幅波浪散点图上方同步叠加一条随查询游标 $x$ 平滑滑行的半透明金色钟形窗 $w^{(i)}$；每个样本点下方动态长出高度等于 $w^{(i)}\in[0,1]$ 的 `g.gradRect` 渐变权重柱（近点亮金趋近 `1`，远点极暗趋近 `0`），绿色局部切线随窗滑行实时旋转，交点轨迹在身后织出一条丝滑发光的非线性拟合曲线。
   - **画布极简英标（Zero CJK）**：Nearby Weight ≈ 1 | Far Weight ≈ 0 | Smooth Envelope

8. **`l03_08_bell_not_gaussian_pdf`**（`prose`）
   - **视觉舞台**：左右纯净数学对照舞台：左侧金色 LWR 权重钟形曲线峰值紧贴 `1.0`，下方阴影面积标注 `\int w(x)\,dx \neq 1`（确定性系数，无归一化常数）；右侧淡紫色真正的高斯概率密度曲线带 `\frac{1}{\sqrt{2\pi}\sigma}` 系数，阴影总面积高亮锁定 `\int p(\varepsilon)\,d\varepsilon = 1`。
   - **画布极简英标（Zero CJK）**：Deterministic Weight | Not a Gaussian PDF | Does Not Integrate to 1

9. **`l03_09_bandwidth_tau_tradeoff`**（`reveal`）
   - **视觉舞台**：上方单个 `g.tex` 高亮分母 `2\textcolor{gold}{\tau^2}`；下方一条连续滑动的带宽标尺平滑扫过三种典型值，主图实时形变钟形窗宽与对应拟合曲线——大 $\tau$ 时宽窗几乎覆盖全域、曲线过度平滑趋近直线（欠拟合）；小 $\tau$ 时针状窄窗引发剧烈锯齿抖动（过拟合）；适中 $\tau$ 时精准贴合数据真曲线。
   - **画布极简英标（Zero CJK）**：Bandwidth τ | Over-Smoothing | Jagged Overfit

10. **`l03_10_lwr_scope_and_limits`**（`prose`）
    - **视觉舞台**：左侧展示曲线在训练点覆盖区间外向右延伸外推时的不确定发散虚线区；右侧以清晰二维坐标复杂度图（横轴样本量 $m$、纵轴特征维数 $n$）标出 LWR 绿色黄金工作区（低维 $n=2,3,4$、百至千级样本）与高维海量数据区（百万级需 KD 树索引），旁侧轻绘三角紧支核轮廓作补充对照。
    - **画布极简英标（Zero CJK）**：Extrapolation Limit | Low-Dim Sweet Spot | KD-Tree Scaling

---

## 第二部分 · 最小二乘的概率解释：高斯噪声与极大似然（镜 11–20）

> 原录 `[00:21:24–00:42:36]` · `main_notes.pdf` §1.3 pp. 16–18。镜 `#14` 为全片核心 3D 旗舰舞台 #1（`cinema3d.ts` 三维高斯噪声概率管道沿着回归直线铺展）；镜 `#19` 为全片第 1 个提问镜（`180f / 3.0s` `#FFD43B` 倒计时圆弧位于 `(960, 843)`）。

11. **`l03_11_why_squared_error_hook`**（`prose`）
    - **视觉舞台**：纯黑底中央并列三条一维残差惩罚曲线：绝对值 $|r|$（折线 V 形，蓝）、平方 $r^2$（发光金抛物线，聚焦高亮）与四次方 $r^4$（陡峭珊瑚曲线）；下方通过一条纤细 `g.zoomRibbon` 引出两步通用概率引擎：「分布假设 $p(y|x;\theta)$」$\to$「极大似然估计 MLE」。
    - **画布极简英标（Zero CJK）**：Why Squared Error | Probabilistic Model | Maximum Likelihood

12. **`l03_12_noise_generative_model`**（`prose`）
    - **视觉舞台**：左侧波特兰房价直线 `y = \theta^T x`（青）上先点亮若干“理想真值点”，随后每个点上方或下方弹出一条珊瑚色随机扰动箭头 `\varepsilon^{(i)}` 把点推至真实观测散点 `y^{(i)}`；右上方单次 `g.tex` 分色书写 `\textcolor{green}{y^{(i)}} = \theta^T \textcolor{cyan}{x^{(i)}} + \textcolor{coral}{\varepsilon^{(i)}}`。
    - **画布极简英标（Zero CJK）**：Unmodeled Effects | Random Noise ε | Generative Model

13. **`l03_13_gaussian_iid_assumption`**（`prose`）
    - **视觉舞台**：左侧动态演示中心极限定理直觉：四五条微小均匀随机扰动（卖家心情、学区、交通等）逐次卷积叠加，分布柱状图平滑收敛为一只对称发光紫色高斯钟形曲线，阴影面积亮显 `= 1`；右上方单个 `g.tex` 书写 `\varepsilon^{(i)} \sim \mathcal{N}(0, \sigma^2)` 与 `p(\varepsilon^{(i)}) = \frac{1}{\sqrt{2\pi}\sigma}\exp\!\left(-\frac{(\varepsilon^{(i)})^2}{2\sigma^2}\right)`。
    - **画布极简英标（Zero CJK）**：IID Assumption | Gaussian PDF | Central Limit Theorem

14. **`l03_14_conditional_density_tube`**（`reveal` · **`cinema3d.ts` 核心 3D 旗舰舞台 #1**）
    - **视觉舞台**：`cinema3d.ts` 缓缓旋转的三维坐标舞台！底面为 $(x, y)$ 平面，青色回归直线 $y = \theta^T x$ 斜贯底面，竖轴为条件概率密度 $p(y|x;\theta)$；沿着直线连续矗立着一道画家排序半透明紫青渐变「三维高斯概率山脊管道」，若干真实样本点 $y^{(i)}$ 处竖起亮金色切片钟形曲线，直观标示均值 $\theta^T x^{(i)}$ 与宽度 $\sigma$；顶部单个 `g.tex` 写下 `y^{(i)} \mid x^{(i)}; \theta \sim \mathcal{N}(\theta^T x^{(i)}, \sigma^2)`。
    - **画布极简英标（Zero CJK）**：Conditional Gaussian | 3D Density Ridge | Mean θᵀx, Variance σ²

15. **`l03_15_semicolon_frequentist_note`**（`prose`）
    - **视觉舞台**：中央偏上超大号单次 `g.tex` 清晰呈现 `p(y^{(i)} \mid x^{(i)} \textcolor{gold}{;} \theta)`，金色聚光环精准套住分号 `;`，下方与带珊瑚删除线的错误逗号写法 `p(y^{(i)} \mid x^{(i)}, \theta)` 做极简对照；左侧标注「$x^{(i)}$ 给定观测」，右侧标注「$\theta$ 确定性参数（非随机变量）」。
    - **画布极简英标（Zero CJK）**：Parameterized By ; | Deterministic θ | Frequentist Convention

16. **`l03_16_likelihood_vs_probability`**（`reveal` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：上方单个 `g.tex` 展开连乘 `L(\theta) = p(\vec{y}\mid X;\theta) = \prod_{i=1}^{m} \frac{1}{\sqrt{2\pi}\sigma}\exp\!\left(-\frac{(y^{(i)}-\theta^T x^{(i)})^2}{2\sigma^2}\right)`；下方呈现二维切片动画（固定同一曲面 `f(y, \theta)`）：蓝色刀片固定 $\theta$ 切出「数据的概率」，金色刀片固定数据切出「参数的似然 $L(\theta)$」，视角切换一目了然。
    - **画布极简英标（Zero CJK）**：Probability of Data | Likelihood of θ | IID Product

17. **`l03_17_mle_and_log_transform`**（`prose`）
    - **视觉舞台**：左右联动一维函数对比：左图是一条尖锐且数值极小的似然曲线 $L(\theta)$，峰值点位于绿色竖虚线 $\theta^*$；右图是经严格单调递增函数 $\log(\cdot)$ 映射后的平滑宽阔曲线 $\ell(\theta) = \log L(\theta)$，一条亮金光束水平穿过两峰顶，证明极大值横坐标 $\theta^*$ 完全重合；底部单次 `g.tex` 展示 `\log(\prod_i a_i) = \sum_i \log a_i`。
    - **画布极简英标（Zero CJK）**：MLE | Strictly Monotonic | Log-Likelihood ℓ(θ)

18. **`l03_18_log_likelihood_algebra`**（`reveal`）
    - **视觉舞台**：纯黑底居中单次 `g.tex` `aligned` 三行逐拍分色推演（旧行微暗、当前行亮显）：连乘入对数化求和 → `\log` 与 `\exp` 碰面闪光对消，将指数项拉平至地面 → 汇总为 `\ell(\theta) = \textcolor{axis}{m\log\frac{1}{\sqrt{2\pi}\sigma}} - \textcolor{gold}{\frac{1}{\sigma^2}} \cdot \textcolor{cyan}{\frac{1}{2}\sum_{i=1}^{m}(y^{(i)}-\theta^T x^{(i)})^2}`。
    - **画布极简英标（Zero CJK）**：Log Cancels Exp | Constant Split | Squared Residual Emerges

19. **`l03_19_sigma_role_question`**（`question` · **提问镜 #1**）
    - **视觉舞台**：中央偏上单个 `g.tex` 完整展示 `\ell(\theta) = m\log\frac{1}{\sqrt{2\pi}\textcolor{coral}{\sigma}} - \frac{1}{\textcolor{coral}{\sigma^2}}\cdot\frac{1}{2}\sum_{i=1}^{m}(y^{(i)}-\theta^T x^{(i)})^2`，两处珊瑚色 `\sigma` 与 `\sigma^2` 微微呼吸发光；下方一维倒抛物线 $\ell(\theta)$ 随 $\sigma^2$ 放大 `10×` 上下伸缩（暂隐峰顶横坐标连线，悬念留白）。画面主体严守 `y ≤ 780`，为 `(960, 843)` 预留充裕净空；口播结束后定格并挂载 `180f / 3.0s` `#FFD43B` 倒计时圆弧。
    - **画布极简英标（Zero CJK）**：Noise Variance σ² | Optimal θ* | Pause & Think

20. **`l03_20_mle_equals_least_squares`**（`reveal`）
    - **视觉舞台**：承接上镜，当 $\sigma^2$ 从 `1` 变到 `10` 再变回 `0.5` 时，整条对数似然倒抛物线上下平移并纵向压扁/拉伸，但穿过峰顶的那条亮绿色竖直线 $\theta^*$ 纹丝不动！上方公式中第一项常数平稳暗化消退，系数 `-1/\sigma^2` 优雅隐去并翻转最大化为最小化，精准定格为 `\min_\theta J(\theta) = \frac{1}{2}\sum_{i=1}^{m}(y^{(i)}-\theta^T x^{(i)})^2`。
    - **画布极简英标（Zero CJK）**：σ² Drops Out | MLE ≡ Least Squares | Cost J(θ)

---

## 第三部分 · 二分类困境与逻辑函数（Sigmoid）的诞生（镜 21–30）

> 原录 `[00:42:36–00:50:25]` · `main_notes.pdf` Ch. 2 & §2.1 pp. 20–22。镜 `#27` 为全片第 2 处 `#F2F1EC` 文献暖纸切面（线性分类崩坏 vs `main_notes.pdf` p. 22 Sigmoid 曲线，`Ma & Ng, CS229 Notes §2.1`）；镜 `#28` 启用 `cinema3d.ts` 呈现三维 Sigmoid 概率悬崖。无提问镜。

21. **`l03_21_framework_to_classification`**（`prose`）
    - **视觉舞台**：纯黑底横向流带图：上方半透明旧轨显示「连续 $y\in\mathbb{R}$ + 高斯假设 $\to$ 最小二乘」；下方亮青新轨展开相同两步框架「离散 $y\in\{0,1\}$ + 新概率假设 $\to$ 逻辑回归」，一束金色光流将两步框架方法论完整复用到新轨道。
    - **画布极简英标（Zero CJK）**：Probabilistic Framework | Continuous to Discrete | Binary Classification

22. **`l03_22_binary_classes_examples`**（`prose`）
    - **视觉舞台**：纯黑底上下两条水平轨道（无卡片框）：上轨展示真实离散标记 `0 (-)`（珊瑚空心圈，正常邮件 / 良性肿瘤）与 `1 (+)`（亮绿实心圈，垃圾邮件 / 恶性肿瘤）；右侧单个 `g.tex` 书写 `y \in \{0, 1\}`，清晰界定正负类标签。
    - **画布极简英标（Zero CJK）**：Negative 0 / Positive 1 | Email Spam | Malignant vs Benign

23. **`l03_23_tempting_linear_threshold`**（`prose`）
    - **视觉舞台**：二维坐标横轴为肿瘤大小 $x$、纵轴仅标注 `0` 与 `1`：左侧四枚珊瑚点落在 `y=0`，右侧四枚绿点落在 `y=1`。一条青色 OLS 直线穿过散点，水平金色虚线 `y = 0.5` 与直线交点向下垂落一条绿色分界线，此时恰好将左右两簇完美切开。
    - **画布极简英标（Zero CJK）**：Linear Thresholding | Threshold 0.5 | Initial Split

24. **`l03_24_single_point_breaks_ols`**（`reveal`）
    - **视觉舞台**：承接上镜，画面向右平滑拉宽，在极右端 `y=1` 处落下一枚耀眼的绿色新增正样本！像一根沉重杠杆，这枚远点把原本的蓝色拟合直线向下强行压平为新的绿色直线（双层透明交叉渐变），与 `y=0.5` 的交点一路向右滑移，瞬间把中间两枚原本清晰为 `1` 的绿点划入左侧珊瑚误判区，亮起醒目错误叉号。
    - **画布极简英标（Zero CJK）**：Single-Point Leverage | Boundary Collapse | False Negatives

25. **`l03_25_unbounded_output_absurdity`**（`prose`）
    - **视觉舞台**：继续在二维坐标上把线性直线 $\theta^T x$ 左右两端延伸超出 `[0, 1]` 安全带：左侧冲入 `y < 0` 红色警戒区标出 `-0.4`，右侧冲出 `y > 1` 红色警戒区标出 `2.3`；随后两条发光金色水平栅栏锁住 `0` 与 `1`，右侧单次 `g.tex` 写下目标约束 `h_\theta(x) \in [0, 1]`。
    - **画布极简英标（Zero CJK）**：Unbounded Predictions | Outside [0, 1] | Bounded in [0, 1]

26. **`l03_26_sigmoid_definition`**（`reveal`）
    - **视觉舞台**：一条优雅的 `g.zoomRibbon` 管道从左侧无界实数轴 $z = \theta^T x \in (-\infty, +\infty)$ 汇聚穿入中央发光算子 $g(\cdot)$，在右侧被平滑收束进严格区间 `(0, 1)`；顶部居中单次 `g.tex` `write: 0 -> 1` 书写 `h_\theta(x) = g(\theta^T x) = \frac{1}{1 + e^{-\theta^T x}}, \quad g(z) = \frac{1}{1 + e^{-z}}`。
    - **画布极简英标（Zero CJK）**：Logistic Regression | Sigmoid / Logistic | Squashing ℝ → (0, 1)

27. **`l03_27_classification_linear_failure`**（`number` · **暖纸切面 #2**）
    - **视觉舞台**：平滑切入 `#F2F1EC` 浅米白学术文献暖纸切面（`1px #C8C6BE` 细框，宽 86%、底止 `y=860`，右下角署 `Ma & Ng, CS229 Notes §2.1`）：左半重排含极右正样本的数据集，珊瑚色崩坏直线与稳稳穿过 `0.5` 的青色 Sigmoid 曲线同图对比；右半精确重排 `main_notes.pdf` p. 22 经典 Sigmoid 图（横轴 `z ∈ [-5, 5]`、纵轴 `g(z) ∈ [0, 1]`），精确标注 `(0, 0.5)` 与两端渐近线 `0` 和 `1`。
    - **画布极简英标（Zero CJK）**：Asymptotes 0 & 1 | Midpoint g(0) = 0.5 | Robust Boundary

28. **`l03_28_sigmoid_3d_probability_ramp`**（`reveal` · **`cinema3d.ts` 核心 3D 旗舰舞台 #2**）
    - **视觉舞台**：`cinema3d.ts` 旋转三维特征舞台：底面是二维特征平面 $(x_1, x_2)$ 散落着绿色正类与珊瑚负类点；先浮现半透明倾斜平面 $z = \theta^T x$，随后上下两端平滑弯曲折平，化作一座青绿渐变的三维 S 形概率悬崖 $h_\theta(x) = g(\theta^T x) \in (0, 1)$；一层淡金水平面在高度 `0.5` 横切悬崖，向底面垂直投射出笔直发光的决策直线 `\theta^T x = 0`。
    - **画布极简英标（Zero CJK）**：3D Probability Surface | 0.5 Level Slice | Linear Boundary θᵀx = 0

29. **`l03_29_sigmoid_derivative_proof`**（`reveal`）
    - **视觉舞台**：左侧单个 `g.tex` `aligned` 四行平滑推演 `g'(z) = \frac{e^{-z}}{(1+e^{-z})^2} = \frac{1}{1+e^{-z}}\left(1-\frac{1}{1+e^{-z}}\right) = g(z)(1-g(z))`；右侧同步在 `z ∈ [-5, 5]` 坐标中叠加青色原函数 `g(z)` 与金色导数钟形曲线 `g'(z)`，一根动态切线滑过曲线，在 `z=0` 处高亮峰值斜率 `0.25`，在两端衰减趋近 `0`。
    - **画布极简英标（Zero CJK）**：g'(z) = g(z)(1 − g(z)) | Peak Slope 0.25 | Tail Saturation

30. **`l03_30_why_sigmoid_glm_preview`**（`prose`）
    - **视觉舞台**：纯黑底中央三条不同 S 形曲线（阶跃平滑版、arctan 缩放版、发光亮青 Sigmoid）叠绘比较；随后其余两条缓缓退隐，仅保留亮青 Sigmoid 向右侧投出两条金色指引细光束：「指数族自然响应（GLM）」与「全局凹似然（无局部极值）」。
    - **画布极简英标（Zero CJK）**：Canonical Choice | GLM Preview | Global Concavity

---

## 第四部分 · 伯努利似然、对数似然与三维凹山峰（镜 31–40）

> 原录 `[00:50:25–01:00:40]` + `[01:02:15–01:03:06]` · `main_notes.pdf` §2.1 pp. 22–24。镜 `#38`–`#39` 为全片核心 3D 旗舰舞台 #3（`cinema3d.ts` 左凸碗 $J(\theta)$ vs 右凹山峰 $\ell(\theta)$ 同屏对比）。无提问镜。

31. **`l03_31_bernoulli_prob_assumptions`**（`prose`）
    - **视觉舞台**：左侧以一枚直观的 `g.gradRect` 互补概率条展示乳腺癌预测实例：绿色段 `10%` 标注 `P(y=1|x;\theta) = h_\theta(x)`（恶性），珊瑚段 `90%` 标注 `P(y=0|x;\theta) = 1 - h_\theta(x)`（良性），随滑块动态互补且总长恒锁 `100%`；右侧单次 `g.tex` 清晰排版两条条件概率假设。
    - **画布极简英标（Zero CJK）**：P(y=1) = hθ(x) | P(y=0) = 1 − hθ(x) | Sum to 1

32. **`l03_32_compact_exponent_trick`**（`reveal`）
    - **视觉舞台**：中央单个 `g.tex` 书写 `p(y\mid x;\theta) = \textcolor{green}{\left(h_\theta(x)\right)^y} \textcolor{coral}{\left(1 - h_\theta(x)\right)^{1-y}}`；下方左右分相触发开关演示：当开关拨至 `y = 1` 时，右项指数 `1-1=0` 闪金坍缩成 `1` 退隐，左项保留 `h_\theta(x)`；开关拨至 `y = 0` 时，左项指数 `0` 坍缩成 `1` 退隐，右项保留 `1 - h_\theta(x)`。
    - **画布极简英标（Zero CJK）**：Bernoulli PMF | Exponent Switch | Compact Form

33. **`l03_33_logistic_likelihood_product`**（`prose`）
    - **视觉舞台**：上方展示一排微缩样本点（绿点 `y=1`、珊瑚点 `y=0`）各自吐出对应概率因子，经 `g.bezier` 汇聚至中央单个 `g.tex` 似然连乘式 `L(\theta) = \prod_{i=1}^{m} \left(h_\theta(x^{(i)})\right)^{y^{(i)}} \left(1 - h_\theta(x^{(i)})\right)^{1-y^{(i)}}`。
    - **画布极简英标（Zero CJK）**：Independent Samples | Likelihood L(θ) | Product Over m

34. **`l03_34_logistic_log_likelihood`**（`reveal`）
    - **视觉舞台**：单个 `g.tex` 相位互斥演进：对 `L(\theta)` 套上 `\log`，连乘号 `\prod` 展开为求和号 `\sum_{i=1}^{m}`，高悬的指数 `y^{(i)}` 与 `1-y^{(i)}` 沿柔和金色弧线滑落至 `\log` 前方成为系数，最终定格核心目标 `\ell(\theta) = \sum_{i=1}^{m} \left[ y^{(i)}\log h_\theta(x^{(i)}) + (1-y^{(i)})\log(1-h_\theta(x^{(i)})) \right]`。
    - **画布极简英标（Zero CJK）**：Log-Likelihood ℓ(θ) | Exponents Drop Down | Objective to Maximize

35. **`l03_35_log_loss_penalty_geometry`**（`prose`）
    - **视觉舞台**：左右双坐标图（横轴 `h_\theta(x) \in (0, 1)`，纵轴单样本对数似然值 `≤ 0`）：左图（真实 `y=1`）绘绿色曲线 `\log h`，当 `h \to 1` 平缓贴近 `0`，当 `h \to 0` 垂直坠向 `-\infty` 泛起珊瑚警示光；右图（真实 `y=0`）绘对称珊瑚曲线 `\log(1-h)`，当 `h \to 1` 坠向 `-\infty`。
    - **画布极简英标（Zero CJK）**：Log Penalty | Severe Wrong Confidence | Calibrated Probability

36. **`l03_36_predicting_new_patient`**（`prose`）
    - **视觉舞台**：纯黑底清晰流带工作流（无灰框、无卡片）：左侧真实二分类肿瘤散点图 $\to$ 中央发光最大化算子 `\arg\max_\theta \ell(\theta)` 产出金色参数 `\theta^*` $\to$ 底部输入新患者肿瘤特征 `x_{\text{new}}`，经 `h_{\theta^*}(x_{\text{new}})` 在右侧环形仪表盘 `dial` 上停驻具体恶性风险概率值。
    - **画布极简英标（Zero CJK）**：Fit Optimal θ* | New Patient Inference | Risk Probability

37. **`l03_37_ascent_vs_descent_sign`**（`reveal`）
    - **视觉舞台**：上下对照两条单个 `g.tex` 更新式：上方暗淡回顾 L02 `\theta_j := \theta_j \textcolor{coral}{-} \alpha \frac{\partial}{\partial\theta_j} J(\theta)`（极小化），下方亮显今日 `\theta_j := \theta_j \textcolor{cyan}{+} \alpha \frac{\partial}{\partial\theta_j} \ell(\theta)`（极大化）；中央一道金光连线突出 `- -> +` 与 `J -> \ell` 两处精准翻转。
    - **画布极简英标（Zero CJK）**：Gradient Ascent | Minus to Plus | Climb Uphill

38. **`l03_38_3d_concave_likelihood_hill`**（`reveal` · **`cinema3d.ts` 核心 3D 旗舰舞台 #3**）
    - **视觉舞台**：左右 50/50 双 3D 旋转曲面同台对照！左区：`cinema3d.ts` 绘出 L02 向上开口的凸二次大碗 $J(\theta_0, \theta_1)$，一枚金色粒子沿负梯度一路下沉至绿底；右区：`cinema3d.ts` 绘出向下开口的半透明青紫渐变**三维凹对数似然山峰 $\ell(\theta_0, \theta_1)$**，一枚亮青粒子沿正梯度稳步攀升至闪耀金顶。
    - **画布极简英标（Zero CJK）**：Convex Bowl J(θ) | Concave Hill ℓ(θ) | Ascent to Peak

39. **`l03_39_no_local_maxima_concavity`**（`prose` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：聚焦右侧三维凹山峰 $\ell(\theta_0, \theta_1)$，从四周山麓四个完全不同的初始方位同时释放四枚彩色光点（青、金、绿、紫），四条发光轨迹沿山坡蜿蜒攀升，最终毫无例外地全部汇合于同一座唯一全局最高峰，彻底否定半山腰陷阱的可能。
    - **画布极简英标（Zero CJK）**：Concave Function | No Local Maxima | Unique Global Maximum

40. **`l03_40_negative_log_loss_logit_view`**（`prose` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：右侧三维凹山峰 $\ell(\theta)$ 优雅绕水平轴上下翻转 `180°`，平滑化作一只向上开口的严格凸碗 `-\ell(\theta)`；顶部单个 `g.tex` 写下 Remark 2.1.1 恒等式 `\ell_{\text{logistic}}(t, y) = y\log(1+e^{-t}) + (1-y)\log(1+e^t), \; t = \theta^T x`，打通经典统计极大似然与深度学习交叉熵最小化。
    - **画布极简英标（Zero CJK）**：Negative Log-Likelihood | Logistic / Cross-Entropy Loss | Logit t = θᵀx

---

## 第五部分 · 精确求导、批量梯度上升与“同形不同神”之谜（镜 41–50）

> 原录 `[01:00:40–01:05:25]` · `main_notes.pdf` §2.1 Eq. (2.2) pp. 23–24。镜 `#43`–`#44` 呈现分色联动对消编舞；镜 `#47` 为全片第 2 个提问镜（`180f / 3.0s` `#FFD43B` 倒计时圆弧位于 `(960, 843)`）。

41. **`l03_41_single_example_log_lik_deriv`**（`prose`）
    - **视觉舞台**：纯黑底居中写下单样本对数似然求导起点，单个 `g.tex` `\frac{\partial}{\partial \theta_j} \ell(\theta) = \frac{\partial}{\partial \theta_j}\left[\textcolor{green}{y}\log \textcolor{cyan}{g(\theta^T x)} + (1-\textcolor{green}{y})\log(1-\textcolor{cyan}{g(\theta^T x)})\right]`，左下角安静浮现单条样本点 `(x, y)` 与求导游标。
    - **画布极简英标（Zero CJK）**：Single-Example Derivative | Split Log Terms | Partial ∂/∂θⱼ

42. **`l03_42_chain_rule_log_terms`**（`prose`）
    - **视觉舞台**：中央单个 `g.tex` 展开链式法则第一步 `\left(\frac{y}{g(\theta^T x)} \textcolor{coral}{-} \frac{1-y}{1-g(\theta^T x)}\right)\frac{\partial}{\partial\theta_j}g(\theta^T x)`；特别以珊瑚柔光强调第二项由 `\frac{d}{dg}\log(1-g)` 翻出的负号，并用细虚线标出公因子提取。
    - **画布极简英标（Zero CJK）**：Chain Rule | Inner Minus Sign | Factor Out ∂g/∂θⱼ

43. **`l03_43_sigmoid_cancellation_magic`**（`reveal`）
    - **视觉舞台**：全片最具快感的代数对消编舞！右侧 `\frac{\partial}{\partial\theta_j}g(\theta^T x)` 展开为 `\textcolor{gold}{g(\theta^T x)}\textcolor{purple}{(1-g(\theta^T x))}\textcolor{cyan}{x_j}`；随动画推进，金色 `g` 滑过第一项分母与其闪光抵消，紫色 `1-g` 滑过第二项分母与其闪光抵消，整行干脆塌缩为 `\left[y(1-g(\theta^T x)) - (1-y)g(\theta^T x)\right] x_j`。
    - **画布极简英标（Zero CJK）**：Substitute g' = g(1−g) | Both Denominators Cancel | Clean Product

44. **`l03_44_algebraic_collapse_to_residual`**（`reveal`）
    - **视觉舞台**：中括号展开为 `y \textcolor{coral}{- y g(\theta^T x)} - g(\theta^T x) \textcolor{green}{+ y g(\theta^T x)}`；一红一绿两项 `y g(\theta^T x)` 彼此靠拢闪耀白金微光后彻底归零消散，整条推导瞬间收束为中央发光单次 `g.tex` `\frac{\partial \ell(\theta)}{\partial \theta_j} = \left(\textcolor{green}{y} - \textcolor{cyan}{h_\theta(x)}\right)\textcolor{gold}{x_j}`。
    - **画布极简英标（Zero CJK）**：Cross Terms Vanish | (y − hθ(x)) xⱼ | Residual-Weighted Gradient

45. **`l03_45_stochastic_and_batch_ascent`**（`reveal`）
    - **视觉舞台**：上方呈现单样本随机梯度上升 `\theta_j := \theta_j + \textcolor{gold}{\alpha}\left(y^{(i)} - h_\theta(x^{(i)})\right) x_j^{(i)}`（金色柔光特意点亮学习率 `\alpha`）；下方无缝扩展为 `m` 样本求和的批量梯度上升 `\theta_j := \theta_j + \alpha \sum_{i=1}^{m}\left(y^{(i)} - h_\theta(x^{(i)})\right) x_j^{(i)}`。
    - **画布极简英标（Zero CJK）**：Stochastic Gradient Ascent | Batch Gradient Ascent | Learning Rate α

46. **`l03_46_compare_lms_and_logistic`**（`prose`）
    - **视觉舞台**：上下并列两行完全对齐的单个 `g.tex` 公式——上行「线性回归 LMS」经一步负号移入括号变为 `\theta_j := \theta_j + \alpha\sum_{i=1}^{m}(y^{(i)} - h_\theta(x^{(i)})) x_j^{(i)}`，下行「逻辑回归梯度上升」为 `\theta_j := \theta_j + \alpha\sum_{i=1}^{m}(y^{(i)} - h_\theta(x^{(i)})) x_j^{(i)}`；一道青金色竖扫描线自左向右掠过，每个符号逐一亮起完全重合。
    - **画布极简英标（Zero CJK）**：Linear Regression LMS | Logistic Ascent | Identical Surface Form

47. **`l03_47_same_rule_paradox_question`**（`question` · **提问镜 #2**）
    - **视觉舞台**：承接上镜两行一模一样的公式居中悬停，一圈金色虚线聚光框轻轻框住两行里的 `h_\theta(x^{(i)})`，左右两侧分别淡影映出线性回归崩坏图与逻辑回归 Sigmoid 曲线以引发思辨。画面严守 `y ≤ 780`，为 `(960, 843)` 预留充裕净空；口播结束后定格并挂载 `180f / 3.0s` `#FFD43B` 倒计时圆弧。
    - **画布极简英标（Zero CJK）**：Same-Formula Paradox | What Changed Underneath | Pause & Think

48. **`l03_48_nonlinear_h_and_history`**（`reveal`）
    - **视觉舞台**：两行式子里的 `h_\theta(x^{(i)})` 同时如窗帘般向上下展开露出真实内核：上行弹出淡青直线 `\theta^T x^{(i)}`，下行绽放耀眼金绿 Sigmoid `\frac{1}{1+e^{-\theta^T x^{(i)}}}`，证明表面同形、内里截然不同；下方右侧一条纤细时间轴微光示意早期学界“同式之争”轶事，末端引向下一讲「广义线性模型 GLM」。
    - **画布极简英标（Zero CJK）**：Linear hθ(x) = θᵀx | Nonlinear Sigmoid | Deeper GLM Reason

49. **`l03_49_no_closed_form_normal_eq`**（`prose`）
    - **视觉舞台**：左半暗灰回顾 L02 线性回归闭式解 `\theta = (X^T X)^{-1} X^T y`（带绿勾）；右半单个 `g.tex` 写出逻辑回归驻点方程 `\sum_{i=1}^{m}\left(y^{(i)} - \frac{1}{1+e^{-\theta^T x^{(i)}}}\right) x^{(i)} = \vec{0}`，以珊瑚柔光圈出被死死锁在分母指数里的 `\theta`，旁侧标出「无闭式解析解」。
    - **画布极简英标（Zero CJK）**：No Normal Equations | Transcendental System | Iterative Optimization

50. **`l03_50_baby_steps_to_newton_bridge`**（`prose`）
    - **视觉舞台**：二维狭长椭圆等高线舞台上，左半青色梯度上升粒子迈着密密麻麻的微小之字形步子（计数器缓缓滚向 `100..1000`）；右半突然划出三道耀眼的金色大弧线直接跨越山脊直抵中心（计数器清脆停在 `~10`），自然牵出牛顿法。
    - **画布极简英标（Zero CJK）**：Small First-Order Steps | Curvature-Guided Leaps | Enter Newton's Method

---

## 第六部分 · 牛顿法、二次收敛与黑塞矩阵的 $O(n^3)$ 代价（镜 51–60）

> 原录 `[01:05:30–01:19:27]` · `main_notes.pdf` §2.4 pp. 28–29。镜 `#53` 为全片第 3 处 `#F2F1EC` 文献暖纸切面（`main_notes.pdf` p. 28 牛顿法切线三步数值迭代图 `4.5 -> 2.8 -> 1.8 -> 1.3`，`Ma & Ng, CS229 Notes §2.4`）；镜 `#56` 为全片核心 3D 旗舰舞台 #4（`cinema3d.ts` 三维凹山峰局部二次拟合与牛顿跃迁）；镜 `#57` 为全片第 3 个提问镜（`180f / 3.0s` `#FFD43B` 倒计时圆弧位于 `(960, 843)`）。

51. **`l03_51_root_finding_reformulation`**（`prose`）
    - **视觉舞台**：上下对齐的双一维坐标系（共享横轴 $\theta$）：上图绘柔和紫色凹曲线 $\ell(\theta)$，最高峰处水平切线亮起金光；一根亮绿色竖直虚线笔直向下穿过下图的导数曲线 $f(\theta) = \ell'(\theta)$，恰好精准落在横轴交点 $\ell'(\theta^*) = 0$，直观建立「极大化 $\ell(\theta)$ $\iff$ 求根 $\ell'(\theta)=0$」。
    - **画布极简英标（Zero CJK）**：Root Finding f(θ) = 0 | Stationary Point ℓ'(θ) = 0 | Optimization to Root

52. **`l03_52_1d_tangent_step_derivation`**（`reveal`）
    - **视觉舞台**：左侧放大展示曲线 $f(\theta)$ 在 $\theta^{(0)}$ 处的珊瑚色切线与横轴交点 $\theta^{(1)}$，二者与竖直高线 $f(\theta^{(0)})$ 围出一枚高亮直角三角形，底边清晰标出 `\Delta = \theta^{(0)} - \theta^{(1)}`、高标出 `f(\theta^{(0)})`、斜边标出斜率 `f'(\theta^{(0)})`；右侧单次 `g.tex` `aligned` 三行优雅推得 `\theta^{(t+1)} := \theta^{(t)} - \frac{f(\theta^{(t)})}{f'(\theta^{(t)})}`。
    - **画布极简英标（Zero CJK）**：Tangent Linearization | Rise Over Run | 1D Newton Update

53. **`l03_53_newton_tangent_geometry`**（`number` · **暖纸切面 #3**）
    - **视觉舞台**：平滑切入 `#F2F1EC` 浅米白学术文献暖纸切面（`1px #C8C6BE` 细框，宽 86%、底止 `y=860`，右下角署 `Ma & Ng, CS229 Notes §2.4`）：精确重排 `main_notes.pdf` p. 28 三联图，沿横轴 `1.0..5.0` 动态演示起点 `\theta^{(0)} = 4.5` $\to$ 第一条切线落点 `\theta^{(1)} \approx 2.8` $\to$ 第二条切线落点 `\theta^{(2)} \approx 1.8` $\to$ 迅速锁定真根 `\theta^* \approx 1.3`。
    - **画布极简英标（Zero CJK）**：Start θ = 4.5 | Tangent Intercepts | Converges to 1.3

54. **`l03_54_applying_to_log_likelihood`**（`reveal`）
    - **视觉舞台**：回归纯黑底，中央单个 `g.tex` 平滑替换 `f \mapsto \ell'`，定格 `\theta^{(t+1)} := \theta^{(t)} - \frac{\textcolor{cyan}{\ell'(\theta^{(t)})}}{\textcolor{purple}{\ell''(\theta^{(t)})}}`；下方左右极简双图回应教材思考题：左侧凹曲线 `\ell'' < 0`（负负得正自动上坡极大化），右侧凸曲线 `J'' > 0`（减号自动下坡极小化），证实公式符号完全不变！
    - **画布极简英标（Zero CJK）**：First Over Second Derivative | Same Sign for Max & Min | Curvature Auto-Sign

55. **`l03_55_quadratic_convergence_digits`**（`number`）
    - **视觉舞台**：纯黑底极具冲击力的数位翻倍视觉仪：三行宽距等宽数字条纵向排列（自然阿拉伯数字），小数点后正确归零的位数逐轮亮起亮绿发光块：`t = 0 -> 0.01`（`2` 位）$\to$ `t = 1 -> 0.0001`（`4` 位）$\to$ `t = 2 -> 0.00000001`（`8` 位）；右侧对数误差坐标中，梯度上升呈缓降直线，牛顿法以陡峭下弯抛物线坠入机器精度。
    - **画布极简英标（Zero CJK）**：Quadratic Convergence | Digits Double Per Step | ~10 Iterations

56. **`l03_56_multidim_newton_hessian`**（`reveal` · **`cinema3d.ts` 核心 3D 旗舰舞台 #4**）
    - **视觉舞台**：左侧 `cinema3d.ts` 旋转三维凹山峰 $\ell(\theta_0, \theta_1)$ 上，每步在当前点浮现一张半透明金色局部二次切抛物面，金色粒子一步跨越至该二次曲面顶峰，仅三四跳便登顶，同时淡青梯度上升轨迹仍在山腰曲折爬行；右侧单次 `g.tex` 写下 `\theta^{(t+1)} := \theta^{(t)} - \textcolor{purple}{H^{-1}}\textcolor{cyan}{\nabla_\theta \ell(\theta)}` 与微缩真实二阶偏导矩阵 `H_{ij} = \frac{\partial^2 \ell(\theta)}{\partial\theta_i\partial\theta_j}`。
    - **画布极简英标（Zero CJK）**：Newton-Raphson / Fisher Scoring | Hessian Matrix H | Local Quadratic Fit

57. **`l03_57_newton_cost_tradeoff_question`**（`question` · **提问镜 #3**）
    - **视觉舞台**：左右对比极简天平：左盘放着牛顿法优势徽标「~10 步收敛 · 无需调 $\alpha$」，右盘放着高维模型规模标尺「`n = 10,000` / `50,000` 参数」与一块微微脉动的紫色巨阵剪影 `H \in \mathbb{R}^{(n+1)\times(n+1)}`。画面主体严守 `y ≤ 780`，为 `(960, 843)` 预留充裕净空；口播结束后定格并挂载 `180f / 3.0s` `#FFD43B` 倒计时圆弧。
    - **画布极简英标（Zero CJK）**：Few Steps vs High Dim | 10,000–50,000 Parameters | Pause & Think

58. **`l03_58_hessian_cubic_wall`**（`number`）
    - **视觉舞台**：左侧双对数尺度柱状/曲线对比图（所有柱右数值按画布宽度精确留足 `>= 40px` 右边距，使用 `g.gradRect`）：对比 `n = 10`（`10×10` 瞬解）、`n = 50`（`50×50` 轻快）与 `n = 10,000`、`n = 50,000`（`2.5 × 10^9` 矩阵元素、`$O(n^3)$` 求逆爆炸）；右侧清晰划定实战分水岭：低中维优选牛顿法，高维果断选梯度法。
    - **画布极简英标（Zero CJK）**：O(n³) Matrix Inversion | 50,000 × 50,000 Hessian | Practical Rule of Thumb

59. **`l03_59_lecture_unified_synthesis`**（`prose`）
    - **视觉舞台**：纯黑底全景因果长卷（无卡片框，用纤细发光流线连接四座微缩数学图腾）：滑动高斯窗 LWR $\to$ 高斯概率山脊证明 MLE ≡ 最小二乘 $\to$ Sigmoid 与伯努利凹山峰梯度上升 $\to$ 黑塞二次收敛牛顿法，四段视觉回响一次收束。
    - **画布极简英标（Zero CJK）**：LWR Kernel | Gaussian MLE | Logistic & Newton

60. **`l03_60_glm_bridge_outro`**（`prose`）
    - **视觉舞台**：左右两座柔和发光的拱门并肩而立——左门铭刻「高斯分布 $\to$ 线性回归」，右门铭刻「伯努利分布 $\to$ 逻辑回归」，两道金色弧线向上汇合托起中央缓缓浮现的宏大穹顶标题（非顶栏，居中自然悬停）：`Generalized Linear Models` 与单次 `g.tex` `p(y;\eta) = b(y)\exp(\eta^T T(y) - a(\eta))` 的微光预告，在沉静音乐尾音中优雅淡黑。
    - **画布极简英标（Zero CJK）**：Exponential Family | Generalized Linear Models | Unified Framework
