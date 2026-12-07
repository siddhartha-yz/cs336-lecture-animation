# 分镜 · CS229 L13（Diffusion Models II & Foundation Models — Continuous-Time Reverse Diffusion, Linear Probe, Finetuning & LoRA）

> **体量与风格**：6 幕 · 60 镜 · 60 fps · **CS229 Master Edition 英文教授原声 `gemini:Orus`**（`Vertex AI gemini-3.8-flash-tts`，~155 词/分，全片 ~6,808 英文词，总片长约 44 分钟 `master`）+ **100% 纯英文零中文画布（`on_screen_terms: "en"`）** + 外挂双语字幕（`subtitle_mode: "external"`，`--no-subtitles` 无硬字幕母片 + Cloud STT 后置导出 `.en.srt`/`.zh.srt`/`.zh.vtt` 软封装）。100% 忠实于 Stanford CS229 Spring 2026 Lecture 12（Tengyu Ma，YouTube `_kREM2UAiJ8`，人工英文字稿 `cs229-l12-spr26.en.txt`，2,390 行）与官方课程笔记 `main_notes.pdf`（Ch. 14.3–14.4 pp. 184–190、Ch. 15 pp. 191–195）。
>
> **True 3B1B v4 视觉与排版硬纪律（Locked · Zero-Chinese-On-Screen）**：
> - **ZERO 画面中文（`on_screen_terms: "en"` / `[V4-NO-ON-SCREEN-CJK]`）**：1920×1080 视频画布与 300gsm 档案棉纸卡片内**严禁出现任何汉字**！画面仅保留纯几何动画、单次 `g.tex` 公式与极稀疏 1–3 词英文标签；中文 100% 仅存于外挂/软封装字幕（`.zh.srt` / `.zh.vtt` / `zho mov_text`）。
> - **0 抖动锁定 2D 相机（`[V4-BREATHE-JITTER]`）**：`breatheCam()` 永久锁定 `ampScale = 0, ampY = 0`，禁用 `Math.sin`/`Math.cos` 周期呼吸晃动，静态阅读帧满足 `60-frame static-shimmer = 0`。
> - **4× 超采样无 Hinting 文字（`draw.ts`）**：全片英文标注经离屏 4× 超采样精灵渲染，慢速移动零跳格。
> - **恰好 3 处 300gsm 档案棉纸推导卡（`g.paper` + `PAPER_INK`）**：分布于 **Act 1 镜 08**（`s08_boundary_l0_unification_plate` · ~5.5 min）、**Act 3 镜 27**（`s27_oned_bayes_taylor_plate` · ~19.5 min，距镜 08 约 14 min）与 **Act 6 镜 54**（`s54_lora_architecture_and_scaling_plate` · ~39.0 min，距镜 27 约 19.5 min），间距均远超 `5 分钟`，卡内同样 **100% 纯英文 + `g.tex` 公式，零汉字**，右下角规范署名出处，底沿 `y <= 875`。
> - **4 处苏格拉底提问镜（`kind: "question"` · 180f / 3.0s 金色倒计时圆弧）**：分布于 **Act 2 镜 15**、**Act 3 镜 24**、**Act 4 镜 39**、**Act 5 镜 50**；口播期间严禁出现或转动圆弧，落音定格后于 `(960, 843)` 匀速走满 `180f`，全片底沿严守 `y <= 880`（`y = 890..1080` 绝对净空）。
> - **全部十二条 Hard Bans**：0 左上角 PPT 标题/副标题/角标药丸、0 顶部横幅、0 底部三栏摘要横幅与 `bilingualAnchor()`、0 非纸卡 `>48` 字符长句、0 `g.glass()`、0 灰线占位框、0 `"Act N"`/`"Next:"` 报幕、0 拆散横拼 `g.tex`、0 同位交接残影（用 `phaseSwap`）、0 非零 `write:` 底值、0 边缘裁边（`x ∈ [48, 1872]`）。

---

## Act 1 · Completing the Diffusion ELBO: Mean Matching to Noise Prediction (s01–s10)

> 对应原录 `[00:00:05–00:26:52]` + `main_notes.pdf` Ch. 14.1–14.3 pp. 182–187 (Eqs. 14.5, 14.11–14.26)。本幕含 **棉纸推导卡 #1（镜 08）**，其余 9 镜为纯黑 `#000000` 丝绒舞台。核心视觉标杆：前向/逆向马尔可夫链对流、ELBO 三项拆分、条件高斯联合分布椭圆切面、`x_0` 代数消元与噪声预测重参数化。

1. **`s01_diffusion_to_foundation_arc`**（`prose`）
   - **视觉舞台**：纯黑 `#000000` 丝绒底，横贯中段绘出一条优雅发光的课程演进主轴（无卡片外框）：左半段青色粒子云收敛为清晰几何图像（`Diffusion II`），中点经金色流带折向右侧四座依次点亮的星群节点——`Foundation Models`、`Autoregressive LLMs`、`Post-Training RL`、`GPU Systems`，清晰呈现本讲承上启下的课程坐标。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Diffusion II | Foundation Models | Autoregressive LLMs | Post-Training RL | GPU Systems

2. **`s02_forward_reverse_chain_recap`**（`prose`）
   - **视觉舞台**：上下双行发光马尔可夫链（`y ∈ [210, 740]`）：上轨青色前向箭头 `x_0 → x_1 → x_2 → \cdots → x_T` 逐级注入微粒高斯雾，右端 `x_T` 化作标准圆对称白噪声云；下轨金色逆向箭头 `x_T → \cdots → x_{t-1} → x_t` 由神经网络节点驱动，居中下方单次分色 `g.tex` 书写 `p_\theta(x_{t-1} \mid x_t) = \mathcal{N}\big(x_{t-1};\, \mu_\theta(x_t, t),\, \tilde{\beta}_t I\big)`。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Forward Chain q | Reverse Model p_θ | Standard Normal

3. **`s03_elbo_three_parts_decomposition`**（`prose`）
   - **视觉舞台**：上方居中单次 `g.tex` 书写 `\log p_\theta(x_0) \ge \mathcal{L}_{\mathrm{ELBO}}(x_0; q)`，经 KL 链式法则展开为三条发光垂直分支，分别落于左、中、右三个无框几何区：左区珊瑚色 `L_T`（末端先验对齐）、中区亮青色 `\sum_{t=2}^T L_{t-1}`（主去噪 KL 链）、右区金色 `L_0`（终步重建对数似然），三色分明。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：ELBO Bound | Prior L_T | Denoising L_{t-1} | Reconstruction L_0

