# 分镜 · Stanford CS229 L02（线性回归、梯度下降与正规方程 · True 3B1B v4 Master Edition）

> **True 3B1B v4 视觉硬规约（Locked · Zero Chinese On Screen）**：
> - **ZERO CHINESE ON SCREEN（`on_screen_terms: "en"` · `[V4-NO-ON-SCREEN-CJK]` 强制阻断）**：1920×1080 视频画布**全片零汉字**（包括 3 处 300gsm 典藏棉纸文献卡！），画面文字严格限定为 **100% 纯数学符号（`g.tex`）+ 极简稀疏 1–3 词英文对象标签（EN only）**；中文 100% 仅通过后置外挂/软封装字幕（`.zh.srt` / `.zh.vtt` / `zho mov_text`）呈现。
> - **0-Jitter 锁定 2D 镜头 + 4× Hinting-Free 字形**：全程采用 **0-jitter locked 2D camera**（禁用镜头抖动与呼吸缩放）与 **4× hinting-free** 高精度文字渲染，数学笔画与几何线条零抖动、零锯齿。
> - **300gsm 典藏棉纸 + 水彩/墨迹手绘卡片**：3 处间距远超 5 分钟的文献卡片（镜 `#03`、`#26`、`#54`）采用 **300gsm archival cotton-paper** 底纸与 **watercolor / ink** 手绘质感卡片（全英文署名与标注）；其余全程纯黑丝绒画布。
> - **画布零冗余红线（ZERO Clutter）**：**ZERO** 底部三栏总结横幅（bottom 3-column summary banners）、**ZERO** 顶部幻灯片标题栏（top slide headers）、**ZERO** 画布解释性散文句子（explanatory prose sentences on canvas）——画面只呈现**巨幅纯几何动画**、清澈的 **`g.tex` 数学公式**，以及**极简稀疏的 1–3 词英文对象标签**。
>
> **体量与声画配置（Master Edition）**：6 幕 · 60 镜 · 60 fps · 目标成片 **42–46 分钟**（`master` 38–50 min，`target_minutes: 44`，约 `6,300–7,000` 英文词）· CS336 标准英文学者原声 **`gemini:Orus`**（`Vertex AI gemini-3.8-flash-tts`，`audio_language: "en"`）+ 解耦外挂双语字幕（`subtitle_mode: "external"`，`subtitle_language: "zh"`，`--no-subtitles` 无硬字幕母片）+ 零汉字纯英文极简画布（`on_screen_terms: "en"`）。100% 忠实于 Stanford CS229 Autumn 2018 Andrew Ng Lecture 2 课堂原录（`01:18:17`）与 `main_notes.txt` §1.1–§1.2。
>
> **Refined 3B1B Cinema v3 视觉宪章（12 条 Hard Bans 零容忍 + 饱满 3D 数学舞台）**：
> - **纯黑丝绒画布 + 55%–70% 呼吸负空间**：除 3 处间距远超 5 分钟的 `#F2F1EC` 学术文献暖纸切面（仅限镜 `#03`、`#26`、`#54`，间距 23 镜 ≈ 14 分钟与 28 镜 ≈ 17 分钟）外，全程严守 `#000000` 纯黑底色；**严禁**左上角 PPT 顶栏标题、严禁 `ACT`/`FIG`/`Stage` 药丸角标、严禁顶部闪烁横幅、严禁 `g.glass()` 仪表盘卡片、严禁灰线占位框、严禁画面/口播出现 `"Act N"` 或 `"Next:"` 报幕路标。
> - **统一语义色板（16+1 锁死 `palette.ts`）**：青 `P.cyan`（输入特征 $x$、设计矩阵 $X$、BGD 轨迹）、金 `P.gold`（模型参数 $\theta$、全局最优 $\theta^*$、3 秒提问倒计时圆弧）、绿 `P.green`（预测 $h_\theta(x)$、真实目标 $y$、列空间正交投影 $\hat{y}=X\theta$）、珊瑚 `P.coral`（预测残差 $h_\theta(x)-y$、代价函数 $J(\theta)$ 高度、学习率发散与奇异塌陷）、紫 `P.purple`（SGD 噪声轨迹、迹算子 $\operatorname{tr}(\cdot)$ 与矩阵求导变换）。
> - **三大 3D 数学核心装置（`src/cinema3d.ts`）**：(1) 镜 `#06`/`#28` 的三维回归平面 $(x_1, x_2, y)$；(2) 镜 `#13`–`#15`/`#25`/`#29`/`#36`/`#41`/`#55`/`#58` 的旋转三维凸二次损失碗 $J(\theta_0, \theta_1)$ 与二维散点残差弹簧实时双区联动；(3) 镜 `#56` 的 $\mathbb{R}^m$ 列空间 $\operatorname{col}(X)$ 三维正交投影舞台，直观揭示 $X^T(X\theta - y)=0$ 的法向垂直几何本质。
> - **统一 `g.tex` 与安全净空铁律**：每条连续数学公式**必须**合并为单个 `g.tex()` 并用 `\textcolor{...}` 分色联动，严禁横向拆散硬拼、严禁 `g.tex()` 内嵌汉字、严禁给 `write:` 设非零底值；同位公式切换须严格相位互斥（旧式 `a=0` 后新式再入）；所有元素与标注留白严守 `x ∈ [40, 1880]`、`y ≤ 890`，`y = 890..1080` 绝对留空给外挂字幕；仅 3 个提问镜（`#17`、`#34`、`#57`）在口播结束后定格并挂载 `180f / 3.0s` `#FFD43B` 倒计时圆弧于 `(960, 843)`。

---

## 第一部分 · 从房价散点到线性假设空间（镜 01–10）

> 原录 `[00:00:03–00:13:34]` · `main_notes.pdf` pp. 7–10。镜 `#03` 为全片第 1 处 `#F2F1EC` 文献暖纸切面（波特兰真实房价数据表，`Ma & Ng, CS229 Notes §1`）；镜 `#06` 启用 `cinema3d.ts` 呈现三维回归平面。无提问镜。

