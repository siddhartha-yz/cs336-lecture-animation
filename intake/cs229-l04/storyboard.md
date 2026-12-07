# 分镜 · Stanford CS229 L04（感知机、指数族分布与广义线性模型 / Softmax 多分类 · Refined 3B1B Cinema v3）

> **体量与风格**：6 幕 · 60 镜 · 60 fps · 目标成片约 36 分钟（`standard` 28–42 min）· 中文教授原声 `gemini:Algieba`（Vertex `gemini-3.8-flash-tts` + 规范化 `speechMetadata.style`，约 300 字/分钟自然语速）+ 解耦外挂双语字幕（`subtitle_mode: "external"`，`--no-subtitles` 无硬字幕母片）+ 克制中英/数学双语锚点（`on_screen_terms: "bilingual"`）。100% 忠实于 Stanford CS229 Autumn 2018 Lecture 4 原录（`01:22:02`，`iZTeva0WSTQ`）与 `main_notes.pdf` §2.2–§2.3、Ch. 3。
>
> **Refined 3B1B Cinema v3 视觉宪章（12 条 Hard Bans 零容忍 + 饱满 3D 数学舞台）**：
> - **纯黑丝绒画布 + 55%–70% 呼吸负空间**：除 3 处间距远超 5 分钟的 `#F2F1EC` 学术文献暖纸切面（仅限镜 `#03`、`#24`、`#49`，间距 21 镜 ≈ 13 分钟与 25 镜 ≈ 15 分钟）外，全程严守 `#000000` 纯黑底色；**严禁**左上角 PPT 顶栏标题、严禁 `ACT`/`FIG`/`Stage` 药丸角标、严禁顶部闪烁横幅、严禁 `g.glass()` 仪表盘卡片、严禁灰线占位框、严禁画面/口播出现 `"Act N"` 或 `"Next:"` 报幕路标。
> - **统一语义色板（16+1 锁死 `palette.ts`）**：青 `P.cyan`（输入特征 $x$、正类样本方框/三角、自然参数 $\eta$ 与高斯分支）、金 `P.gold`（模型参数 $\theta$、法向量、规范响应 $g(\eta)$、3 秒提问倒计时圆弧）、绿 `P.green`（预测 $h_\theta(x)$、Sigmoid/Softmax 概率分布 $\phi$、圆类区域与凸性保障）、珊瑚 `P.coral`（错分残差、交叉熵损失 $\ell_{\text{ce}}$、XOR 不可分冲突与负类圆圈）、紫 `P.purple`（对数配分函数 $a(\eta)$、二阶导/Hessian 协方差、伯努利/多项分布分支与方类区域）。
> - **四大 3D 数学核心装置（`src/cinema3d.ts`）**：(1) 镜 `#05`/`#06`/`#08` 的三维感知机旋转超平面 $\theta^T x = 0$ 与法向量 $\theta' = \theta + \alpha x$ 瞬时跨越错分点；(2) 镜 `#12`/`#19`/`#25`/`#29`/`#59` 的三维指数族光学棱镜与凸对数配分曲面 $a(\eta)$；(3) 镜 `#39`/`#40` 的三维 GLM 数据生成舞台（斜线上耸立的单位方差高斯钟形山脊 & Sigmoid 概率幕墙与局部伯努利柱）；(4) 镜 `#44`/`#46`/`#51`/`#53`/`#55`/`#57` 的 $\mathbb{R}^2$ 发光多边形决策区域与三维 Softmax 概率单纯形 $\Delta^2$ 实时双联舞台。
> - **统一 `g.tex` 与安全净空铁律**：每条连续数学公式**必须**合并为单个 `g.tex()` 并用 `\textcolor{...}` 分色联动，严禁横向拆散硬拼、严禁 `g.tex()` 内嵌汉字、严禁给 `write:` 设非零底值；同位公式切换须严格相位互斥（旧式 `a=0` 后新式再入）；所有元素与标注留白严守 `x ∈ [40, 1880]`、`y ≤ 890`，`y = 890..1080` 绝对留空给外挂字幕；仅 3 个提问镜（`#07`、`#27`、`#48`）在口播结束后定格并挂载 `180f / 3.0s` `#FFD43B` 倒计时圆弧于 `(960, 843)`。

---

## 第一部分 · 感知机：硬阈值阶跃与超平面旋转（镜 01–10）

> 原录 `[00:01:12–00:14:25]` · `main_notes.txt` §2.2 pp. 24–25。镜 `#03` 为全片第 1 处 `#F2F1EC` 暖纸切面（`Ma & Ng, CS229 Notes §2.2`）；镜 `#05`/`#06`/`#08` 启用 `cinema3d.ts` 呈现三维超平面旋转与 XOR 不可分；镜 `#07` 为全片第 1 个提问镜（`(960, 843)` 留空给 `3.0s` 倒计时圆弧）。

1. **`l04_01_lecture_roadmap`**（`prose`）
   - **视觉舞台**：纯黑丝绒画布由左至右依次点亮三枚轻呼吸几何剪影：旋转超平面（金青）、棱镜折射的指数族母公式（紫青绿）、三色发光 Softmax 概率单纯形（青紫绿），由柔和的 `g.bezier` 光丝串联，顶部零标题栏、零药丸标签。
   - **双语锚点**：感知机 · Perceptron | 指数族与 GLM · Exponential Family & GLM | 多分类 · Softmax Regression

2. **`l04_02_sigmoid_to_step`**（`prose`）
   - **视觉舞台**：中央洁净坐标轴上先绘出柔和绿光的 Sigmoid 曲线 $g(z) = \frac{1}{1+e^{-z}}$（标出 $(0, 0.5)$、水平渐近线 $0$ 与 $1$）；随后增益系数平滑陡增，曲线连续收紧变形为青金高对比硬阈值阶跃函数（$z < 0$ 紧贴 $0$，$z \ge 0$ 跃至 $1$ 并点亮实心端点），上方单次 `g.tex` 相位互斥切换 `g(z) = \mathbf{1}\{z \ge 0\}`。
   - **双语锚点**：平滑 Sigmoid · Smooth Sigmoid | 硬阈值阶跃 · Hard Threshold Step | 决策切换 · 0 / 1 Switch

