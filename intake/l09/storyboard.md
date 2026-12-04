# 分镜 · L09 缩放定律基础 · 一万张卡，该训多大的模型？从学习曲线到 Chinchilla

> **7 幕 · 84 镜 · 44 分钟目标。** 英文 Orus 口播，底部只出中文字幕。开场的一万张卡是一个月的固定预算；结尾回到同一张月历，观众已经能选出要跑的实验。以下时间码指原录，不是正片镜长。

**每镜的材质与读法**：正文一律纯黑 `#000000`，只用 3B1B 16+1 色板。下列「视觉装置」中的点、条、面积一律为 A 类实心数据几何（`fillOpacity: 0.78~0.92`，1–1.5px 白色锐边）；承载词元、模型名或结构文字的面一律为 B 类直角琉璃（`fillOpacity: 0.32~0.40`，`2px` 高饱和描边，纯白字）。青色承载观测，金色是当前比较，紫色是另一配方；同时以实点／虚线／空心符号区分观测、拟合外推与待测目标。灰色只作细轴，失焦同组降至 0.18。零圆角卡片、零 3D 立方体、零汉字描边动画。

**接点与取景**：同一装置的同一坐标留在原位；换测量量时先退旧轴签和单位，再换新轴，绝不在两套单位之间伪造数值插值。扫描、缩放、裁窗、点位移动走浮点缓动；独立舞台用图元感知叠化或 24f 黑场净切。经验曲线按文献原图取点，解析函数只画计算轨迹，不加伪实测点。双区推导时左边动几何、右边只点亮与它对应的一项。稳定构图放在安全区宽 48%–92%、高 38%–86% 内，图元下界不超过 y=890；字幕放 y=930–1060。双语锚点按语义依次浮入，每帧非公式中文不超过 20 字；中文整字上浮淡入，轴签不小于 20px。

**声画时钟**：按实录 `voice-manifest.json` 和 `word-timings.json` 在 60fps 上取词首；数值／状态变化对齐关键词 ±9f，每句字幕保留至对应尾音。每幕唯一问题都停在可作答的状态，揭晓只发生在思考窗之后。文献切面全片仅在第 16、31、45、64、79 镜出现（相邻起点相差 15、14、19、15 镜），各只开一次；1px 纸边，右下角作者与年份 ≥18px，图号不入画。锁音后两次切入至少相隔 300 秒；若实录压窄间距，后一次改在黑底重绘原数据，不前移纸面。

---

## Act 1 · 一万张卡，先做哪次小实验 · 10,000 B200s & The Roots of Scaling Laws

> 原录 `[00:00:05–00:11:22]` · 第 1–12 镜。本幕全程为纯黑 `#000000` 暗色琉璃舞台，不切暖纸；严格对标 L08 视觉密度与高对比度（核心装置占安全区宽 62%–86%、高 52%–78%，零暗灰低对比字色，每镜配 3 组 `中文 · English` 双语锚点）。

1. **`borrowed_month`**（Act 1.1 · `number`）
   - **视觉装置**：纯黑 `#000000` 画布顶部先滑出三联课程脉络条（`L09 Scaling Laws I` `#FFD43B` 亮金点亮 → `L10 Inference` `#19B5FE` → `L11 Scaling Laws II: μP & Optimizers` `#B87BFF`，B 类通透琉璃框 `fillOpacity: 0.36` + `2px` 高饱和描边 + `#FFFFFF` 纯白字），0.4s 平滑下推展开占据安全区 78% 宽高的主舞台：左侧铺满 `100 × 100 = 10,000` 枚高饱和 A 类实心 `#19B5FE` 青蓝 `NVIDIA B200` 发光晶格阵列（`fillOpacity: 0.86`，`1px #FFFFFF` 锐边）与底部金色 `30-Day` 月历标尺（`Day 1 → Day 30`，游标稳停 `Day 1`）；右侧两条 `#2EC492` 翠绿就绪轨（`Distributed Infra · Ready` 与 `Pretraining Corpus · Ready`）并排汇入中央待配置的 `#FFD43B` 亮金 `Open-Source LLM` 巨型扁平蓝图框，奠定全集开篇算力场景。
   - **双语锚点**：万卡月度预算 · 10,000 B200 · 1 Month | 课程三讲脉络 · Scaling → Inference → μP | 基础设施就位 · Infra & Corpus Ready

2. **`which_run_to_start`**（Act 1.2 · `prose`）
   - **视觉装置**：承接 `Open-Source LLM` 蓝图框横向展开左右双区决策台（占安全区 82% 宽）：左区构建现代扁平多层 `Transformer` 架构截面（零 3D 立方体），旁挂五条高对比实时参数拨杆（`Depth L`、`Width d`、`LR η`、`Batch B`、`Optimizer`，A 类实心滑块配 `#FFFFFF` 纯白读数），拨动深宽比时模型截面平滑等面积变形，下方同步攀升 `#E84C5C` 珊瑚红单次试错成本警戒条 `Multi-Million-$ Risk`；右区画出一座 `#29ABCA` 海蓝 `Literature Baseline` 性能横线与高悬其上的 `#FFD43B` 亮金 `Frontier SOTA Target` 目标区，多组照搬文献的青色虚线轮廓悉数停在基线下方，唯有启动缩放优化的金色探针开始向上逼近前沿。
   - **双语锚点**：百万美元单次押注 · Multi-Million-$ Run | 文献基线天花板 · Literature Baseline | 突破前沿靠缩放 · Beat SOTA via Scaling

3. **`price_of_a_sweep`**（Act 1.3 · `prose`）
   - **视觉装置**：0.4s 叠化为上下双轨等尺度算力账本（共享同一条横跨画布 84% 宽的 `#666666` 细轴与右侧 `#FFD43B` 竖直 `1-Month Budget Wall` 边界线）：上轨 `Naive Full-Scale Sweep` 依次砸下四块庞大粗重的 `#E84C5C` 珊瑚红 A 类实心全规模训练块（`Run 1: η₁`、`Run 2: η₂`、`Run 3: η₃`、`Run 4: η₄`，`fillOpacity: 0.85` + `1.5px #FFFFFF` 锐边），仅第二块便猛然撞穿金色预算墙，后两块退为溢出红虚线；下轨 `Scaling-Law Workflow` 在最左侧不足 8% 宽度内紧凑排开六枚 `#19B5FE` / `#2EC492` 微缩实心小模型实验条，精准锁定最优翠绿配方后向右射出金色外推光束，稳稳在预算墙内落地唯一一条 `#FFD43B` 全规模主训练块。
   - **双语锚点**：全规模盲扫浪费 · Naive Full-Scale Sweep | 小规模廉价调优 · Small-Scale Optimization | 跨尺度外推规则 · Predictive Extrapolation