1. **`l02_01_course_milestone`**（`prose`）
   - **视觉舞台**：纯黑丝绒画布中央浮现一条缓缓舒展的金色微光坐标基线，左侧一批散点渐次凝聚出青色回归直线，中段平滑过渡为微缩三维二次碗轮廓与向下滑落的光点，右侧定格发光矩阵等式 `X^T X \theta = X^T y`（单个 `g.tex` `write: 0 -> 1`），无任何章节栏或顶栏标题。
   - **屏幕标签（EN only）**：Linear Regression | Gradient Descent | Normal Equations

2. **`l02_02_alvinn_to_regression`**（`prose`）
   - **视觉舞台**：左右对照纯黑舞台（无卡片框，用纤细虚线分隔）：左侧以抽象透视道路线条与方向盘连续刻度盘演示 ALVINN 映射 $x \mapsto y \in \mathbb{R}$（连续绿光指针平滑摆动），右侧对照离散三类标签点（青/金/紫分离聚类），突出「连续实数回归 vs 离散类别分类」。
   - **屏幕标签（EN only）**：Supervised Learning | Regression | Classification

3. **`l02_03_portland_dataset`**（`number` · **暖纸切面 #1**）
   - **视觉舞台**：平滑切入 `#F2F1EC` 浅米白学术文献暖纸切面（`1px #C8C6BE` 细框，宽 84%、底止 `y=860`，右下角署 `Ma & Ng, CS229 Notes §1`）：左侧干净排版波特兰 Craigslist 真实数据前 5 行（`2104 -> 400`、`1600 -> 330`、`2400 -> 369`、`1416 -> 232`、`3000 -> 540`），右侧同步点亮二维散点图（横轴面积 $\text{ft}^2$，纵轴价格 $\$1000\text{s}$），一条半透明青线缓缓试探穿过点云。
   - **屏幕标签（EN only）**：Portland Housing | Living Area | Asking Price

4. **`l02_04_supervised_workflow`**（`prose`）
   - **视觉舞台**：回归纯黑底，一条优雅的 `g.zoomRibbon` 与 `g.bezier` 流动管线横向展开：左侧微缩真实散点集合（非灰框占位）流向中央发光算子「学习算法」，输出一枚悬浮金色函数符号 $h$；随后底部送入一套新房面积 $x$，穿过 $h$ 后在右侧点亮绿色预测价格 $\hat{y}$。
   - **屏幕标签（EN only）**：Training Set | Learning Algorithm | Hypothesis h

5. **`l02_05_affine_linear_line`**（`prose`）
   - **视觉舞台**：左半二维坐标展示单特征房价散点与一条可调截距、斜率的青色直线，动态标出纵轴截距 $\theta_0$（金）与单位斜率三角形 $\theta_1$（金）；右上方居中单次 `g.tex` 书写 `h(x) = \textcolor{gold}{\theta_0} + \textcolor{gold}{\theta_1}\textcolor{cyan}{x}`，当 $\theta_0$ 短暂归零又抬起时，直观对比「过原点齐次线性 vs 含截距仿射函数」。
   - **屏幕标签（EN only）**：Intercept | Affine Function | Linear Hypothesis

6. **`l02_06_multi_feature_plane`**（`number` · **`cinema3d.ts` 3D 舞台**）
   - **视觉舞台**：二维平面平滑旋转抬升进入 `cinema3d.ts` 三维坐标系：横轴 $x_1$（面积 $\text{ft}^2$）、纵深轴 $x_2$（卧室数）、竖轴 $y$（价格 $\$1000\text{s}$），5 组真实样本点（如 `(2104, 3, 400)`、`(1416, 2, 232)`、`(3000, 4, 540)`）悬浮于三维空间中，一张画家排序半透明青绿渐变拟合平面缓缓倾斜展开；顶部单次 `g.tex` 书写 `h(x) = \theta_0 + \theta_1 x_1 + \theta_2 x_2`。
   - **屏幕标签（EN only）**：Multiple Features | Bedrooms | Regression Plane

7. **`l02_07_dummy_feature_inner_product`**（`reveal`）
   - **视觉舞台**：中央单个 `g.tex` 依次相位互斥演进：先展现 `\theta_0 + \theta_1 x_1 + \dots + \theta_n x_n`，随后在 $\theta_0$ 旁优雅插入亮金色哑特征 `x_0 = 1`，紧接着整条和式平滑折叠收缩为紧凑内积 `h_\theta(x) = \sum_{j=0}^{n} \theta_j x_j = \theta^T x`；下方并列展示两个 $n+1$ 维纤细列向量 $\theta$（金）与 $x$（青），首元素对应高亮 `(\theta_0, 1)`。
   - **屏幕标签（EN only）**：Dummy Feature x₀ = 1 | Inner Product θᵀx | ℝⁿ⁺¹ Vectors

8. **`l02_08_notation_atlas`**（`prose`）
   - **视觉舞台**：左半展示波特兰真实微缩矩阵数据表，动态以青色扫描框标出行数 $m$、列数 $n$，并聚光高亮第 1 行第 1 列格 `2104` 连线标出单个 `g.tex` `x_1^{(1)} = 2104`；右侧以高对比排版逐条点亮符号字典（无卡片框，纯黑底清晰行距），专门在括号上标 `(i)` 处弹出金色强调弧线标注「索引非幂次」。
   - **屏幕标签（EN only）**：m Examples | n Features | Index Not Power

9. **`l02_09_parameter_vector_space`**（`prose`）
   - **视觉舞台**：左右双区联动：左侧冻结波特兰散点（柔和冷青，象征固定不变的数据）；右侧浮现一枚由 $(\theta_0, \theta_1)$ 构成的金色参数旋钮盘与二维参数坐标点，随着金色参数点平滑拖动，左侧直线随之同步平移与旋转，顶部单次 `g.tex` 强调下标记号 `h_{\textcolor{gold}{\theta}}(\textcolor{cyan}{x})`。
   - **屏幕标签（EN only）**：Fixed Dataset | Parameters θ | Parameterized Family

10. **`l02_10_fit_closeness_setup`**（`prose`）
    - **视觉舞台**：纯黑底居中展示波特兰散点图，三条不同姿态的候选拟合直线（过低珊瑚线、偏斜紫线、贴合青线）依次平滑交叉淡入淡出对比，各点到当前直线的微弱竖直虚线逐一显现，引出「如何用严格数学标准量化贴近程度」的悬念铺垫（不出现问号）。
    - **屏幕标签（EN only）**：Goodness of Fit | Prediction Error | Cost Function