3. **`l04_03_perceptron_update_rule`**（`reveal` · **暖纸切面 #1**）
   - **视觉舞台**：平滑切入 `#F2F1EC` 暖纸文献切面（`1px #C8C6BE` 细框，宽 84%，底止 `y=860`，右下角署 `Ma & Ng, CS229 Notes §2.2`）：清晰排版感知机假设 $h_\theta(x) = g(\theta^T x)$ 与参数更新式 $\theta_j := \theta_j + \alpha (y^{(i)} - h_\theta(x^{(i)})) x_j^{(i)}$，底部并排对照三枚微缩函数图标（直线、Sigmoid、阶跃）强调“外形一致、内核迥异”。
   - **双语锚点**：感知机假设 · hθ(x) = g(θᵀx) | 参数更新 · Update Rule | 隐藏共性 · Shared Pattern

4. **`l04_04_three_error_cases`**（`number`）
   - **视觉舞台**：回归纯黑底，上方居中单个 `g.tex` 聚光高亮差值因子 `\textcolor{gold}{(y^{(i)} - h_\theta(x^{(i)}))}`；下方三列极简纯黑对照带（无卡片框，用 `g.gradRect` 轻渐变色条区分）：判对 `0`（灰暗静止）、漏正 `+1`（青绿向右推力 `+\alpha x^{(i)}`）、误正 `-1`（珊瑚向左推力 `-\alpha x^{(i)}`）。
   - **双语锚点**：判对不动 · 0 No Change | 漏报正类 · +1 Add αx | 误报负类 · −1 Subtract αx

5. **`l04_05_hyperplane_and_normal`**（`prose` · **`cinema3d.ts` 核心 3D 舞台 #1**）
   - **视觉舞台**：`cinema3d.ts` 三维特征空间缓慢环绕：青色方框样本（$y=1$）与珊瑚色圆圈样本（$y=0$）悬浮两侧，一张半透明发光金色决策超平面 $\theta^T x = 0$ 切过原点，一根耀眼金色法向量 $\theta$ 从平面正中垂直射出（直角小方格清晰标注 $90^\circ$ 正交），正负两侧以柔和光晕区分 $\theta^T x > 0$ 与 $\theta^T x < 0$。
   - **双语锚点**：决策超平面 · Decision Hyperplane θᵀx = 0 | 法向量 · Normal Vector θ | 正负半空间 · Positive / Negative Half-Space

6. **`l04_06_vector_addition_rotation`**（`reveal` · **`cinema3d.ts` 3D 舞台**）
   - **视觉舞台**：承接上镜 3D 舞台，一枚青色方框新样本 $x$ 落入超平面负侧并闪现珊瑚警示环；随即从旧法向量 $\theta$ 末端平滑伸出青色增量矢量 $\alpha x$，矢量三角形闭合生成亮绿新法向量 $\theta' = \theta + \alpha x$，同时与之正交的半透明超平面丝滑旋转跨越方框 $x$，将警示环交叉渐变为稳固青绿光环。
   - **双语锚点**：在线更新 · Online Step | 向量加法 · θ' = θ + αx | 超平面旋转 · Hyperplane Snaps Across

7. **`l04_07_perceptron_nonseparable_question`**（`question` · **提问镜 #1**）
   - **视觉舞台**：二维平面先演示夹角与点积弧线（夹角 $< 90^\circ$ 点积正、$> 90^\circ$ 点积负），随即点云平滑切换为四枚经典 XOR 对角交错样本（右上与左下为青方框，左上与右下为珊瑚圆圈），一条金色试探直线左右反复摆动却始终至少错分一个点。主体止于 `y=775`，为 `(960, 843)` 预留净空；口播结束后定格并挂载 `180f / 3.0s` `#FFD43B` 倒计时圆弧。
   - **双语锚点**：点积夹角 · Dot Product Angle | 异或构型 · XOR Pattern | 思考时间 · Pause & Think

8. **`l04_08_minsky_xor_and_annealing`**（`reveal` · **`cinema3d.ts` 3D 舞台**）
   - **视觉舞台**：XOR 平面微微倾斜进入 3D 视角，展示任何一条单层线性超平面都会在四个对角点间永动摇摆、无法停歇；右侧同步绘出学习率衰减阶梯曲线 $\alpha_t \downarrow 0$，随着步幅收缩，摆动振幅渐趋静止，并清晰标注 1950s–1960s 历史脉络与 Marvin Minsky 临界观察。
   - **双语锚点**：线性不可分 · Non-Separable XOR | 学习率衰减 · Annealing α | 停训选择 · Stopping Choice

9. **`l04_09_why_not_in_practice`**（`prose`）
   - **视觉舞台**：左右双区对照（无卡片框）：左侧感知机硬阶跃输出冷冰冰的 `{0, 1}` 尖锐跳变，顶部概率标尺灰暗熄灭；右侧逻辑回归平滑 Sigmoid 曲面散发柔和绿光，在边界附近连续给出 `0.15 -> 0.50 -> 0.85` 校准概率，点明感知机缺乏概率与极大似然解释。
   - **双语锚点**：纯几何切分 · Purely Geometric | 缺少概率解释 · No Probabilistic View | 平滑对照 · Smooth Logistic

10. **`l04_10_mystery_of_shared_updates`**（`prose`）
    - **视觉舞台**：黑板中央三束微光流带（线性回归高斯钟形、逻辑回归伯努利双柱、感知机硬阶跃）向右汇聚至同一条悬浮金色更新式 `\theta_j := \theta_j + \alpha (y^{(i)} - h_\theta(x^{(i)})) x_j^{(i)}`，光束在交汇处化作一枚缓缓旋转的半透明棱镜轮廓，自然开启指数族揭秘。
    - **双语锚点**：高斯假设 · Gaussian | 伯努利假设 · Bernoulli | 共同母体 · Unified Origin

---

## 第二部分 · 指数族分布：一张母公式的解剖与伯努利证明（镜 11–20）

> 原录 `[00:14:29–00:28:15]` · `main_notes.txt` §3.1 pp. 30–31。镜 `#12`/`#19` 引入标志性 `cinema3d.ts` 指数族光学棱镜与对数配分曲面。无暖纸切面、无提问镜。

11. **`l04_11_exp_family_master_form`**（`reveal`）
    - **视觉舞台**：纯黑中央单个 `g.tex` 以优雅 `write: 0 -> 1` 书写全片母方程：`p(\textcolor{cyan}{y};\textcolor{gold}{\eta}) = \textcolor{green}{b(y)}\exp\left(\textcolor{gold}{\eta}^T \textcolor{cyan}{T(y)} - \textcolor{purple}{a(\eta)}\right)`；下方左右微缩呈现连续曲线（PDF）与离散立柱（PMF），强调输出变量统一记作 `y`。
    - **双语锚点**：指数族母式 · Exponential Family | 连续密度 · PDF | 离散分布 · PMF

