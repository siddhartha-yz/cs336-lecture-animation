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

> 原录 `[00:11:22–00:21:33]` · 第 13–24 镜。本幕仅在第 16 镜切入全片首张 `#F2F1EC` 文献暖纸切面（`Kaplan et al., 2020`），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

13. **`resources_on_log_axes`**（Act 2.1 · `prose`）
   - **视觉装置**：纯黑 `#000000` 画布延续第一幕末帧坐标系，构建左右双区三态切换面板（占安全区 84% 宽、74% 高）：左主区锁住纵轴 `log Test Loss`，横轴依次平滑退换三套对数资源标尺——`#19B5FE` `log Compute C`、`#2EC492` `log Dataset D`、`#FFD43B` `log Parameters N`，每套实心观测点列（`fillOpacity: 0.86`，`1.5px #FFFFFF` 锐边）随对应横轴整组交接并拉出干净直线；右辅区上下分列两枚 B 类通透琉璃小窗（`fillOpacity: 0.36`，`2px` 高饱和描边），上窗退旧纵轴重建 `Downstream Accuracy` 绘出 `#B87BFF` 紫 `Sigmoid` 曲线，下窗换 `Calendar Date` 横轴仅描出 `#F25C3B` 亮橙历史最佳能力上包络实段（右侧外推仅留虚线），直观区分不同图表的测量主张。
   - **双语锚点**：三类对数资源轴 · Log C / D / N vs Loss | 下游 Sigmoid 曲线 · Downstream Sigmoid | 日历能力上包络 · Date Capability Frontier

14. **`one_distribution`**（Act 2.2 · `prose`）
   - **视觉装置**：0.4s 净切为纯黑单变量数据缩放实验台（占安全区 82% 宽、68% 高）：左上角一枚 B 类通透琉璃源池 `Single Data Distribution P(x)`（`2px #19B5FE` 描边）分出两条轨道——右侧 `#E84C5C` `Held-Out Test Set` 挂锁封存不动，下方 `#2EC492` 翠绿 A 类实心训练样本带沿 `D₁ → D₂ → D₃ → D₄` 连续向右拉长；中央一座高耸的 `#FFD43B` 亮金扁平 `Overparameterized Model (N ≫ D)` 外轮廓全程稳锁不变，标注 `Capacity Not Bottleneck`；每级样本流经模型后在右侧独立 `(D, Test Error)` 坐标系依次落下单调下滑的青蓝实心测点。
   - **双语锚点**：单分布同源抽样 · Single Distribution | 固定超大模型容量 · Fixed Huge Model | 样本驱动单调降错 · Monotone Error Drop

15. **`between_guess_and_floor`**（Act 2.3 · `prose`）
   - **视觉装置**：镜头拉宽单调下滑曲线至全跨度 `S-Shaped Error Regime` 全景舞台（占安全区 86% 宽、72% 高）：顶底先锁死两根高对比水平虚尺——顶部 `#E84C5C` 珊瑚红 `Random Guessing Ceiling` 与底部 `#2EC492` 翠绿 `Irreducible Entropy Floor (Task Noise)`，中间偏低处另以 `#B87BFF` 亮紫短虚线标出 `Fixed-Class Capacity Ceiling`；一条 `#19B5FE` 青蓝曲线从左上瞎猜平台滑落，穿过中央开阔下降区后渐近趋平于底线；随即一枚亮金 `#FFD43B` 高对比放大框精准框住中段近似直线区，左右两端平台柔和压暗至 `opacity: 0.22`，点明双对数直线所处的真实区间。
   - **双语锚点**：随机猜测上平台 · Random Guessing | 不可约熵底线 · Irreducible Entropy Floor | 中段幂律直降带 · Middle Power-Law Stretch

16. **`subtract_the_floor`**（Act 2.4 · `number`）
   - **视觉装置**：开篇在纯黑画布上先定格中段直降带与 `D → 2D` 竖直净距标尺，随即切入全片首张 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标 `Kaplan et al., 2020`，图号不入画），高对比复现原论文数据量面板，亮金框仅圈出远离底线的实测直线段；纸面平滑退回纯黑原位坐标后，双区同步演进：左区在 `(log D, log L)` 坐标系叠出两条轨迹——接近底线时向上弯平的 `#F25C3B` 原始损失 `log L(D)` 与扣除底线后笔直到底的 `#19B5FE` 超额损失 `log(L − L∞)`，右区高亮公式 `L(D) = L∞ + A · D⁻ᵅ` 与 `D → 2D ⇒ × 2⁻ᵅ` 倍增卡尺。
   - **双语锚点**：无标度幂律直段 · Scale-Free Power Law | 扣除渐近底线 · Subtract Floor L∞ | 数据翻倍缩 2⁻ᵅ · Double D → ×2⁻ᵅ

17. **`one_gaussian_mean`**（Act 2.5 · `prose`）
   - **视觉装置**：0.4s 叠化进入纯黑统计双轨演示台（顶部 B 类琉璃角标 `#FFD43B` `Statistics Interlude · 1/3`，占安全区 84% 宽、72% 高）：中央贯穿一根横向数轴并钉死 `#FFD43B` 亮金竖直真均值线 `μ`；上轨绘出 `#19B5FE` 青蓝单次观测高斯密度曲线 `Xᵢ ~ N(μ, σ²)`（A 类半透填充 `fillOpacity: 0.78`，`1.5px #FFFFFF` 锐边），每次抽样落下 `n` 枚实心青点；下轨绘出 `#2EC492` 翠绿样本均值分布 `μ̂ = (1/n)ΣXᵢ`，面积恒等于 `1`，随多轮重复实验在 `μ` 两侧连续跳动并标出实测平方距离 `(μ̂ − μ)²` 的亮白误差段。
   - **双语锚点**：高斯独立抽样 · i.i.d. Gaussian N(μ, σ²) | 经验样本均值 · Empirical Mean μ̂ | 期望平方距离 · Expected Squared Error

18. **`variance_divided_by_n`**（Act 2.6 · `number`）
   - **视觉装置**：锁住上一镜的 `μ` 锚线与上下双轨，展开左右联动代数-几何推导台（占安全区 86% 宽、74% 高）：左区固定上轨宽方差括弧 `σ²`，当样本数滑块从 `n` 连续翻倍至 `2n`，下轨分布的标准差括弧严格按 `σ/√n` 缩为 `1/√2`，而下方同步展示的 A 类实心方差条 `Var(μ̂)` 精准砍半；右区三行高亮推导依次点亮 `Var(ΣXᵢ) = nσ²` → `Var(μ̂) = nσ² / n² = σ² / n` → `log MSE = −1 · log n + C`，右下角无缝拉出第一把斜率 `-1.0` 的 `#FFD43B` 亮金双对数参照尺（并附注经典回归 `d/n` 同斜率）。
   - **双语锚点**：方差除以 n · MSE = σ² / n | 样本翻倍误差减半 · 2× Data → ½ Error | 参数估计斜率 −1 · Parametric Slope −1

19. **`shallow_neural_slopes`**（Act 2.7 · `reveal`）
   - **视觉装置**：承接右下角 `-1.0` 亮金斜率尺放大至主舞台中央（占安全区 84% 宽、74% 高，右下角 `18px` 宋体标 `Hestness 2017 · Kaplan 2020`）：严格统一左侧归一化起点与横向倍增宽度（绝不混用三项任务原始误差单位），四枚高饱和 A 类斜率三角依次滑入同台对决——最陡的 `#FFD43B` `Parametric Mean / Regression (−1.0)` 迅速俯冲到底，而三条实测神经曲线高悬上方缓缓倾斜：`#2EC492` `Speech (~−0.3)`、`#19B5FE` `Machine Translation (~−0.1)` 与 `#DF5296` `Language Modeling (~−0.1)`！亮白对比括弧量出同等倍增数据下 `-1.0` 与 `-0.1` 截然悬殊的纵轴降幅，震撼呈现神经缩放的平缓本质。
   - **双语锚点**：负一参数标尺 · Parametric −1.0 Ruler | 神经实测平缓斜率 · Neural −0.1 / −0.3 | 同为幂律却慢得多 · Polynomial Yet Much Slower

20. **`cut_a_unit_square`**（Act 2.8 · `number`）
   - **视觉装置**：平缓斜边顺滑收束为左侧大型二维单位正方形 `[0, 1]²` 的底边（顶部角标 `#FFD43B` `Final Statistics Slide · 3/3`，占安全区 84% 宽、74% 高）：正方形内部悬浮代表未知光滑函数 `f(x)` 的高对比 `#19B5FE` / `#2EC492` 等高彩带与随机散落的 `n` 枚亮白带噪观测点；随着 `n` 连续增大，网格线以平滑浮点插值（淡入替代离散跳格）将单位正方形细分为边长 `h = n⁻¹⁄⁴` 的均匀 A 类小方格阵；右区三行实时联动公式块逐一高亮——边长 `h = n⁻¹⁄⁴`、单格面积 `h² = n⁻¹⁄²`、总格数 `1/h² = √n`，尾帧一枚 `#FFD43B` 亮金选框牢牢套住中央一个代表性小方格。
   - **双语锚点**：单位正方形切格 · Unit Square Partition | 边长 n 的负四分之一 · Box Side h = n⁻¹⁄⁴ | 总计约根号 n 格 · ~√n Local Boxes