---

## 第二部分 · 最小二乘代价面与三维损失碗（镜 11–20）

> 原录 `[00:13:34–00:26:48]` + 符号问答 `[00:39:08–00:40:28]` · `main_notes.pdf` pp. 10–11。镜 `#13`–`#15` 为全片首组标志性 `cinema3d.ts` 3D 损失碗与非凸地形双舞台；镜 `#17` 为全片第 1 个提问镜（`180f / 3.0s` 金色倒计时思考圆弧位于 `(960, 843)`）。

11. **`l02_11_residual_squares`**（`prose`）
    - **视觉舞台**：左侧二维波特兰散点图上，每个样本点向拟合直线拉出鲜明珊瑚色竖直残差线段 `h_\theta(x^{(i)}) - y^{(i)}`，随后每条线段沿水平侧展开成一个半透明珊瑚发光正方形（面积直观等于残差平方），彻底消除正负抵消；右侧同步累加各正方形面积至单个 `g.tex` `\sum_{i=1}^{m} (h_\theta(x^{(i)}) - y^{(i)})^2`。
    - **屏幕标签（EN only）**：Vertical Residual | Squared Error | Ordinary Least Squares

12. **`l02_12_half_factor_cost_function`**（`reveal`）
    - **视觉舞台**：中央单个 `g.tex` 高亮写下完整代价函数 `J(\theta) = \textcolor{gold}{\frac{1}{2}} \sum_{i=1}^{m} \left(\textcolor{green}{h_\theta(x^{(i)})} - \textcolor{cyan}{y^{(i)}}\right)^2`；下方并置两条一维抛物线 $f(\theta)$ 与 $\frac{1}{2}f(\theta)$，展示纵坐标压扁一半但最低点横坐标 $\theta^*$ 纹丝不动；右侧以微弱半透明钟形高斯曲线一闪作下讲伏笔。
    - **屏幕标签（EN only）**：Cost Function J(θ) | Half Factor | Same Minimizer

13. **`l02_13_dual_space_bowl_link`**（`reveal` · **`cinema3d.ts` 核心 3D 旗舰舞台 #1**）
    - **视觉舞台**：左右 50/50 实时耦合双舞台！左区：波特兰二维散点 + 运动中的青色回归直线 + 所有随直线实时伸缩的珊瑚色残差弹簧；右区：`cinema3d.ts` 缓慢绕轴旋转的三维半透明渐变二次抛物面大碗 $J(\theta_0, \theta_1)$（底面轴标 $\theta_0, \theta_1$，竖轴 $J$），一枚带柔和辉光的金色粒子严格绑定左区直线参数，沿碗面平滑滑向最低碗底，并在碗底点亮绿色全局最优坐标。
    - **屏幕标签（EN only）**：Data Space | Parameter Space | 3D Quadratic Bowl

14. **`l02_14_gradient_descent_intuition`**（`prose` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：镜头拉近 `cinema3d.ts` 三维曲面山坡，金色光点从初始点 $\theta = \vec{0}$ 站起，脚下展开一个 360 度微弱青色罗盘探测环，一圈切向箭头扫过后锁定指向最陡下坡的亮绿负梯度矢量，光点沿该矢量迈出一步，落脚后罗盘再次展开，连续走出四步清晰阶梯轨迹。
    - **屏幕标签（EN only）**：Gradient Descent | Initialization | Steepest Descent

15. **`l02_15_local_vs_global_minima`**（`prose` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：左半 `cinema3d.ts` 展示带双山谷的一般非凸波浪曲面：两枚相距极近的初始光点（青点与紫点）分别滚入左右两个海拔不同的局部极小坑；右半平滑切换为线性回归的严格凸二次大碗，无论从碗沿哪个方位释放多枚光点，全部轨迹最终汇流至同一个亮绿全局最低点。
    - **屏幕标签（EN only）**：Local Optima | Convex Quadratic | Global Minimum

16. **`l02_16_assignment_vs_equality`**（`prose`）
    - **视觉舞台**：中央偏上单个 `g.tex` 分色书写 `\theta_j \textcolor{gold}{:=} \theta_j - \textcolor{cyan}{\alpha} \frac{\partial}{\partial \theta_j} J(\theta)`；下方左右对照极简演示：`a := a + 1`（内存槽数值从 `3` 覆写为 `4`，亮绿对勾）vs `a = a + 1`（天平两端永远失衡，珊瑚色叉号），清晰划清赋值与等式界线。
    - **屏幕标签（EN only）**：Assignment := | Truth Assertion = | Partial Derivative

17. **`l02_17_why_subtract_gradient_question`**（`question` · **提问镜 #1**）
    - **视觉舞台**：纯黑底居中绘制干净一维抛物线 $J(\theta) = \theta^2$，原点标注最低点 $0$；右侧 $\theta = 1$ 处放一枚金色光点并画出指向右上的青色切线斜率，上方单个 `g.tex` 在 `-` 符号位置悬停金色高亮脉动框 `\theta := \theta \;\textcolor{gold}{?}\; \alpha \frac{dJ}{d\theta}`（严格不出现裸问号文本干扰，用视觉高亮括号区分加/减）。画面主体止于 `y = 780`，为 `(960, 843)` 预留充裕净空；口播结束后定格画面，挂载 `180f / 3.0s` `#FFD43B` 倒计时圆弧。
    - **屏幕标签（EN only）**：Update Sign | Tangent Slope | Pause & Think

18. **`l02_18_sign_check_parabola_reveal`**（`reveal`）
    - **视觉舞台**：承接上镜抛物线 $J(\theta) = \theta^2$，左右两支对称演示：右侧 $\theta = 1$ 处切线斜率 $2\theta = +2 > 0$，减去正值驱动光点沿绿色箭头向左滑回原点（并用珊瑚色虚线箭头示意「若相加则冲向右上无穷高」）；左侧 $\theta = -1$ 处切线斜率 $2\theta = -2 < 0$，负负得正驱动光点沿绿色箭头向右推回原点 $0$。
    - **屏幕标签（EN only）**：Positive Slope Moves Left | Negative Slope Moves Right | Subtract Gradient

