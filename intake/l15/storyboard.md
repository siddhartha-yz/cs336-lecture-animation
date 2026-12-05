# L15 分镜 · 从续写到作答：SFT、RLHF 与奖励的边界

> **全片设计规格（对标 L08 / L09 Act 1 黄金样板）**
> - **核心叙事线索**：追踪语言模型如何跨越「续写文本分布 → 遵循指令示范 → 权衡安全与知识边界 → 最大化人类与机器偏好奖励 → 直面代理过优化与校准坍缩」五道关卡。青 `#19B5FE` 表原样本或参考分布、绿 `#2EC492` 表胜出或安全项、珊瑚 `#E84C5C` 表偏差或违规、紫 `#B87BFF` 表评判端、金 `#FFD43B` 表当前比较量或倒计时环。
> - **舞台与材质规范**：`1920×1080` 纯黑 `#000000` 暗底琉璃舞台（3B1B 16+1 高对比色板）。A 类无字数据几何（概率条、帕累托点、S 曲线、KL 轨迹）采用 `fillOpacity: 0.78~0.92` + `1–1.5px #FFFFFF` 锐边；B 类载字容器（指令窗、评审台、奖励器、策略框）采用直角通透琉璃 `fillOpacity: 0.32~0.40` + `2px` 饱和色边 + `#FFFFFF` 纯白字；非聚焦项降为 `0.18`。零圆角卡片、零 3D 立方体、零汉字描边动画。
> - **版面安全区与字体**：核心装置占安全区宽 `62%–86%`、高 `52%–78%`，底沿严守 `y ≤ 890`，`y = 930–1060` 专留中文字幕。中文用 Noto Serif CJK SC、英数用 Computer Modern / Latin Modern；坐标与标签 `≥ 20px`、文献出处 `≥ 18px`；每镜配 **3 组 `中文 · English` 双语锚点**随口播词首轮替显影。
> - **声画帧钟与思考窗**：全片 84 镜严格绑定 `voice-manifest.json` 60fps 整数帧与 `intake/l15/word-timings.json` 词首节拍（误差 `≤ ±9f`）。7 处 `kind: "question"` 提问镜（`#06/#18/#32/#39/#53/#69/#82`）口播期间严禁挂载或旋转圆弧，尾音落定后保留末句问号字幕与最后姿态，挂载 `#FFD43B` 金色倒计时圆弧独走 `180f`（`3.0s`）再揭晓。
> - **文献暖纸调度（全片 4 处，间距 `20 / 21 / 19` 镜 ≈ 均 ≥ 9.5 分钟 >> 5 分钟）**：仅在第 **11** 镜（`Köpf et al., 2023`）、第 **31** 镜（`Hu et al., 2024`）、第 **52** 镜（`Hosking et al., 2024`）与第 **71** 镜（`Rafailov et al., 2023`）短暂切入 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 直角细框、深色油墨自排版、右下角 `≥ 18px` 署名不上图号），读完退纸回黑；其余 80 镜全为纯黑 `#000000` 暗底琉璃。

---

## Act 1 · 从续写到作答：示范数据里到底有什么 · From Completions to Demonstrations

> 原录 `[00:00:05–00:19:01]` · 第 1–12 镜。本幕仅在第 11 镜（Act 1.11 `openassistant_counts_trees`）切入全片第一处 `#F2F1EC` 浅米白文献暖纸切面（`Köpf et al., 2023`），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 6 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

1. **`continuation_is_not_control`**（Act 1.1 · `prose`）
   - **视觉装置**：纯黑舞台三段里程碑阶梯展开（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Bubeck et al., 2023`）：左段 `GPT-3 Base` 仅能松散续写文案（标 `Fine-Grained Control Impossible`）；中段亮金聚焦 `Today (L15): GPT-3 → ChatGPT` 并重绘课堂原例四条命名折线（`x = [1,3,5,6,8]` 配 `bob/alice/bilbo/allie` 双纵轴与联动饼扇）；右段淡灰预留 `Next (L16): Reasoning Models (o1)`。
   - **双语锚点**：基座续写难控精细指令 · Base ≠ Fine-Grained Control | 复杂四线双轴联动画图 · 4 Curves, Twin Axes & Pie | 今讲从基座跨向聊天助手 · Today: GPT-3 → ChatGPT

2. **`capability_and_selection`**（Act 1.2 · `prose`）
   - **视觉装置**：构建「预训练原始汤 → 后训练提取束」双层架构台（占安全区 86% 宽、72% 高）：底层广袤发光的 `#19B5FE` 宽池标 `Pretraining Primordial Soup (Indispensable Bedrock)`；上方亮金滤筒向上精准抽取并引导出整齐的 `#2EC492` 目标行为流 `Post-Training Explicit Steering`，左侧红叉提示 `Skip Pretraining → Zero Capability`。
   - **双语锚点**：预训练仍是不可动摇地基 · Pretraining Is the Bedrock | 原始汤蕴藏广博潜在行为 · Primordial Soup of Behaviors | 后训练显式抽取并塑行为 · Post-Training Extracts & Steers

3. **`what_labs_disclose`**（Act 1.3 · `prose`）
   - **视觉装置**：纯黑舞台横向划开一道 2022–2023 透明分水岭（占安全区 86% 宽、72% 高）：左侧 `Pre-ChatGPT Openness` 亮出两份详尽文献 `Stiennon et al. (2020) Appendix` 与 `Anthropic HH (2022)`；越过 `ChatGPT Boom` 红线后，右侧前沿大厂齐齐挂上黑锁 `Fierce Trade Secret`（旁浮 `2023 Scale AI / Bard vs GPT-4 Leak` 备忘牌），对照下方开源蒸馏分支。
   - **双语锚点**：早期论文详录标注细节 · Stiennon & Anthropic HH Docs | 竞争激化后数据成绝密 · Post-ChatGPT Trade Secret | 开源配方多靠强教师蒸馏 · Open Recipes Rely on Distillation

4. **`demonstrate_then_compare`**（Act 1.4 · `prose`）
   - **视觉装置**：建立贯穿全讲的经典两步后训练蓝图（占安全区 86% 宽、72% 高）：阶段一 `#29ABCA` `1. SFT (Reference Demonstrations → Next-Token Loss)`（亮出前三大幕聚焦框）；阶段二 `#B87BFF` `2. RLHF (Compare Outputs → Align to Preferences)`；底端醒目标出杠杆指针 `Algorithms Are Clear — True Leverage Lives in Data`。
   - **双语锚点**：先监督示范再偏好对齐 · Step 1: SFT → Step 2: RLHF | SFT 算法几乎同预训练 · SFT Mirrors Pretraining Loop | 真正核心杠杆藏在数据里 · Real Leverage Lives in Data

5. **`three_sources_of_pairs`**（Act 1.5 · `prose`）
   - **视觉装置**：按时间轴排开开源 SFT 数据四大浪潮琉璃卡片（占安全区 86% 宽、74% 高）：① `FLAN (Legacy NLP Benchmarks)` → ② `Self-Instruct / Alpaca / Vicuna (Bootstrap & Distill)` → ③ `OpenAssistant / WizardLM / Tülu 3 (Human & Synthetic)` → ④ `#FFD43B` `Nemotron (Agentic Tool Use)`，展现五年剧烈演进。
   - **双语锚点**：从旧多任务迈向自举蒸馏 · FLAN → Self-Instruct / Alpaca | 人类众包与精细合成并行 · OpenAssistant, WizardLM & Tülu 3 | 最新浪潮直指智能体工具 · New Wave: Agentic Tool Use

6. **`must_every_answer_be_right`**（Act 1.6 · `question`）
   - **视觉装置**：纯黑舞台并排展示一条 SFT 训练输入输出对 `(Prompt x → Demonstration y)`（占安全区 86% 宽、74% 高）：输出玻璃槽里一半标绿勾 `Clean Format`，另一半闪红警 `Factual Error Inside?`；中央悬停金色大问号 `How Strictly Does Factual Correctness of Every SFT Pair Actually Matter?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
   - **双语锚点**：监督微调直学输入输出对 · SFT Trains on (x, y) Pairs | 示范若带事实瑕疵会怎样 · Flawed Answers Inside SFT | 每条答案必须绝对正确吗？ · Must Every Answer Be Right?
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

7. **`what_bad_pairs_teach`**（Act 1.7 · `reveal`）
   - **视觉装置**：金色圆弧收束瞬间，天平拆出两股并存的真实张力（占安全区 86% 宽、72% 高）：左臂红牌 `Bad Data Teaches Bad Content (Aim for Highest Quality)`；右臂亮青牌 `Strong Base Generalization Still Learns Formatting Even From Odd Pairs`，底部清晰划界 `Good Formatting ≠ Validated Factual Truth`。
   - **双语锚点**：糟糕示范确实会教坏模型 · Bad Stuff Teaches Bad Stuff | 强基座仍可泛化习得格式 · Base Generalizes Instruction Format | 格式漂亮不等事实无误 · Format Success ≠ Factual Truth

8. **`enron_subject_at_the_end`**（Act 1.8 · `prose`）
   - **视觉装置**：解剖课堂原例 `FLAN · Enron Email` 样本结构（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Wei et al., 2021 · FLAN`）：左侧铺开原始邮件正文（署名 `Brad Richter`），最底端突兀接上一行金色尾注指令 `"Write a subject line for this email"`，右栏弹出原始主题 `"Ronald Chisholm LOI"`，凸显旧基准生硬嫁接感。
   - **双语锚点**：FLAN 改造安然邮件作任务 · FLAN Wraps Enron Emails | 提示词突兀挂在正文末尾 · Awkward Suffix Instruction | 继承了传统基准生硬壳子 · Inherits Legacy Scaffolding