12. **`l04_12_four_building_blocks`**（`prose` · **`cinema3d.ts` 核心 3D 舞台 #2 · 棱镜初现**）
    - **视觉舞台**：上方保留分色母公式，随着讲解逐一聚光点亮四个构件并压暗其余项至 `0.22`：金色 `\eta`（自然参数）、青色 `T(y)`（浮现 `T(y)=y` 标签）、绿色 `b(y)`（纯 `y` 防火墙标出不含 `\eta`）、紫色 `a(\eta)`（纯 `\eta` 防火墙标出不含 `y`）；下方悬停一座半透明三维棱镜蓄势待发。
    - **双语锚点**：自然参数 · Natural Parameter η | 充分统计量 · Sufficient Statistic T(y) | 基础测度 · Base Measure b(y)

13. **`l04_13_log_partition_normalizer`**（`reveal`）
    - **视觉舞台**：上方单个 `g.tex` 相位互斥改写为分式 `p(y;\eta) = \frac{b(y)\exp(\eta^T T(y))}{\textcolor{purple}{\exp(a(\eta))}}`；下方左侧展示未归一化面积为 `Z(\eta) > 1` 的发光密度曲线，随着紫色分母 `Z(\eta) = e^{a(\eta)}` 向下压平缩放，曲线下面积精确锁定为亮绿 `1.00`，同步写出 `\log Z(\eta) = a(\eta)`。
    - **双语锚点**：配分函数 · Partition Function Z(η) | 面积归一 · Integrates to 1 | 对数配分 · Log-Partition a(η)

14. **`l04_14_shape_matching_and_families`**（`prose`）
    - **视觉舞台**：左侧用微缩维度标尺展示 `\eta^T T(y)` 标量/向量内积匹配（标量 `1×1` 平滑伸缩为向量 `k×1`）；右侧展示固定 `(T, a, b)` 骨架后，拖动金色滑块改变 `\eta`，同一分布族内连续泛起一族流畅的曲线波纹。
    - **双语锚点**：维度匹配 · Dimension Match | 固定骨架 · Fixed (T, a, b) | 模式匹配 · Pattern Matching

15. **`l04_15_bernoulli_if_else_pmf`**（`prose`）
    - **视觉舞台**：左区展示二值 `y ∈ {0, 1}` 两根 `g.gradRect` 渐变概率柱（高度 `1-φ` 与 `φ`）；右区单个 `g.tex` 书写 `p(y;\phi) = \phi^y (1-\phi)^{1-y}`，依次演示开关切换：`y=1` 时右因子化作 `1` 留 `\phi`，`y=0` 时左因子化作 `1` 留 `1-\phi`，直观诠释数学版 `if-else`。
    - **双语锚点**：伯努利分布 · Bernoulli(φ) | 二值输出 · y ∈ {0, 1} | 数学分支 · Compact if-else

16. **`l04_16_bernoulli_exp_log_massage`**（`prose`）
    - **视觉舞台**：居中单次 `g.tex` `aligned` 丝滑逐行展开代数变形：外层套上发光金括号 `\exp(\log(\cdot))` → 拆幂为和 `\exp(y\log\phi + (1-y)\log(1-\phi))` → 合并 `y` 项得 `\exp\left(\log\frac{\phi}{1-\phi}\cdot y + \log(1-\phi)\right)`，移动项用柔和弧线视觉追踪去向。
    - **双语锚点**：指数对数恒等 · exp(log(·)) | 拆幂为和 · Product to Sum | 合并同类项 · Group y Terms

17. **`l04_17_bernoulli_pattern_match`**（`reveal`）
    - **视觉舞台**：上下并行展示伯努利变形结果与指数族母公式，四条纤细 `g.bezier` 对齐光丝精准连线配对：`1 ↔ b(y)`（绿）、`\log\frac{\phi}{1-\phi} ↔ \eta`（金）、`y ↔ T(y)`（青）、`-\log(1-\phi) ↔ a(\eta)`（紫），每配对一对即点亮柔和光晕。
    - **双语锚点**：基础测度 · b(y) = 1 | 对数几率 · η = log(φ/(1−φ)) | 精确配对 · Exact Match

18. **`l04_18_sigmoid_emerges_from_bernoulli`**（`reveal`）
    - **视觉舞台**：左区单个 `g.tex` 逐步反解 `\eta = \log\frac{\phi}{1-\phi} \implies e^\eta = \frac{\phi}{1-\phi} \implies \phi = \frac{1}{1+e^{-\eta}}`；右区同步从 `\eta ∈ (-6, 6)` 实时描出晶莹发光的绿金 Sigmoid 曲线，一枚光点滑过 `(0, 0.5)`，呼应逻辑回归绝非拍脑袋凑出。
    - **双语锚点**：反解自然参数 · Invert η → φ | Sigmoid 涌现 · Sigmoid Emerges | 绝非巧合 · No Accident

19. **`l04_19_bernoulli_log_partition`**（`number` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：左区单个 `g.tex` 代回消去 `\phi`：`a(\eta) = -\log\left(1 - \frac{1}{1+e^{-\eta}}\right) = \log(1 + e^\eta)`；右区绘出紫色柔和发光的 Softplus 曲线 `a(\eta)=\log(1+e^\eta)`（`\eta=0` 处高 `\log 2 ≈ 0.693`，左渐近 `0`，右渐近斜率 `1` 直线），展现严格向上弯曲的凸形。
    - **双语锚点**：消去规范参数 · Pure Function of η | Softplus 曲线 · a(η) = log(1 + e^η) | 伯努利完证 · Bernoulli Verified

20. **`l04_20_canonical_vs_natural_bridge`**（`prose`）
    - **视觉舞台**：纯黑底居中绘制一条简洁的三站翻译流带（`g.zoomRibbon`）：常规参数（左）→ 指数族变形与模式匹配（中）→ 自然参数 `\eta` 与纯函数 `a(\eta)`（右）；左侧标牌从 `\phi`（伯努利）平滑交叉淡入为 `\mu`（高斯），自然过渡到下一组证明。
    - **双语锚点**：常规参数 · Canonical Parameter | 双向映射 · Two-Way Link | 高斯验证 · Verify Gaussian

---

## 第三部分 · 高斯、分布图谱与指数族的三大数学奇迹（镜 21–30）

