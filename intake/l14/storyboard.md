# L14 分镜 · 哪些数据值得再读：从网页过滤、MinHash 去重到混合与后训练

> **全片设计规格（对标 L08 / L09 Act 1 黄金样板）**
> - **核心叙事线索**：沿一条 `#FFD43B` 亮金数据流水线主轴推进——第一二幕解析 HTML/PDF 转换与打分过滤（以及有限池下的阈值反转），第三四幕拆解精确哈希、布隆过滤器到 MinHash + LSH 线性近似去重，第五六幕剖析多源混合的隐性重复轮数与代理回归的稀缺模拟，第七幕直抵后训练推理与软件工程智能体轨迹构造。每处算式、位表与概率曲线均严格依 `sources.md` 核定值绘制。
> - **舞台与材质规范**：`1920×1080` 纯黑 `#000000` 暗底琉璃舞台（3B1B 16+1 高对比色板）。A 类无字数据几何（分布条、位数组亮灯、S 曲线、轮数柱、概率带）采用 `fillOpacity: 0.78~0.92` + `1–1.5px #FFFFFF` 锐边；B 类载字容器（解析器、分类器、频带桶、代理模型群、智能体框架）采用直角通透琉璃 `fillOpacity: 0.32~0.40` + `2px` 饱和色边 + `#FFFFFF` 纯白字；非聚焦项降为 `0.18`。零圆角卡片、零 3D 立方体、零汉字描边动画。
> - **版面安全区与字体**：核心装置占安全区宽 `62%–86%`、高 `52%–78%`，底沿严守 `y ≤ 890`，`y = 930–1060` 专留中文字幕。中文用 Noto Serif CJK SC、英数用 Computer Modern / Latin Modern；坐标与标签 `≥ 20px`、文献出处 `≥ 18px`；每镜配 **3 组 `中文 · English` 双语锚点**随口播词首轮替显影。
> - **声画帧钟与思考窗**：全片 84 镜严格绑定 `voice-manifest.json` 60fps 整数帧与 `intake/l14/word-timings.json` 词首节拍（误差 `≤ ±9f`）。7 处 `kind: "question"` 提问镜（`#03/#21/#32/#39/#55/#67/#76`）口播期间严禁挂载或旋转圆弧，尾音落定后保留末句问号字幕与最后姿态，挂载 `#FFD43B` 金色倒计时圆弧独走 `180f`（`3.0s`）再揭晓。
> - **文献暖纸调度（全片 2 处，间隔 55 镜 ≈ 27+ 分钟 ≥ 5 分钟）**：仅在第 **10** 镜（Act 1.10 `classifier_projection` · `Stanford CS336 · fastText`）与第 **66** 镜（Act 6.6 `proxy_table` · `Olmix, 2026`）切入 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 直角细框、深色油墨自排版、右下角 `≥ 18px` 署名不上图号），读完退纸回黑；其余 82 镜全为纯黑 `#000000` 暗底琉璃。

---

## Act 1 · 一张网页怎样摊成一行词 · From Page to Token Stream

> 原录 `[00:00:05–00:11:27]` · 第 1–12 镜。本幕仅在第 10 镜（Act 1.10 `classifier_projection`）切入全片第一处 `#F2F1EC` 浅米白文献暖纸切面（`Stanford CS336 · fastText`），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 3 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

1. **`page_before_words`**（Act 1.1 · `prose`）
   - **视觉装置**：纯黑舞台铺开全讲五段式数据工程主管道（占安全区 86% 宽、72% 高）：`1. Transform` → `2. Filter` → `3. Dedup` → `4. Mix` → `5. Post-Training Synthetic`；左端亮出三大非纯文本原始形态箱——`Raw HTML`、`PDF Binary`、`GitHub Directory Tree`，警示抓回硬盘并不等于干净文本。
   - **双语锚点**：五段核心数据流水线 · Transform / Filter / Dedup / Mix | 末段收尾后训练合成数据 · Post-Training Synthetic Data | 原始抓取绝非干净纯文本 · Raw Files ≠ Clean Text

2. **`keep_navigation`**（Act 1.2 · `prose`）
   - **视觉装置**：解剖一张典型现代网页的块状结构图（占安全区 84% 宽、72% 高）：主体文章亮起 `#2EC492` 绿框 `Main Article Body`，外围 `Ads`、`Footer`、`Header` 淡暗剔除；唯独左侧 `Navigation Menu` 在绿红之间闪烁亮金问号 `Clutter or Structural Clue?`，体现正文与噪声界线的微妙性。
   - **双语锚点**：抽取主体剥离广告页脚 · Strip Ads, Headers & Footers | 内容与噪声界线并非绝对 · Content vs Noise Is Subtle | 导航菜单亦藏网页结构讯 · Nav Can Carry Page Clues

3. **`nested_table`**（Act 1.3 · `question`）
   - **视觉装置**：纯黑舞台左侧呈现层级丰富的双层嵌套 HTML 表格与图文混排块，右侧是一条窄窄的一维线性词元轨道 `t₁, t₂, t₃, ...`（占安全区 86% 宽、74% 高）：简单单层表顺利落成 `Markdown` 行列，而嵌套子表与图文相对坐标卡在入口处，上方悬停金色大问号 `What Unavoidable Tradeoff Hits When Flattening Visual HTML Into 1D Tokens?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
   - **双语锚点**：简单表格可转 Markdown · Flat Tables → Markdown | 嵌套表格与图文排版棘手 · Nested Tables & Images | 二维网页摊平有何代价？ · Cost of Linearizing HTML?
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

4. **`lossy_order`**（Act 1.4 · `reveal`）
   - **视觉装置**：金色圆弧收束瞬间，二维层级树压入一维轨道，外沿散落几枚 `#F25C3B` 碎片标 `Inherently Lossy Conversion`（占安全区 86% 宽、72% 高）：右侧高速传动带点亮 `#29ABCA` `Rule-Based Extractors (Blazing Fast Across Billions of Pages)`，同时在抽出文本带里圈出两处微小毛刺提示 `Inevitable Rule Blemishes`。
   - **双语锚点**：降维展平天生必然有损 · Inherently Lossy Process | 规则解析快如闪电省算力 · Fast Rule-Based Parsing | 任意规则皆带固有瑕疵 · Inevitable Parsing Blemishes

5. **`parser_choice`**（Act 1.5 · `prose`）
   - **视觉装置**：重绘扩展版 `DataComp-LM` 抽取器消融定性阶梯（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Li et al., 2024 · DCLM`）：左侧默认粗抽文本柱条偏低，右侧切换专业解析器 `Trafilatura` 与领跑的 `#2EC492` `Resiliparse`，下游评测阶梯明显抬升（严守口径不捏造未报分差），证明解析工具选型举足轻重。
   - **双语锚点**：抽取器选型改变模型成绩 · Parser Choice Moves Scores | Resiliparse 领跑扩展评测 · Resiliparse Leads Ablation | 分类器之前先赢在解析关 · Wins Before Any Classifier

6. **`truncated_pdf`**（Act 1.6 · `prose`）
   - **视觉装置**：切入 `Hugging Face · FinePDFs` 两步抢救车间（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Hugging Face · FinePDFs`）：左上角展示无后缀 URL 与半截发红残缺的 `Truncated PDF in Common Crawl`；第一步亮金弧箭执行 `1. Re-Crawl URL for Full Intact Bytes` 补全字节，第二步送入 `2. Extract Clean Text From Full PDF`。
   - **双语锚点**：公共抓取常中途截断 PDF · CC Often Truncates PDFs | 第一步重抓补齐完整字节 · Step 1: Re-Crawl Full Bytes | 第二步再从完整档抽正文 · Step 2: Extract Full Text

7. **`pdf_layout`**（Act 1.7 · `prose`）
   - **视觉装置**：左右对比 `HTML` 与 `PDF` 的基因差异（占安全区 86% 宽、74% 高）：左屏 `HTML` 清晰挂着语义标签 `<h1>`、`<p>`；右屏 `PDF (Pure Visual Layout & Scans)` 只有精确坐标与像素字形，接入高开销 `#B87BFF` `VLM OCR (RolmOCR / Docling)` 慢速高质解析；右下亮金徽章标出 `Tiny Web Share · High Average Substance`。
   - **双语锚点**：扫描版须靠视觉模型识字 · VLM OCR: RolmOCR / Docling | PDF 重视觉版面缺语义标 · Layout-First, Not Semantic | 占比虽小但含金量极高 · Small Share, High Value

