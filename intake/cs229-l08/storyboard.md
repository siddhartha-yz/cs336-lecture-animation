# 分镜 · CS229 L08（深度学习 I：神经网络架构与现代核心模块）

> **体量与风格**：6 幕 · 60 镜 · 60 fps · **CS229 Spring 2026 Master Edition 英文教授原声 `gemini:Orus`**（`Vertex AI gemini-3.8-flash-tts`，~155 词/分，全片 6,792 英文词，总片长约 43.8 分钟 `master`）+ **100% 纯英文零中文画布（`on_screen_terms: "en"`）** + 外挂双语字幕（`subtitle_mode: "external"`，`--no-subtitles` 无硬字幕母片 + Cloud STT 后置导出 `.en.srt`/`.zh.srt`/`.zh.vtt`/`.zh.ass` 软封装）。100% 忠实于 Stanford CS229 Spring 2026 Lecture 7（Tengyu Ma 主讲，`01:20:23` · 2,733 行人工字幕）与官方 Spring 2026 课程讲义 `main_notes.pdf` Part II Ch. 7（§§7.1–7.3, pp. 80–99 及 §7.4 衔接 p. 99）。
>
> **True 3B1B v4 视觉与排版硬纪律（Locked · Zero-Chinese-On-Screen）**：
> - **ZERO 画面中文（`on_screen_terms: "en"` / `[V4-NO-ON-SCREEN-CJK]`）**：1920×1080 视频画布与全部 300gsm 档案棉纸卡片内**严禁出现任何汉字**；画面仅放宏大纯几何动画、单次 `g.tex(...)` 公式与极稀疏 1–3 词英文标签；中文 100% 仅存于外挂/软封装字幕。
> - **0 抖动锁定 2D 相机（`[V4-BREATHE-JITTER]`）**：`breatheCam()` 默认 `ampScale = 0, ampY = 0`，严禁任何闲置正弦缩放/呼吸微晃，静态阅读帧满足 `60-frame static-shimmer = 0`。
> - **4× 无 Hinting 高清文字（`draw.ts`）**：全片文字走离屏 4× 超采样无 Hinting 缓存精灵，零锯齿、零像素跳格。
> - **300gsm 档案棉纸 + 钢笔水彩推导版面（`g.paper` + `PAPER_INK`）**：全片共设**恰好 3 处** 300gsm 棉纸推导切面——**镜 08**（Act 1，`Ma & Ng, CS229 Notes, §7.1, pp. 81–82`）、**镜 28**（Act 3，`Ma & Ng, CS229 Notes, §7.2, pp. 91–93`，距镜 08 隔 20 镜 ≈ 14.5 min）、**镜 55**（Act 6，`Ma & Ng, CS229 Notes, §7.3, pp. 95–98`，距镜 28 隔 27 镜 ≈ 19.5 min）——全英文零汉字，右下角留白署名且底沿 `y <= 875`。
> - **四处苏格拉底提问镜（`holdFrames: 180` / 3.0s `#FFD43B` 倒计时圆弧于 `(960, 843)`）**：**镜 15**（Act 2）、**镜 27**（Act 3）、**镜 36**（Act 4）、**镜 48**（Act 5）；口播结束前严禁提前旋转圆弧，其余 56 镜严禁挂圆弧或含 `?`。
> - **全部十二条 Hard Bans**：0 左上角 PPT 标题/角标药丸、0 顶部闪烁横幅、0 底部摘要横幅与 `bilingualAnchor()`、0 非纸卡 `>48` 字符长句、0 `g.glass()`、0 灰线占位框、0 `"Act N"`/`"Next:"` 报幕、0 拆散横拼 `g.tex`、0 同位公式残影重叠、0 非零 `write:` 底值、0 边缘裁边（`x ∈ [48, 1872]`）、0 底部字幕区侵入（`y = 890..1080` 纯黑净空）。

---

## 第一幕 · 非线性监督学习与统一损失目标（镜 01–10）

> 对应原录 `[00:00:05–00:21:28]` + `main_notes.pdf` Ch. 7.1 pp. 80–82（Eqs. 7.1–7.7）。含 **300gsm 档案棉纸切面 #1（镜 08）**，其余 9 镜为纯黑 `#000000` 丝绒舞台。核心视觉标杆：六块相连数学白板记忆流带、参数线性 vs 参数非线性曲面对比、高斯负对数似然几何与多分类 Softmax 单纯形映射。

1. **`deep_learning_roadmap`**（`prose`）
   - **视觉舞台**：纯黑 `#000000` 丝绒底，画布中轴横向展开 6 块柔和发光的细线几何面板带（无灰框占位，仅微亮青/金边框与实时微缩图形），象征 Tengyu Ma 坚持使用的六连黑板视觉记忆；左侧线性直线流畅弯曲成非线性波浪，依次点亮三条纤细 `g.bezier` 光流指向 `Nonlinear Models`、`Neural Architectures`、`Backpropagation`（微缩标注未来延伸至 `Diffusion` 与 `LLMs`）。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Nonlinear Models | Neural Networks | Backpropagation

2. **`linear_vs_nonlinear_params`**（`prose`）
   - **视觉舞台**：左侧（`x ∈ [100, 920]`）展示 `cinema3d.ts` 倾斜二维线性平面 $h_\theta(x) = \theta^T x$ 随参数箭头 $\theta \in \mathbb{R}^d$ 旋转倾斜；右侧（`x ∈ [980, 1820]`）展示参数 $\theta$ 非线性扭曲的鞍形波纹曲面。顶部居中单次分色 `g.tex` 先写 `h_\theta(x) = \theta_1 x_1 + \dots + \theta_d x_d`，随后通过 `phaseSwap` 凸显参数 $\theta$ 的高亮金色光晕，清晰区分对 $x$ 非线性与对 $\theta$ 非线性。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Linear in θ | Nonlinear in θ