21. **`samples_per_neighborhood`**（Act 2.9 · `number`）
   - **视觉装置**：平滑推镜放大金色选框内的单个邻域方格，展开左右双区误差拆解台（占安全区 84% 宽、72% 高）：左区呈现格内倾斜弯曲的真实光滑函数 `f(x)`（`#2EC492` 曲线）与局部常数均值横线 `f̂`（`#FFD43B` 水平线），当边长 `h` 动态缩窄，代表平滑偏差的 `#B87BFF` 阴影夹角同步变小，但裁窗内留下的青蓝观测点迅速稀疏到仅剩约 `√n` 枚；右区上下并列两根动态实心误差条——上方 `#E84C5C` `Noise Variance ≈ σ² / (nh²) = σ² / √n` 随缩格抬头，下方 `#B87BFF` `Smoothing Bias` 随缩格压低，中央高亮平衡后的总收敛率 `≈ 1 / √n`，尾帧退回全域网格。
   - **双语锚点**：每格约根号 n 样本 · ~√n Samples/Box | 噪声方差 σ²/√n · Variance vs Bias | 局部瓜分拖慢收敛 · Shared Data Slows Rate

22. **`ten_dimensions_as_analogy`**（Act 2.10 · `prose`）
   - **视觉装置**：保持右侧 `-0.1` 实测神经斜率尺稳锁不动，左侧立起一根独立的 `#B87BFF` 亮紫维度推杆 `Dimension d` 与公式 `Rate ≈ n⁻¹⁄ᵈ`（占安全区 82% 宽、70% 高，右下角 `18px` 宋体标 `Bahri et al., 2021`）：推杆从 `d = 1`（斜率 `-1.0`）、`d = 2`（`-0.5`）一路连续滑向 `d = 10`，对应计算斜率 `-1/d` 恰好滑到 `-0.1` 位置，但两把尺之间特意保留清晰净空与 `#FFD43B` 虚线桥标注 `Mental Analogy ≠ Direct Measurement`；右下角弹出 B 类谨慎提示牌 `Intrinsic Dimension Estimation: Hard & Noisy`，收起维度杆只留实测 `-0.1` 斜率交接给课堂提问。
   - **双语锚点**：一般维数率 n⁻¹⁄ᵈ · Rate n⁻¹⁄ᵈ | 十维平滑器类比 · 10D Smoother Analogy | 内在维数估计存疑 · Intrinsic Dim Caution

23. **`larger_than_data_question`**（Act 2.11 · `question`）
   - **视觉装置**：纯黑舞台展开双尺单位悬念台（占安全区 82% 宽、72% 高）：上方水平并列两根绝不共用刻度的实体标尺——青蓝 `#19B5FE` `Model Size: N (Parameters)` 与翠绿 `#2EC492` `Dataset Size: D (Tokens)`，中间夹着一枚悬停闪烁的 `#FFD43B` 空心比值问号槽 `N : D = 1 : 1 ?`；下方主坐标系绘出清晰下滑的数据缩放实测点，但右端大词元区被一座高对比 `#FFD43B` 亮金虚线迷雾框严密遮蔽，标注 `Capacity Interference?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
   - **双语锚点**：参数与词元异单位 · Params vs Tokens | 存在一比一门槛？ · Strict 1:1 Ratio? | 容量是否干扰斜率 · Capacity Interference?
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

24. **`recognize_the_regime`**（Act 2.12 · `reveal`）
   - **视觉装置**：金色倒计时圆弧收束瞬间撤去右侧亮金迷雾框，显露真实双曲线对照（占安全区 84% 宽、72% 高）：上方 `#E84C5C` 珊瑚红小模型曲线在右侧早早弯折成醒目的水平 `Capacity-Limited Plateau`，而下方 `#19B5FE` 青蓝大模型曲线在相同词元游标 `D` 下依旧笔直下滑（标出 `#2EC492` `Data-Limited Power-Law Regime`）；右侧两枚 B 类琉璃方案牌并排亮起——① `Stay in Sloping Regime` 与 ② `Fit & Subtract Asymptote`，上方 `1 : 1 ?` 槽划叉替换为柔和提示 `~10× Rule of Thumb (Not Unit Conversion)`；尾帧取样口平滑右移引入第三幕数据组成与重复。
   - **双语锚点**：小模型容量平台 · Capacity Plateau | 两条实操判据 · Slope Zone or Subtract | 十倍仅作经验口诀 · ~10× Practical Heuristic

---

## Act 3 · 同一个词元再读一遍 · Fresh Data or Another Pass

> 原录 `[00:21:33–00:30:13]` · 第 25–36 镜。本幕仅在第 31 镜切入 `#F2F1EC` 文献暖纸切面（`Muennighoff et al., 2023`，距第 16 镜相隔 15 镜 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

25. **`which_data_to_buy`**（Act 3.1 · `prose`）
   - **视觉装置**：承接上一幕的取样口在纯黑画布展开三叉数据工程控制台（占安全区 84% 宽、72% 高）：左侧固定的总计算窗口连接三条高饱和 A 类直角文本源带——顶部 `#19B5FE` `Source Mix (A + B)` 配比滑道、中路 `#FFD43B` `Repeat High-Quality Text` 环形回卷轨（旧条纹纹理清晰保留）、底路 `#B87BFF` `Loosen Filter · Fresh Lower-Quality Pool` 扩充闸门；右侧三座 B 类决策指示灯依次点亮 `Optimal Mixture`、`Repeat vs Fresh`、`Dynamic Filtering`，末帧镜头聚焦上路两条文本带之间的比例滑块 `q` 切入配比理论。
   - **双语锚点**：数据配比抉择 · Optimal Data Mixture | 重读精品或采新 · Repeat vs Fresh Data | 工程导向数据缩放 · Engineering Decisions

26. **`offset_of_a_mixture`**（Act 3.2 · `number`）
   - **视觉装置**：构建左右双区联动两源线性回归实验台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Hashimoto, 2021`）：左区双对数坐标 `(log n, log Excess Error)` 依原图绘出三条几乎完全平行的实测直线——顶部 `#E84C5C` `q = 0.00 (Single Source)`、中部 `#FFD43B` `q = 0.22` 与最低处 `#2EC492` `q = 0.56 (Balanced Mix)`，一道亮白斜率三角沿三线滑动证明斜率几乎不变、唯独截距上下平移；右区同步展开 `q ∈ [0, 1]` 对截距高度 `log C(q)` 的清晰 U 形凹谷曲线（两端高、中间低），金色垂足停在谷底量化数据多样性的红利。
   - **双语锚点**：斜率不变截距变 · Same Slope, New Intercept | 两源混合 U 形谷 · Two-Source U-Curve | 多样性降低截距 · Diversity Lowers Offset

27. **`news_and_wikipedia`**（Act 3.3 · `prose`）
   - **视觉装置**：0.4s 将抽象 `q` 滑块具象为一条满幅双色预训练语料配比带（占安全区 84% 宽、70% 高）：左侧 `#19B5FE` 青蓝 `News Articles` 与右侧 `#B87BFF` 亮紫 `Wikipedia` 共享固定总长度，分界滑块依次停在五组真实实验配比处，每停一处便送入中央微缩 `Small Model (Small Budget)` B 类琉璃器，并在右侧锁死同一 `Fixed Eval Target` 坐标轴上落下对应实心测点；所有旧点全部保留构成清晰散点轮廓，绝不虚构唯一最优数值，呈现把语料争论转化为实测曲线的工程流程。
   - **双语锚点**：新闻与百科配比 · News vs Wikipedia | 小模型小预算扫点 · Small-Scale Sweep | 锁死统一评测目标 · Fixed Evaluation Target

28. **`scale_the_mixture_minimum`**（Act 3.4 · `prose`）
   - **视觉装置**：沿上一镜的 `q` 轴构建三层阶梯式多尺度配比外推台（占安全区 84% 宽、74% 高，右下角 `18px` 宋体标 `Ye et al., 2024 · Data Mixing Laws`）：由浅入深依次叠出三档已知小规模拟合切片——`#29ABCA` `Scale 1`、`#19B5FE` `Scale 2`、`#2EC492` `Scale 3`（每档均为实心测点配平滑拟合曲线），最下方目标大尺度 `Target Full Run` 严格用 `#FFD43B` 亮金虚线绘制；一条亮金轨迹线串联前三档谷底垂足，平滑外推直指目标虚线的预测最低点 `Predicted Best Mix q*`，避免在大尺度上逐一试错。
   - **双语锚点**：多尺度拟合配比 · Data Mixing Laws | 追踪谷底跨尺度漂移 · Track Minimum Shift | 目标尺度预测最优 · Extrapolated Best Mix

29. **`small_scale_ranking`**（Act 3.5 · `reveal`）
   - **视觉装置**：迎来第三幕首轮工程反转——0.4s 切换至 `DataDecide` 双尺排位对照舞台（占安全区 84% 宽、74% 高，右下角 `18px` 宋体标 `Magnusson et al., 2025 · DataDecide`）：左侧 `150M Small Model` 竖直排名尺与右侧 `1B Target Model` 竖直排名尺之间，用高饱和彩色连线追踪多套预训练语料配方的真实排位（约八成成对排序保持一致，夹杂少量真实噪声交叉线，绝不伪造 100% 完美无交叉）；底部小窗同步呼应三组平行斜率线——只要斜率不交叉，小规模冠军一路右移依然稳居第一，顶部亮起 `#FFD43B` 结论牌 `Pick Small-Scale Winner & Scale Up`。
   - **双语锚点**：小规模直接排序 · DataDecide Ranking | 平行线保序原理 · Parallel Lines Keep Order | 强力零拟合基线 · Hard-to-Beat Baseline

