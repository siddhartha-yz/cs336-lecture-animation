# 分镜 · Stanford CS229 L06（朴素贝叶斯多项事件模型与支持向量机：间隔、最优间隔分类器与拉格朗日对偶 · Refined 3B1B Cinema v3）

> **体量与风格**：6 幕 · 60 镜 · 60 fps · 目标成片约 34 分钟（`standard` 28–42 min）· 中文教授原声 `gemini:Algieba`（Vertex `gemini-3.8-flash-tts` + 规范化 `speechMetadata.style`，约 300–350 字/分钟自然语速）+ 解耦外挂双语字幕（`subtitle_mode: "external"`，`--no-subtitles` 无硬字幕母片）+ 克制中英/数学双语锚点（`on_screen_terms: "bilingual"`）。100% 忠实于 Stanford CS229 Autumn 2018 Lecture 6 原录（`01:20:57`，`lDwow4aOrtg`）与 `main_notes.pdf` §4.2.1–§4.2.2、Ch. 6.1–6.5。
>
> **Refined 3B1B Cinema v3 视觉宪章（12 条 Hard Bans 零容忍 + 饱满 3D 数学舞台）**：
> - **纯黑丝绒画布 + 55%–70% 呼吸负空间**：除 3 处间距远超 5 分钟的 `#F2F1EC` 学术文献暖纸切面（仅限镜 `#05`、`#27`、`#49`，相邻间距 22 镜 ≈ 12 分钟与 22 镜 ≈ 12 分钟）外，全程严守 `#000000` 纯黑底色；**严禁**左上角 PPT 顶栏标题、严禁 `ACT`/`FIG`/`Stage` 药丸角标、严禁顶部闪烁横幅、严禁 `g.glass()` 仪表盘卡片、严禁灰线占位框、严禁画面/口播出现 `"Act N"` 或 `"Next:"` 报幕路标。
> - **统一语义色板（16+1 锁死 `palette.ts`）**：青 `P.cyan`（输入特征 $x$、正类样本 `+1`、正常邮件 $y=0$ 与原变量 $w$）、金 `P.gold`（分隔超平面 $w^T x + b = 0$、法向量 $w$、支持向量金光、鞍点 $(w^*, \alpha^*)$ 与 3 秒提问倒计时圆弧）、绿 `P.green`（拉普拉斯平滑保底、宽间隔安全绿线、凸二次规划碗底与强对偶闭环）、珊瑚 `P.coral`（零概率崩溃 $0/0$、垃圾邮件 $y=1$、负类样本 `-1`、窄间隔红线、非凸约束与越界 $+\infty$ 惩罚墙）、紫 `P.purple`（拉格朗日乘子 $\alpha, \beta$、对偶函数 $\theta_D(\alpha, \beta)$、多项事件分布与高维特征映射 $\phi(x)$）。
> - **四大 3D 数学核心装置（`src/cinema3d.ts`）**：(1) 镜 `#19` 的三维高维特征抬升舞台 $\phi(x) = [x_1, x_2, x_1^2, x_2^2, x_1 x_2]^T$（二维椭圆在三维/高维展开为平直分隔超平面）；(2) 镜 `#23`/`#31`/`#32`/`#35`/`#38`/`#56` 的三维 SVM 最大间隔超平面与发光安全走廊舞台（法向量 $w/\|w\|$、垂足线段 $AB = \gamma^{(i)}$、护栏外推直至紧压发光支持向量）；(3) 镜 `#36`/`#39` 的三维非凸空心单位球面 $\|w\|=1$ 对比光滑凸二次抛物面大碗 $\frac{1}{2}\|w\|^2$ 与线性可行半空间墙；(4) 镜 `#48`/`#52` 的三维拉格朗日鞍面极小极大博弈舞台 $\mathcal{L}(w, \alpha)$（原问题上包络 $p^*$ 与对偶凹下包络 $d^*$ 在 KKT 条件下于金色鞍点 $(w^*, \alpha^*)$ 零间隙咬合）。
> - **统一 `g.tex` 与安全净空铁律**：每条连续数学公式**必须**合并为单个 `g.tex()` 并用 `\textcolor{...}` 分色联动，严禁横向拆散硬拼、严禁 `g.tex()` 内嵌汉字、严禁给 `write:` 设非零底值；同位公式切换须严格相位互斥（旧式 `a=0` 后新式再入）；所有元素与标注留白严守 `x ∈ [40, 1880]`、`y ≤ 890`，`y = 890..1080` 绝对留空给外挂字幕；仅 3 个提问镜（`#15`、`#29`、`#54`）在口播结束后定格并挂载 `180f / 3.0s` `#FFD43B` 倒计时圆弧于 `(960, 843)`。

---

## 第一部分 · 零概率灾难、拉普拉斯平滑与多项事件模型入门（镜 01–10）

> 原录 `[00:00:03–00:29:25]` · `main_notes.txt` §4.2.1–§4.2.2 pp. 45–48。镜 `#05` 为全片第 1 处 `#F2F1EC` 暖纸切面（`Ma & Ng, CS229 Notes §4.2.1`）。无提问镜。

1. **`l06_01_lecture_roadmap`**（`prose`）
   - **视觉舞台**：纯黑丝绒画布由左至右依次点亮三枚轻呼吸几何剪影：拉普拉斯平滑抬升的微缩词频柱群（绿青）、三维最大间隔超平面与发光安全走廊（金青珊瑚）、三维拉格朗日鞍面与金色鞍点（紫青金），由柔和 `g.bezier` 光丝串联，顶部零标题栏、零药丸角标。
   - **双语锚点**：拉普拉斯平滑与多项事件 · Laplace & Multinomial | 最优间隔分类器 · Optimal Margin | 拉格朗日对偶 · Lagrange Duality

2. **`l06_02_bernoulli_nb_recap`**（`prose`）
   - **视觉舞台**：左侧展示 10,000 词微缩稀疏二值词向量条（真实词条如 `a`、`buy`、`free`、`offer` 对应高亮 `1` 槽位，其余暗淡 `0`）；右侧单个 `g.tex` 优雅书写 `p(\textcolor{cyan}{x} \mid y) = \prod_{j=1}^{10000} p(\textcolor{cyan}{x_j} \mid y)` 与三组参数 `\phi_y,\; \phi_{j|y=0},\; \phi_{j|y=1}`，下方柔和流带汇入贝叶斯后验分式。
   - **双语锚点**：二值指示向量 · Binary Feature Vector | 条件独立分解 · Conditional Independence | 贝叶斯后验 · Bayes Posterior

