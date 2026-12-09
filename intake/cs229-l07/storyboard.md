# 分镜 · CS229 L07（泛化理论、偏差-方差权衡、双重下降、正则化与模型选择）

> **体量与风格**：6 幕 · 60 镜 · 60 fps · **CS229 Master Edition 英文教授原声 `gemini:Orus`**（`Vertex AI gemini-3.8-flash-tts`，~155 词/分，全片 ~6,630 英文词，总片长约 42–45 分钟 `master`）+ **100% 纯英文零中文画布（`on_screen_terms: "en"`）** + 外挂双语字幕（`subtitle_mode: "external"`，`--no-subtitles` 无硬字幕母片 + Cloud STT 后置导出 `.en.srt`/`.zh.srt`/`.zh.vtt` 软封装）。100% 忠实于 Stanford CS229 Spring 2026 Lecture 6（主讲 **Chris Ré**，原录 `01:18:20` · 3,577 行）与官方课程笔记 `main_notes.pdf` Ch. 8（pp. 115–136）& Ch. 9（pp. 137–145）。
>
> **True 3B1B v4 视觉与排版硬纪律（Locked · Zero-Chinese-On-Screen）**：
> - **ZERO 画面中文（`on_screen_terms: "en"` / `[V4-NO-ON-SCREEN-CJK]`）**：1920×1080 视频画布与 3 处 300gsm 档案棉纸推导板（`g.paper`）内**严禁出现任何汉字**；画布只放纯几何动画、单次分色 `g.tex` 公式与极稀疏 1–3 英文词物件标注；中文 100% 仅存在于外挂/软封装字幕（`.zh.srt` / `.zh.vtt` / `zho mov_text`）。
> - **0 抖动锁定 2D 相机（`ampScale = 0, ampY = 0` / `[V4-BREATHE-JITTER]`）**：禁用一切正弦呼吸微晃与闲置抖动，静态阅读帧严格满足 `60-frame static-shimmer = 0`。
> - **4× 超采样无 Hinting 字体（`draw.ts`）**：所有文本与数学公式以 4× 离屏超采样渲染，消除慢速平移像素跳格。
> - **ZERO 杂乱文案（`[V4-TEXT-CLUTTER]`）**：0 左上角 PPT 标题/副标题/角标药丸、0 顶部闪烁横幅、0 底部三栏摘要横幅、0 `bilingualAnchor()`、0 `g.glass()`、0 灰线占位框、0 非纸卡 `>48` 字符解说句、0 `"Act N"`/`"Next:"` 报幕。
> - **单条 `g.tex` 与相位互斥**：每条公式合并为单次 `g.tex(...)` 调用并用 `\textcolor{${P.cyan}}{...}` 等分色联动；同位替换严格 `phaseSwap` 互斥；`write:` 干净由 `0 → 1.0`；全片底沿严守 **`y <= 880`**，`y = 890..1080` 保持纯黑字幕净空；**4 处提问镜（#14、#23、#32、#46）** 额外在 `(960, 843)` 为 `180f / 3.0s` `#FFD43B` 倒计时圆弧留足净空（口播未结束前严禁提前旋转）。
> - **恰好 3 处 300gsm 档案棉纸推导板（`g.paper` + `PAPER_INK`）**：
>   1. **Act 1 · 镜 09** `s09_training_vs_test_risk_plate`（`Ma & Ng, CS229 Notes, Ch. 8, pp. 115–116`）
>   2. **Act 3 · 镜 25** `s25_ridge_spectral_shrinkage_plate`（`Ré, CS229 Spring 2026 L6; Ma & Ng, Ch. 9.1, pp. 137–138`，距镜 09 间隔 16 镜 ≈ 11.5 分钟 `>> 5` 分钟）
>   3. **Act 6 · 镜 55** `s55_vc_uniform_convergence_plate`（`Vapnik; Ma & Ng, CS229 Notes, Ch. 8.3, pp. 131–136`，距镜 25 间隔 30 镜 ≈ 22 分钟 `>> 5` 分钟）

---

## Act 1 · The Generalization Puzzle: Overfitting, Underfitting & Sampling Randomness (Scenes 01–10)

> 对应原录 `[00:00:05–00:20:03]` + `main_notes.pdf` Ch. 8 pp. 115–121。含 **棉纸推导板 #1（镜 09）**，其余 9 镜均为纯黑 `#000000` 丝绒数学舞台。

1. **`s01_central_question`**（`prose`）
   - **视觉舞台**：纯黑 `#000000` 舞台，左侧浮现一团青色有限散点云 $S$（标 `Train S`），通过一条柔和金色 `g.bezier` 泛化桥投射至右侧未知星域（标 `Unseen Test`）。中段丝带自然分叉为四束微光几何轨迹预览全篇因果脉络：U 形偏差-方差曲线、特征值平移谱、双重下降双谷曲线与 VC 平面分割线，全部极简矢量无框呈现，底部 `y = 890..1080` 纯黑留空。
   - **On-Screen Labels (EN only)**：`Train S` | `Unseen Test` | `Generalization`

2. **`s02_true_quadratic_forward_model`**（`prose`）
   - **视觉舞台**：居中建立干净锁定 2D 坐标系（`x ∈ [0, 1]`, `y ∈ [0, 1.5]`，对齐 Notes Fig. 8.1）。一条柔亮金色二次抛物线 $h^*(x) = \theta_0 + \theta_1 x + \theta_2 x^2$ 平滑绘出，随后沿曲线各处竖直展开半透明高斯钟形噪声包络，逐点落下青色观测样本 $(x^{(i)}, y^{(i)})$，并拉出细珊瑚误差竖线 $\xi^{(i)}$。上方居中悬浮单次分色 `g.tex`：`y^{(i)} = \textcolor{gold}{h^*(x^{(i)})} + \textcolor{coral}{\xi^{(i)}},\;\; \xi^{(i)} \sim \mathcal{N}(0,\sigma^2)`。
   - **On-Screen Labels (EN only)**：`Ground Truth h*` | `Gaussian Noise`