30. **`unique_and_seen_tokens`**（Act 3.6 · `number`）
   - **视觉装置**：纯黑舞台展开双计数词元卷带机制（占安全区 84% 宽、70% 高）：主区一条带有清晰彩色文档条纹身份的固定长度词元带代表 `U = Unique Token Positions`（明示绝非词表大小），读头从左向右扫完第一遍时，底部两根高饱和 A 类计数柱 `#19B5FE` `Unique Positions U` 与 `#FFD43B` `Total Tokens Seen D` 并肩同高；进入第二遍回卷复读同一批条纹时，亮金柱 `D` 继续翻倍狂飙至 `2U → 3U`，而青蓝柱 `U` 被一道 `#E84C5C` 珊瑚红水平封顶线死死锁在原高度，暴露常规曲线混用双计数的隐患。
   - **双语锚点**：独有词元位置 U · Unique Positions U | 已读词元总数 D · Total Tokens Seen D | 复读令两计数分道 · Repetition Splits D & U

31. **`four_passes_then_discount`**（Act 3.7 · `number`）
   - **视觉装置**：保持底部 `D` 与 `U` 双计数条，中段切入本幕唯一 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标 `Muennighoff et al., 2023`，图号不入画），呈现重复数据与全新数据的同算力实测对照；金色竖直游标沿横轴平滑扫过 `~4 Epochs` 温和贴合区（对比实线与全新数据虚线几乎重合），随后越过四遍进入明显掉队分叉区；退纸回纯黑原位后，底部展开衰减权重阶梯 `Epoch 1 → 2 → 3 → 4 → 5+`（`D' = U + U·R*·(1 − e⁻ᴿ/ᴿ*)`），每多一遍新增的 `#2EC492` 有效数据块逐级缩短但仍保持正增量。
   - **双语锚点**：四遍内近乎无损 · ~4 Epochs Near-Fresh | 超四遍落后新数据 · Diverges Past 4 Passes | 指数衰减有效数据 · Diminishing Effective D'

32. **`unlimited_compute_fixed_text`**（Act 3.8 · `prose`）
   - **视觉装置**：将 `Fixed Corpus U` 装入一枚带双层 `#E84C5C` 珊瑚红锁扣的 B 类琉璃容器置左（占安全区 84% 宽、72% 高，右下角 `18px` 宋体标 `Kim, Kotha, Liang & Hashimoto, 2025`），右侧彻底解开 `Epochs → ∞` 与 `Model Size → ∞` 两根亮金无限算力滑轨；主坐标区绘出单模型继续堆遍数与宽度的真实收益曲线——训练损失一路压低，验证损失却迅速走平并露出 `#E84C5C` 过拟合回翘警报（仅用虚线标渐近极限，绝不造无限次实测点），右下角顺势亮起两枚原先被嫌贵的新武器槽：`Strong Regularization` 与 `Multi-Model Ensembling`。
   - **双语锚点**：固定语料无限算力 · Fixed Text, Infinite FLOPs | 单模型收益递减 · Diminishing Returns | 解锁昂贵新招数 · Expensive Tricks Unlocked

33. **`ensemble_changes_the_offset`**（Act 3.9 · `reveal`）
   - **视觉装置**：左右双区联动揭晓无限算力下的惊人平行律（占安全区 86% 宽、74% 高）：左区 `4` 座独立训练的扁平模型从同一份 `Fixed Corpus U` 各自输出概率分布条，汇入中央 `#FFD43B` 亮金 `Logit-Averaging Ensemble` 合成轨，旁挂 `#B87BFF` `Tuned Regularization` 滑块；右区对准 `Seed Tokens (0.2B → 1.6B)` 绘出三条近乎平行的下降曲线——顶部 `#E84C5C` `Standard Baseline`、中层 `#19B5FE` `Regularized`、底层 `#2EC492` `Regularized + Ensembled`，在 `0.2B` 锚点处立起亮白竖直卡尺读出可观纵向增益，同时用平行斜率标尺点明「多数改动只移截距、不改指数」。
   - **双语锚点**：独立模型 logits 集成 · Logit Ensembling | 同语料压低损失 · Vertical Loss Drop | 截距移动斜率依旧 · Offset Shifts, Slope Stays

34. **`filter_moves_with_budget`**（Act 3.10 · `prose`）
   - **视觉装置**：纯黑舞台横向铺展一条按文本质量从左到右由高到低渐变排列的二维语料色带（顶部高质 `#2EC492` → 中质 `#19B5FE` → 尾部低质 `#666666`，占安全区 84% 宽、72% 高，右下角 `18px` 宋体标 `Goyal et al., 2024`）：上轨 `Small Compute Budget` 用窄幅亮金闸门只取最左端顶尖精品，一次遍历刚好用满算力；下轨 `Frontier Compute Budget` 拉宽十倍算力窗，对比两条路径——死守窄闸门触发 `#E84C5C` 狂转重读警告，而将亮金闸门向右平滑放宽（排序色带不动），吸纳新鲜中质样本反而跑出更低损失，末帧坐标刻度衔接下一镜提问。
   - **双语锚点**：质量排序语料带 · Quality-Ranked Corpus | 小算力严苛精筛 · Strict Filter at Low FLOPs | 大算力动态放宽 · Looser Filter at Scale

35. **`linear_looking_axes`**（Act 3.11 · `question`）
   - **视觉装置**：精准锁定无限算力实验右图并放大至舞台中央（占安全区 82% 宽、72% 高）：横轴标出四枚等距刻度线与纯数值签（`0.2B`、`0.4B`、`0.8B`、`1.6B`），纵轴仅展示窄范围常规损失数值（如 `2.50 → 2.90`），三条实测拟合曲线在图上几乎笔直如尺；亮金放大镜悬停在横轴前两段等距间隔上方，顶部弹出两座 B 类悬念牌 `True Linear Law?` 对比 `Disguised Power Law?`（此时绝不提前露出 `×2` 标号）。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
   - **双语锚点**：看似线性的坐标 · Linear-Looking Axes | 窄范围损失刻度 · Narrow Loss Window | 规律变了还是伪装？ · Linear or Disguised?
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

36. **`doubling_ticks_taylor_window`**（Act 3.12 · `reveal`）
   - **视觉装置**：金色圆弧收束瞬间，横轴三段等距括弧齐刷刷亮起醒目的 `#FFD43B` `×2`、`×2`、`×2` 翻倍红标（揭晓暗藏的对数坐标 `Hidden Log Axis`）！紧接着右区展开 `Taylor Approximation Zoom` 动态视窗（占安全区 84% 宽、72% 高）：在极窄的观测小窗内，两条完全不同的解析曲线——`#19B5FE` `Power Law (n⁻ᵅ)` 与 `#B87BFF` `Exponential (e⁻ᵏⁿ)`——几乎与亮白局部切线完全重合难分彼此；随着小窗边界向左右两侧平滑拉开，两条曲线在窗外以虚线剧烈分叉，直观印证小区间外推必须保持审慎怀疑，顺势交接第四幕架构对比。
   - **双语锚点**：暗藏翻倍对数轴 · Hidden ×2 Log Ticks | 局部泰勒切线近似 · Local Taylor Tangent | 窄窗难辨幂律指数 · Power vs Exponential

---

## Act 4 · 同样的算力，换一种模型 · Comparing Architectures

> 原录 `[00:30:13–00:41:02]` · 第 37–48 镜。本幕仅在第 45 镜切入 `#F2F1EC` 文献暖纸切面（`Kaplan et al., 2020 Fig 6`，距第 31 镜相隔 14 镜 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

37. **`design_without_the_giant_run`**（Act 4.1 · `prose`）
   - **视觉装置**：承接上一幕观测窗口在纯黑画布展开模型工程双轨竞技场（占安全区 84% 宽、72% 高）：顶部锁住统一的 `Fixed Task & Eval` B 类琉璃端口与向右延伸的 `Training Compute (FLOPs)` 横轴；下方并排展开两座候选扁平架构截面（`Candidate A` `#19B5FE` 与 `Candidate B` `#B87BFF`），随预算游标扫过三档低成本小预算点依次留下实心损失测点与稳定间距；右侧通往 `1-Month 10,000 B200` 巨型空心金环的高算力段严格保留高对比虚线外推，确立「小规模定量选型」主线。
   - **双语锚点**：第一性原理选型 · First-Principles Design | 等预算多点扫描 · Affordable Compute Sweep | 定量赢下万卡月 · Earn the B200 Month

38. **`lstm_bet_question`**（Act 4.2 · `question`）
   - **视觉装置**：纯黑舞台左右对峙展开经典架构赌局（占安全区 84% 宽、72% 高）：左翼绘出 `#F25C3B` 亮橙扁平 `LSTM` 循环状态折返链（旁挂小号注记 `Recurrence · Mamba / SSMs`），右翼绘出 `#19B5FE` 青蓝 `Transformer` 全连接自注意力矩阵网；底部共享一根指向右侧 `GPT-3 Scale B200 Run ($ Millions)` 空心金环的算力预算尺，两翼右侧的昂贵终点均悬停问号空心环，绝不提前泄露胜负曲线。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
   - **双语锚点**：循环架构押注 · Recurrent LSTM Bet | 现代状态空间对照 · SSM / Mamba Context | 小实验何以定胜负？ · Small-Scale Evidence?
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

