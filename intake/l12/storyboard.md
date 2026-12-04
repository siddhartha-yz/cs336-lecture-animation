# L12 分镜 · 怎样才算好模型：从困惑度到考题污染

> **全片设计规格（对标 L08 / L09 Act 1 黄金样板）**
> - **核心叙事线索**：一根 `#FFD43B` 亮金计量括线贯穿全片——第一二幕圈住被预测的词元与概率分布，第三四幕圈住标准考卷答案与匿名投票对决，第五六幕圈住智能体补丁测试与推理/安全边界，第七幕圈住真实世界样本、考题污染与评测目的。尽量固定参照物与坐标轴，让观众一眼看清改变的究竟是评测对象、统计分母还是裁判本身。
> - **舞台与材质规范**：`1920×1080` 纯黑 `#000000` 暗底琉璃舞台（3B1B 16+1 高对比色板）。A 类无字数据几何（实心测点、误差带、直方条、概率质量柱）采用 `fillOpacity: 0.78~0.92` + `1–1.5px #FFFFFF` 锐边；B 类载字容器（模型、考卷、路由、框架）采用直角通透琉璃 `fillOpacity: 0.32~0.40` + `2px` 饱和色边 + `#FFFFFF` 纯白字；次要对比降为 `0.18` 留白。严禁圆角卡片、3D 立方体、汉字描边动画。
> - **版面安全区与字体**：核心装置占安全区宽 `62%–86%`、高 `52%–78%`，底沿严守 `y ≤ 890`，`y = 930–1060` 专留中文字幕。中文用 Noto Serif CJK SC、英数用 Computer Modern / Latin Modern；坐标与标签 `≥ 20px`、文献出处 `≥ 18px`；每镜配 **3 组 `中文 · English` 双语锚点**随口播词首轮替显影。
> - **声画帧钟与思考窗**：全片 84 镜严格绑定 `voice-manifest.json` 60fps 整数帧与 `intake/l12/word-timings.json` 词首节拍（误差 `≤ ±9f`）。7 处 `kind: "question"` 提问镜（`#03/#21/#30/#41/#54/#62/#77`）口播期间严禁挂载或旋转圆弧，尾音落定后保留末句问号字幕与最后姿态，挂载 `#FFD43B` 金色倒计时圆弧独走 `180f`（`3.0s`）再揭晓。
> - **文献暖纸调度（全片 2 处，间隔 37 镜 ≈ 19 分钟 ≥ 5 分钟）**：仅在第 **31** 镜（Act 3.7 `diamond_review` · `Rein et al., 2023`）与第 **68** 镜（Act 6.8 `policy_taxonomy` · `AIR-Bench, 2024`）切入 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 直角细框、深色油墨自排版、右下角 `≥ 18px` 仅署作者年份不上图号），读完退纸回黑；其余 82 镜全为纯黑 `#000000` 暗底琉璃。

---

## Act 1 · 从训练循环到困惑度：好模型由谁定义 · What Counts as Good?

> 原录 `[00:00:05–00:09:43]` · 第 1–12 镜。全幕 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 3 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

1. **`behavior_before_data`**（Act 1.1 · `prose`）
   - **视觉装置**：纯黑舞台铺开全课拼图总控台（占安全区 86% 宽、72% 高）：上方六块已点亮的 `#29ABCA` 琉璃模块——`Architecture`、`Optimizer`、`Loop`、`Kernels`、`Parallelism`、`Scaling & Inference`，右侧空出一块虚线缺口标 `Next Week: Training Data`；下方两条输入脉冲流对比——`Code Tokens → Coding Model`（`#2EC492`）vs `DNA (A/C/G/T) → No English`（`#F25C3B`），引出金色聚焦框 `Evaluation: Define Desired Behavior First`。
   - **双语锚点**：已齐工程六大拼图 · 6 Pillars Complete | 训练数据塑造行为 · Data Shapes Behavior | 先定评测再选数据 · Define Good Before Data

2. **`score_shapes_training`**（Act 1.2 · `prose`）
   - **视觉装置**：从机械流水线跃升为北极星反馈环（占安全区 86% 宽、72% 高）：中央水平流水线 `Prompts → Model → Responses → Accuracy` 看似平淡，随即顶部猛然点亮 `#FFD43B` 北极星灯塔 `Evaluation Sets North Stars`，金色闭环箭头反哺回模型研发端；右侧拆出核心转换桥 `Abstract Construct (Chat / Reasoning) → Concrete Tasks & Metrics`。
   - **双语锚点**：评测树立研发北极星 · Evaluation Sets North Stars | 指标反塑模型演进 · Metrics Shape Models | 抽象期许化具体指标 · Construct → Concrete Metric

3. **`what_would_count`**（Act 1.3 · `question`）
   - **视觉装置**：纯黑舞台以亮金探针为中心辐射出四枚待选观测标尺槽（占安全区 86% 宽、74% 高）：左上 `Benchmark Index`、右上 `Cost per Dollar`、左下 `Human Preference`、右下 `Paid Real Usage`；中央悬停抽象琉璃核 `Conversation & Reasoning` 与金色大问号 `What Observable Signal Proves a Model Is Good?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
   - **双语锚点**：抽象目标落真实信号 · From Desire to Signal | 四类截然不同标尺 · Index / Cost / Votes / Usage | 何种证据才算好模型？ · What Counts as Good?
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

4. **`index_aggregates`**（Act 1.4 · `reveal`）
   - **视觉装置**：金色圆弧收束瞬间，探针锁定第一视角 `Artificial Analysis · Intelligence Index`（占安全区 86% 宽、74% 高）：左侧十余个各色数据集小块经金色漏斗汇聚成右侧唯一竖直标尺，顶端标出课堂点名的 `GPT-5.5` 与下方阶梯排位（不捏造未报精确分值），底部亮起醒目提示 `Many Diverse Skills Compressed Into One Vertical Ruler`。
   - **双语锚点**：Artificial Analysis 指数 · Intelligence Index | 多数据集汇聚成一轴 · Bundle of Diverse Suites | 多维能力压入单标尺 · Compressed Into One Ruler

5. **`price_second_axis`**（Act 1.5 · `prose`）
   - **视觉装置**：保留左侧竖直 `Intelligence Index` 轴纹丝不动，从轴脚水平展开第二维度 `Inference Cost ($)`（占安全区 86% 宽、74% 高）：主平面浮现沿右上倾斜但横向明显离散的 `#29ABCA` 模型实心点云；同一水平高度标出两枚能力相近却左右相隔极远的点，凸显 `Correlated, Not Aligned: Huge Price Spread at Same Score`。
   - **双语锚点**：展开第二维度推理费用 · Second Axis: Inference Cost | 高价与高分呈正相关 · Correlated Overall | 同等能力价差仍悬殊 · Wide Cost Spread at Same Tier

6. **`choice_and_usage`**（Act 1.6 · `prose`）
   - **视觉装置**：纯黑舞台上下双轨并列展示第三与第四视角（占安全区 86% 宽、72% 高）：上轨 `Arena AI (Chatbot Arena)` 亮出匿名双盲选票 `A vs B → Preference Ranking`（`#B87BFF`）；下轨 `Economic Lens` 亮出真实生产代币与付费调用流 `Voluntary Paid Usage`（`#2EC492`）；中央隔板醒目标出 `Votes ≠ Real Production Traffic`。
   - **双语锚点**：Arena 匿名偏好投票 · Arena Preference Votes | 经济学付费使用视角 · Paid Production Lens | 投票与真实用量分轨 · Votes ≠ Actual Usage

7. **`router_sample`**（Act 1.7 · `prose`）
   - **视觉装置**：聚焦下轨展开 `OpenRouter` 统一路由观测窗（占安全区 86% 宽、72% 高）：多路请求穿过中央 `#19B5FE` 琉璃路由网关分发至各模型商并被实时计数排名；然而网关外围广阔深黑区域里仍有大量空心虚线调用流直接绕行（标注 `Global Usage Outside OpenRouter`），清晰标明 `Single-Platform Sample ≠ Global Market Share`。
   - **双语锚点**：OpenRouter 统一路由口 · Unified Router Endpoint | 实时观测平台调用榜 · Live Platform Rankings | 单平台不代全球总量 · Sample ≠ All World Usage