4. **`s04_prior_kl_vanishes`**（`prose`）
   - **视觉舞台**：`cinema3d.ts` 双重叠 3D 钟形高斯曲面舞台：青色 `q(x_T \mid x_0)` 初始偏离原点且微窄，随着标尺 `T \to \infty` 与 `\bar{\alpha}_T \to 0` 平滑推进，青色钟形曲面缓缓滑动、展开并严丝合缝地与金色静态标准正态曲面 `p_\theta(x_T) = \mathcal{N}(0, I)` 完全重合；上方单次 `g.tex` 显示 `L_T = \mathrm{KL}(q(x_T \mid x_0) \,\|\, p_\theta(x_T)) \to 0`。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Fixed Prior | Signal Washed Out | KL → 0

5. **`s05_joint_gaussian_posterior`**（`prose`）
   - **视觉舞台**：左侧钉住发光白点 `x_0`（条件固定锚点）；右侧二维平面绘出 `(x_{t-1}, x_t)` 给定 `x_0` 时的亮青色旋转联合高斯等高椭圆族；一道金色垂直切平面沿固定 `x_t` 切过联合椭圆，交线上立刻浮现出一条精准的一维高斯切片曲线，上方单次 `g.tex` 写清 `q(x_{t-1} \mid x_t, x_0) = \mathcal{N}\big(\tilde{\mu}_t(x_t, x_0),\, \tilde{\beta}_t I\big)`。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Condition on x_0 | Joint Gaussian | Gaussian Slice

6. **`s06_equal_variance_kl_means`**（`prose`）
   - **视觉舞台**：两座宽度完全锁定一致（`\sigma_t^2 = \tilde{\beta}_t`）的高斯钟形曲线（青色真实后验均值 `\tilde{\mu}_t` 与金色模型预测均值 `\mu_\theta`）并立于纯黑坐标系；两峰之间的水平距离以发光双箭头高亮，随口播收拢。下方居中单次 `g.tex` 书写 `L_{t-1} = \mathbb{E}_q\!\left[\frac{1}{2\tilde{\beta}_t}\,\|\tilde{\mu}_t(x_t, x_0) - \mu_\theta(x_t, t)\|_2^2\right]`，旁绘 `x_0` 与 `x_t` 线性插值线段直觉。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Matched Variance | Mean Distance | Linear Interpolation

7. **`s07_reparameterize_to_noise`**（`reveal`）
   - **视觉舞台**：代数变换核心高潮！上方展示闭式前向展开 `x_t = \sqrt{\bar{\alpha}_t}\,x_0 + \sqrt{1 - \bar{\alpha}_t}\,\hat{\epsilon}_t`，高亮项 `x_0` 沿金色弧线反解代入 `\tilde{\mu}_t`，视觉上 `x_0` 优雅淡出、仅留已知项 `x_t` 与噪声项 `\hat{\epsilon}_t`；下半区以 `phaseSwap` 亮出硬编码已知部分的神经网络参数化单次 `g.tex`：`\mu_\theta(x_t, t) = \frac{1}{\sqrt{\alpha_t}}\!\left(x_t - \frac{\beta_t}{\sqrt{1-\bar{\alpha}_t}}\,\epsilon_\theta(x_t, t)\right)`。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Eliminate x_0 | Known x_t | Noise Network ε_θ

8. **`s08_boundary_l0_unification_plate`**（`reveal` · **300gsm 档案棉纸推导卡 #1**）
   - **视觉舞台**：平滑切入全片第 1 处 300gsm 档案棉纸推导卡（`g.paper`，`x ∈ [150, 1770]`, `y ∈ [95, 845]`，`PAPER_INK` 墨黑、藏青、朱砂红分色，右下角署 `Ma & Ng, CS229 Notes, Ch. 14.3, pp. 186–187`，零汉字）。上区以 `g.booktabsRule` 框出马尔可夫简化 `p_\theta(x_0 \mid x_{1:T}) = p_\theta(x_0 \mid x_1) = \mathcal{N}(\mu_\theta(x_1, 1), \sigma_1^2 I)` 与负对数似然 `L_0 = \frac{1}{2\sigma_1^2}\mathbb{E}_q\|x_0 - \mu_\theta(x_1, 1)\|_2^2 + \frac{d}{2}\log(2\pi\sigma_1^2)`；下区令 `\tilde{\mu}_1(x_1, x_0) = x_0 = (x_1 - \sqrt{\beta_1}\hat{\epsilon}_1)/\sqrt{\alpha_1}`，以钢笔箭头汇聚至统一公式 `L_0 = \frac{\beta_1}{2\sigma_1^2 \alpha_1}\mathbb{E}\|\hat{\epsilon}_1 - \epsilon_\theta(x_1, 1)\|_2^2 + \text{const}`，与 `t \ge 2` 完美同构。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Boundary Term L_0 | Markov Property | Unified Noise Form

9. **`s09_dropping_weights_marginal_noise`**（`prose`）
   - **视觉舞台**：回到纯黑丝绒底，居中悬浮带复杂系数的单次 `g.tex`：`L_{t-1} = \frac{\beta_t^2}{2\tilde{\beta}_t \alpha_t(1-\bar{\alpha}_t)}\,\mathbb{E}\|\hat{\epsilon}_t - \epsilon_\theta(x_t, t)\|_2^2`。先以柔和珊瑚斜线划淡复杂前置系数，化繁为简为纯净无权 MSE；右侧绘制各时间步 `\hat{\epsilon}_1, \dots, \hat{\epsilon}_T` 的相关连线，随后聚光灯只照亮单个采样步 `t`，展示其边缘分布 `\hat{\epsilon}_t \sim \mathcal{N}(0, I)`，下标 `t` 优雅隐去变为纯净 `\epsilon`。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Drop Weights | Marginal N(0, I) | Clean ε

10. **`s10_denoising_is_generation_bridge`**（`prose`）
    - **视觉舞台**：左右双拱对称发光桥（`g.bezier` 金属青金弧线）：左岸为高维不可解边际似然 `\log p_\theta(x_0)`，桥身五道精炼刻度依次闪亮（ELBO → Matched Variance → Eliminate `x_0` → Unify `L_0` → Unweighted MSE），右岸稳稳落定于简洁平方误差 `\|\epsilon - \epsilon_\theta(x_t, t)\|_2^2`，确立「去噪即生成」的概率桥梁。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Likelihood | Denoising = Generation | Noise MSE