39. **`compare_matched_compute`**（Act 4.3 · `reveal`）
   - **视觉装置**：金色倒计时圆弧收束瞬间，从两座候选架构的端口落下真实 `Kaplan et al., 2020` 等算力缩放曲线（占安全区 84% 宽、74% 高，右下角 `18px` 宋体标 `Kaplan et al., 2020`）：下方 `#19B5FE` 青蓝 `Transformer` 实测曲线一路笔直向下，上方多条 `#F25C3B` / `#E84C5C` 不同深度的 `LSTM` 曲线整体抬高且斜率偏平；一道亮金 `#FFD43B` 竖直等算力卡尺先在左端量出截距差 `ΔLoss (Intercept)`，随后连续右滑，清晰显示两曲线间距越拉越宽（并附小窗示意斜率吃亏的曲线即使起点占优最终也会被反超）；左下角点亮当代对照标牌 `Mamba · Gated DeltaNet vs Transformer`。
   - **双语锚点**：等算力损失落差 · Matched-Compute Gap | 截距与斜率双判据 · Intercept & Slope | 现代架构标准考卷 · Mamba / DeltaNet Test

40. **`tay_architecture_sweep`**（Act 4.4 · `prose`）
   - **视觉装置**：0.4s 清晰退去旧纵轴并重建 `Yi Tay et al. (2022)` T5 跨架构缩放舞台（占安全区 84% 宽、74% 高，右下角 `18px` 宋体标 `Yi Tay et al., 2022`）：纵轴明确切换为向上更优的 `Negative Log Perplexity ↑`（附 `#2EC492` 亮绿向上箭头防误读），横轴为 `Training FLOPs`；舞台中央先钉死一条昂扬爬升的 `#2EC492` 翠绿 `T5 Transformer Baseline` 基准线，随即从左下浮现 `#E84C5C` 珊瑚红 `Performer (Efficient Attention)` 实心测点列——尽管右下角单步耗时条极短，它在等 FLOPs 坐标上却始终跌在绿线下方且越拉越远，直观击破「单步快等于缩放强」的迷思。
   - **双语锚点**：负对数困惑度向上 · Neg Log Perplexity ↑ | Performer 缩放掉队 · Performer Scales Poorly | 单步便宜非真高效 · Fast Step ≠ Good FLOPs

41. **`gates_switch_and_softmax`**（Act 4.5 · `prose`）
   - **视觉装置**：牢牢锁住上一镜的 `T5 Green Baseline` 与向上纵轴，分三拍依次叠放三组核心架构变体（占安全区 84% 宽、74% 高）：第一拍 `#FFD43B` 亮金 `GLU (Gated Linear Unit)` 全程稳稳骑在绿线之上（点亮 `Adopted Everywhere` 勾号）；第二拍 `#19B5FE` 青蓝 `Switch Transformer` 前几档高歌猛进，唯独最右端最大一次实心测点骤然下掉，舞台特意用亮白虚圈标出 `Largest-Run Dip (Unexplained)` 绝不强行抹平；第三拍 `#B87BFF` 亮紫 `Mixture of Softmaxes (MoS)` 同样高于基线却旁标 `Promising Yet Rarely Adopted`，分清曲线证据与工程采纳。
   - **双语锚点**：门控单元全程领跑 · GLU Beats Baseline | Switch 保留异常点 · Switch Largest-Run Dip | 潜力与普及分开看 · Merit vs Adoption

42. **`adam_and_sgd_offsets`**（Act 4.6 · `prose`）
   - **视觉装置**：0.4s 退去 FLOPs 轴换上 `Dataset Size` 横轴与 `Error Rate` 纵轴，精准重现 `Hestness et al., 2017` 图 3 优化器对照（占安全区 84% 宽、72% 高，右下角 `18px` 宋体标 `Hestness et al., 2017`）：顶部 B 类标签标明实验载体 `10-Layer Character RHN`；坐标系内两条清晰实测曲线并肩下滑——上方 `#F25C3B` 亮橙 `SGD (Slope ≈ −0.0936)` 与下方 `#19B5FE` 青蓝 `Adam (Slope ≈ −0.0954)`；一把亮金平行斜率尺在两条线间平移贴合，同时竖直卡尺框出显著的纵向截距优势，底部提示牌提醒 `Verify Across New Architectures`。
   - **双语锚点**：优化器等数据对照 · Adam vs SGD (RHN) | 斜率几乎完全平行 · −0.0954 vs −0.0936 | 截距拉出显著优势 · Clear Intercept Gain

43. **`one_layer_penalty`**（Act 4.7 · `number`）
   - **视觉装置**：重建双区联动深度扫描台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Kaplan et al., 2020`）：左区构建总参数面积严格锁定的二维扁平 Transformer 层叠剖面——先展示扁宽如砖的 `#E84C5C` `1-Layer Wide` 切片，随即等面积重排为 `2-Layer`、`3-Layer`、`6-Layer`、`12-Layer`（绝不虚增宽度）；右区 `(log Parameters, log Test Loss)` 坐标系同步点亮对应实测曲线——`1-Layer` 高悬顶部远远掉队，跨到 `2-Layer` 瞬间猛跌一大截，而 `3 / 6 / 12` 层之间间距迅速收紧，尾帧将 `Width d` 与 `Depth L` 两把标尺送入下一镜。
   - **双语锚点**：单层巨大性能惩罚 · Severe 1-Layer Penalty | 加宽难替真正深度 · Width ≠ Depth | 层数须随规模增长 · Depth Must Grow

44. **`width_per_layer`**（Act 4.8 · `number`）
   - **视觉装置**：左侧扁平层叠先清空旧字，演示在固定宽深比下等比例放大；右侧主坐标系横轴锁定 `Aspect Ratio (d_model / n_layer)`，纵轴为相对损失增幅 `ΔLoss`（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Kaplan et al., 2020`）：依原论文三档非嵌入参数规模——`#29ABCA` `50M`、`#19B5FE` `274M`、`#2EC492` `1.5B`——绘出三条宽阔平缓的 U 形损失谷；一根宽幅 `#FFD43B` 亮金区间括弧横跨 `~50–120` 宽谷底（旁标 `~100 or slightly less`，绝不钉死唯一点），清晰呈现最低点仅微微左移的尺度不变特性。
   - **双语锚点**：尺度不变宽深比 · Aspect Ratio (d / L) | 三档规模宽谷重合 · Broad Valleys (50M–1.5B) | 约百单位平缓最优 · ~100 Width/Layer Zone

45. **`embedding_axis_switch`**（Act 4.9 · `number`）
   - **视觉装置**：镜首从上一镜参数标签切入本幕唯一 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标 `Kaplan et al., 2020`，图号不入画），左右对照展示同一批深度实验在「含词嵌入参数」与「仅非嵌入参数」两套横轴下的惊人反差；随后暖纸平滑退回纯黑原位舞台，在完全锁定每个实心测点纵坐标 `Test Loss` 纹丝不动的前提下，用流畅浮点横移动画把同一批点从凌乱分叉的 `Total Params` 坐标一把拉齐到整洁如尺的 `Non-Embedding Params` 幂律线上，下方亮起警示条 `Same Model · Same Weights · Only X-Axis Moved`。
   - **双语锚点**：含嵌入轴曲线凌乱 · Messy With Embeddings | 非嵌入轴瞬间对齐 · Clean Non-Embedding | 模型未变唯轴平移 · Only X-Axis Moved

46. **`predictability_is_engineered`**（Act 4.10 · `prose`）
   - **视觉装置**：保留上一镜一枚实心测点及其锁定的纵坐标高度，在纯黑舞台上方拆解出一条高饱和三段式参数账本长条（占安全区 84% 宽、70% 高）：左侧 `#19B5FE` `Non-Embedding Body (N_body)`、中段 `#B87BFF` `Input Embedding Table (V × d)`、以及右侧特意用 `#FFD43B` 亮金脉冲框圈出的 `Output Unembedding Projection (d × V)`（附注 `Foreshadow: Crucial for Compute in Act 7`）；下方并排点亮两座 B 类工程支柱牌 `Choose the Right Resource Axis` 与 `Tune Hyperparameters Cleanly`，定格「可预测性是设计出来的」核心洞见。
   - **双语锚点**：可预测性源于设计 · Engineered Predictability | 参数三段账本拆分 · Body + Emb + Output | 输出层埋下算力伏笔 · Output Layer Foreshadow

47. **`two_sizes_of_an_expert_model`**（Act 4.11 · `prose`）
   - **视觉装置**：把上一镜的总参数括弧平移至纯黑 MoE 稀疏路由剖析台（占安全区 84% 宽、74% 高，右下角 `18px` 宋体标 `Abnar et al., 2025 · Apple & MIT`）：左区横向铺开一排 `8` 座直角专家条带（`Expert 1 .. Expert 8`），当单枚 `#FFD43B` 亮金词元穿过顶部 `Router` 时，仅点亮其中 `2` 条高饱和 `#2EC492` `Active Parameters (N_active)`，其余 `6` 条退为低亮 `#19B5FE` 闲置态；随着专家池向右扩充到 `16 → 32` 条，`N_active` 括弧纹丝不动而 `Total Parameters (N_total)` 括弧大幅伸长；右区同步展示总参数增大时最优点向更深色高稀疏度迁移的实测趋势。
   - **双语锚点**：总参激活彻底解耦 · Total vs Active Params | 单 token 稀疏路由 · Sparse Token Routing | 大模型偏爱高稀疏 · Higher Sparsity at Scale