8. **`target_and_raw`**（Act 1.8 · `prose`）
   - **视觉装置**：构建全课通用数据过滤骨架图（占安全区 86% 宽、74% 高）：左上方精致亮金小罐 `Small Curated Target T`，下方巨型深蓝海洋 `Raw Web Pool R (~100T Tokens)`；中央高速滤网输出右侧 `#2EC492` `Filtered Subset T' (Single-Digit %)`，底部并列三大用途徽章 `Language`、`Quality`、`Toxicity`，标明 `Generalize Beyond T + Ultra-Fast`。
   - **双语锚点**：以小目标集筛百万亿原池 · Small Target T vs ~100T Raw R | 兼顾泛化能力与全网极速 · Generalize & Run Blazingly Fast | 通常仅留个位数百分比 · Retains Single-Digit %

9. **`kenlm_counts`**（Act 1.9 · `number`）
   - **视觉装置**：左计数树、右公式同步拆解 `KenLM` 生成式多元模型（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Heafield, 2011 · Kneser-Ney`）：顶部呈现随课三元示例 `P(in | the cat) = count(the cat in) / count(the cat)`（同时标明实战多用 `5-gram`）；遇零计数时 `Kneser-Ney Smoothing` 亮金箭从高阶折出概率质量回退低阶，下方演示 `CCNet` 按困惑度升序取前三分之一。
   - **双语锚点**：多元计数估目标语言模型 · KenLM 5-Gram / 3-Gram Counts | Kneser-Ney 平滑防零概率 · Kneser-Ney Back-Off Smoothing | 按困惑度从低到高挑好文 · Rank Lowest Perplexity First

10. **`classifier_projection`**（Act 1.10 · `prose`）
    - **视觉装置**：镜首切入全片第一处 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，深色油墨自排版课程短实现 `y = softmax(U(W(x).mean(dim=0)))`，右下角 `18px` 宋体仅署 `Stanford CS336 · fastText`，不上图号）；退纸回纯黑舞台后，对比全矩阵 `V × K = 524,288` 与低维均值投影 `H(V+K) = 132,096`（`H=16`），演示 `T (+)` vs `Raw R (−)` 异步 SGD 极速线性打分。
    - **双语锚点**：目标作正例原池抽负例 · Target (+) vs Raw Pool (−) | 词袋均值嵌入大幅减参数 · Mean Embedding Cuts Params | fastText 极速扫遍全网 · fastText Scores Billions Fast

11. **`density_ratio`**（Act 1.11 · `reveal`）
    - **视觉装置**：演绎随课代码中的第三种打分方案 `DSIR (Importance Resampling)`（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Xie et al., 2023 · DSIR`）：四档柱状并列展示目标 `p = (0.1, 0.2, 0.3, 0.4)` 与原始 `q = (0.4, 0.3, 0.2, 0.1)`，逐格算出密度比 `p/q = (1/4, 2/3, 3/2, 4)`；亮金归一阀将大于一的比值规整为重采样权重，精准拉齐目标分布。
    - **双语锚点**：密度比值衡量目标偏好 · Density Ratio p(x) / q(x) | 比值可超一非直接入选率 · Ratio > 1 ≠ Keep Prob | 归一权重重采样对齐分布 · Normalized Resampling to T

12. **`budget_at_filter`**（Act 1.12 · `prose`）
    - **视觉装置**：纯黑舞台以算力天平收官第一幕（占安全区 84% 宽、72% 高）：左侧虚幻标签 `Infinite Compute (No Filter Needed)` 退暗，右侧现实红条 `Compute-Constrained Reality` 亮起，金色滤网拦下大批低质废料，把全部宝贵 `GPU FLOPs` 精准导入高纯度语料槽，顺势切入第二幕真实过滤案例。
    - **双语锚点**：无限算力才敢不筛全训 · Infinite Compute Needs No Filter | 现实算力稀缺必须精筛 · Scarce Compute Demands Filtering | 拒把昂贵算力烧在垃圾上 · Stop Wasting FLOPs on Junk

---

## Act 2 · 同一把筛子，为何要换刻度 · A Cutoff Depends on the Run

> 原录 `[00:11:27–00:22:55]` · 第 13–24 镜。全幕 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 21 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

13. **`language_gate`**（Act 2.1 · `prose`）
    - **视觉装置**：纯黑舞台展开 `Meta fastText Language ID` 多语分拣转盘（占安全区 86% 宽、72% 高）：外环环绕 `176 Supported Languages`，少量词元流进即刻精准分入 `English`、`Spanish`、`Japanese` 等通道；右侧标注典型工程经验门槛 `Dolma: P(English) ≥ 0.5`，点明语种识别通常并非瓶颈。
    - **双语锚点**：支持一百七十六种语言 · 176 Languages Off-the-Shelf | 寥寥数词即可稳辨常规语 · Easy on Clean Prose | Dolma 设英语阈值零点五 · Dolma Cutoff: P(en) ≥ 0.5

14. **`one_label`**（Act 2.2 · `prose`）
    - **视觉装置**：放大镜照向语种分类器边界上的五张棘手样本玻璃片（占安全区 84% 宽、72% 高）：`Short Greeting ("Hello!")`、`Regional Dialect`、`Math Equation`、`C++ For-Loop`、`EN/ES Code-Switched Lyrics` 纷纷悬在概率红金交界带，揭示边界摇摆源于真实语言多义性而非简单程序错误。
    - **双语锚点**：短语方言与代码皆陷边界 · Short Text, Dialects & Code | 双语混写挑战单一标签 · Code-Switching Blurs Labels | 阈值划定仍凭经验权衡 · Cutoffs Stay Empirical

15. **`math_gate`**（Act 2.3 · `number`）
    - **视觉装置**：构建 `OpenWebMath (2023)` 三级串联数学狩猎管道（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Paster et al., 2023 · OpenWebMath`）：`Common Crawl` 依次穿过——① `Rule Scan (LaTeX Markup)` → ② `Proof-Pile KenLM (PPL < 15,000)` → ③ `fastText Math Classifier`，三关联动精准提纯数学文献。
    - **双语锚点**：三级串联狩猎纯正数学文 · 3-Stage OpenWebMath Pipeline | 规则扫描 LaTeX 数学标记 · Rule Check for LaTeX | 困惑度门槛一万五千以下 · Proof-Pile KenLM PPL < 15K

16. **`math_thresholds`**（Act 2.4 · `reveal`）
    - **视觉装置**：聚焦 `OpenWebMath` 双轨动态门槛与二十倍效率飞跃（占安全区 86% 宽、74% 高）：上轨 `Has LaTeX Cues → Low Bar (0.17)`、下轨 `No Markup → Strict Bar (0.80)` 汇出 `#2EC492` `14.7B Clean Math Tokens`；右侧 `1.4B` 模型柱条一举压过 `>20× Unfiltered General Data`，顶部金句 `No Universal Quality — Define It for Your Skill`。
    - **双语锚点**：有标记零点一七无则零点八 · 0.17 With LaTeX vs 0.80 Without | 百四十七亿词胜二十倍通料 · 14.7B Beats >20× Unfiltered | 质量定义随目标能力而变 · No Universal Quality Notion

17. **`positive_examples`**（Act 2.5 · `prose`）
    - **视觉装置**：对照两代标志性正例定义重塑过滤版图（占安全区 86% 宽、72% 高）：上槽 `GPT-3`: `Pos = Wiki + WebText2 + Books` vs `Neg = CC`（旁标伴随代码随机保留式 `Pareto(9) > 1 − score`）；下槽 `LLaMA 1`: `Pos = Pages Cited by Wikipedia`，展示改换正例即改写全库风貌。
    - **双语锚点**：GPT-3 百科图书外链作正例 · GPT-3: Wiki, WebText2, Books | LLaMA 1 改用百科引用外页 · LLaMA 1: Wiki-Cited Pages | 换定正例即重塑整片语料 · Target Set Reshapes Corpus

18. **`educational_code`**（Act 2.6 · `prose`）
    - **视觉装置**：演绎 `Microsoft · Phi-1` 无现成目标集时的两段蒸馏妙计（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Gunasekar et al., 2023 · Phi-1`）：从 `The Stack (Python)` 抽 `100K` 样本喂给昂贵教师 `GPT-4 ("Educational Textbook Value?")` 标出正例，再在 `CodeGen` 嵌入上训出极快 `#2EC492` `Random Forest` 扫遍余下百万源码。
    - **双语锚点**：请 GPT-4 评估十万代码样本 · GPT-4 Grades 100K Python Files | 昂贵眼光蒸馏进随机森林 · Distill Into Random Forest | 飞速筛遍余下百万源码库 · Scale Cheaply to Full Stack