3. **`feature_substitution_trap`**（`prose`）
   - **视觉舞台**：中央左右双区变量替换动画：左区单次 `g.tex` 书写 `\theta_1 x_1^2 + \dots + \theta_d x_d^2`，一束金色 `g.zoomRibbon` 将 `x_j^2` 平滑折叠为新坐标 `z_j`，下方曲线立即拉直还原为标准线性超平面；右区单次 `g.tex` 书写 `\theta_1^2 x_1^2 + \dots + \theta_d^2 x_d^2`，尝试做坐标替换时参数平方锁死导致曲面拒绝拉直，明确不可线性化。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：z_j = x_j² | Irreducible Nonlinearity

4. **`dataset_index_conventions`**（`prose`）
   - **视觉舞台**：居中展开由 $n$ 个发光样本列构成的干净矩阵阵（无表格灰框，纯点阵与细标尺），第 $i$ 列以亮青光柱浮出，第 $j$ 行坐标以亮金脉冲高亮。上方单次分色 `g.tex` 写 `\{(x^{(i)}, y^{(i)})\}_{i=1}^{n}, \quad x^{(i)} \in \mathbb{R}^d`，双色指引弧线分别指向上标 `(i)`（Example Index）与下标 `j`（Coordinate），尾段轻盈淡去上标化简为 `(x, y)`。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Example Index | Coordinate Index

5. **`nonlinear_mse_and_gaussian`**（`prose`）
   - **视觉舞台**：左侧二维平面绘制一条平滑弯曲的青色非线性函数 $h_\theta(x)$ 与离散白点 $(x^{(i)}, y^{(i)})$，残差竖线展开为半透明琥珀色正方形面积（代表平方误差）；右侧在曲线上的单点竖起一只沿着 $y$ 轴延展的柔光绿色高斯钟形分布 $\mathcal{N}(h_\theta(x), \sigma^2)$，随着负对数取底动画，钟形指数平滑展开并与左侧平方残差合二为一。上方单次 `g.tex`：`J^{(i)}(\theta) = \frac{1}{2}(h_\theta(x^{(i)}) - y^{(i)})^2`。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Squared Error | Gaussian NLL

6. **`binary_logits_to_probs`**（`prose`）
   - **视觉舞台**：一条横贯画布的几何流水线：左端实数轴 $(-\infty, +\infty)$ 上跳动着无约束实数标量 $\bar{h}_\theta(x)$（Logit）；中段展开光滑 S 形青色逻辑斯蒂曲线 `g(z) = 1/(1 + e^{-z})`；右端压缩映射为 `[0, 1]` 竖直概率条（绿 `P(y=1)` 与珊瑚 `P(y=0)` 互补联动）。上方单次 `g.tex`：`h_\theta(x) = g(\bar{h}_\theta(x)) = \frac{1}{1 + \exp(-\bar{h}_\theta(x))}`。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Logit | Sigmoid Probability

7. **`multiclass_logits_softmax`**（`prose`）
   - **视觉舞台**：左区展示一组带正负高度的 $k=5$ 根垂直实数柱（Logits $\bar{h}_\theta(x) \in \mathbb{R}^k$）；中段经发光指数映射波纹与归一化束流 `g.zoomRibbon`；右区生成 $k$ 根严格非负、总高精确合为 `1.0` 的概率条并投射至 `cinema3d.ts` 概率单纯形三角形内部一点。上方单次 `g.tex`：`P(y = j \mid x; \theta) = \frac{\exp(\bar{h}_\theta(x)_j)}{\sum_{s=1}^{k} \exp(\bar{h}_\theta(x)_s)}`。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Logits ℝᵏ | Softmax Simplex

8. **`cross_entropy_nll_plate`**（`reveal` · **300gsm 档案棉纸切面 #1**）
   - **视觉舞台**：平滑淡入全片第 1 处 300gsm 档案棉纸推导卡（`g.paper`，`x ∈ [130, 1790]`, `y ∈ [95, 845]`，水彩柔边与 `PAPER_INK` 墨水色阶，右下角 `18px` 碳灰署 `Ma & Ng, CS229 Notes, §7.1, pp. 81–82`，100% 纯英文零汉字）。卡片以三行优雅 `g.booktabsRule` 排列统一负对数似然谱系：Regression MSE（Eq. 7.1）、Binary Logistic NLL（Eq. 7.4）、Multi-Class Cross-Entropy（Eq. 7.6–7.7：`J^{(i)}(\theta) = -\log \frac{\exp(\bar{h}_\theta(x^{(i)})_{y^{(i)}})}{\sum_{s=1}^k \exp(\bar{h}_\theta(x^{(i)})_s)} = \ell_{\mathrm{ce}}(\bar{h}_\theta(x^{(i)}), y^{(i)})`），底部精注 Exponential Family 统一形式 `\eta = \bar{h}_\theta(x)`。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Unified NLL | Cross-Entropy Loss

9. **`why_called_cross_entropy`**（`prose`）
   - **视觉舞台**：回到 `#000000` 纯黑舞台。左半区并置两套离散概率分布条：亮绿真实分布 $P^*$ 与亮青模型分布 $P_\theta$，两者柱顶之间以细弧对齐呈现 `-\sum_y P^*(y)\log P_\theta(y)`；右半区对比两种等价的标签取法——上行离散整数索引 `y = 3` 指针直接命中 Logit 第 3 格，下行 One-Hot 向量 `[0, 0, 1, 0, 0]` 与 Logit 向量做内积点亮同一格。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Cross-Entropy | Index vs One-Hot

10. **`average_loss_nonconvex_bridge`**（`prose`）
    - **视觉舞台**：$n$ 条微缩单样本损失波纹从左向右平滑汇入画布中央，经平均算子合成一座 `cinema3d.ts` 3D 非凸多峰多谷损失地形 $J(\theta) = \frac{1}{n}\sum_{i=1}^n J^{(i)}(\theta)$。一枚代表 Newton 法二次抛物线近似的珊瑚色碗在非凸鞍脊处翻转倒扣、失去收敛方向，随后镜头柔和落向一束青色局部一阶梯度箭头，自然导入优化舞台。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Empirical Loss | Non-Convex Surface

---

## 第二幕 · 随机优化与高维非凸几何地形（镜 11–20）