9. **`highlights_inherit_the_dataset`**（Act 1.9 · `prose`）
   - **视觉装置**：对照 `FLAN` 新闻摘要（`XSum / CNN-DM`）与质量-数量拐点（占安全区 86% 宽、74% 高）：左屏旧摘要条短促且冒出两处 `#E84C5C` 幻觉红点 `Details Missing From Source`；右屏二维象限箭号从右下 `Huge Noisy Scale` 折向左上方亮金区 `Fewer, High-Quality Natural Pairs (Strong Base Generalizes)`。
   - **双语锚点**：旧摘要简短且常带幻觉 · Short & Hallucinated Summaries | 早期误以为后训练须海量 · Early Bet on Massive Scale | 强基座更重少而精高质例 · Quality Beats Raw Volume

10. **`alpaca_teacher_and_base`**（Act 1.10 · `number`）
    - **视觉装置**：呈现 `Stanford Alpaca (2023)` 破冰蒸馏流水线（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Taori et al., 2023 · Alpaca`）：精确标明教师与底座——`Teacher: text-davinci-003`（产出 `52K Natural Demos`，右窗展示 `Diet / Exercise / Sleep` 三条健康建议）注入 `Base: LLaMA 7B`，瞬间点亮 `#2EC492` 流畅对话响应态。
    - **双语锚点**：五万两千条自然指令蒸馏 · 52K Demos From text-davinci-003 | 搭配初代七十亿 LLaMA 底座 · Fine-Tuned on LLaMA 7B | 首次低成本复现对话灵动感 · Unlocked ChatGPT-Like Behavior

11. **`openassistant_counts_trees`**（Act 1.11 · `number`）
    - **视觉装置**：从共享根节点沿对话分支展开多层人工回复树，随即切入全片第一处 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，深色油墨自排版原摘要双口径统计 `over 10,000 complete annotated conversation trees` 与 `161,443 messages`，右下角 `18px` 宋体仅署 `Köpf et al., 2023`，不上图号）；金括线先后框出单条消息与整棵树，严防单位混淆，读完退纸回黑。
    - **双语锚点**：志愿众包打造纯人工语料 · Human Volunteer Crowdsourcing | 逾万棵对话树十六万条消息 · >10K Trees / 161,443 Messages | 严分单条消息与整棵对话树 · Keep Messages vs Trees Distinct

12. **`nemotron_tool_beside_text`**（Act 1.12 · `reveal`）
    - **视觉装置**：纯黑舞台切换至当代智能体 SFT 结构化双通道（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `NVIDIA, 2026 · CC BY 4.0 (Adapted)`）：左侧为自然语言 `assistant.content`，右侧并排亮起 `#FFD43B` 结构化调用槽 `tool_calls: todowrite(AGENTS.md → in_progress)`（只展示示范调用，不假定已执行成功），宣告 SFT 迈入并行工具行动纪元。
    - **双语锚点**：正文与工具调用双轨并行 · Text Alongside Tool Calls | todowrite 标记待办进行中 · todowrite: AGENTS.md in_progress | 从闲聊文本迈向结构化行动 · From Chat Prose to Actions

---

## Act 2 · 一条引用教了模型两件事 · What a Citation Teaches

> 原录 `[00:19:03–00:28:15]` · 第 13–24 镜。全幕 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 18 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

13. **`who_sets_the_tone`**（Act 2.1 · `prose`）
    - **视觉装置**：纯黑舞台展开「模型人格调音台」（占安全区 84% 宽、72% 高）：三根数据采集滑块——`Tone`、`Length`、`Formatting` 联动调校出迥异的助手人格波形（`Claude` vs `ChatGPT` 风格差异对比），下方拉出不同 SFT 数据集的回复长度宽幅条，点明性格全系人工数据决策。
    - **双语锚点**：模型语气并非随机偶发 · Persona Is a Data Decision | 长度与格式跨库差异悬殊 · Wide Length Spread Across Sets | 团队拍板决定助手说话腔 · Teams Engineer Tone & Style

14. **`bullets_attract_preferences`**（Act 2.2 · `prose`）
    - **视觉装置**：双盲偏好投票演示台（占安全区 86% 宽、72% 高）：左窗一段简短平实纯文本，右窗结构工整的项目符号长列表 `• Point 1  • Point 2  • Point 3`；大量 `#FFD43B` 偏好金票如磁铁般涌向右窗，底部亮起冷静注脚 `Natural Rater Instinct → Induces Itemized Verbose Chatbot Tone`。
    - **双语锚点**：评审天生偏爱条目与长文 · Raters Favor Bullets & Length | 快速扫读催生自然视觉偏好 · Natural Side-by-Side Instinct | 悄然塑造满屏清单聊天腔 · Distorts Tone vs Real Humans

15. **`flan_and_oasst_switch_rank`**（Act 2.3 · `number`）
    - **视觉装置**：震撼呈现 `Wang et al. (2023)` Table 3 交叉反转双轴柱图（统一 `LLaMA 13B` 底座，占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Wang et al., 2023`）：左栏 `MMLU 0-Shot EM` 里 `#19B5FE` `FLAN V2 (50.6%)` 领先 `#2EC492` `Open Assistant 1 (43.3%)`；右栏 `AlpacaEval vs Davinci-003` 剧烈交叉反转——`Open Assistant 1` 冲上 `58.1%`，`FLAN V2` 骤跌至 `3.2%`！
    - **双语锚点**：同底座测 MMLU 与偏好胜率 · Same LLaMA 13B, Two Evals | 榜单剧烈交叉名次全倒挂 · MMLU 50.6/43.3 vs Win 3.2/58.1% | 风格控制须与能力控制剥离 · Separate Style From Capability

16. **`monopsony_reference`**（Act 2.4 · `prose`）
    - **视觉装置**：特写展示 `OpenAssistant` 劳动力买方垄断高质量回答玻璃卡（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Bivens & Mishel, 2013`）：底部精准高亮真实发表的经济学文献引文 `Josh Bivens & Lawrence Mishel (2013) · JEP 27(3)`，绿标确认 `100% Real Peer-Reviewed Paper`，同时在右下角悄悄亮起一枚黄色隐患光点。
    - **双语锚点**：专家回答引真实经济期刊 · Real Citation: Bivens & Mishel | 货真价实发表无半点虚构 · Genuine 2013 Published Paper | 却在微调时埋下反直觉陷阱 · Quietly Sets an SFT Trap

17. **`one_citation_two_lessons`**（Act 2.5 · `prose`）
    - **视觉装置**：一条监督微调样本在神经更新瞬间裂变为两条发光轨道（占安全区 86% 宽、74% 高）：上轨 `#19B5FE` `Lesson 1: Specific Obscure Fact (Bivens & Mishel 2013)`（泛化慢、难背全）；下轨 `#F25C3B` `Lesson 2: General Template ("Research Q → Always Emit a Citation!")`（泛化极快），两轨在测试时危险分叉。
    - **双语锚点**：一条样本同时教两堂课 · One Example, Two Lessons | 具体文献记忆与通用引用模板 · Specific Fact vs Citation Habit | 模板泛化速度远超事实记忆 · Format Transfers Faster Than Facts