19. **`l02_19_learning_rate_alpha_role`**（`number`）
    - **视觉舞台**：一维抛物线上叠加三条不同步长轨迹，底部配置一条对数尺度学习率标尺刻出 `0.01 · 0.02 · 0.04 · 0.08`（特征缩放 `[-1, 1]` 标注位于左端）：微弱青点步幅过小龟速爬行，亮绿点步幅恰当顺滑触底，珊瑚点步幅过大越过对称轴一路攀升发散。
    - **屏幕标签（EN only）**：Learning Rate α | Feature Scaling | Exponential Grid

20. **`l02_20_simultaneous_update_rule`**（`prose`）
    - **视觉舞台**：纯黑底左右对照参数向量更新时序（无仪表盘卡片，纯几何矢量连线）：左侧「同步更新」先并行算出 `temp_0, temp_1, ..., temp_n` 再由一条金色同步闸门同时写入 `\theta_0..\theta_n`；右侧用微暗珊瑚虚线标示错误串行覆盖如何污染后续偏导。
    - **屏幕标签（EN only）**：Simultaneous Update | Same-Step Gradient | Ready to Differentiate

---

## 第三部分 · LMS 推导、等高线正交与批量梯度下降（镜 21–30）

> 原录 `[00:26:48–00:41:59]` · `main_notes.pdf` pp. 10–13。镜 `#26` 为全片第 2 处 `#F2F1EC` 文献暖纸切面（`main_notes.pdf` p. 12 从 `(48, 30)` 出发的椭圆等高线正交梯度下降轨迹，`Ma & Ng, CS229 Notes §1.1`）；镜 `#25`/`#28`/`#29` 启用 `cinema3d.ts` 3D 切片、三维双特征拟合平面与三维碗发散对比。无提问镜。

21. **`l02_21_single_example_derivative_start`**（`prose`）
    - **视觉舞台**：纯黑底居中优雅展开两行单次 `g.tex` `aligned` 推导：先写 `\frac{\partial}{\partial \theta_j} \frac{1}{2}(h_\theta(x) - y)^2`，随后右上角平方指数 `2` 化作金光弧线滑落至最前端，与 `\frac{1}{2}` 交汇闪光相互抵消，清晰呈现 `(h_\theta(x) - y) \cdot \frac{\partial}{\partial \theta_j}(h_\theta(x) - y)`。
    - **屏幕标签（EN only）**：Single Example | Chain Rule | Factor 2 Cancels ½

22. **`l02_22_chain_rule_isolate_xj`**（`reveal`）
    - **视觉舞台**：内层括号展开为展开长和式 `\theta_0 x_0 + \theta_1 x_1 + \dots + \textcolor{gold}{\theta_j x_j} + \dots + \theta_n x_n - y`；随着偏导算子 `\frac{\partial}{\partial \theta_j}` 扫过全行，所有非 `j` 项与 `-y` 平滑暗化并化作淡淡 `0` 消散，唯独 `\theta_j x_j` 绽放金绿柔光析出 `x_j`，全式收束为 `(h_\theta(x) - y) x_j`。
    - **屏幕标签（EN only）**：Term-by-Term | Other Terms Vanish | (hθ(x) − y) xⱼ

23. **`l02_23_lms_widrow_hoff_rule`**（`reveal`）
    - **视觉舞台**：上方单个 `g.tex` 书写完整 LMS / Widrow–Hoff 更新规则 `\theta_j := \theta_j + \alpha \textcolor{coral}{(y^{(i)} - h_\theta(x^{(i)}))} \textcolor{cyan}{x_j^{(i)}}`（展示负号并入括号反转误差顺序）；下方左右双比例尺实测联动：左例残差极小时推力矢量细如发丝，右例残差巨大时绿色修正箭头长而有力。
    - **屏幕标签（EN only）**：LMS Update Rule | Widrow–Hoff Rule | Error-Proportional Step

24. **`l02_24_sum_over_m_examples`**（`prose`）
    - **视觉舞台**：纯黑底从单样本导数平滑复制展开出 `m` 条平行残差流带（`g.zoomRibbon`）汇入巨型金色求和符号 `\sum_{i=1}^{m}`；下方上下排列标量循环式（Eq. 1.1）与紧凑向量式 `\theta := \theta + \alpha \sum_{i=1}^{m} (y^{(i)} - h_\theta(x^{(i)})) x^{(i)}`（单个 `g.tex` `aligned`），展示坐标聚合为整体向量。
    - **屏幕标签（EN only）**：Linearity of Derivative | Sum Over m Examples | Vectorized Update

25. **`l02_25_convex_bowl_to_contours`**（`prose` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：`cinema3d.ts` 旋转三维凸二次碗自上而下依次切过 6 层半透明发光水平切片平面，每层交线点亮一圈青金渐变椭圆；随后三维镜头平滑俯冲至正顶视图，三维碗体淡出，留下底部平面上精准对齐的同心椭圆等高线，正中央标亮全局极小点 $\theta^*$。
    - **屏幕标签（EN only）**：Horizontal Slices | Elliptical Contours | Unique Minimum

26. **`l02_26_orthogonal_steepest_descent`**（`reveal` · **暖纸切面 #2**）
    - **视觉舞台**：平滑切入 `#F2F1EC` 学术文献暖纸切面（`1px #C8C6BE` 细框，宽 84%、底止 `y=860`，右下角署 `Ma & Ng, CS229 Notes §1.1`）：精准重绘 `main_notes.pdf` p. 12 的 `[0, 50] × [0, 50]` 二次等高线椭圆图，从 `(48, 30)` 起点逐段画出折线轨迹；在每个转折落脚点处绘制淡淡切线与醒目 `90°` 直角小方格，视觉铁证最陡下降方向处处正交于等高线。
    - **屏幕标签（EN only）**：Start (48, 30) | 90° Orthogonal to Contour | Monotone Convergence

27. **`l02_27_portland_49_iterations`**（`number`）
    - **视觉舞台**：回归纯黑底，左右双区同步迭代演示真实波特兰 `m = 49` 散点：左区初始直线贴合 `y = 0`（`\theta = (0,0)`），随迭代计数器 `Iter 0 -> 1 -> 2 -> 3 -> 4 -> Converged` 逐帧旋转抬升，最终稳稳锁定 `h_\theta(x) = 71.27 + 0.1345 x`；右区同步在 $(\theta_0, \theta_1)$ 椭圆等高线上走出对应折线直达 `(71.27, 0.1345)`。
    - **屏幕标签（EN only）**：m = 49 Houses | Iteration Sweep | θ₀=71.27, θ₁=0.1345