19. **`humaneval_steps`**（Act 2.7 · `number`）
    - **视觉装置**：呈现 `Phi-1` 十三亿参数受控消融双轴胜果（占安全区 86% 宽、74% 高）：左侧灰蓝柱 `Raw Python · 96K Steps → 12.19% HumanEval`；右侧亮金柱 `Filtered Educational · 36K Steps → 17.68% HumanEval`，亮出绿色跃升括号 `+5.49 pts in < 40% Steps`（不混作同一步数差）。
    - **双语锚点**：原始代码九万六千步一成二 · Raw: 96K Steps → 12.19% | 精选子集三万六千步一成八 · Filtered: 36K Steps → 17.68% | 步数减半多反超五个多点 · +5.49 Pts in Far Fewer Steps

20. **`talk_page_labels`**（Act 2.8 · `prose`）
    - **视觉装置**：纯黑舞台展开 `Jigsaw · Wikipedia Talk Pages` 毒性过滤流水线（占安全区 84% 宽、72% 高，右下角 `18px` 宋体标 `Jigsaw, 2018 · Dolma`）：左侧亮出六类人工标签徽章 `Toxic / Severe / Obscene / Threat / Insult / Identity Hate`（不转载污言原文），流经 `Dolma` 双二元分类器 `Hate & NSFW` 横扫网页池拦下恶劣内容。
    - **双语锚点**：维基讨论页六维毒性标注 · 6 Jigsaw Talk-Page Labels | Dolma 训双轻量二元分类器 · Dolma Hate & NSFW Filters | 同一引擎拦下恶劣低俗文 · Same Pipeline Blocks Toxicity

21. **`one_cutoff`**（Act 2.9 · `question`）
    - **视觉装置**：纯黑舞台横向展示一条 `0.0 → 1.0` 分类器得分标尺（占安全区 86% 宽、74% 高）：一把固定红剪刀悬在 `Threshold = 0.9` 处；下方并排两条悬殊的训练预算进度条——短跑 `Short Token Horizon` 与长跑 `Massive Long Horizon` 共享同一口有限原始网页池，上方悬停金色大问号 `Why Does No Single Optimal Quality Threshold Work for Both Short and Long Runs?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：固定零点九阈值并非万能 · Fixed 0.9 Cutoff Not Optimal | 有限原池面对长短两预算 · Finite Pool, Varying Horizons | 为何最佳门槛随长度迁移？ · Why Does Optimal Cutoff Shift?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

22. **`epoch_turn`**（Act 2.10 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，重描 `Michael Ryan` 课堂实测对数坐标图（`157M` 参数、`100 WARCs`、纵轴 `eval/lima/loss`，占安全区 86% 宽、74% 高）：亮青 `#19B5FE` `DCLM` 曲线（仅 `97.6M` 独立词元）首轮垂直猛降，跨过 `1 Epoch`、`2 Epochs` 竖直虚线被迫反复重读后，在右侧触底明显上翘反转陷入过拟合！
    - **双语锚点**：一百 WARC 有限池实证曲线 · 157M Model / 100 WARCs | 严筛 DCLM 仅剩九千八百万 · DCLM Slice: 97.6M Tokens | 反复重读触底反转过拟合 · Repeated Epochs Overfit

23. **`broader_pool`**（Act 2.11 · `number`）
    - **视觉装置**：在同一张 `eval/lima/loss` 坐标系上叠入 `#FFD43B` 亮金 `Resiliparse (No Quality Filter)` 宽池曲线（`4.42B` 独立词元，体量达 DCLM 的 `>45×`）：左侧短程阶段明显落后于蓝线，可向右一路吃进新鲜未见词元，曲线稳健交叉反超并跌破 DCLM 全程最低谷底！
    - **双语锚点**：未严筛宽池坐拥四十四亿 · Resiliparse Pool: 4.42B Tokens | 起步虽落后但长程持续降 · Lags Early, Keeps Dropping | 交叉反超 DCLM 历史最低点 · Beats DCLM Best at Scale

24. **`confidence_and_cost`**（Act 2.12 · `prose`）
    - **视觉装置**：双格回应课堂提问并收官第二幕（占安全区 86% 宽、72% 高）：左格放大单个测点标注 `1 Dot = 1 Expensive Training Run (Rarely Replicated, Usually Stable)`；右格画一条向下延伸的虚线对比 `Unlimited Fresh High-Quality Data → Keeps Falling Before Diminishing Returns`，推门切入第三幕查重战场。
    - **双语锚点**：单点即整轮昂贵预训练 · 1 Point = 1 Full Run | 若有无限新好料损失续降 · Fresh Quality Keeps Falling | 依预算长短动态拿捏阈值 · Tune Threshold to Horizon

---

## Act 3 · 六万次出现的同一段话 · What Counts as a Copy

> 原录 `[00:22:55–00:31:21]` · 第 25–36 镜。全幕 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 32 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

25. **`two_addresses`**（Act 3.1 · `prose`）
    - **视觉装置**：纯黑舞台展示精确重复的两大现实温床（占安全区 86% 宽、72% 高）：左区 `Project Gutenberg Mirrors`——五个不同网址指向一字不差的同一份网页拷贝；右区 `GitHub Repo Fork`——百格目录矩阵里仅 `1–2` 格亮橙修改，其余 `~99%` 格子全亮青色 `Exact Duplicate Files`。
    - **双语锚点**：镜像站多址存一字不差稿 · Mirrors Host Exact Copies | 派生仓库九成九文件未改 · Forks Clone ~99% of Files | 精确副本大量潜伏语料库 · Exact Dupes Abound

26. **`shared_passage`**（Act 3.2 · `prose`）
    - **视觉装置**：切入更隐蔽的近似重复三联画（占安全区 86% 宽、74% 高）：① 不同项目里反复嵌着的 `MIT License / Headers & Footers`；② `LM1B` 两条双胞胎新闻句仅差一枚红标逗号 `,`；③ 广告模板克隆体把亮金词槽 `Canada` 一键替换成 `USA`，宣告整页精确比对彻底失灵。
    - **双语锚点**：许可证与页眉跨页反复现 · Shared Licenses & Footers | 仅差一逗号躲过整页相等 · Single Comma Breaks Exact Match | 广告模板换国名批量克隆 · Ad Templates Swap Entities

27. **`sixty_one_thousand`**（Act 3.3 · `reveal`）
    - **视觉装置**：极具视觉冲击的 C4 审计奇观台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Lee et al., 2021 · C4 Audit`）：中央商品文本框展示离奇的防毒面具婚礼文案（纯文字不配商品图），计数器瞬间狂飙定格 `#F25C3B` 巨字 `61,036 Occurrences in C4!`，右侧亮出教授摊手金句 `The Real Web Is Weird — Always Inspect Your Data`。
    - **双语锚点**：防毒面具页惊现婚礼文案 · Bizarre Gas-Mask Blurb | 同一段话重现六万一千次 · 61,036 Occurrences in C4 | 亲眼抽检真实语料防劫持 · Always Inspect Real Data

28. **`reuse_and_leakage`**（Act 3.4 · `prose`）
    - **视觉装置**：三枚高亮护盾并列呈现去重的三大价值（占安全区 86% 宽、72% 高）：① `#2EC492` `Save GPU FLOPs`（瘦身不丢真信息）；② `#FFD43B` `Curb Memorization`（压低版权与隐私逐字背诵）；③ `#29ABCA` `Decontamination`（用同一比对工具把留出评测考题清出训练集）。
    - **双语锚点**：剥离冗余省下天量算力 · Strip Redundancy, Save FLOPs | 压低版权与隐私逐字背诵 · Curb Verbatim Memorization | 同源利器清除考题污染 · Same Tools Decontaminate

29. **`unit_match_action`**（Act 3.5 · `prose`）
    - **视觉装置**：展开去重算法三维设计面板与复杂度高墙（占安全区 86% 宽、74% 高）：上方三选卡——`Unit (Doc / Para / Sent)`、`Match (Exact / Sub-Span / Overlap)`、`Action (Drop All vs Keep 1)`；下方对比单页过滤 `O(N)` 畅通绿轨 vs 全网两两比对 `O(N²)` 红色算力绝壁。
    - **双语锚点**：先定单位匹配与保留动作 · Unit, Match & Keep Action | 单页过滤天然线性易并行 · Filtering Is Linear O(N) | 全网两两互比陷平方灾难 · Pairwise O(N²) Impossible