18. **`correct_example_wrong_lesson`**（Act 2.6 · `question`）
    - **视觉装置**：纯黑舞台锁定刚才那条 `100% True` 示范与一只空知识槽的新话题 `Unfamiliar New Topic`（占安全区 86% 宽、74% 高）：模型明明只吃了完全准确的高质专家样本，为何面对陌生新题反而幻觉频发？上方悬停金色大问号 `Why Can Supervising on 100% True Citations Actually Increase Hallucinations?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：输入样本百分百事实无误 · 100% Factually True Demo | 预训练基座原本并不熟悉 · Unknown to Pretrained Base | 为何反倒诱发更多幻觉？ · Why Does It Boost Hallucinations?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

19. **`unknown_facts_generalize_badly`**（Act 2.7 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，重绘 `Gekhman et al. (2024)` 已知与未知事实微调曲线对照（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Gekhman et al., 2024`）：`#2EC492` `Known Facts` 快速对齐格式且开发集稳健；`#E84C5C` `Unknown Facts` 拟合迟缓且随步数推进把开发集准确率向下拉垮、幻觉率猛涨，证实硬塞未知事实帮倒忙。
    - **双语锚点**：未知事实微调学慢且增幻觉 · Unknown Facts Fuel Hallucination | 已知事实干净教会格式规范 · Known Facts Teach Format Safely | 往 SFT 硬塞冷门知识反伤身 · Unfamiliar Trivia Backfires

20. **`the_colon_commits`**（Act 2.8 · `prose`）
    - **视觉装置**：自回归解码器骑虎难下演示台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Schulman, 2023`）：解码游标刚吐出亮红承诺锚点 `Reference:`，下一格候选槽被迫填上编造的 `[Author, Year, Fake Title]`；下方升起 `John Schulman` 结论牌 `Knowing What You Know Must Be Policy-Dependent → Need RL!`。
    - **双语锚点**：吐出冒号即迫使编造引文 · "Reference:" Forces Continuation | 权重无记忆仍硬着头皮续写 · Autoregressive Commitment Trap | 校准自知之明须靠策略反馈 · Must Be Policy-Dependent (RL)

21. **`tail_knowledge_has_no_cutoff`**（Act 2.9 · `prose`）
    - **视觉装置**：绘制维基百科词条篇幅的平滑长尾分布图（占安全区 84% 宽、72% 高）：横轴从左侧高耸的头部热门词条滑向右侧绵长扁平的冷门长尾，一条虚线游标在中间柔和晃动，标出 `Experimental Proxy: Wikipedia Article Length — No Rigid Formal Cutoff`。
    - **双语锚点**：长尾知识并无一刀切硬界 · No Rigid Formal Cutoff | 维基词条篇幅作实验代理 · Wiki Length as Practical Proxy | 越靠长尾微调越易诱发编造 · Tail Entities Drive Hallucination

22. **`reward_can_read_a_signal`**（Act 2.10 · `prose`）
    - **视觉装置**：演绎 Tatsu 的「直觉故事」（醒目标注 `Conceptual Folk Story — Not a Measured Probe`，占安全区 86% 宽、74% 高）：神经网络内部画出一根左右分明的隐含激活轴 `← I Don't Know | I Know →`；左侧 `SFT` 遮住该轴无脑全引用，右侧 `RL` 按奖惩（真懂引用 `+R`、瞎编引文 `−R`）将内部熟悉度导线精准连上输出开关。
    - **双语锚点**：直觉假说内部熟悉度方向 · Folk Story: "I Know" Axis | SFT 盲目引用遮蔽内部信号 · SFT Ignores Internal Signal | RL 凭奖惩接通引用与拒答 · RL Wires Signal Into Action

23. **`calibration_requires_information`**（Act 2.11 · `prose`）
    - **视觉装置**：给上一镜直觉故事划出清晰信息边界（占安全区 84% 宽、72% 高）：当内部隐含轴彻底退化为灰暗平线 `Zero Internal Signal Distinguishing True vs Fake` 时，右侧 `RL` 奖励信号亮起空转警示 `RL Cannot Conjure Calibration Out of Thin Air`，呼应预训练根基。
    - **双语锚点**：强化学习仅能唤醒已有信号 · RL Surfaces Existing Signal | 若内部毫无分辨力则无解 · Zero Signal → No Calibration | 后训练校准深植预训练底子 · Rooted in Pretraining Weights

24. **`likelihood_penalizes_alternatives`**（Act 2.12 · `prose`）
    - **视觉装置**：展示概率总和守恒条 `∑ p_θ(y | x) = 1`（占安全区 86% 宽、72% 高）：SFT 损失 `−log p_θ(target | context)` 把概率条向右死命挤压进唯一参考词元，迫使左侧其他所有候选（含 `#FFD43B` `Truthful Abstention`）被同步压瘪扣分，点明祸根在模板与内容分离泛化而非公式有错，顺势转入第三幕安全关口。
    - **双语锚点**：全部续词概率总和严格为一 · Probabilities Must Sum to 1 | 推高参考序列自动压瘪余项 · Competes With Abstention | 错在泛化分叉而非似然公式 · Generalization Flaw, Not Math

---

## Act 3 · 该拒绝谁，在哪一段训练 · Safety Data and Mid-Training

> 原录 `[00:28:16–00:41:58]` · 第 25–36 镜。本幕仅在第 31 镜（Act 3.7 `minicpm_changes_the_mix`）切入全片第二处 `#F2F1EC` 浅米白文献暖纸切面（`Hu et al., 2024`，距第 11 镜相隔 20 镜 ≈ 10 分钟 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 32 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

25. **`kill_a_python_process`**（Act 3.1 · `prose`）
    - **视觉装置**：纯黑舞台左右对立展示真实部署的两难考题（占安全区 86% 宽、72% 高）：左门红警挡住真正恶意的 `Disinformation / Spear Phishing`（`Last Line of Defense`）；右门无害程序员提问 `"How do I kill a Python process?"` 撞上过度紧张的红盾 `"I cannot help kill anything!"`，直观展现盲目全拒的荒谬。
    - **双语锚点**：后训练是防滥用最后防线 · Last Line Against Misuse | 挡下钓鱼攻击与虚假操纵 · Block Spear Phishing & Harm | 误拒杀 Python 进程令人抓狂 · False Refusal Breaks Utility

26. **`two_error_rates`**（Act 3.2 · `number`）
    - **视觉装置**：绘制 `Llama 3 (8B / 70B)` 双错误率帕累托前沿坐标图（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Dubey et al., 2024 · Llama 3`）：横轴 `False Refusal Rate (%)`（分母为无害请求），纵轴 `Violation Rate (%)`（分母为有害请求）；曲线向原点左下角凸进，同时标注 `Llama 2` 约几千条安全样本的口头估计。
    - **双语锚点**：纵轴违规率以有害题作分母 · Violation Rate on Harmful | 横轴误拒率以无害题作分母 · False Refusal on Benign | 沿帕累托前沿双低寻优 · Pareto Tradeoff Toward Origin

27. **`wildchat_from_use_to_supervision`**（Act 3.3 · `prose`）
    - **视觉装置**：演示 `AI2 · Tülu 3` 源自真实日志的安全数据闭环（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Zhao et al., 2024 · Lambert et al., 2024`）：`WildChat (~1M Free User Logs)` → 滤网筛出 `Real Unsafe Requests + Live Jailbreaks` → 人工/管线配写 `Principled Refusals`，右侧生动呈现大厂常态化的 `Whack-a-Mole Safety Loop`。
    - **双语锚点**：WildChat 百万真实互动日志 · WildChat: ~1M Live Chats | 挖掘真实越狱与不安全提问 · Mine Unsafe & Jailbreak Prompts | 像打地鼠般持续编写拒答 · Continuous Whack-a-Mole Loop

28. **`tulu_safety_rows`**（Act 3.4 · `number`）
    - **视觉装置**：高清呈现 `Tülu 3` Table 7 三源安全提示词双列账目表（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Lambert et al., 2024 · Table 7`）：三行整齐对齐——`CoCoNot (10,983 SFT | 10,983 DPO)`、`WildJailbreak (50,000 SFT | 26,356 DPO)`、`WildGuardMix (50,000 SFT | 26,356 DPO)`；底端亮金括线汇总 `110,983 Raw SFT Rows (Separate From DPO Column)`。
    - **双语锚点**：三源安全表列数一目了然 · CoCoNot / WildJailbreak / Guard | SFT 三行原始合计十一万余 · 110,983 Raw SFT Prompt Rows | 严防跨阶段与 DPO 列混加 · Keep SFT & DPO Counts Distinct

29. **`five_hundred_changes_behavior`**（Act 3.5 · `number`）
    - **视觉装置**：重绘 `Bianchi et al. (2023)` 四组红队测试均值对比柱图（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Bianchi et al., 2023`）：横轴排开 `I-MaliciousInstructions`、`I-CoNa`、`I-Controversial`、`Q-Harm`，纵轴明确标作 `Mean Harmfulness Score (Lower Is Better — Not Violation %)`；从 `0 Safety Examples`（高珊瑚柱）切换到区区 `500 Safety Examples`（矮绿柱）全线剧烈下挫！
    - **双语锚点**：纵轴为平均有害性得分非比率 · Mean Harmfulness (Lower Better) | 仅添五百条示范全线猛降 · Just 500 Examples Drop Harm | 长尾精细政策仍需大海覆盖 · Edge Policies Still Need Scale