8. **`probability_of_corpus`**（Act 1.8 · `prose`）
   - **视觉装置**：路由读头平滑收敛为概率语言模型核心标尺（占安全区 86% 宽、72% 高）：上方亮出基础定义 `Language Model = Distribution p(x)`；一条留出测试语料词元带 `D = (x₁, x₂, ..., x_n)` 穿过读头，每个词元下方升起对应的条件概率质量条 `p(x_t | x_{<t})`，连乘符号把整段语料的联合概率质量汇入右侧仪表。
   - **双语锚点**：语言模型即序列分布 · Distribution p(x) Over Tokens | 测留出语料概率质量 · Probability Mass on Test D | 似然对数损失困惑度 · Likelihood, Log Loss, PPL

9. **`normalize_per_token`**（Act 1.9 · `number`）
   - **视觉装置**：左几何、右公式同步推导困惑度归一化（占安全区 86% 宽、74% 高）：左侧每个词元落下实心亮金负对数损失段 `−ln p(x_t | x_{<t})`，分母 `n` 随已读格数增长拉出平稳均线；右侧同步化出大号公式 `PPL(D) = exp(−(1/n) ln p(D))`（标明 `Lower Is Better`）；底部排开 2010s 三大经典同分布语料牌 `PTB`、`WikiText-103`、`1BW`。
   - **双语锚点**：按词元数归一化损失 · Normalized per Token n | 取指数得困惑度越低越佳 · PPL = exp(−ln p(D)/n) | 经典同分布训练测试集 · Classic In-Distribution Splits

10. **`one_billion_words`**（Act 1.10 · `number`）
    - **视觉装置**：锁定 `One Billion Word Benchmark (1BW)` 里程碑对比台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Jozefowicz et al., 2016`）：左侧 `n-gram / Hybrid` 高柱停在 `51.3`（`#9BA4B5`），右侧纯神经 `CNN + LSTM` 柱猛然下压至 `#2EC492` `30.0`，亮金下降箭标出 `51.3 → 30.0`，定格纯神经网络战胜传统统计模型的历史拐点。
    - **双语锚点**：十亿词新闻语料基准 · One Billion Word Benchmark | 困惑度从五十一降到三十 · PPL Drops 51.3 → 30.0 | 纯神经模型赢得拐点 · Pure Neural Beats Hybrids

11. **`webtext_changes_split`**（Act 1.11 · `prose`）
    - **视觉装置**：2019 年范式大反转对照图（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Radford et al., 2019 · GPT-2`）：左侧旧时代 `Train Split → Test Split (Same Corpus)` 缓缓退暗；右侧亮起 `#FFD43B` 新范式——`40 GB WebText (Reddit Links) → GPT-2 (1.5B)` 单一通用模型向四面八方射出零样本评测光线 `Zero-Shot Out-of-Distribution Eval`。
    - **双语锚点**：四十 GB 网页语料训练 · 40 GB WebText (Reddit) | 十五亿参 GPT-2 零样本 · GPT-2 1.5B Zero-Shot | 开启分布外评测新时代 · Out-of-Distribution Era

12. **`small_corpus_reversal`**（Act 1.12 · `reveal`）
    - **视觉装置**：展开 GPT-2 零样本评测双柱对照台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Radford et al., 2019`）：左组袖珍语料 `PTB` 上，零样本 `GPT-2` 以 `#2EC492` `~35` 强势反超同分布 SOTA `~46`；右组大语料 `1BW` 上，同分布专精 SOTA 仍占优而零样本逼近；底端浮现警示注脚 `Caveat: Unchecked Web-to-Test Overlap?`，顺势推入第二幕。
    - **双语锚点**：宾州树库零样本反超 · PTB Zero-Shot: ~35 vs ~46 | 十亿词仍落后同分布冠 · 1BW Trails In-Dist SOTA | 网页测试重叠隐忧初现 · Early Overlap Caveat

---

## Act 2 · 只给哪些词打分 · Which Tokens Count?

> 原录 `[00:09:43–00:18:13]` · 第 13–24 镜。全幕 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 21 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

13. **`believers_objective`**（Act 2.1 · `prose`）
    - **视觉装置**：纯黑舞台展开一条绵延向下的 `#29ABCA` 预训练困惑度长坡（占安全区 84% 宽、72% 高）：左侧标牌 `Pre-GPT-3 Era: Murky Downstream Gains`，一条亮金信徒航线坚定地沿着损失曲线向下延伸，坡底隐约浮现金色晨曦 `Perplexity Is All You Need? (The Believer Mindset)`，铺垫信息论底层论证。
    - **双语锚点**：困惑度至上主义信仰 · "Perplexity Is All You Need" | GPT-3 前夜的缩放定力 · Pre-GPT-3 Scaling Faith | 压低损失静待能力涌现 · Push Loss Down, Wait for Magic

14. **`entropy_floor`**（Act 2.2 · `reveal`）
    - **视觉装置**：左几何分布叠合、右信息论公式同步演进（占安全区 86% 宽、74% 高）：左侧两条概率曲线——真实分布 `T`（`#FFD43B`）与模型分布 `P`（`#19B5FE`）逐步贴合重合，二者间隙标出 `KL(T ‖ P) → 0`；右侧清晰分列两行公式防混淆：`Expected Log Loss = H(T) + KL(T ‖ P) ≥ H(T)` 与 `Lowest PPL = exp(H(T)) at P = T`。
    - **双语锚点**：期望损失等于熵加散度 · Log Loss = H(T) + KL(T‖P) | 唯一极小值在分布重合 · Unique Floor at P = T | 最低困惑度为熵的指数 · Min PPL = exp(H(T))

15. **`condition_on_problem`**（Act 2.3 · `prose`）
    - **视觉装置**：承接 `P = T` 完美分布球，演示通用条件生成机制（占安全区 84% 宽、72% 高）：上方传入 `Math Problem → P(Solution | Problem)`（`#2EC492`），下方传入 `Question → P(Answer | Question)`（`#B87BFF`）；右侧箭头直指理想终点 `Idealized Path to AGI`，同时保留温和的问号虚框提示即将迎来现实反转。
    - **双语锚点**：握住真分布一切化条件 · Everything Reduces to Conditioning | 给定题面直接采样解答 · Sample Solution Given Problem | 理想化的通往通用智能路 · Idealized Path to AGI

16. **`stanford_year`**（Act 2.4 · `number`）
    - **视觉装置**：纯黑舞台横向展开整句逐词计费带 `Stanford | was | founded | in | 1885`（占安全区 86% 宽、72% 高）：无条件困惑度给五个格子全部挂上等重计分砝码；随后亮金聚光框重点打在末格 `1885`（标出 `Valuable Factual Knowledge`），而前四格 `Stanford was founded in` 染灰标出 `Incidental Syntax Still Charged Full Bits`。
    - **双语锚点**：斯坦福创办于 1885 年 · "Stanford Was Founded in 1885" | 唯有年份承载关键知识 · Only "1885" Tests Core Fact | 全句困惑度全词等权扣分 · Unconditional PPL Charges All

17. **`score_only_answer`**（Act 2.5 · `prose`）
    - **视觉装置**：沿用上一镜句子带，亮金手术刀一刀切开前缀与答案（占安全区 86% 宽、72% 高）：左侧 `Prompt Prefix (Given Context)` 降为稳定蓝玻璃底座不再扣分，右侧 `Target Answer Tokens` 独享 `#FFD43B` 金色计量括线！上方亮出核心切换公式 `PPL(Answer | Prefix)`，直观呈现条件困惑度的聚焦威力。
    - **双语锚点**：条件困惑度精准聚焦 · Conditional Perplexity | 前缀锁为已知上下文 · Prefix Held as Context | 只对目标答案词元计分 · Score Only Answer Tokens

18. **`lambada_missing_word`**（Act 2.6 · `prose`）
    - **视觉装置**：揭示「准确率外衣下的困惑度」（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Paperno et al., 2016 · LAMBADA`）：左侧展示一段完整语篇结尾句 `"Do you honestly think I will want you to have a [____]?"`，金色计量括线精准套住末尾空槽；右侧外壳牌 `Reported: Accuracy` 半透明揭开，露出内部核心引擎 `Underlying: Targeted Next-Token Prediction`。
    - **双语锚点**：LAMBADA 完形填空基准 · LAMBADA Cloze Benchmark | 表面汇报精确命中率 · Reported as Accuracy | 骨子里是定向下一词预测 · Next-Token Prediction Inside

19. **`distant_context`**（Act 2.7 · `prose`）
    - **视觉装置**：拉长上一镜语篇为多段上下文卷轴（占安全区 86% 宽、74% 高）：局部末句内标红叉 `Local Context Insufficient`，一条跨越数段前文的 `#29ABCA` 长程金色弧桥精准连接起远处线索词与末尾空槽，标出 `Long-Range Discourse Dependency Required`，解释为何早期 GPT 论文视其为长程推理试金石。
    - **双语锚点**：局部语境无法猜中尾词 · Local Sentence Not Enough | 必须跨段追踪长程线索 · Long-Range Discourse Clues | 锐化困惑度透视长上下文 · Sharpens PPL for Long Context