> 对应原录 `[00:21:28–00:36:46]` + `main_notes.pdf` Ch. 7.1 pp. 82–83（Eqs. 7.8–7.10，Algorithms 1–2）。全幕为纯黑 `#000000` 丝绒舞台；含全片第 1 处提问镜 **镜 15（`why_sgd_high_dim_question`）**。核心视觉标杆：全梯度 vs 随机单样本箭头矢量平均、2015 `1M` vs 2026 `1T` 算力尺度对比、**`cinema3d.ts` 3D 高维鞍点（负曲率逃逸河谷）vs 1D 局部极小陷阱**，以及 GPU 并行 Mini-Batch 流水线。

11. **`full_gradient_descent_rule`**（`prose`）
    - **视觉舞台**：俯视等高线损失图上，当前参数点 $\theta$ 同时发射出 $n$ 条半透明青色单样本梯度向量，经矢量求平均合成为一条粗实白色总梯度箭头 $\nabla_\theta J(\theta)$，参数点沿反方向稳健迈出一步 $-\alpha \nabla_\theta J(\theta)$。右上角单次 `g.tex` 书写 `\theta := \theta - \alpha \nabla_\theta J(\theta)`，以金色微光强调赋值符号 `:=`（Update）区别于数学等号 `=`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Gradient Descent | Assignment :=

12. **`sgd_single_example_update`**（`prose`）
    - **视觉舞台**：下方排列一行发光数据索引点 `1, 2, ..., n`，一枚金色随机采样探针瞬间高亮抽中单个样本 `j`，左侧 $n-1$ 个样本立即暗淡休眠，仅样本 `j` 算出一支细亮蓝箭头 $\nabla_\theta J^{(j)}(\theta)$ 推动 $\theta$ 前进。顶部单次 `g.tex`：`\theta := \theta - \alpha \nabla_\theta J^{(j)}(\theta)`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Uniform Sample j | Single-Example Step

13. **`unbiased_gradient_expectation`**（`reveal`）
    - **视觉舞台**：核心几何可视化：左区同一起点 $\theta$ 绽放出一圈扇形散开的蓝色单样本梯度向量（其中几支甚至偏斜反向），随着逐支叠加取均值，所有横向噪声相互抵消，矢量重心严丝合缝落在白色全梯度箭头 $\nabla_\theta J(\theta)$ 上；右区等高线上同步演化两条轨迹——一条光滑深白 GD 曲线与一条锯齿状亮蓝 SGD 轨迹围绕主谷底共同下行。顶部单次 `g.tex`：`\mathbb{E}_{j}[\nabla_\theta J^{(j)}(\theta)] = \nabla_\theta J(\theta)`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Unbiased Estimate | Trajectory Tracking

14. **`trillion_tokens_scale_cost`**（`number`）
    - **视觉舞台**：对数尺度视觉对比条（`g.gradRect` 宝石渐变）：上轨标注 `2015`（`10^6` Examples），下轨大幅延展六个数量级标注 `2026`（`10^{12}` Tokens），右侧用一簇近乎平行的发光青色向量束展示高度相关的单样本梯度（高亮仅取其中一小束即可锁定共同下降方向），避免无谓的全量计算。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：1M (2015) vs 1T (2026) | Correlated Gradients

15. **`why_sgd_high_dim_question`**（`question` · **提问镜 #1 · 180f 金色思考窗**）
    - **视觉舞台**：中央偏上绘制一条起伏的 1D 非凸曲线，左侧存在一个高位的浅局部极小凹谷、右侧是深邃的全局极小谷底；一枚青色小球沿最陡下降滑入浅谷后梯度归零、彻底停摆；上方半透明虚线试探性画出一道噪声跃迁弧随后轻淡消散（呼应「随机噪声跨垒并非主因」）。下方 `(960, 843)` 留足绝对纯黑净空，落音后定格并匀速走满 `180f / 3.0s` `#FFD43B` 倒计时圆弧。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Local Minimum Trap | High Dimensions

16. **`hessian_saddle_geometry`**（`reveal` · **本幕 Cinema v4 3D 视觉奇观**）
    - **视觉舞台**：`cinema3d.ts` 全屏级 3D 鞍面与特征值谱奇观！中央旋转一座发光双曲抛物面（马鞍面）：一条亮绿抛物线向上弯曲（正特征值 $\lambda_1 > 0$），正交方向一条亮珊瑚抛物线向下俯冲（负特征值 $\lambda_2 < 0$）；小球在鞍点微偏即顺负曲率河谷疾驰而下（对应滑雪寻找下山谷底类比）。右上角单次 `g.tex` 写 `\nabla J(\theta) = 0, \quad H(\theta) \succeq 0`，旁侧一排 $d$ 枚特征值指示点几乎总有至少一枚落入负半轴，底部轻注 `Kac-Rice`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Saddle Point | Hessian Spectrum

17. **`minibatch_variance_gpu_tradeoff`**（`prose`）
    - **视觉舞台**：三段式并行硬件图：左端数据集抽出规模为 `B` 的无放回发光小批次；中段阵列化展示一片 `GPU Cluster (10,000 GPUs)` 光点方阵——当 `B = 1` 时仅 1 格点亮其余全暗，切换至 `Mini-Batch B` 时整片方阵齐刷刷亮起并并行吐出 `B` 支梯度箭头；右端求平均生成稳定更新向量。上方单次 `g.tex`：`\theta := \theta - \frac{\alpha}{B} \sum_{k=1}^{B} \nabla_\theta J^{(j_k)}(\theta)`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Mini-Batch B | GPU Parallelism

18. **`general_loss_optimizer_loop`**（`prose`）
    - **视觉舞台**：一枚极简环形发光闭环占据舞台中央：`Model h_θ` → `Per-Example Loss J^(i)` → `Mini-Batch Avg` → `Gradient Step` → 回到 `θ`。随着口播切入无监督学习，输入侧的标签脉冲 `y` 平滑淡出，而整个环形引擎继续以完全相同的节奏运转不息。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Unified Loop | Supervised & Unsupervised