> 原录 `[00:28:18–00:40:30]` · `main_notes.txt` §3.1 pp. 31–32。镜 `#24` 为全片第 2 处 `#F2F1EC` 暖纸切面（间距 21 镜 ≈ 13 分钟，`Ma & Ng, CS229 Notes §3.1`）；镜 `#25`/`#29` 启用 `cinema3d.ts` 展示光学棱镜全图谱与三维凸对数配分曲面；镜 `#27` 为全片第 2 个提问镜（`(960, 843)` 留空）。

21. **`l04_21_gaussian_fixed_variance_setup`**（`prose`）
    - **视觉舞台**：左区绘制几条不同方差的高斯钟形曲线，展示无论 `\sigma^2` 如何缩放，最佳回归中心 `\mu` 位置不变，随即平滑锁定单位方差 `\sigma^2 = 1` 的标准青色钟形；右区单个 `g.tex` 书写 `p(y;\mu) = \frac{1}{\sqrt{2\pi}}\exp\left(-\frac{1}{2}(y-\mu)^2\right)`。
    - **双语锚点**：固定方差 · Fixed Variance σ² = 1 | 规范均值 · Canonical Mean μ | 高斯密度 · Gaussian PDF

22. **`l04_22_gaussian_square_expansion`**（`prose`）
    - **视觉舞台**：中央单个 `g.tex` `aligned` 优雅展开平方指数：`-\frac{1}{2}(y-\mu)^2 = -\frac{1}{2}y^2 + \mu y - \frac{1}{2}\mu^2`；随后纯 `y` 项 `e^{-y^2/2}` 化作绿色光团优雅滑移至前端与 `\frac{1}{\sqrt{2\pi}}` 汇合，清晰拆分出 `b(y)` 与 `\exp(\mu y - \frac{1}{2}\mu^2)`。
    - **双语锚点**：完全平方展开 · Expand Square | 拆分纯 y 项 · Factor Out y² | 指数结构 · Exponential Form

23. **`l04_23_gaussian_pattern_match`**（`reveal`）
    - **视觉舞台**：上下对位连线锁定高斯四构件：`b(y) = \frac{1}{\sqrt{2\pi}}e^{-y^2/2}`（绿）、`T(y) = y`（青）、`\eta = \mu`（金，突出恒等映射 `1:1`）、`a(\eta) = \frac{1}{2}\eta^2`（紫）；右下角顺滑描出干净的紫色二次抛物线 `a(\eta) = \eta^2/2`。
    - **双语锚点**：恒等自然参数 · η = μ | 二次配分 · a(η) = η²/2 | 高斯完证 · Gaussian Verified

24. **`l04_24_bernoulli_gaussian_comparison`**（`number` · **暖纸切面 #2**）
    - **视觉舞台**：平滑切入 `#F2F1EC` 暖纸文献切面（`1px #C8C6BE` 细框，宽 84%，底止 `y=860`，右下角署 `Ma & Ng, CS229 Notes §3.1`）：并排对照伯努利与固定方差高斯的 `b(y)`、`T(y)`、`\eta`、`a(\eta)` 四行精确公式；底部补注一行极简说明未知方差时 `\eta = (\eta_1, \eta_2)^T \in \mathbb{R}^2$ 依然归属指数族。
    - **双语锚点**：双族对照 · Bernoulli vs. Gaussian | 未知方差 · Unknown σ² → η ∈ ℝ² | 统一母体 · Same Template

25. **`l04_25_exp_family_zoo_prism`**（`prose` · **`cinema3d.ts` 核心 3D 舞台 #2 · 指数族棱镜全展**）
    - **视觉舞台**：回归纯黑底，`cinema3d.ts` 旋转三维透明棱镜居中悬停：左侧一束白金母公式光线 `p(y;\eta)=b(y)\exp(\eta^T T(y)-a(\eta))` 射入棱镜，右侧折射出六道绚丽克制的光谱流带与微缩真实分布轮廓：高斯（`\mathbb{R}`）、伯努利（`\{0,1\}`）、泊松（计数柱）、伽马与指数分布（`\mathbb{R}_{>0}`，特别以亮框区分“指数分布 ≠ 指数族”）、贝塔与狄利克雷（概率单纯形）、多项分布（`k` 类）。
    - **双语锚点**：泊松计数 · Poisson (Counts) | 伽马与指数 · Gamma / Exponential | 贝塔与狄利克雷 · Beta / Dirichlet

26. **`l04_26_mle_concavity_nll_convexity`**（`reveal`）
    - **视觉舞台**：左右镜像翻转的优雅曲线动画：左侧绘出关于 `\eta` 严格向下弯曲的青金对数似然拱顶（MLE 凹函数，唯一顶峰标亮）；中央一条翻转弧线将其上下倒置，右侧化作亮绿严格向上弯曲的负对数似然大碗（NLL 凸函数，`a(\eta) - \eta^T T(y) - \log b(y)`），唯一谷底零局部陷阱。
    - **双语锚点**：极大似然凹性 · Concave MLE | 负对数似然凸性 · Convex NLL | 零局部陷阱 · Global Optimum

27. **`l04_27_log_partition_moments_question`**（`question` · **提问镜 #2**）
    - **视觉舞台**：纯黑底左侧呈现繁杂的传统积分表达式 `\int_{-\infty}^{\infty} y\,p(y;\eta)\,dy` 微微暗淡，右侧紫金辉光托起简洁的对数配分函数 `a(\eta)`，一条空白运算算子槽从 `a(\eta)` 指向 `\mathbb{E}[y]` 与 `\operatorname{Var}(y)`。主体止于 `y=775`，为 `(960, 843)` 预留净空；口播结束后定格并挂载 `180f / 3.0s` `#FFD43B` 倒计时圆弧。
    - **双语锚点**：避开复杂积分 · Skip Integration | 对数配分秘密 · Power of a(η) | 思考时间 · Pause & Think

28. **`l04_28_derivatives_of_log_partition`**（`reveal`）
    - **视觉舞台**：空白算子槽点亮为金色微分符号 `\frac{\partial}{\partial \eta}` 与 `\frac{\partial^2}{\partial \eta^2}`，中央单个 `g.tex` 呈现 `\mathbb{E}[y;\eta] = \frac{\partial a(\eta)}{\partial \eta},\quad \operatorname{Var}(y;\eta) = \frac{\partial^2 a(\eta)}{\partial \eta^2}`；下方双路实测闪验：高斯 `\frac{1}{2}\eta^2 \to \eta \to 1`，伯努利 `\log(1+e^\eta) \to \phi \to \phi(1-\phi)`，每条曲线切线斜率与曲率动态验证。
    - **双语锚点**：一阶导得均值 · a'(η) = E[y] | 二阶导得方差 · a''(η) = Var(y) | 微分代积分 · Differentiate Not Integrate