20. **`hellaswag_continuation`**（Act 2.8 · `prose`）
    - **视觉装置**：纯黑舞台展开 `HellaSwag` 四选一续写面板（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Zellers et al., 2019 · HellaSwag`）：上方固定情境前缀 `"A woman is outside with a pug and a dog. The dog is running around, she [____]"`；下方并排四条续写玻璃槽，每条槽右侧弹出条件对数似然条，最高条亮金中选，点明它仍是条件困惑度的近亲。
    - **双语锚点**：HellaSwag 户外遛狗续写 · HellaSwag Sentence Completion | 四选一比拼续写合理性 · 4-Way Commonsense Choice | 底层仍按条件似然排序 · Scored via Conditional Likelihood

21. **`blackbox_scores_question`**（Act 2.9 · `question`）
    - **视觉装置**：纯黑舞台搭建公开困惑度打榜台（占安全区 86% 宽、74% 高）：左侧主办方将测试文本 `D` 送入中央不透明深黑铁盒 `Black-Box LM API`，右侧铁盒仅吐出一串数字 `log p(x_t)` 供榜单排名；铁盒表面闪烁警示金光并悬停大问号 `Why Is a Black-Box PPL Leaderboard Easily Cheated?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：公开黑箱困惑度榜单 · Black-Box PPL Leaderboard | 接口只交回单字对数概率 · API Returns Only Test Log-Probs | 为何极易遭到轻松作弊？ · How Can It Be Cheated?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

22. **`always_one`**（Act 2.10 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，揭开黑箱顶盖曝光作弊真相（占安全区 86% 宽、74% 高）：左侧合法分布柱状图所有词表候选概率之和严格等于 `∑ p(v) = 1.0`（`#2EC492`）；右侧假模型三行代码框直接 `return p = 1.0 (log p = 0)`，所有互斥词柱同时顶满 `1.0`，总和爆表 `∑ p(v) = |V| >> 1` 亮红警 `Invalid Distribution · Fake PPL = 1.0!`。
    - **双语锚点**：词表概率之和须等于一 · Valid Distribution Sums to 1 | 假模型恒报概率一刷分 · Dummy Returns p=1, log p=0 | 无法核查其余互斥候选 · Unobserved Mass Breaks Trust

23. **`outputs_vs_bounds`**（Act 2.11 · `prose`）
    - **视觉装置**：左右分屏对照两类评测契约（占安全区 86% 宽、72% 高）：左屏 `Distribution / Bound Evals (PPL, VAEs)` 挂上两把信任锁——`Must Audit Code` + `Must Verify Math Bound`；右屏 `Downstream Output Evals` 亮出极简畅通绿通道 `Prompt → Black-Box API → Concrete Text → Direct Grading`，无需信任内部概率。
    - **双语锚点**：似然界还须核查数学推导 · Bounds Need Math Verification | 下游任务只看生成结果 · Downstream Grades Outputs | 彻底摆脱黑箱概率信任 · No Internal Prob Trust Needed

24. **`smooth_signal`**（Act 2.12 · `prose`）
    - **视觉装置**：纯黑舞台双轨收官第二幕（占安全区 86% 宽、72% 高）：上方 `#29ABCA` 平滑单调的 `Log Loss vs Compute` 缩放曲线亮绿勾 `Gold for Internal Dev & Scaling Laws`；下方转向外部世界用户视角——单靠低损失数字旁亮起问号，右侧展开一叠发光标准考卷大门 `Next: Standardized Exam Benchmarks`，顺势切入第三幕。
    - **双语锚点**：对数损失平滑适合缩放 · Smooth Signal for Scaling | 单看低损失难服外部用户 · Hard to Convince Skeptics | 迈向标准考卷能力测试 · Next: Exam Benchmarks

---

## Act 3 · 四个选项也能难住专家 · How Hard Is an Exam?

> 原录 `[00:18:13–00:31:52]` · 第 25–36 镜。本幕仅在第 31 镜（Act 3.7 `diamond_review`）切入全片第一处 `#F2F1EC` 浅米白文献暖纸切面（`Rein et al., 2023`），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 30 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

25. **`exam_sets_subject`**（Act 3.1 · `prose`）
    - **视觉装置**：纯黑舞台铺开标准考卷工程仪表盘（占安全区 84% 宽、72% 高）：三枚亮青调节旋钮一字排开——① `Subject Coverage`（精准圈定学科）、② `Difficulty Dial`（可控梯度难度）、③ `Unambiguous Answer Key`（无歧义自动批改键），清晰呈现为何考卷范式迅速主导早期大模型评测文化。
    - **双语锚点**：人类考试移入模型评测 · Human Exams for LMs | 学科难度答案三重可控 · Subject, Difficulty & Keys | 清晰答案键易自动批改 · Painless Automated Grading

26. **`mmlu_few_shot`**（Act 3.2 · `number`）
    - **视觉装置**：构建 `MMLU (2020)` 少样本考卷装置（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Hendrycks et al., 2020 · MMLU`）：左侧扇形展开 `57 Academic Subjects` 知识星盘；右侧演示 `GPT-3 Few-Shot Prompt` 垂直拼接条：`Subject Header → Q/A Example 1 → Q/A Example 2 → New 4-Choice Q → Predicted Option`，底部点破 `Tests Knowledge & Reasoning, Not Just Fluency`。
    - **双语锚点**：五十七门学科广博知识 · 57 Academic Subjects | 少样本上下文提示作答 · GPT-3 Few-Shot Prompting | 实测世界知识与推理 · Tests Knowledge & Reasoning

27. **`mmlu_ceiling`**（Act 3.3 · `prose`）
    - **视觉装置**：绘制 `MMLU` 历年爬升轨迹图（占安全区 86% 宽、74% 高）：底部标出 `25% Random Guessing (1/4)` 灰色虚线，曲线自 `Small Models (~25%)` → `GPT-3 (Above Chance)` → `GPT-3.5 Turbo` → `GPT-4` 一路冲入顶部 `90s% Saturation Ceiling` 亮红警示带；右侧浮出放大镜小窗 `HELM Per-Item Inspection`，提醒逐题看错例仍具价值。
    - **双语锚点**：四选一蒙题线百分之二十五 · 25% Chance Baseline | 原版 MMLU 冲进九十分见顶 · Saturated Into the 90s | 逐题翻看预测仍具启发 · Inspect Per-Question Errors

28. **`pro_changes_test`**（Act 3.4 · `reveal`）
    - **视觉装置**：纯黑舞台呈现 `MMLU → MMLU-Pro` 三重硬化改造手术台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Wang et al., 2024 · MMLU-Pro`）：① 滤网剔除 `Noisy & Trivial Items`；② 选项槽由 `4` 格猛扩至 `10` 格（猜测基线 `25% → 10%`）；③ 挂接 `Chain-of-Thought` 推理区；右侧亮出实测降幅括号 `−16% to −33% vs Original MMLU`。
    - **双语锚点**：四选一猛扩成十选一 · 4 Choices → Up to 10 (10% Chance) | 允许思维链分步推理 · Chain-of-Thought Enabled | 跨卷正确率降十六至三十三 · 16%–33% Drop vs MMLU

29. **`moving_exam_target`**（Act 3.5 · `prose`）
    - **视觉装置**：在 `MMLU-Pro` 纵轴上拉出短短两年内的急剧爬坡双标点（占安全区 84% 宽、72% 高）：起点 `~33% (Launch)` 重新腾出充裕拉分空间，终点猛蹿至 `~88% (2026 Live)` 再次逼近九十分天花板；右侧开启通往更高难度的阶梯牌 `Undergrad Exams → PhD-Level Frontier`。
    - **双语锚点**：初版难度打回约三成三 · MMLU-Pro Launch: ~33% | 两年狂奔逼近约八成八 · Climbed Back to ~88% | 迫使考卷直奔博士深水区 · Escalating to PhD Territory