4. **`what_extrapolates`**（Act 1.4 · `prose`）
   - **视觉装置**：下轨六枚小实验条平滑抬升为双区跨尺度外推桥（占安全区 80% 宽、66% 高）：一道清晰的 `#FFD43B` 竖直虚线 `Extrapolation Horizon` 将纯黑舞台分为左区 `Small-Scale Lab (Cheap)` 与右区 `Target Frontier Scale`；左区密集铺开两组高饱和 A 类实心观测点（`Recipe A` `#2EC492` 翠绿与 `Recipe B` `#F25C3B` 亮橙，`1.5px #FFFFFF` 描边）及平滑拟合轨迹，跨过分隔线后化作两条高对比虚线平滑延伸至右区 `10,000 B200` 处的空心金色目标环，清晰演示持续保持的损失优势与可预测的最优点迁移；背景一缕压暗至 `opacity: 0.20` 的 `#B87BFF` 紫虚线在右区突然发散交叉，反衬缺乏规律时外推失效的隐患，随后镜头聚焦左下角切入理论渊源。
   - **双语锚点**：跨尺度稳健规律 · Robust Regularity | 实测区与外推区 · Measured vs Extrapolated | 经验样本复杂度 · Empirical Sample Complexity

5. **`empirical_sample_complexity`**（Act 1.5 · `prose`）
   - **视觉装置**：平滑展开左右双区联动学习理论推导台（占安全区 84% 宽，纯黑底 + `#FFFFFF` 纯白清晰公式）：左区用 B 类通透琉璃格（`fillOpacity: 0.36`，`2px #19B5FE` 描边）排开有限假设类 `H = {h₁, h₂, …, hₖ}` 的五枚候选项，上方实时对比有限训练样本 `m` 与未见测试流，亮金框选中训练误差最低的经验最优假设 `ĥ`；右区主坐标轴以样本量 `m` 为横轴、误差 `ε` 为纵轴，顶栏同步高亮公式 `ε(ĥ) ≤ ε̂(ĥ) + 2√(log(2k/δ) / m)`，当游标 `m` 连续右滑，底部 `#19B5FE` 青蓝 `Training Error` 实线保持平稳，上方 `#FFD43B` 亮金 `Generalization Bound` 上界曲线随之连续收窄下降，中间透视带宽（`fillOpacity: 0.30`）直观展现样本量驱动理论保证收紧的机制。
   - **双语锚点**：有限假设类 · Finite Hypothesis Class | 理论泛化上界 · Generalization Bound | 样本量收紧保证 · Sample-Size Guarantee

6. **`a_ceiling_and_a_forecast`**（Act 1.6 · `reveal`）
   - **视觉装置**：锁定上一镜同一 `(m, ε)` 坐标系与悬浮在顶部的 `#FFD43B` 亮金 `Theoretical Upper Bound` 曲线，迎来本幕首轮视觉反转：在远低于理论天花板的下方空域，一连串高饱和 `#2EC492` 翠绿 A 类实心观测点依次点亮并连成陡峭下降的 `Empirical Learning Curve`；同一固定样本量 `m₀` 处立起一把醒目的双向 `#FFFFFF` 亮白竖直卡尺，将上方的 `Worst-Case Ceiling` 与下方的 `Actual Classifier Error` 之间的巨大落差标为高对比 `#DF5296` 透视空档区（`fillOpacity: 0.32`），两枚锐利游标交替在天花板与实测落点间读数，点明理论给上限而学习曲线给真实预测；尾帧理论上限柔和淡出，保留误差与样本量主轴驶入 1993 历史长廊。
   - **双语锚点**：最坏情况天花板 · Worst-Case Ceiling | 真实实测落点 · Actual Forecast | 理论与实测鸿沟 · Theory-Practice Gap

7. **`bell_labs_subsamples`**（Act 1.7 · `prose`）
   - **视觉装置**：纯黑 `#000000` 主舞台延续样本量与误差率坐标系（右下角 `18px` 宋体标 `Cortes, Vapnik et al., 1993 · Bell Labs`）：右侧全量数据集位置立着一座被 `#E84C5C` 珊瑚红高成本警示框锁住的 `Full Dataset (Expensive)` 空心目标区；左侧底部并排展开四组递增子样本池 `n₁ < n₂ < n₃ < n₄`（A 类高饱和 `#29ABCA` / `#19B5FE` 实心数据块），逐个送入中央 `Classic Classifier (Pre-Transformer)` B 类琉璃器，在坐标系左半区依次落下四枚耀眼实心青点；随即一条 `#FFD43B` 亮金衰减曲线 `e(n) = e∞ + a · n⁻ᵅ` 精准穿过四枚早期实测点并平滑外推直抵右侧全量空心金环，同时点亮底部水平虚线 `Asymptotic Floor e∞`。
   - **双语锚点**：贝尔实验室 1993 · Cortes & Vapnik 1993 | 子样本曲线外推 · Subsample Extrapolation | 渐近误差底线 · Asymptotic Floor e∞