19. **`two_fundamental_questions`**（`prose`）
    - **视觉舞台**：纯黑画布左右分立两座发光几何焦点：左侧以亮青高光框定 `1. Architecture`（单次 `g.tex`：`\bar{h}_\theta(x)`），右侧以淡金待机态呈现 `2. Backpropagation`（单次 `g.tex`：`\nabla_\theta J^{(i)}(\theta)`），镜头清晰锁焦左侧架构分支作为今日主角。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：1. Architecture | 2. Backpropagation

20. **`architecture_bridge_to_neurons`**（`prose`）
    - **视觉舞台**：画布中央按从简到繁展开一条横向演进光谱：单个折线 `ReLU Neuron` → `MLP` → 带旁路弧的 `ResNet` → 归一化球面 `LayerNorm / RMSNorm` → 滑动滤波器 `Conv` → 远端微光预告 `Transformers`。光束柔和推近最左侧的第一枚神经元，切入第三幕。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Single Neuron | Modern Modules

---

## 第三幕 · 从单神经元到深度 MLP、激活函数与表征学习（镜 21–30）

> 对应原录 `[00:36:46–01:04:45]` + `main_notes.pdf` Ch. 7.2 pp. 84–93（Eqs. 7.11–7.37，Figs. 7.1–7.3）。含全片第 2 处提问镜 **镜 27（`why_not_identity_question`）** 与 **300gsm 档案棉纸切面 #2（镜 28 `identity_collapse_proof`）**。核心视觉标杆：房价折线 Kink 诞生、4 特征房屋隐藏单元乐高堆叠、For-loop 到 BLAS 矩阵向量化变形、线性塌缩代数证毕、7 种激活曲线叠绘与 GLU 门控乘法。

21. **`housing_kink_motivation`**（`prose`）
    - **视觉舞台**：干净二维坐标系（横轴 `Square Feet 500..5000`、纵轴 `Price ($1000) 0..1000`，忠实复现 `main_notes.pdf` Fig. 7.1）：散点在小面积端紧贴零线、过拐点后线性爬升。先画一条穿过负价区的珊瑚色直线暴露误差，随后直线在 `y = 0` 处优雅折弯贴地，变为亮青色折线曲线。顶部单次 `g.tex`：`\bar{h}_\theta(x) = \max(wx + b, 0)`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Price Kink | max(wx + b, 0)

22. **`relu_and_bio_inspiration`**（`prose`）
    - **视觉舞台**：左侧精确绘制 `\mathrm{ReLU}(t) = \max\{t, 0\}` 坐标图：负半轴贴零亮灰，原点金色折点，正半轴亮青斜率 `1`；右侧以极简发光几何树突-胞体-轴突拓扑展现生物阈值激发直觉（刺激低于阈值静默、越过阈值放电），随后右侧平滑叠出 `1,000 Layers` 深度刻度以客观标示人工网络与生物大脑的边界。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：ReLU(t) | Threshold Firing

23. **`high_dim_single_neuron`**（`prose`）
    - **视觉舞台**：左端列出 $d$ 维输入向量 $x \in \mathbb{R}^d$ 与权重向量 $w \in \mathbb{R}^d$ 逐项对齐做内积汇聚为单枚金色标量脉冲，加入偏置 $b$ 后穿过一枚发光 `ReLU` 门控节点输出标量。顶部单次 `g.tex`：`\bar{h}_\theta(x) = \mathrm{ReLU}(w^T x + b)`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Weight Vector w | Bias b

24. **`stacking_housing_hidden_units`**（`prose`）
    - **视觉舞台**：精准还原 `main_notes.pdf` Fig. 7.2 稀疏拓扑：左列 4 枚输入节点 `Size`, `Bedrooms`, `Zip Code`, `Wealth`；中列 3 枚发光隐藏单元 `Family Size (a_1)`, `Walkable (a_2)`, `School Quality (a_3)` 仅接收语义相关连线；右列单枚输出节点 `Price y` 线性汇总三者（强调输出端不加 ReLU）。底部单次 `g.tex`：`\bar{h}_\theta(x) = \theta_9 a_1 + \theta_{10} a_2 + \theta_{11} a_3 + \theta_{12}`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Hidden Units | Linear Output

25. **`fully_connected_two_layer`**（`prose`）
    - **视觉舞台**：接续上镜拓扑，其余稀疏缺口瞬间平滑生长出全部全连接细青丝线，构成完整二分图 $x \in \mathbb{R}^d \to a \in \mathbb{R}^m \to \bar{h}_\theta(x)$。上方单次分色 `g.tex` 展示带层括号上标的规范记号：`z_j = w_j^{[1]T} x + b_j^{[1]}, \quad a_j = \mathrm{ReLU}(z_j), \quad \bar{h}_\theta(x) = w^{[2]T} a + b^{[2]}`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Fully Connected | Layer Index [1], [2]

26. **`vectorization_and_blas`**（`number`）
    - **视觉舞台**：3B1B 标志性线性代数形变！左侧 $m$ 条分散的横排向量 `w_1^{[1]T}, ..., w_m^{[1]T}` 像磁铁般竖直叠合为一整块亮青 $m \times d$ 矩阵 $W^{[1]}$，与列向量 $x \in \mathbb{R}^{d \times 1}$ 相乘加偏置列向量 $b^{[1]}$，再逐元素过 ReLU（对齐 `main_notes.pdf` Eq. 7.18）。右侧展开 $r$ 层矩形尺寸链 `m_1 × d`, `m_2 × m_1`, ..., `1 × m_{r-1}` 并同步呈现总参数公式 `(d+1)m_1 + \dots + (m_{r-1}+1)m_r`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Vectorized BLAS | Parameter Count

27. **`why_not_identity_question`**（`question` · **提问镜 #2 · 180f 金色思考窗**）
    - **视觉舞台**：一条横向排列的 $r$ 层矩阵链 `x → W^{[1]} → σ → W^{[2]} → σ → ... → W^{[r]}`，其中所有青色激活节点 $\sigma$ 缓缓变为直通斜线 $\sigma(z) = z$，偏置归零；中间所有线性矩阵发出金色蓄力微光。下方 `(960, 843)` 留足绝对纯黑净空，落音后定格走满 `180f / 3.0s` 倒计时圆弧。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Identity σ(z)=z | Expressive Power