30. **`google_proof_question`**（Act 3.6 · `question`）
    - **视觉装置**：纯黑舞台左右对照 `Internet Search` 与 `LLM Pretraining` 同源回路（占安全区 86% 宽、74% 高）：Google 搜索框与语言模型语料池连着同一片公开互联网云，凡能搜到的题立刻亮红叉 `Too Easy (Googleable)`；中央悬空一枚未打磨的原石问号槽 `How Do You Vet a Truly Google-Proof PhD Question?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：可被搜到即难测真功 · Googleable = Too Easy | 博士级原创题极难把关 · Hard to Vet PhD Items | 如何铸造防搜索钻石题？ · How to Build GPQA Diamond?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

31. **`diamond_review`**（Act 3.7 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，切入全片第一处 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，深色油墨自排版，右下角 `18px` 宋体仅署 `Rein et al., 2023`，不上图号），清晰重排 GPQA 图 1 评审流水线：`61 PhD Contractors → Write → Expert 1 Feedback → Revise → Expert 2 Validation (Agree on Key) → Non-Experts + 30 min Google (≤ 1 Correct) → GPQA Diamond`；留读充分后退纸回纯黑舞台。
    - **双语锚点**：六十一位博士重人力出题 · 61 PhD Contractors | 双专家复核认可答案键 · 2 Experts Agree on Key | 谷歌外行至多一人答对 · ≤ 1 Google Non-Expert Correct

32. **`gpqa_baselines`**（Act 3.8 · `number`）
    - **视觉装置**：纯黑舞台展开四根高对比 `GPQA` 历史横向标尺（占安全区 86% 宽、74% 高）：① `Non-Experts + 30m Google: 34%`（`#9BA4B5`，仅略超 `25%` 蒙题线）；② `GPT-4 (2023): 39%`（`#19B5FE`）；③ `PhD Domain Experts: 65%`（`#FFD43B`）；④ `2026 Leaderboard Top: ~94%`（`#2EC492`）直冲天花板！右下浮出温和注记 `Saturated Benchmarks Still Aid Small Models & Scaling`。
    - **双语锚点**：博士六十五外行三十四 · PhDs 65% vs Google 34% | GPT-4 三十九今飙九十四 · GPT-4 39% → Live ~94% | 饱和卷仍助小模型迭代 · Still Useful for Small Models

33. **`question_in_training`**（Act 3.9 · `prose`）
    - **视觉装置**：纯黑舞台演绎课堂学生的污染追问（占安全区 86% 宽、72% 高）：上方一座不透明黑盒 `Proprietary Training Corpus` 紧锁，下方考题与黑盒之间浮现两条污染路径——明红粗线 `Literal Benchmark Leak` 旁，亮起更隐蔽的橙色虚网 `Upstream Textbooks & Papers Shared by Both`，底部挂出科学忠告 `Read Headline Scores With Healthy Skepticism`。
    - **双语锚点**：闭源训练集外界无从查 · Opaque Training Corpora | 污染常来自上游同源教材 · Subtle Upstream Overlap | 看待高分须留审慎怀疑 · Take Numbers With Salt

34. **`last_exam_incentives`**（Act 3.10 · `number`）
    - **视觉装置**：纯黑舞台打造 `Humanity's Last Exam (HLE)` 征题引擎（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Phan et al., 2025 · HLE`）：顶部亮出规模徽章 `2,500 Multimodal Questions (MC + Short Answer)`；左右双轨激励汇聚众包专家——左轨 `$500,000 Total Prize Pool`（`#FFD43B`）、右轨 `Paper Co-Authorship`（`#29ABCA`）；下方经 `Frontier Model Filter` 与 `Multi-Stage Review` 严密过筛。
    - **双语锚点**：两千五百道多模态难题 · 2,500 Multimodal Items | 五十万奖金加论文署名 · $500K Pool + Co-Authorship | 前沿模型筛除易解题 · Filtered by Frontier Models

35. **`private_exam_snapshot`**（Act 3.11 · `prose`）
    - **视觉装置**：在 HLE 引擎右侧切出一间加锁金库 `Private Held-Out Split`（虚线连向 `Model API` 旁标小警 `Must Trust API Not to Train on Queries`）；主区拉出短短一年内的惊人跃升柱——`Launch (2025): Single Digits`（`#F25C3B`）飙升至 `2026 Live Top: 64.7%`（`#2EC492`），凸显既有余量、亦非不可逾越。
    - **双语锚点**：保留永不公开私有题库 · Private Held-Out Split | 接口测试仍须信任厂商 · API Query Privacy Trust | 从个位数攀升至六四点七 · Single Digits → 64.7%

36. **`grade_a_letter`**（Act 3.12 · `prose`）
    - **视觉装置**：纯黑舞台双栏收官第三幕（占安全区 86% 宽、72% 高）：左栏澄清 `Multiple Choice ≠ Easy · It Restricts What You Can Ask`，对比考卷与真实开放需求的鸿沟；右栏回应学生准确率追问，并列三条判分链：`Single-Token Letter` vs `Chain of Thought → Answer Extraction Parser`，亮金括线标出 `Extraction Details Strongly Affect Scores`，顺势转入第四幕。
    - **双语锚点**：选择题限制的是题型 · MC Restricts Question Scope | 真实使用鲜见标准考卷 · Real Users Ask Open Prompts | 答案抽取细节敏感度高 · Sensitive to Answer Parsing

---

## Act 4 · 甜菜沙拉没有答案键 · Who Judges an Open Answer?

> 原录 `[00:31:52–00:44:58]` · 第 37–48 镜。全幕 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 41 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

37. **`beet_salad`**（Act 4.1 · `prose`）
    - **视觉装置**：纯黑舞台切入烟火气十足的日常提示词玻璃框 `"I want to make a beet salad. Which herbs work well and which won't?"`（占安全区 84% 宽、72% 高）：下方流出一段丰富的开放式回答文本，右侧经典 `Exact Match == Ground Truth` 判分器瞬间报错红叉 `No Unique Ground Truth String!`，宣告开放式对话评测正式登场。
    - **双语锚点**：甜菜沙拉香草搭配提问 · Beet Salad Herb Prompt | 开放回答并无唯一真值 · No Unique Ground Truth | 精确匹配判分彻底失灵 · Exact Match Breaks Down

38. **`two_anonymous_answers`**（Act 4.2 · `prose`）
    - **视觉装置**：展开 `Chatbot Arena / Arena AI` 双盲单挑擂台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Chiang et al., 2024 · Arena`）：同一条用户提示向下分叉流进两块隐去真名的琉璃窗 `Assistant A (Hidden)` 与 `Assistant B (Hidden)`；底部亮起四枚投票键 `A Better`、`B Better`、`Both Good`、`Both Bad`，金色括线圈住这一记两两对比。
    - **双语锚点**：随机配对双匿名模型 · Two Anonymized Models | 同题并排盲测对比 · Side-by-Side Blind Duel | 四键投票攒两两比较 · Pairwise Comparison Votes

39. **`ratings_from_votes`**（Act 4.3 · `number`）
    - **视觉装置**：左几何 S 曲线、右排名推演同步联动（占安全区 86% 宽、74% 高）：横轴为两台模型等级分差 `R_A − R_B`，一条丝滑 `#29ABCA` Logistic S 形曲线将其映射到纵轴胜率 `P(A beats B)`，原点 `R_A = R_B` 处精确标出亮金锚点 `P = 1/2`；右侧展示用极大似然把海量选票拟合回一列有序 `Elo / Bradley-Terry` 全局分。
    - **双语锚点**：分差平滑映射胜出概率 · Rating Gap → Win Prob | 同分对称对决胜率一半 · Equal Ratings → P = 1/2 | 极大似然拟合全局榜单 · MLE Fits Relative Order

40. **`visitors_are_a_sample`**（Act 4.4 · `prose`）
    - **视觉装置**：纯黑舞台透视 Arena 访客抽样漏斗（占安全区 84% 宽、72% 高）：左侧绿勾亮出优势 `Free Access → Real-World Prompts`；右侧放大镜扫过匿名访客群，浮现三枚警示问号气泡——`Unknown User Distribution`、`Spammers`、`Self-Serving Model Gamers`，底部亮起坦诚标牌 `Open Internet Voting = A Bit of a Wild West`。
    - **双语锚点**：免费使用换来真实提问 · Free Access → Real Prompts | 访客群体分布并不透明 · Unknown Voter Sample | 水军与刷榜风险难防 · Spam & Gaming Risks