3. **`s03_random_training_sets`**（`prose`）
   - **视觉舞台**：画面平滑分出三联并置坐标窗口（无边框仅极细坐标轴，`x` 横排三列），三格底层均刻有完全一致的虚线金色真抛物线 $h^*$。依次从上方总体分布弧线 $\mathcal{D}$ 垂落三批截然不同的随机样本点集 $S^{(1)}$、$S^{(2)}$、$S^{(3)}$（青/绿/紫三色点云）；右格短暂演示全部样本塌缩至单一点的病态采样警示涟漪后恢复正常随机抽样。
   - **On-Screen Labels (EN only)**：`S(1)` | `S(2)` | `S(3)`

4. **`s04_linear_underfitting_high_bias`**（`prose`）
   - **视觉舞台**：承接三联窗口，在 $S^{(1)}, S^{(2)}, S^{(3)}$ 上各自以最小二乘拟合出一条珊瑚红直线 $y = \theta_0 + \theta_1 x$，每格内亮起醒目的垂直残差面积阴影（直线与抛物线弓背的固定弯距）。后半镜合并为右侧大坐标系，样本数 $n$ 滚动飙升至 `10,000+` 且噪声 $\sigma \to 0$，拟合直线纹丝不动仍与抛物线保持巨大结构缺口，直观定格 `High Bias` / `Underfitting`。
   - **On-Screen Labels (EN only)**：`Linear Fit` | `High Bias` | `Underfitting`

5. **`s05_high_degree_overfitting_variance`**（`prose`）
   - **视觉舞台**：回到三联窗口，直线平滑形变为高次插值多项式（5 次 / 9 次曲线）精准穿过每一枚训练点（所有训练残差骤降为 `0`），却在点间剧烈震荡冲出上下边界。随后三幅高次曲线以半透明叠加方式汇入中央同一坐标系，在固定查询横坐标 $x_0$ 处拉起一条竖直探测线，展示三条曲线在同一点给出截然相反的极端预测值。
   - **On-Screen Labels (EN only)**：`Degree 5 / 9` | `Zero Train Error` | `High Variance`

6. **`s06_fitting_noise_not_signal`**（`prose`）
   - **视觉舞台**：左半屏保留 $S^{(1)}$ 拟合出的剧烈震荡 5 次曲线，将其原封不动覆盖到测试抽样 $S^{(2)}$ 上，每个测试点爆出刺眼珊瑚误差竖条；右半屏同步演示 Notes Fig. 8.6：随着训练点云密度激增，高次项系数 $\theta_3, \theta_4, \theta_5$ 柱条平滑归零，5 次曲线奇迹般收敛贴合金色真抛物线 $h^*$。单次 `g.tex` 写明 `\theta_5 = \theta_4 = \theta_3 = 0`。
   - **On-Screen Labels (EN only)**：`Noise Fit` | `Large n Recovery`

7. **`s07_just_right_inductive_bias`**（`prose`）
   - **视觉舞台**：三联窗口再次并行拟合二次模型，三条亮绿 `#2EC492` 抛物线几乎完全重叠并紧贴金色真曲线 $h^*$，仅保留微弱的不可避免观测残差线段。三格合为一体，在坐标轴上方点亮三条极简收敛轨迹叠加带，标注 `Inductive Bias`，展现匹配自由度时的稳定平衡。
   - **On-Screen Labels (EN only)**：`Quadratic Fit` | `Inductive Bias`

8. **`s08_classical_u_curve_and_interpolation`**（`reveal`）
   - **视觉舞台**：全屏经典 U 形偏差-方差权衡舞台（对齐 Notes Fig. 8.8）：横轴模型复杂度 $d$（标定最优竖虚线 $d^*$），纵轴误差。亮青下降曲线 $\mathrm{Bias}^2$ 在 $d \ge d^*$ 后平滑归零，珊瑚上升曲线 $\mathrm{Variance}$ 持续抬升，金色总测试误差曲线画出清晰 U 谷；右侧竖直虚线标出 `Interpolation`（训练误差归零点），并在远右侧黑暗留白区微微透出一抹悬念光晕，预告现代过参数化反转。
   - **On-Screen Labels (EN only)**：`Bias^2` | `Variance` | `Test Error` | `Interpolation`

9. **`s09_training_vs_test_risk_plate`**（`number` · **300gsm 档案棉纸推导板 #1**）
   - **视觉舞台**：平滑淡入全片第 1 处 300gsm 档案棉纸推导板 `g.paper([130, 95, 1660, 765])`（使用 `PAPER_INK` 墨黑、深青、深绿、暗红配色 + `g.booktabsRule` 细线，右下角署名 `Ma & Ng, CS229 Notes, Ch. 8, pp. 115-116`，绝对零汉字）。上半区单次 `g.tex` 书写经验风险 `J(\theta) = \frac{1}{n}\sum_{i=1}^n (y^{(i)} - h_\theta(x^{(i)}))^2`，中间用 `g.inkLine` 引出总体测试误差 `L(\theta) = \mathbb{E}_{(x,y)\sim\mathcal{D}}[(y - h_\theta(x))^2]`，下半区以钢笔水彩微图标出 `Generalization Gap = L(\theta) - J(\theta)` 与训练/测试误差归因对照。
   - **On-Screen Labels (EN only)**：`Empirical Risk` | `Population Risk` | `Generalization Gap`

10. **`s10_classification_wiggly_islands`**（`prose`）
    - **视觉舞台**：回到纯黑 `#000000` 舞台，左右双图对照二维分类平面（青色负类点 vs 珊瑚正类点）：左图呈现平滑优雅的连续决策边界曲线；右图过拟合分类器在数个噪声点周围硬挖出扭曲孤立的红蓝封闭小岛，一枚金色测试探针在岛缘微移 `dx` 即令颜色在青与珊瑚间瞬间跳变。
    - **On-Screen Labels (EN only)**：`Smooth Boundary` | `Overfit Islands`

---

## Act 2 · Exact Mathematical Decomposition: Noise, Bias Squared & Variance (Scenes 11–20)