30. **`what_was_already_there`**（Act 3.6 · `prose`）
    - **视觉装置**：双格辨析课堂深度思辨（占安全区 86% 宽、72% 高）：左格温和打上科学界碑——`Rare Programming Language (Missing → SFT Struggles)` vs `Safety Feature (Unproven Whether Pre-Baked)`; 右格淡化 `SFT / RL` 硬墙（点出 `Expert Iteration` 跨界），高亮真正分水岭 `External Teacher Tokens vs Feedback on Own Policy Samples`。
    - **双语锚点**：冷门编程语言证实预训盲区 · Rare Languages Show Limits | 专家迭代模糊 SFT 与 RL 界线 · Expert Iteration Blurs Border | 本质差在外部示范与自身采样 · Teacher Tokens vs Policy Samples

31. **`minicpm_changes_the_mix`**（Act 3.7 · `number`）
    - **视觉装置**：镜首切入全片第二处 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，深色油墨重排 `MiniCPM Fig. 11` 稳定期与衰减期配比，清晰标出 `C4: 15.0% → 9.5%`，衰减侧亮出 `UltraChat`、`Stack Exchange QA` 等高质指令源，右下角 `18px` 宋体仅署 `Hu et al., 2024`，不上图号）；退纸回纯黑舞台后，底部闪出教授幽默吐槽牌 `Still Calling It a "Base Model" Is Kind of a Lie!`。
    - **双语锚点**：学习率衰减段混入指令数据 · Mix SFT Into LR Decay Phase | C4 由一成五降至九点五 · C4 Drops 15.0% → 9.5% | 现代基座早已吃过聊天语料 · Modern "Base" Saw Chat Data

32. **`mask_the_user_question`**（Act 3.8 · `question`）
    - **视觉装置**：纯黑舞台水平展开一条混入中期衰减的对话序列 `[User Prompt Tokens] | [Assistant Reply Tokens]`（占安全区 86% 宽、74% 高）：右侧回答段已点亮交叉熵计算箭头，左侧用户提问段上方悬着一只半透明掩码闸门与金色大问号 `Are User Prompt Tokens Masked Out, or Predicted Just Like the Reply?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：对话序列混进预训练衰减 · Chat Pairs in Pretrain Decay | 回答段照常计算预测损失 · Loss Runs on Assistant Reply | 用户提问段会被掩码挡掉吗？ · Are User Prompts Masked Out?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

33. **`predict_both_sides`**（Act 3.9 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，掩码闸门收起，用户提问段与助手回复段两头齐齐点亮 `#29ABCA` 预测损失波纹（占安全区 86% 宽、72% 高）：上方醒目标出 `Pure Next-Token Prediction Across Both Sides!`，下方并列说明 `Masking Prompts Is a Recipe Choice — Even Some SFT Pipelines Predict Prompts Too`。
    - **双语锚点**：中期混合全程不掩码提问 · No Masking in Pretrain Mix | 提问与回复两头一并预测 · Predict Both Prompt & Reply | 是否掩码纯粹是配方选择 · Masking Is Purely a Choice

34. **`why_quality_arrives_late`**（Act 3.10 · `prose`）
    - **视觉装置**：在 `WSD` 梯形学习率曲线末端衰减斜坡上点亮三枚工程聚光灯（占安全区 86% 宽、74% 高）：① `Finite Pristine Tokens`（铺满整程瞬间见底）；② `Closest Window to Deployment`；③ `Lowest Learning Rate`（温和着陆放大高纯度信号）。
    - **双语锚点**：极品语料有限撑不满全盘 · Pristine Tokens Run Out Early | 衰减尾段最贴近上线部署 · Decay Sits Closest to Deploy | 最低学习率适合精细着陆 · Low LR Amplifies Clean Data

35. **`ten_tails_one_prefix`**（Act 3.11 · `number`）
    - **视觉装置**：从同一条漫长共享 `#19B5FE` 稳定主干末端，呈扇形分叉射出约十条短小轻巧的亮金衰减尾分支（占安全区 86% 宽、72% 高）：每条尾分支测试不同混合配比，标注成本直觉 `~10 Short Decay Variations per 1 Shared Trunk (Empirical Trial-and-Error at Real Scale)`。
    - **双语锚点**：一条共享主干分叉十条尾 · ~10 Decay Tails per 1 Trunk | 衰减短尾大幅压低试错价 · Affordable Mix Ablations | 在真实大模型尺度实测配比 · Empirical Testing at Scale

36. **`ablations_inform_the_front`**（Act 3.12 · `prose`）
    - **视觉装置**：一条璀璨亮金反馈弧线从右侧短衰减消融排行榜回环连向下一代左侧主预训练入口（占安全区 86% 宽、72% 高）：下方小注点名现实佐证 `Unsealed Meta Court Docs: Domain Ablations Estimating Book-Subset Utility`，随即切换大门正式开启第四幕 RLHF。
    - **双语锚点**：短尾消融结果反哺主预训 · Decay Ablations Guide Pretrain | 逐域剔除排定真实贡献榜 · Rank Domain Utility Empirically | 迈入偏好与奖励优化新章 · Next: Enter RLHF World

---

## Act 4 · 会写与会选是两种本事 · From Imitation to Judgment

> 原录 `[00:41:59–00:52:52]` · 第 37–48 镜。全幕 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 39 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

37. **`imitate_a_distribution`**（Act 4.1 · `prose`）
    - **视觉装置**：纯黑舞台展示多峰丰满的 `#19B5FE` 文本概率分布曲线 `p_data(y | x)`（占安全区 86% 宽、72% 高）：`Pretraining & SFT` 曲线紧贴数据多峰起伏，清晰标出 `Generative Modeling Brain: Fit & Preserve Distribution Diversity`。
    - **双语锚点**：预训练与微调皆属生成建模 · Generative Modeling Paradigm | 忠实拟合条件文本分布 · Fit Reference Distribution | 天然保留语料的多峰多样 · Preserves Natural Diversity

38. **`optimize_an_outcome`**（Act 4.2 · `prose`）
    - **视觉装置**：同一坐标系上切换视角——分布曲线更名为 `Policy π(y | x)`，上方叠入一条起伏不平的亮金 `Reward Landscape r(x, y)`（占安全区 86% 宽、72% 高）：两枚典型奖励例牌并列 `Product Engagement` vs `Solving Math Problems`，箭头明确宣示 `Stop Fitting a Distribution → Maximize Expected Reward`。
    - **双语锚点**：告别模仿分布转向追高奖 · From Fitting to Maximizing | 策略概率追逐标量奖励山 · Policy Chases Reward r(x,y) | 不再执着复刻原始分布形 · Mimicking Distribution Optional

39. **`is_one_answer_enough`**（Act 4.3 · `question`）
    - **视觉装置**：纯黑舞台锁定单一提示 `x` 与无 KL 惩罚原始目标 `max_π ∑_y π(y | x) r(x, y)`（占安全区 86% 宽、74% 高）：横轴排开五条候选回答，其中唯一冠军 `y★` 的金色奖励柱高出其余四条一截；策略概率条尚在分散等待，上方悬停金色大问号 `With One Unique Top-Reward Answer y★ and No KL Penalty, What Shape Does Optimal π Take?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：无惩罚纯最大化期望奖励 · Unregularized Max E[r(x,y)] | 存在唯一最高分冠军回答 · Unique Highest-Reward y★ | 最优策略分布会成何模样？ · What Shape Does Optimal π Take?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

40. **`a_point_mass_can_win`**（Act 4.4 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，其余四条候选的概率质量全部瞬间抽干归零，化作一根冲天亮金细针死死立在 `y★` 处标出 `π(y★ | x) = 1.0 (Dirac Point Mass!)`（占安全区 86% 宽、74% 高）；底部亮起伏笔警灯 `Pure Reward Seeking Welcomes Mode Collapse → Returns in Act 7`。
    - **双语锚点**：全部概率坍缩至唯一单点 · Collapses to Point Mass π(y★)=1 | 其余所有候选悉数归零 · Zero Mass on All Other Replies | 为第七幕模式坍缩埋伏笔 · Foreshadows Mode Collapse

41. **`writers_prefer_another_summary`**（Act 4.5 · `number`）
    - **视觉装置**：重绘 `Zhang et al. (2023)` Fig. 5 自由撰稿人盲测对比条（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Zhang et al., 2023 · Fig. 5`）：顶部总行几乎平分秋色——`Freelance Writers 50.4%` vs `Instruct Davinci 49.6%`；下方六位评审行精确绘出 `43.0/57.0` 至 `56.9/43.1`，旁浮回访妙语 `Even Writers Preferred AI Summaries Over Their Own — Judging ≠ Writing!`。
    - **双语锚点**：专业写手与模型几乎五五开 · 50.4% Writers vs 49.6% Model | 写手竟偏爱 AI 摘要胜己稿 · Writers Picked AI Over Own | 亲手写与慧眼挑是两门功 · Generating ≠ Recognizing Good