30. **`small_fingerprint`**（Act 3.6 · `prose`）
    - **视觉装置**：左右分屏对照两大哈希家族（占安全区 86% 宽、72% 高）：左屏重装铁锁 `Cryptographic Hash (SHA-256)`（抗碰撞优先，慢，用于密码学/比特币）；右屏流线型竞速槽 `Fast Table Hash (MurmurHash3)`，实时演算出确定性执行记录 `"hello" → 613153351`，凸显分布式分组里的极致速度优先。
    - **双语锚点**：哈希将长串压成短指纹 · Hash Maps String to Short Key | 加密哈希求抗撞但偏慢 · SHA-256: Cryptographic | 极速表哈希重吞吐利并行 · MurmurHash3: hello → 613153351

31. **`hello_groups`**（Act 3.7 · `number`）
    - **视觉装置**：精确演绎课堂六串 MapReduce 去重追踪图（占安全区 86% 宽、74% 高）：左侧输入队列 `["Hello!", "hello", "hello there", "hello", "hi", "bye"]` 经带符号哈希键跨机分组，两枚 `"hello"` 在同桶碰撞仅留首项，右侧输出精确五串 `["hi", "bye", "hello", "hello there", "Hello!"]`（`6 In → 5 Out`），并标明桶内复核原串可防碰撞误删。
    - **双语锚点**：六串输入哈希归组留首项 · 6 Inputs Grouped by Hash | 精确去重输出五条唯一串 · 6 In → 5 Out (Keep First) | MapReduce 风格天然易扩展 · Parallel MapReduce Dedup

32. **`seen_before`**（Act 3.8 · `question`）
    - **视觉装置**：纯黑舞台左侧海量段落流倾泻而来，中央摆着一座极度紧凑的 `Tiny Fixed-Memory Bit Array` 问号黑盒（占安全区 86% 宽、74% 高）：拒绝把几十亿长串或完整 64 位哈希塞进内存，右侧伸出一条极简问句 `Have I Seen This Paragraph Before?`，顶部悬停金色大问号 `How Does a Tiny Shared Bit Array Answer Membership Queries, and What Error Tradeoff Does It Accept?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：海量流式查重内存告急 · Billions of Streaming Paras | 极小共享位表常数级内存 · Tiny Shared Bit Array | 接受何种单边误差换空间？ · What One-Sided Tradeoff?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

33. **`bloom_asymmetry`**（Act 3.9 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，展开随课代码 `m = 8` 位布隆过滤器实操动画（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Bloom, 1970`）：依次插入 `the, cat, in, the, hat`（`k=2` 点亮位 `{1,2,4,5,6,7}`）；查询 `who → (4, 0)` 撞见暗位 `0` 瞬间绿勾判 `100% Absent (Zero False Negatives)`，查询 `what → (1, 4)` 撞见双亮位触发红警 `False Positive!`。
    - **双语锚点**：见零位即百分百保证未现 · Any 0 Bit = 100% Absent | 全一可能撞灯触发假阳性 · All 1s May False-Positive | 八位实演排除 who 漏过 what · 8-Bit Demo: who Out, what FP

34. **`bloom_rate`**（Act 3.10 · `number`）
    - **视觉装置**：左位表填充率、右概率公式同步联动（占安全区 86% 宽、74% 高）：顶部展开解析式 `P(bit stays 0) = (1 − 1/m)^(kn) ≈ e^(−kn/m)` 与总误报率 `F ≈ (1 − e^(−kn/m))^k`；下方滑动演示 `k` 过小（易撞单点）与 `k` 过大（整表全亮成 `1`）两端失衡，勾勒出 U 形误报谷底。
    - **双语锚点**：单比特未亮指数规律衰减 · P(bit=0) ≈ exp(−kn/m) | 全亮误报公式闭合可算 · F ≈ (1 − exp(−kn/m))^k | 哈希过少易撞过多填满表 · Too Few vs Too Many Hashes

35. **`bloom_optimum`**（Act 3.11 · `number`）
    - **视觉装置**：锁定 U 形误报曲线最低点展示最优配置（占安全区 86% 宽、74% 高）：金色垂线标出 `k* = (m/n) ln 2`（位占用率恰约 `50%`，`F ≈ (1/2)^k`）；右侧代入随课复算案例 `m = 1000, n = 100 → k* = 6.93 → k = 7 (F ≈ 0.82%)`，底部亮出 `Dolma` 工程级严苛标准 `Target F = 10⁻¹⁵`。
    - **双语锚点**：半满位表达到最优哈希数 · Optimal k = (m/n) ln 2 | 千位百项七哈希误报八厘 · m=1000, n=100 → k=7, F≈0.82% | Dolma 工程压至十的负十五 · Dolma Targets F = 10⁻¹⁵

36. **`missing_sentences`**（Act 3.12 · `prose`）
    - **视觉装置**：回归原录 `C4` 精确三句去重接缝特写（占安全区 86% 宽、72% 高）：两篇文档共享中间三句红标片段，剪刀咔嚓从第二篇中段生硬挖走三句，上下残句硬生生拼接并亮起裂痕警灯 `Broken Document Coherence!`，自然引出第四幕整篇近似去重救星 `Jaccard + MinHash`。
    - **双语锚点**：C4 按连续三句窗口精确删 · C4 Exact 3-Sentence Spans | 中段挖句破坏前后连贯性 · Rips Holes in Document Flow | 亟需整篇近似去重算法 · Next: Jaccard & MinHash

---

## Act 4 · 让相似的文档碰到一起 · Collisions by Design

> 原录 `[00:31:21–00:49:19]` · 第 37–48 镜。全幕 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 39 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

37. **`three_of_five`**（Act 4.1 · `number`）
    - **视觉装置**：左韦恩双圆、右分式公式同步展开 `Jaccard Similarity`（占安全区 86% 宽、74% 高）：`A = {1, 2, 3, 4}` 与 `B = {1, 2, 3, 5}` 重叠区亮出 `#FFD43B` 交集 `{1, 2, 3}`（`size = 3`），外轮廓圈出并集 `{1, 2, 3, 4, 5}`（`size = 5`），同步算出 `J(A, B) = |A ∩ B| / |A ∪ B| = 3/5 = 0.6`，并展示 `[0, 1]` 连续标尺。
    - **双语锚点**：交集除以并集定相似度 · J(A,B) = size(A∩B) / size(A∪B) | 示例两集合交三并五零点六 · {1,2,3,4} & {1,2,3,5} → 0.6 | 零表相离一表完全相同 · 0 Disjoint → 1 Identical

38. **`wanted_collisions`**（Act 4.2 · `prose`）
    - **视觉装置**：纯黑舞台左右戏剧性翻转「碰撞哲学」（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Broder, 1997 · MinHash`）：左侧传统哈希挂出禁止牌 `SHA-256 / Hash Tables: Avoid Collisions!`；右侧亮金大箭反转为 `MinHash: Collisions by Design → Pr[h_min(A) = h_min(B)] = J(A, B)`。
    - **双语锚点**：传统哈希拼命躲避碰撞 · Normal Hashing Avoids Collisions | MinHash 反其道按相似度撞 · MinHash: Collisions by Design | 碰撞概率精确等于 Jaccard · Pr[Collision] = Jaccard(A,B)

39. **`first_row_question`**（Act 4.3 · `question`）
    - **视觉装置**：纯黑舞台立起五行列式特征矩阵 `Rows 1..5 × Cols (A, B)`（占安全区 86% 宽、74% 高）：第 `1, 2, 3` 行两列均亮实心点 `(1, 1)`，第 `4` 行 `(1, 0)`，第 `5` 行 `(0, 1)`；随机洗牌箭将五行重新排布，A 与 B 各自向下扫描停在自身第一个实心点处，上方悬停金色大问号 `Why Does Pr[Same Top Row] Equal Exactly J(A, B)?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：随机哈希等价行随机洗牌 · Random Hash = Row Permutation | 两列各停在自身首个亮格 · Each Stops at Its First 1 | 为何同停概率等于 Jaccard？ · Why Does Pr[Match] = J(A,B)?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

40. **`uniform_minimum`**（Act 4.4 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，证明动画一步到位点亮五行的均等概率 `1/5`（占安全区 86% 宽、74% 高）：当 `{1, 2, 3}`（交集三行）任一排顶时，两列同时亮绿勾 `Match (3/5)`；当 `{4, 5}`（独有两行）任一排顶时，两列一亮一暗亮红叉 `Disagree (2/5)`，右侧公式瞬间落定 `Pr[h_min(A)=h_min(B)] = 3/5 = J(A,B)`！
    - **双语锚点**：并集五行排第一机会均等 · All 5 Union Rows Equally First | 交集行居顶则两列齐停 · Intersection Top → Match (3/5) | 独有行居顶则最小值分歧 · Unique Top → Split (2/5)