48. **`inactive_for_this_token`**（Act 4.12 · `reveal`）
   - **视觉装置**：锁定左侧 `N_active` 活跃括弧宽度与固定训练算力，双区联动揭晓「闲置专家也有用」（占安全区 86% 宽、74% 高）：左区连续送入三枚不同颜色词元（`Token A` `#FFD43B`、`Token B` `#19B5FE`、`Token C` `#B87BFF`），直观演示对 `Token A` 闲置的专家瞬间成为 `Token B / C` 的主力专家；右区展开等算力二维平面 `(Sparsity, Active Params)` 等高线（严禁用 3D 立体块，纯扁平高对比等高色带），沿固定激活量水平截线向右迈向更高稀疏度时，实测损失标尺持续走低！尾帧保留清晰词元流平滑递入第五幕批量与学习率。
   - **双语锚点**：异词元激活异专家 · Different Tokens, Experts | 等算力稀疏度截线 · IsoFLOP Sparsity Slice | 闲置参数亦降损失 · Idle Experts Still Help

---

## Act 5 · 一批多大，一步多远 · Batch Size and Learning Rate

> 原录 `[00:41:02–00:56:45]` · 第 49–60 镜。本幕全程为纯黑 `#000000` 暗色琉璃舞台，不切暖纸；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

49. **`parallelism_wants_a_big_batch`**（Act 5.1 · `prose`）
   - **视觉装置**：纯黑 `#000000` 画布上方先亮出一排已锁定的 B 类通透架构卡（`DeepSeek-Style MoE · Locked` 柔和降亮），中央突出两枚闪耀的 `#FFD43B` 耦合调参旋钮 `Batch Size B ↔ Learning Rate η`（拨动任一旋钮，联动齿轮同步拉动另一旋钮）；下方占安全区 82% 宽铺开 `Data Parallel Workers (GPU 0 .. GPU 7)` 扁平阵列，随全局批量尺 `Global Batch B` 向右拉长，各卡分得饱满样本块并向右侧汇总合成梯度箭头，右侧红色警戒尺标出悬念 `How Big Before Efficiency Drops?`。
   - **双语锚点**：批量与学习率耦合 · Coupled B & LR | 数据并行偏爱大批 · Data Parallel Wants Big B | 效率拐点在哪里 · Efficiency Ceiling

50. **`noise_then_local_direction`**（Act 5.2 · `prose`）
   - **视觉装置**：承接合成梯度箭头进入纯黑二维损失等高线舞台（占安全区 84% 宽、74% 高）：锁定当前参数起点 `θ_t`、柔和等高圈与远方 `#FFD43B` 亮金 `Global Minimum θ*`；左侧半区演示 `Noise-Limited Regime`——小批量下多枚 `#E84C5C` / `#F25C3B` 样本梯度箭呈宽阔扇面剧烈抖动，增大批量让扇面迅速收拢成锐利的 `#19B5FE` 亮青局部最速下降箭 `Local Steepest Descent`；随即切入右侧 `Bias-Limited Regime`，清晰显露这条近乎零噪声的局部实箭与通向远方 `θ*` 的 `#FFD43B` 虚线之间顽固存在的角度偏差 `Local-Global Bias Gap`。
   - **双语锚点**：噪声受限线性区 · Noise-Limited Regime | 偏差受限递减区 · Bias-Limited Regime | 局部梯度偏离全局 · Local vs Global Direction

51. **`batch_knee_question`**（Act 5.3 · `question`）
   - **视觉装置**：纯黑舞台展开双成本对峙台（占安全区 84% 宽、72% 高）：顶底先立起同一条 `#2EC492` 翠绿 `Target Validation Loss L_target` 终点撞线；上轨 `#19B5FE` `Large Batch` 迈着大步仅需寥寥几步抵达终点（旁标 `Few Updates S · High GPU Util`），下轨 `#B87BFF` `Small Batch` 步子细碎却累计消耗更少样本面积（旁标 `Few Examples E · Low FLOPs`）；底部并排悬起两把尚未折中的实体标尺 `Steps S` 与 `Examples E`，中央亮起 `#FFD43B` 问号天平 `Operational B_crit = ?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
   - **双语锚点**：大批量省更新步数 · Fewer Steps S | 小批量省总样本数 · Fewer Examples E | 兼顾双成本的定义？ · Operational B_crit?
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

52. **`measure_first_hitting_time`**（Act 5.4 · `reveal`）
   - **视觉装置**：金色圆弧收束瞬间，五条不同批量 `B₁ < B₂ < B₃ < B₄ < B₅` 的真实训练损失轨从左上俯冲向下，各自在首次撞上水平 `#2EC492` `Target Loss` 绿线处精准落笔敲出实心测点 `(S, E)`（占安全区 86% 宽、74% 高）；左下角同步动态展开高饱和面积矩形 `Examples E = Batch B × Steps S` 实时联动；右区主坐标平面 `(Steps S, Examples E)` 逐一接收这五枚撞线点，沿横纵极限分别标出空心待解的渐近边界 `S_min (Huge B Limit)` 与 `E_min (Tiny B Limit)`。
   - **双语锚点**：首次撞线达标测量 · First Hitting Time | 账本恒等式 E = B·S · Identity E = B·S | 双渐近极限 S_min/E_min · Dual Asymptotes

53. **`balance_the_hyperbola`**（Act 5.5 · `number`）
   - **视觉装置**：锁住上一镜 `(S, E)` 平面与测点，补齐两条锐利的 `#666666` 渐近虚线 `S = S_min`、`E = E_min` 并亮出 `#19B5FE` 双曲线 `(S/S_min − 1)(E/E_min − 1) = 1`（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `McCandlish et al., 2018`）：一枚 `#FFD43B` 亮金游标沿双曲线滑至等边平衡拐点 `(2 S_min, 2 E_min)`，左右两块超额矩形面积精准相等；右侧代数面板同步展开约分动画 `B_crit = E / S = (2 E_min) / (2 S_min) → E_min / S_min`，把数字 `2` 优雅划去，定格清晰的 `Examples / Update` 临界批量公式。
   - **双语锚点**：双曲线折中方程 · Hyperbolic Tradeoff | 两倍步数两倍样本 · (2 S_min, 2 E_min) | 约去系数得临界批 · B_crit = E_min / S_min

54. **`lower_loss_larger_batch`**（Act 5.6 · `number`）
   - **视觉装置**：左右双区联动揭示噪声尺度与损失缩放（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Kaplan et al., 2020 · WebText2`）：左区构建单步梯度向量簇，轮流高亮公式 `B_noise = Tr(Σ) / ‖g‖²` 中的分子 `#F25C3B` `Per-Sample Noise Tr(Σ)` 与分母 `#19B5FE` `Signal Norm ‖g‖²`；右区展示多档逐级下移的水平 `Target Loss L`（从高损失一路压低至谷底），每下移一档便在 `(log Loss, log B_crit)` 坐标投下一枚实心青点，连成干净向左上攀升的亮金幂律线 `B_crit ≈ 2.1×10⁸ · L⁻⁴·⁸ Tokens`，直观解释逼近极小值时为何允许更大批量。
   - **双语锚点**：梯度噪声尺度估计 · Noise Scale Tr(Σ)/‖g‖² | 目标越低批量越大 · Lower Loss → Larger B | WebText2 干净幂律 · Clean Power-Law Growth

55. **`track_the_learning_rate`**（Act 5.7 · `number`）
   - **视觉装置**：0.4s 切换至纯黑网络宽度扫描台（占安全区 86% 宽、74% 高）：左区一座深度固定的扁平 `MLP` 截面水平平滑拓宽 `Width w = 256 → 512 → 1024 → 2048`；右区锁定统一的 `log Learning Rate η` 横轴，依序扫出四条 U 形验证损失曲线（`#29ABCA` → `#19B5FE` → `#2EC492` → `#FFD43B`），每条曲线的谷底垂足随宽度翻倍规整地向左移一步；底部一条 `#F25C3B` 虚线串联全部漂移谷底并标出经验公式 `η_opt ∝ 1 / w`，留住整组漂移垂足作为下一镜 μP 的直接对照基准。
   - **双语锚点**：固定深度横向拓宽 · Fixed Depth, Scale Width | 常规谷底向左漂移 · Minima Drift Left (1/w) | 预测旋钮落点外推 · Extrapolate LR Knob

56. **`align_the_minima`**（Act 5.8 · `reveal`）
   - **视觉装置**：保留左半区常规参数化向左漂移的损失谷底（压暗作对比参照），右半区迎来亮金揭晓 `Maximal Update Parameterization (μP)`（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Yang et al., 2022 · Yao et al., 2023`）：先在 MLP 截面分层点亮重设的 `#B87BFF` `Init Scale` 与 `#2EC492` `Per-Layer Step Size`，随即四档宽度的新损失曲线在右区依次浮现——一条垂直贯通的 `#FFD43B` 亮金 `Optimal Base LR η₀*` 标杆稳稳穿过所有新谷底附近（保留真实微小自然起伏，不强行重合为同一点），底部并列两座可行路线牌 `Predict Shift` vs `Pin via μP`。
   - **双语锚点**：最大更新参数化 μP · Maximal Update (μP) | 初始化与分层步长 · Init & Layerwise Steps | 基础学习率原位对齐 · Aligned Base LR Minima