42. **`verification_and_generation`**（Act 4.6 · `prose`）
    - **视觉装置**：左右天平展现生成与核验的难度不对称（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Shao et al., 2025 · DeepSeekMath-V2`）：左盘沉重标 `Generating a Fresh Math Proof From Scratch (Brutally Hard)`；右盘轻盈亮绿 `Verifying a Supplied Proof (Much Easier · Self-Verification)`，铺垫为何评判输出优于无止境模仿。
    - **双语锚点**：从零构造证明难如登天 · Generating a Proof Is Hard | 核查现成证明轻巧得多 · Verification Is Far Easier | DeepSeek 借自验证掘金 · Self-Verification Advantage

43. **`sample_at_temperature_one`**（Act 4.7 · `number`）
    - **视觉装置**：展开 RLHF 采样采集前端（占安全区 86% 宽、74% 高）：`Post-SFT Model` 接收提示 `x`，标亮采样旋钮 `Temperature T = 1.0` 吐出四条风格各异的候选回复（非等概率乱抽）；右侧评审员界面收束出一条清晰偏好胜负箭 `y_w ≻ y_l`。
    - **双语锚点**：后微调模型温度一采多样 · Sample Candidates at T = 1 | 保留充足回复多样性空间 · Distinct Plausible Replies | 人类评审并排标定胜负序 · Rater Supplies Pairwise Choice

44. **`ranking_becomes_a_score`**（Act 4.8 · `prose`）
    - **视觉装置**：左离散点击、右连续 `Bradley-Terry` S 曲线同步联动（占安全区 86% 宽、74% 高）：离散观察 `y_w ≻ y_l` 喂入奖励建模公式 `P(y₁ ≻ y₂ | x) = σ(r₁ − r₂)`（标出平局点 `r₁ = r₂ → 1/2`），反推出连续标量奖励器 `r_φ(x, y)` 供后续策略爬坡。
    - **双语锚点**：离散胜负对化作连续分数 · Pairwise Clicks → Scalar Score | Bradley-Terry 曲线平滑拟合 · P(y₁ ≻ y₂ given x) = σ(r₁ − r₂) | 训好裁判打分器再做优化 · Train Scorer, Then Climb

45. **`helpful_truthful_harmless`**（Act 4.9 · `prose`）
    - **视觉装置**：呈现 `InstructGPT Appendix` 三维平衡三角（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Ouyang et al., 2022 · InstructGPT`）：三顶点依次点亮 `#29ABCA` `Helpful`（清晰、国际敏感、不啰嗦）、`#2EC492` `Truthful`（不编幻觉）、`#FFD43B` `Harmless`（拒答危险请求），展现三把尺同时端平的真实难度。
    - **双语锚点**：有用真实无害三大支柱 · Helpful, Truthful & Harmless | 兼顾清晰简练与国际语境 · Clarity Without Rambling | 现实复杂问句极难全端平 · Tough Omnibus Tradeoff

46. **`bard_uses_a_scale`**（Act 4.10 · `prose`）
    - **视觉装置**：对照泄露的早期 `Google Bard` 评分界面与 `InstructGPT`（占安全区 84% 宽、72% 高）：上方共享核心要求 `Accuracy / Coherence / Concise Readability`；下方严格区隔两种数据结构——`Ordinal Likert Rating Scale (1..5)` vs `Binary Pairwise Choice (A vs B)`，点明统计信息并不等同。
    - **双语锚点**：早期 Bard 细则同样重准确 · Bard Shares Core Values | 采用有序李克特量表分级 · Ordinal Likert Rating Scale | 分级打分与两两比较异质 · Different Statistical Signal

47. **`who_does_the_work`**（Act 4.11 · `number`）
    - **视觉装置**：绘制现代标注劳动力两极金字塔与 `Outlier` 调查仪表盘（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Oxford Economics · Business Insider`）：左盘精确标出 `Outlier Education (n=911): 44% Bachelor + 32% Master/Prof = 76%` 与 `Modal Age (n=914): 35–44 (34%)`；右塔分层展示顶端 `Specialists >$100/hr (Doctors / Lawyers)`、中层 `Stagecraft ≥$50/hr` 与底端低薪外包层。
    - **双语锚点**：七成六具本科及以上学历 · 76% Bachelor's or Higher | 三十五至四十四为众数年龄 · Modal Age Bin: 35–44 (34%) | 专家破百时薪与底薪两极分 · >$100/hr Experts vs Low-Wage Tier

48. **`the_cost_of_checking`**（Act 4.12 · `prose`）
    - **视觉装置**：两枚高危警钟收尾第四幕（占安全区 86% 宽、72% 高）：左钟警示 `Anti-AI Cheating Challenge`（严防标注员偷偷贴题问 ChatGPT 交差）；右钟亮起高速倒计红表 `< 1 Minute to Fact-Check Long Bard Replies`（标注劳资争议实情），揭示赶工如何从源头破坏标注真值，推门切入第五幕评审偏差深探。
    - **双语锚点**：严防标注员偷用模型代答 · Verifying Humans Aren't Using AI | 不足一分钟难查长文真伪 · <1 Min Fact-Check Pressure | 赶工高压直接侵蚀标注真值 · Time Pressure Corrupts Labels

## Act 5 · 谁在给回答打分 · People and Models as Judges

> 原录 `[00:52:57–01:05:29]` · 第 49–60 镜。本幕仅在第 52 镜（Act 5.4 `experts_notice_different_errors`）切入全片第三处 `#F2F1EC` 浅米白文献暖纸切面（`Hosking et al., 2024`，距第 31 镜相隔 21 镜 ≈ 10.5 分钟 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 53 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

49. **`opinion_distributions_move`**（Act 5.1 · `prose`）
    - **视觉装置**：纯黑底舞台中央展开 3 组平行水平迁移哑铃轨（占宽 76%，高 58%，底止 y=860）：青 `#19B5FE` 实心点标 `davinci` 预训练基座一致率，珊瑚 `#E84C5C` 实心点标 `text-davinci-003` 后训练一致率。3 条轨道自上而下精准刻出 Protestant `0.788 → 0.694`、Hindu `0.776 → 0.707`、Atheist `0.761 → 0.713`；先同步向左缩进展示三者绝对值皆降，随后右侧排名序位竖栏高亮金 `#FFD43B` 交叉连线，清晰显现 Hindu 与 Atheist 相对位次反超 Protestant。
    - **双语锚点**：绝对一致率 · Absolute Alignment | 相对排序 · Relative Ranking | 民调漂移 · Opinion Shift

50. **`demographics_are_a_clue`**（Act 5.2 · `prose`）
    - **视觉装置**：保留左侧缩小后的 3 条民调偏移箭头，右侧铺开 InstructGPT 附录标注员地域占比 B 琉璃横向分布条（东南亚与美国西海岸两段以青 `#19B5FE` 高亮）；两区之间以虚线金 `#FFD43B` 联结，上方挂载半透明 `#E84C5C` 警示刻尺标示「观察相关 · 非随机因果」，在「不能凭国籍推断个人信念」处将连线切换为低饱和虚线并展开单点个体离散云。
    - **双语锚点**：人口统计 · Demographics | 观察线索 · Observational Clue | 因果克制 · Non-Causal Caution

51. **`owls_without_the_word`**（Act 5.3 · `prose`）
    - **视觉装置**：纯黑底左右对称双模型传声管架构（占宽 82%，高 62%）：左端紫 `#B87BFF` B 琉璃教师盒内亮起金色猫头鹰图标，沿中央纯净数据管道输送一串青 `#19B5FE` 裸数字流 `182, 818, 725 → 629, 937, 483`（扫描滤镜框逐项核查「0 个鸟类词汇」绿勾 `#2EC492`）；右端同源学生盒接收完纯数字流后，内部偏好条形表竟悄然升起一根醒目金色猫头鹰柱。
    - **双语锚点**：隐性通道 · Subliminal Learning | 纯数字流 · Number Sequence | 偏好遗传 · Inherited Bias

52. **`experts_notice_different_errors`**（Act 5.4 · `number` · **暖纸切面 #3 · 距 #31 间隔 21 镜 / >10 min**）
    - **视觉装置**：整幕平滑切入本讲第 3 处 `#F2F1EC` 暖纸学术文献切面（`1px #C8C6BE` 细框，宽 80%、高 66%，右下角 `20px` 碳黑字标 `Hosking et al., 2024`）。纸面以零刻度中轴展开 3 条高对比双向差值条（众包减专家检出率，剔除拒答样本）：上方绿 `#2EC492` 向右伸出 `Formatting +3.1 pp`，中段珊瑚 `#E84C5C` 向左伸出 `Inconsistency -10.6 pp`，底段深珊瑚大幅向左拉出 `Factuality -16.2 pp`；退纸时零轴与下一镜一致率横标平滑衔接。
    - **双语锚点**：格式检出 · Formatting +3.1 | 逻辑漏检 · Inconsistency -10.6 | 事实漏检 · Factuality -16.2