---

## Act 2 · Diffusion Training, Sampling & Why Small Steps Work (s11–s20)

> 对应原录 `[00:26:52–00:36:50]` + `main_notes.pdf` Ch. 14.3–14.4 pp. 187–188 (Eqs. 14.27–14.30)。全幕纯黑丝绒底；**镜 15 为提问镜 #1（180f 金色倒计时圆弧）**。核心视觉标杆：五步训练循环闭环流水线、逆时采样逐步退雾动画、四层 ML 模块栈、1000 步由粗到细轮廓锐化光谱。

11. **`s11_training_loop_five_steps`**（`prose`）
    - **视觉舞台**：纯黑底中央展开一座顺时针发光五节点闭环运算图（无卡片框，用精准几何连线与脉冲光粒驱动）：`1. Sample x_0` → `2. Sample t ~ Unif{1..T}`（上方 T 项长和闪烁随机抽中单项）→ `3. Sample ε ~ N(0, I)` → `4. Build x_t`（居中单次 `g.tex`: `x_t = \sqrt{\bar{\alpha}_t}\,x_0 + \sqrt{1-\bar{\alpha}_t}\,\epsilon`）→ `5. Grad Step`（`L_t(\theta) = \|\epsilon - \epsilon_\theta(x_t, t)\|_2^2`），粒子持续循环更新 `\theta`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Training Loop | Stochastic Timestep | Gradient Step

12. **`s12_sampling_loop_reverse_time`**（`prose`）
    - **视觉舞台**：水平自右向左推进的逆时生成舞台：最右端 `t = T` 为一片纯白噪声像素方阵，时间游标自 `T \to T-1 \to \cdots \to 1` 平滑左移；每步脉冲穿入中央神经网络图标 `\epsilon_\theta(x_t, t)`，输出经闭式线组合合成均值 `\mu_\theta(x_t, t)`，叠加缩放随机扰动 `\sigma_t \xi`（单次 `g.tex`: `x_{t-1} = \mu_\theta(x_t, t) + \sigma_t \xi`），左侧像素方阵由纯噪逐级显影为清晰几何轮廓。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Reverse Sampling | t = T → 1 | x_{t-1} = μ_θ + σ_t ξ

13. **`s13_why_add_noise_in_reverse`**（`prose`）
    - **视觉舞台**：双轨轨迹对照图（`y ∈ [170, 800]`）：上轨关闭步间噪声（`\sigma_t = 0`），多条逆向粒子流过早坍缩成一条模糊灰暗的平均均值线；下轨保留正确尺度噪声 `\sigma_t = \sqrt{\tilde{\beta}_t}`（仅在 `t = 1` 置 `\xi = 0`），粒子群保持丰富随机展开并精准填满左侧双峰数据分布的每一支，直观说明逆向链仍具随机性。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Mean Collapse | Stochastic Reverse | ξ = 0 at t = 1

14. **`s14_loss_architecture_optimizer_stack`**（`prose`）
    - **视觉舞台**：四层优雅横向水平分层架构带（`g.gradRect` 柔和色带，绝无 SaaS 卡片框）：顶层亮青 `Data · Architecture · Loss`（随口播在 `Diffusion`、`LLM`、`Linear Regression` 三个图标间无缝切换），中层金色 `Autodiff & Backprop`（实时反向红色链式梯度脉冲），底层碧绿 `Universal Optimizers: SGD / Adam`（横跨三类应用保持常亮通用）。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Task Loss | Backprop / Autodiff | Universal Optimizers

15. **`s15_why_thousand_steps_question`**（`question` · **提问镜 #1 · 180f 金色思考窗**）
    - **视觉舞台**：上下强对比几何舞台（底沿 `y <= 780`，为 `(960, 843)` 留出绝对净空）：上轨仅 1 步直接映射（单个粗大双向双向发光箭头连接 `x_0` 与 `z`，双向标注 `Learned Encoder ↔ Learned Decoder`）；下轨延展出一条密密麻麻跨越 `1000` 个纤细刻度的漫长扩散链（`T = 1000`）。口播期间倒计时环不出现；落音后定格，`(960, 843)` 升起 `#FFD43B` `3.0s (180f)` 金色倒计时圆弧匀速走满。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：1-Step Learned Map | T = 1000 Chain | Why Easier

16. **`s16_fixed_forward_halves_burden`**（`reveal`）
    - **视觉舞台**：左右对照动力系统图：左半区传统双边可学模型（两个互相追逐旋转的橙红齿轮 `Encoder(φ)` 与 `Decoder(θ)`，目标不断晃动难以咬合）；右半区扩散模型将前向轨道锁定为一道冷冽静止的钢蓝轨道（`Fixed Forward q`），所有金色梯度箭束集中倾注于单一逆向网络 `p_\theta`，优化轨迹瞬间笔直收敛。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Moving Target | Fixed Forward q | One-Sided Learning

17. **`s17_local_easy_coarse_to_fine`**（`prose`）
    - **视觉舞台**：全幅横向三段式由粗到细频谱演进舞台：最右侧 `t ≈ 1000` 白噪声微调出极淡低频轮廓波（`Global Contour`）；中段 `t ≈ 500` 中频几何结构与主体形态清晰显现（`Coarse Structure`）；最左侧 `t ≈ 50 → 0` 高频细纹与锐利边缘精雕成形（`Fine Details`）。下方一根连续曲率条展示每个局部步的非线性难度极低。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Global Contour | Structure | Fine Details

18. **`s18_representation_and_learnability`**（`prose`）
    - **视觉舞台**：`cinema3d.ts` 双损失地形对比：左侧一座峭壁林立、布满险峻局域陷阱的 3D 峡谷象征「一步直达全局生成」的崎岖优化地形；右侧一排平滑柔和的二次碗状浅谷象征「千步局部噪声回归」，金色梯度球在左侧反复受困，在右侧轻松滚入谷底，视觉阐释表达能力（Representation）与可学习性（Learnability）的本质区别。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Expressivity | Learnability | Local Regression

19. **`s19_gaussian_reverse_assumption_puzzle`**（`prose`）
    - **视觉舞台**：左侧描绘一个多峰扭曲的真实数据分布 `p_{\mathrm{data}}(x_0)`（三个高低不等的非对称峰值），右侧是一张规整对称的单峰高斯轮廓 `p_\theta(x_{t-1} \mid x_t)`。一条大步长跨度弧线连接两者时，真实边际逆向后验 `q(x_{t-1} \mid x_t)` 呈现明显双峰歪斜形态，与单峰高斯产生肉眼可见的错配缺口——埋下悬念。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Multimodal Data | Gaussian Assumption | Large-Step Mismatch