29. **`l04_29_hessian_and_convexity_proof`**（`reveal` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：`cinema3d.ts` 旋转展示二维自然参数 `(\eta_1, \eta_2)` 上的三维紫青凸碗曲面 `a(\eta)`，曲面任一点切平面贴合碗底向外张开，上方单个 `g.tex` 给出向量推广 `\nabla_\eta a(\eta) = \mathbb{E}[T(y)]` 与 `\nabla^2_\eta a(\eta) = \operatorname{Cov}(T(y)) \succeq 0`，半正定曲率锁死全碗向上弯曲。
    - **双语锚点**：梯度即期望 · ∇a(η) = E[T(y)] | Hessian 即协方差 · ∇²a(η) = Cov(T(y)) ⪰ 0 | 凸性根源 · Proof of Convexity

30. **`l04_30_from_y_alone_to_inputs_x`**（`prose`）
    - **视觉舞台**：纯黑底右侧发光的指数族分布 `p(y;\eta)` 原本孤立悬停；随着画面缓缓左移，一束青色特征向量 `x` 与金色参数 `\theta` 从左侧步入舞台，一条发光线性连杆将 `\theta^T x` 精准卡扣接入 `\eta` 插槽，整个广义线性模型引擎瞬间通电启动。
    - **双语锚点**：接入特征 · Plug In Covariates x | 线性内积 · η = θᵀx | 广义线性模型 · Generalized Linear Models

---

## 第四部分 · 广义线性模型（GLM）：三条公理统一最小二乘与逻辑回归（镜 31–40）

> 原录 `[00:36:35–01:07:57]` · `main_notes.txt` §3.2 pp. 32–34。镜 `#39`/`#40` 为标志性 `cinema3d.ts` 双 GLM 数据生成三维舞台（高耸高斯钟形脊 & Sigmoid 概率幕墙与局部伯努利柱）。无暖纸切面、无提问镜。

31. **`l04_31_glm_store_visitors_motivation`**（`prose`）
    - **视觉舞台**：左侧列出真实特征向量图标与数值（促销、广告、天气、星期），经 `g.bezier` 连向右侧离散非负整数计数柱状图（每小时访客 `0, 1, 2, 3, 4, 5...` 的泊松分布轮廓），直观提出「如何把任意指数族装进监督学习工厂」。
    - **双语锚点**：访客计数 · Visitor Counts y ∈ ℤ≥0 | 泊松模型 · Poisson Distribution | 统一配方 · GLM Recipe

32. **`l04_32_three_glm_assumptions`**（`reveal`）
    - **视觉舞台**：纯黑底居中纵向整齐呈现三条高对比金青公理（无卡片框，用纤细金色竖线串联三个编号节点）：① `y \mid x;\theta \sim \operatorname{ExpFamily}(\eta)`；② `h_\theta(x) = \mathbb{E}[T(y)\mid x;\theta]`；③ `\eta = \theta^T x`（并在第三条右侧点亮琥珀柔光注记“设计选择”）。
    - **双语锚点**：指数族条件分布 · Assumption 1 | 期望输出 · Assumption 2 | 线性设计选择 · Design Choice η = θᵀx

33. **`l04_33_three_parameter_spaces`**（`reveal`）
    - **视觉舞台**：三层横向空间管道（`g.zoomRibbon` 平滑连接，彻底消除混淆）：左列金色 `\theta`（标亮旋转学习齿轮“唯一被训练的参数”）、中列青色 `\eta = \theta^T x`（标明“线性模型输出”）、右列绿色规范参数（`\mu` / `\phi` / `\lambda`），直观划清「模型 vs 分布」边界。
    - **双语锚点**：模型参数 · Model Params θ (Learned) | 自然参数 · Natural Param η | 规范参数 · Canonical (μ, φ, λ)

34. **`l04_34_response_and_link_functions`**（`prose`）
    - **视觉舞台**：聚焦中列 `\eta` 与右列均值 `\mu` 之间的双向弧线：上方亮绿正向箭头标注 `g(\eta) = \mathbb{E}[T(y);\eta] = \nabla_\eta a(\eta)`（规范响应函数），下方紫青反向箭头标注 `g^{-1}(\mu) = \eta`（规范连接函数），底部附一行极简 CS229 记号提示。
    - **双语锚点**：规范响应函数 · Canonical Response g(η) | 规范连接函数 · Canonical Link g⁻¹ | 梯度等价 · g = ∇a

35. **`l04_35_deriving_ols_from_glm`**（`reveal`）
    - **视觉舞台**：左区激活三层管道的「高斯」青色轨道；右区单个 `g.tex` `aligned` 四步瀑布般逐行写下：`h_\theta(x) = \mathbb{E}[y|x;\theta] = \mu = \eta = \theta^T x`，每一步右侧微光连回对应公理编号（② → 高斯均值 → ① → ③），恒等映射一览无余。
    - **双语锚点**：高斯 GLM · Gaussian GLM | 恒等响应 · Identity Response | 最小二乘 · Ordinary Least Squares

36. **`l04_36_deriving_logistic_from_glm`**（`reveal`）
    - **视觉舞台**：左区管道轨道平滑切换为「伯努利」绿紫光带；右区单个 `g.tex` `aligned` 四步同构演进：`h_\theta(x) = \mathbb{E}[y|x;\theta] = \phi = \frac{1}{1+e^{-\eta}} = \frac{1}{1+e^{-\theta^T x}}`，右侧同步浮现 Sigmoid 曲线高亮确认逻辑回归自然诞生。
    - **双语锚点**：伯努利 GLM · Bernoulli GLM | Sigmoid 响应 · Logistic Response | 逻辑回归 · Logistic Regression

37. **`l04_37_glm_training_universal_rule`**（`reveal`）
    - **视觉舞台**：上方单个 `g.tex` 展示极大似然目标 `\max_\theta \sum_{i=1}^{m} \log p(y^{(i)} \mid x^{(i)};\theta)`；下方高斯、伯努利、泊松三条流带穿过同一枚金色梯度算子，全部吐出同一条发光公式 `\theta_j := \theta_j + \alpha (y^{(i)} - h_\theta(x^{(i)})) x_j^{(i)}`，仅中间 `h_\theta(x^{(i)})` 随轨道动态变换颜色。
    - **双语锚点**：极大似然训练 · MLE Training | 统一梯度法则 · Universal Update Rule | 仅换假设函数 · Swap Only hθ(x)