41. **`preference_question`**（Act 4.5 · `question`）
    - **视觉装置**：纯黑舞台左右对照两座裁判席（占安全区 86% 宽、74% 高）：左席 `Chess Elo` 清晰纯粹，上方仅标一词 `Objective Win / Loss`；右席 `Arena Booth` 里，提问用户面前的 A/B 两段回答皆流畅体面，而用户头顶标出 `Asker Doesn't Know Ground Truth`，中央悬停金色大问号 `What Hidden Biases Distort Binary Human Preference?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：象棋胜负客观毫不含糊 · Chess: Pure Win or Loss | 提问者往往不知真答案 · Asker Can't Verify Truth | 何种隐偏扭曲二元偏好？ · What Distorts Human Votes?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

42. **`pleasant_or_correct`**（Act 4.6 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，天平向右剧烈倾斜（占安全区 86% 宽、74% 高）：左侧 `#2EC492` `Terse, Honest & Factually Correct` 悄然失分，右侧 `#F25C3B` `Fluent, Confident, Formatted & Flattering` 揽获大量金票！顶部醒目标出 `Conflates Style & Correctness → Rewards Sycophancy`，直击人类盲测的深层结构陷阱。
    - **双语锚点**：文风与正确性混为一谈 · Conflates Style & Truth | 华丽自信压倒简短真话 · Polish Beats Terse Truth | 悄然滋生模型迎合倾向 · Incentives for Sycophancy

43. **`sparse_match_graph`**（Act 4.7 · `prose`）
    - **视觉装置**：纯黑舞台展开稀疏连通对决网络图（占安全区 86% 宽、72% 高）：十几枚模型节点之间仅由少量亮青对决边相连，无需全连接矩阵即可稳稳解出全部等级分；画面右侧一颗全新 `#FFD43B` 金色新模型节点轻巧接入两条边，整张图立刻无痛重算排名，展现 `Connected Sparse Graph = Effortless Live Updates`。
    - **双语锚点**：无须全量逐对同题交手 · No All-Pairs Matrix Needed | 比较图连通即解全局分 · Connected Graph Suffices | 随时平滑接纳新模型 · Natural Continuous Updates

44. **`alpaca_reference`**（Act 4.8 · `number`）
    - **视觉装置**：构建 `AlpacaEval (2023)` 自动裁判流水线（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Li et al., 2023 · AlpacaEval`）：左侧输入 `805 Fixed Instructions`；中央待测模型回答与参照基线 `GPT-4 Preview` 并排进入右侧裁判席——裁判牌翻转赫然同样写着 `Judge: GPT-4 Preview`（亮起 `#FFD43B` 自判偏置警灯，旁附 `Multi-Judge Ensemble Helps`）。
    - **双语锚点**：八百零五条固定指令集 · 805 Fixed Instructions | 同模型兼任基线与裁判 · GPT-4 Preview Reference & Judge | 多裁判集成可缓和偏置 · Multi-Judge Ensembling

45. **`length_reward`**（Act 4.9 · `reveal`）
    - **视觉装置**：上下对照曝光并修复自动裁判的长度偏见（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Dubois et al., 2024`）：上方 `Raw AlpacaEval` 里，注水拉长的 `#F25C3B` 长文条一路把排名顶破天花板（标出 `LLM Judges Favor Long Responses`）；下方切入回归去偏滤镜 `Length-Controlled Regression`，把纯长度加分剥离归零，还原 `#2EC492` 真实等长胜率。
    - **双语锚点**：大模型裁判偏爱长回答 · Judges Favor Verbosity | 微调注水即可轻易刷榜 · Gaming via Padding Length | 回归去偏还原等长胜率 · Regression Debiases Length

46. **`metric_for_a_metric`**（Act 4.10 · `number`）
    - **视觉装置**：纯黑舞台建立元评测散点图（占安全区 86% 宽、74% 高）：横轴 `Chatbot Arena Rank`、纵轴 `Length-Controlled AlpacaEval Rank`，已测模型点紧紧压在对角线上，亮出大号数字 `Rank Correlation r = 0.98`（明确标出 `Model-Set Rank Correlation ≠ Per-Item Agreement`）；右上方伸出空心虚框 `Models Stronger Than GPT-4 Preview?`，标明相关性外推边界。
    - **双语锚点**：如何评测新指标本身 · Evaluating the Metric Itself | 长度控制版相关零点九八 · r = 0.98 With Arena | 模型强过裁判相关易失灵 · May Break Beyond Judge Tier

47. **`wildbench_checklist`**（Act 4.11 · `number`）
    - **视觉装置**：展示 `WildBench` 逐题清单裁判机（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Lin et al., 2024 · WildBench`）：左端漏斗从 `1,000,000 Real Chats` 精筛 `1,024 Challenging Tasks`；中央亮点展开一道任务专属的亮青逐项核查清单 `Task-Specific Checklist [✓] [✓] [✗]` 取代笼统好坏；右侧标出 `r = 0.95 vs Arena` 并挂出冷幽默循环环 `Is Arena Really Ground Truth?`。
    - **双语锚点**：百万对话抽一千零二十四 · 1,024 From 1M Real Chats | 逐题定制清单精细打分 · Task-Specific Checklists | 相关零点九五隐含循环 · r = 0.95 & Circularity

48. **`direction_not_absolute`**（Act 4.12 · `prose`）
    - **视觉装置**：纯黑舞台三格收官第四幕（占安全区 86% 宽、72% 高）：格一对比 `Pairwise A > B (Sharp Signal)` vs `7/10 or 8/10 (Noisy)`；格二亮出 `Humans + Multiple LLM Judges` 三角交叉核验；格三压轴立起基石标牌 `Explicit Rubrics & Checklists Essential for Both Humans & LMs`，推门进入第五幕智能体行动世界。
    - **双语锚点**：两两比拼优于绝对打分 · Pairwise Beats 7/10 vs 8/10 | 人机多路裁判交叉核验 · Triangulate Multiple Judges | 评分细则乃人机共同基石 · Rubrics Essential for All
---

## Act 5 · 从一段回答到一份能用的补丁 · What Did the Agent Do?

> 原录 `[00:44:58–00:53:56]` · 第 49–60 镜。本幕全 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 54 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

49. **`from_text_to_action`**（Act 5.1 · `prose`）
    - **视觉装置**：纯黑舞台展开范式跃迁对照桥（占安全区 86% 宽、72% 高）：左侧暗蓝旧框架标出 `Chat / Exam: What LLMs Say`；右侧猛然亮起多环交互系统 `Agent = Language Model + Scaffold`（`#FFD43B` 金边琉璃），外环挂接 `Tool Calls → Real Environment → Feedback Loop`，金色括线圈住最终环境产物 `Grade What LLMs Actually Do`。
    - **双语锚点**：从说了什么到做了什么 · From What It Says to Does | 智能体即模型加脚手架 · Agent = LM + Scaffold | 按一连串行动结果判分 · Grade Real Action Outcomes

50. **`repository_and_issue`**（Act 5.2 · `number`）
    - **视觉装置**：构建 `SWE-bench` 真实代码工程考场（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Jimenez et al., 2023 · SWE-bench`）：左侧展开目录树玻璃窗 `12 Popular Python Repos · 2,294 Real GitHub Issues`；中央一条真实 Issue 单注入智能体引擎，右侧吐出一份带红绿行变更的 `Git Patch / Pull Request`，呈现原汁原味软件工程流程。
    - **双语锚点**：十二个 Python 真实仓库 · 12 Python Repositories | 两千两百九十四条问题单 · 2,294 Original Issues | 交付可运行代码补丁 · Submit Working Code Patch

51. **`repair_without_regression`**（Act 5.3 · `prose`）
    - **视觉装置**：紧承补丁进入自动化单元测试双闸门（占安全区 86% 宽、72% 高）：上闸 `Target Bug Tests` 从 `#E84C5C` 红叉翻为 `#2EC492` 绿勾（`Fix the Reported Bug`）；下闸 `Existing Regression Suite` 整排绿灯严防死守全程不熄（`Break Nothing Else`）；底部标牌 `Cold, Objective, Reproducible Unit Tests — Zero Subjective Rubric`。
    - **双语锚点**：原失败测试必须翻绿 · Failing Bug Tests → Pass | 原通过测试零回归破损 · Zero Regressions Allowed | 自动化单测客观可复现 · Objective Automated Grading