20. **`s20_bridge_to_continuous_time`**（`prose`）
    - **视觉舞台**：承接上镜离散阶梯折线（`T = 5 → 20 → 100 → \infty`），时间步长 `h \to 0` 丝滑加密，离散点阵如水银般融合成一条连续发光的布朗运动轨迹曲线；右上角轻浮年份坐标 `1982` 与公式预告 `dX_t = f\,dt + g\,dW_t`，无缝推入连续时间随机微分方程舞台。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：h → 0, T → ∞ | Continuous Time | Reverse SDE

---

## Act 3 · Continuous-Time View of Reverse Diffusion & Anderson's Theorem (s21–s30)

> 对应 `main_notes.pdf` Ch. 14.4 pp. 188–190 (Theorem 14.4.1, Eqs. 14.30–14.40, Anderson 1982)。本幕含 **提问镜 #2（镜 24）** 与 **300gsm 棉纸推导卡 #2（镜 27）**（距镜 08 相隔 19 镜 ≈ 14.0 分钟 `>> 5` 分钟）。核心视觉标杆：维纳过程路径族、离散-连续词典映射、逆时得分向量场 `\nabla_x \log p_{T-\tau}` 3D 引导奇观、一维贝叶斯配方法恢复局部高斯。

21. **`s21_forward_sde_wiener`**（`prose`）
    - **视觉舞台**：纯黑丝绒底，横轴连续时间 `0 \le t \le T`，左侧从一簇集中起始点出发的二十余条发光青色连续路径随时间向右平滑扩散成布朗运动扇面；居中上方单次分色 `g.tex` 写清 Eq. 14.30：`dX_t = \textcolor{cyan}{f(X_t, t)\,dt} + \textcolor{gold}{g(t)\,dW_t}`，放大镜特写某微元段展示微位移 `dW_t \sim \mathcal{N}(0, dt)`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Forward SDE | Wiener Process W_t | Brownian Motion

22. **`s22_drift_and_diffusion_dictionary`**（`prose`）
    - **视觉舞台**：左右对称精准映射对照舞台（无卡片框，以发光双色连线一一锚定）：左侧为离散前向步 `(\sqrt{\alpha_t}-1)x_{t-1}` 与 `\beta_t`，右侧为连续漂移 `f(X_t, t)\,dt` 与微元噪声方差 `g(t)^2 dt`；下方两条同步演进的密度轮廓展示清晰双峰 `p_0` 如何在漂移与扩散共同作用下化为平滑单峰高斯 `p_T`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Drift f(X_t, t) dt | Variance g(t)² dt | p_0 → p_T

23. **`s23_defining_reverse_time_tau`**（`prose`）
    - **视觉舞台**：上下两条反向同步的发光时间标尺：上轨原时钟 `t` 从 `0` 指向 `T`（右侧高亮密度 `p_t` 切片），下轨逆时钟 `\tau` 从 `0` 指向 `T`，一枚金色联动游标沿 `t = T - \tau` 同步滑动，将上轨状态实时镜像为下轨轨迹 `Y_\tau = X_{T-\tau}`（居中单次 `g.tex`），清晰标明 `\tau = 0` 对应纯噪、`\tau = T` 回到洁净数据。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Original Clock t | Reversed Clock τ | Y_τ = X_{T-τ}

24. **`s24_reverse_drift_not_enough_question`**（`question` · **提问镜 #2 · 180f 金色思考窗**）
    - **视觉舞台**：上下分屏向量场对照（底沿 `y <= 780`，为 `(960, 843)` 留出净空）：上屏确定性 ODE（`g = 0`），青色粒子沿箭头 `f` 向前，只需把箭头翻转成 `-f` 便原路精准折返；下屏开启布朗噪声，粒子已弥散为宽大高斯云，若仅翻转 `-f` 并叠加扩散，云团反而继续膨胀发散、彻底错过左侧原始数据峰。口播完毕定格，`(960, 843)` 走满 `180f / 3.0s` 金色倒计时圆弧。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Deterministic ODE | Flip -f Only | Cloud Diverges

25. **`s25_anderson_theorem_score_reveal`**（`reveal` · **本幕 Cinema 3D 视觉奇观**）
    - **视觉舞台**：`cinema3d.ts` 全景 3D 密度地形与得分向量场！半透明青色 3D 边际密度曲面 `p_{T-\tau}(x)` 随 `\tau` 演化，曲面上密布亮金色梯度箭头 `\nabla_x \log p_{T-\tau}(x)`，像引力场般将弥散粒子从低密度荒原精准拉回高密度山脊！上方居中单次分色 `g.tex` 庄重书写 Theorem 14.4.1 (Eq. 14.32)：`dY_\tau = \big[-f(Y_\tau, T-\tau) + \textcolor{gold}{g(T-\tau)^2 \nabla_x \log p_{T-\tau}(Y_\tau)}\big]d\tau + g(T-\tau)\,d\bar{W}_\tau`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Anderson (1982) | Score ∇ log p | Reverse Diffusion

26. **`s26_original_time_sde_equivalent`**（`prose`）
    - **视觉舞台**：平滑切换至经典论文常见记法：居中展示两条并行单次 `g.tex` 公式，上行为前向 `\tau` 形式（Eq. 14.32），下行为逆向原时 `t: T \to 0` 形式（Eq. 14.33）：`d\bar{X}_t = \big[f(\bar{X}_t, t) - g(t)^2 \nabla_x \log p_t(\bar{X}_t)\big]dt + g(t)\,d\bar{W}_t`。一枚金色负号变换透镜滑过 `dt = -d\tau`，将括号内正负号无缝翻转对齐，一目了然。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：t : T → 0 | Negative dt | Identical Dynamics