38. **`l04_38_batch_gd_and_newton_qa`**（`prose`）
    - **视觉舞台**：左右双区对照（无卡片框）：左侧展示一阶批量梯度上升缓慢沿等高线前行，与金色二阶牛顿法大跨步直抵峰顶的步数对比（注明特征数 `< 几千` 时最常用）；右侧展示三条任务分流箭头：房价 → 高斯、二分类 → 伯努利、访客计数 → 泊松。
    - **双语锚点**：牛顿法二阶加速 · Newton's Method | 维数界限 · d < Few Thousand | 任务选分布 · Task Picks Family

39. **`l04_39_visualizing_glm_regression_3d`**（`reveal` · **`cinema3d.ts` 核心 3D 舞台 #3A · 高斯 GLM 生成脊**）
    - **视觉舞台**：`cinema3d.ts` 立体舞台：底面 `(x, y)` 平面上绘出青金斜线 `y = \theta^T x = \eta = \mu`，沿着斜线连续立起一座半透明青绿渐变的三维高斯钟形密度山脊（每个 `x` 切片都是单位方差 `\sigma^2 = 1` 的正态钟形）；若干发光数据粒子依次从钟形山脊随机滴落至底面成为观测散点，随后镜头拉起反向演示：仅保留底面散点，斜线自动摆动锁定最大似然位置。
    - **双语锚点**：均值斜线 · μ = η = θᵀx | 高斯密度脊 · Unit-Variance Gaussian Ridge | 极大似然反推 · MLE Reverse Fit

40. **`l04_40_visualizing_glm_classification_3d`**（`reveal` · **`cinema3d.ts` 核心 3D 舞台 #3B · 伯努利 GLM 幕墙**）
    - **视觉舞台**：`cinema3d.ts` 立体舞台：底面特征轴 `x` 经线性映射得到 `\eta = \theta^T x`，沿垂直方向升起晶莹绿金 Sigmoid 概率曲面幕墙 `\phi(x) = \frac{1}{1+e^{-\eta}}`（清晰标出 `\eta = 0 \to \phi = 0.5`）；在多个离散 `x` 处竖起一对高度为 `\phi` 与 `1-\phi` 的伯努利双柱并向上下 `y=1 / y=0` 轨道随机采样出散点，随后演示 MLE 从 0/1 散点反推最匹配 Sigmoid 曲线的 `\theta`。
    - **双语锚点**：Sigmoid 概率墙 · φ(x) = σ(θᵀx) | 局部伯努利采样 · Local Coin Flip | 反推决策边界 · Recover θ

---

## 第五部分 · 多分类 Softmax 回归：从多项分布 GLM 到 Logits 管线（镜 41–50）

> 原录 `[01:07:58–01:18:35]` · `main_notes.txt` §2.3 pp. 25–26 & 经典 GLM §3.3。镜 `#44`/`#46` 启用 `cinema3d.ts` 呈现 $\mathbb{R}^2$ 发光多边形决策区域与三维 Softmax 概率单纯形 $\Delta^2$；镜 `#48` 为全片第 3 个提问镜（`(960, 843)` 留空）；镜 `#49` 为全片第 3 处 `#F2F1EC` 暖纸切面（间距 25 镜 ≈ 15 分钟，`Ma & Ng, CS229 Notes §2.3 & §3.2`）。

41. **`l04_41_multiclass_problem_setup`**（`prose`）
    - **视觉舞台**：纯黑底二维平面 `(x_1, x_2)` 优雅浮现三簇鲜明几何点云：青色三角形、紫色正方形、绿色圆形（左下角极简双语标注对应邮件三分类示例：垃圾/个人/工作），镜头微微拉远示意三类只是直观切片，外圈隐约浮现多类星群代表可扩展至数千类。
    - **双语锚点**：多分类问题 · Multiclass y ∈ {1,…,k} | 三类几何点云 · Triangles · Squares · Circles | 任意类数 · Scales to k Classes

42. **`l04_42_one_hot_and_multinomial`**（`prose`）
    - **视觉舞台**：左侧动态演示三类图形分别编码为三维独热列向量 `[1, 0, 0]^T`、`[0, 1, 0]^T`、`[0, 0, 1]^T`（唯一 `1` 位发亮，其余 `0` 位沉暗）；右侧并列三根高度之和精确锁死 `1.00` 的多项分布概率柱 `\phi_1, \phi_2, \phi_3`，拖动任一柱高时其余两柱联动守恒。
    - **双语锚点**：独热编码 · One-Hot Vector {0,1}ᵏ | 多项分布 · Multinomial(φ₁,…,φₖ) | 概率守恒 · Σφᵢ = 1

43. **`l04_43_per_class_parameters_matrix`**（`prose`）
    - **视觉舞台**：左侧二分类单根金色向量 `\theta` 平滑分裂成三根分色列向量 `\theta_\triangle`（青）、`\theta_\square`（紫）、`\theta_\circ`（绿），向右整齐排布并框合成一张微缩 `n × k` 参数矩阵 `\Theta`；底部输入特征向量 `x` 依次与三列做内积发光弹出三个线性得分。
    - **双语锚点**：逐类参数 · Per-Class Vector θc | 参数矩阵 · n × k Matrix Θ | 线性得分 · θcᵀx

44. **`l04_44_class_halfplanes_voronoi`**（`reveal` · **`cinema3d.ts` 核心 3D 舞台 #4A · 发光 Voronoi 决策区域**）
    - **视觉舞台**：二维平面 `(x_1, x_2)` 微微抬升至微俯视三维视角：依次亮起三条带方向箭头的单类零等高线 `\theta_\triangle^T x = 0`（青）、`\theta_\square^T x = 0`（紫）、`\theta_\circ^T x = 0`（绿），随即按最高得分 `\arg\max_c \theta_c^T x` 将平面平滑染成三块清透半透明发光多边形区域（青/紫/绿 Voronoi 式线性领地），交界射线精准相交。
    - **双语锚点**：类半平面 · Half-Planes θcᵀx = 0 | 胜者领地 · Linear Decision Regions | 最大得分 · argmax θcᵀx