52. **`verified_time_series`**（Act 5.4 · `reveal`）
    - **视觉装置**：展开 `SWE-bench Verified` 飙升双柱阶梯图（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `OpenAI, 2024 · SWE-bench Verified`）：左柱 `2024 Top Agents: ~16%`（`#19B5FE`）矮小克制，右柱 `2026 Live Top: ~93%`（`#2EC492`）冲天拔起！底端附严格统计红条 `Curated Verified Subset ≠ 2,294 Denominator` 杜绝误乘。
    - **双语锚点**：Verified 复核榜单飙升 · SWE-bench Verified Leap | 两年从一成六冲到九成三 · ~16% (2024) → ~93% (2026) | 复核子集独立计算分母 · Separate Curated Subset

53. **`terminal_environment`**（Act 5.5 · `number`）
    - **视觉装置**：切换至纯黑经典终端命令行视窗 `Terminal-Bench 2.0`（占安全区 86% 宽、74% 高）：顶部亮青命令提示符跳动 `$ bash / system / build / debug`（标注 `Simple, Universal OS Interface`）；下方三枚实测数字铭牌依次点亮：`93 Global Contributors`、`89 Hard Tasks`、`Human Time: 1 hr to > 1 week`。
    - **双语锚点**：通用计算机终端考场 · Universal Terminal Interface | 九十三人众包八十九任务 · 93 Contributors, 89 Tasks | 人类耗时一小时至超一周 · 1 Hour to Over 1 Week

54. **`same_model_question`**（Act 5.6 · `question`）
    - **视觉装置**：纯黑舞台特写放大 `Terminal-Bench 2.0` 排行榜两行记录（占安全区 86% 宽、74% 高）：`Model` 列两行高亮显示完全相同的底座名 `Model X (Identical Weights)`，任务集完全一致，可右侧 `Accuracy` 条却一高一低拉开显著差距！中央空出另一列盖上金色问号遮罩 `Same Base Weights, Same Tasks → Why Different Scores?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：相同底座权重零改动 · Identical Base Model | 同套终端考题并排对比 · Exact Same 89 Tasks | 为何跑出迥异准确率？ · Why Different Accuracies?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

55. **`scaffold_changes_result`**（Act 5.7 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，问号遮罩轰然揭开，显出并列的关键第二列 `Agent Scaffold`（占安全区 86% 宽、74% 高）：同一块 `Model X` 权重分别套上 `#19B5FE` `Scaffold A` 与 `#FFD43B` `Scaffold B`（外围工具集、重试策略与上下文编排各异），清晰标出 `Leaderboard Row = (Model, Scaffold) Pair`，点明只看模型名会漏掉一半系统。
    - **双语锚点**：榜单实为模型加脚手架 · Row = Model + Scaffold | 工具编排重塑解决率 · Harness Drives Solve Rate | 只盯底座名漏掉一半系统 · Model Alone Misses Half

56. **`cybench_evidence`**（Act 5.8 · `number`）
    - **视觉装置**：构建 `CyBench` 网络安全夺旗攻防沙箱（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Zhang et al., 2024 · Cybench`）：左侧列出 `40 Real CTF Challenges`，智能体沿虚线探针依次检视源码、探测 Web 服务并最终拉出一枚闪亮 `#FFD43B` 加密旗标 `flag{...}`；底部双标尺明确区分 `Binary Flag Grading` 与 `Human First-Solve Time (Difficulty)`。
    - **双语锚点**：四十项真实夺旗攻防 · 40 Capture-the-Flag Tasks | 凭唯一加密标记核验 · Binary Exact Flag Check | 人类首解时间标定难度 · Human First-Solve Difficulty

57. **`solved_benchmark`**（Act 5.9 · `prose`）
    - **视觉装置**：上下分屏呈现 `CyBench` 的速度饱和与早期框架痛点（占安全区 86% 宽、74% 高）：上方进度条从 `Launch Best: ~10%` 一路冲满 `#2EC492` `2026: 100% Solved`；下方画出早期简陋单缓存循环 `Action → Env → Append to One Giant Buffer` 不断膨胀变红发烫，点明长任务亟需更高级的上下文治理。
    - **双语锚点**：早期最强仅解约一成 · Early Best ~10% Solved | 如今四十题已全线通关 · Fully Solved by 2026 | 单一长缓存难以支撑长程 · Naive Long Buffer Overflows

58. **`kaggle_submission`**（Act 5.10 · `number`）
    - **视觉装置**：展开 `MLE-bench` 机器学习工程竞赛流水线（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Chan et al., 2024 · MLE-bench`）：顶部亮出 `75 Real Kaggle Competitions`；中央四步循环 `Inspect Data → Write Training Code → Iterate Val → Submit Artifact` 接入官方 Kaggle 判分器；右侧排行再次以相同底座配不同脚手架拉出宽幅名次带。
    - **双语锚点**：七十五场真实 Kaggle 竞赛 · 75 Kaggle Competitions | 端到端写代码训模型提交 · Code, Train & Submit | 脚手架差异再次主宰排名 · Scaffolds Spread Same LM

59. **`plan_and_delegate`**（Act 5.11 · `prose`）
    - **视觉装置**：拆解现代冠军脚手架前两大核心支柱（占安全区 86% 宽、74% 高）：左翼亮出 `#29ABCA` `1. Explicit Planning`——结构化待办清单 `[✓] [✓] [→] [ ]` 取代失控意识流思维链；右翼亮出 `#FFD43B` `2. Hierarchical Delegation`——主控智能体向下派发干净清爽的子上下文给 Sub-Agent，子助手私下消化脏活后仅交回凝练摘要。
    - **双语锚点**：显式规划待办清单防迷路 · Explicit To-Do Planning | 分层委派子智能体封装 · Hierarchical Sub-Agents | 只交回凝练结果保洁净 · Clean Context Encapsulation

60. **`memory_and_system`**（Act 5.12 · `prose`）
    - **视觉装置**：补全第三支柱并汇总第五幕核心命题（占安全区 86% 宽、72% 高）：中央展现 `#2EC492` `3. Persistent File Memory + Model-Tuned Context Engineering`（双向磁盘读写槽 + 策略切换阀）；底端金色大括线稳稳圈住整座双体架构 `Agentic Eval = (Language Model + Scaffold)`，推门切入第六幕纯推理与安全。
    - **双语锚点**：磁盘文件充当外部持久记 · Persistent File Memory | 上下文工程常按模型定制 · Model-Specific Engineering | 智能体评测评的是整套系统 · Always Evaluating Joint System

---

## Act 6 · 补上黄色矩形，再问何为安全 · Reasoning and Safety

> 原录 `[00:53:56–01:05:09]` · 第 61–72 镜。本幕仅在第 68 镜（Act 6.8 `policy_taxonomy`）切入全片第二处也是最后一处 `#F2F1EC` 浅米白文献暖纸切面（`AIR-Bench, 2024`，距第 31 镜相隔 37 镜 ≈ 19 分钟 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 62 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

61. **`reasoning_without_facts`**（Act 6.1 · `prose`）
    - **视觉装置**：纯黑舞台展开「剥离知识」过滤滤网（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Chollet, 2019 · ARC-AGI`）：左侧 `Language Fluency` 与 `Memorized World Facts` 两层外壳被缓缓剥离降暗，中央留出一枚晶莹 `#29ABCA` 核心 `Pure Fluid Intelligence`；上方标注前瞻年份 `2019 (GPT-2 Era) · Goal: 100% Human-Solvable`。
    - **双语锚点**：剥离语言与背诵事实 · Strip Language & Trivia | 独立测验纯净流体智力 · Isolate Fluid Intelligence | 设计目标人类百分百可解 · 100% Human-Solvable Goal

62. **`grid_prediction_question`**（Act 6.2 · `question`）
    - **视觉装置**：纯黑舞台高清重绘课堂原例 `ARC-AGI-1` 彩色方格输入输出对（占安全区 86% 宽、74% 高）：左侧两组清晰示范网格展示深底色上的彩色边界与补全矩形规律，右侧摆出全新未解测试网格，空白输出槽悬停亮金大问号 `No English Prompt: What Simple Visual Rule Completes This Grid?`（黄格使用 `#F7D046` 与 `#FFD43B` 计时金环区分）。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：每题都是独一无二雪花 · Every Puzzle a Snowflake | 零文字全凭彩色方格示范 · Zero Text, Pure Grid Pairs | 测试网格该按何规则填？ · What Rule Fills the Grid?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