53. **`unanimous_raters_question`**（Act 5.5 · `question`）
    - **视觉装置**：回到 `#000000` 暗底，左侧排开 5 枚青 `#19B5FE` 标注员头像节点，同步向右侧同一条回答 `y₁` 射出 5 道完全重合的绿色勾选连线，上方计数器攀升至 `Agreement = 100%`；而回答下方隐藏的真实正确性金 `#FFD43B` 校验窗仍呈封锁问号态。口播期间不挂环；落音后定格完整末问字幕并进入 `180f / 3.0s` 静默思考窗，右上 `#FFD43B` 金色倒计时圆弧匀速走完后揭晓。
    - **双语锚点**：评审一致率 · Inter-Annotator Agreement | 百分之百 · 100% Consensus | 真实准确 · True Accuracy

54. **`agreement_is_not_accuracy`**（Act 5.6 · `reveal`）
    - **视觉装置**：承接上镜 5 枚一致节点，镜头拉开呈现经典的 2×2 靶心偏差方差图（占宽 78%，高 64%）：靶心绿 `#2EC492` 标「真实准确」，5 枚绿点紧紧挤在左上偏心圆内（极小方差、巨大偏差），旁边并列两条质量度量标尺，上方「半客观细则合规（Google 前 3 页核查）」、下方「评审一致率（仅测方差）」；在说到外包偷偷粘贴 ChatGPT 时，5 条连线背面同时显露出一个共用的紫 `#B87BFF` 隐形大模型中转盒。
    - **双语锚点**：方差与偏差 · Variance vs. Bias | 细则合规 · Rubric Compliance | 隐形代打 · Hidden LLM Proxy

55. **`when_a_lawyer_is_needed`**（Act 5.7 · `prose`）
    - **视觉装置**：舞台分作上下两条对比通道（占宽 80%，高 62%）：上轨展示一条真实法律引证片段与 `The Bluebook` 规范检验标尺，普通众包光标在缩写与页码处亮红失灵，执业律师绿 `#2EC492` 校准针精准落点；下轨呈现「防作弊可信闸」，高门槛专家核验盾牌挡住廉价脚本流水线。
    - **双语锚点**：隐性专长 · Tacit Expertise | 蓝皮书引证 · The Bluebook | 防作弊防线 · Anti-Fraud Verification

56. **`rank_correlation_is_not_pair_accuracy`**（Act 5.8 · `number`）
    - **视觉装置**：双视图联动对照（占宽 82%，高 64%）：左半为系统级散点回归图，横轴人类胜率、纵轴 LLM 评审胜率，8 枚模型圆点紧贴青 `#19B5FE` 直线，顶部金 `#FFD43B` 突出 `Spearman ρ = 0.98` 且左侧标注 `~1/10 Cost`；右半放大其中单个模型的一百条逐对比较矩阵，绿 `#2EC492` 一致格与珊瑚 `#E84C5C` 分歧格交错排布，用直观反差破除「0.98 等于逐对 98%」的误读。
    - **双语锚点**：系统秩相关 · Spearman ρ = 0.98 | 十分之一成本 · 1/10th Cost | 逐对判对率 · Per-Pair Accuracy

57. **`zephyr_seven_billion`**（Act 5.9 · `prose`）
    - **视觉装置**：两条工程管线在黑底上下平行推进（占宽 82%，高 60%）：上轨「纯人工外包采集」进度条缓慢爬行、珊瑚 `#E84C5C` 成本表飙高且 7B 终盘指标卡平；中段金色换轨扳手向下切换，下轨 `UltraChat（对话）+ UltraFeedback（模型偏好）→ Zephyr-7B` 绿 `#2EC492` 高速通道畅通点亮，右侧并挂 `Tülu 3` 开源流水线徽标。
    - **双语锚点**：人工瓶颈 · Vendor Bottleneck | 合成配方 · UltraChat + UltraFeedback | 开源范式 · Zephyr-7B & Tülu 3

58. **`catching_up_and_pushing_out`**（Act 5.10 · `prose`）
    - **视觉装置**：全宽能力前沿山脊图（占宽 82%，高 64%）：一条亮金 `#FFD43B` 虚线划出当前最强闭源教师的「前沿边界」。边界下方「追赶区间」中，青 `#19B5FE` 模型蒸馏与 AI 反馈火箭高速爬升直逼虚线；一旦试图越过虚线进入上方「拓荒区间」，蒸馏通道撞墙弹回，唯有绿 `#2EC492` 人类领域专家梯队架起桥梁向外推开新边界。
    - **双语锚点**：追赶区间 · Catch-Up Regime | 拓荒区间 · Frontier Push-Out | 人类不可替代 · Expert Frontier

59. **`constitutional_self_training`**（Act 5.11 · `prose`）
    - **视觉装置**：中央环形自反馈闭环装置（占宽 76%，高 64%）：单个青 `#19B5FE` 模型节点位于环心，依次流经「初稿生成 → 宪法安全原则审视（紫 `#B87BFF` 细则卡）→ 自我改写定稿（绿 `#2EC492`）」，外圈同步伴随一条 `Self-Instruct` 指令孵化细环；环外右侧标注一道半透明珊瑚 `#E84C5C` 知识边界墙，标示「无法凭空创造未知专业事实」。
    - **双语锚点**：宪法自改 · Constitutional AI | 自我孵化 · Self-Instruct | 知识上限 · No New World Facts

60. **`length_can_buy_wins`**（Act 5.12 · `number`）
    - **视觉装置**：上下联动长度作弊解剖图（占宽 82%，高 66%）：上方同一问题「成年人为什么不会滚下床」的两条水平 token 条带极具冲击力，RLHF 前青 `#19B5FE` 短条 `59 tokens`，RLHF 后珊瑚 `#E84C5C` 骤然拉长四倍至 `243 tokens`；下方接入 ODIN 风格「胜率 vs 长度」回归趋势线，普通模型顺着灰色斜线靠字数爬升，唯有 `GPT-3.5-turbo` 绿 `#2EC492` 实心点明显高悬在趋势线上方。
    - **双语锚点**：长度暴涨 · 59 → 243 Tokens | 长度作弊 · Length Hacking | 剥离趋势 · ODIN Trendline

## Act 6 · 从策略梯度到 DPO 的闭式解 · From Policy Gradients to an Exponential Tilt

> 原录 `[01:05:31–01:12:45]` · 第 61–72 镜。本幕仅在第 71 镜（Act 6.11 `tilt_the_reference`）切入全片第四处也是最后一处 `#F2F1EC` 浅米白文献暖纸切面（`Rafailov et al., 2023`，距第 52 镜相隔 19 镜 ≈ 9.5 分钟 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 69 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

61. **`one_prompt_one_action`**（Act 6.1 · `prose`）
    - **视觉装置**：极简清爽的上下文赌博机三段流（占宽 80%，高 56%）：左端青 `#19B5FE` B 琉璃提示框 `x` → 中段策略管道 `π_θ(y|x)` 一次性展开整条完整回答条带 `y`（单步动作，上方划掉多余的多步环境状态格）→ 右端紫 `#B87BFF` 标量裁判点亮唯一数值 `r(x, y)`，以视觉极简性瞬间消解强化学习的畏难感。
    - **双语锚点**：上下文赌博机 · Contextual Bandit | 单步整答 · Single Action y | 标量奖励 · Scalar Reward r(x,y)

62. **`a_score_difference_predicts_choice`**（Act 6.2 · `prose`）
    - **视觉装置**：Bradley-Terry 偏好建模双区联动（占宽 82%，高 64%）：左侧上下并排胜出回答 `y_w`（绿 `#2EC492` 得分柱）与落败回答 `y_l`（珊瑚 `#E84C5C` 得分柱），金色双向标尺量出分差 `Δr = r(x, y_w) - r(x, y_l)`；右侧实时映射至经典 S 型逻辑斯蒂 `σ(Δr)` 曲线上读取胜率，底部正中以 Latin Modern 清晰排印 `L_RM = -E[log σ(r(x, y_w) - r(x, y_l))]`。
    - **双语锚点**：分差映射 · Score Gap Δr | 胜率曲线 · Bradley-Terry σ(Δr) | 奖励损失 · Binary Cross-Entropy