27. **`s27_oned_bayes_taylor_plate`**（`reveal` · **300gsm 档案棉纸推导卡 #2**）
    - **视觉舞台**：平滑切入全片第 2 处 300gsm 档案棉纸推导卡（`g.paper`，`x ∈ [150, 1770]`, `y ∈ [95, 845]`，`PAPER_INK` 墨黑、藏青、朱砂红分色，右下角署 `Anderson 1982 · Ma & Ng, CS229 Notes, Ch. 14.4, pp. 188–190`，距镜 08 约 14 分钟，零汉字）。上区以钢笔小图示意一维小步 `h` 下前向高斯转移 `X_{T-\tau} \mid (X_{T-\tau-h}=z) \approx \mathcal{N}(z + hf,\, h)`（Eq. 14.35）；下区写明条件事件 `Y_\tau = y` 与贝叶斯法则单次 `g.tex`（Eq. 14.36）：`p(Y_{\tau+h}=z \mid Y_\tau=y) \propto p(X_{T-\tau}=y \mid X_{T-\tau-h}=z)\,p_{T-\tau-h}(z)`，水彩柔光标出 `\sqrt{h}` 局部邻域。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：1D Unit Noise g = 1 | Step Size h | Bayes' Rule

28. **`s28_completing_the_square_gaussian`**（`prose`）
    - **视觉舞台**：回到纯黑丝绒底，展示极简几何泰勒局部展开与配方法魔术：左区绘制光滑对数密度曲线 `\log p_{T-\tau-h}(z)`，在 `y` 邻域 `|u| = |z - y| \sim \sqrt{h}` 内被一条金色切线精准贴合（Eq. 14.37）；右区逐行 `phaseSwap` 单次 `g.tex` 演绎 Eqs. 14.38–14.39：前向对数二次项 `-\frac{u^2}{2h} - f u` 与先验线性斜率 `+\partial_x \log p \cdot u` 顺畅配方合并为 `-\frac{1}{2h}\big(u - h[-f + \partial_x \log p]\big)^2 + \mathrm{const} + O(h)`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：u = z − y ~ √h | Local Taylor | Complete the Square

29. **`s29_why_reverse_kernels_are_gaussian`**（`reveal`）
    - **视觉舞台**：重现镜 19 的非对称多峰数据分布，但此时将步长滑块 `h` 持续缩微！肉眼可见真实逆向转移核的歪斜双峰在极小窗口 `\sqrt{h}` 内被迅速拉平、蜕变为一座精准对称的亮金色局部高斯钟形曲线！上方单次 `g.tex` 定格 Eq. 14.40：`Y_{\tau+h} \mid (Y_\tau = y) \approx \mathcal{N}\big(y + h[-f(y, T-\tau) + \partial_x \log p_{T-\tau}(y)],\, h\big)`，并平滑延展至一般维度方差 `g(T-\tau)^2 h`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Small Step h | Locally Gaussian | Mystery Resolved

30. **`s30_diffusion_complete_paradigm_shift`**（`prose`）
    - **视觉舞台**：左半画布将离散噪声预测 `\|\epsilon - \epsilon_\theta\|_2^2` 与连续逆时得分 SDE 收束为一枚晶莹旋转的青金几何徽记（Diffusion Closed）；一道温暖金色星桥向右展开，点亮一颗庞大的深空星云核心——预训练大模型与无限下游任务星辰，顺滑过渡至基础模型时代。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Diffusion Complete | Paradigm Shift | Foundation Models

---

## Act 4 · The Foundation Model Paradigm: Pretraining, Adaptation & Multi-Minima Landscapes (s31–s40)

> 对应原录 `[00:36:51–00:57:45]` + `main_notes.pdf` Ch. 15 intro & 15.1 pp. 191–194 (Eqs. 15.1–15.5, Fig. 15.1)。全幕纯黑丝绒底；**镜 39 为提问镜 #3（180f 金色倒计时圆弧）**。核心视觉标杆：2020 年夏单文本框 Playground 极简复现、互联网无标签海流汇聚预训练底座、100+ 任务辐射星阵、线性探测冻结几何与 **3D 百万全局极小值盆地地形（`cinema3d.ts`）**。

31. **`s31_summer_2020_playground_origin`**（`prose`）
    - **视觉舞台**：纯黑丝绒底中央绘制一座极简几何线框界面（呼应 2020 年夏斯坦福 SAIL 实验室回忆，非 SaaS 面板）：唯一一块干净文本流框，青色输入提示词与金色生成续写在同一行里连续流淌，右侧纤细垂直滑块刻着 `Temperature` 与 `Model`，顶部标注年份 `Summer 2020 · GPT-3`，再现前 ChatGPT 时代历史现场。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Summer 2020 | GPT-3 Playground | Single Text Stream

32. **`s32_coining_foundation_models`**（`prose`）
    - **视觉舞台**：水平时间演进轴（`2018 → 2019 BERT → 2020 GPT-3 → 2021 Stanford Survey → Post-2022`）：居中金色光环标注 `Foundation Models`（引述 `Bommasani et al. 2021`），细体文字 `Emergent Paradigm` 经轻柔双层渐变蜕变为厚重亮白 `The New Paradigm`；下方高亮 `2019–2022` 适配方法区间以呼应本讲重心。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：BERT (2019) | GPT-3 (2020) | Bommasani et al. (2021) | The New Paradigm

33. **`s33_two_phases_massive_unlabeled`**（`prose`）
    - **视觉舞台**：宏阔的两阶段流水线：左半区一片规模悬殊的浩瀚未标注数据粒子海（微缩几何符号代表 HTML 标签、文档流与杂乱文本，过滤波束逐步提纯洁净度），汇入居中大型发光神经网络底座，上方单次 `g.tex` 书写 Eq. 15.1：`L_{\mathrm{pre}}(\theta) = \frac{1}{n}\sum_{i=1}^{n}\ell_{\mathrm{pre}}(x^{(i)}, \theta)`，经 SGD/Adam 优化输出亮金色参数 `\hat{\theta}`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Phase 1: Pretraining | Massive Unlabeled Data | Self-Supervised θ̂

34. **`s34_unlimited_downstream_tasks`**（`prose`）
    - **视觉舞台**：左右范式对比：左侧孤立的旧范式——`Classification`、`Detection`、`Bounding Box` 各自独立训练小网络（或多任务最多 3 个孤岛）；右侧单枚庞大的金色预训练底座 `\hat{\theta}` 向四周均匀放射出上百条纤细发光丝带（标注 `100+ Tasks`），外环任务与领域的虚线边界逐渐融化消失。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Single / 3-Task Silos | One Foundation θ̂ | 100+ Tasks

35. **`s35_few_shot_and_zero_shot`**（`number`）
    - **视觉舞台**：二维坐标象限图（横轴下游样本数 `n_{\mathrm{task}}` 对数刻度：`0`、`5–10`、`10^3+`；纵轴是否更新参数：`Update Weights` vs `Prompt Only`）：右下角高亮 `n_{\mathrm{task}} = 0`（`Zero-Shot` 纯自然语言指令）；中段高亮 `5–10` 枚样本点（`Few-Shot` 如情感分类）；左侧高亮 `Labeled Dataset` 与本讲重点「参数更新适配」，清晰界定边界。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：n_task ≪ n | Few-Shot (5–10) | Zero-Shot (n = 0)