57. **`ranking_reverses_downstream`**（Act 5.9 · `prose`）
   - **视觉装置**：0.4s 展开 `Yi Tay et al. (2021)` 上游与下游大反转双屏台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Yi Tay et al., 2021`）：左屏以参数量对 `Pretraining Neg Log Perplexity ↑` 绘出极其整齐的斜升直线，亮金星标高高挂在最右端上游冠军 `#E84C5C` `NL12-XXXL`，而 `#2EC492` `NL32-XL` 落在稍低位置；随着两道高对比彩色连线飞渡至右屏 `Fine-Tuned SuperGLUE ↑` 坐标，原本整齐的直线瞬间散成无序星云，`NL32-XL` 逆袭冲上最高点，而 `NL12-XXXL` 跌落下方，以醒目交叉线揭示排位反转真相。
   - **双语锚点**：上游困惑度整齐划一 · Orderly Upstream PPL | 下游 SuperGLUE 排位洗牌 · Scrambled SuperGLUE | NL32-XL 反超 NL12-XXXL · Ranking Reversal

58. **`whose_problem_is_transfer`**（Act 5.10 · `prose`）
   - **视觉装置**：沿上一镜两条交错导线展开预训练与后训练交接流水线（占安全区 84% 宽、70% 高）：左侧 `#19B5FE` `Pretraining Team` B 类琉璃舱竖起高高飘扬的 `PPL Looks Great ✓` 绿旗，把权重包推向右侧 `#F25C3B` `Post-Training Team` 舱，包内隐约透出早已埋下的 `#E84C5C` 下游缺陷红斑；下方双联定量标尺并排对照——左尺精确标出 `Predicted Optimizer Gain (ΔPPL)`，右尺保持开放虚框 `Verified Downstream Transfer?`，绝不把上游差值直接填进下游框，强调必须单独验证迁移。
   - **双语锚点**：预训练与后训练交接 · Pre- to Post-Training | 精确预判上游收益 · Predict Numeric Gain | 必须实测下游迁移 · Verify Transfer Separately

59. **`variance_and_the_proxy`**（Act 5.11 · `prose`）
   - **视觉装置**：构建左右双栏方差对比显微镜（占安全区 86% 宽、74% 高）：左栏聚焦一枚常规 `Perplexity Singleton` 单次实心测点，放大镜拉出精密小数刻度（`2.14` ± `0.01`，标注 `Variance ~ 2nd Decimal Place`），下方列出三大稳定基石 `Massive Text · Homogeneous Data · Huge Eval`；右栏并排展开两条剧烈锯齿抖动的 `#E84C5C` / `#B87BFF` 开放折线（`LR / B_crit Noise` 与 `Jagged Downstream Curve`，绝不画虚构误差棒），用虚线演示在锯齿点上直线与弯线皆可强行拟合，直观诠释「先立低方差代理，再验迁移」的工程哲学。
   - **双语锚点**：单次训练稳至百分位 · Singleton ~0.01 Var | 学习率与下游锯齿噪 · Noisy LR & Downstream | 先低方差再验迁移 · Low-Var Proxy First

60. **`train_or_test_loss`**（Act 5.12 · `prose`）
   - **视觉装置**：纯黑舞台铺设上下双轨数据流验证对比台（占安全区 84% 宽、70% 高）：上轨 `One-Pass SGD (Fresh Stream)` 中，每批从未见过的青蓝新词元流过模型后，实心 `#19B5FE` `Train Loss` 与紧贴其旁的 `#2EC492` `Held-Out Val Loss` 两条轨迹几乎严丝合缝重合并驾齐驱（标注 `Tiny Generalization Gap`）；下轨 `Multi-Epoch Repetition` 一旦触发回卷复读旧条纹，`Train Loss` 急速下坠而 `Val Loss` 留在上方拉出宽阔的 `#E84C5C` 过拟合剪刀口！尾帧保留清晰词元计数带自然驶入第六幕算力最优分配。
   - **双语锚点**：单遍训练近乎验证 · One-Pass Train ≈ Val | 极小泛化差距 · Tiny Gen Gap | 多遍复读两线分叉 · Multi-Epoch Diverges

---

## Act 6 · 沿着等算力线找谷底 · Finding the Compute Optimum

> 原录 `[00:56:45–01:07:27]` · 第 61–72 镜。本幕仅在第 64 镜切入 `#F2F1EC` 文献暖纸切面（`Rosenfeld et al., 2020 Fig 6`，距第 45 镜相隔 19 镜 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

61. **`the_budget_is_a_product`**（Act 6.1 · `number`）
   - **视觉装置**：承接上一幕词元计数带，在纯黑画布中央拉出一座高饱和 A 类实心二维算力预算矩形（占安全区 84% 宽、72% 高）：横边为 `#19B5FE` `Parameters N`，纵边为 `#2EC492` `Training Tokens D`，面积恒锁定为 `#FFD43B` `C / 6`（顶栏大字点亮公式 `C ≈ 6 N D FLOPs`，仅计训练前向 `2` + 反向 `4` 绝不混入推理）；随着互动推杆把宽度 `N` 连续拉长至 `2N`，高度 `D` 严丝合缝腰斩至 `D/2`，反之亦然，直观锁定「算力是唯一货币，参数与词元零和互换」的物理约束。
   - **双语锚点**：总算力近似 6ND · Compute C ≈ 6 N D | 等面积参数词元互换 · Fixed Area Tradeoff | 唯一预算零和权衡 · Zero-Sum N vs D

62. **`tiny_model_flat_line`**（Act 6.2 · `prose`）
   - **视觉装置**：纯黑舞台完整重绘多规模模型学习曲线簇（占安全区 84% 宽、74% 高）：横轴 `Training Tokens D`，纵轴 `Validation Loss`，由上至下依次展开从顶部 `#B87BFF` `393.2K Tiny Model` 到最下方 `#FFD43B` `708M Large Model` 的多条实测曲线；顶部紫线在喂入海量词元后拖出漫长刺眼的 `#E84C5C` 水平死线（标出 `Wasted Compute Plateau`）；舞台先立一根竖直 `#29ABCA` `Equal Tokens D` 切片比较两点，随即将其划掉换成一条斜向 `#FFD43B` `Equal Compute C` 对比线，点明等词元不等算力，引出联合曲面建模。
   - **双语锚点**：微型模型早早走平 · 393.2K Flat Plateau | 等词元非等算力 · Equal D ≠ Equal FLOPs | 呼唤联合损失曲面 · Need Joint Law L(N,D)

63. **`two_limits_of_a_surface`**（Act 6.3 · `prose`）
   - **视觉装置**：左右双区联动构建联合缩放曲面与极限体检台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Rosenfeld 2020 · Kaplan 2020`）：左区以高对比扁平二维俯视等高线展现 `(log N, log D)` 损失地形（零 3D 立方体），右区并排点亮 Rosenfeld 中段方程 `L(N, D) = E + A / Nᵅ + B / Dᵝ`（及 Kaplan 等价形式）；第一拍固定 `N` 将切线一路推向 `D → ∞`，右侧 `B / Dᵝ → 0` 熄灭，留下纯模型容量定律；第二拍固定 `D` 将切线推向 `N → ∞`，右侧 `A / Nᵅ → 0` 熄灭，还原纯数据缩放定律，尾帧框出左下角低 `N` 低 `D` 便宜实验区。
   - **双语锚点**：联合反幂损失曲面 · E + A/Nᵅ + B/Dᵝ | 无限数据验容量项 · D → ∞ Tests N Term | 无限容量验数据项 · N → ∞ Tests D Term

64. **`predict_the_unseen_corner`**（Act 6.4 · `prose`）
   - **视觉装置**：左下角低 `N` 低 `D` 实验区原位平滑切入本幕唯一 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标 `Rosenfeld et al., 2020`，图号不入画），真实呈现拟合区绿点与留出外推检验点；暖纸退回纯黑原位二维平面后，左下角被一道清晰 `#2EC492` 翠绿方框严密界定为 `Cheap Fit Corner (Small N, Small D)`，方框外右上大片高算力空域铺开预测等高虚线，随即一枚枚 `#FFD43B` 亮金留出实测点精准落在线上（绝不挪入拟合集），验证外推可靠度。
   - **双语锚点**：低成本角落拟合 · Cheap Fit Corner | 高算力区留出外推 · Held-Out Extrapolation | 预测实测高度吻合 · Surface Matches Reality

65. **`minimize_along_one_budget`**（Act 6.5 · `prose`）
   - **视觉装置**：锁定上一镜二维 `(log N, log D)` 高对比等高线平面（占安全区 84% 宽、74% 高）：叠加一条斜率为 `-1` 的 `#FFD43B` 亮金等算力预算线 `log N + log D = log(C/6)`，一颗发光金珠沿该直线来回滑动，精准停在与最低可达等高线相切的最优切点 `(N_opt, D_opt)` 处并向下、向左投下两条锐利坐标垂足；随后预算线依次向右上平移三档（`C₁ → C₂ → C₃`），串连起全部切点形成一条耀眼的 `#2EC492` 翠绿 `Compute-Optimal Trajectory`，把预算分配变成直观几何寻切。
   - **双语锚点**：等算力斜率负一线 · IsoFLOP Line (Slope −1) | 切点锁定最低损失 · Tangent Minimum | 串联最优缩放轨迹 · Optimal Trajectory