8. **`banko_brill_text`**（Act 1.8 · `prose`）
   - **视觉装置**：高密度双区联动重现 `Banko & Brill (2001)` 自然语言混淆词辨析实验（占安全区 86% 宽、76% 高，右下角 `18px` 宋体标 `Banko & Brill, 2001`）：左区（宽 30%）展示真实英语语境句式槽——三行微缩 B 类琉璃词元条（高亮当前句 `"I would rather go [ ___ ] stay"`，其余两行真实语境句压暗至 `opacity: 0.20`），下方两根高饱和 A 类实心概率判别柱实时对比 `#19B5FE` `then` 与 `#FFD43B` `than`，亮金勾选框精准落位 `than`；右区主坐标舞台（宽 64%）以对数横轴铺开 `1M → 10M → 100M → 1B Words`、纵轴铺开 `Disambiguation Accuracy (75% → 97%)`，四条高对比实心曲线齐头并进平滑攀升——`#2EC492` `Memory-Based`、`#19B5FE` `Winnow`、`#FFD43B` `Perceptron`、`#B87BFF` `Naive Bayes`！一道亮白竖直切片先定格在 `1M` 展示算法排位差距，随后连续右扫至 `1B` 词，直击简单算法配上百倍语料一举反超小语料冠军的震撼交错瞬间。
   - **双语锚点**：真实混淆词语境 · Real Context (then vs than) | 四种学习器齐升 · 4 Learners (1M → 1B Words) | 数据规模胜算法 · More Data Beats Tweaks

9. **`translation_curve_families`**（Act 1.9 · `number`）
   - **视觉装置**：0.4s 清晰退去旧纵轴单位并重建 `Kolachina et al. (2012)` 机器翻译缩放实验台（右下角 `18px` 宋体标 `Kolachina et al., 2012`）：左上角 B 类琉璃平行句对条真实呈现英法双语对照样本（`EN: "Scaling laws predict..." ↔ FR: "Les lois d'échelle..."`）旁挂 `#F25C3B` 人工翻译成本标尺，随样本累加向横轴 `Parallel Corpus Size` 注入数据；纵轴明确翻转为向上递增的 `BLEU Score ↑`（与损失方向相反，带亮金上升箭头）。右区主曲线上，青色实心 BLEU 观测点先由 `#FFD43B` `Pow3: y = c − a · x⁻ᵅ` 精准贴合，公式中三个参数 `c`（`#2EC492`）、`a`（`#19B5FE`）、`α`（`#FFD43B`）依次着色计数 `3 Params`；随即平滑切换至 `#B87BFF` `Pow4: y = c − (−ax + b)⁻ᵅ` 仅解锁第四个横向偏移参数 `b` 标出 `4 Params`，右上角亮出 `#E84C5C` 划叉提示 `≠ x³, x⁴` 彻底杜绝三次或四次多项式误读。
   - **双语锚点**：机器翻译平行语料 · Parallel Corpus & BLEU ↑ | 三参与四参幂律 · Pow3 (3) & Pow4 (4 Params) | 参数数非高次幂 · Parameter Count ≠ x³, x⁴

10. **`hestness_speed_accuracy`**（Act 1.10 · `prose`）
    - **视觉装置**：构建 `Hestness et al. (2017)` 跨域神经缩放与「速度变精度」联动双层舞台（占安全区 86% 宽，右下角 `18px` 宋体标 `Hestness et al., 2017`）：上半区横排三座独立归一化斜率面板（严禁混用三项任务原始纵轴单位）——`Speech Recognition`（`#2EC492`）、`Machine Translation`（`#19B5FE`）、`Language Modeling`（`#FFD43B`），三条干净幂律直段同步下滑，上方清晰标出 `2017 · 3 Years Before 2020`；下半区左右双机制实时耦合：左下 `Fixed Time Budget` 等时时钟条里，系统提速使 `#2EC492` `2× Faster Systems` 训练游标沿数据-损失幂律冲向更右侧，直接把工程速度换算成更低损失；右下 `Smooth Loss → Discrete Accuracy` 演示窗中，平滑下滑的青色损失曲线一旦跨过水平 `#FFD43B` `Decision Threshold` 判决界，顶部一排离散 `0 / 1` 对错指示灯瞬间从 `#E84C5C` 翻绿为 `#2EC492`，直观揭示所谓涌现跳变的数学来源。
    - **双语锚点**：2017 跨域神经缩放 · Hestness 2017 (3 Domains) | 平滑损失与离散涌现 · Smooth Loss vs Emergence | 速度即精度 · Systems Speed → Accuracy

11. **`why_a_power_law`**（Act 1.11 · `question`）
    - **视觉装置**：三十年历史长河收束至纯黑中央悬念对峙舞台（占安全区 82% 宽）：左半 `Observed Data Regime (1993 → 2017)` 锁住跨越经典分类器与神经网络的高饱和 `#19B5FE` 青蓝实测点列；两条形态迥异的候选曲线——`#FFD43B` 亮金 `Power Law (n⁻ᵅ)` 与 `#B87BFF` 亮紫竞品曲线（指数或对数族）——在左侧观测区内几乎严丝合缝重合并驾齐驱，可一旦跨过虚线边界闯入右半 `Extrapolation Zone`，两条曲线猛然分叉拉出巨大剪刀口，分别指向两枚悬停的 `#FFFFFF` 空心 `?` 目标环！顶部并列亮起两座 B 类琉璃悬念牌：`Pure Empirical Curve Fitting?` 对比 `Principled Underlying Law?`。口播完全落音后定格画面，在安全区清晰挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：观测区重合外推岔开 · Fit Overlap, Fork Ahead | 经验拟合还是定律 · Curve Fit vs Principle? | 幂律从何而来 · Why Power Laws?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

12. **`candidate_not_commandment`**（Act 1.12 · `reveal`）
    - **视觉装置**：金色倒计时圆弧收束瞬间展开三层明晰揭晓舞台：左侧观测点率先亮起 `#19B5FE` 青蓝通透牌 `Empirical Fit Confirmed`（直面历史工作确属经验拟合），同时右上划亮 `#F25C3B` 醒目提示 `No Unique Golden Rule`；紧接着右侧滑入两枚发亮的理性筛镜——上镜 `#2EC492` 翠绿 `Statistical Learning Theory (Error Decay Rates)` 与下镜 `#FFD43B` 亮金 `Physics Boundary Limits (n → 0, n → ∞)`——在右端抬起不可越过的渐近底线与零样本上界，当场将违反边界极限的紫线压暗退场（`opacity: 0.16`），唯留与渐近极限相容的亮金幂律族作为自然候选；尾帧平滑清空旧标牌，把干净锐利的 `(log n, log Error)` 纯黑坐标系原位交接给第二幕开启现代数据缩放定量推导。
    - **双语锚点**：实为经验拟合 · Pure Empirical Fit | 理论速率与极限筛镜 · Theory Rates & Physics Limits | 自然候选非金律 · Natural Candidate, Not Law