> 对应原录 `[00:20:03–00:42:30]` + `main_notes.pdf` Ch. 8.1.1 pp. 122–123。本幕含 **提问镜 #1（镜 14）**，全程纯黑丝绒舞台与 `cinema3d.ts` 几何展开。

11. **`s11_thought_experiment_protocol`**（`prose`）
    - **视觉舞台**：纯黑舞台沿水平时间流绘出四步无框数学流水线：固定测试横坐标 $x$ 标尺 → 抽取随机训练集 $S = \{(x^{(i)}, y^{(i)})\}_{i=1}^n$ → 训练任意假设函数 $h_S$（黑盒优化流光节点） → 在 $x$ 处采样新观测 $y = h^*(x) + \epsilon$ 并绘出竖直平方误差方块 $(y - h_S(x))^2$。
    - **On-Screen Labels (EN only)**：`Fix x` | `Draw S` | `Fit h_S` | `Test Loss`

12. **`s12_two_independent_randomness_sources`**（`prose`）
    - **视觉舞台**：左右双源随机引擎可视化：左侧绘制复杂分叉随机变量 $h_S(x)$——由总体分布抽样出多份 $S$ 经梯度流优化产生起伏各异的预测值柱列；右侧绘制简洁对称的高斯钟形曲线 $\epsilon \sim \mathcal{N}(0, \sigma^2)$。中央用发光独立符号 `S \perp \epsilon`（单次 `g.tex`）标明两路随机源彻底独立。
    - **On-Screen Labels (EN only)**：`Random S` | `Independent Noise`

13. **`s13_no_realizability_assumption_needed`**（`prose`）
    - **视觉舞台**：绘出一片柔和青色闭合集合轮廓代表假设类 $\mathcal{H}$（线性函数族），将发光金色真函数点 $h^*$ 明确置于 $\mathcal{H}$ 外部！从 $h^*$ 向 $\mathcal{H}$ 投射一条垂直最短距离线段展示不可消除的逼近缺口；下方极简特征向量列高亮前两维、灰置其余无关维度，直观说明 $h^*$ 无需依赖全部特征或落入 $\mathcal{H}$。
    - **On-Screen Labels (EN only)**：`Hypothesis Class H` | `True h*` | `Misspecified`

14. **`s14_irreducible_noise_question`**（`question` · **提问镜 #1 · 180f 金色思考窗**）
    - **视觉舞台**：画布中上方（`y ∈ [180, 720]`）居中悬浮展开前的核心期望公式单次 `g.tex`：`\mathrm{MSE}(x) = \mathbb{E}_{S,\epsilon}\big[(\textcolor{coral}{\epsilon} + \textcolor{cyan}{h^*(x) - h_S(x)})^2\big]`，下方几何展开一个正方形面积图，左上角 $\epsilon^2$ 珊瑚块、右下角 $(h^* - h_S)^2$ 青色块、两块交叉矩形标为金色虚线待定区 `2\epsilon(h^* - h_S)`。下方 `(960, 843)` 绝对净空，口播结束定格后升起 `#FFD43B` `180f / 3.0s` 倒计时圆弧。
    - **On-Screen Labels (EN only)**：`Cross-Term` | `Noise Floor`

15. **`s15_peeling_off_sigma_squared`**（`reveal`）
    - **视觉舞台**：承接上镜面积展开图，Claim 8.1.1 单次 `g.tex` 于顶部书写：`\mathbb{E}[(A+B)^2] = \mathbb{E}[A^2] + \mathbb{E}[B^2]`（当 $A \perp B, \mathbb{E}[A]=0$）。两块交叉矩形平滑淡化为零并优雅消失，左上块定格为稳定珊瑚基座 `\sigma^2`（标 `Irreducible Noise`），右下块扩展为 `\mathbb{E}_S[(h^*(x) - h_S(x))^2]`。
    - **On-Screen Labels (EN only)**：`Claim 8.1.1` | `Irreducible Noise`

16. **`s16_long_run_average_predictor`**（`prose`）
    - **视觉舞台**：在二维坐标平面上连续叠加 `24` 条半透明青色曲线 $h_{S^{(1)}}, h_{S^{(2)}}, \dots, h_{S^{(24)}}$（各自在不同随机抽样 $S$ 上拟合），所有曲线在固定竖线 $x$ 处的预测点汇成一串垂直分布，它们的重心汇聚点点亮一条璀璨亮绿曲线 $\bar{h}(x) = \mathbb{E}_S[h_S(x)]$。单次 `g.tex` 清晰标出 `\bar{h}(x) = \mathbb{E}_S[h_S(x)]`。
    - **On-Screen Labels (EN only)**：`Ensemble of h_S` | `Average Predictor`

17. **`s17_add_and_subtract_hbar`**（`reveal`）
    - **视觉舞台**：一维数轴（竖直标尺于固定 $x$ 处）精准标出三个发光刻度：顶端金色 `h^*(x)`、中段亮绿 `\bar{h}(x)`、上下跳动的青点 `h_S(x)`。距离线段 $h^*(x) - h_S(x)$ 优雅拆分为固定常数段 `c = h^*(x) - \bar{h}(x)` 与零均值抖动段 `A = \bar{h}(x) - h_S(x)`；右侧同步演示二次展开的交叉项 `2c\,\mathbb{E}_S[\bar{h}(x)-h_S(x)] = 0` 淡出消零。
    - **On-Screen Labels (EN only)**：`Constant Gap` | `Zero-Mean Deviation`

18. **`s18_three_term_identity`**（`number`）
    - **视觉舞台**：全屏里程碑公式舞台！中央单次分色 `g.tex` 庄重书写 Notes Eq. (8.7)：`\mathrm{MSE}(x) = \textcolor{coral}{\sigma^2} + \textcolor{gold}{(h^*(x) - \bar{h}(x))^2} + \textcolor{cyan}{\mathrm{Var}_S(h_S(x))}`。下方三列无框微缩几何联动对应：珊瑚噪声钟形、金色抛物线-直线固定缺口、青色多抽样震荡包络带，各误差高度实时叠合成总误差柱条。
    - **On-Screen Labels (EN only)**：`Noise` | `Bias^2` | `Variance`