28. **`identity_collapse_proof`**（`reveal` · **300gsm 档案棉纸切面 #2**）
    - **视觉舞台**：平滑淡入全片第 2 处 300gsm 档案棉纸推导卡（`g.paper`，距镜 08 隔 20 镜 ≈ 14.5 分钟；右下角碳灰署 `Ma & Ng, CS229 Notes, §7.2, pp. 91–93`，纯英文零汉字）。左栏以对齐单次 `g.tex` 完整演绎 Eqs. 7.32–7.36 五步塌缩：`\bar{h}_\theta(x) = W^{[2]}\sigma(z^{[1]}) = W^{[2]}z^{[1]} = W^{[2]}W^{[1]}x = \tilde{W}x`；右栏以水彩柔晕分隔出 Eq. 7.37 表征学习公式 `\bar{h}_\theta(x) = W^{[r]}\phi_\beta(x) + b^{[r]}`（其中 `\phi_\beta(x) = a^{[r-1]}`），上下对照 `Fixed Kernel φ(x)` vs `Learned Map φ_β(x)`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Linear Collapse | Learned Map φ_β(x)

29. **`modern_activation_zoo`**（`prose`）
    - **视觉舞台**：精确复现 `main_notes.pdf` Fig. 7.3 坐标系（`z ∈ [-4, 4]`, `y` 上限截于 `5`）：先绘饱和的 `Sigmoid` 与 `Tanh`（两端平直区标红示梯度消失），再依次平滑淡入 `ReLU`、`Leaky ReLU`、`Softplus`、`Swish / SiLU`、`ReLU²`，最后重点以金色微光描出在负半轴微凹后扬起的 `GELU` 曲线并单次 `g.tex` 写 `\frac{z}{2}(1 + \mathrm{erf}(z/\sqrt{2}))`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Activation Zoo | Vanishing vs Smooth

30. **`gated_activations_and_dims`**（`prose`）
    - **视觉舞台**：上半区绘 `GLU` 双支路门控结构：输入 $h$ 分岔至 `W_1 h + b_1` 与门控支路 `g(W_2 h + b_2)`，在发光 `⊙` 节点做逐元素乘积（单次 `g.tex`：`\mathrm{GLU}(h) = (W_1 h + b_1) \odot g(W_2 h + b_2)`，旁注 `SwiGLU`）；下半区绘制维度漏斗流带：左侧高维输入 `250k Vocab` / `256×256×3 RGB` 经首层压缩为恒定隐藏宽带 `2k`，平稳贯穿后续各层。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：GLU / SwiGLU | Dimension Funnel

---

## 第四幕 · 模块化抽象与残差连接 ResNet（镜 31–40）

> 对应原录 `[00:54:45–00:55:35]`, `[01:02:58–01:11:40]` + `main_notes.pdf` Ch. 7.3 pp. 93–95（Eqs. 7.38–7.42，Fig. 7.4）。全幕为纯黑 `#000000` 丝绒舞台；含全片第 3 处提问镜 **镜 36（`why_add_identity_skip_question`）**。核心视觉标杆：神经细丝图向现代模块图抽象跃迁、残差旁路加法分流、`cinema3d.ts` 平坦良态 vs 病态扭曲优化峡谷对比。

31. **`matrix_mult_building_block`**（`prose`）
    - **视觉舞台**：繁琐的矩阵与偏置展开式优雅收拢为一枚极简亮青发光几何块 `MM_{W,b}`，输入向量 $z$ 流入、输出向量 $Wz+b$ 流出；右侧展示连续三枚 `MM` 块各自带着不同色相微光编号 `(W^{[1]}, b^{[1]})`、`(W^{[2]}, b^{[2]})`、`(W^{[3]}, b^{[3]})`，清晰传达同名模块拥有独立参数且维度首尾相扣。单次 `g.tex`：`\mathrm{MM}_{W,b}(z) = Wz + b`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Module MM | Distinct Weights

32. **`mlp_functional_composition`**（`prose`）
    - **视觉舞台**：忠实呈现 `main_notes.pdf` Fig. 7.4 左图：左侧由下而上竖排模块流 `x → MM → σ → ... → MM^{[r-1]} → σ → MM^{[r]} → MLP(x)`，右侧以嵌套括号脉冲同步高亮单次 `g.tex`：`\mathrm{MLP}(x) = \mathrm{MM}(\sigma(\mathrm{MM}(\cdots \mathrm{MM}(x))))`。原本杂乱的百根神经元连线瞬间化作优雅可读的系统架构图。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：MLP Composition | Module Graph

33. **`depth_bottleneck_plain_nets`**（`prose`）
    - **视觉舞台**：一条包含 50 节普通 `MM → σ` 串联链的横向长管：一束亮青信号波从左端射入，每穿过一层便衰减变形，行至深层已微弱失真；反向一束珊瑚色梯度脉冲从右端出发，途中剧烈震荡消散，无法抵达浅层，凸显纯串联深度的训练瓶颈。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Plain Deep Stack | Signal Degradation

34. **`residual_block_definition`**（`prose`）
    - **视觉舞台**：画布中央精雕单枚 `Res(z)` 模块结构：输入向量 $z \in \mathbb{R}^m$ 抵达分岔口——主干分支向上依次穿过 `MM → σ → MM → σ`；旁路则化作一条温润耀眼的金色光滑弧线绕过主干，与主干输出在亮白 `+` 节点精准逐元素相加（两支路均标明维度 `m` 严格一致）。上方单次 `g.tex`：`\mathrm{Res}(z) = z + \sigma(\mathrm{MM}(\sigma(\mathrm{MM}(z))))`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Residual Block | Same Dimension m

35. **`resnet_s_stacking_pipeline`**（`prose`）
    - **视觉舞台**：复现 `main_notes.pdf` Fig. 7.4 右图并横向流式展开：最左侧一枚维度投影块把原始输入 `x` 映射至工作宽度 `m`，中段串联一列规整的 `Res` 块（金色旁路贯穿成一条连续高速主干线），最右侧一枚线性 `MM` 头输出预测值。上方单次 `g.tex`：`\mathrm{ResNet\text{-}S}(x) = \mathrm{MM}(\mathrm{Res}(\mathrm{Res}(\cdots \mathrm{Res}(x))))`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：ResNet-S | Constant Width