28. **`l02_28_two_feature_fitted_plane`**（`number` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：`cinema3d.ts` 再次展开三维波特兰房价空间（面积 $x_1$、卧室数 $x_2$、价格 $y$），半透明渐青拟合平面从水平零平面缓缓倾斜到位，固定一处面积切片 `x_1 = 2000` 高亮平面沿卧室轴微微下倾的珊瑚色负斜率剖线；上方单个 `g.tex` 写下精确收敛值 `\theta_0 = 89.60,\; \theta_1 = 0.1392,\; \theta_2 = -8.738`。
    - **屏幕标签（EN only）**：2-Feature Plane | θ₁ = 0.1392 | θ₂ = −8.738

29. **`l02_29_alpha_overshoot_divergence`**（`prose` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：上排三组并列微缩等高线 / 3D 碗剖面对比三种学习率：左（过小 $\alpha$，青点密密麻麻爬在半山腰）、中（恰当 $\alpha$，绿点平滑入底）、右（过大 $\alpha$，珊瑚点左右猛撞碗壁越跳越高）；下方并列对应的 $J(\theta)$ 随迭代步数曲线，右图曲线骤然飙红冲天。
    - **屏幕标签（EN only）**：Too Slow | Clean Descent | Overshoot & Diverge

30. **`l02_30_why_batch_name`**（`prose`）
    - **视觉舞台**：中央展示 `49` 个微缩房子数据节点由一条发光青色大括号一齐捆绑打包成一个整体，所有 `49` 条残差同时汇聚进单枚更新齿轮驱动参数走 **1** 步；画面右侧逐渐拉远镜头，49 个节点如星海般复制铺展，预示百万级数据的算力风暴。
    - **屏幕标签（EN only）**：Batch Gradient Descent | Full-Batch Sum | Scaling Bottleneck

---

## 第四部分 · 千万样本的瓶颈与随机梯度下降（镜 31–40）

> 原录 `[00:42:00–00:52:46]` · `main_notes.pdf` pp. 13–14。镜 `#34` 为全片第 2 个提问镜（为何 SGD 在全局极小点 $\theta^*$ 处仍不停振荡，`180f / 3.0s` 金色圆弧位于 `(960, 843)`）；镜 `#35` 用矢量星状图揭晓几何本质；镜 `#36` 联动 `cinema3d.ts` 碗底曲率。

31. **`l02_31_hundred_million_bottleneck`**（`number`）
    - **视觉舞台**：纯黑底横向铺开一条极长的数据磁盘扫盘进度条（`g.gradRect` 青紫渐变），标注规模 `m = 10^8`（美国人口普查级 / `100 TB` 磁盘扫描）：扫描指针艰难走完一整条巨型长带，右侧参数坐标点却只微微挪动 `1` 像素，紧接着又标注 `× 1,000 iterations`，直观压迫出全盘扫描的恐怖 I/O 代价。
    - **屏幕标签（EN only）**：10⁸ Examples | Full Disk Scan | Costly Per Step

32. **`l02_32_sgd_single_example_loop`**（`reveal`）
    - **视觉舞台**：左右对照伪代码结构（纯黑底简洁单色高亮行，无卡片框）：左侧 BGD 将 `sum_{i=1}^m` 塞在更新行内部；右侧 SGD 将 `for i = 1 to m` 提到外层循环，每划过单条青色样本节点 `x^{(i)}`，右侧金色参数立刻当场跳动更新一次，突出单个 `g.tex` `\theta_j := \theta_j + \alpha (y^{(i)} - h_\theta(x^{(i)})) x_j^{(i)}`。
    - **屏幕标签（EN only）**：Stochastic GD (SGD) | Incremental Update | Per-Example Step

33. **`l02_33_bgd_vs_sgd_contour_race`**（`prose`）
    - **视觉舞台**：纯黑底居中铺开巨幅高清椭圆等高线舞台，双色粒子同起点竞速：底部放置同步样本读取计数条（已扫样本数），青色 BGD 粒子等到计数条走满一整轮 `1×m` 才迈出笔直正交的第 1 步；与此同时，亮紫色 SGD 粒子已走出密密麻麻锯齿状随机折线，抢先冲进中心最内圈椭圆！
    - **屏幕标签（EN only）**：Contour Race | Noisy Fast Progress | Rapid Early Drop

34. **`l02_34_sgd_oscillation_question`**（`question` · **提问镜 #2**）
    - **视觉舞台**：镜头推近椭圆等高线最内圈的全局极小点 $\theta^*$（金星标记）：左侧微缩青色 BGD 轨迹抵达 $\theta^*$ 后速度归零彻底静止；右侧放大镜内，紫色 SGD 轨迹即便已经穿过 $\theta^*$，却依然围绕金星画出永不停歇的缠绕环线。底部留白严守 `y ≤ 780`，口播落音后定格画面，在 `(960, 843)` 走完 `180f / 3.0s` 金色倒计时圆弧。
    - **屏幕标签（EN only）**：BGD Stops at θ* | SGD Keeps Oscillating | Why Pulled Away

35. **`l02_35_individual_gradients_nonzero_reveal`**（`reveal`）
    - **视觉舞台**：承接上镜放大镜，将视角定格在精确最优解 $\theta^*$：从金星 $\theta^*$ 向四周放射出十余条长短不一、方向各异的珊瑚/紫色单样本梯度箭头 `g^{(i)}(\theta^*) \neq 0`（同步在左上微缩散点窗亮出对应点并不落在最优直线上）；随后所有箭头首尾相接拼成一个闭合多边形严格回到原点，顶部单个 `g.tex` 点亮 `\sum_{i=1}^{m} g^{(i)}(\theta^*) = \vec{0},\quad g^{(i)}(\theta^*) \neq \vec{0}`。
    - **屏幕标签（EN only）**：Sum Equals Zero | Each Gradient Non-Zero | Per-Sample Tug