19. **`s19_changing_procedure_changes_hbar`**（`prose`）
    - **视觉舞台**：`cinema3d.ts` 三维靶心/误差空间视角（横轴 Bias、纵轴 Variance、高度 Total MSE 碗面）：先点亮高方差无正则估计器的落点（高耸在方差陡坡上），随后开启正则化轨迹，估计器沿碗壁沿小幅增偏方向大幅滑落方差悬崖，最终落入显著更低的总误差谷底。
    - **On-Screen Labels (EN only)**：`Bias Tradeoff` | `Variance Drop`

20. **`s20_dev_set_and_bridge_to_regularization`**（`prose`）
    - **视觉舞台**：一根横向数据流条自然切分为三段纯净渐变区块（`g.gradRect`）：青色 `Train`、亮绿 `Dev / Hold-Out` 与金色加锁 `Test`。一条探测光束仅往返于 `Train` 与 `Dev` 之间估算总误差，绝不触碰右侧 `Test`；随后画面右端亮起正则化调节滑杆 `\lambda \ge 0`，平滑引出正则化解析。
    - **On-Screen Labels (EN only)**：`Train` | `Dev Set` | `Locked Test`

---

## Act 3 · Regularization, Ridge Regression & Spectral Geometry (Scenes 21–30)

> 对应原录 `[00:42:32–01:02:35]` + `main_notes.pdf` Ch. 9.1 & 9.4 pp. 137–139, 144–145。含 **提问镜 #2（镜 23）** 与 **棉纸推导板 #2（镜 25）**。

21. **`s21_regularization_framework`**（`prose`）
    - **视觉舞台**：顶部单次分色 `g.tex`：`J_\lambda(\theta) = \textcolor{cyan}{J(\theta)} + \textcolor{gold}{\lambda\, R(\theta)}`（Notes Eq. 9.1）。下方并置双重视角几何：左侧等高线图展示经验损失椭圆与正则化同心圆的交切平衡；右侧以淡蓝高斯先验山丘叠加似然峰，直观呈现频率派偏差-方差权衡与贝叶斯先验约束的统一。
    - **On-Screen Labels (EN only)**：`Data Fit` | `Complexity Penalty`

22. **`s22_ridge_regression_objective`**（`prose`）
    - **视觉舞台**：`cinema3d.ts` 真 3D 损失曲面舞台！初始呈现扁长狭谷状的普通最小二乘二次曲面（`\rho = 0`），随着底部滑尺 `\rho` 从 `0` 递增，一座对称的金色抛物碗 `\rho \|\theta\|_2^2` 平滑叠加进来，把扁长狭谷抬升为圆润凸碗，最优解点 `\hat{\theta}_\rho` 沿光滑收缩轨迹从 OLS 解向原点 `(0,0)` 稳健滑移；右侧小图同步绘制测试误差随 `\rho` 先降后升的甜蜜点。
    - **On-Screen Labels (EN only)**：`Ridge Objective` | `Origin Shrinkage`

23. **`s23_underdetermined_nullspace_question`**（`question` · **提问镜 #2 · 180f 金色思考窗**）
    - **视觉舞台**：`cinema3d.ts` 3D 线性子空间舞台（`y ∈ [130, 740]`）：展示欠定情形 $n < d$，一条发光青色直线（零空间平移解集 `\theta_0 + \mathrm{Null}(X)`）在 3D 参数空间中无限延伸，直线上每一点皆满足相同预测 `X(\theta_0 + v) = X\theta_0`（等高损失底谷平坦无唯一最小点）。数枚闪烁候选点沿直线排开，下方 `(960, 843)` 留空，落音定格后升起 `#FFD43B` `180f / 3.0s` 倒计时圆弧。
    - **On-Screen Labels (EN only)**：`Underdetermined n < d` | `Null Space`

24. **`s24_orthogonality_minimum_norm`**（`reveal`）
    - **视觉舞台**：承接上镜 3D 子空间，从原点向解集直线垂下唯一垂直向量 `\theta_0`（行空间，亮绿），并沿直线方向绘出正交零空间分量 `v`（珊瑚红），清晰标出直角符号 `\theta_0 \perp v`。随着金色原点同心球面 `\rho\|\theta\|_2^2` 收缩，勾股分解 `\|\theta_0 + v\|_2^2 = \|\theta_0\|_2^2 + \|v\|_2^2` 点亮，向量 `v` 平滑缩零，唯一最小范数解 `\theta_0` 绽放金光。
    - **On-Screen Labels (EN only)**：`Orthogonal Split` | `Minimum Norm`

25. **`s25_ridge_spectral_shrinkage_plate`**（`number` · **300gsm 档案棉纸推导板 #2**）
    - **视觉舞台**：平滑淡入全片第 2 处 300gsm 档案棉纸推导板 `g.paper([130, 95, 1660, 765])`（距镜 09 间隔 16 镜 ≈ 11.5 分钟 `>> 5` 分钟；右下角署名 `Re, CS229 Spring 2026 L6; Ma & Ng, Ch. 9.1, pp. 137-138`，绝对零汉字）。三行单次 `g.tex` 推导经 `g.booktabsRule` 优雅分层：1) 闭式岭回归解 `\hat{\theta}_\rho = (X^T X + \rho I)^{-1} X^T y`；2) 半正定特征值全谱抬升 `\lambda_i \ge 0 \;\Longrightarrow\; \lambda_i + \rho > 0`；3) 梯度下降等价权重衰减 `\theta \leftarrow (1 - \eta\lambda)\theta - \eta\nabla J(\theta)`（Eq. 9.2）。
    - **On-Screen Labels (EN only)**：`Closed-Form Ridge` | `PSD Shift` | `Weight Decay`

26. **`s26_weak_eigenvalues_and_conditioning`**（`number`）
    - **视觉舞台**：回到纯黑舞台，呈现对数标尺特征值谱图：左侧几根高大青柱代表强特征值，最右侧一根极矮微弱特征值柱 `\lambda_i = 10^{-10}`；上方对应倒数放大条 `1/\lambda_i = 10^{10}` 直冲穹顶（珊瑚爆表警示）。当金色水平抬升台 `\rho = 0.1` 滑入谱底，最弱特征值被抬至 `0.1`，对应放大条瞬间从 `10^{10}` 骤降至 `10`，极具冲击力地呈现微小偏差换取亿级方差压缩。
    - **On-Screen Labels (EN only)**：`1 / lambda_i` | `Conditioning`