66. **`kaplan_flips_the_letters`**（Act 6.6 · `number`）
   - **视觉装置**：纯黑双区舞台严防字母混淆（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Kaplan et al., 2020`）：顶部锁死两枚高饱和大字身份铭牌 `#19B5FE` `N = Parameters` 与 `#2EC492` `D = Training Tokens`（绝不交换位置）；左区随总算力滑块 `C` 右移，青柱 `N_opt ∝ C⁰·⁷³` 暴涨冲顶，绿柱 `D_opt ∝ C⁰·²⁷` 缓慢抬升；右区同步演示指数相减 `D_opt / N_opt ∝ C^(0.27 − 0.73) = C⁻⁰·⁴⁶`，画出一路向右下俯冲的比值曲线，并标注 `GPT-3 Era: Giant Dense Models`。
   - **双语锚点**：参数占零点七三次方 · N_opt ∝ C⁰·⁷³ | 词元仅零点二七次方 · D_opt ∝ C⁰·²⁷ | 比值随算力一路缩水 · D/N ∝ C⁻⁰·⁴⁶

67. **`same_compute_different_star`**（Act 6.7 · `question`）
   - **视觉装置**：纯黑主坐标系 `(log Compute C, log Parameters N)` 铺开历史巨星对峙舞台（占安全区 84% 宽、72% 高）：上方沿 `#F25C3B` Kaplan 虚线点亮三颗巨型实心星（特别高亮右侧 `#E84C5C` `Gopher · 280B`）；一道锐利的 `#FFD43B` 亮金竖直等算力线穿过 `Gopher` 向下延伸，线上一枚空心亮青候选星 `Smaller Model + More Tokens` 悬停待定（同步用双箭头标出 `N ↓` 与 `D ↑`，绝不提前泄露损失结果）。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
   - **双语锚点**：既有巨星非最优证明 · Trained Star ≠ Optimal | 同预算线候选小星 · Smaller N, More D | 何种证据证明更优？ · What Proves Better?
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

68. **`chinchilla_matched_budget`**（Act 6.8 · `reveal`）
   - **视觉装置**：金色圆弧收束瞬间，竖直等算力线 `C ≈ 5.76 × 10²³ FLOPs` 下方的空心星璀璨点亮为 `#2EC492` 翠绿实心巨星 `Chinchilla (70B · 1.4T Tokens)`（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Hoffmann et al., 2022 · DeepMind`）！左侧并排对比 `Gopher 280B` 与 `Chinchilla 70B` 在完全相同预算下的实测损失柱，Chinchilla 明显更低胜出；右下角联动除法标尺 `1.4T / 70B ≈ 20 Tokens / Param`，同时右侧展开三块方法预告卡 `① Lower Envelope`、`② IsoFLOPs`、`③ Joint Fit`。
   - **双语锚点**：等算力实测正面胜出 · Chinchilla Beats Gopher | 七百亿参一点四万亿 · 70B & 1.4T (20:1) | 三套独立交叉方法 · 3 Estimation Methods

69. **`envelope_predicts_sixty_seven`**（Act 6.9 · `number`）
   - **视觉装置**：复现 `Hoffmann et al., 2022` 图 2 下包络法双联纯黑舞台（占安全区 86% 宽、74% 高）：左主区叠满数十条不同颜色的真实训练损失曲线（按模型大小色谱着色），一道 `#FFD43B` 亮金竖直算力扫描线从左向右平稳推进，每停一处便锁定所有曲线的最低包络点，并把该胜出曲线的模型大小与色号实时投射到右区 `(log C, log N_opt)` 散点图上；右区线性外推至 `Gopher Budget` 竖线，精准读出 `#2EC492` `67B` 与对称指数 `N ∝ C⁰·⁵⁰, D ∝ C⁰·⁵⁰`。
   - **双语锚点**：方法一下包络扫描 · Method 1: Lower Envelope | 对称半对半指数 · Exponents (0.50, 0.50) | Gopher 预算测六十七 B · Predicts ~67B Params

70. **`equal_flop_sweeps`**（Act 6.10 · `prose`）
   - **视觉装置**：0.4s 切换至 `IsoFLOPs` 阶梯剖面实验台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Hoffmann et al., 2022`）：顶部显示 `9 Fixed FLOP Budgets (6×10¹⁸ → 3×10²¹)` 进度刻度；主区一次聚焦一档同色预算，左侧参数尺 `N` 向右扫描的同时，右侧词元尺 `D` 严格反比例收缩锁死总算力，每次独立训练仅在曲线上落下最终 `#FFFFFF` 描边实心终点（绝不画中途检查点）——左端小模型偏高、右端大模型缺粮偏高，中段自然沉出流畅 U 形谷，九档同色谷底依次叠满舞台。
   - **双语锚点**：方法二等算力剖面 · Method 2: IsoFLOPs | 仅取匹配终点损失 · Terminal Losses Only | 九档预算弯出 U 谷 · 9 Budgets, U-Valleys

71. **`valleys_predict_sixty_three`**（Act 6.11 · `number`）
   - **视觉装置**：沿上一镜九道彩色 U 形谷底，在各谷底邻域精准叠加高亮 `#FFD43B` 二次抛物线拟合弧，自动点亮九枚谷底极小顶点并向右投影到与第 69 镜完全对齐的 `(log C, log N_opt)` 坐标上（占安全区 86% 宽、74% 高）：在 `Gopher Budget` 同一条竖直参照线上，清晰并列两枚读数标签——方法一 `67B (0.50 / 0.50)` 与方法二 `#19B5FE` `63B (0.49 / 0.51)`，直观展示两种截然不同实验路径殊途同归的高度一致性，同时保留全部终点实测点流向下一镜。
   - **双语锚点**：谷底二次抛物线 · Quadratic Valley Fit | 指数零点四九与五一 · Exponents (0.49, 0.51) | 与方法一高度吻合 · 63B Matches 67B

72. **`fit_all_the_endpoints`**（Act 6.12 · `number`）
   - **视觉装置**：保留全部终点实测点铺在 `(log N, log D)` 平面上，叠合高对比联合回归等高曲面（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Hoffmann et al., 2022 · Huber / L-BFGS`）：右侧上下分栏，上栏着色高亮曲面公式 `L = E + A/Nᵅ + B/Dᵝ`，下栏单独框出由 `C = 6ND` 推导出的算力分配指数——方法三报出的 `#F25C3B` `N ∝ C⁰·⁴⁶, D ∝ C⁰·⁵⁴`（预测 `~40B`），并与前两法的 `0.50 / 0.50` 并排亮出醒目裂纹标记 `Tiny Gap → Growing Ratio Drift`，悬念直指第七幕深度复盘。
   - **双语锚点**：方法三联合曲面回归 · Method 3: Joint Surface | 报出零点四六与五四 · Reported (0.46, 0.54) | 微差埋下悬念伏笔 · Subtle Fit Divergence

---

## Act 7 · 二十比一，什么时候算对 · What Twenty to One Buys

> 原录 `[01:07:27–01:17:50]` · 第 73–84 镜。本幕仅在第 79 镜切入 `#F2F1EC` 文献暖纸切面（`Besiroglu et al., 2024 Fig 1–2`，距第 64 镜相隔 15 镜 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

73. **`rebuild_the_kaplan_result`**（Act 7.1 · `prose`）
   - **视觉装置**：纯黑主舞台固定 `(log Compute C, log N_opt)` 坐标系（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Porian, Carmon et al., 2024`）：顶部与底部先挂起两条半透明虚线标杆——陡峭的 `#E84C5C` `Kaplan (0.73)` 与平缓的 `#2EC492` `Chinchilla (0.50)`；随即一组 `#F25C3B` 实心复现点落在 Kaplan 虚线上证实「先成功复现旧结果」，右侧竖排亮起三步待触发的消融开关槽 `Step 1: Last-Layer Cost`、`Step 2: Warmup Length`、`Step 3: Optimizer & Batch`，蓄势演示逐项迁移。
   - **双语锚点**：先复现 Kaplan 趋势 · Reproduce Kaplan First | 逐项消融排查分歧 · Controlled Ablation | 三步拉向 Chinchilla · 3 Steps to Chinchilla

74. **`count_the_output_projection`**（Act 7.2 · `number`）
   - **视觉装置**：0.4s 切出左右双矩阵算力解剖台并联动右上小坐标（占安全区 86% 宽、74% 高）：左侧 `#19B5FE` `Input Embedding Table (V × d)` 中仅点亮单行 `Lookup (Cheap O(1))`；右侧转置同形的 `#FFD43B` `Output Unembedding Matrix (d × V)` 则爆发出扫遍整个词表的密集矩阵乘法脉冲 `Heavy MatMul (O(d·V))`！顶部标明 `Tied Shapes ≠ Equal FLOPs`；当 `Step 1` 开关闭合将输出层 FLOPs 加回算力账本，右上小坐标里的小模型实测点水平右移，拟合线立刻从红线向下迈出第一步变成 `#19B5FE` 蓝线。
   - **双语锚点**：查表与投影开销悬殊 · Lookup vs Full MatMul | 形状对偶算力不等 · Same Shape ≠ Same FLOPs | 补回末层移动斜率 · Step 1 Shifts Slope