45. **`l04_45_two_issues_with_raw_logits`**（`prose`）
    - **视觉舞台**：在方框领地内点亮一枚金色测试点 `x`，右侧立刻弹出三根正负交错的实数柱状图（Logit 空间）：方框 `+2.1`（紫）、圆圈 `+0.3`（绿）、三角 `-1.4`（青）；在负值柱下与总和 `1.0` 处浮现两处珊瑚警示标记，直观暴露「可负且越界」「和不为 1」两大障碍。
    - **双语锚点**：Logit 空间 · Raw Logits t ∈ ℝᵏ | 障碍一 · Not in [0, 1] | 障碍二 · Sum ≠ 1

46. **`l04_46_exp_and_normalize_softmax`**（`reveal` · **`cinema3d.ts` 核心 3D 舞台 #4B · 概率单纯形投影**）
    - **视觉舞台**：左半展示三阶段丝滑变形柱状图：Logits `t_c` → 指数化 `\exp(t_c) > 0`（负柱跃至零上正区间、高柱拉大优势）→ 归一化 `\phi_i = \frac{\exp(\theta_i^T x)}{\sum_{j=1}^k \exp(\theta_j^T x)}`（总和压合至 `1.00`）；右半 `cinema3d.ts` 同步展示三维第一卦限中一块倾斜悬浮的发光正三角形——二维概率单纯形 `\Delta^2`（三顶点为 `(1,0,0)`、`(0,1,0)`、`(0,0,1)`），归一化射束精准将正卦限点投影落于单纯形面上！
    - **双语锚点**：指数保正 · exp(tc) > 0 | 归一求和 · Normalize to 1 | 概率单纯形 · Probability Simplex Δ²

47. **`l04_47_multinomial_as_exp_family`**（`reveal`）
    - **视觉舞台**：上方单个 `g.tex` `aligned` 展示多项分布向指数族的严谨变形：用 `\phi_k = 1 - \sum_{i=1}^{k-1}\phi_i` 与 `(T(y))_i = \mathbf{1}\{y=i\} \in \mathbb{R}^{k-1}` 写出 `b(y)=1`、`\eta_i = \log(\phi_i/\phi_k)`（`i=1\dots k-1`，约定 `\eta_k=0`）及 `a(\eta) = \log\left(1+\sum_{j=1}^{k-1}e^{\eta_j}\right)`；下方纤细连接线展示反解 `\phi_i = \frac{e^{\eta_i}}{\sum_{j=1}^k e^{\eta_j}}` 精确命中 Softmax！
    - **双语锚点**：多项指数族 · Multinomial Exp-Family | k−1 充分统计量 · T(y) ∈ ℝᵏ⁻¹ | 基准约定 · ηk = 0

48. **`l04_48_softmax_overparam_question`**（`question` · **提问镜 #3**）
    - **视觉舞台**：中央单个 `g.tex` 悬停完整 Softmax 分式，所有 `k` 组参数位置同时浮现一枚柔和发光的同步平移项 `(\theta_i - \textcolor{gold}{c})^T x`；左右两侧并排显示「`k` 组参数矩阵」与「`k-1` 组参数 + `\theta_k = \vec{0}`」。主体止于 `y=775`，为 `(960, 843)` 预留净空；口播结束后定格并挂载 `180f / 3.0s` `#FFD43B` 倒计时圆弧。
    - **双语锚点**：过参数化 · Over-Parameterization | 全局平移 · Shift θᵢ − c | 思考时间 · Pause & Think

49. **`l04_49_shift_invariance_and_theta_k_zero`**（`reveal` · **暖纸切面 #3**）
    - **视觉舞台**：平滑切入 `#F2F1EC` 暖纸文献切面（`1px #C8C6BE` 细框，宽 84%，底止 `y=860`，右下角署 `Ma & Ng, CS229 Notes §2.3 & §3.2`）：清晰演示公因子 `e^{-c^T x}` 从分子分母同步提取并优雅划掉约去，取 `c = \theta_k` 得 `\theta_k = \vec{0}`；下半部特例框展示 `k = 2, \theta_2 = \vec{0}` 一步坍缩为 `\phi_1 = \frac{1}{1+e^{-\theta_1^T x}}`（二分类逻辑回归）。
    - **双语锚点**：平移不变性 · Shift Invariance | 固定基准类 · Pin θk = 0 | 退化特例 · k = 2 → Logistic

50. **`l04_50_dual_views_converge`**（`prose`）
    - **视觉舞台**：回归纯黑底，左侧两条微光流带（上路：GLM 多项分布三公理；下路：几何半平面 + Logits 管线）平滑收束汇合至中央发光的 Softmax 核心方程，随后向右延展出一条待填满的金色损失轨道，自然过渡至交叉熵训练。
    - **双语锚点**：殊途同归 · Two Paths, One Formula | GLM 视角 · GLM View | 管线视角 · Logits Pipeline

---

## 第六部分 · 交叉熵损失、极大似然梯度与统一大一统图景（镜 51–60）

> 原录 `[01:18:35–01:21:53]` · `main_notes.txt` §2.3 pp. 26–27 Eqs. 2.12–2.19 & Ch. 4 过渡。镜 `#51`/`#53`/`#55`/`#57`/`#59` 持续深化 `cinema3d.ts` 概率单纯形、Voronoi 实时梯度下降联动与终章指数族棱镜大一统。无暖纸切面、无提问镜。

51. **`l04_51_true_vs_predicted_distribution`**（`prose` · **`cinema3d.ts` 3D 单纯形舞台**）
    - **视觉舞台**：左半并列展示两组概率柱状图：模型预测分布 `\hat{p}`（三柱高低错落，和为 1）与真实三角形样本的独热目标分布 `p`（三角柱高 `1.0`，其余两柱为 `0`）；右半 `cinema3d.ts` 三维概率单纯形 `\Delta^2` 上同步亮起内部预测光点 `\hat{p}` 与三角形顶点 `e_\triangle = (1,0,0)`，一条柔和金弧连接两点示意“拉近距离”。
    - **双语锚点**：预测分布 · Predicted p̂(y|x) | 独热目标 · One-Hot Target p(y) | 拉近顶点 · Pull Toward Vertex

52. **`l04_52_cross_entropy_definition`**（`reveal`）
    - **视觉舞台**：上方单个 `g.tex` 书写交叉熵定义 `H(p, \hat{p}) = -\sum_{c=1}^{k} \textcolor{cyan}{p(c)} \log \textcolor{green}{\hat{p}(c)}`；下方绘制平滑下降的珊瑚色负对数曲线 `-\log q`（`q ∈ (0, 1]`），直观展示当预测概率 `q \to 1` 时惩罚归 `0`，当 `q \to 0` 时惩罚冲向 `+\infty`。
    - **双语锚点**：交叉熵 · Cross-Entropy H(p, p̂) | 非负惩罚 · Non-Negative Loss | 吻合归零 · Zero at Exact Match