27. **`s27_numerical_precision_and_fp8`**（`prose`）
    - **视觉舞台**：三组并行比特精度标尺横排展示（无卡片框，精细微缩位格）：顶排 `FP64`（64 格细密青点）、中排 `FP32`（32 格亮蓝点）、底排 `FP8`（8 格粗颗粒金色格子，标 `3 + 5` 尾数/指数示意）。一条高条件数矩阵求逆波穿过三排标尺：在 `FP64` 下平滑通过，在 `FP8` 下被粗网格量化放大成剧烈抖动，加注小常数 `\rho` 后输出波瞬间恢复平滑稳定。
    - **On-Screen Labels (EN only)**：`FP64` | `FP32` | `FP8`

28. **`s28_l1_lasso_and_sparsity`**（`prose`）
    - **视觉舞台**：经典二维参数平面 $(\theta_1, \theta_2)$ 左右对照等高线碰撞：左图青色椭圆经验损失等高线碰上亮绿 `L_2` 圆形球约束，切点落在双非零坐标（平滑收缩）；右图相同椭圆碰上金色 `L_1` 菱形约束（LASSO），切点精准撞在纵轴尖角上令 `\theta_1 = 0`（精确稀疏）；右下角微缩标出 `\ell_0` 离散非凸锯齿对照与核技巧内积兼容性提示。
    - **On-Screen Labels (EN only)**：`L2 Ridge` | `L1 LASSO` | `Sparsity`

29. **`s29_modern_regularizers_toolkit`**（`prose`）
    - **视觉舞台**：纯黑画布四象限无框微缩几何剧场（极简矢量，无 SaaS 卡片）：左上神经网络随机熄灭节点流光（`Dropout`），右上向量长度被柔和缩放回单位圆环（`LayerNorm`），左下猫脸极简几何轮廓平稳微旋与缩放而标签保持不变（`Data Augmentation`），右下参数箭头每步向原点回缩一小截（`Weight Decay`）。
    - **On-Screen Labels (EN only)**：`Dropout` | `LayerNorm` | `Augmentation` | `Weight Decay`

30. **`s30_bayesian_map_equivalence`**（`prose`）
    - **视觉舞台**：左侧展示三维/二维高斯先验钟面 `p(\theta) = \mathcal{N}(0, \tau^2 I)`（紫蓝柔光）与似然峰 `p(S|\theta)`（青色）相乘融合成亮金后验分布 `p(\theta|S)`，金色垂针精准锁定后验众数 `\theta_{\mathrm{MAP}}`。右侧单次分色 `g.tex` 将最大后验对数展开映射为岭回归二次惩罚：`\arg\max_\theta \log p(S|\theta) - \frac{1}{2\tau^2}\|\theta\|_2^2`。
    - **On-Screen Labels (EN only)**：`Gaussian Prior` | `MAP Estimate`

---

## Act 4 · The Modern Twist: Double Descent, Implicit Bias & Adaptive Overfitting (Scenes 31–40)

> 对应原录 `[01:02:35–01:10:45]` + `main_notes.pdf` Ch. 8.2 pp. 123–127, Ch. 9.2 pp. 139–141。含 **提问镜 #3（镜 32）**，高潮呈现 3D 双重下降地形与平坦极小值谷。

31. **`s31_classical_warning_broken`**（`prose`）
    - **视觉舞台**：回到镜 08 的经典 U 形曲线，在插值阈值竖线左侧标出 `Classical Regime`（参数少于样本 `d < n`），右侧拉出一道珊瑚虚线警戒墙。随后一束璀璨青金光流径直刺穿警戒墙，驶入远右侧广袤的 `Overparameterized` 深空，参数规模计数从 `10^3 → 10^6 → 10^9` 平滑跃升，同时训练损失贴零、测试指标却亮起绿光稳步走优。
    - **On-Screen Labels (EN only)**：`Classical Regime` | `Overparameterized`

32. **`s32_interpolation_paradox_question`**（`question` · **提问镜 #3 · 180f 金色思考窗**）
    - **视觉舞台**：上下分屏鲜明对比（`y ∈ [130, 740]`）：上轨是 15 点高次多项式剧烈震荡的珊瑚曲线（测试误差爆表）；下轨是一条穿越完全相同训练点、却丝滑贴合真函数的青金超参数化曲线（训练误差同样为 `0`，测试误差极低）。中央悬停大问号张力留白，`(960, 843)` 绝对净空，口播结束定格后旋转 `#FFD43B` `180f / 3.0s` 倒计时圆弧。
    - **On-Screen Labels (EN only)**：`Wiggly Interpolator` | `Smooth Interpolator`

33. **`s33_model_wise_double_descent`**（`reveal` · **本幕视觉奇观**）
    - **视觉舞台**：全屏宽幅双重下降主曲线（严格对齐 Notes Fig. 8.10）：横轴 `# Parameters`，纵轴 `Test Error`。青金曲线自左下降至经典 U 谷，随即在 `Interpolation Threshold (d ≈ n)` 处陡峭冲上珊瑚尖峰，翻过尖峰后在右侧现代过参数化区优雅滑落至比经典谷底更深的第二低谷（标 `Second Descent`），伴随柔和区域渐变阴影 `g.gradRect`。
    - **On-Screen Labels (EN only)**：`Classical U-Curve` | `Interpolation Peak` | `Second Descent`

34. **`s34_sample_wise_double_descent`**（`number`）
    - **视觉舞台**：对齐 Notes Fig. 8.11（固定维度 `d = 500`，噪声 `\sigma = 0.5`，横轴 `Num Samples n = 0..1000`）：先绘出无正则珊瑚曲线——随样本数 `n` 增加先降后在 `n = 500` 骤然冲出高耸尖峰再回落；随后叠入最优调参岭回归的亮绿实线，一条丝滑单调下降曲线直接把 `n = 500` 处的尖峰彻底夷平！
    - **On-Screen Labels (EN only)**：`d = 500` | `Unregularized Peak` | `Optimal Ridge`