36. **`s36_representation_learning_phi`**（`prose`）
    - **视觉舞台**：一条干净发光的编码管线：左侧原始输入符号 `x` 流入固定拓扑结构的深层神经网络架构 `\phi_\theta`，右侧输出一支在 `m` 维空间中清晰指向语义聚类的金色向量柱 `\phi_{\hat{\theta}}(x) \in \mathbb{R}^m`（底部并列短标 `Feature / Embedding / Representation`），凸显权重 `\hat{\theta}` 紧绑定于固定网络骨架。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Architecture φ_θ | Pretrained Weights θ̂ | Embedding ∈ R^m

37. **`s37_domain_specific_to_omni`**（`prose`）
    - **视觉舞台**：左右演进图：左侧（`2021–2023`）两条并行域专用管道——视觉编码器（点亮医学影像微缩切片接多支小型线性分类头）与语言编码器各自运转；右侧（`2026`）四道彩光流（Image、Text、Audio、Video）优雅汇聚进一座统一的纯白青金 `Omni / Multimodal` 核心。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Medical Imaging | Domain-Specific | 2026 Omni Models

38. **`s38_linear_probing_formulation`**（`prose`）
    - **视觉舞台**：左侧网络骨架 `\phi_{\hat{\theta}}` 覆盖一层冰蓝冷光锁定纹（`Frozen θ̂`），右侧输出嵌入空间中两团原本非线性缠绕的数据经 `\phi_{\hat{\theta}}` 展开后变得线性可分，一条亮金色线性超平面法向量 `w \in \mathbb{R}^m` 顺畅旋转切分两类！上方单次 `g.tex` 书写 Eq. 15.2：`\min_{w \in \mathbb{R}^m} \frac{1}{n_{\mathrm{task}}}\sum_{i=1}^{n_{\mathrm{task}}}\big(y_{\mathrm{task}}^{(i)} - w^\top \phi_{\hat{\theta}}(x_{\mathrm{task}}^{(i)})\big)^2`，角落极简徽标点出 `Mechanistic Interpretability`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Frozen Backbone θ̂ | Linear Head w | Mechanistic Interpretability

39. **`s39_finetuning_same_loss_question`**（`question` · **提问镜 #3 · 180f 金色思考窗**）
    - **视觉舞台**：左右对称双轨实验台（底沿 `y <= 780`，为 `(960, 843)` 留出净空）：两条轨道顶部共享完全相同的下游损失公式 `g.tex`: `\min_{w,\theta}\frac{1}{n_{\mathrm{task}}}\sum \ell_{\mathrm{task}}(y^{(i)}, w^\top \phi_\theta(x^{(i)}))`。左轨起点标 `Random θ`、右轨起点标 `Pretrained θ̂`；两条训练损失曲线同步掉到 `Train Loss = 0`，但右侧测试准确率曲线高耸入云、左侧却趴在低位。落音定格后 `(960, 843)` 走满 `180f / 3.0s` 金色倒计时圆弧。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Identical Task Loss | Train Loss → 0 | Vast Test Gap

40. **`s40_millions_of_global_minima`**（`reveal` · **本幕 Cinema 3D 视觉奇观**）
    - **视觉舞台**：`cinema3d.ts` 全屏 3D 过参数化损失地形！整片浩瀚曲面底部布满成千上万个高度齐平于零（`Train Loss = 0`）的盆地——但盆地颜色按测试泛化误差着色：绝大多数呈深珊瑚色（差泛化），只有特定区域的宽阔翠绿盆地拥有极高测试精度。一颗随机初始化白球滚入珊瑚劣盆，而起点放在 `\hat{\theta}` 的金色球稳稳滑入宽阔翠绿优盆！右下极简轻闪 `Continued Pretraining`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Millions of Global Minima | Pretrained Basin θ̂ | Test Generalization

---

## Act 5 · Feature Distortion, LP-FT & The Birth of LoRA (s41–s50)

> 对应原录 `[00:59:43–01:07:42]` + `main_notes.pdf` Ch. 15.1–15.2 pp. 193–195 (Fig. 15.1, Eqs. 15.6–15.8, Kumar et al. 2022, Hu et al. 2022)。全幕纯黑丝绒底；**镜 50 为提问镜 #4（180f 金色倒计时圆弧）**。核心视觉标杆：随机头反向梯度冲击扭曲表征几何、LP-FT 两阶段稳健对齐、稠密巨矩阵分解为双窄低秩矩阵 `B \cdot A` 的 50× 压缩动画。

41. **`s41_joint_optimization_nonlinearity`**（`prose`）
    - **视觉舞台**：左区展示线性探测（仅 `w` 可动，呈光滑对称单一凸碗 `Convex in w`）；右区展示全量微调（`w` 与 `\theta` 双旋钮联动、反向传播红光穿透整座深网，曲面变为非凸耦合地形 `Joint (w, θ)`），直观呼应课堂学生关于联合优化非线性的追问。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Linear Probe: Convex w | Finetuning: Joint (w, θ) | Nonlinear Coupling

42. **`s42_random_head_distorts_features`**（`prose`）
    - **视觉舞台**：一幅生动的 2D 语义特征空间动画：纯净整齐的预训练特征星群（青色与绿色的分布内样本、柔和紫色分布外 OOD 样本）原本井然有序；上方一枚指向荒谬随机方向的珊瑚色初始头 `w_{\mathrm{rand}}` 发射出猛烈震荡的反向梯度冲击波，强行把原本规整的特征星群拉扯扭曲变形，尤其是紫色 OOD 样本被彻底撕碎混叠。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Random Head w | Gradient Shock | Feature Distortion

43. **`s43_lp_ft_two_stage_protocol`**（`reveal`）
    - **视觉舞台**：清晰的两阶段时序舞台（`Kumar et al. 2022`）：Stage 1 冰蓝锁定 `\hat{\theta}`，仅让 `w` 快速平稳旋转到位成为对齐头 `w_0`（居中单次 `g.tex`: `w_0 = \arg\min_w L(w, \hat{\theta})`）；随后锁扣优雅弹开进入 Stage 2，自 `(w_0, \hat{\theta})` 联合微调 `\min_{w,\theta} L(w, \theta)`，两条阶段衔接毫无突兀震荡。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Stage 1: Freeze θ̂ → w_0 | Stage 2: Joint (w_0, θ̂) | LP-FT (2022)