36. **`why_add_identity_skip_question`**（`question` · **提问镜 #3 · 180f 金色思考窗**）
    - **视觉舞台**：左右并置两座等价表达能力的二层模块：左侧普通 `σ(MM(σ(MM(z))))` 与右侧带 `+ z` 旁路的 `Res(z)`，中间以虚线双箭头标示二者理论上可表征同类函数，然而右侧训练误差曲线却大幅低于左侧。下方 `(960, 843)` 留足绝对纯黑净空，落音后定格走满 `180f / 3.0s` 倒计时圆弧。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Skip Addition +z | Why Easier

37. **`modeling_the_difference_story`**（`reveal`）
    - **视觉舞台**：向量空间直觉演示：画布中一根长长的青色向量代表当前表征 $z$，终点已非常靠近亮绿目标向量 $y$，两者之间仅剩一根短小的金色差值向量 $y - z$。上方单次 `g.tex` 先写 `y - z = \sigma(\mathrm{MM}(\sigma(\mathrm{MM}(z))))`，随后 `-z` 优雅飞跃等号右侧变为 `+ z`，呈现残差块公式，并将支路权重平滑调至 `0` 演示瞬间退化为干净恒等映射。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Residual y - z | Identity Default

38. **`two_or_three_layers_empirical`**（`prose`）
    - **视觉舞台**：四条平行支路实验对照条（`1 Layer`, `2 Layers`, `3 Layers`, `L Layers`）：每一条内部绘出对应层数的小模块并配有金色旁路，右侧简洁的性能标尺流畅标出 `2–3 Layers` 位于最优甜点区，直观呈现理论直觉与系统实证的结合。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Branch Depth | 2–3 Layers Best

39. **`optimization_conditioning_view`**（`prose`）
    - **视觉舞台**：`cinema3d.ts` 双 3D 损失曲面对比：左半场展示无残差深网的狭长扭曲病态峡谷（SGD 轨迹在陡壁间剧烈锯齿反弹）；右半场加入残差恒等项后，曲面平滑舒展为宽阔圆润的良态碗面，梯度轨迹一气呵成滑向谷底，金色旁路同时照亮畅通无阻的反向梯度高速通道。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Ill-Conditioned | Well-Conditioned

40. **`resnet_to_transformers_bridge`**（`prose`）
    - **视觉舞台**：中央 `ResNet-S` 架构骨架平滑分叉出两条演化光带：上支路把 `MM` 换成 `Conv` 并嵌入 `BatchNorm` 汇入 `Vision ResNet (2016)`；下支路保留残差主干、嵌入 `LayerNorm` 与微缩 `Attention` 汇入 `Transformer LLMs`。随后聚光灯平滑推近 `LayerNorm` 节点，自然开启第五幕。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Vision ResNet | Transformer Backbone

---

## 第五幕 · 归一化层（LayerNorm / RMSNorm）与卷积结构（镜 41–50）

> 对应原录 `[01:11:42–01:20:21]` + `main_notes.pdf` Ch. 7.3 pp. 95–99（Eqs. 7.43–7.55）。全幕为纯黑 `#000000` 丝绒舞台；含全片第 4 处提问镜 **镜 48（`conv_vs_dense_params_question`）**。核心视觉标杆：激活范数向 `10^{20}` 指数爆炸→归一化拉回单位球面、LayerNorm vs RMSNorm 坐标变换、Batch/Group/Layer 三维张量切片对照、**带状托普利茨矩阵 `Q` 权重共享动画**与 **`cinema3d.ts` 3D 卷积张量扫描**。

41. **`exploding_activations_problem`**（`prose`）
    - **视觉舞台**：横轴为层深 `Layer 1 → 60`，纵轴为对数激活范数 `\|z\|`。一条亮珊瑚曲线在略大于 1 的乘数下指数飙升冲破 `10^{20}` 溢出红线，另一条淡灰曲线在小于 1 的乘数下塌缩归零；随后每隔一层亮起一道金色圆环锚点，把发散向量温柔拉回 `1.0` 稳定走廊。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：10²⁰ Explosion | Controlled Scale

42. **`layernorm_standardize_step`**（`prose`）
    - **视觉舞台**：左侧一根 $m$ 维向量 $z$ 的各分量柱状高低参差且整体偏离零线；中段标出均值虚线 $\hat{\mu}$ 与离散宽度 $\hat{\sigma}$，执行居中平移（减去 $\hat{\mu}$）与弹性缩放（除以 $\hat{\sigma}$）；右端变为零均值、单位方差（平方和精确等于 $m$）的整洁向量 $\mathrm{LN\text{-}S}(z)$。上方单次 `g.tex`：`\mathrm{LN\text{-}S}(z)_i = \frac{z_i - \hat{\mu}}{\hat{\sigma}}, \quad \hat{\sigma} = \sqrt{\frac{1}{m}\sum_{i=1}^m (z_i - \hat{\mu})^2}`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Empirical Mean μ̂ | Variance 1 (÷m)

43. **`layernorm_learnable_affine`**（`prose`）
    - **视觉舞台**：承接上镜标准化向量 $\mathrm{LN\text{-}S}(z)$，两枚金色可调标量旋钮 $\gamma$（拉伸方差）与 $\beta$（平移均值）柔和转动，向量整体平滑放缩与位移至训练所需的最优统计位置。底部用两条细青依赖弧线指出 $\hat{\mu}(z)$ 与 $\hat{\sigma}(z)$ 皆为 $z$ 的函数（求导时不可视作常数）。上方单次 `g.tex`：`\mathrm{LN}(z) = \beta + \gamma \cdot \mathrm{LN\text{-}S}(z)`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Learnable γ, β | μ̂(z), σ̂(z)