35. **`s35_norm_vs_parameter_count`**（`prose`）
    - **视觉舞台**：三联同步动态联动图（严格对齐 Notes Fig. 8.12 Fashion-MNIST `n = 500`）：左图 `Test Error vs. # Params` 出现经典尖峰；中图 `||theta||_2 vs. # Params` 在完全相同的 `d = 500` 处同步爆出范数尖峰随后回落；右图将横轴变换为模型范数 `Norm`，原本的双重下降曲线沿箭头折返折叠为一条清爽单调的经典复杂度曲线！
    - **On-Screen Labels (EN only)**：`vs. # Params` | `Weight Norm Peak` | `vs. Norm`

36. **`s36_implicit_regularization_optimizers`**（`prose`）
    - **视觉舞台**：`cinema3d.ts` 3D 过参数化零损失谷底舞台！一片开阔发光的零训练损失流形（多处等高全球极小值，有的泛化差呈珊瑚色、有的泛化佳呈亮绿色）。从原点 `0` 出发的梯度下降粒子沿垂直最短路径精准滑落到流形上距离原点最近的亮绿极小范数点，揭示优化器自带的隐式偏好 `Implicit Bias`。
    - **On-Screen Labels (EN only)**：`Zero-Loss Manifold` | `Implicit Bias`

37. **`s37_flat_minima_and_sgd_knobs`**（`prose`）
    - **视觉舞台**：`cinema3d.ts` 双谷 3D 损失地形（对齐 Notes Fig. 9.1 & 9.2）：左侧是一座狭窄陡峭的针尖极小值谷（训练损失 `0`，测试分布略微偏移即跌入高误差悬崖）；右侧是一座宽阔平缓的盆地极小值谷（训练损失同样 `0`，偏移后测试误差仍极低）。大步长 + 小批量的随机梯度粒子轻松跃出尖谷，稳稳落入宽阔平坦谷底。
    - **On-Screen Labels (EN only)**：`Sharp Minimum` | `Flat Minimum` | `SGD Noise`

38. **`s38_adaptive_overfitting_and_fda_trials`**（`prose`）
    - **视觉舞台**：左侧极简临床试验预注册时间轴（锁定的 `Pre-Register` 封印拦截 `p-hacking` 噪声分支）；右侧呈现 `ImageNet` 十年竞赛生态——无数条发光青色研究论文轨迹十年间反复探测同一块金色公共测试集核心，演示学界对测试比特隐蔽泄露（`Adaptive Overfitting`）的深切担忧。
    - **On-Screen Labels (EN only)**：`Pre-Registration` | `ImageNet 10 yr` | `Adaptive Overfitting`

39. **`s39_imagenet_v2_linear_ranking`**（`number`）
    - **视觉舞台**：洁净高对比散点图（横轴 `ImageNet Accuracy`，纵轴 `ImageNet-V2 Accuracy`）：先画虚线对角线 `y = x`（理想零偏移线）；随后数十个经典与现代视觉模型化作青金光点依次点亮——整体平行下移约 `11%`（标 `-11 pts` 垂直箭头），却几乎严丝合缝排成一条笔直亮绿拟合直线，模型相对排名纹丝不动！
    - **On-Screen Labels (EN only)**：`ImageNet` | `ImageNet-V2` | `-11 pts`

40. **`s40_open_frontier_generalization`**（`prose`）
    - **视觉舞台**：双光束并置收束图：左束标记 `Distribution Shift`（强调 `-11 pts` 鲁棒性警钟），右束标记 `Overparameterized Resilience`（双降与排名保序），两束光向前延伸为虚线开放星图（标 `Open Frontier`），沉静收住现代反转章节。
    - **On-Screen Labels (EN only)**：`Distribution Shift` | `Open Frontier`

---

## Act 5 · Model Selection: Hold-Out Validation, k-Fold CV & Hyperband (Scenes 41–50)

> 对应原录 `[01:10:48–01:16:20]` + `main_notes.pdf` Ch. 9.3 pp. 141–144。含 **提问镜 #4（镜 46）**，聚焦数据效率（k-Fold / LOOCV）与算力效率（Successive Halving / Hyperband）双支柱。

41. **`s41_sacred_test_set_and_splits`**（`prose`）
    - **视觉舞台**：上方一排候选模型图标队列 `M_1, M_2, \dots, M_d`（多项式次数 `k`、岭权重 `\rho`、带宽 `\tau`、边界 `C`）；下方数据总条带干净三分为青色 `Train`、亮绿 `Dev` 与金色带防护环的 `Sacred Test`。一条评估循环仅在 `Train ↔ Dev` 间闭合，最终唯一胜出者才获得一次单向通行进入 `Test`。
    - **On-Screen Labels (EN only)**：`Candidates M_1..M_d` | `Train / Dev / Test`

42. **`s42_data_allocation_tension`**（`prose`）
    - **视觉舞台**：一根动态可滑移比例尺展示训练/验证切分张力：左推至 `95% / 5%` 时小样本验证误差方差条剧烈闪烁不稳定；中位 `70% / 30%` 处经典小中数据集保持均衡；下方展开一条超长光带代表 `ImageNet 1M`，最右侧仅占 `5%` 的亮绿区块放大显示 `50,000` 绝对样本数，误差置信区间依然紧如磐石。
    - **On-Screen Labels (EN only)**：`70% / 30%` | `1M vs 50K (5%)`

43. **`s43_holdout_cross_validation_algo`**（`prose`）
    - **视觉舞台**：简洁三步流程动画：步骤 1 将数据条随机洗牌为 `S_train (70%)` 与 `S_cv (30%)`；步骤 2 并行训练 `M_1..M_d` 生成假设 `h_1..h_d`；步骤 3 在 `S_cv` 上测得柱状验证误差 `\hat{\varepsilon}_{S_{\mathrm{cv}}}(h_i)` 并高亮最低误差冠军，随后冠军模型可选地重新吞入 `100% S` 完成终训。
    - **On-Screen Labels (EN only)**：`S_train` | `S_cv` | `Retrain on S`