36. **`l02_36_near_minimum_good_enough`**（`prose` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：左侧 `cinema3d.ts` 放大凸二次碗极平缓的底部碗心，用淡绿色高亮圆盘圈出 $\theta^*$ 周围一小片低代价邻域（高度差微乎其微）；右侧波特兰散点图上叠加真正最优直线（金）与邻域内随机抽取的 SGD 终点直线（紫），两条直线几乎完全重合难以肉眼区分。
    - **屏幕标签（EN only）**：Flat Valley Floor | Near-Minimum Region | Good-Enough Fit

37. **`l02_37_decaying_learning_rate`**（`prose`）
    - **视觉舞台**：左区展示学习率衰减曲线 `\alpha(t) \to 0`（光滑递减的青色折/曲线）；右区椭圆等高线中心，紫色 SGD 轨迹的振荡包络圆随着左区 $\alpha$ 下降逐圈收缩，从松散外环层层卷向中心金星 $\theta^*$，步幅由大变微直逼全局最优。
    - **屏幕标签（EN only）**：Decaying Learning Rate | Shrinking Radius | Asymptotic Convergence

38. **`l02_38_minibatch_and_switching_qa`**（`prose`）
    - **视觉舞台**：纯黑底三列频谱式对比条（无卡片框，用 `g.gradRect` 颗粒可视化）：左端「单条 SGD (`b = 1`)」噪声大但极快，右端「全量 BGD (`b = m`)」零噪声但极慢，居中点亮金色「小批量 Mini-Batch (`b = 100`)」兼顾低方差与高吞吐；底侧简明注记「TB 级语音数据极少切回 BGD，且 SGD 的 $\alpha \gg \alpha_{\text{BGD}} / m$」。
    - **屏幕标签（EN only）**：Mini-Batch (~100) | Variance Tradeoff | Learning Rate Scale

39. **`l02_39_monitoring_convergence`**（`prose`）
    - **视觉舞台**：主视觉为一条高清实时绘制的代价曲线 $J(\theta)$ vs 迭代次数：前期陡峭俯冲，中段带轻微紫色 SGD 锯齿毛刺缓缓下探，尾段进入平缓平台区时落下一条绿色垂直停训线「Stop Training」；右角微缩对照非凸神经网络多坑地形，衬托线性回归单碗收敛之省心。
    - **屏幕标签（EN only）**：Monitor J(θ) | Plateau Stopping | Convexity Advantage

40. **`l02_40_when_bgd_when_sgd`**（`prose`）
    - **视觉舞台**：水平对数样本规模轴（`10^2` 到 `10^8`）：左侧小数据区（百至千级）亮青标出 BGD「零调参省心」，右侧大数据区（百万至亿级）亮紫标出 SGD / Mini-Batch「快速推进」；画面末尾一束金色弧线从起点直接凌空跨过所有迭代步数直插碗底，铺垫一步解析解。
    - **屏幕标签（EN only）**：Small m → BGD | Large m → SGD | Skip Iteration

---

## 第五部分 · 矩阵求导与迹算子工具箱（镜 41–50）

> 原录 `[00:52:46–01:07:22]` · `main_notes.pdf` pp. 14–15。本幕全程纯黑丝绒画布（不进暖纸），以极简动效矩阵网格、45 度主对角线翻转动画与圆环循环置换动画，将抽象矩阵微积分彻底可视化。无提问镜。

41. **`l02_41_one_step_jump_preview`**（`reveal` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：`cinema3d.ts` 三维二次损失碗上，淡淡留着数十步蓝色渐变迭代折线的残影；随后一道耀眼金色抛物光束从初始点一跃而起，直接空降精准砸中碗底绿点 $\theta^*$；右侧并列四条纤细发光横线象征「4 行矩阵代数」，右下标注「仅线性回归独享此一步闭式解」。
    - **屏幕标签（EN only）**：Normal Equations | One-Step Jump | Four-Line Proof

42. **`l02_42_gradient_vector_definition`**（`prose`）
    - **视觉舞台**：左侧展示标量函数 $J: \mathbb{R}^{n+1} \to \mathbb{R}$ 的映射流带；中央单个 `g.tex` 展开列向量梯度 `\nabla_\theta J(\theta) = \begin{bmatrix} \partial J/\partial \theta_0 \\ \partial J/\partial \theta_1 \\ \vdots \\ \partial J/\partial \theta_n \end{bmatrix} \in \mathbb{R}^{n+1}`；右侧一维切线水平归零示意图同步亮起 `\nabla_\theta J(\theta) = \vec{0}` 的三步求解蓝图。
    - **屏幕标签（EN only）**：Gradient Vector ∇θJ | Set ∇θJ = 0 | Direct Roadmap

43. **`l02_43_matrix_derivative_definition`**（`prose`）
    - **视觉舞台**：左半展示一个 $m \times n$ 青色微缩矩阵网格 $A$，单个高亮格 `(i, j)` 射出柔光流带穿过标量函数 $f(A) \in \mathbb{R}$，精准映射至右半同样 $m \times n$ 尺寸的金色矩阵 `\nabla_A f(A)` 的同一 `(i, j)` 槽位 `\partial f / \partial A_{ij}`，视觉锁死「形状严格守恒」。
    - **屏幕标签（EN only）**：Matrix Derivative ∇Af | Entrywise Partial | Same m×n Shape

44. **`l02_44_matrix_derivative_worked_examples`**（`number`）
    - **视觉舞台**：上下/左右分阶段相位清晰呈现两个 $2\times 2$ 实算算例（均以单次 `g.tex` 排版）：左区课堂板书例 `f(A) = A_{11} + A_{12}^2`（代入 `[5,6;7,8]` 实时算出 `5 + 36 = 41`）对应导数矩阵 `[1, 2A_{12}; 0, 0]`；右区笔记例 `f(A) = \frac{3}{2}A_{11} + 5A_{12}^2 + A_{21}A_{22}` 对应 `[3/2, 10A_{12}; A_{22}, A_{21}]`；底部滑出 `(n+1)×1` 细长列向量特例确认完全自洽。
    - **屏幕标签（EN only）**：2×2 Worked Examples | Slot-by-Slot | (n+1)×1 Vector Case