3. **`l06_03_unseen_word_zero_over_zero`**（`reveal`）
   - **视觉舞台**：一封真实短邮件高亮新词 `NIPS`（标注词典索引 `6,017`，副注新版笔记 `NeurIPS · 35,000`）；中区连乘流带里前几千个非零概率因子发出柔和青绿微光，唯独第 `6,017` 槽位亮起珊瑚警示 `0`；光束穿过零因子瞬间全线熄灭，右侧单个 `g.tex` 清晰定格 `p(y=1 \mid x) = \frac{\textcolor{coral}{0}}{\textcolor{coral}{0} + \textcolor{coral}{0}}`。
   - **双语锚点**：未见词典项 · Unseen Word (#6,017) | 连乘归零 · Product Collapse | 除以零崩溃 · 0 / (0 + 0) Failure

4. **`l06_04_stanford_football_laplace`**（`number`）
   - **视觉舞台**：左侧四枚简洁赛果刻度条依次点亮珊瑚色败绩（`Wake Forest`、`Oregon State`、`Arizona`、`Caltech`，统计 `0` 胜 `4` 负），MLE 指针冷硬跌至 `0 / 4 = 0`；随即左右各浮现一枚柔和绿光“假想观测 `+1`”珠子落入计数槽，分子分母同步跳变为 `(0+1) / (4+2) = 1/6`；右上微缩一条 `[0, 1]` 均匀先验水平绿带致敬拉普拉斯日出问题（`10,000` 次观测）。
   - **双语锚点**：四连败统计 · 0 Wins, 4 Losses | 假想伪计数 · +1 / +2 Pseudocount | 平滑胜率 · 1/6 ≈ 0.167

5. **`l06_05_laplace_general_and_nb`**（`reveal` · **暖纸切面 #1**）
   - **视觉舞台**：平滑切入 `#F2F1EC` 暖纸文献切面（`1px #C8C6BE` 细框，宽 84%，底止 `y=860`，右下角署 `Ma & Ng, CS229 Notes §4.2.1`）：上半居中排版一般 $k$ 取值拉普拉斯平滑 `\phi_j = \frac{1 + \sum_{i=1}^{m}\mathbf{1}\{z^{(i)}=j\}}{k + m}` 与守恒校验 `\sum_{j=1}^{k}\phi_j = 1`；下半并列排版二值朴素贝叶斯平滑式 `\phi_{j|y=1}` 与 `\phi_{j|y=0}`（分子 `+1`、分母 `+2`），并以亮绿细勾标示恒大于 `0`。
   - **双语锚点**：一般平滑公式 · k-Way Laplace | 概率归一 · Sums to 1 | 二值平滑 · +1 / +2 Estimator

6. **`l06_06_discretizing_continuous_features`**（`prose`）
   - **视觉舞台**：回归纯黑底，横轴呈现连续房屋面积实数轴（`0` 到 `1,600 sq ft`），上方光滑连续曲线被三道发光金色竖切线切分为四只 `g.gradRect` 分箱柱（`<400`、`400–800`、`800–1200`、`>1200`），一枚标记 `890 sq ft` 的光点稳稳落入第 `3` 桶；右侧微缩动画展示工程默认从 `4` 桶平滑细分为 `10` 桶的多项分布柱群。
   - **双语锚点**：连续特征分箱 · Discretization | 四桶切分 · 4 Buckets (890 → #3) | 工程经验 · 10-Bucket Rule

7. **`l06_07_bernoulli_loses_word_counts`**（`prose`）
   - **视觉舞台**：上方展示真实垃圾邮件 `"Drugs, buy drugs now"`，四枚词元各自发出流光线射向下方 10,000 维稀疏二值向量槽（标出 `a: 1`、`aardvark: 2`、`buy: 800`、`drugs: 1,600`、`now: 6,200`）；第一枚 `drugs` 点亮 `1,600` 槽为 `1`，第二枚 `drugs` 飞抵同一槽位却被珊瑚色上限挡板弹回消散，直观呈现词频丢失与变长信息被抹平。
   - **双语锚点**：重复强词 · "drugs" Appears Twice | 二值封顶 · Binary Cap at 1 | 词频流失 · Count Information Lost

8. **`l06_08_multinomial_event_representation`**（`reveal`）
   - **视觉舞台**：旧的 10,000 维稀疏长条柔和淡出，`"Drugs, buy drugs now"` 直接映射为四枚发光紫金索引方块 `[1600, 800, 1600, 6200]`（长度 `n_i = 4`，两枚 `1600` 并排闪耀）；下方两行微缩真实长度对照（5 词短信 vs 1,000 词长信随 `n_i` 自由伸缩），右侧单次 `g.tex` 写明 `x_j \in \{1, \dots, |V|\}`。
   - **双语锚点**：变长索引序列 · Variable-Length Sequence | 保留词频 · Preserves Word Counts | 多项事件模型 · Multinomial Event Model

9. **`l06_09_cosmetically_same_different_meaning`**（`prose`）
   - **视觉舞台**：上下双路生成过程同屏对比（无卡片框）：上路多元伯努利沿 `1..10,000` 词典逐词抛一枚双面硬币（`0/1`）；下路多项事件模型先定标签 `y`，再在 `1..n_i` 每个词位连掷一枚发光紫色多面骰子（`|V|` 面）；右侧居中单个 `g.tex` 保留 `p(y)\prod_{j=1}^{n_i} p(x_j \mid y)`，用相位互斥高亮标明连乘上限与分布内涵已全然不同。
   - **双语锚点**：逐词抛币 · 10,000 Bernoulli Coins | 逐位掷骰 · n_i Multinomial Rolls | 外同内异 · Same Form, New Meaning

10. **`l06_10_position_invariance_and_params`**（`prose`）
    - **视觉舞台**：四个词位槽 `x_1, x_2, x_3, x_4` 排成一列，上方悬停同一枚发光紫色参数徽章 `\phi_{k|y=0} = p(x_j = k \mid y=0)`，四条对称 `g.bezier` 光丝自同一参数同时连向第 1、2、3、4 词位，展示无论出现在句首还是句中，`drugs` 的条件概率完全共享，左侧公式中故意以微光圈出不含位置下标 `j`。
    - **双语锚点**：位置无关假设 · Position Invariance | 共享词分布 · Shared φ(k|y) | 不含位置下标 · Independent of j

---

## 第二部分 · 多项事件模型 MLE、工程方法论与迈向支持向量机（镜 11–20）

> 原录 `[00:29:26–00:54:14]` · `main_notes.txt` §4.2.2 p. 48 & Ch. 6 p. 60。镜 `#15` 为全片第 1 个提问镜（`(960, 843)` 留空给 `3.0s` 倒计时圆弧）；镜 `#19` 启动 `cinema3d.ts` 核心 3D 舞台 #1（高维特征抬升）。

11. **`l06_11_multinomial_joint_likelihood`**（`prose`）
    - **视觉舞台**：左侧三封长短不一的真实邮件序列（`n_1=4`, `n_2=12`, `n_3=7`）逐词点亮流带汇入右侧单个 `g.tex` 联合似然 `\mathcal{L}(\phi_y,\phi_{k|y=0},\phi_{k|y=1}) = \prod_{i=1}^m \left(\prod_{j=1}^{n_i} p(x_j^{(i)} \mid y^{(i)})\right) p(y^{(i)})`，随后对数波纹扫过将连乘平滑展开为可加和结构，展现无需迭代即可闭式求导。
    - **双语锚点**：变长文档集合 · Variable Lengths n_i | 联合似然 · Joint Likelihood | 闭式求解 · Closed-Form MLE

12. **`l06_12_multinomial_mle_meaning`**（`reveal`）
    - **视觉舞台**：上方单个 `g.tex` 分色书写 `\phi_{k|y=0} = \frac{\sum_{i=1}^m \mathbf{1}\{y^{(i)}=0\}\sum_{j=1}^{n_i}\mathbf{1}\{x_j^{(i)}=k\}}{\sum_{i=1}^m \mathbf{1}\{y^{(i)}=0\} n_i}`；下方同步亮出课堂真实数值比例尺：全部正常邮件总词池 `100,000` 个词元（青色渐变长带），其中 `200` 次 `drugs` 亮起金色计数块，直接导出 `200 / 100,000 = 0.002`；右下角微缩指示函数开关 `\mathbf{1}\{2=1+1\}=1`、`\mathbf{1}\{3=5\}=0`。
    - **双语锚点**：词元总频次 · 200 / 100,000 | 正常邮件总词数 · Total Tokens (y = 0) | 指示开关 · Indicator 1{·}

13. **`l06_13_multinomial_vs_bernoulli_contrast`**（`prose`）
    - **视觉舞台**：左右双区纯黑直观对照（无卡片框）：左区多元伯努利计数条以“封”为单位（`1` 次与 `5` 次同记为 `1` 封，概率只乘一次）；右区多项事件模型计数条以“词”为单位（出现 `2` 次乘以 `\phi^2`，出现 `5` 次乘以 `\phi^5`），两封含高频关键词的测试邮件在右区迅速拉开鲜明对数似然比。
    - **双语锚点**：按文档计数 · Per-Document Count | 按词元计数 · Per-Token Count | 词频倍率放大 · Frequency Weighting

14. **`l06_14_oov_and_unk_token`**（`prose`）
    - **视觉舞台**：词流中飘来一枚词典外的生僻词元，画面分叉出两条清晰路径流带：上支路将其平滑淡出直接忽略丢弃；下支路将其精准导向词典末尾第 `10,001` 个紫色发光特殊槽位 `UNK`，与高频前 `10,000` 词共同纳入统一计数与平滑。
    - **双语锚点**：未登录词 · Out-of-Vocabulary | 忽略丢弃 · Ignore Token | 未知词元映射 · Map to UNK

15. **`l06_15_multinomial_laplace_question`**（`question` · **提问镜 #1**）
    - **视觉舞台**：纯黑中央单个 `g.tex` 悬停待填分式 `\phi_{k|y=0} = \frac{\textcolor{green}{1} + \sum_{i=1}^m \sum_{j=1}^{n_i} \mathbf{1}\{x_j^{(i)}=k \wedge y^{(i)}=0\}}{\textcolor{gold}{\square} + \sum_{i=1}^m \mathbf{1}\{y^{(i)}=0\} n_i}`，右侧轻呼吸标示 `|V| = 10,000` 与词索引 `k \in \{1,\dots,10000\}`，分母金色方框轻轻搏动待填。主体止于 `y=775`，为 `(960, 843)` 预留净空；口播结束后定格并挂载 `180f / 3.0s` `#FFD43B` 倒计时圆弧。
    - **双语锚点**：词表规模 · Vocabulary |V| = 10,000 | 分母补项 · Denominator Term | 思考时间 · Pause & Think

16. **`l06_16_multinomial_laplace_answer`**（`reveal`）
    - **视觉舞台**：金色方框内先闪过一道划去珊瑚斜线的误答 `2` 与 `k`（符号撞车警示），随即精准落入耀眼绿金 `\textcolor{green}{|V|}`（并在下方展开 `|V| = 10,000`）；左侧 10,000 条微缩词概率条同时上移 `+1` 并求和动画演示 `\sum_{k=1}^{|V|}\phi_{k|y=0} = \frac{10000 + N_0}{10000 + N_0} = 1.00`。
    - **双语锚点**：加上词表规模 · Add |V| = 10,000 | 避免符号撞车 · Index k ≠ Count |V| | 严格归一 · Sums to 1

17. **`l06_17_quick_and_dirty_engineering`**（`prose`）
    - **视觉舞台**：上下两条极简时间轴流带（无仪表盘卡片）：上轨展示反面教材——一次性写满 `10,000` 行代码到终点才编译报错红闪；下轨展示正确闭环——极速落地朴素贝叶斯基线 → 抽检错分样本漏斗 → 数据驱动决定优先攻克哪条支线（真实文本标签：`M0RTGAGE` 拼写变形、伪造邮件头、恶意外链，均标 `3–6 mo` 研发代价）。
    - **双语锚点**：快速朴素基线 · Quick Baseline | 误差分析驱动 · Error Analysis | 优先级排序 · Focus Where Errors Live

18. **`l06_18_word_embeddings_and_nonlinear_need`**（`prose`）
    - **视觉舞台**：左侧三组离散词标（`one / two`、`mother / father`、`London / Tokyo`）先被虚线墙隔绝互不相连，随后在微缩嵌入云中轻轻拉近聚拢；右侧自然过渡至二维 `(x_1, x_2)` 特征平面：内环青色正样本被外环珊瑚负样本团团围住，一条试探直线左右旋转却始终切不开环形边界。
    - **双语锚点**：词义孤立 · Independent Words | 词嵌入视角 · Word Embeddings | 非线性边界 · Nonlinear Boundary

19. **`l06_19_high_dim_lift_motivation`**（`reveal` · **`cinema3d.ts` 核心 3D 舞台 #1 · 高维特征抬升**）
    - **视觉舞台**：`cinema3d.ts` 炫酷几何抬升动画：二维平面上内环青点与外环珊瑚点连同椭圆边界，沿垂直高维轴 `z = x_1^2 + x_2^2` 丝滑抛起形成三维抛物碗，外环珊瑚点被高高托起，一张耀眼金色平直超平面从容水平切过，将两类点完美劈开！上方单次 `g.tex` 书写 `\phi(x) = [x_1, x_2, x_1^2, x_2^2, x_1 x_2, \dots]^T`，右侧浮现手工挑特征难题 `\sqrt{x_1}`、`x_1 x_2^{2/3}`。
    - **双语锚点**：高维特征映射 · Feature Map φ(x) | 弯曲变平直 · Curved to Linear | 手工选特征之痛 · Manual Feature Pain

20. **`l06_20_svm_roadmap_and_turnkey`**（`prose`）
    - **视觉舞台**：纯黑底横向三座轻呼吸几何拱门依次点亮：第一座「最优间隔分类器 · 线性可分」（亮金高亮，本讲主攻）、第二座「核技巧 · $\mathbb{R}^{100000} \to \mathbb{R}^\infty$」（紫光半亮，下讲预告）、第三座「软间隔与不可分情形」（青紫半亮，下讲预告）；左下角简洁标示 SVM “开箱即用 · 无需微调 $\alpha$” 特质。
    - **双语锚点**：开箱即用 · Turnkey Classifier | 最优间隔基石 · Optimal Margin | 通往无穷维 · Toward Kernels (ℝ^∞)

---

## 第三部分 · 间隔直觉、SVM 符号与函数间隔的缩放陷阱（镜 21–30）

> 原录 `[00:54:14–01:11:24]` · `main_notes.txt` §6.1–§6.3 pp. 60–63。镜 `#23` 启动 `cinema3d.ts` 核心 3D 舞台 #2（3D 超平面安全走廊）；镜 `#27` 为全片第 2 处 `#F2F1EC` 暖纸切面（间距 22 镜 ≈ 12 分钟，`Ma & Ng, CS229 Notes §6.2–§6.3`）；镜 `#29` 为全片第 2 个提问镜（`(960, 843)` 留空）。

21. **`l06_21_logistic_confidence_intuition`**（`prose`）
    - **视觉舞台**：中央坐标轴绘出晶莹绿光 Sigmoid 曲线 `g(\theta^T x)`，标注阈值 `(0, 0.5)`；一枚青色正样本沿右翼滑向 `\theta^T x^{(i)} \gg 0`，高度紧贴 `1.00` 散发笃定光晕；一枚珊瑚负样本沿左翼滑向 `\theta^T x^{(i)} \ll 0`，高度紧贴 `0.00`；上方单个 `g.tex` 分色书写 `y^{(i)}=1 \Rightarrow \theta^T x^{(i)} \gg 0,\quad y^{(i)}=0 \Rightarrow \theta^T x^{(i)} \ll 0`。
    - **双语锚点**：预测置信度 · Prediction Confidence | 远大于零 · θᵀx ≫ 0 | 远小于零 · θᵀx ≪ 0

22. **`l06_22_green_vs_red_boundary`**（`reveal`）
    - **视觉舞台**：二维线性可分平面上散落青色叉号（正类）与珊瑚圆圈（负类），精确标出官方笔记三点 `A`（远离边界）、`B`（居中）、`C`（紧贴边缘）；先画一条擦过点 `C` 的珊瑚红线（轻微抖动即令 `C` 变色翻盘），再优雅淡入居中稳健的亮绿决策线，两侧展开柔和绿色等距缝隙，点明“零误差不够，还要物理距离最大”。
    - **双语锚点**：脆弱红线 · Narrow Red Boundary | 宽阔绿线 · Wide Green Margin | 三点对照 · Points A, B, C

23. **`l06_23_svm_3d_hyperplane_stage`**（`prose` · **`cinema3d.ts` 核心 3D 舞台 #2 · SVM 超平面安全走廊**）
    - **视觉舞台**：`cinema3d.ts` 缓慢环绕三维特征空间：正类青色点云与负类珊瑚点云分居两团，一张半透明发光金色决策超平面稳稳切入空谷，随即向正负两侧平行推出两张浅色半透明护栏平面，撑开一条晶莹透亮的三维“间隔街道”，动态演示街道不断加宽直至碰触最近样本。
    - **双语锚点**：三维分隔超平面 · 3D Separating Hyperplane | 物理安全走廊 · Margin Street | 最大化间距 · Maximize Gap

24. **`l06_24_svm_label_switch_minus_plus_one`**（`prose`）
    - **视觉舞台**：左区标签牌由 `{0, 1}` 平滑交叉渐变为 `\{-1, +1\}`（珊瑚 `-1` 与青色 `+1`）；右区坐标轴上平滑 Sigmoid 曲线优雅收紧并向下延展为对称硬阈值阶跃函数 `g(z)`（`z \ge 0` 稳落 `+1`，`z < 0` 稳落 `-1`），上方单次 `g.tex` 清晰呈现 `y \in \{-1, +1\},\; g(z) \in \{-1, +1\}`。
    - **双语锚点**：对称标签 · y ∈ {−1, +1} | 硬切换阶跃 · Hard Sign Step | 直接判别 · Direct Classification

25. **`l06_25_separating_w_and_b`**（`prose`）
    - **视觉舞台**：上方旧参数向量 `[\theta_0, \theta_1, \dots, \theta_n]^T` 与人工特征 `[1, x_1, \dots, x_n]^T` 在光滑拆分动画中解耦：首位 `x_0=1` 优雅淡去，`\theta_0` 化作金色独立标量 `b`，其余分量收束为青金向量 `w = [\theta_1, \dots, \theta_n]^T \in \mathbb{R}^n$；下方单个 `g.tex` 定格 `h_{w,b}(x) = g(\textcolor{gold}{w}^T \textcolor{cyan}{x} + \textcolor{gold}{b})`。
    - **双语锚点**：剥离截距 · Separate Intercept b | 法向权重 · Weight Vector w | 标准假设 · h(x) = g(wᵀx + b)

26. **`l06_26_sign_multiplication_unifies`**（`reveal`）
    - **视觉舞台**：左右两条分支流带（左：`y^{(i)}=+1` 配 `w^T x^{(i)}+b \gg 0`；右：`y^{(i)}=-1` 配 `w^T x^{(i)}+b \ll 0`）通过 `g.zoomRibbon` 向中央汇聚碰撞，负负得正、正正得正闪现亮绿火花，合并为一条晶莹单式 `\textcolor{gold}{y^{(i)}(w^T x^{(i)} + b)} \gg 0`，下方以绿灯标明 `> 0 \iff h_{w,b}(x^{(i)}) = y^{(i)}`。
    - **双语锚点**：同号相乘 · Sign Unification | 分对充要条件 · Positive Means Correct | 置信度合体 · Single Product

27. **`l06_27_functional_margin_definition`**（`reveal` · **暖纸切面 #2**）
    - **视觉舞台**：平滑切入 `#F2F1EC` 暖纸文献切面（`1px #C8C6BE` 细框，宽 84%，底止 `y=860`，右下角署 `Ma & Ng, CS229 Notes §6.2–§6.3`）：居中精致排版 SVM 符号约定与单样本函数间隔 `\hat{\gamma}^{(i)} = y^{(i)}(w^T x^{(i)} + b)`，下方并列排版训练集最坏情况函数间隔 `\hat{\gamma} = \min_{i=1,\dots,m} \hat{\gamma}^{(i)}`。
    - **双语锚点**：单样本函数间隔 · Functional Margin γ̂^(i) | 训练集函数间隔 · Worst-Case γ̂ | 标准定义 · Formal Definition

28. **`l06_28_worst_case_bottleneck_visual`**（`prose`）
    - **视觉舞台**：回归纯黑底，横排 8 根 `g.gradRect` 渐变竖条分别代表 8 个样本的 `\hat{\gamma}^{(i)}`（高低错落）；一条金色水平警戒线自下而上缓慢扫描，触及最矮那根瓶颈柱时立刻停驻并压暗其余 7 根至 `0.20`，点亮该短板样本在右侧散点图中的对应位置，直观诠释 `min_i` 木桶底线。
    - **双语锚点**：最坏情况视角 · Worst-Case Bottleneck | 最小短板 · min_i γ̂^(i) | 托高安全底线 · Lift the Floor

29. **`l06_29_functional_margin_cheat_question`**（`question` · **提问镜 #2**）
    - **视觉舞台**：左区展示超平面 `w^T x + b = 0` 在平面上纹丝不动，所有样本颜色预测零变化；右区金色滑块把 `(w, b)` 平滑放大为 `(2w, 2b)` 再到 `(10w, 10b)`，函数间隔 `\hat{\gamma}` 的数值柱却像气球般虚胖膨胀 2 倍、10 倍并闪起珊瑚警示环。主体止于 `y=775`，为 `(960, 843)` 预留净空；口播结束后定格并挂载 `180f / 3.0s` `#FFD43B` 倒计时圆弧。
    - **双语锚点**：缩放作弊 · Scaling Cheat (2w, 2b) | 边界不动 · Same Hyperplane | 思考时间 · Pause & Think

30. **`l06_30_scaling_invariance_and_norm_clue`**（`reveal`）
    - **视觉舞台**：膨胀中的法向量 `2w`、`10w` 与缩小的 `w/17` 被一道青绿半径为 `1` 的单位圆环柔和拉回，齐刷刷精准落回单位圆周上形成 `w / \|w\|`；上方单个 `g.tex` 亮起归一化操作 `(w, b) \mapsto \left(\frac{w}{\|w\|},\; \frac{b}{\|w\|}\right)` 与 `\|w\|_2 = 1`，引出真实几何距离。
    - **双语锚点**：缩放等价 · Scale Equivalence | 单位长度归一 · Normalize ‖w‖ = 1 | 封死作弊 · Prevent Inflation

---

## 第四部分 · 几何间隔推导与最优间隔分类器的凸化变形（镜 31–40）

> 原录 `[01:11:24–01:20:48]` · `main_notes.txt` §6.3–§6.4 pp. 63–66。镜 `#31`/`#32`/`#35`/`#38` 深入展开 `cinema3d.ts` 3D 垂足证明与最大间隔街道；镜 `#36`/`#39` 启用 `cinema3d.ts` 核心 3D 舞台 #3（非凸单位球面 vs 凸二次抛物面碗）。无暖纸切面、无提问镜。

31. **`l06_31_normal_vector_orthogonality`**（`prose` · **`cinema3d.ts` 3D 舞台**）
    - **视觉舞台**：`cinema3d.ts` 三维斜视角呈现金色超平面 `w^T x + b = 0`，面上取两枚青色发光点 `x_a, x_b` 并连出面内差向量 `x_a - x_b`；一根耀眼金色向量 `w` 从平面正中拔地而起，直角方格清脆点亮 `90^\circ`，上方单次 `g.tex` 推演 `w^T(x_a - x_b) = 0`，随即在 `w` 上截出亮绿单位法向量 `\frac{w}{\|w\|}`。
    - **双语锚点**：面内向量 · In-Plane Vector x_a − x_b | 严格正交 · 90° Orthogonal | 单位法向量 · Unit Normal w / ‖w‖

32. **`l06_32_drop_perpendicular_proof`**（`reveal` · **`cinema3d.ts` 3D 垂足证明**）
    - **视觉舞台**：左区三维/清晰正交投影几何图：正类样本 `A = x^{(i)}` 沿单位法向量反方向平滑引出垂直虚线精准击中超平面垂足 `B`（直角符号清脆显现，线段长度标为亮绿 `\gamma^{(i)}`）；右区单个 `g.tex` `aligned` 逐行丝滑推演 `B = x^{(i)} - \gamma^{(i)}\frac{w}{\|w\|}` → `w^T\left(x^{(i)} - \gamma^{(i)}\frac{w}{\|w\|}\right) + b = 0` → `\gamma^{(i)} = \frac{w^T x^{(i)} + b}{\|w\|}`。
    - **双语锚点**：垂足坐标 · Foot Point B | 代入面方程 · Substitute into wᵀx + b = 0 | 欧氏距离 · Euclidean Distance γ^(i)

33. **`l06_33_signed_geometric_margin`**（`reveal`）
    - **视觉舞台**：上方居中单个 `g.tex` 璀璨写出 `\gamma^{(i)} = y^{(i)}\left(\left(\frac{w}{\|w\|}\right)^T x^{(i)} + \frac{b}{\|w\|}\right) = \frac{\hat{\gamma}^{(i)}}{\|w\|}`；下方双路验证动画：左侧显示 `\|w\| = 1 \implies \gamma^{(i)} = \hat{\gamma}^{(i)}`；右侧演示 `(w, b) \mapsto (2w, 2b)` 时分子分母同现金色因子 `2` 并在一道干净斜线中完美约消，物理垂线长度纹丝不动。
    - **双语锚点**：带符号几何间隔 · Signed Geometric Margin | 单位范数等价 · ‖w‖ = 1 ⇒ γ = γ̂ | 缩放不变性 · Scale Invariant

34. **`l06_34_dataset_geometric_margin`**（`prose`）
    - **视觉舞台**：二维清晰点云上为全部样本垂下微光垂线，高亮最短的那条绿金垂线标作 `\gamma = \min_{i=1,\dots,m}\gamma^{(i)}`；底部极简双徽章区分 `\hat{\gamma}`（函数间隔，受尺度影响）与 `\gamma`（几何间隔，物理不变），并示意施加任意尺度约定（`\|w\|=1`、`|w_1|=5` 或 `\hat{\gamma}=1`）超平面丝毫不变。
    - **双语锚点**：训练集几何间隔 · Dataset Margin γ | 记号辨析 · γ̂ vs. γ | 缩放自由度 · Scaling Freedom

35. **`l06_35_optimal_margin_classifier_goal`**（`prose` · **`cinema3d.ts` 3D 最大间隔街道**）
    - **视觉舞台**：`cinema3d.ts` 再次环绕三维点云：金色超平面缓缓旋转寻优，两侧平行护栏同步向外扩张，直到左右两侧的最近青点与珊瑚点像弹性卡榫般稳稳顶住护栏并泛起微光，动态宽度指示器锁定全局最大物理间距，清晰诠释线性可分情形下的“最优间隔分类器”。
    - **双语锚点**：最优间隔分类器 · Optimal Margin Classifier | 撑开安全街道 · Expand the Street | 触碰最近点 · Locked by Closest Points

36. **`l06_36_formulation_1_unit_norm_nonconvex`**（`reveal` · **`cinema3d.ts` 核心 3D 舞台 #3 · 非凸单位球面**）
    - **视觉舞台**：左区单个 `g.tex` 书写第一版规划 `\max_{\gamma, w, b}\; \gamma\quad \text{s.t.}\; y^{(i)}(w^T x^{(i)} + b) \ge \gamma,\; \textcolor{coral}{\|w\| = 1}`；右区 `cinema3d.ts` 旋转展示一只半透明珊瑚色空心三维单位球面 `\|w\|=1`，球面上亮起两点并连出一条笔直弦线，弦线中点明显穿透落入空心球腔内部（不在球面上），直观一击揭穿 `\|w\|=1` 的非凸本质。
    - **双语锚点**：第一版规划 · Formulation 1 | 空心球面 · Unit Sphere ‖w‖ = 1 | 非凸约束 · Non-Convex Constraint

37. **`l06_37_formulation_2_ratio_nonconvex`**（`prose`）
    - **视觉舞台**：珊瑚色空心球面平滑消散，左区单个 `g.tex` 经相位互斥改写为第二版规划 `\max_{\hat{\gamma}, w, b}\; \textcolor{coral}{\frac{\hat{\gamma}}{\|w\|}}\quad \text{s.t.}\; y^{(i)}(w^T x^{(i)} + b) \ge \hat{\gamma}`；右区画出线性约束切出的整洁凸半空间（亮绿打勾），却在上方目标曲面处展示扭曲鞍折的分式曲面 `\hat{\gamma}/\|w\|`（珊瑚警示），点明非凸性只是从约束搬家到了目标函数。
    - **双语锚点**：消去球面约束 · Drop ‖w‖ = 1 | 线性不等式 · Linear Constraints | 非凸分式目标 · Non-Convex Ratio γ̂ / ‖w‖

38. **`l06_38_fix_functional_margin_one`**（`reveal` · **`cinema3d.ts` 3D 街道宽度联动**）
    - **视觉舞台**：上方金色印章将缩放自由度稳稳钉死为 `\hat{\gamma} = 1`；右区 3D 间隔街道两条护栏立刻标出精确方程 `w^T x + b = +1` 与 `w^T x + b = -1`，街道半宽 `\frac{1}{\|w\|}`、全宽 `\frac{2}{\|w\|}` 动态联动演示：随着左下角法向量 `\|w\|` 缩短，街道反而丝滑变宽！左区目标化简为 `\max \frac{1}{\|w\|}` 配 `y^{(i)}(w^T x^{(i)}+b) \ge 1`。
    - **双语锚点**：钉死函数间隔 · Fix γ̂ = 1 | 街道全宽 · Street Width 2 / ‖w‖ | 缩范数扩间隔 · Smaller ‖w‖, Wider Margin

39. **`l06_39_convex_qp_formulation`**（`reveal` · **`cinema3d.ts` 核心 3D 舞台 #3 · 凸二次抛物面碗**）
    - **视觉舞台**：左区单个 `g.tex` 璀璨定格标准凸二次规划原问题 `\min_{w, b}\; \textcolor{green}{\frac{1}{2}\|w\|^2}\quad \text{s.t.}\; y^{(i)}(w^T x^{(i)} + b) \ge 1`；右区 `cinema3d.ts` 呈现一只晶莹光滑、严格向上弯曲的绿金三维二次抛物面大碗 `f(w)=\frac{1}{2}\|w\|^2`，数张半透明青色线性墙斜切过碗面围出凸可行区，一枚耀眼金球稳稳滚落并卡定在可行域最低唯一谷底。
    - **双语锚点**：凸二次规划 · Convex QP | 光滑二次碗 · (1/2)‖w‖² Paraboloid | 唯一全局最优 · Unique Global Optimum

40. **`l06_40_why_we_still_need_duality`**（`prose`）
    - **视觉舞台**：原问题 `QP` 凸碗位于左侧，一条发光紫金翻转弧线向右展开两扇未来之门：上扇标示「内积与核技巧 · $\langle x^{(i)}, x^{(j)} \rangle \to K(x^{(i)}, x^{(j)})$」，下扇标示「专属高速求解器 · SMO 算法」，自然推开拉格朗日对偶的大门。
    - **双语锚点**：不止于 QP · Beyond Generic QP | 通往核技巧 · Unlocking Kernels | 高效求解 · Path to SMO

---

## 第五部分 · 拉格朗日对偶：广义拉格朗日与原问题/对偶博弈（镜 41–50）

> `main_notes.txt` §6.5 pp. 66–69。镜 `#48` 启动 `cinema3d.ts` 核心 3D 舞台 #4（三维拉格朗日鞍面极小极大博弈）；镜 `#49` 为全片第 3 处 `#F2F1EC` 暖纸切面（间距 22 镜 ≈ 12 分钟，`Ma & Ng, CS229 Notes §6.5`）。无提问镜。

41. **`l06_41_equality_lagrange_multipliers`**（`prose`）
    - **视觉舞台**：左区二维等高线舞台：青色同心椭圆等高线 `f(w)` 与一条光滑紫色约束曲线 `h(w) = 0` 在金色相切点精准贴合，该点处两根梯度箭头 `\nabla f` 与 `\nabla h` 反向共线；右区单个 `g.tex` 写出 `\mathcal{L}(w, \beta) = f(w) + \sum_{i=1}^l \beta_i h_i(w)` 及驻点方程 `\frac{\partial \mathcal{L}}{\partial w_i}=0,\; \frac{\partial \mathcal{L}}{\partial \beta_i}=0`。
    - **双语锚点**：等式拉格朗日 · Equality Lagrangian | 等高线相切 · Tangent Gradients | 经典乘子 · Multipliers β

42. **`l06_42_general_primal_problem`**（`prose`）
    - **视觉舞台**：左区单个 `g.tex` 规范写出一般原问题 `\min_w f(w)\;\; \text{s.t.}\; g_i(w) \le 0\; (i=1,\dots,k),\; h_i(w)=0\; (i=1,\dots,l)`；右区演示一条柔和变形动画，把 SVM 的 `y^{(i)}(w^T x^{(i)}+b) \ge 1` 优雅移项成标准不等式 `g_i(w,b) = 1 - y^{(i)}(w^T x^{(i)}+b) \le 0`，无缝对接。
    - **双语锚点**：一般原问题 · General Primal Problem | 不等式标准形 · g_i(w) ≤ 0 | SVM 对齐 · 1 − y(wᵀx + b) ≤ 0

43. **`l06_43_generalized_lagrangian`**（`reveal`）
    - **视觉舞台**：纯黑中央单个 `g.tex` 以优雅 `write: 0 -> 1` 书写广义拉格朗日母式 `\mathcal{L}(\textcolor{cyan}{w}, \textcolor{purple}{\alpha}, \textcolor{gold}{\beta}) = f(w) + \sum_{i=1}^k \textcolor{purple}{\alpha_i} g_i(w) + \sum_{i=1}^l \textcolor{gold}{\beta_i} h_i(w)`；下方双数轴简洁对比乘子权限：紫色 `\alpha_i` 带有单向锁扣仅允许 `[\,0, +\infty)` 非负区，金色 `\beta_i` 覆盖整条 `(-\infty, +\infty)` 实轴。
    - **双语锚点**：广义拉格朗日 · Generalized Lagrangian | 非负不等式乘子 · α_i ≥ 0 | 自由等式乘子 · Unconstrained β_i

44. **`l06_44_primal_barrier_theta_p`**（`reveal`）
    - **视觉舞台**：上方单个 `g.tex` 给出 `\theta_P(w) = \max_{\alpha,\beta:\,\alpha_i \ge 0} \mathcal{L}(w, \alpha, \beta)`；下方一维 `w` 轴上先画出光滑青色目标曲线 `f(w)` 与可行边界 `g(w)=0`，当试探点 `w` 跨入违规区（`g(w) > 0`），紫色乘子 `\alpha` 火箭般冲向 `+\infty`，曲线右侧瞬间垂直飙升化作一道耀眼珊瑚色 `+\infty` 惩罚绝壁！
    - **双语锚点**：原函数定义 · Primal Function θ_P(w) | 违约惩罚 · Violates Constraint | 无穷高墙 · Barrier Shoots to +∞

45. **`l06_45_feasible_collapse_to_fw`**（`prose`）
    - **视觉舞台**：承接上镜，试探点 `w` 退回合法可行区（`g_i(w) \le 0` 且 `h_i(w) = 0`）：等式项直接熄灭为 `0`，不等式项因 `\alpha_i \ge 0` 乘以非正数 `g_i(w) \le 0` 只能向下拖拽曲线；对手在最大化拉扯中不得不把 `\alpha_i g_i(w)` 压回 `0`，使可行区内的 `\theta_P(w)` 严丝合缝贴合亮青色 `f(w)`，右侧完整呈现分段公式 `f(w)`（可行）vs `+\infty`（越界）。
    - **双语锚点**：合法可行域 · Feasible Region | 非正惩罚上限 · α_i g_i(w) ≤ 0 | 精确还原 · Recovers f(w)

46. **`l06_46_primal_min_max_equivalence`**（`reveal`）
    - **视觉舞台**：带约束原问题通过平滑 `g.zoomRibbon` 等价化身为纯黑中央悬浮的极小极大博弈公式 `p^* = \min_{\textcolor{cyan}{w}} \theta_P(w) = \min_{\textcolor{cyan}{w}} \max_{\textcolor{purple}{\alpha,\beta:\,\alpha_i \ge 0}} \mathcal{L}(w, \alpha, \beta)`；下方青色玩家 `w`（向下压低）与紫色玩家 `\alpha,\beta`（向上推高）分立两侧，揭示双人零和博弈结构。
    - **双语锚点**：原问题最优值 · Primal Optimal p* | 极小极大博弈 · Min-Max Formulation | 零和对抗 · Two-Player Game

47. **`l06_47_flip_to_dual_problem`**（`reveal`）
    - **视觉舞台**：优雅的弧形交换动效将上镜公式里的 `\min_w` 与 `\max_{\alpha,\beta:\alpha_i \ge 0}` 左右对调位置！先亮起紫色对偶函数 `\theta_D(\alpha, \beta) = \min_w \mathcal{L}(w, \alpha, \beta)`（展示对一族线性函数取下确界自然形成向上拱起的凹函数曲线），再完整定格对偶问题 `d^* = \max_{\textcolor{purple}{\alpha,\beta:\,\alpha_i \ge 0}} \min_{\textcolor{cyan}{w}} \mathcal{L}(w, \alpha, \beta)`。
    - **双语锚点**：交换极小极大 · Swap Min & Max | 对偶函数 · Dual Function θ_D(α, β) | 对偶最优值 · Dual Optimal d*

48. **`l06_48_3d_saddle_weak_duality`**（`reveal` · **`cinema3d.ts` 核心 3D 舞台 #4 · 拉格朗日鞍面极小极大博弈**）
    - **视觉舞台**：`cinema3d.ts` 宏大旋转呈现一座晶莹半透明的三维拉格朗日鞍面 `\mathcal{L}(w, \alpha)`：沿青色 `w` 轴向上凹成山谷，沿紫色 `\alpha \ge 0` 轴向下拱成桥脊；上方亮青上包络曲线标出最低谷 `p^*`，下方亮紫下包络曲线标出最高峰 `d^*`，两高度间以柔和竖向标尺呈现弱对偶不等式 `d^* = \max_{\alpha,\beta:\alpha_i\ge 0}\min_w \mathcal{L} \le \min_w \max_{\alpha,\beta:\alpha_i\ge 0}\mathcal{L} = p^*`。
    - **双语锚点**：三维鞍面 · 3D Saddle Surface | 弱对偶恒成立 · Weak Duality d* ≤ p* | 紧致下界 · Lower Bound Ceiling

49. **`l06_49_primal_dual_minimax_inequality`**（`reveal` · **暖纸切面 #3**）
    - **视觉舞台**：平滑切入 `#F2F1EC` 暖纸文献切面（`1px #C8C6BE` 细框，宽 84%，底止 `y=860`，右下角署 `Ma & Ng, CS229 Notes §6.5`）：清晰归档弱对偶不等式 `d^* \le p^*` 与强对偶 `d^* = p^* = \mathcal{L}(w^*, \alpha^*, \beta^*)` 的三大触发条件——`f,\; g_i` 为凸函数、`h_i(w) = a_i^T w + b_i` 为仿射函数、严格可行（`\exists w,\; g_i(w) < 0`）。
    - **双语锚点**：强对偶定理 · Strong Duality d* = p* | 凸性与仿射 · Convex f, g & Affine h | 严格可行 · Slater Feasibility

50. **`l06_50_svm_satisfies_slater`**（`prose`）
    - **视觉舞台**：回归纯黑底，三条极简水平核验光轨自上而下依次点亮亮绿对勾（无卡片框）：第一轨 `f(w) = \frac{1}{2}\|w\|^2` 配微缩单位矩阵 `\nabla^2 f = I \succeq 0`（严格凸）；第二轨 `g_i(w,b) = 1 - y^{(i)}(w^T x^{(i)}+b)` 配笔直仿射平面（凸，且无等式约束）；第三轨将线性可分超平面同乘大常数使所有点退至 `> 1` 区域（严格可行 `g_i < 0`），底部汇聚绿金印记 `d^* = p^*`。
    - **双语锚点**：Hessian 单位阵 · ∇²f = I ⪰ 0 | 仿射约束 · Affine g_i(w, b) | 严格可行成立 · Slater Verified

---

## 第六部分 · KKT 条件、互补松弛与支持向量的黎明（镜 51–60）

> `main_notes.txt` §6.5 pp. 68–69 & §6.6 衔接 + 原录 `[01:19:50–01:20:48]`。镜 `#52` 与 `#56` 再度点亮 `cinema3d.ts` 三维鞍点锁定与三维支持向量金光舞台；镜 `#54` 为全片第 3 个提问镜（`(960, 843)` 留空给 `3.0s` 倒计时圆弧）。无暖纸切面。

51. **`l06_51_kkt_five_conditions_overview`**（`reveal`）
    - **视觉舞台**：纯黑中央单个 `g.tex` `aligned` 优雅逐行书写 Karush Kuhn Tucker 五条充要条件（Eqs. 6.3–6.7），随口播逐条聚光点亮并柔压其余行至 `0.24`：① `\frac{\partial \mathcal{L}}{\partial w_i} = 0`；② `\frac{\partial \mathcal{L}}{\partial \beta_i} = 0`；③ `\textcolor{gold}{\alpha_i^* g_i(w^*) = 0}`；④ `g_i(w^*) \le 0`；⑤ `\alpha_i^* \ge 0`，右侧用双向等价箭头连接“原最优 `w^*` ↔ 对偶最优 `\alpha^*, \beta^*`”。
    - **双语锚点**：梯度驻点 · Stationarity | 互补松弛 · Complementary Slackness | 原对偶可行 · Primal & Dual Feasibility

52. **`l06_52_3d_saddle_point_locking`**（`prose` · **`cinema3d.ts` 3D 鞍点锁定**）
    - **视觉舞台**：回到三维拉格朗日鞍面 `\mathcal{L}(w, \alpha)`：青色上包络最低谷 `p^*` 与紫色下包络最高峰 `d^*` 之间的竖向间隙丝滑收缩归零，两颗光球在鞍面正中精确碰撞熔合为一颗耀眼金色恒星 `(w^*, \alpha^*)`，沿两方向切线同时水平清零，直观定格完美纳什鞍点。
    - **双语锚点**：零对偶间隙 · Zero Duality Gap | 金色鞍点 · Saddle Point (w*, α*) | 极小极大均衡 · Minimax Equilibrium

53. **`l06_53_complementary_slackness_spotlight`**（`prose`）
    - **视觉舞台**：其余四条 KKT 条件柔和退隐，唯独方程 `\textcolor{purple}{\alpha_i^*}\cdot\textcolor{cyan}{g_i(w^*)} = 0` 放大居中散发柔和金晕；下方一条简洁跷跷板天平演示互斥二选一：左倾时乘子熄灭 `\alpha_i^* = 0`（约束松弛 `g_i < 0`）；右倾时乘子点亮 `\alpha_i^* > 0`（强迫约束踩死在边界 `g_i = 0` 激活）。
    - **双语锚点**：对偶互补松弛 · Eq. (6.5) α_i* g_i(w*) = 0 | 乘子归零 · Inactive (α_i* = 0) | 边界激活 · Active (g_i = 0)

54. **`l06_54_complementary_slackness_question`**（`question` · **提问镜 #3**）
    - **视觉舞台**：二维间隔街道清晰绘出中央金线 `w^{*T} x + b^* = 0` 与两条平行虚线护栏 `\pm 1`；一颗远远落在正类深处的青色样本闪烁亮环，旁注 `y^{(i)}(w^{*T} x^{(i)} + b^*) > 1 \implies g_i(w^*, b^*) < 0`，上方悬停方程 `\textcolor{gold}{\square} \cdot \textcolor{cyan}{g_i(w^*, b^*)} = 0`。主体止于 `y=775`，为 `(960, 843)` 预留净空；口播结束后定格并挂载 `180f / 3.0s` `#FFD43B` 倒计时圆弧。
    - **双语锚点**：远离边界样本 · Strictly Inside (g_i < 0) | 互补方程 · α_i* · g_i = 0 | 思考时间 · Pause & Think

55. **`l06_55_only_boundary_points_survive`**（`reveal`）
    - **视觉舞台**：金色方框内清晰浮现耀眼 `0`（`\alpha_i^* = 0`）；随即反转推导箭头亮起：`\textcolor{gold}{\alpha_i^* > 0} \implies g_i(w^*, b^*) = 0 \implies y^{(i)}(w^{*T} x^{(i)} + b^*) = 1`，一束金光沿着 `+1` 与 `-1` 两条虚线护栏扫过，精准照亮紧贴护栏的边界样本。
    - **双语锚点**：远点乘子为零 · Interior Points → α_i* = 0 | 正乘子必踩线 · α_i* > 0 ⇒ Margin = 1 | 护栏锁定 · On the Boundary

56. **`l06_56_support_vectors_revealed`**（`reveal` · **`cinema3d.ts` 核心 3D 舞台 · 支持向量点亮**）
    - **视觉舞台**：`cinema3d.ts` 宏大旋转三维间隔街道：分布在安全区深处的几十颗非支持向量瞬间压暗至 `0.15` 并演示被轻轻移走——金色最优超平面与两条护栏竟纹丝不动！唯独紧贴 `+1` 与 `-1` 护栏的 3–4 颗样本绽放璀璨金环与微光支撑柱，牢牢托起整张分隔超平面，居中轻浮「支持向量 · Support Vectors」。
    - **双语锚点**：支持向量 · Support Vectors | 极度稀疏 · Sparse Non-Zero α_i* | 删除余点不变 · Plane Unchanged

57. **`l06_57_preview_w_as_linear_combination`**（`reveal`）
    - **视觉舞台**：上方单个 `g.tex` 书写 SVM 拉格朗日函数 `\mathcal{L}(w,b,\alpha) = \frac{1}{2}\|w\|^2 - \sum_{i=1}^m \alpha_i\left[y^{(i)}(w^T x^{(i)}+b)-1\right]`，随即向下分化出两道金色求导流带：`\nabla_w \mathcal{L} = 0 \implies \textcolor{gold}{w^* = \sum_{i=1}^m \alpha_i^* y^{(i)} x^{(i)}}` 与 `\frac{\partial \mathcal{L}}{\partial b}=0 \implies \sum_{i=1}^m \alpha_i^* y^{(i)} = 0`；右侧几何图上仅用那 3 颗支持向量的加权矢量相加，精准拼出法向量 `w^*`。
    - **双语锚点**：梯度归零 · ∇_w L = 0 | 法向量分解 · w* = Σ α_i* y^(i) x^(i) | 线性组合 · Linear Combination of SVs

58. **`l06_58_inner_product_gateway_to_kernels`**（`prose`）
    - **视觉舞台**：纯黑中央单个 `g.tex` 将 `w^*` 代入测试判别式，聚光高亮紫色内积项 `w^{*T} x + b^* = \sum_{i \in \text{SV}} \alpha_i^* y^{(i)} \textcolor{purple}{\langle x^{(i)}, x \rangle} + b^*`；一颗新测试白点飞入画面，只向那 3 颗发光支持向量射出三条紫色内积连线即可瞬间完成判别；底部柔和预览“内积 → 核函数”与“互补松弛 → SMO 收敛判据”。
    - **双语锚点**：纯内积预测 · Inner Product ⟨x^(i), x⟩ | 仅靠支持向量 · Only Support Vectors | 核技巧入口 · Gateway to Kernels

59. **`l06_59_lecture_six_grand_synthesis`**（`prose`）
    - **视觉舞台**：纯黑星图式全景回望，两段主干光脉并行汇流：左脉依次点亮「拉普拉斯平滑 `+1/|V|` → 多项事件变长词频 → 朴素基线与误差分析」；右脉依次点亮「`y \in \{-1,+1\}` 函数间隔 → 垂足几何间隔 `\gamma` → 固定 `\hat{\gamma}=1` 凸二次规划 → 3D 鞍面拉格朗日对偶 → KKT 支持向量」，整体留白舒朗、零卡片堆砌。
    - **双语锚点**：生成式收官 · Generative Text Finale | 判别式间隔 · Maximum Margin Geometry | 对偶与稀疏 · Duality & Sparsity

60. **`l06_60_bridge_to_kernels_and_soft_margin`**（`prose`）
    - **视觉舞台**：三维支持向量间隔街道缓缓退远，内积符号 `\langle x^{(i)}, x \rangle` 柔和蜕变为发光紫色核函数 `K(x^{(i)}, x)`，点云在柔和紫光中优雅抬升弯曲展开，并有一枚越界软间隔样本温柔亮起微光，沉静淡入纯黑丝绒画布。
    - **双语锚点**：核技巧 · Kernels K(x, z) | 软间隔正则 · Soft-Margin Regularization | 高效求解 · SMO Algorithm