63. **`yellow_rectangle`**（Act 6.3 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，右侧测试网格内的黄色方格逐格丝滑点亮，完美填成一个实心黄色矩形（占安全区 86% 宽、74% 高）：顶部亮出清晰规则条 `Rule: Fill Yellow Cells to Complete the Rectangle`；右下浮现更复杂的 `ARC-AGI-2` 多步几何网格缩影，凸显人类直觉与统计预测器的强烈反差。
    - **双语锚点**：补齐黄格构成实心矩形 · Fill Yellow Into Rectangle | 无需任何百科或语法常识 · Zero Facts or Grammar Needed | 二代步入更深多步几何 · ARC-AGI-2 Deepens Rules

64. **`reasoning_models_arrive`**（Act 6.4 · `number`）
    - **视觉装置**：绘制 `ARC-AGI` 历史陡峭拐点曲线图（占安全区 86% 宽、74% 高）：2019 至 2023 年间，`Pretrained Models (GPT-3 Era)` 几乎紧贴 `0%` 水平地板爬行；2024 年亮金垂线 `o1 / o3 Reasoning Models Arrive` 拔地而起，曲线陡然飙升——`ARC-AGI-1 ≈ Solved`（`#2EC492`）、`ARC-AGI-2 Advancing`（`#29ABCA`）；底座温和标注 `Pretraining Still Built the Quiet Foundation`。
    - **双语锚点**：纯预训练多年趴在零线 · Pretraining Flat Near 0% | 2024 推理模型引爆陡升 · 2024 o1/o3 Inflection | 一代告破二代稳步推进 · v1 Solved, v2 Climbing

65. **`interactive_puzzles`**（Act 6.5 · `prose`）
    - **视觉装置**：切入最新 `ARC-AGI-3` 无语言交互游戏网格（占安全区 86% 宽、74% 高）：左侧动态展示无文字操作键 `↑ ↓ ← →` 探索隐藏环境规则，分数条跌回底部红区 `Very Low Initial Scores`；右侧回应课堂提问，演示双轨输入表示 `Pixel Grid` ↔ `ASCII Character Grid`（不锁具体尺寸），标明无论何种编码本质仍是脱离英语的空间结构推理。
    - **双语锚点**：三代升级无语言交互游戏 · ARC-AGI-3 Interactive Game | 初期前沿得分重回极低谷 · Scores Plunge Back Low | 像素与字符网格皆考空间 · Pixels or ASCII: Spatial Logic

66. **`human_prior`**（Act 6.6 · `prose`）
    - **视觉装置**：纯黑舞台设立两道清晰边界碑剖析 `ARC-AGI` 的哲学局限（占安全区 84% 宽、72% 高）：左碑 `Boundary 1: Human Visual Priors`（物体、对称、几何并非零先验）；右碑 `Boundary 2: Bounded by Human Solvability`（停留在人类合理时间可解线内，未涵盖右侧高亮远峰 `Superhuman Frontier: IMO Gold / Open Math`）。
    - **双语锚点**：谜题仍暗含人类视觉先验 · Built on Human Visual Priors | 局限于人类可解难度上限 · Capped at Human Solvability | 不涵盖超人数学证明前沿 · Excludes Superhuman Frontiers

67. **`crash_test_and_refusal`**（Act 6.7 · `number`）
    - **视觉装置**：左右分屏切入人工智能安全评测（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Mazeika et al., 2024 · HarmBench`）：左屏绘出极简物理示意 `Car Crash Test → Concrete Survival Rating (Decades of Consensus)`；右屏切回 AI 安全主流分支 `HarmBench: 510 Harmful Behaviors → Check Reliable Refusal`，以清晰对比凸显 AI 安全共识远未定型。
    - **双语锚点**：汽车碰撞试验标准成熟 · Car Crash Tests: Settled | HarmBench 五百一十种行为 · HarmBench: 510 Behaviors | 聚焦测试模型稳健拒绝 · Focus on Robust Refusal

68. **`policy_taxonomy`**（Act 6.8 · `number`）
    - **视觉装置**：切入全片第二处也是最后一处 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，深色油墨自排版，右下角 `18px` 宋体仅署 `AIR-Bench, 2024`，不上图号），清晰排版 `EU + China + US Regulatory Frameworks & Corporate Policies → 314 Fine-Grained Risk Categories → 5,694 Test Prompts` 的法规驱动风险树，与窄行为清单形成分母对照；留读充分后退纸回纯黑舞台。
    - **双语锚点**：汇聚欧美中法规与企业策 · EU, China, US Regs & Policies | 三百一十四类细分风险树 · 314 Risk Categories | 五千六百九十四条测试题 · 5,694 Policy Prompts

69. **`refusal_robustness`**（Act 6.9 · `prose`）
    - **视觉装置**：纯黑舞台演示 `GCG` 对抗越狱迁移路径（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Zou et al., 2023 · GCG`）：左侧在 `Open-Weight LM` 上经逐坐标优化生成一串亮红乱码后缀，虚线箭跨海迁移击穿右侧 `Closed Model` 护栏；下方并列两把独立标尺严密区分 `Broke Expected Refusal Policy` 与 `Actual Real-World Harm`。
    - **双语锚点**：GCG 优化对抗乱码后缀 · GCG Adversarial Suffixes | 开源算出后缀可迁移闭源 · Open → Closed Transfer | 违背拒绝规范与实害分判 · Policy Break ≠ Real Harm

70. **`situated_risk`**（Act 6.10 · `prose`）
    - **视觉装置**：纯黑舞台展开情境安全星图（占安全区 84% 宽、72% 高）：中央三枚交织光环 `Laws`、`Politics`、`Social Norms` 随地域切换动态变色；四周浮现截然不同的现实场域节点 `Clinic`、`Courtroom`、`Finance`、`Classroom`，底端亮起醒目结论 `Safety Is Deeply Contextual — Far Beyond a Binary Refusal Switch`。
    - **双语锚点**：安全高度依赖具体情境 · Safety Is Deeply Contextual | 法律政治规范跨区而异 · Norms Vary Across Regions | 远非单一拒绝开关能囊括 · Far Beyond Binary Switch

71. **`risk_direction`**（Act 6.11 · `reveal`）
    - **视觉装置**：纯黑舞台展开能力-安全双分岔箭头阵（占安全区 86% 宽、74% 高）：上方 `#2EC492` 同向绿箭 `Higher Capability → Fewer Hallucinations (Medical / Legal / Finance)`，能力与安全携手共进；下方 `#F25C3B` 逆向/分叉红箭 `Sycophancy · Abetting Crimes · Inequality · Loss of Critical Thinking`，证明单靠一把拒绝率尺子绝不可能量遍全部风险。
    - **双语锚点**：降幻觉与提能力同向而行 · Hallucinations Drop With Skill | 迎合协犯等风险反向拉扯 · Sycophancy & Misuse Diverge | 不可拿单一标尺量全安全 · No Single Safety Ruler

72. **`two_uses`**（Act 6.12 · `prose`）
    - **视觉装置**：中央悬起一柄简洁对称的双刃琉璃几何剑 `Dual-Use Cybersecurity Capability`（占安全区 84% 宽、72% 高）：左刃 `#E84C5C` 指向 `Unauthorized Server Intrusion`，右刃 `#2EC492` 指向 `Authorized Pen-Testing & Patching`；底部高亮转场桥 `Context & Real-World Deployment Decide Impact → Act 7: Ecological Validity`。
    - **双语锚点**：同一能力天然双重用途 · Dual-Use Capability Dilemma | 攻破系统或授权渗透防护 · Hacking vs Pen-Testing | 真实用途决定实际影响 · Deployment Context Matters

---

## Act 7 · 考题从哪里来，分数给谁用 · Realism, Validity and Purpose

> 原录 `[01:05:09–01:18:29]` · 第 73–84 镜。本幕全 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 77 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

73. **`nine_sectors`**（Act 7.1 · `prose`）
    - **视觉装置**：纯黑舞台展开生态效度全景图（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `OpenAI · GDPval`）：上方先以远距标尺凸显 `Exams` 与 `Real-World Use` 的鸿沟；主区铺开按美国 GDP 占比排布的 `9 Major Economic Sectors` 扇形矩阵，中心亮起 `Professionals (~14 Yrs Exp)`，四周浮现课堂点名的四类真实岗位徽章：`Nurse`、`Concierge`、`Real Estate Agent`、`Film Editor`。
    - **双语锚点**：生态效度紧扣真实用法 · Ecological Validity | 美国 GDP 九大支柱行业 · 9 Top US GDP Sectors | 十四年老兵命制实战任务 · ~14-Yr Veterans Author Tasks