45. **`l02_45_trace_operator_definition`**（`prose`）
    - **视觉舞台**：中央浮现一枚 $4\times 4$ 方阵 $A$，一条金色柔光扫描带沿左上到右下主对角线依次点亮 `A_{11}, A_{22}, A_{33}, A_{44}` 并汇入下方单个 `g.tex` `\operatorname{tr}(A) = \sum_{i=1}^{n} A_{ii}`；右侧收缩为一个发光的 $1\times 1$ 单格标量 `a`，清晰亮出 `\operatorname{tr}(a) = a`（为后续给 $J(\theta)$ 套迹埋下关键钥匙）。
    - **屏幕标签（EN only）**：Trace Operator tr(A) | Sum of Diagonal | tr(a) = a

46. **`l02_46_trace_transpose_invariance`**（`prose`）
    - **视觉舞台**：$4\times 4$ 矩阵网格中央竖起一条 45 度金色主对角线镜像轴；动画驱动整个矩阵绕该 45 度轴优雅对折翻转：所有非对角元素 `(i, j)` 与 `(j, i)` 沿着圆弧轨迹两两对调，而压在轴上的四个金色主对角元素纹丝不动，顶部单个 `g.tex` 定格 `\operatorname{tr}(A) = \operatorname{tr}(A^T)`。
    - **屏幕标签（EN only）**：45° Axis Flip | Diagonal Unchanged | tr(A) = tr(Aᵀ)

47. **`l02_47_trace_cyclic_permutation`**（`reveal`）
    - **视觉舞台**：上方展示三个发光矩阵块 `A`（青）、`B`（金）、`C`（紫）串在一枚旋转圆环轨道上：每次末尾块绕环底滑回最前端，圆环光晕保持恒定，对应单次 `g.tex` `\operatorname{tr}(ABC) = \operatorname{tr}(CAB) = \operatorname{tr}(BCA)`；右下角专门用珊瑚色虚线叉号演示强行把 `B`、`C` 互换打破圆环顺序得到 `\operatorname{tr}(ACB) \neq \operatorname{tr}(ABC)` 的反例警示。
    - **屏幕标签（EN only）**：Cyclic Permutation | Ring Shift | Order Matters

48. **`l02_48_grad_trace_ab`**（`reveal`）
    - **视觉舞台**：上半部分单个 `g.tex` 高亮恒等式 `\nabla_A \operatorname{tr}(\textcolor{cyan}{A}\textcolor{gold}{B}) = \textcolor{gold}{B^T}`；下半部分用动态双矩阵索引网格直观验证：展开 `\sum_{i,j} A_{ij} B_{ji}`，高亮 `A` 的第 `(i,j)` 格时，`B` 中恰好是转置位置 `(j,i)` 的系数亮金飞入结果矩阵的 `(i,j)` 槽，一步到位证明 `B^T`。
    - **屏幕标签（EN only）**：∇A tr(AB) = Bᵀ | Double Sum Proof | Index Transpose

49. **`l02_49_grad_transpose_rule`**（`prose`）
    - **视觉舞台**：纯黑底左右镜像对称布局：左侧 `A` 经求导算子生成 `\nabla_A f(A)` 再沿 45 度轴转置；右侧先对变量 `A` 转置成 `A^T` 再求导生成 `\nabla_{A^T} f(A)`，两条路径最终汇合重合为同一矩阵，顶部单个 `g.tex` 书写 `\nabla_{A^T} f(A) = (\nabla_A f(A))^T`。
    - **屏幕标签（EN only）**：Transpose Rule | Commutes with Transpose | θ and θᵀ Bridge

50. **`l02_50_grad_trace_quadratic`**（`reveal`）
    - **视觉舞台**：中央醒目单次 `g.tex` 书写二次迹求导核心公式 `\nabla_A \operatorname{tr}(\textcolor{cyan}{A} B \textcolor{cyan}{A^T} C) = C A B + C^T A B^T`；下方左侧放置标量对照 `\frac{d}{da}(a^2 c) = 2ac`，当视觉演示令 `B = I` 且 `C = C^T` 时，右侧两项 `CA + C^T A` 平滑合并为 `2CA`，标量与矩阵美妙合拍。
    - **屏幕标签（EN only）**：Quadratic Trace Rule | Analog of d(a²c)/da | Symmetric C → 2CA

---

## 第六部分 · 四行推导正规方程、正交投影与奇异矩阵（镜 51–60）

> 原录 `[01:07:44–01:18:10]` · `main_notes.pdf` pp. 15–16。镜 `#54` 为全片第 3 处（也是最后一处）`#F2F1EC` 文献暖纸切面（4 行正规方程完整推导，`Ma & Ng, CS229 Notes §1.2.2`）；镜 `#56` 为全片核心 3D 旗舰舞台 #3（$\mathbb{R}^m$ 列空间 $\operatorname{col}(X)$ 三维正交投影）；镜 `#57` 为全片第 3 个提问镜（$X^T X$ 不可逆的两种成因与 3D 碗塌陷，`180f / 3.0s` 金色倒计时圆弧位于 `(960, 843)`）；镜 `#58` 用 `cinema3d.ts` 实演三维碗压扁成无穷解平底长槽。

51. **`l02_51_design_matrix_and_y`**（`prose`）
    - **视觉舞台**：左侧波特兰样本行逐一旋转横躺，自上而下整齐码堆成青色 $m \times (n+1)$ **设计矩阵** $X$（最左侧第 0 列亮金标出全 `1` 截距列）；右侧绿色真实房价依次叠成 $m \times 1$ 目标列向量 $y$，清晰标出矩阵维度 `m × (n+1)` 与 `m × 1`。
    - **屏幕标签（EN only）**：Design Matrix X | Intercept Column | Target Vector y

52. **`l02_52_vectorized_residuals_cost`**（`reveal`）
    - **视觉舞台**：动画演示设计矩阵 $X$ 的第 $i$ 行 `(x^{(i)})^T` 与金色列向量 $\theta$ 做内积扫描，逐行生成预测列向量 $X\theta$；紧接着与绿色列向量 $y$ 逐元素相减，得到珊瑚色全量残差列向量 `X\theta - y`；下方单个 `g.tex` 借助 `z^T z = \sum_i z_i^2` 瞬间凝炼为 `J(\theta) = \frac{1}{2}(X\theta - y)^T(X\theta - y)`。
    - **屏幕标签（EN only）**：Vectorized Xθ | Residual Xθ − y | ½(Xθ−y)ᵀ(Xθ−y)