44. **`s44_why_lp_ft_preserves_ood`**（`prose`）
    - **视觉舞台**：承接镜 42 特征空间并置对照：左侧 `Random-Head FT` 中 `\theta` 位移箭矢冗长剧烈、紫色 OOD 簇混乱重叠；右侧 `LP-FT` 中先就位的 `w_0` 让 Stage 2 传回的梯度纤细精准，`\theta` 仅做微小定向微调，分布内边界精准而紫色 OOD 几何结构几乎毫发无损。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Small Representation Drift | Preserved OOD Geometry | Aligned Gradients

45. **`s45_why_change_billions_overkill`**（`prose`）
    - **视觉舞台**：尺度对比天平舞台：左侧是一块庞大密实的十亿级参数矩阵立方体（`Billions of Parameters`），右侧仅悬浮零星几颗精致下游样本光点（`Small Downstream Data`）；试图撼动整座十亿参数巨山时，下方过拟合警戒弧闪烁珊瑚红光，引出「小适配无需全改」的动因。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Billions of Params | Small Task Data | Overkill & Overfitting

46. **`s46_choosing_subset_vs_low_rank`**（`prose`）
    - **视觉舞台**：同一块 `d \times d` 矩阵的两种约束演示：左矩阵尝试盲选稀疏坐标子集（零散随机高亮方格闪来闪去，无从判断该解锁哪些条目）；右矩阵允许所有位置参与变动，却将整张更新矩阵柔和投影进一条纤细的 `r` 维低秩子空间流形，全局联动又大幅压缩自由度。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Arbitrary Subset? | Low-Rank Subspace | Structured Degrees of Freedom

47. **`s47_lora_matrix_factorization`**（`reveal`）
    - **视觉舞台**：经典 LoRA 并联双支路几何动画（`Hu et al. 2022`）：输入向量 `x` 自底部流入并分叉——左主干穿过庞大的冰蓝冻结方阵 `W_0 \in \mathbb{R}^{d_{\mathrm{out}} \times d_{\mathrm{in}}}`；右旁路穿过一座纤细的金色沙漏瓶颈：先经矮宽矩阵 `A \in \mathbb{R}^{r \times d_{\mathrm{in}}}` 压缩至窄颈 `r`，再经瘦高矩阵 `B \in \mathbb{R}^{d_{\mathrm{out}} \times r}` 还原并乘以缩放 `\alpha / r`，最终与主干相加汇合。上方单次 `g.tex` 写清 Eq. 15.7：`h = W_0 x + \frac{\alpha}{r}\,B A x`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Frozen W_0 | Low-Rank B A | Scaling α / r

48. **`s48_lora_parameter_count_50x`**（`number`）
    - **视觉舞台**：精准按真实面积比例绘制的矩阵体量对照：左侧一块 `1000 \times 1000` 巨型方块标注 `d^2 = 1,000,000`；右侧瘦条 `B`（`1000 \times 10`）与扁条 `A`（`10 \times 1000`）并置，总面积骤缩至细小一角 `2dr = 20,000`！下方 `g.gradRect` 柱状比例条醒目呈现 `50×` 参数压缩，旁附通式单次 `g.tex`：`r(d_{\mathrm{out}} + d_{\mathrm{in}}) \ll d_{\mathrm{out}} d_{\mathrm{in}}`（Eq. 15.8）。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：d = 1000, r = 10 | 1,000,000 vs 20,000 | 50× Reduction

49. **`s49_lora_zero_init_full_rank`**（`prose`）
    - **视觉舞台**：三帧紧凑几何验证依次点亮（无卡片框）：第一，`B = 0`（透明虚空）与随机 `A` 相乘得 `BA = 0`，输出严格等于 `W_0 x`；第二，奇异值柱状谱显示满秩 `W_0` 叠加低秩 `(\alpha/r)BA` 后，所有 `d` 个奇异值依然非零（`Final Matrix = Full Rank`）；第三，`A`（青色）与 `B`（金色）独立自由变化且互不相等，排除对称偏置误解、确认为低秩偏置。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：B = 0 Init | Full-Rank W_0 + ΔW | Low-Rank Bias Only

50. **`s50_lora_compute_myth_question`**（`question` · **提问镜 #4 · 180f 金色思考窗**）
    - **视觉舞台**：左侧悬挂刚刚验证的亮青标牌 `50× Fewer Trainable Params`，向右投射出一道金色问号光束指向右侧两座待揭晓的性能仪表表盘：`Training FLOPs` 与 `GPU Memory`（指针悬停在待判区间，底沿 `y <= 780`，确保 `(960, 843)` 绝对净空）。口播完毕定格，`(960, 843)` 匀速走满 `180f / 3.0s` `#FFD43B` 金色倒计时圆弧。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：50× Fewer Params | Training FLOPs? | GPU Memory?

---

## Act 6 · Systems Truth of LoRA, Multi-Tenant Serving & Synthesis (s51–s60)

> 对应原录 `[01:07:42–01:15:47]` + `main_notes.pdf` Ch. 15.2 pp. 194–195 & Ch. 16 preview p. 196。本幕含 **300gsm 棉纸推导卡 #3（镜 54）**（距镜 27 相隔 27 镜 ≈ 19.5 分钟 `>> 5` 分钟）。核心视觉标杆：前向/反向 FLOPs 真相条形剖析、Adam 6–12× 显存与 FSDP 分片动画、**多租户共享 `W_0` + 千路轻量 Adapter 热切换星阵**、Figure 15.1 四法全景图谱。

51. **`s51_lora_forward_backward_compute`**（`reveal`）
    - **视觉舞台**：上下两条计算流水线实测 FLOPs 条（`g.gradRect` 真实比例长度）：上行前向传播中，巨型冰蓝条 `W_0 x` 占去绝大部分耗时，细小金色条 `B A x` 几乎不可见；下行反向传播分叉为两条支路——微小的权重梯度 `\nabla_{A,B}` 确实缩窄，但传向浅层的激活梯度仍必须乘以庞大冰蓝条 `W_0^\top`！右侧总算力柱对比 `Full FT` vs `LoRA` 几乎等高。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Forward: W_0 x Bottleneck | Backward: W_0ᵀ Activations | FLOPs ≈ Unchanged