---

## Act 2 · 直线的斜率在量什么 · Reading a Data Exponent

> 原录 `[00:11:22–00:21:33]` · 第 13–24 镜。

13. **`resources_on_log_axes`**（Act 2.1 · `prose`）
   - **视觉装置**：沿用误差轴，依次替换横轴 C、D、N 的刻度和对应数据列，点随各自轴整组交接；换下游分数时纵轴也退出重建。日历上只描最佳值上缘，不把外推段补成实点。
   - **双语锚点**：测试损失 · Test loss | 能力上缘 · Capability frontier

14. **`one_distribution`**（Act 2.2 · `prose`）
   - **视觉装置**：一个 B 类取样口接训练、测试两条轨，封住测试轨；训练轨长度沿 D 连续拉长，同一模型外轮廓保持不动。把各次测得的误差点投到同一纵轴。
   - **双语锚点**：同源取样 · Same distribution | 样本量 · Sample size

15. **`between_guess_and_floor`**（Act 2.3 · `prose`）
   - **视觉装置**：锁住随机猜测与不可约底线两根水平尺，青线从左端滑落趋平；另显固定容量可能先触到的较高平台。只将中段拉入放大框，端点作为上下文降亮。
   - **双语锚点**：随机猜测 · Random guessing | 误差底线 · Error floor

16. **`subtract_the_floor`**（Act 2.4 · `number`）
   - **视觉装置**：镜首在黑底上配对 D 与 2D 的竖直净距；中段切入本镜专用 `#F2F1EC` 暖纸，取 Kaplan et al., 2020 原始数据量面板，金框仅圈实测直段。纸退净，在原位用符号模型叠出扣底前后的两条线，实测与推演分层，坐标原点不移。
   - **双语锚点**：超额损失 · Excess loss | 幂指数 · Exponent

17. **`one_gaussian_mean`**（Act 2.5 · `prose`）
   - **视觉装置**：横向数轴的真均值 μ 固定；上轨画单次观测的高斯密度，下轨画样本均值的密度，面积始终为一。方差括弧随 n 缩短，分布身份写在直角外签上，递入计算。
   - **双语锚点**：样本均值 · Sample mean | 真均值 · Population mean

18. **`variance_divided_by_n`**（Act 2.6 · `number`）
   - **视觉装置**：沿用 μ 位置和上轨方差，双区联动：左侧宽度按 σ/√n 变窄，右侧依次亮 nσ²、n²、σ²/n。取 n→2n 时，方差条减半、标准差括弧只缩为原来的 1/√2；留下对数斜率尺。
   - **双语锚点**：平方误差 · Squared error | 斜率负一 · Slope minus one

19. **`shallow_neural_slopes`**（Act 2.7 · `reveal`）
   - **视觉装置**：固定一横向倍增间隔；让 −1、约 −0.1、−0.3、−0.1 的四枚斜率三角沿同一边线滑入。只比较斜率，归一化起点，不把不同任务纵轴硬拼；最后托住最浅的斜边。
   - **双语锚点**：收敛速度 · Rate of convergence | 经验斜率 · Empirical slope

20. **`cut_a_unit_square`**（Act 2.8 · `number`）
   - **视觉装置**：斜边退为单位正方形的一边，固定单位边界，浮点伸缩边长 h 的 A 类方格；下方 h、h²、1/h² 对应边、面、格数，相邻分割用淡入替代跳格。金框选定其中一格。
   - **双语锚点**：单位正方形 · Unit square | 局部均值 · Local mean

21. **`samples_per_neighborhood`**（Act 2.9 · `number`）
   - **视觉装置**：放大选中的格，固定全域样本数；局部常数横线覆盖一段倾斜函数，格缩窄时函数起伏减小、可用点随裁窗减少。噪声条写 σ²/(nh²)，不冒充总误差，尾帧回到全域。
   - **双语锚点**：每格样本 · Samples per cell | 局部偏差 · Local bias

22. **`ten_dimensions_as_analogy`**（Act 2.10 · `prose`）
   - **视觉装置**：保持实测斜率尺不动，在独立的假设轴上将 d 滑至 10；−1/d 对齐 −0.1 时保留两者间隙，以虚线相连。收起 d 后只留下实测斜率，避免将猜测变成维数读数。
   - **双语锚点**：维数类比 · Dimension analogy | 内在维数 · Intrinsic dimension

23. **`larger_than_data_question`**（Act 2.11 · `question`）
   - **视觉装置**：两把尺并排但不共用单位：参数 N 固定，词元 D 向右延长；曲线右端遮在金色虚框里。提问时锁住比值槽，不暗示 1∶1 阈值；停毕保留遮住的末端等回答。
   - **双语锚点**：模型容量 · Model capacity | 词元数 · Tokens
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

24. **`recognize_the_regime`**（Act 2.12 · `reveal`）
   - **视觉装置**：撤去右侧虚框，显出小模型平台；同一 D 游标下，较大模型的斜段仍在下降。让观众看到两种处理：截取斜段或量出到底线的净距；取样口同姿递给下一幕。
   - **双语锚点**：数据受限 · Data limited | 容量平台 · Capacity plateau

---

## Act 3 · 同一个词元再读一遍 · Fresh Data or Another Pass

> 原录 `[00:21:33–00:30:13]` · 第 25–36 镜。

25. **`which_data_to_buy`**（Act 3.1 · `prose`）
   - **视觉装置**：上一幕的取样口分接两卷直角文本带；总取样窗口固定，重复走同一段时旧纹理保留，新来源从另一侧进场。末帧把两卷之间的分界留作比例滑块。
   - **双语锚点**：数据组成 · Data composition | 重复取样 · Repetition

26. **`offset_of_a_mixture`**（Act 3.2 · `number`）
   - **视觉装置**：把分界记作 q，沿原图 q=0、0.22、0.56 对应三条超额误差线滑动；左轴 n 不动，右轴 log C(q) 标出两端高、中间低。沿固定 n 的截面读高低，接入真实文本来源。
   - **双语锚点**：来源占比 · Source fraction | 截距 · Intercept