75. **`warmup_spends_the_run`**（Act 7.3 · `prose`）
   - **视觉装置**：展开上下双轨学习率预热时间轴对照（占安全区 84% 宽、74% 高）：上轨 `Long Frontier Run` 的 `#2EC492` 预热斜坡仅占总长极窄一截，后方大片平稳收敛区充分训练；下轨 `Short Small-Scale Run` 套用同一固定预热长度，刺眼的 `#E84C5C` 预热斜坡竟吞噬了大半预算，导致短程小模型压根没来得及收敛！当 `Step 2` 开关闭合，下轨预热段按比例大幅缩短，绿色有效收敛段立刻充盈全轨，右上小坐标里的拟合线随之再度向 Chinchilla 平滑下压一大步。
   - **双语锚点**：固定预热吞噬短训 · Fixed Warmup Hurts Small | 按规模缩放预热期 · Scale-Matched Warmup | 大小实验回归可比 · Fair Cross-Scale Runs

76. **`one_batch_does_not_fit_all`**（Act 7.4 · `reveal`）
   - **视觉装置**：迎来消融大揭晓（占安全区 86% 宽、74% 高）：左区对比固定小词元带下的两种切片——上方死守单一 `#E84C5C` 大批量仅切出屈指可数的寥寥几步更新，下方改用适配小规模的 `#2EC492` 细腻小批量瞬间密布数十次有效更新步；右区主坐标同轴完整呈现三连跳终态——`Kaplan Repro` → `① +Last Layer` → `② +Warmup` → `③ +Tuned Batch/Opt`，最终精准叠上 `#FFD43B` `Chinchilla` 绿线！底部亮出金句牌 `Scaling Law Forecasts Your Exact Recipe (Flaws Included)`。
   - **双语锚点**：按规模调批量步数 · Scale-Tuned Batch Size | 三项微调汇成重合 · 3 Tweaks Reach Chinchilla | 缩放定律放大配方 · Forecasts Full Recipe

77. **`simulate_without_training`**（Act 7.5 · `prose`）
   - **视觉装置**：0.4s 切换至纯数学仿真对比台（顶部醒目标牌 `#B87BFF` `0 New GPU Runs · Pure Simulation`，占安全区 84% 宽、72% 高，右下角 `18px` 宋体标 `Pearce & Song, 2024`）：先在宽广算力轴上用 `#2EC492` 虚线生成完美服从 `Chinchilla` 的理想曲线，再用亮金放大镜裁切出最左端极小的 `Kaplan Low-Compute Window`；接着一键切换横轴计数口径 `Total N → Non-Embedding N`，微小非线性在小算力窗内骤然弯曲，重拟合直线瞬间翘起逼近 `0.73`，并用不同线型严密区分「纯模拟证据」与上镜「实训消融」。
   - **双语锚点**：零重训纯数学仿真 · Zero-Training Simulation | 小算力窗放大非线性 · Low-C Window Amplifies | 坐标变换复原分歧 · Coordinate Shift Effect

78. **`test_the_fit_without_new_runs`**（Act 7.6 · `question`）
   - **视觉装置**：纯黑舞台锁定 Chinchilla 方法三内部悬案（占安全区 84% 宽、72% 高）：左侧并列方法一/二 `0.50 / 0.50` 与方法三 `0.46 / 0.54` 及其差值 `+0.08`，右侧绘出随算力不断向上漂离 `20 : 1` 虚线的 `#F25C3B` `D/N ∝ C⁰·⁰⁸` 曲线；曲线收至侧边后，舞台中央立起两座对峙 B 类悬念槽——`Wrong Surface Shape?` 对比 `Underfitted Regression?`，下方挂出两枚打叉封条 `No Raw Logs` 与 `No Fitting Code`，唯留一张微缩论文矢量插图悬停中央。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
   - **双语锚点**：零点零八指数裂痕 · +0.08 Drift in D/N | 公式错还是欠拟合？ · Shape vs Underfit? | 无日志无代码咋验？ · Test From Paper Plots?
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

79. **`recover_points_from_ink`**（Act 7.7 · `reveal`）
   - **视觉装置**：金色圆弧收束瞬间，中央微缩插图原位展开为全片第五张也是最后一张 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标 `Besiroglu et al., 2024 · Epoch AI`，图号不入画），高清晰呈现从 Hoffmann 矢量图反向提取坐标与色标的对照面板！一只锐利准星十字依次锁住图上油墨点，同步读出三元组 `(Compute C, Params N, Color → Loss L)` 并直接投射回纯黑拟合曲面——函数式锁死不动，唯有待解系数槽亮起金光准备重算，底部注明 `Zero New LLM Runs Needed`。
   - **双语锚点**：矢量图油墨反向取点 · Digitized From Paper Ink | 坐标定规模色标定损 · Pos → (C,N), Color → L | 锁死公式重跑回归 · Fixed Form, Fresh Fit

80. **`a_fit_that_stopped_early`**（Act 7.8 · `prose`）
   - **视觉装置**：左右双区对照揭晓大团圆真相（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Besiroglu et al., 2024`）：左区锁住同一批恢复测点与零残差基线，上方 `#E84C5C` `Published Coefficients (Early Stop / Rounded)` 残差柱高耸散乱，下方 `#2EC492` `Epoch AI Refit` 残差柱大幅压平紧贴零线；右区绘出 `D/N` 随算力变化曲线——旧方法三曲线一路飘向 `~70`，而新重拟合亮金曲线稳稳落回 `#FFD43B` `~20 Tokens/Param` 穿过 Chinchilla 实星，三法终于合一（同时标明 `Not a Rigid Universal Constant`）。
   - **双语锚点**：重拟合残差骤降 · Much Lower Residuals | 排查提前停机与舍入 · Early Stop & Rounding | 方法三回归二十比一 · Method 3 Rejoins ~20:1

81. **`who_pays_for_inference`**（Act 7.9 · `prose`）
   - **视觉装置**：纯黑舞台构建训练与推理总账本交叉图（占安全区 84% 宽、72% 高）：横轴为上线后不断累加的 `Cumulative Inference Requests`（不标虚构具体次数），纵轴为 `Total Compute Cost`；两条直线清晰交锋——`#E84C5C` `Chinchilla-Optimal Larger Model` 起点（单次训练成本）较低但斜率陡峭（每次推理贵），`#2EC492` `Overtrained Smaller Model` 起点略高（多花前置训练算力）但斜率平缓（单次推理便宜）；在符号交点 `R*` 右侧，绿线大幅省下海量总算力，右侧亮牌点题 `Overtraining = Serving Optimum`。
   - **双语锚点**：单次训练与重复推理 · One-Time Train vs Serving | 较小超训模型更省 · Overtrained Small Wins | 超训即推理经济甜点 · Overtraining Is Optimal

82. **`three_spoken_two_counted`**（Act 7.10 · `number`）
   - **视觉装置**：纯黑舞台铺设历史演进对数数轴 `Tokens per Parameter (D / N)`（占安全区 86% 宽、72% 高）：左端清晰并列 `GPT-3 (2020)` 的精确公开算式 `300B / 175B ≈ 1.71`（旁注 `Slide ~2 · Spoken ~3`，不把口述约数画成额外实测点）；中段钉死 `Chinchilla (2022)` 里程碑 `1.4T / 70B ≈ 20`；右端拉出蓬勃向右延伸的亮金箭头 `Modern Serving Era: Heavy Overtraining + Sparse MoE`，以直观时间流突出「方向比魔数更重要」。
   - **双语锚点**：GPT-3 严重训练不足 · GPT-3 (~1.7 / ~2) | Chinchilla 二十里程碑 · Chinchilla (~20:1) | 现代超训与稀疏 MoE · Overtraining & Sparse MoE

83. **`isoflops_beyond_chinchilla`**（Act 7.11 · `prose`）
   - **视觉装置**：保留发光的同色等算力预算切线，左右双联展台展示 `IsoFLOPs` 跨领域常青蓝图（占安全区 86% 宽、74% 高）：左屏对接 `Diffusion Language Models`（右下角 `18px` 宋体标 `Gulrajani & Hashimoto, 2023`），固定 FLOPs 扫描模型与扩散步数剖面；右屏对接 `MoE Optimal Sparsity`（右下角 `18px` 宋体标 `Abnar et al., 2025`），各自独立纵轴单位绝不混拼，两屏谷底同步点亮 `#FFD43B` 最优选中点，顶部收束金句 `IsoFLOPs: Always a Good Default`。
   - **双语锚点**：等算力跨领域常青 · Enduring IsoFLOPs Tool | 扩散语言模型实测 · Diffusion LMs (2023) | MoE 稀疏度等算力 · MoE Sparsity (2025)

84. **`closing_end`**（Act 7.12 · `prose`）
   - **视觉装置**：首尾呼应回到第 1 镜的 `10,000 B200 · 30-Day` 月历与三联课程脉络条（占安全区 84% 宽、74% 高）：这次月历最左端已整洁排满小规模数据定律、架构扫描与 IsoFLOPs 试点，向右稳稳锁定那枚充满底气的 `#FFD43B` 空心大训练目标环（绝不标为已训练）；底部三根高亮支柱收束全讲 `Data Laws` · `Model Sweeps` · `IsoFLOPs Fitting`，顶栏脉络条的亮金焦点平滑右移点亮下一棒 `#19B5FE` `L10 Inference (Percy)` 与随后的 `#B87BFF` `L11 Scaling Laws II (μP & Optimizers)`；尾音结束后平稳定格 `120f`，配乐渐弱自然收黑。
   - **双语锚点**：重返万卡月度预算 · Back to 10,000 B200s | 证据驱动大训决策 · Evidence-Driven Scale | 预告推理与进阶缩放 · Next: L10 Inference → L11 μP