44. **`s44_kfold_cross_validation`**（`prose`）
    - **视觉舞台**：经典 `k`-折轮转条带矩阵（以 `k = 5` 动态展开并注 `k = 10` 常用）：5 行并行数据条中，亮绿验证折 `S_1, S_2, S_3, S_4, S_5` 沿主对角线依次右移，其余 4 折青色训练；右侧实时汇入 5 枚验证得分点并求平均线 `\bar{\varepsilon}(M_i)`，直观展现零样本浪费的统计数据效率。
    - **On-Screen Labels (EN only)**：`k-Fold CV` | `Average Error`

45. **`s45_leave_one_out_cv`**（`prose`）
    - **视觉舞台**：将上镜 `5` 折细密分裂为 `n` 格微缩点阵（例如 `n = 20`），每轮仅高亮单一枚亮绿孤点作为测试、其余 `n - 1` 枚青点全部参与训练，扫描光束飞速掠过全部 `n` 轮并算出总均值；右侧微缩成本表显示数据留出趋近 `1/n`、计算量升至 `n×`。
    - **On-Screen Labels (EN only)**：`k = n` | `Leave-One-Out`

46. **`s46_why_not_pick_on_train_question`**（`question` · **提问镜 #4 · 180f 金色思考窗**）
    - **视觉舞台**：画布中上部（`y ∈ [150, 720]`）并排呈现多组候选模型的训练误差柱条（随多项式次数 `k = 1..10` 或 `\rho \to 0` 一路单调跌至 `0.00`），一只金色选择指针悬停在最右侧 `Train Error = 0` 的超高复杂度柱条上方蓄势待落。下方 `(960, 843)` 保持绝对净空，口播结束定格后升起 `#FFD43B` `180f / 3.0s` 倒计时圆弧。
    - **On-Screen Labels (EN only)**：`Train Error -> 0` | `Model Selection`

47. **`s47_compute_bottleneck_and_hyperband`**（`reveal`）
    - **视觉舞台**：左半区先揭晓上镜陷阱——选中的零训练误差柱条翻出高耸珊瑚测试误差警示条；右半区切入现代算力账本：8 条横排 GPU 训练进度条各自需耗时 `2 Days`，并排满跑合计 `16 Compute-Days` 爆红；随后一条亮青分剪线切入进度条早期，正式引出 `Successive Halving` 与 `Hyperband`。
    - **On-Screen Labels (EN only)**：`16 Compute-Days` | `Successive Halving` | `Hyperband`

48. **`s48_successive_halving_tournament`**（`number`）
    - **视觉舞台**：复刻 Chris Ré 课堂经典 8 选手淘汰赛动画（配置 `A` 至 `H` 横排 8 轨）：第 1 轮 8 轨齐跑短步数，验证得分亮出，`B, D, F, H` 黯淡淘汰；第 2 轮幸存 4 轨 `A, C, E, G` 长度翻倍延伸，下方算力面积块清晰等面积对比 `8 × 1 = 4 × 2`，每轮总算力恒定而优胜者算力指数翻倍！
    - **On-Screen Labels (EN only)**：`Configs A-H` | `Drop Worst Half` | `2x Budget`

49. **`s49_continuing_runs_and_compute_budget`**（`number`）
    - **视觉舞台**：承接上镜 8 轨图，幸存曲线 `A, C, E, G` 从断点平滑接续下降（绝不归零重来），第 2 轮结束时标出 `A` 已获 `3×` 于 `B` 的算力并淘汰 `E, G`；第 3 轮 `A, C` 再次倍增直至单冠军 `A` 登顶，右侧环形算力分配图高亮绝大部分算力流向最终胜出者。
    - **On-Screen Labels (EN only)**：`Checkpoint Resume` | `3x Compute` | `Winner A`

50. **`s50_data_vs_compute_efficiency_map`**（`prose`）
    - **视觉舞台**：二维坐标决策罗盘（无卡片框）：横轴 `Data Scarcity → Abundance`，纵轴 `Compute Cheap → Expensive`。左上象限亮青锚定 `k-Fold / LOOCV`（数据效率），右下象限亮金锚定 `Successive Halving / Hyperband`（算力效率）；右上角轻展一对不均尺度特征向量经白化圆滑对齐，自然桥接至学习理论证明。
    - **On-Screen Labels (EN only)**：`Data Efficiency` | `Compute Efficiency`

---

## Act 6 · Statistical Learning Theory: Hoeffding, Uniform Convergence & VC Dimension (Scenes 51–60)

> 对应 `main_notes.pdf` Ch. 8.3 pp. 128–136 + 原录终章总结 `[01:16:20–01:18:20]`。含 **棉纸推导板 #3（镜 55）**，完整落成从霍夫丁到 VC 维再到全景统一的宏大收束。

51. **`s51_from_intuition_to_guarantees`**（`prose`）
    - **视觉舞台**：纯黑舞台以对称结构展开 PAC 二分类设置：左侧有限训练样本点集合 `S` 经经验错分计数给出 `\hat{\varepsilon}(h)`，右侧总体分布圆盘 `\mathcal{D}` 给出真泛化误差 `\varepsilon(h)`；中央单次分色 `g.tex` 书写 `\hat{h} = \arg\min_{h \in \mathcal{H}} \hat{\varepsilon}(h)`，点亮经验风险最小化 ERM 主角。
    - **On-Screen Labels (EN only)**：`PAC Framework` | `ERM`

52. **`s52_two_lemmas_hoeffding_union`**（`prose`）
    - **视觉舞台**：左右并置两条极简概率几何引理：左侧 `Union Bound` 绘制 `k` 个可重叠半透明彩色圆片 `A_1 \dots A_k`，并集面积直观小于各圆面积之和；右侧 `Hoeffding Inequality` 绘出一枚偏心硬币 `\mathrm{Bernoulli}(\phi)` 的经验均值分布随样本数 `n` 增大急剧收窄，超出 `\pm\gamma` 尾翼按 `2\exp(-2\gamma^2 n)` 指数塌陷。
    - **On-Screen Labels (EN only)**：`Union Bound` | `Hoeffding Inequality`