52. **`s52_optimizer_states_and_activations`**（`prose`）
    - **视觉舞台**：两座竖直堆叠的 GPU 显存剖析柱（`Full FT` vs `LoRA`，纯几何 `g.gradRect` 分段条）：自底向上依次为 `Base Weights W_0`（两者相同，常驻）、`Activations`（两者相同，未缩减）、`Gradients` 与 `Adam States (6–12×)`（在 `Full FT` 中高耸入云，在 `LoRA` 中骤缩为一缕纤细金线，仅存 `A, B` 状态）。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Weights W_0 | Activations | Adam States (6–12×)

53. **`s53_fsdp_sharding_and_edge_case`**（`prose`）
    - **视觉舞台**：左半区 `Multi-GPU FSDP`：四枚发光 GPU 芯片并排，原本庞大的梯度与优化器状态条被切分为 4 份薄片均匀分片（`Sharded`），每卡本就以权重和激活为主，故单任务省显存幅度有限；右半区 `Tight Single-GPU Budget`：一条显存水位线刚好卡在 `100%` 处，LoRA 削去 `10%` 尖峰后水位顺利落回单卡红线以下（`2 GPUs → 1 GPU`）。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：FSDP Sharding | Modest Multi-GPU Gain | 10% Saves a GPU

54. **`s54_lora_architecture_and_scaling_plate`**（`reveal` · **300gsm 档案棉纸推导卡 #3**）
    - **视觉舞台**：平滑切入全片第 3 处 300gsm 档案棉纸推导卡（`g.paper`，`x ∈ [150, 1770]`, `y ∈ [95, 845]`，`PAPER_INK` 墨黑、藏青、朱砂红分色，右下角署 `Hu et al. 2022 · Ma & Ng, CS229 Notes, Ch. 15.2, pp. 194–195`，距镜 27 约 19.5 分钟，零汉字）。上区钢笔精绘冻结 `W_0` 与低秩旁路 `\Delta W = B A`（`B \in \mathbb{R}^{d_{\mathrm{out}} \times r}`, `A \in \mathbb{R}^{r \times d_{\mathrm{in}}}`）及单次 `g.tex`：`h = W_0 x + \frac{\alpha}{r} B A x`；下区以 `g.booktabsRule` 简洁对照参数规模 `r(d_{\mathrm{out}}+d_{\mathrm{in}}) \ll d_{\mathrm{out}} d_{\mathrm{in}}`、初始化 `B = 0`、秩 `r` 与缩放 `\alpha` 的角色。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：ΔW = B A | h = W_0 x + (α/r) B A x | r(d_out + d_in)

55. **`s55_multi_tenant_serving_killer_app`**（`reveal`）
    - **视觉舞台**：全幕高光系统架构奇观！左侧旧方式：为 `User 1..k` 复制 `k` 座庞大笨重的整模巨块 `W_1, W_2, \dots, W_k`，瞬间撑爆整片机房；右侧 LoRA 多租户星阵：中央仅驻留唯一一座宏伟发光的共享底座 `W_0`（标注 `Shared Base Model`），外围轻盈环绕着一整圈小巧晶莹的租户适配器 `(A_1, B_1), (A_2, B_2), \dots, (A_k, B_k)`，共享一套 GPU 算力。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Multi-Tenant Serving | One Shared W_0 | Adapters (A_k, B_k)

56. **`s56_thousand_users_memory_math`**（`number`）
    - **视觉舞台**：量化尺标对比（`1,000 Customized Users`）：上轨 `1,000 × Full Base Model` 延伸出屏幕之外的巨量显存长条；下轨 `1 × Shared W_0 + 1,000 × 10M Adapters = +10B` 紧凑整齐地容纳于单集群内。右侧配一组脉冲利用率波形，展示零星间歇访问的千名用户共享底座后如何把昂贵 GPU 利用率拉升至高位。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：1,000 Users | 10M / Adapter → 10B | High GPU Utilization

57. **`s57_fast_adapter_swapping_and_training`**（`prose`）
    - **视觉舞台**：实时微秒级热切换动态舞台：中央 GPU 显存槽常驻 `W_0` 与预加载的活跃适配器环；User 1 脉冲到达瞬间接入 `(A_1, B_1)`，毫秒后 User 2 脉冲无缝切至 `(A_2, B_2)`；下方一条高速光带从 `CPU RAM` 瞬时加载冷门小适配器 `(A_k, B_k)`（对比缓慢笨重的全量矩阵传输）；右侧微缩双路批处理光束示意多租户并行训练共享底座计算。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Instant Adapter Swap | Fast CPU → GPU Load | Multi-Tenant Training

58. **`s58_lora_expressivity_tradeoff`**（`prose`）
    - **视觉舞台**：分布偏移连续滑尺舞台（横轴 `Distribution Shift: Small → Large`）：左侧近分布区，低秩更新子空间（纤细金平面）精准覆盖目标最优解，与全量微调难分高下；向右推进至大分布偏移与高容量新知识区，目标星点跃出低秩平面之外，唯有解除低秩束缚的满秩全量微调箭头能触达该星点。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Near Distribution: LoRA | Large Shift: Full FT | Expressivity Tradeoff

59. **`s59_four_adaptation_methods_atlas`**（`prose`）
    - **视觉舞台**：复现官方笔记 Figure 15.1 的极简四列几何图谱（纯黑底无卡片框，上方共同源头 `Pretraining L_pre(θ) → θ̂` 分出四道清晰垂向流带）：`(a) Linear Probing`（冻结底座 + 仅训头 `w`）、`(b) Full Finetuning`（联合更新 `w, θ`）、`(c) LP-FT`（先 `w_0` 后全量）、`(d) LoRA`（冻结 `W_0` + 旁路 `B A`），四套机制一目了然。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Linear Probing | Full Finetuning | LP-FT | LoRA

60. **`s60_bridge_to_representation_pretraining`**（`prose`）
    - **视觉舞台**：优雅对称的收束双星图：左侧回闪今日收官的 `Reverse Diffusion SDE` 与 `Foundation Adaptation` 双核心徽记；随后镜头平稳聚焦于居中那枚尚未揭开面纱的发光公式槽位 `\ell_{\mathrm{pre}}(x^{(i)}, \theta)`，向外绽放出下讲预告的两道明亮星芒——`Supervised Pretraining` 与 `Contrastive Learning`（Ch. 16），沉静收幕。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Pretraining Loss ℓ_pre | Supervised Pretraining | Contrastive Learning