27. **`news_and_wikipedia`**（Act 3.3 · `prose`）
   - **视觉装置**：在同一条总长的数据带内移动分界，左为新闻右为百科；每次训练的终点挂到 q 轴相应位置，测试口固定。保留全部旧点，读数来自实验定义，不给虚构的最优占比。
   - **双语锚点**：新闻 · News | 百科 · Wikipedia

28. **`scale_the_mixture_minimum`**（Act 3.4 · `prose`）
   - **视觉装置**：固定 q 轴，只在另一方向拨动训练步数和模型大小；每个切面以实点接拟合线，目标切面只画虚线。金色垂足跟随各切面最低点移动，最后回到最小实验的垂足。
   - **双语锚点**：配比曲线 · Mixture curve | 最优配比 · Best mix

29. **`small_scale_ranking`**（Act 3.5 · `reveal`）
   - **视觉装置**：以 DataDecide 的小模型与目标模型两根位置尺做配对，横向追踪同色方案的排名；先锁平行斜率，再显出实测比较未必全对。移去多余拟合线，留小模型选择的一个标记。
   - **双语锚点**：小规模排序 · Small-scale ranking | 配方选择 · Recipe selection

30. **`unique_and_seen_tokens`**（Act 3.6 · `number`）
   - **视觉装置**：一卷固定长度 U 的词元带从左向右走，第二遍沿同一卷复走；A 类计数柱 D 续长，U 保持原高。词元位置用条纹身份对应，避免把“位置去重”误画成词表大小。
   - **双语锚点**：独有位置 · Unique positions | 已读词元 · Tokens seen

31. **`four_passes_then_discount`**（Act 3.7 · `number`）
   - **视觉装置**：保持 D 和 U 的双计数，切入本镜 `#F2F1EC` 暖纸：取 Muennighoff et al., 2023 的重复／新数据曲线，沿同预算垂线扫过约四遍附近，不画断点。退纸后各遍对有效数据的边际增量在黑底上渐短。
   - **双语锚点**：训练遍数 · Epochs | 有效数据量 · Effective data

32. **`unlimited_compute_fixed_text`**（Act 3.8 · `prose`）
   - **视觉装置**：将固定语料栏封住，放开模型宽度与遍数两尺；随宽度扫过最佳处，验证损失与训练长度分开编码。画面只外推极限不造“无限次”实测点，曲线保留给集成轨道。
   - **双语锚点**：固定语料 · Fixed corpus | 无算力上限 · Unbounded compute

33. **`ensemble_changes_the_offset`**（Act 3.9 · `reveal`）
   - **视觉装置**：同一 U 下，独立模型输出的 logits 列并入均值线；右侧分列基线、正则化、集成的种子词元曲线，锚在同一个约两亿词元的位置读纵向差距。保留三线斜率，不强制平行。
   - **双语锚点**：独立集成 · Ensemble | 正则化 · Regularization

34. **`filter_moves_with_budget`**（Act 3.10 · `prose`）
   - **视觉装置**：把语料按质量从高到低排成固定的二维色带，先以短预算窗拾取顶端。窗变长时比较回卷与放宽闸门两条路径；闸门平移而排序不动，末帧化成下一镜的横轴刻线。
   - **双语锚点**：筛选门槛 · Filter threshold | 新鲜样本 · Unseen example

35. **`linear_looking_axes`**（Act 3.11 · `question`）
   - **视觉装置**：锁住原图种子词元轴 的四个等距刻度（首格约两亿，逐格翻倍）；金色游标逐段平移，纵轴仅保留原窄范围。问完才计时，保留四个刻度不先给倍率。
   - **双语锚点**：横轴间距 · Tick spacing | 看似直线 · Apparent line
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

36. **`doubling_ticks_taylor_window`**（Act 3.12 · `reveal`）
   - **视觉装置**：各等距括弧同拍亮出 ×2；保留中心点，将窄窗两侧缓慢打开，原先切线附近重合的解析曲线开始分开。窗外只画候选模型的虚线，以同一观测区引入架构比较。
   - **双语锚点**：等比刻度 · Log spacing | 局部切线 · Local tangent

---

## Act 4 · 同样的算力，换一种模型 · Comparing Architectures

> 原录 `[00:30:13–00:41:02]` · 第 37–48 镜。

37. **`design_without_the_giant_run`**（Act 4.1 · `prose`）
   - **视觉装置**：承接上幕观测窗，铺开同一计算量横轴；两种二维网络截面的运行痕迹随预算指针并列增长。固定任务端口，未开跑的高预算端保持虚线。
   - **双语锚点**：架构比较 · Architecture comparison | 等预算 · Matched budgets

38. **`lstm_bet_question`**（Act 4.2 · `question`）
   - **视觉装置**：保持预算尺，左侧递归连线随词元折返，右侧注意力连线铺开；两架构的终点均悬而未决，昂贵端空心。问句结束才开始思考窗，末帧保持同一比较位置。
   - **双语锚点**：循环模型 · LSTM | 变换器 · Transformer
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

39. **`compare_matched_compute`**（Act 4.3 · `reveal`）
   - **视觉装置**：从上一镜候选网络的出口落下实际 Kaplan 对照曲线；固定一根预算垂线，先沿竖直方向量间距，再平移垂线量间距变化。不另造曼巴胜率，保持基准线递到下镜。
   - **双语锚点**：等算力差距 · Loss gap | 相对斜率 · Relative slope

40. **`tay_architecture_sweep`**（Act 4.4 · `prose`）
   - **视觉装置**：按 Tay 对照图把纵轴改为负对数困惑度，明确向上为好；固定绿色基线与相同 FLOPs 垂线，Performer 的测点次第浮现。留住纵轴方向以接下一组变体。
   - **双语锚点**：高效注意力 · Performer | 负对数困惑度 · Negative log perplexity

41. **`gates_switch_and_softmax`**（Act 4.5 · `prose`）
   - **视觉装置**：绿色基线不换轴，逐次换上 GLU、Switch、MoS 三条有实体点的曲线；扫描 Switch 最大点时保留原偏离，绝不把异常点平滑掉。退场时以等算量垂线接优化器对照。
   - **双语锚点**：门控单元 · GLU | 稀疏路由 · Switch | 混合输出 · Mixture of softmaxes