41. **`hundred_seeds`**（Act 4.5 · `number`）
    - **视觉装置**：实时演示随课代码 `100 Random Seeds` 实验进度格（占安全区 86% 宽、74% 高）：`10 × 10` 亮格矩阵逐格闪现，最终整整 `60 / 100` 格亮起 `#2EC492` 绿勾命中 `0.60`；下方同时拉出一条平缓的 `y = s` 对角红线，警示单次碰撞方差极大（`s = 0.3` 仍有 `30%` 误撞）。
    - **双语锚点**：百个随机种子实测六十中 · 60 / 100 Seeds Match = 0.60 | 每文档独立线性算签名 · Linear Per-Doc Signatures | 单次碰撞噪声大难划门槛 · Single Hash Too Noisy

42. **`three_bands`**（Act 4.6 · `number`）
    - **视觉装置**：展开 `Locality-Sensitive Hashing (LSH)` 分带签名矩阵（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Indyk & Motwani, 1998 · MMDS Ch. 3`）：一根含 `n = 12` 个独立 MinHash 值的长签名竖条被两道金线整齐切为 `b = 3` 个频带、每带 `r = 4` 行（`h₁..h₄`、`h₅..h₈`、`h₉..h₁₂`）。
    - **双语锚点**：局部敏感哈希把线掰陡 · LSH Sharpens the Cutoff | 十二行签名整齐切分三带 · n=12 → b=3 Bands × r=4 Rows | 各行由独立随机种子算得 · Independent MinHash Rows

43. **`band_logic`**（Act 4.7 · `prose`）
    - **视觉装置**：紧承三带签名激活 `AND-then-OR` 逻辑电路动画（占安全区 86% 宽、74% 高）：每条频带内部接通 `#19B5FE` 严格 `AND` 闸门（全部 `r` 行全等才点亮该带），三条带右侧汇入亮金宽容 `OR` 闸门（任一带亮即送入候选近重桶），底端展示每带 `r`-tuple 线性入桶流程。
    - **双语锚点**：带内全行相等严格逻辑与 · Inside Band: Strict AND | 跨带任中其一宽容逻辑或 · Across Bands: Forgiving OR | 每带元组线性哈希进桶 · Band Tuple Hashes to Bucket

44. **`one_band`**（Act 4.8 · `number`）
    - **视觉装置**：左频带校验格、右公式推演同步演算单带命中概率（占安全区 86% 宽、74% 高）：代入 `s = 0.8`、`b = 5`、`r = 10`，十行连乘条逐行衰减 `0.8 → 0.64 → ... → 0.8¹⁰ = 0.107374`（约 `10.7%`），直观展现指数级严苛的带内过滤门槛。
    - **双语锚点**：固定相似度零点八十行带 · s = 0.8, b = 5, r = 10 | 十重连乘衰减至约一成一 · Single Band: 0.8¹⁰ ≈ 0.1074 | 带内门槛呈指数级严苛 · Exponentially Strict per Band

45. **`at_least_one`**（Act 4.9 · `reveal`）
    - **视觉装置**：沿用 `s = 0.8, b = 5, r = 10` 推演补事件公式并绘出 S 形曲线（占安全区 86% 宽、74% 高）：右侧公式逐行显影 `P(miss 1) = 1 − sʳ` → `P(miss all b) = (1 − sʳ)ᵇ` → `P(candidate) = 1 − (1 − sʳ)ᵇ = 0.433308`；左侧坐标系同步勾勒出从 `(0, 0)` 到 `(1, 1)` 陡然抬升的亮金 S 形相变曲线。
    - **双语锚点**：全带落空取补得总候选率 · P = 1 − (1 − sʳ)ᵇ | 五带机会抬升至零点四三 · s=0.8 → P ≈ 0.4333 | 雕琢出陡峭 S 形相变曲线 · Crisp S-Shaped Transition

46. **`move_the_curve`**（Act 4.10 · `number`）
    - **视觉装置**：在同一坐标系动态演示 `r` 与 `b` 双旋钮如何反向拨动 S 曲线（占安全区 86% 宽、74% 高）：① 基准 `#9BA4B5` `(b=10, r=10)`；② 增 `r` 至 `(b=10, r=20)` 曲线 `#19B5FE` 显著右移，`s=0.70` 误报从 `0.249` 猛砍至 `0.008`；③ 增 `b` 至 `(b=20, r=20)` 曲线 `#FFD43B` 微左移，`s=0.90` 召回从 `0.726` 跃升至 `0.925`。
    - **双语锚点**：加长每带行数曲线右移 · Higher r Shifts Right (Strict) | 零点七误报自二成五降至千八 · s=0.70: 0.249 → 0.008 | 增加频带数零点九飙至九成三 · s=0.90: 0.726 → 0.925

47. **`knee_location`**（Act 4.11 · `number`）
    - **视觉装置**：推升至 `Lee et al.` 生产级 `9,000` 哈希悬崖曲线（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Lee et al., 2021`）：`b = 20, r = 450` 竖起近乎垂直的亮金相变峭壁！令 `b · sʳ = 1` 解出拐点横坐标 `t = (1/20)^(1/450) = 0.9934`，纵坐标标明 `P(t) ≈ 0.6415 (→ 1 − 1/e ≈ 0.632)`，严防横纵坐标混读。
    - **双语锚点**：生产级九千哈希竖起峭壁 · b=20, r=450 (9,000 Hashes) | 拐点阈值精准落在零点九九三 · Knee t ≈ (1/b)^(1/r) = 0.9934 | 拐点总碰撞率约六成四 · P(t) ≈ 0.64 (→ 1 − 1/e)

48. **`across_corpora`**（Act 4.12 · `prose`）
    - **视觉装置**：纯黑舞台以跨库去重警报收尾第四幕（占安全区 86% 宽、72% 高）：三座各自内部已清洗完毕的琉璃仓 `FineWeb`、`Nemotron-CC`、`DCLM` 并排而立，多条醒目红线瞬间贯通三仓间隐蔽共享的重复文档！金色全局大框稳稳套住整个联合体 `Run MinHash LSH Across the ENTIRE Union`，顺势推进第五幕多源混合。
    - **双语锚点**：单库自洁仍藏跨库重页 · Within-Silo Dedup Leaks | 跨来源重复悄然溜回训练 · Cross-Corpus Overlap Sneaks In | 去重边界须罩住全并集 · Dedup Across Entire Union
---

## Act 5 · 一半的预算，五十遍的书 · Weights Become Epochs

> 原录 `[00:49:19–00:59:59]` · 第 49–60 镜。本幕全 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 55 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

49. **`many_sources`**（Act 5.1 · `prose`）
    - **视觉装置**：纯黑舞台铺开 `Marin Token Inventory` 多源混合仪表盘（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Marin · The Pile`）：四座已精洗去重的琉璃仓并排发光——`Nemotron Web`、`FinePDFs`、`Institutional Books`、`Source Code`，汇向中央混流阀并闪现悬念 `How Do You Set Exact Mixture Weights?`。
    - **双语锚点**：多源精洗语料齐聚混流阀 · Multiple Cleaned Sources | Marin 汇集网页 PDF 与图书 · Nemotron, FinePDFs & Books | 混合权重决定终极配方 · Mixture Weights Shape Model

50. **`weight_not_size`**（Act 5.2 · `prose`）
    - **视觉装置**：建立三源假设配比天平（占安全区 86% 宽、72% 高）：上方亮起概率分布条 `Wikipedia 0.30 | Common Crawl 0.50 | GitHub 0.20`（总和 `1.0`），下方对比极不对称的磁盘库存柱，醒目标出 `Sampling Weight ≠ Disk Size`；右侧浮现坦诚标牌 `In Practice: Still Often Vibes + Manual Tweaks`。
    - **双语锚点**：混合配方即来源概率分布 · Distribution Over Sources | 采样权重不等磁盘总库存 · Weight ≠ Raw Disk Size | 工业实战至今常靠手感微调 · Often Vibes & Manual Tweaks

51. **`equal_sources`**（Act 5.3 · `prose`）
    - **视觉装置**：演示基线一 `Uniform Sampling`（占安全区 84% 宽、72% 高）：左侧袖珍文件夹 `10M Niche Folder` 与右侧浩瀚海洋 `10T Web Crawl` 上方竟挂着一模一样的等高 `#19B5FE` 采样指针，亮起黄警 `Blinds Itself to Quality & Volume Gaps`。
    - **双语锚点**：均匀抽样给每源平等机会 · Uniform Sampling Across All | 保障小众特色源不被埋没 · Keeps Niche Domains Alive | 却对体量与质量悬殊失明 · Ignores Size & Quality Gaps