53. **`l04_53_one_hot_collapse_to_nll`**（`reveal` · **`cinema3d.ts` 3D 单纯形舞台**）
    - **视觉舞台**：上方单个 `g.tex` 展开三项和式 `-1\cdot\log\hat{p}_\triangle - 0\cdot\log\hat{p}_\square - 0\cdot\log\hat{p}_\circ`，后两项乘 `0` 瞬间化作微尘消散，整式干脆坍缩为 `\ell_{\text{ce}}(t, y) = -\log\frac{\exp(\theta_y^T x)}{\sum_{j=1}^k \exp(\theta_j^T x)}`；底部亮起金色等号徽标连接「交叉熵 = 负对数似然」。
    - **双语锚点**：独热坍缩 · One-Hot Collapse | 单项存活 · −log p̂(y_true) | 极大似然等价 · Equals NLL

54. **`l04_54_dataset_nll_objective`**（`prose`）
    - **视觉舞台**：单样本 `\ell_{\text{ce}}` 复制汇流成全训练集目标 `\ell(\theta) = \sum_{i=1}^{m} \ell_{\text{ce}}\big((\theta_1^T x^{(i)}, \dots, \theta_k^T x^{(i)}), y^{(i)}\big)`（单个 `g.tex`），下方以微缩平滑凸碗剪影呼应承袭自指数族的全局凸性，零局部极小陷阱。
    - **双语锚点**：总损失函数 · Dataset Loss ℓ(θ) | 现代接口 · Softmax Cross-Entropy | 全局凸面 · Globally Convex

55. **`l04_55_clean_logit_gradient`**（`reveal` · **`cinema3d.ts` 3D 单纯形舞台**）
    - **视觉舞台**：上方单个 `g.tex` 写下惊艳简洁的 Logit 梯度 `\frac{\partial \ell_{\text{ce}}(t, y)}{\partial t_i} = \textcolor{green}{\phi_i} - \textcolor{cyan}{\mathbf{1}\{y = i\}}` 与向量式 `\frac{\partial \ell_{\text{ce}}}{\partial t} = \phi - e_y`；下方概率柱与 3D 单纯形实时画出力矢量：真实类柱顶浮现向上绿箭头（负梯度推升得分），错误类柱顶浮现向下珊瑚箭头（正梯度压低得分）。
    - **双语锚点**：Logit 梯度 · ∂ℓ/∂t = φ − e_y | 推高真类 · Boost True Class | 压低误类 · Suppress Wrong Classes

56. **`l04_56_chain_rule_theta_gradient`**（`reveal`）
    - **视觉舞台**：中央单个 `g.tex` `aligned` 链式法则一步到位：`\frac{\partial \ell_{\text{ce}}}{\partial \theta_i} = \frac{\partial \ell_{\text{ce}}}{\partial t_i}\cdot\frac{\partial t_i}{\partial \theta_i} = (\phi_i - \mathbf{1}\{y=i\})\,x`，紧接着平滑扩写为全训练集梯度 `\nabla_{\theta_i}\ell(\theta) = \sum_{j=1}^{m}(\phi_i^{(j)} - \mathbf{1}\{y^{(j)}=i\})\,x^{(j)}`（Eq. 2.19），突出乘数 `x` 与误差差值。
    - **双语锚点**：链式法则 · Chain Rule | 参数梯度 · (φᵢ − 1{y=i}) x | 梯度下降就绪 · Ready for GD / SGD

57. **`l04_57_softmax_gd_in_action`**（`number` · **`cinema3d.ts` 双联旗舰舞台**）
    - **视觉舞台**：左右 50/50 实时耦合动画！左区二维平面 `(x_1, x_2)` 中三块发光 Voronoi 决策区域随迭代步数 `Iter 0 -> 20 -> 50 -> 100` 平滑旋转调整，逐步将三角、方框、圆圈完美收入各自领地；右区 `cinema3d.ts` 三维概率单纯形 `\Delta^2` 上，测试样本预测光点沿平滑轨迹跃向正确顶点，下方微缩交叉熵损失曲线顺滑触底。
    - **双语锚点**：边界收敛 · Decision Regions Converge | 单纯形追踪 · Simplex Trajectory | 损失落底 · Cross-Entropy Drops

58. **`l04_58_universal_update_echo`**（`reveal`）
    - **视觉舞台**：纯黑底居中上下四行工整对齐（单个 `g.tex` `aligned`），展示感知机、最小二乘、逻辑回归与 Softmax 四条更新式；四行之中共用结构 `\textcolor{gold}{(y - h_\theta(x))\,x}` 同步绽放温润金光，左侧标注各自对应分布，呼应开篇悬念彻底闭环。
    - **双语锚点**：四式同构 · Four Rules, One Core | 误差乘特征 · (Target − Pred) · x | 悬念闭环 · Mystery Solved

59. **`l04_59_unified_glm_atlas`**（`reveal` · **`cinema3d.ts` 终章 3D 棱镜大一统**）
    - **视觉舞台**：`cinema3d.ts` 终章宏大视角：金色线性引擎 `\eta = \theta^T x` 射入旋转三维指数族棱镜，四道清晰发光主谱线（高斯 → OLS、伯努利 → Logistic、泊松 → Count GLM、多项 → Softmax）同步展翼，每一道末端优雅标出规范响应 `g(\eta) = \nabla_\eta a(\eta)` 与凸 NLL 护盾。
    - **双语锚点**：广义线性大一统 · Unified GLM Machine | 四大特例 · OLS · Logistic · Poisson · Softmax | 凸优化保证 · Guaranteed Convexity

60. **`l04_60_discriminative_to_generative_bridge`**（`prose`）
    - **视觉舞台**：纯黑丝绒画布柔和收静：左侧青金发光箭头 `x \longrightarrow p(y|x)` 汇总今天与前两讲全部判别式模型并缓缓柔暗；右侧浮现两团尚未完全显形的双峰多元高斯轮廓 `p(x|y)` 与先验 `p(y)`，一枚微光贝叶斯反转箭头静静亮起，沉稳落幕。
    - **双语锚点**：判别式学习 · Discriminative p(y|x) | 生成式预告 · Generative p(x|y), p(y) | 贝叶斯反推 · Bayes' Rule