42. **`adam_and_sgd_offsets`**（Act 4.6 · `prose`）
   - **视觉装置**：垂线从 FLOPs 切换到同一训练集大小，只放 RHN 的 Adam、SGD 两条实测轨；上下平移斜率尺作对照，测点本身固定。垂直截距括弧保留，训练集与参数轴不混接。
   - **双语锚点**：优化器 · Optimizer | 平行趋势 · Similar slopes

43. **`one_layer_penalty`**（Act 4.7 · `number`）
   - **视觉装置**：参数尺重新定标，依原深度实验只亮 1 层与 2 层，再展开 3、6、更多层；在同参数量处横放二维层叠，固定总量，不为增加深度虚增宽度。将层宽与层数两把尺留在尾帧。
   - **双语锚点**：网络深度 · Depth | 单层代价 · One-layer penalty

44. **`width_per_layer`**（Act 4.8 · `number`）
   - **视觉装置**：左侧层叠变形前先退文字，右侧固定 d模型/层数 横轴，依原图三个规模描损失增幅谷底；以一条宽金括弧跨过平坦带，不钉死在 100。将参数量标签传给下一镜。
   - **双语锚点**：宽深比 · Width per layer | 宽谷底 · Broad minimum

45. **`embedding_axis_switch`**（Act 4.9 · `number`）
   - **视觉装置**：从参数签翻到 `#F2F1EC` 暖纸，只取 Kaplan et al., 2020 同组深度实验的含／不含嵌入两栏；同一测点配对标出，固定纵坐标。退纸回黑底，以浮点横移演一次重新计数，不动损失。
   - **双语锚点**：含嵌入 · With embeddings | 非嵌入参数 · Non-embedding parameters

46. **`predictability_is_engineered`**（Act 4.10 · `prose`）
   - **视觉装置**：保留上一镜的一点及其损失高度，将 N总=N主体+N嵌入 的两段参数长度显形；在外沿标出输出投影，暂不并入当前坐标。保留总量括弧，将它移给专家库。
   - **双语锚点**：计数约定 · Counting convention | 输出投影 · Output projection

47. **`two_sizes_of_an_expert_model`**（Act 4.11 · `prose`）
   - **视觉装置**：总量括弧罩住直角专家条，当前词元只照亮所选条带；增加未选专家时，活动区括弧固定、总量括弧伸长。将色深映射稀疏度，保持单词元的激活路径可追踪。
   - **双语锚点**：全部参数 · Total parameters | 激活参数 · Active parameters

48. **`inactive_for_this_token`**（Act 4.12 · `reveal`）
   - **视觉装置**：保持活动括弧长度，让下一个词元改走另一位专家；同步在等算力损失平面沿固定激活量截线平移，二维等高线读出损失差。尾帧保留词元轨，过渡到批量取样。
   - **双语锚点**：专家稀疏度 · Expert sparsity | 等算力截面 · IsoFLOP slice

---

## Act 5 · 一批多大，一步多远 · Batch Size and Learning Rate

> 原录 `[00:41:02–00:56:45]` · 第 49–60 镜。本幕从头到尾为纯黑 `#000000` 暗色琉璃舞台，不切暖纸。

49. **`parallelism_wants_a_big_batch`**（Act 5.1 · `prose`）
   - **视觉装置**：在纯黑玻璃舞台把上一幕的词元轨展开到并行工作进程，各进程梯度箭头汇于一次更新；固定更新起点，拉长全局批量尺。把合成箭头传给下一镜。
   - **双语锚点**：全局批量 · Global batch | 数据并行 · Data parallelism

50. **`noise_then_local_direction`**（Act 5.2 · `prose`）
   - **视觉装置**：同一等高线、起点和远端极小值固定，批量增大只让梯度扇面收窄；将局部下降实箭与通向远端的虚线错开。下一镜保留箭头角度与目标损失等值线。
   - **双语锚点**：梯度噪声 · Gradient noise | 局部方向 · Local direction

51. **`batch_knee_question`**（Act 5.3 · `question`）
   - **视觉装置**：同一目标等值线拉直为终点，两个批量的更新间隔不同；下缘分设步数与样本数两把实体尺，先不报折中值。落音后计时，结束时保持目标线固定。
   - **双语锚点**：更新步数 · Updates | 样本总数 · Examples
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

52. **`measure_first_hitting_time`**（Act 5.4 · `reveal`）
   - **视觉装置**：让各轨在第一次碰到同一损失横线处停笔，敲出 (S,E) 点；下方以长为 S、高为 B 的面积联动 E=BS。把这些终点转移到步数／样本数平面，两条渐近线先留空。
   - **双语锚点**：首次达标 · First hitting time | 样本计数 · Example count

53. **`balance_the_hyperbola`**（Act 5.5 · `number`）
   - **视觉装置**：补出 Smin 与 Emin 两条渐近线，沿 (S/Smin−1)(E/Emin−1)=1 推移截点；保持原点及单位，等边矩形时停在 (2,2)。右侧同步约去两个 2，留 Bcrit=Emin/Smin。
   - **双语锚点**：平衡点 · Balanced point | 临界批量 · Critical batch

54. **`lower_loss_larger_batch`**（Act 5.6 · `number`）
   - **视觉装置**：左区固定一次更新的平均梯度，轮流照亮 Tr(Σ) 和 ‖g‖²；右区逐条下移目标损失线，把各次拟合的临界批量投在新坐标上。低损失侧的批量上移，渐隐至宽度实验。
   - **双语锚点**：噪声尺度 · Noise scale | 目标损失 · Target loss

55. **`track_the_learning_rate`**（Act 5.7 · `number`）
   - **视觉装置**：深度层线固定、宽度扩张；横向学习率尺不动，逐个扫出不同宽度的损失谷，将各谷底垂足连成一条向小学习率移动的轨迹。保留全部原始垂足对照下一镜。
   - **双语锚点**：网络宽度 · Width | 最优学习率 · Optimal rate