52. **`by_inventory`**（Act 5.4 · `prose`）
    - **视觉装置**：翻转演示基线二 `Proportional Mixing (p_i ∝ D_i)`（占安全区 84% 宽、72% 高）：庞大却质量平平的 `#9BA4B5` `Mediocre Web Ocean` 瞬间吃掉画面九成以上宽度，把旁边闪烁微光的 `Code / Textbooks / Papers` 挤到极窄缝隙，亮红警 `Low-Quality Giant Swallows Compute Budget!`。
    - **双语锚点**：按库存比例分配训练步数 · Sample Proportional to Tokens | 避免反复刷爆袖珍小来源 · Avoids Hammering Small Pools | 庞大低质海却吞噬全算力 · Mediocre Giant Eats FLOPs

53. **`incomparable_text`**（Act 5.5 · `reveal`）
    - **视觉装置**：纯黑舞台亮起三块彼此正交、无法排成单条高低线的能力琉璃碑（占安全区 86% 宽、72% 高）：`#29ABCA` `Physics Research Papers`、`#2EC492` `Python Source Code`、`#B87BFF` `Classic Literature`，中间标出 `Incomparable Dimensions — Need Balanced General Diet`，否定全压单一最高质源。
    - **双语锚点**：论文代码文学彼此不可比 · Incomparable Domains | 各领域滋养不同通用能力 · Distinct Core Capabilities | 全能模型须保持均衡食谱 · Balanced Diet Over Monoculture

54. **`finite_shelves`**（Act 5.6 · `number`）
    - **视觉装置**：纯黑舞台特写「有限货架」物理耗尽动画（占安全区 84% 宽、72% 高）：左侧 `Synthetic Infinite Stream` 虚化对比，右侧真实的 `#FFD43B` `Curated High-Quality Shelf (Fixed Countable Tokens)` 随高权重高速抽离迅速见底，抽指针被迫回卷头端循环重读，引出核心算题。
    - **双语锚点**：真实高质量来源皆为有限 · Every Real Source Is Finite | 权重过高瞬间抽干库存架 · High Weight Exhausts Shelf | 迫使训练掉头循环重读 · Forces Repeated Epoching

55. **`half_each`**（Act 5.7 · `question`）
    - **视觉装置**：纯黑黑板风格列出极简双源算例（占安全区 86% 宽、74% 高）：左仓 `Low-Quality Web: D_low = 10T Tokens`，右仓 `High-Quality Pool: D_high = 10B Tokens`；上方亮起总预算 `Total Budget T = 1T Processed Tokens` 与均匀配方 `p = (0.5, 0.5)`，右仓上方悬停金色大问号 `How Many Epochs Will You Burn Over the 10B High-Quality Source?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：十万亿低质配一百亿高质 · 10T Low vs 10B High Pool | 一万亿预算采用五五开混合 · 1T Budget at 50/50 Split | 小高质源会被读上多少轮？ · How Many High-Quality Epochs?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

56. **`fifty_passes`**（Act 5.8 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，公式 `E = (p · T) / D` 两边同时爆发巨大数字反差（占安全区 86% 宽、74% 高）：左侧低质大池 `500B / 10T = 0.05 Epochs`（仅擦过 `5%` 表皮）；右侧精品小池 `500B / 10B = 50 Epochs!` 狂闪 `#E84C5C` 警报红柱，五十层叠加循环圈瞬间震慑全场。
    - **双语锚点**：低质大池仅读零点零五轮 · Low Pool: 500B / 10T = 0.05× | 精品小池惨遭狂读五十轮 · High Pool: 500B / 10B = 50× | 隐蔽重复逼出灾难过拟合 · 50 Passes Memorize Everything

57. **`implicit_epochs`**（Act 5.9 · `prose`）
    - **视觉装置**：回应课堂学生提问的「隐形轮数警示板」（占安全区 84% 宽、72% 高）：上方亮出 `Nobody Wants 50 Epochs — Best Case: Wasted FLOPs · Worst Case: Overfitting`，中央展示一行开训前必查红框公式 `Always Audit E_i = p_i T / D_i Before Launching!`。
    - **双语锚点**：没人真的想要狂读五十轮 · Nobody Wants 50 Epochs | 轻则烧废算力重则过拟合 · Wasted FLOPs or Overfitting | 开训前必核算隐含轮数 · Always Audit Implied Epochs

58. **`inside_the_batch`**（Act 5.10 · `prose`）
    - **视觉装置**：动画演绎训练微批次的真实混装结构（占安全区 86% 宽、74% 高）：左侧否决 `10 Code Steps → 10 Web Steps`（梯度剧烈震荡）；右侧展开一个标准 `Minibatch` 矩阵——每一行是一条完整的单源序列（青色 Web、绿色 Code、金色 Wiki），同一微批次内多源行交错混装，压低梯度方差。
    - **双语锚点**：按序列为单位抽取来源 · Sample Source per Sequence | 绝不在单句中逐词元乱切 · Never Switch Mid-Sequence | 同批次混装多源稳降方差 · Mix Within Batch Cuts Variance

59. **`flattening_weights`**（Act 5.11 · `number`）
    - **视觉装置**：演示经典幂次平滑公式 `p_i ∝ D_i^α`（占安全区 86% 宽、74% 高）：下方滑动条将指数 `α` 从 `1.0`（完全按库存陡峭分布）顺滑拖向 `0.0`（完全均匀分布），中间态 `0 < α < 1` 温和抬升低资源语种柱条，同时保留相对体量秩序。
    - **双语锚点**：库存取幂平滑分布曲线 · Temperature Scaling p_i ∝ D_i^α | 一为按量零为完全均匀 · α=1 Inventory → α=0 Uniform | 温和扶植低资源小语种 · Gently Lifts Rare Sources

60. **`cap_and_redistribute`**（Act 5.12 · `prose`）
    - **视觉装置**：演示谷歌 `UniMax (2023)` 硬上限重分配装置（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Chung et al., 2023 · UniMax`）：一条 `#FFD43B` 刚性水平上限线 `Hard Epoch Cap C = 20 (p_i T ≤ C · D_i)` 横贯全源；`10B` 小源冲到 `200B` 顶盖瞬间封口，多余亮青水流顺管道溢流分摊给其余未饱和来源，推门切入第六幕。
    - **双语锚点**：UniMax 焊死最大轮数上限 · UniMax Hard Epoch Cap C | 百亿小源二十轮上限两千亿 · C=20 Caps 10B Source at 200B | 触顶余量顺滑重分未饱和源 · Redistribute Leftover Budget

---

## Act 6 · 把大训练的稀缺搬进小实验 · Making a Proxy Feel Scarcity

> 原录 `[00:59:59–01:12:57]` · 第 61–72 镜。本幕仅在第 66 镜（Act 6.6 `proxy_table`）切入全片第二处也是最后一处 `#F2F1EC` 浅米白文献暖纸切面（`Olmix, 2026`，距第 10 镜相隔 55 镜 ≈ 27+ 分钟 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 67 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

61. **`mixtures_to_measure`**（Act 6.1 · `prose`）
    - **视觉装置**：纯黑舞台展开五十格待填混合向量槽 `[p₁, p₂, ..., p₅₀]`（占安全区 86% 宽、72% 高）：手工直觉与按量基线在五十维高空纷纷失灵，亮金边框引出核心任务 `Principled Data-Driven Mixture Optimization Before Flagship Run`。
    - **双语锚点**：五十个来源待定五十权重 · 50 Sources → 50 Weights | 纯靠人脑直觉高维失灵 · Manual Guessing Fails at 50D | 亟需数据驱动的科学寻优 · Data-Driven Mixing Framework

62. **`small_model_swarm`**（Act 6.2 · `number`）
    - **视觉装置**：构建 `RegMix / Olmix` 小代理模型蜂群试跑场（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Liu et al., 2024 · Chen et al., 2026`）：中央几十枚小巧亮青代理节点（`Tens to Hundreds of Millions Params`）并发运行不同候选配比，每个节点收官后吐出一枚实测 `(Weight Vector p → Target Loss L)` 数据点。
    - **双语锚点**：降维训练一群小代理模型 · Train a Swarm of Small Proxies | 每台小模型试跑不同配比 · Each Tests a Candidate Mix | 记录配比到目标损失实测 · Record Mix → Observed Loss

63. **`regression_search`**（Act 6.3 · `prose`）
    - **视觉装置**：紧承蜂群实测点铺开二维平滑回归曲面（平面等高线，零 3D 立方体，占安全区 86% 宽、74% 高）：`Log-Linear / LightGBM Surrogate` 毫秒级预测任意新配比损失，一颗 `#FFD43B` 金色寻优光球顺梯度迅速滑进最低谷底，将最优权重直接传送给右侧巨型旗舰模型。
    - **双语锚点**：拟合轻量回归代理函数 · Fit Log-Linear / GBDT Surrogate | 毫秒级搜索理论最优配比 · Optimize Surrogate Virtually Free | 胜出权重直送旗舰大模型 · Transfer Winning Mix to Flagship