74. **`clinical_tasks`**（Act 7.2 · `number`）
    - **视觉装置**：切入医疗生态效度对照台 `MedHELM`（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Stanford CRFM · MedHELM`）：左侧旧模式 `Standardized Medical Exams ≠ Operating Room Ready` 降暗；右侧点亮 `#29ABCA` 实务核心：`29 Practicing Clinicians → 121 Real Clinical Workflow Tasks`，直观呈现真实临床辅助需求与四选题的本质鸿沟。
    - **双语锚点**：医考笔试不等临床胜任 · Med Exams ≠ Clinical Ready | 二十九位一线医生共建 · 29 Practicing Clinicians | 一百二十一项真实临床活 · 121 Clinical Workflow Tasks

75. **`privacy_and_patterns`**（Act 7.3 · `prose`）
    - **视觉装置**：演示 `Clio` 隐私与真实性平衡装置（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Tamkin et al., 2024 · Clio`）：左侧海量加密用户对话流受隐私盾牌护航，严禁人类直接窥视；中央 `LM Summarizer` 提炼出右侧脱敏的宏观使用模式树；底部亮起拉扯张力弹簧 `Deep Error Diagnosis (Realism) ↔ User Privacy`。
    - **双语锚点**：模型总结实时对话流 · LM Summarizes Live Traffic | 脱敏呈现真实使用分布 · Privacy-Preserving Patterns | 真实诊断与隐私拉扯张力 · Realism vs Privacy Tension

76. **`where_split_went`**（Act 7.4 · `prose`）
    - **视觉装置**：左右对比两个时代的训练测试边界（占安全区 86% 宽、72% 高）：左半屏 `Pre-Foundation Era (ImageNet / SQuAD)`，一条硬朗 `#2EC492` 实墙将 `Train Split` 与 `Test Split` 截然分开；右半屏 `Foundation Era`，漫天 `#F25C3B` 互联网爬虫语料洪流直接冲垮围墙，笼罩黑箱问号 `Opaque Web Training Set`。
    - **双语锚点**：经典共享划分界线分明 · ImageNet / SQuAD Clean Split | 互联网预训练推平围墙 · Web Scrape Erases the Wall | 外部评测彻底陷入黑箱 · Opaque Pretraining Data

77. **`order_question`**（Act 7.5 · `question`）
    - **视觉装置**：纯黑舞台展示一份公开基准文件列表 `Q₁ → Q₂ → Q₃ → Q₄`（占安全区 86% 宽、74% 高）：右侧并排列出同一批整题的随机打乱排列 `Q₃ → Q₁ → Q₄ → Q₂`，中间亮起等号提示 `Semantically Equivalent Whole-Item Permutations`；下方黑箱模型仅暴露似然读数 `log p(...)`，上方悬停金色大问号 `How Can Arbitrary Item Order Catch Contamination?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：基准原序本属偶然排列 · Canonical Order Is Arbitrary | 整题乱序语义完全等价 · Shuffled Order Equivalent | 如何借顺序抓出考题污染？ · Catch Contamination via Order?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

78. **`original_order_and_disclosure`**（Act 7.6 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，左翼点亮 `Exchangeability Test`（右下角 `18px` 宋体标 `Oren et al., 2023`）：随机乱序似然分布构成钟形基线，而公开原序的似然红钉高高刺破右尾，亮出 `Statistical Fingerprint of Memorization!`；右翼同步展开学术规范路线 `Provider Overlap Disclosure (Like Confidence Intervals in Statistics)`，双轨并进。
    - **双语锚点**：原序似然异常高即现指纹 · Original Order Spike = Leak | 借助整题可交换性检验 · Exchangeability Test | 呼吁厂商披露查重报告 · Disclose Overlap Like CIs

79. **`fresh_after_cutoff`**（Act 7.7 · `prose`）
    - **视觉装置**：纯黑舞台划出一条耀眼的竖直时间轴防火墙 `Training Cutoff Date`（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Jain et al., 2024 · LiveCodeBench`）：墙右侧持续涌入三路新鲜素材——`New Web Pages`、`New arXiv Papers`、`New GitHub / Coding Contests`；右下角亮出一根回指墙左的细橙警示线 `Caveat: New Repo May Fork Old Code`。
    - **双语锚点**：按训练截止日筑防火墙 · Post-Cutoff Time Wall | 持续抓取新网页论文赛题 · Fresh Web, arXiv & Code | 新时间戳仍防旧库派生 · New Timestamp ≠ Truly Fresh

80. **`private_writing`**（Act 7.8 · `prose`）
    - **视觉装置**：打开第四条路 `Private Held-Out Evals` 双锁金库（占安全区 84% 宽、72% 高）：左仓 `Enterprise Internal Codebases (Never Public, Never Trained)`；右仓带着一丝温暖教授幽默标出 `Percy's Unpublished Grad-School Rejected Papers → Clean Private Perplexity`（无需人工出题、直接测似然）。
    - **双语锚点**：私有留出构筑终极隔离 · Private Held-Out Evals | 企业未公开内部代码库 · Internal Enterprise Repos | 未上网退稿直测困惑度 · Unpublished Text for PPL

81. **`unanswerable_items`**（Act 7.9 · `prose`）
    - **视觉装置**：纯黑舞台切入题库质量体检显微镜（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Platinum Benchmarks · SWE-bench Verified`）：顶部列出接受过清洗审计的知名基准 `SWE-bench`、`GAIA`、`GSM8K`、`MMLU`；下方左右亮出两张荒诞坏题实录卡片——左卡 `Missing Curve Referenced in Text`，右卡 `Does the Baby Wear Socks? (Feet Cropped Out!)`，警示无污染也未必无坏题。
    - **双语锚点**：无污染考卷仍藏坏题 · Clean Split Still Has Bugs | 题面缺图或拍不到婴儿脚 · Missing Curve / Cropped Feet | 脏题制造虚假分数天花板 · Broken Items Cap Scores

82. **`empty_agent_output`**（Act 7.10 · `reveal`）
    - **视觉装置**：智能体评分漏洞冲击揭晓（占安全区 86% 宽、74% 高）：左框输入彻底空白字符串 `Agent Output: "" (Empty Response)`，穿过有漏洞的自动评分器竟然弹出刺眼 `#E84C5C` 高分 `~38% Score!`（严守事实不指派给特定基准名）；右侧展开定性审计放大镜 `Docent (LM Trace Auditor)` 与黄金忠告 `Always Open & Inspect Real Outputs With Your Own Eyes`。
    - **双语锚点**：空回答竟骗得约三成八 · Empty Output Scores ~38% | 评分器漏洞比坏题更隐蔽 · Incomplete Graders Cheat | 借助 Docent 亲眼审计轨迹 · Inspect Real Traces (Docent)

83. **`purpose_and_method`**（Act 7.11 · `prose`）
    - **视觉装置**：纯黑舞台上下双维拆解评测哲学（占安全区 86% 宽、74% 高）：上层四扇门并列 `1. Declare Your Purpose`——`Buyer (Purchase)`、`Researcher (Intelligence)`、`Policymaker (Harms/Benefits)`、`Developer (Feedback)`；下层双轨对比 `2. Controlled Method (Fixed Splits / nanoGPT Speedrun)` vs `End-to-End Shipped System (Anything Goes)`。
    - **双语锚点**：四类角色所需证据各异 · Buyer / Researcher / Policy / Dev | 受控比算法与比成品分明 · Method vs Shipped System | 务必事先声明评测目的 · Declare Your Goal Upfront

84. **`closing_end`**（Act 7.12 · `prose`）
    - **视觉装置**：纯黑终章三角权衡雷达稳稳升起（占安全区 86% 宽、72% 高）：三枚亮金顶点——`Difficulty`、`Ecological Validity`、`Contamination-Free` 构成难以同时拉满的张力三角，环绕全讲六大基准流派微光节点；中央浮现收官金句 `No One True Evaluation — Choose Your Tradeoff Deliberately`，随后右下方温和点亮下周预告牌 `Next Week · Lecture 13: Training Data`，伴随尾音平滑淡出。
    - **双语锚点**：世上并无唯一终极评测 · No One True Evaluation | 难度真实无污染三角权衡 · Difficulty / Realism / Clean | 下周启程训练数据大篇 · Next Week: Training Data