56. **`align_the_minima`**（Act 5.8 · `reveal`）
   - **视觉装置**：留常规组谷底作不动的参照，在旁对照初始化与分层步长同时改变后的实测曲线；同一基础学习率垂线穿过多个新谷底附近，不把不同宽度的曲线硬贴齐。收起垂线，留“最优”标记。
   - **双语锚点**：最大更新参数化 · μP | 基础学习率 · Base learning rate

57. **`ranking_reverses_downstream`**（Act 5.9 · `prose`）
   - **视觉装置**：按 Tay 的原图配对符号与模型，不改变参数量横坐标，纵轴由负对数困惑度过渡到 SuperGLUE；跟踪 NL12-XXXL 与 NL32-XL 两个点，后者抵达最高处。黑底只留胜者交换的两条导线。
   - **双语锚点**：上游困惑度 · Perplexity | 下游表现 · SuperGLUE

58. **`whose_problem_is_transfer`**（Act 5.10 · `prose`）
   - **视觉装置**：沿交接导线传同一个模型标记，左侧 PPL 读数不变，右侧保留待测的下游坐标。用两条平行括弧分别量优化器上游差和下游差；不按前者数值填补后者。
   - **双语锚点**：预训练 · Pretraining | 迁移 · Transfer

59. **`variance_and_the_proxy`**（Act 5.11 · `prose`）
   - **视觉装置**：保持纵轴单位各自独立；PPL 轨把单个实点放大到小数位刻度，旁边用开放折线示范噪声下直线与弯线均可能，勿给虚构误差棒。把“一个点”投回训练轨。
   - **双语锚点**：单次训练 · Single run | 观测方差 · Measurement variance

60. **`train_or_test_loss`**（Act 5.12 · `prose`）
   - **视觉装置**：固定独立验证轨，训练轨只扫一遍时令新批次与验证读数接近；重读开始后用原语料纹理回卷，两个读数分轨保留。把词元计数带接给下一幕，中途不更换评测集。
   - **双语锚点**：单遍训练 · Single pass | 留出损失 · Held-out loss

---

## Act 6 · 沿着等算力线找谷底 · Finding the Compute Optimum

> 原录 `[00:56:45–01:07:27]` · 第 61–72 镜。

61. **`the_budget_is_a_product`**（Act 6.1 · `number`）
   - **视觉装置**：从词元计数带拉出二维预算矩形，宽 N、高 D、面积 C/6；锁定面积，让一边加倍另一边连续减半。上方并排显示 C≈6ND 与同值面积，不把前向推理成本混入。
   - **双语锚点**：参数量 · Parameters | 训练词元 · Training tokens

62. **`tiny_model_flat_line`**（Act 6.2 · `prose`）
   - **视觉装置**：依据 2026 原图把 393.2K 小模型平台与 708M 较大模型轨迹高亮；先按相同 D 取两个点，再把点移到同 C 的约束上。数据坐标保持原值，连线只标比较方式。
   - **双语锚点**：容量受限 · Capacity limited | 等词元 · Equal tokens

63. **`two_limits_of_a_surface`**（Act 6.3 · `prose`）
   - **视觉装置**：用俯视等高线取代立方体，固定 N 向 D 边界推切片，再固定 D 推 N；右侧两项各按相应极限缩到零，底值另着色。保留低 N、低 D 一角，进入文献对照。
   - **双语锚点**：容量项 · Model term | 数据项 · Data term

64. **`predict_the_unseen_corner`**（Act 6.4 · `prose`）
   - **视觉装置**：将低 N、低 D 角原位对接 `#F2F1EC` 暖纸，取 Rosenfeld et al. 外推检验原图中拟合与留出区；先让视线沿实点，后显纸上对应的预测偏差。退纸后在二维平面保留拟合区边界，留出点不准挪入拟合集。
   - **双语锚点**：拟合区 · Fit region | 留出检验 · Held-out runs

65. **`minimize_along_one_budget`**（Act 6.5 · `prose`）
   - **视觉装置**：在对数 N、D 平面叠加斜率 −1 的等预算线，保持等高线不动，金珠沿约束线滑至与最低可达等高线相切。平移预算线，逐次留下 (Nopt,Dopt) 垂足。
   - **双语锚点**：约束 · Budget constraint | 最低损失 · Minimum loss

66. **`kaplan_flips_the_letters`**（Act 6.6 · `number`）
   - **视觉装置**：给上一镜的两坐标上独立轴签，随 C 拨动同底数的两个幂；右侧把 0.27−0.73 连续对位到 −0.46，将 D/N 的下降轨迹亮起。标签 N、D 固定，切勿交换。
   - **双语锚点**：参数指数 · Model exponent | 词元参数比 · Tokens per parameter

67. **`same_compute_different_star`**（Act 6.7 · `question`）
   - **视觉装置**：保留 Gopher 预算线和已有训练实星，沿线移动空心候选星；只量两点之间 N 缩、D 增的位移，不揭结果。问句落音后才计时，双星与预算线位置保持。
   - **双语锚点**：已训模型 · Trained model | 候选分配 · Alternative allocation
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

68. **`chinchilla_matched_budget`**（Act 6.8 · `reveal`）
   - **视觉装置**：同预算线上把空心星落实在 Chinchilla 70B / 1.4T，与 280B Gopher 比较；固定总成本括弧，算式 1.4T/70B→20 与两尺联动。将预算线抻直成下一镜的垂线。
   - **双语锚点**：龙猫 · Chinchilla | 地鼠 · Gopher

69. **`envelope_predicts_sixty_seven`**（Act 6.9 · `number`）
   - **视觉装置**：在原论文图 2 的黑底重绘中滑动 C 垂线，以原曲线色传递当下赢家，胜出点投进 N 对 C 的小坐标。沿外推线到 Gopher 预算，锁定 67B 读数，预算位置不动。
   - **双语锚点**：下包络 · Lower envelope | 规模预测 · Predicted size

70. **`equal_flop_sweeps`**（Act 6.10 · `prose`）
   - **视觉装置**：保持每组 C 不变，扫 N 时右尺 D 反向缩放；以终点实点落在损失剖面，不显示任意中间步。完整扫完一档再平移到下一档，始终保留固定预算的同色编码。
   - **双语锚点**：等算力 · IsoFLOP | 终点损失 · Final loss