64. **`choose_the_swarm`**（Act 6.4 · `prose`）
    - **视觉装置**：三格剖析代理设计的关键抉择（占安全区 86% 宽、72% 高）：格一绘制三角形单纯形上的 `Dirichlet Distribution (Distribution Over Distributions)` 采样点阵；格二对比 `Log-Linear` vs `Boosted Trees`；格三展示代理尺度的双向成本-保真度拉扯条 `Too Tiny (Unrepresentative) ↔ Too Huge (Too Expensive)`。
    - **双语锚点**：狄利克雷抽样分布上的分布 · Dirichlet Over Mixtures | 线性回归与提升树各有所长 · Log-Linear vs Boosted Trees | 代理规模须在保真与省钱间 · Proxy Size Cost-Accuracy Tradeoff

65. **`code_or_poetry`**（Act 6.5 · `prose`）
    - **视觉装置**：纯黑舞台以反差戏剧揭示「指标过拟合」陷阱（占安全区 86% 宽、72% 高）：左侧目标评估槽全填满 `#19B5FE` `Code Benchmarks`，优化器瞬间把代码权重拉爆至高柱；右侧原本生机勃勃的 `Poetry / Creative Writing` 柱条被饿瘪熄灭并亮起警灯 `Eval-Driven Mixing Risks Narrow Overfitting!`。
    - **双语锚点**：目标偏代码优化器猛灌代码 · Code Evals Starve Other Skills | 通用预训练警惕练成偏科生 · Risk of Narrow Overfitting | 均匀与按量基线反无此弊 · Eval-Free Baselines Avoid Bias

66. **`proxy_table`**（Act 6.6 · `number`）
    - **视觉装置**：切入全片第二处也是最后一处 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，深色油墨自排版 `Olmix` 方法对照表原数据两行：`RegMix — 1M params, 512 runs, 17 domains, LightGBM` 与 `OlmixBase — 30M params, 3(m+1) runs, per-task log-linear regression`，右下角 `18px` 宋体仅署 `Olmix, 2026`，不上图号）；留读充分后退纸回纯黑舞台。
    - **双语锚点**：RegMix 百万代理五百十二趟 · RegMix: 1M / 512 Runs / LightGBM | OlmixBase 三千万配对数线性 · OlmixBase: 30M / 3(m+1) / Log-Lin | 领域数 m 定试跑预算基数 · m = Number of Domains

67. **`best_prediction_question`**（Act 6.7 · `question`）
    - **视觉装置**：纯黑舞台在代理回归成功图与巨型旗舰集群之间拉出两道悬空断崖（占安全区 86% 宽、74% 高）：左端显示 `Proxy Swarm: High In-Distribution Fit on Random Dirichlet Mixes`，右端标着 `Multi-Million-Dollar Flagship Run`，两道断崖上方悬停金色大问号 `What Two Hidden Extrapolation Leaps of Faith Can Break This Recipe?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：代理分布内拟合极其漂亮 · Strong Fit on Random Mixes | 重金旗舰押注代理推荐配方 · Betting Flagship on Surrogate | 暗藏哪两道外推信仰之跃？ · What Two Leaps of Faith?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

68. **`two_leaps`**（Act 6.8 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，两道断崖依次点亮红金警示桥（占安全区 86% 宽、74% 高）：断崖一 `Leap 1: Extreme Boundary Extrapolation`（优化器把配比推到蜂群未覆盖的单纯形边角）；断崖二 `Leap 2: Small-to-Large Scale Transfer`（回放第二幕长短程反转缩影，证明长训练会改写最优质量配比）。
    - **双语锚点**：跃迁一推向样本稀疏极值点 · Leap 1: Extreme Boundary Shift | 跃迁二小模型最优迁大模型 · Leap 2: Small-to-Large Transfer | 训练长度改变最优质量平衡 · Horizon Shifts Optimal Mix

69. **`proxy_without_scarcity`**（Act 6.9 · `prose`）
    - **视觉装置**：左右分屏直击跨尺度稀缺错位（占安全区 86% 宽、74% 高）：左屏小代理 `T = 10B` 选 `p_high = 0.9` 在 `10B` 精品库上仅读 `9B / 10B = 0.9 Epochs`（零重复、欢呼绿灯）；右屏照搬 `p_high = 0.9` 到 `T = 1T` 旗舰长跑，瞬间砸出 `900B / 10B = 90 Epochs!` 爆红过拟合警报。
    - **双语锚点**：小代理读零点九轮毫无重复 · Proxy (10B): 0.9 Epochs Only | 误判精品源无限供应拉满权 · Proxy Greedily Sets p = 0.9 | 搬进万亿长跑惨撞九十轮 · Flagship (1T): 90 Epochs Overfit

70. **`simulate_epoching`**（Act 6.10 · `reveal`）
    - **视觉装置**：演绎 `Simulate Epoching` 同比例缩放神技（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Held et al., 2025 · μP Analogy`）：顶部亮出缩比因子 `c = 10B / 1T = 0.01`，同步把两座库存仓缩至百分之一（`10T → 100B`、`10B → 100M`）；亮金等式 `p(cT) / (cD) = pT / D = 90 Epochs` 完美守恒，逼着小代理亲自尝到九十轮稀缺并切回均衡配方！
    - **双语锚点**：库存与预算同步缩小百倍 · Downsample Sources by c = 0.01 | 等效轮数跨越尺度精确守恒 · p(cT)/(cD) = pT/D = 90× | 让小代理亲身尝到数据稀缺 · Proxy Feels Flagship Scarcity

71. **`rounding_away`**（Act 6.11 · `prose`）
    - **视觉装置**：放大镜检视等比缩库时的微小来源取整死角（占安全区 84% 宽、72% 高）：一根极细特色来源柱乘以 `0.01` 后跌破 `1` 条样本被整数截断为 `0`（亮红叉 `Accidentally Trained 0 Times!`），随即挂起金色保底夹板 `Enforce ≥ 1 Sample`，底部附总警示 `Never Optimize the Wrong Objective`。
    - **双语锚点**：极小来源缩百倍易取整归零 · Tiny Source Rounds Down to 0 | 设法保底至少入选训练一次 · Floor at ≥ 1 Active Sample | 时刻警惕优化错代理目标 · Guard Against Wrong Target

72. **`domains_inside_web`**（Act 6.12 · `prose`）
    - **视觉装置**：展开 `Nemotron / OLMo / AI2 Web Organizer` 单库内二维细分网格（占安全区 86% 宽、74% 高）：把单一庞大的 `Common Crawl` 横向切为 `Topic Domains`（科技、金融、医学、文学…）、纵向切为 `Quality Tiers`（高、中、低），每个亮青/亮金方格化作独立可配权组分，再接上外部代码与论文仓，顺势切入第七幕后训练数据。
    - **双语锚点**：单库内部亦可做精细混合 · Mix Within Common Crawl | 主题领域乘质量档位二维网 · 2D Domain × Quality Grid | 每格化作独立组分参与配权 · Each Cell Mixed With Externals

---

## Act 7 · 一道题可以长出多少条轨迹 · Questions, Teachers and Trajectories

> 原录 `[01:12:57–01:24:39]` · 第 73–84 镜。本幕全 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 76 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

73. **`a_task_to_do`**（Act 7.1 · `prose`）
    - **视觉装置**：纯黑舞台切出后训练三要素组装台（占安全区 86% 宽、72% 高）：左侧旧任务无关预训练流缓缓退暗，右侧三枚亮金模块严丝合缝咬合——`1. Concrete Environments (GitHub Repos)` + `2. Sharp Tasks / Prompts` + `3. High-Quality Solutions / Multi-Step Trajectories`。
    - **双语锚点**：后训练转向高度任务导向 · Post-Training Is Task-Specific | 环境任务与解答三要素齐备 · Environments, Tasks & Solutions | 示范多步破题行动轨迹 · Multi-Step Solution Trajectories