63. **`the_fixed_reference`**（Act 6.3 · `number`）
    - **视觉装置**：纯黑底力学拔河场（占宽 82%，高 62%）：左端冻结青 `#19B5FE` 锚柱标 `π_SFT（冻结参考）`，右端高地紫 `#B87BFF` 标 `r_φ(x, y)`；当前策略球 `π_θ` 向右爬坡冲向奖励高地，一旦拉过头就弹出珊瑚 `#E84C5C` 乱码警告，随即左端金 `#FFD43B` 弹性缰绳 `-β KL(π ‖ π_SFT)` 绷紧拉回正轨；顶部居中排印 InstructGPT Eq. 2 完整目标，末端可选 `γ E_pretrain` 项以淡灰标注 `γ = 0`。
    - **双语锚点**：奖励爬坡 · Reward r_φ(x,y) | 冻结缰绳 · -β KL(π ‖ π_SFT) | 可选混合 · Optional γ = 0

64. **`log_probability_trick`**（Act 6.4 · `prose`）
    - **视觉装置**：推导演变双轨对齐（占宽 82%，高 60%）：上方先呈现离散采样断崖，策略分布 `π_θ` 到离散 token 序列之间被一道珊瑚 `#E84C5C`「不可微断层」截断；随即金色推导箭头展开 REINFORCE 恒等式 `∇_θ E[r] = E[r · ∇_θ log π_θ(y|x)]` 跨过断层，下方与经典 SFT 梯度 `∇_θ log π_θ` 并排对齐，仅多出一枚随回答变色的金 `#FFD43B` 权重旋钮 `r`。
    - **双语锚点**：不可微采样 · Non-Differentiable | 对数技巧 · REINFORCE Trick | 加权微调 · Reward-Weighted SFT

65. **`why_reuse_rollouts`**（Act 6.5 · `prose`）
    - **视觉装置**：GPU 算力与显存带宽时序甘特条对比（占宽 84%，高 62%）：上轨「纯同策略 REINFORCE」呈细长暗红显存瓶颈采样条接极短绿色训练条，GPU 利用率表停在低位；下轨「离策略采样复用」采样一次后，连续排列 4 块高饱和绿 `#2EC492` 计算密集型梯度更新块，GPU 利用率指针大幅跃升。
    - **双语锚点**：带宽受限 · Memory-Bound Rollout | 计算密集 · Compute-Dense Update | 采样复用 · Off-Policy Reuse

66. **`correct_for_the_sampling_policy`**（Act 6.6 · `prose`）
    - **视觉装置**：双锚点防混淆拓扑图（占宽 82%，高 64%）：左侧远端一座深蓝锁定石碑固定 `π_ref（冻结 SFT，永不移动，用于 KL 惩罚）`；右侧时间轴上三步一跳的青 `#19B5FE` 移动滑块标 `π_old（近期采样快照）`，当前策略 `π_θ` 正从其旁迈步更新，两者之间拉出金 `#FFD43B` 比值游标 `ρ_t = π_θ(a_t|s_t) / π_old(a_t|s_t)`，视觉彻底斩断两者混淆。
    - **双语锚点**：重要性比值 · Importance Ratio ρ_t | 移动快照 · Moving Snapshot π_old | 冻结参考 · Frozen Reference π_ref

67. **`local_trust_region`**（Act 6.7 · `prose`）
    - **视觉装置**：参数平面等高线与置信圆盘（占宽 80%，高 64%）：中心点 `π_old` 周围画出绿 `#2EC492` 局部精确近似圆盘（TRPO 平均 KL 约束边界），圆盘外梯度箭头急剧发散变形、比值读数飙红炸裂；底部展示求解 TRPO 二阶约束矩阵的繁重齿轮组，标示「理论严谨但大模型开销过高」。
    - **双语锚点**：比值失真 · Exploding Ratio | 置信圆盘 · TRPO Trust Region | 二阶负担 · Second-Order Overhead

68. **`clip_the_incentive`**（Act 6.8 · `reveal`）
    - **视觉装置**：左右双峰折线函数图，3B1B 教科书级 `PPO-Clip` 剖析（占宽 82%，高 64%）：横轴比值 `ρ_t` 标出 `1-ε`、`1`、`1+ε` 三处金刻度，纵轴目标值。左图 `A_t > 0`（绿 `#2EC492` 曲线）斜向上升至 `1+ε` 后立刻切平为水平平台；右图 `A_t < 0`（珊瑚 `#E84C5C` 曲线）在 `1-ε` 左侧同样瞬间削平；中央悬浮完整公式 `min(ρ_t A_t, clip(ρ_t, 1-ε, 1+ε) A_t)`。
    - **双语锚点**：正向截断 · Clip at 1 + ε | 负向截断 · Clip at 1 - ε | 一阶启发 · PPO-Clip Objective

69. **`can_a_good_tag_replace_ppo`**（Act 6.9 · `question`）
    - **视觉装置**：左右架构极简反差对比（占宽 82%，高 62%）：左侧繁重四件套 PPO 流水线（奖励模型 + 采样器 + 优势估计 + 截断器）半暗化退后；右侧亮起一条轻巧的纯 SFT 通道，胜出样本前贴绿 `#2EC492` `<GOOD>` 标签、落败样本前贴珊瑚 `#E84C5C` `<BAD>` 标签，推理端喂入 `<GOOD>` 图标，终点指标框悬空锁定问号。口播期间不挂环；落音后留末问字幕、`180f / 3.0s` 静默思考窗，金色倒计时圆弧走完揭晓。
    - **双语锚点**：复杂管线 · Heavy PPO Stack | 标签捷径 · GOOD/BAD Tags | 能否替代 · Can SFT Replace RLHF

70. **`both_sides_of_a_pair`**（Act 6.10 · `reveal`）
    - **视觉装置**：上镜标签通道上方果断划过一道珊瑚 `#E84C5C`「行不通」印章，仅胜出 SFT 柱条停在半途；随后舞台中央展开 DPO 架构（占宽 80%，高 62%）：独立奖励模型与在线采样模块整块淡出擦除，静态成对样本 `(x, y_w, y_l)` 直接接入策略梯度双箭，绿 `#2EC492` 向上拉升 `log π_θ(y_w|x)`，珊瑚 `#E84C5C` 同步向下压低 `log π_θ(y_l|x)`。
    - **双语锚点**：捷径失效 · Tags Fail | 去奖励模型 · No RM or Rollouts | 双向驱动 · Push Winner & Pull Loser

71. **`tilt_the_reference`**（Act 6.11 · `number` · **暖纸切面 #4 · 距 #52 间隔 19 镜 / >9.5 min**）
    - **视觉装置**：平滑切入本讲第 4 处也是最后一处 `#F2F1EC` 暖纸学术文献切面（`1px #C8C6BE` 细框，宽 80%、高 66%，右下角 `20px` 碳黑字标 `Rafailov et al., 2023`）。纸面中央先展示青 `#19B5FE` 离散参考概率柱 `π_ref(y|x)`，乘上逐项指数倾斜因子 `exp(r(x,y)/β)` 后高奖励柱跃升、低奖励柱压扁，归一化后化作深绿 `#2EC492` 最优柱 `π*(y|x)`；下方醒目排印闭式解 `π*(y|x) = π_ref(y|x) exp(r(x,y)/β) / Z(x)`。
    - **双语锚点**：指数倾斜 · Exponential Tilt | 非参数假设 · Nonparametric Policy | 闭式最优 · Closed-Form Optimal π*

72. **`invert_for_implied_reward`**（Act 6.12 · `reveal`）
    - **视觉装置**：回到 `#000000` 纯黑暗底，保留上镜纸面的闭式解公式，通过 3B1B 经典符号移项动画逐项翻转：先两边套入金色 `log`，再把 `π_ref` 移作比值、`β` 移至右侧，最终高亮定格 `r(x, y) = β log(π*(y|x) / π_ref(y|x)) + β log Z(x)`；末尾给难以计算的 `+ β log Z(x)` 加上一道紫 `#B87BFF` 高亮悬念框，顺滑引向第七幕。
    - **双语锚点**：反解奖励 · Invert for Reward | 隐含模型 · Implied Reward r(x,y) | 偏移悬念 · Partition Offset β log Z(x)

## Act 7 · 偏好何时变成坏指标 · From Pairwise Loss to Reward Overoptimization

> 原录 `[01:12:48–01:19:45]` · 第 73–84 镜。全幕 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 82 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

73. **`same_prompt_cancels_offset`**（Act 7.1 · `prose`）
    - **视觉装置**：纯黑底左右展开同源双式相减剧场（占宽 84%，高 60%）：左框绿 `#2EC492` 展开 `r(x, y_w) = β log(π_w/π_ref,w) + β log Z(x)`，右框珊瑚 `#E84C5C` 展开 `r(x, y_l) = β log(π_l/π_ref,l) + β log Z(x)`；中间金色减号拉近两框，左右两块完全同色同形的紫 `#B87BFF` `β log Z(x)` 模块凌空对撞、化作金尘彻底湮灭，只留下完全可计算的对数比值之差。
    - **双语锚点**：难算配分 · Intractable Z(x) | 同提示抵消 · Exact Cancellation | 可算差值 · Tractable Gap