71. **`valleys_predict_sixty_three`**（Act 6.11 · `number`）
   - **视觉装置**：沿各谷底只在邻域描二次曲线，取顶点垂足接到 Nopt 尺；预算与上一方法保持同一竖线，让 63B 与 67B 两刻度可同时读。保留终点点列作为联合拟合输入。
   - **双语锚点**：谷底 · Valley minimum | 二次拟合 · Quadratic fit

72. **`fit_all_the_endpoints`**（Act 6.12 · `number`）
   - **视觉装置**：保留终点，叠二维等高线，右侧 L=E+A/N^α+B/D^β 按底值与两项分别上色；将沿预算取出的指数 (0.46,0.54) 与曲面内部的 α、β 分区显示。两个指数之差决定比值走势；把两种方法的端点留给下一幕。
   - **双语锚点**：联合拟合 · Joint fit | 算力指数 · Compute exponents

---

## Act 7 · 二十比一，什么时候算对 · What Twenty to One Buys

> 原录 `[01:07:27–01:17:50]` · 第 73–84 镜。

73. **`rebuild_the_kaplan_result`**（Act 7.1 · `prose`）
   - **视觉装置**：固定 Nopt 对 C 的双对数坐标，留两条原建议作虚线参照，先显复现实验的实点与拟合。锁住数据集身份，每更换一项才允许相应拟合线平滑移位。
   - **双语锚点**：复现 · Reproduction | 逐项改变 · Ablation

74. **`count_the_output_projection`**（Act 7.2 · `number`）
   - **视觉装置**：左侧真实 V×d 查表只亮一行，右侧 d×V 投影对同一隐藏向量扫过整个词表；锁住两块权重的形状。将输出乘法加回计算尺，同一模型实点只改相应横坐标，尾帧保留修正后的线。
   - **双语锚点**：查表 · Lookup | 输出层开销 · Last-layer cost

75. **`warmup_spends_the_run`**（Act 7.3 · `prose`）
   - **视觉装置**：沿同一词元轴并排绘长短两次训练的学习率斜坡，固定各自预算终点；对短程缩短预热，着色其真正达标步长区间。把修正短程点的位移连回同一 Nopt 图。
   - **双语锚点**：预热 · Warmup | 有效训练段 · Post-warmup steps

76. **`one_batch_does_not_fit_all`**（Act 7.4 · `reveal`）
   - **视觉装置**：固定小训练的词元带，缩短每批宽度，更新间隔随之变密；把“计入输出层→改预热→调优化器”三次拟合的实际终态叠在同轴，依次聚焦、不做因果占比柱。收起配方，留下计数约定。
   - **双语锚点**：批量调优 · Batch tuning | 配方外推 · Recipe extrapolation

77. **`simulate_without_training`**（Act 7.5 · `prose`）
   - **视觉装置**：用虚线生成 Chinchilla 关系，覆盖小算力窗口，再切换总量／非嵌入计数；同一批模拟点仅变坐标。用不同线型保留上镜实训与本镜模拟的身份，退出时复原 C 尺。
   - **双语锚点**：模型模拟 · Simulation | 小尺度区间 · Low-compute range

78. **`test_the_fit_without_new_runs`**（Act 7.6 · `question`）
   - **视觉装置**：锁住指数 0.46、0.54 及其差 0.08；沿预算尺升起缓慢偏离的 D/N 曲线。曲线退至侧边，空下的平面只保留函数族与待定系数两处金色括弧，不先揭示取点办法。
   - **双语锚点**：函数形式 · Functional form | 拟合系数 · Fit coefficients
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

79. **`recover_points_from_ink`**（Act 7.7 · `reveal`）
   - **视觉装置**：空框原位切入本镜 `#F2F1EC` 暖纸：取 Besiroglu et al., 2024 重刊的 Hoffmann 原散点及其重建面板。细十字从同一测点的横纵位置读出 C、N，沿色尺读 L，按原位把三元组接到黑底拟合面；下一镜只许改系数。
   - **双语锚点**：图上取点 · Digitization | 重拟合 · Refit

80. **`a_fit_that_stopped_early`**（Act 7.8 · `prose`）
   - **视觉装置**：锁住同一批恢复点、残差零线，按原系数与重拟合系数分别显出残差分布；在同一 C 的垂线上比较两条 D/N 曲线，标出龙猫实点 20。轴保持到训练与服务的对照。
   - **双语锚点**：拟合残差 · Fit residual | 每参数词元 · Tokens per parameter

81. **`who_pays_for_inference`**（Act 7.9 · `prose`）
   - **视觉装置**：同一能力目标下绘两条成本轨，起点是一次训练成本、随后随请求量累加；小模型轨起点可较高但每次增量较小。锁定请求尺度，交叉点只用符号，不标未经测量的回本次数。
   - **双语锚点**：训练成本 · Training cost | 服务成本 · Serving cost

82. **`three_spoken_two_counted`**（Act 7.10 · `number`）
   - **视觉装置**：在黑底用 300B/175B 与 1.4T/70B 并排做数值除法，轴固定为已读词元／参数；把约 1.7 与 20 落到同一数轴。口述约数不再画成第三个实测点，末帧将激活路径接到等算力线。
   - **双语锚点**：已发表用量 · Published counts | 每词元开销 · Cost per token

83. **`isoflops_beyond_chinchilla`**（Act 7.11 · `prose`）
   - **视觉装置**：保留同色预算切线，将切面依次对接 Gulrajani 与 Hashimoto 的扩散语言模型实测剖面、Abnar 等人的稀疏度剖面；分别换轴签与单位，不叠成同一损失表。尾帧仅留下固定预算与被选点。
   - **双语锚点**：等算力扫描 · IsoFLOP sweep | 专家稀疏度 · Expert sparsity

84. **`closing_end`**（Act 7.12 · `prose`）
   - **视觉装置**：回到首镜同一月历与一万张卡的预算括弧，起点现在挂上由小实验选出的空心大训练目标；在时轴末依次点亮 L10 推理、L11 进阶缩放，绝不标为已训练。尾音后留 120f 定格，音乐自然收黑。
   - **双语锚点**：推理 · Inference | 进阶缩放 · Advanced scaling