44. **`rmsnorm_modern_llms`**（`prose`）
    - **视觉舞台**：与上镜 LayerNorm 公式上下对照：均值项 $-\hat{\mu}$ 与偏置项 $+\beta$ 平滑淡出消去，仅保留原位均方根分母与单枚金色缩放因子 $\gamma$；右侧轻亮 `LLaMA`、`Qwen` 极简徽标文字。居中单次 `g.tex`：`\mathrm{RMSNorm}(z) = \gamma \cdot \frac{z}{\sqrt{\frac{1}{m}\sum_{i=1}^{m} z_i^2}}`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：RMSNorm (2019) | No Mean Shift

45. **`batchnorm_groupnorm_contrast`**（`prose`）
    - **视觉舞台**：`cinema3d.ts` 并排展示三座相同的三维激活张量立方体（轴向：`Batch N` × `Channel C` × `Spatial / Feature M`）：左立方体高亮跨样本切片标 `BatchNorm (Vision)`；中立方体高亮通道分组块标 `GroupNorm (Vision)`；右立方体高亮单样本全特征截面标 `LayerNorm / RMSNorm (LLMs)`，一眼看穿三大归一化切面差异。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：BatchNorm | GroupNorm | LayerNorm

46. **`scale_invariance_forward_and_grad`**（`prose`）
    - **视觉舞台**：左区展示一枚放大镜标量 $\alpha > 0$ 把向量 $z$ 与矩阵参数 `(W, b)` 整体拉伸放大 5 倍，穿过 `LN` 漏斗后输出向量纹丝不动；右区呈现整网权重层级——前 $r-1$ 层亮青标 `Scale-Invariant`，末层 `W_{\mathrm{last}}` 亮金标 `Unnormalized`，下方一根反转比例尺提示梯度按 `1/\alpha` 反向缩放（前向不变但梯度仍敏感）。上方单次 `g.tex`：`\mathrm{LN}(\mathrm{MM}_{\alpha W, \alpha b}(z)) = \mathrm{LN}(\mathrm{MM}_{W, b}(z))`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Scale Invariance | Gradient Caveat

47. **`conv1d_sliding_filter`**（`prose`）
    - **视觉舞台**：画布中段水平排布 $m$ 维信号序列 $z_1 \dots z_m$，两端各以淡灰柔光补齐 $\ell$ 个零填充格；一枚宽度 $k = 2\ell + 1$ 的亮金窗口滤波器 $w = (w_1, \dots, w_{2\ell+1})$ 匀速从左向右滑移，每停驻一格便把窗口内加权和汇入下方输出序列 $\mathrm{Conv1D\text{-}S}(z)_i$。上方单次 `g.tex`：`\mathrm{Conv1D\text{-}S}(z)_i = \sum_{j=1}^{2\ell+1} w_j z_{i-\ell+(j-1)}`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：1D Filter w ∈ ℝᵏ | Zero Padding

48. **`conv_vs_dense_params_question`**（`question` · **提问镜 #4 · 180f 金色思考窗**）
    - **视觉舞台**：左半区展现一块密密麻麻全亮青色的 $m \times m$ 稠密权重矩阵，下方标 `m² Params · O(m²)`；右半区悬停一枚仅含 $k$ 格亮金的微型 1D 滤波器，旁侧留出一块等待揭示结构的神秘 $m \times m$ 空白矩阵轮廓。下方 `(960, 843)` 留足绝对纯黑净空，落音后定格走满 `180f / 3.0s` 倒计时圆弧。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Dense m² | Linear in m

49. **`toeplitz_matrix_sharing`**（`reveal`）
    - **视觉舞台**：接续上镜空白矩阵瞬间亮出惊艳的带状**托普利茨矩阵** $Q$（`main_notes.pdf` Eq. 7.53）：仅主对角线上下共 $k$ 条斜带泛起完全同色的亮金权重 $w_1 \dots w_{2\ell+1}$，其余广袤区域全为纯黑 `0`；随着金色激光束斜扫对角线验证 `Q_{i,j} = Q_{i-1,j-1}`，右侧复杂度条瞬间从 `m²` 坍缩为 `k` 参数与 `O(km)` 计算量。上方单次 `g.tex`：`\mathrm{Conv1D\text{-}S}(z) = Qz, \quad Q_{i,j} = Q_{i-1,j-1}`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Toeplitz Matrix Q | O(km) · k Params