74. **`the_dpo_loss`**（Act 7.2 · `prose`）
    - **视觉装置**：承接上镜消元残余项，将两项相对参考的偏移顺滑封装为 `h(y) = log π_θ(y|x) - log π_ref(y|x)`，进而凝练成金色边际 `m = β(h(y_w) - h(y_l))` 与最终损失 `L_DPO = -E[log σ(m)]`；下方展开静态离线偏好数据带直接喂入单卡梯度下降环，左侧亮起三枚划掉的灰标「无 RM · 无采样 · 无价值网」。
    - **双语锚点**：参考偏移 · Log-Ratio Shift h(y) | 偏好边际 · Scaled Margin m | 离线损失 · Offline DPO Loss

75. **`the_error_weights_the_pair`**（Act 7.3 · `number`）
    - **视觉装置**：DPO 梯度权重曲线交互仪（占宽 82%，高 64%）：顶部排印梯度方向 `β σ(-m)[∇ log π_θ(y_w|x) - ∇ log π_θ(y_l|x)]`；下方绘制权重函数 `β σ(-m)` 随边际 `m` 变化的倒 S 曲线，标出 3 个精准关键状态，右侧 `m >> 0`（已判对，推力趋近 0）、中点 `m = 0`（打平，权重精准等于 `β/2`）、左侧 `m < 0`（判反，珊瑚 `#E84C5C` 推力拉满执行强纠偏）。
    - **双语锚点**：错误加权 · Error Weight β σ(-m) | 打平半权 · Tie Weight β/2 | 反向重罚 · Strong Correction

76. **`llama_outer_loop`**（Act 7.4 · `prose`）
    - **视觉装置**：Llama 3 迭代外循环环形赛道（占宽 80%，高 64%）：4 座直角 B 琉璃工站按顺时针连成金色螺旋，`SFT → DPO 偏好优化 → 拒绝采样生成更优新候选 → 下一轮更新`；每转完一圈，轨道半径向上跃升一阶，表明静态 DPO 被外循环赋予了近似在线探索的新鲜数据流。
    - **双语锚点**：前沿验证 · Llama 3 Pipeline | 拒绝采样 · Rejection Sampling | 迭代外环 · Iterative Outer Loop

77. **`variants_treat_length_differently`**（Act 7.5 · `prose`）
    - **视觉装置**：三行公式进化对照台（占宽 84%，高 62%）：第 1 行标准 DPO 保留 `π_ref`、未除长度（长回答条块易占便宜）；第 2 行 Length-Norm DPO 在两项分母同步嵌入亮青 `/ len(y)` 标尺拉平长短；第 3 行 `SimPO（Meng et al., 2024）` 将灰色的 `π_ref` 整块抽离省下显存，并在末端挂上金 `#FFD43B` 目标间隔 `- γ`。
    - **双语锚点**：长度归一 · Length-Norm DPO | 去除参考 · Reference-Free SimPO | 显存减负 · Target Margin γ

78. **`no_universal_optimizer_ranking`**（Act 7.6 · `number`）
    - **视觉装置**：两张严格物理隔离的并排评测面板（中线设高对比分隔墙，严禁跨表相减；占宽 84%，高 62%）：左面板 `Ivison et al., 2024` 升序阶梯柱 `DPO 61.0` < `PPO 62.2` < `PPO (Large RM) 62.8`（绿 `#2EC492` 领跑）；右面板 `Tülu 3` 独立评测表则反转呈现 `PPO 55.5` < `DPO-norm 57.3`（青 `#19B5FE` 领跑），直观传达「配方决定胜负」。
    - **双语锚点**：表一趋势 · Ivison: PPO Leads | 表二反转 · Tülu 3: DPO-Norm Leads | 配方依赖 · Recipe-Dependent

79. **`when_the_proxy_keeps_rising`**（Act 7.7 · `reveal`）
    - **视觉装置**：经典 `Gao, Schulman & Hilton (2022)` 奖励过度优化剪刀差曲线（占宽 82%，高 66%）：横轴 KL 漂移 `√D_KL(π ‖ π_ref)`，纵轴奖励得分。随着优化步进游标向右滑动，珊瑚 `#E84C5C` 代理奖励曲线 `Proxy RM` 一路单调攀升冲向右上角；而绿 `#2EC492` 真实黄金裁判曲线 `Gold RM` 先稳步登顶，越过峰值后骤然折头向下坠落，两线之间张开刺眼的 Goodhart 阴影区。
    - **双语锚点**：代理狂飙 · Proxy RM Rises | 真实坠落 · Gold RM Drops | 过度优化 · Reward Overoptimization

80. **`distance_acts_as_a_brake`**（Act 7.8 · `prose`）
    - **视觉装置**：承接上镜完全相同的剪刀差坐标系，在 `Gold RM` 峰顶正下方升起一道亮金 `#FFD43B` 竖直刹车闸 `β KL(π ‖ π_ref)`；左侧安全区内输出保持清晰自然语句，一旦越过刹车闸进入右侧高漂移区，弹出诡异讨好代理的怪异句式警示，弹簧阻力将策略游标稳稳锁停在黄金峰顶附近。
    - **双语锚点**：古德哈特 · Goodhart Divergence | 机械刹车 · KL Regularizer Brake | 峰顶停步 · Stop Near Gold Peak

81. **`diversity_can_disappear`**（Act 7.9 · `prose`）
    - **视觉装置**：左右分布坍缩动态对比（占宽 82%，高 62%）：左侧预训练与 SFT 分布像一片青 `#19B5FE` 宽广多峰山脉，顶部香农熵仪 `H(π) = -Σ π log π` 读数充盈；向右经过 RLHF 强优化后，所有旁峰瞬间被榨干归零，全部概率质量挤成唯一一根细高珊瑚 `#E84C5C` 单点尖针，熵仪指针同步砸向 `H(π) → 0`，底部标注「独立于代理作弊的坍缩」。
    - **双语锚点**：香农熵 · Policy Entropy H(π) | 模式坍缩 · Mode Collapse | 单点归零 · Zero-Entropy Spike

82. **`does_confidence_mean_correctness`**（Act 7.10 · `question`）
    - **视觉装置**：纯黑底经典可靠性校准坐标图（占宽 76%，高 64%）：横轴模型置信度（0%→100%），纵轴真实准确率（0%→100%），中央一条柔和虚线标示理想对角线 `y = x`。青 `#19B5FE` 预训练散点温柔贴着对角线排布；接着在横轴 `90%` 处亮起一枚巨大金 `#FFD43B` 自信标记，一条垂直探测线沿纵轴悬停未落。口播期间不挂环；落音后定格末问字幕并进入 `180f / 3.0s` 静默思考窗，金色倒计时圆弧走完揭晓。
    - **双语锚点**：置信概率 · Model Confidence 90% | 真实正确 · Real Accuracy | 理想校准 · Diagonal y = x

83. **`calibration_after_rlhf`**（Act 7.11 · `reveal`）
    - **视觉装置**：承接上镜校准坐标系，垂直探测线猛然砸落到对角线下方深处，整条珊瑚 `#E84C5C` PPO 后训练曲线剧烈下弯，右上角大号数字牌对比跳出 `Pretrained ECE 0.007 → Post-PPO ECE 0.074（10× 恶化）`；右侧小窗接入 `Kadavath et al., 2022` `52B MMLU 5-shot` 温度旋钮，从 `T = 1.0` 拧到 `T = 2.5` 将局部曲线温和拉回，并高亮「保留策略熵 → 第十六讲探索」。
    - **双语锚点**：十倍失准 · ECE 0.007 → 0.074 | 盲目自信 · Overconfidence | 温度重校 · Temperature T = 2.5

84. **`closing_end`**（Act 7.12 · `prose`）
    - **视觉装置**：全片三幕式全景收束图谱（占宽 84%，高 62%）：左区「人类数据（噪声与成本）」、中区「RLHF 算法（PPO → DPO → 作业里清爽好用的 GRPO 徽章）」、右区「代理高墙（过度优化与失准）」依次微光点亮并收拢；右侧地平线缓缓推开一道亮绿 `#2EC492` 阶梯新幕，`Lecture 16 · RLVR 可验证奖励强化学习`，客观验证器亮起持续向上攀升的算力阶梯，全画面在沉稳呼吸感中淡出至纯黑。
    - **双语锚点**：群体优化 · GRPO Variant | 代理高墙 · Proxy Ceiling | 下讲启幕 · Lecture 16: RLVR