53. **`s53_finite_hypothesis_uniform_convergence`**（`reveal`）
    - **视觉舞台**：一排 `k` 个并列误差容差管道 `h_1, h_2, \dots, h_k`，每条管道内经验误差点 `\hat{\varepsilon}(h_i)` 都被锁定在真误差 `\varepsilon(h_i) \pm \gamma` 的青色安全带内。顶部单次分色 `g.tex` 写出一致收敛与对数样本复杂度：`n \ge \frac{1}{2\gamma^2}\log\frac{2k}{\delta}`，旁侧曲线对比线性 `k` 与极平缓的 `\log k`。
    - **On-Screen Labels (EN only)**：`Uniform Convergence` | `O(log k)`

54. **`s54_erm_excess_risk_triangle`**（`number`）
    - **视觉舞台**：一条水平误差数轴精准演示三步不等式接力跳步：从 `\varepsilon(\hat{h})` 向右跳 `\gamma` 至 `\hat{\varepsilon}(\hat{h})` → 利用 ERM 最优性向左落至 `\hat{\varepsilon}(h^*)` → 再跳 `\gamma` 至 `\varepsilon(h^*) + 2\gamma`。下方单次分色 `g.tex` 展示完整界：`\varepsilon(\hat{h}) \le \textcolor{gold}{\min_{h\in\mathcal{H}}\varepsilon(h)} + \textcolor{cyan}{2\sqrt{\frac{1}{2n}\log\frac{2k}{\delta}}}`，随 `\mathcal{H} \subset \mathcal{H}'` 扩张直观展示前项降、后项升。
    - **On-Screen Labels (EN only)**：`3-Line Proof` | `Formal Tradeoff`

55. **`s55_vc_uniform_convergence_plate`**（`number` · **300gsm 档案棉纸推导板 #3**）
    - **视觉舞台**：平滑淡入全片第 3 处（也是最后一处）300gsm 档案棉纸推导板 `g.paper([130, 95, 1660, 765])`（距镜 25 间隔 30 镜 ≈ 22 分钟 `>> 5` 分钟；右下角署名 `Vapnik; Ma & Ng, CS229 Notes, Ch. 8.3, pp. 131-136`，绝对零汉字）。三段式钢笔排版：1) 64 位浮点计数直觉 `k \le 2^{64d} \Rightarrow n = O_{\gamma,\delta}(d)`；2) 重参数化陷阱 `\theta_i = u_i^2 - v_i^2`（`d+1 \to 2d+2` 却不改假设类）；3) Vapnik VC 维一致收敛定理与线性样本复杂度 `n = O_{\gamma,\delta}(\mathrm{VC}(\mathcal{H}))`。
    - **On-Screen Labels (EN only)**：`64-Bit Heuristic` | `Reparameterization` | `Vapnik Theorem`

56. **`s56_shattering_and_vc_dimension`**（`prose`）
    - **视觉舞台**：回到纯黑舞台，复现 Notes pp. 135–136 几何奇观！左区以 2×4 八宫格高速轮播平面上 3 个不共线三角形顶点的全部 `2^3 = 8` 种红蓝标注，每一格都有一条发光金色直线干净切开（标注 `8 / 8 Shattered`）；右上角快速闪过 3 点共线无法切分交替色、却不否定 `\mathrm{VC} \ge 3`；右下方展示平面任意 4 点在棋盘格 XOR 标注下任何直线皆无解，精准定格 `\mathrm{VC}(\mathcal{H}) = 3`。
    - **On-Screen Labels (EN only)**：`Shattering 8 / 8` | `4 Points Fail` | `VC(H) = 3`

57. **`s57_vapnik_theorem_linear_scaling`**（`reveal`）
    - **视觉舞台**：居中展示 Vapnik 核心公式单次 `g.tex`：`\varepsilon(\hat{h}) \le \varepsilon(h^*) + O\!\left(\sqrt{\frac{D}{n}\log\frac{n}{D} + \frac{1}{n}\log\frac{1}{\delta}}\right)`，伴随一条线性攀升的所需样本线 `n \propto D = \mathrm{VC}(\mathcal{H})`。右半侧柔和衔接双降曲线过参数化区，清楚标出经典最坏情况一致收敛的适用疆界与现代隐式偏置的新大陆。
    - **On-Screen Labels (EN only)**：`n = O(VC(H))` | `Classical Boundary`

58. **`s58_unifying_classical_and_modern`**（`prose`）
    - **视觉舞台**：宏大全景统一图：以双重下降曲线为中央脊梁，插值阈值竖线将宇宙一分为二——左翼点亮三枚经典星标（`Bias-Variance`、`Ridge Spectrum`、`VC Dimension`），右翼点亮三枚现代星标（`Weight Norm`、`Implicit Bias / Flat Minima`、`ImageNet-V2 Shift`），两条世界线在同一个泛化舞台上完美拼合。
    - **On-Screen Labels (EN only)**：`Classical d < n` | `Modern d >> n`

59. **`s59_practitioner_diagnostic_playbook`**（`prose`）
    - **视觉舞台**：五步极简发光闭环工程罗盘（无卡片框，柔光贝塞尔流向）：`Random Draw S` → `Train vs. Dev Gap` → `Explicit / Implicit Reg` → `k-Fold / Hyperband` → `Sacred Test Check`，每一步依次脉冲点亮与回扣全讲核心动作。
    - **On-Screen Labels (EN only)**：`Diagnose` | `Regularize` | `Validate`

60. **`s60_closing_and_horizon`**（`prose`）
    - **视觉舞台**：画面缓缓拉远，二次抛物线散点、三项分解公式、岭回归特征值谱、双重下降双谷与 VC 平面分割化作微缩发光星群环绕中央 `Generalization` 光核，随后化为一道延伸向深邃夜空前方的虚线地平线，留白沉静落幕。
    - **On-Screen Labels (EN only)**：`Generalization` | `CS229`