74. **`who_answers`**（Act 7.2 · `prose`）
    - **视觉装置**：三轨对比后训练教师供给路径（占安全区 86% 宽、72% 高）：上轨 `#9BA4B5` `Pure Human Experts`（高昂美元堆叠 + 慢速沙漏）；中轨 `#FFD43B` `Frontier Hybrid Human-AI`；下轨 `#2EC492` `Synthetic Teacher LM`（开源界绝对主力，高速规模化），底端凸显 `Every Dataset Rests on Teacher Quality`。
    - **双语锚点**：开源后训练主力靠强模型合成 · Open Community: Synthetic Teachers | 纯人工专家既昂贵又缓慢 · Pure Humans: Slow & Costly | 前沿广泛采用人机协同流 · Frontier Uses Human-AI Hybrid

75. **`thoughts_sources`**（Act 7.3 · `prose`）
    - **视觉装置**：展开 `OpenThoughts3` 二十七源推理题库汇流图（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Guha et al., 2025 · OpenThoughts`）：`27 Human & Synthetic Sources`（`Stack Exchange`、`NuminaMath`、化学、科学、编程）汇入中心；下方特意拉开一条真实度标尺对照 `Code Golf (Artificial Puzzle)` ↔ `Code Review (Realistic Engineering)`。
    - **双语锚点**：o1 之后掀起推理数据浪潮 · Post-o1 Reasoning Data Wave | 二十七个人工与合成题源 · 27 Human & Synthetic Sources | 代码高尔夫对照真实审查 · Code Golf vs Code Review

76. **`teacher_question`**（Act 7.4 · `question`）
    - **视觉装置**：纯黑舞台左右站立两位候选教师模型——左侧高大耀眼标 `#FFD43B` `Strongest Benchmark Solver (DeepSeek-R1)`，右侧小巧精干标 `#29ABCA` `Smaller Model (QwQ-32B)`（占安全区 86% 宽、74% 高）：下方坐着等待蒸馏的 `Student Model`，中央悬停金色大问号 `Does the Strongest Standalone Problem Solver Automatically Make the Best Teacher?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：挑选教师生成蒸馏轨迹 · Choosing a Distillation Teacher | 强解题王者对垒轻量模型 · Top Solver vs Smaller Model | 最强学霸必然最会教学生？ · Best Solver = Best Teacher?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

77. **`student_decides`**（Act 7.5 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，实测教学结果反转点亮 `#2EC492` 桂冠落在 `QwQ-32B` 一侧（占安全区 86% 宽、74% 高）：`Student Trained on QwQ-32B > Student Trained on DeepSeek-R1`！右侧同步弹出三条反直觉消融要点——`Fewer Sharper Sources Win`、`Multiple Samples per Q Help`、`Basic Answer Filtering Didn't Help`。
    - **双语锚点**：强解题者未必是最优教师 · Stronger Solver ≠ Better Teacher | QwQ-32B 教学表现胜 R1 · QwQ-32B Beat DeepSeek-R1 | 精选少源多采且粗滤无益 · Fewer Sources, Multi-Sample

78. **`questions_not_answers`**（Act 7.6 · `number`）
    - **视觉装置**：用清晰展开树严分题目数与训练样本数（占安全区 86% 宽、74% 高）：`27 Sources → Deduplicate & Sample → 75K Distinct Questions`（三色条拆解 `53K Math + 16K Code + 6K Science`）→ 每道题分叉伸出 `× 16 Teacher Responses` → 最终汇聚 `#FFD43B` `1.2M Training Examples`（明确标出非同一答案复制十六遍）。
    - **双语锚点**：先去重抽七万五千独立题 · 75K Questions (53/16/6K) | 每题由教师独立采样十六答 · × 16 Responses per Question | 乘积汇成一百二十万样本 · 75K × 16 = 1.2M Examples

79. **`repo_tasks`**（Act 7.7 · `number`）
    - **视觉装置**：构建 `SWE-smith (2025)` 真实仓库合成任务工厂（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Yang et al., 2025 · SWE-smith`）：`128 Real GitHub Repos` 先经配置智能体安装依赖跑通，再由合成引擎修改代码注入经单测核验的真实漏洞，批量产出 `#29ABCA` `~50K Runnable Synthetic Software Tasks`。
    - **双语锚点**：百二十八个真实开源仓库 · 128 Real GitHub Repos | 注入经核验漏洞合成任务 · Inject & Verify Synthetic Bugs | 规模产出约五万可运行题 · ~50K Runnable SWE Tasks

80. **`old_dependencies`**（Act 7.8 · `prose`）
    - **视觉装置**：纯黑舞台直视历史仓库依赖泥潭（占安全区 84% 宽、72% 高）：将一条 `2-Year-Old GitHub PR` 塞进 `Repo-Specific Docker Build`，屏幕上接连弹出一串 `#E84C5C` 报错锁链——`Missing Package`、`Deprecated Compiler`、`Broken Build`、`Env Swamp`，形象揭示执行环境如何锁死规模化上限。
    - **双语锚点**：多数历史仓库难开箱即跑 · Old Repos Fail to Build | 过期依赖与镜像成工程泥潭 · Dependency & Docker Swamp | 执行环境卡死规模化上限 · Execution Bottlenecks Scale

81. **`without_execution`**（Act 7.9 · `reveal`）
    - **视觉装置**：震撼呈现 `NVIDIA · SWE-Zero (2026)` 执行对照柱状图（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Ludwig et al., 2026 · SWE-Zero`）：在 `SWE-bench Verified` 上，`MiniMax-M2.5` 有执行反馈为 `#29ABCA` `80.2%`，彻底禁止执行代码竟然仍稳拿 `#FFD43B` `69.5%`！亮金差值括线标出 `Only 10.7 pts Gap — Zero Code Executed!`，印证模型已内化深厚代码语义。
    - **双语锚点**：有执行反馈解决率八成零二 · With Execution: 80.2% | 禁执行光读源码仍拿六九五 · Execution-Free: 69.5% | 落差仅十点七点显内化语义 · Only 10.7-Pt Gap (Internal Semantics)

82. **`two_stage_trajectories`**（Act 7.10 · `number`）
    - **视觉装置**：展开 `SWE-Zero → SWE-Hero` 两阶段微调流水线（占安全区 86% 宽、74% 高）：第一阶段 `Stage 1 (SWE-Zero)` 用 `OpenHands + Qwen3-Coder-480B` 在 `150K Real PRs` 上封禁 Python 执行、剔除违纪轨迹，批量蒸馏 `300K Execution-Free Trajectories`；第二阶段 `Stage 2 (SWE-Hero)` 接棒喂入 `#2EC492` `13K Execution-Feedback Trajectories`，兼得规模与接地。
    - **双语锚点**：首阶段三十万无执行真 PR · Stage 1: 300K SWE-Zero Traces | 封禁运行并过滤违纪轨迹 · Ban Python & Filter Cheats | 次阶段一万三千真执行精调 · Stage 2: 13K SWE-Hero Traces

83. **`twelve_million`**（Act 7.11 · `number`）
    - **视觉装置**：呈现开课当天爆发的千万级轨迹跃迁（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Badertdinov et al., 2025 · SWE-rebench-v2`）：左柱 `SWE-rebench v1 (450K PRs / 3.4K Repos → 21K Executable Python Tasks)`；右柱 `SWE-rebench-v2` 把 `#2EC492` `32K Executable` 与原本报废的 `#FFD43B` `120K Non-Executable` 全部收入无执行管道，经轻量编程模型喷涌出 `#FFD43B` 巨数 `12,000,000 Agent Trajectories!`。
    - **双语锚点**：初版四十五万 PR 炼两万一 · v1: 450K PRs → 21K Exec | 二代合并三万二与十二万题 · v2: 32K Exec + 120K Non-Exec | 轻量模型刷出一千两百万轨 · 12M Agent Trajectories

84. **`closing_end`**（Act 7.12 · `prose`）
    - **视觉装置**：纯黑终章全景收束两讲数据全景图（占安全区 86% 宽、72% 高）：`Transform → Filter → MinHash LSH Dedup → Finite-Shelf Mixing & Simulated Epoching → Post-Training Trajectories` 五大灯塔次第亮起，随后画面温和定格在一枚放大的真实样本检视窗旁，亮出 Percy 最真诚的收官忠告 `Data Work Is Grungy, Domain-Specific & Always Requires Looking at Concrete Examples`，平稳淡出结束本讲（无下讲预告）。
    - **双语锚点**：两讲勾勒完整数据全景图 · Full Data Landscape Mapped | 实战琐碎糙杂且强依领域 · Grungy & Domain-Specific | 永远须亲眼检视具体样本 · Always Inspect Real Examples