53. **`l02_53_expand_quadratic_four_terms`**（`prose`）
    - **视觉舞台**：纯黑底中央单个 `g.tex` `aligned` 分步展开：先翻开转置 `(\theta^T X^T - y^T)(X\theta - y)`，再由交叉连线动画乘出四项 `\theta^T X^T X \theta - \theta^T X^T y - y^T X \theta + y^T y`；末项 `y^T y` 随无 $\theta$ 标签渐隐归零，中间两项由一条金色双箭头标出「同为 `1×1` 标量、互为转置故严格相等」。
    - **屏幕标签（EN only）**：Transpose Expansion | Four Expanded Terms | Equal Scalars

54. **`l02_54_four_line_trace_derivative`**（`reveal` · **暖纸切面 #3**）
    - **视觉舞台**：平滑切入全片最后 1 处 `#F2F1EC` 学术文献暖纸切面（`1px #C8C6BE` 细框，宽 86%、底止 `y=860`，右下角署 `Ma & Ng, CS229 Notes §1.2.2`）：以清澈分色单个 `g.tex` `aligned` 逐行点亮完整四行推导——第 1 行套上 `\operatorname{tr}(\cdot)`，第 2 行循环置换 `\operatorname{tr}(\theta\theta^T X^T X)` 与 `\operatorname{tr}(\theta y^T X)`，第 3 行套用迹导数公式得 `\frac{1}{2}(2 X^T X \theta - 2 X^T y)`，第 4 行因子 `2` 与 `\frac{1}{2}` 相消，深绿醒目锁定 `\nabla_\theta J(\theta) = X^T X \theta - X^T y`。
    - **屏幕标签（EN only）**：Wrap in Trace | XᵀX Symmetric | ∇θJ = XᵀXθ − Xᵀy

55. **`l02_55_normal_equations_closed_form`**（`reveal` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：回归纯黑底，上半部分单个 `g.tex` 由 `\nabla_\theta J(\theta) = 0` 移项亮金推出正规方程 `X^T X \theta = X^T y`，再左乘逆矩阵点亮全片核心闭式解 `\theta = (X^T X)^{-1} X^T y`；下半部分 `cinema3d.ts` 三维二次损失碗同步触发一道从起点直达碗底的金色跃迁弧光，零迭代一步命中全局最优。
    - **屏幕标签（EN only）**：XᵀXθ = Xᵀy | Closed-Form θ | Exact One-Step

56. **`l02_56_column_space_projection_3d`**（`reveal` · **`cinema3d.ts` 核心 3D 旗舰舞台 #3**）
    - **视觉舞台**：全片几何高潮！`cinema3d.ts` 缓慢旋转呈现数据空间 $\mathbb{R}^m$ 的三维舞台：由设计矩阵列向量 $x_1, x_2$（青色粗矢量）张成一张发光半透明青蓝渐变子空间平面 `\operatorname{col}(X)`；绿色真实标签向量 $y$ 从原点斜向上穿出平面悬于空中；一条亮绿投影影子 `\hat{y} = X\theta` 落在平面内，而珊瑚色残差向量 `e = y - X\theta` 竖直垂落连接 $y$ 与 $\hat{y}$，垂足处亮起鲜明金色三维直角方格！下方单个 `g.tex` 点亮 `X^T(\textcolor{coral}{X\theta - y}) = 0 \iff e \perp \operatorname{col}(X)`。
    - **屏幕标签（EN only）**：Column Space col(X) | Orthogonal Projection | Normal Residual e ⊥ col(X)

57. **`l02_57_singular_xtx_question`**（`question` · **提问镜 #3**）
    - **视觉舞台**：纯黑底中央放大闭式解中 `(X^T X)^{-1}` 的求逆算子并亮起珊瑚色警示光环，左侧画出方阵 `X^T X` 的行列式仪表指针跌向 `0`（`\det(X^T X) = 0`），右侧留出微弱待变的三维损失碗线框悬念。画面严守 `y ≤ 780`，口播落音后定格画面，在 `(960, 843)` 走完 `180f / 3.0s` 金色倒计时圆弧。
    - **屏幕标签（EN only）**：Singular XᵀX | Non-Invertible | Bowl Geometry

58. **`l02_58_redundancy_and_pinv_reveal`**（`reveal` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：左半展示两种病因微缩矩阵：(1) 两列完全共线的面积特征（`\text{ft}^2` 与 `\text{m}^2` 亮起珊瑚色比例锁链 `x_2 = 0.0929\,x_1`）；(2) 扁平短宽矩阵 `m < n + 1`（方程少于未知数）。右半 `cinema3d.ts` 震撼形变：原本四面闭合的三维抛物面碗沿冗余轴缓缓拉直压平，塌成一条狭长半圆柱平底槽，槽底整条发光金线上有无穷多个等价最优 $\theta$；右下标注 `pinv` 伪逆与「优先排查删重特征」。
    - **屏幕标签（EN only）**：Linearly Dependent | m < n + 1 | Infinite Trough & pinv

59. **`l02_59_gd_vs_normal_tradeoff`**（`prose`）
    - **视觉舞台**：纯黑底清爽三行对照条带（无仪表盘卡片，用极简横轴与柔和 `g.gradRect` 指标对比）：对比 BGD、SGD 与正规方程在「学习率 $\alpha$」、「迭代需求」、「特征维度开销 $O(n^3)$」与「能否推广至 GLM / 神经网络」四个维度的利弊，视觉平衡清晰。
    - **屏幕标签（EN only）**：O(n³) Inversion | Linear Only | GD Scales to Deep Nets

60. **`l02_60_lecture_synthesis_closing`**（`prose`）
    - **视觉舞台**：纯黑底从左至右以电影长镜头拉通全课四大图标缩影：波特兰散点拟合直线 $\to$ 三维凸二次损失碗与正交/随机轨迹 $\to$ 迹算子四行矩阵推导 $\to$ 列空间三维正交投影垂线；最后所有图元柔光渐隐，中央仅留单个清澈 `g.tex` `X^T X \theta = X^T y` 与微弱高斯钟形光晕静静呼吸收尾。
    - **屏幕标签（EN only）**：Least Squares | Orthogonal Projection | Gaussian Prelude