50. **`multichannel_conv1d_and_conv2d`**（`number`）
    - **视觉舞台**：左区展示多通道 `Conv1D`：$C$ 条输入通道经 $k \times C \times C'$ 3D 卷积核张量累加为 $C'$ 条输出通道（单次 `g.tex`：`\mathrm{Conv1D}(z)_i = \sum_{j=1}^{C} \mathrm{Conv1D\text{-}S}_{i,j}(z_j)`）；右区 `cinema3d.ts` 呈现 3D 图像张量 $m \times m \times C$，一枚发光 $k \times k \times C$ 空间滤块在图像表面纵横滑扫生成 $m \times m \times C'$ 特征图（标出 4D 核张量 `C × C' × k × k` 参数 `CC'k²`），尾段微光过渡至现代视觉 Transformer 趋势。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Conv1D (kCC') | Conv2D (CC'k²)

---

## 第六幕 · 现代架构总装、尺度规律与反向传播衔接（镜 51–60）

> 对应全讲 §§7.1–7.3（pp. 80–99）系统综合与 §7.4（p. 99）反向传播衔接。含 **300gsm 档案棉纸切面 #3（镜 55 `layernorm_scale_invariance_proof`）**，其余 9 镜为纯黑 `#000000` 丝绒舞台。核心视觉标杆：端到端完整深度学习数据流图、固定核映射 vs 端到端表征学习对照、现代通用模块拼装、尺度不变性四行严密证明与计算图梯度挑战预告。

51. **`end_to_end_pipeline_assembly`**（`prose`）
    - **视觉舞台**：横贯整幅 1920×1080 舞台的宽银幕数据流图：左端输入张量 $x$ → 串联模块盒（`MM / Conv / Res / LN / σ`）→ Logits $\bar{h}_\theta(x)$ → 三岔概率链接头（`Identity / Sigmoid / Softmax`）→ 负对数似然损失 $J^{(i)}(\theta)$ → `Mini-Batch SGD` 闭合回传弧指向 $\theta$。一束青金光脉沿整条管线从头跑到尾完整走通一轮。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：End-to-End Pipeline | Logits to SGD

52. **`feature_learning_vs_handcrafted`**（`prose`）
    - **视觉舞台**：上下双轨对照：上轨 `Kernel Methods (Ch. 5–6)` 的特征映射 $\phi(x)$ 呈冰冷锁死的静态青框，仅末层线性头 $\theta$ 随训练微动；下轨 `Deep Learning (Ch. 7)` 的倒数第二层表征 $\phi_\beta(x) = a^{[r-1]}$ 呈活态流动的青金特征星云，与线性头 $W^{[r]}$ 同步共舞形变，直至混杂点云被自动揉展为线性可分，并分出一支迁移光束点亮新任务。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Fixed φ(x) | Learned φ_β(x)

53. **`anatomy_of_modern_block`**（`prose`）
    - **视觉舞台**：居中拼装一座高精度的现代通用重复块：输入隐向量 $z$ → `LayerNorm / RMSNorm`（金色定标环）→ 结构化线性混合 + 平滑/门控非线性（`GELU / SwiGLU`）→ 金色旁路 `+ z` 汇合输出。随后该模块沿纵深复制堆叠成一列宏伟发光塔柱，直连 `ResNet-S` 与 `Transformers`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Modern Block | Norm + Nonlin + Skip

54. **`inductive_bias_matrix_spectrum`**（`prose`）
    - **视觉舞台**：一根连续发光光谱条从左至右展现线性算子自由度与归纳偏置的权衡：左端全亮稠密矩阵 `Dense MM (m²)`（零空间约束、全对全交互），右端斜带稀疏 `Toeplitz Conv (k)`（局部性 + 平移不变共享）；中间浮动一枚平衡滑块，展示数据结构匹配时如何以少胜多。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Dense Flexibility | Toeplitz Bias

55. **`layernorm_scale_invariance_proof`**（`reveal` · **300gsm 档案棉纸切面 #3**）
    - **视觉舞台**：平滑淡入全片第 3 处（也是最后一处）300gsm 档案棉纸推导卡（`g.paper`，距镜 28 隔 27 镜 ≈ 19.5 分钟；右下角碳灰署 `Ma & Ng, CS229 Notes, §7.3, pp. 95–98`，100% 纯英文零汉字）。左栏以单次对齐 `g.tex` 完整排版 Eqs. 7.47–7.50 四步严密证明：`\mathrm{LN}(\mathrm{MM}_{\alpha W, \alpha b}(z)) = \beta + \gamma \mathrm{LN\text{-}S}(\alpha \mathrm{MM}_{W,b}(z)) = \beta + \gamma \mathrm{LN\text{-}S}(\mathrm{MM}_{W,b}(z)) = \mathrm{LN}(\mathrm{MM}_{W,b}(z))` 并列 `RMSNorm` 标度公式；右栏以 `g.booktabsRule` 呈现简洁参数对比账本：`Dense (m²CC')` vs `Conv1D (kCC')` vs `Conv2D (k²CC')`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Scale-Invariance Proof | Parameter Ledger

56. **`gradient_scale_subtlety_recap`**（`prose`）
    - **视觉舞台**：回到 `#000000` 纯黑舞台。左右双联仪表盘（纯几何刻度弧，零毛玻璃）：左仪 `Forward Output f(x)` 指针在权重乘数 $\alpha$ 从 `0.2` 扫到 `5.0` 时纹丝不动；右仪 `Gradient Norm \|\nabla_W L\|` 指针同步按 `1/\alpha` 反比例剧烈摆动，直观揭示归一化将尺度敏感度从前向爆炸转移至有效步长动力学的深层机制。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Forward Constant | Gradient ∝ 1/α

57. **`high_dim_landscape_recap`**（`prose`）
    - **视觉舞台**：三枚发光几何徽记在纯黑画布呈黄金三角汇聚：左上 `cinema3d.ts` 迷你鞍面逃逸谷（非凸少坏极小）、右上并行 `Mini-Batch GPUs` 梯度流、正下方发光 `Residual + Norm` 良态光滑碗面，三条流光汇聚中央形成稳健下降的损失曲线。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Saddle Escapes | Parallel SGD | Conditioning

58. **`depth_width_and_compute_budget`**（`number`）
    - **视觉舞台**：清晰的维度-算力可视化图谱：左端两束高维原料 `250k Vocab` 与 `256×256×3 RGB` 汇入首层压缩矩阵，穿过宽阔的 `BLAS` 矩阵块队列；底部居中单次 `g.tex` 写清总参数量账本 `(d+1)m_1 + (m_1+1)m_2 + \dots + (m_{r-1}+1)m_r`，展示现代网络如何将参数预算倾注于恒宽深层组合表征。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Parameter Budget | BLAS Throughput

59. **`remaining_question_gradients`**（`prose`）
    - **视觉舞台**：呼应镜 19 的双焦点图：左侧 `1. Architecture` 亮起温润绿色完成光晕，右侧原本待机的 `2. Backpropagation`（`\nabla_\theta J^{(i)}(\theta)`）骤然放大至画布中央并点亮金色脉冲；成千上万个深埋在多层嵌套模块中的权重节点同时闪耀，等待高效的梯度计算算法。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Architecture Ready | Gradient Challenge

60. **`bridge_to_backpropagation`**（`prose`）
    - **视觉舞台**：一座晶莹剔透的可微计算图（DAG 电路，节点标以 `+`, `×`, `ReLU`, `exp`, `log`，规模为 $S$）静静悬浮于纯黑舞台中央。先有一道亮青前向评估光波自左向右流过全部 $S$ 枚节点算出损失；紧接着一道炽热金色反向光波自右向左以完全相同的步数回溯整座电路，一次性点亮全部参数梯度（标 `O(S)`），画面沉静收束衔接 Chapter 7.4。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Differentiable Circuit | Backpropagation O(S)
