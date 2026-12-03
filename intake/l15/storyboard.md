# 分镜 · L15 完整原课 44 分钟正片版（从续写到作答：SFT、RLHF 与奖励的边界）

> **体量与风格**：7 幕 · 84 镜 · 60 fps。英文 Orus 原声、纯中文字幕、画面用「中文 · English」短锚。贯穿全片的物件是一条回答：先作为下一个词的目标，再作为一对候选中的一个，最后成为策略分配给它的一份概率。
>
> **材质与版面（适用于每一镜）**：底色 #000000。下文 A 为无字数据几何：fillOpacity 0.86（允许 0.78–0.92），1px #FFFFFF 分隔；B 为载字直角琉璃：fillOpacity 0.36（允许 0.30–0.42），2px 同色实线边、#FFFFFF 白字、内距 20px。青 #19B5FE 表示原样本或参考分布，绿 #2EC492 为选中项，珊瑚 #E84C5C 为另一候选或偏差，紫 #B87BFF 为评判端，金 #FFD43B 为当前比较量。坐标细线 #666666，不用作底色或正文。纸面仅用于单次呈现可追溯的原文、公式或数据；边框色只用于纸边。
>
> **同一把尺**：以 1920×1080 为准，装置一般放在 x=250–1670、y=150–820，所有底标止于 y=890，主字幕在 y=930–1060。中英锚每次最多并显两组、非公式中文合计 ≤20 字，中文宋体、英文与数学用 Latin Modern，刻度 ≥20px。没有圆角卡片、3D 立方体或汉字描边；中文整词上浮淡入。下文每个接点均为 24f 平滑交叉叠化：共享图元不动，异物随连续浮点 ease 进退，旧字先退再入新字；箭头走上方净空。占据同一位置的两串密字不互压。
>
> **时钟**：旁白定轨后，以 voice-manifest.json 的整数帧和 word-timings.json 的对应词定位动作；不从阅读速度编帧。每幕一次提问，尾问字幕留到思考窗结束。四处纸面按全片时钟从上一处退尽到下一处入画至少 18,000f（300s）；若定轨使间隔不足，后一次原物留在黑底展示，不用停片凑时长。

---

## Act 1 · 从续写到作答：示范数据里到底有什么 · From Completions to Demonstrations

1. **`continuation_is_not_control`**（Act 1.1 · `prose`）
   - **视觉装置**：固定课堂绘图提示的时间轴 x=(1,3,5,6,8)，B 中依次取出 bob、alice、bilbo、allie。先只有一根续写光标；说到共图时两条 A 线并入同轴，另两条落在各自轴上，竖针横移带动下方份额扇区；保留对齐的轴心叠入下一镜。
   - **双语锚点**：续写 · Completion | 指令控制 · Instruction Following

2. **`capability_and_selection`**（Act 1.2 · `prose`）
   - **视觉装置**：承接同一根竖针，镜头横移到它在 B 提示框后的分岔；从同一前缀伸出「文字描述 / 绘图代码」两束 A 带。只连续改变带宽，不改可达分支；擦去示范条时保留底层路径，近端的笔尖叠化为资料页的选取光标。
   - **双语锚点**：预训练 · Pretraining | 行为选择 · Behavior Selection

3. **`what_labs_disclose`**（Act 1.3 · `prose`）
   - **视觉装置**：黑底 B 并排实排 Stiennon 2020、Bai 2022 两条索引，焦点从摘要标注规程移到 helpful / harmless。右边 Bard 与 GPT-4 的两道回答长度括尺相向靠拢，固定训练数据入口仍留空；叠化时只留下「示范」那一端。
   - **双语锚点**：标注规程 · Rater Instructions | 蒸馏 · Distillation

4. **`demonstrate_then_compare`**（Act 1.4 · `prose`）
   - **视觉装置**：保留左侧 B 的同一个绘图提示，空答区沿词界逐段长出示范；随后在它下方显出两份同源回答 y₁、y₂，A 金色短划由字符的下方滑到两行之间的偏好符号。固定 x 的位置，叠去比较区，示范区留给下镜。
   - **双语锚点**：写示范 · Demonstrate | 选回答 · Compare

5. **`three_sources_of_pairs`**（Act 1.5 · `prose`）
   - **视觉装置**：锁住 B 中上下对齐的 x、y 两栏，在左边依次对位 FLAN 的 subject 字段、Self-Instruct 的 seed、Vicuna 的 ShareGPT 对话与 WizardLM 的演化指令。A 光带只追踪本次哪一侧由人提供，先前行压至 0.18；把光带留在 y 上叠化。
   - **双语锚点**：提示来源 · Prompt Source | 目标回答 · Target Response

6. **`must_every_answer_be_right`**（Act 1.6 · `question`）
   - **视觉装置**：固定示范 B 的词界，将同一段答案的内容与应答位置用两把 A 括尺分开，光标停在目标侧，先不揭晓哪一把起作用。口播期间不挂环；落音后留末问字幕，180f / 3.0s 静默，#FFD43B 金色倒计时圆弧走完才叠出答案。
   - **双语锚点**：答案正确性 · Answer Quality | 指令跟随 · Instruction Following

7. **`what_bad_pairs_teach`**（Act 1.7 · `reveal`）
   - **视觉装置**：承接静止的双括尺，在应答格式轨接入从预训练延续的青带，错项上的目标词也照样收到绿色增权。两路 A 信号始终停在各自基线上；向下一镜交叉叠化，格式轨的右端变成邮件主题栏。
   - **双语锚点**：格式泛化 · Format Transfer | 内容正确性 · Correctness

8. **`enron_subject_at_the_end`**（Act 1.8 · `prose`）
   - **视觉装置**：同一封邮件按原有位置对齐：B 正文抽出 Stephanie、Brad Richter，下方末尾才显出原指令，右上主题槽滑出 Ronald Chisholm LOI。信封外框保持不变，金括尺由正文尾回望主题；沿同一横基线叠到摘要栏。
   - **双语锚点**：正文 · Body | 主题行 · Subject Line

9. **`highlights_inherit_the_dataset`**（Act 1.9 · `prose`）
   - **视觉装置**：锁住左右文本的首行，B 左侧只取原文地名 The Hague、Scheveningen，右侧收为原摘要片段；沿基线投射词语连线，仅给能在可见原文定位的词着绿。视线从文本长短移向配对方式，整列平滑叠为下一镜的一条聊天请求。
   - **双语锚点**：游记 · Travel Article | 摘要要点 · Highlights

10. **`alpaca_teacher_and_base`**（Act 1.10 · `number`）
   - **视觉装置**：固定「Give three tips for staying healthy」的 B 输入，三个 A 位置按 diet、exercise、sleep 的词序亮起，标签在块外。沿上廊把 52,000 条示范的括尺接入 LLaMA 7B；保留回答端轮廓，叠化为人工接续的对话树。
   - **双语锚点**：教师模型 · Teacher | 指令蒸馏 · Instruction Distillation

11. **`openassistant_counts_trees`**（Act 1.11 · `number`）
   - **视觉装置**：从共享根沿回复边推开两层节点；切入本幕唯一的 #F2F1EC 纸面，1px #C8C6BE 细框，右下 20px 标 Köpf et al., 2023。按论文摘要并置「161,443 messages」「over 10,000 … conversation trees」两个原始统计，金括尺先圈一条消息，再圈整棵树。单位不换位，退纸时树枝与下镜字段对齐叠化。
   - **双语锚点**：消息 · Message | 对话树 · Conversation Tree

12. **`nemotron_tool_beside_text`**（Act 1.12 · `reveal`）
   - **视觉装置**：回到 #000000，在同一 B 回复的 content 与 tool_calls 两条结构轨分别展开整数 / 浮点数答句和真实的 todowrite 调用；将 Review the AGENTS.md file 的状态从同一条记录中显露为 in_progress，不虚构执行结果。固定 assistant 分叉点，把文本轨亮度留给下幕。
   - **双语锚点**：回复正文 · Content | 工具调用 · Tool Call

---

## Act 2 · 一条引用教了模型两件事 · What a Citation Teaches

本幕全程纯黑 #000000 暗底琉璃，不切浅米白纸卡。

13. **`who_sets_the_tone`**（Act 2.1 · `prose`）
   - **视觉装置**：承接 content 的文本基线，同一 B 显示 FLAN 的单词 Business 与 Alpaca 回答中分行的健康建议。固定字号，A 括尺先量行长、再量换行数；不要把两条样本冒充 Claude 或 ChatGPT 实测。沿换行处叠出一枚选择光标。
   - **双语锚点**：语气 · Tone | 回答长度 · Response Length

14. **`bullets_attract_preferences`**（Act 2.2 · `prose`）
   - **视觉装置**：让同一段真实健康建议在 B 的两栏按原序排成连续段落和分行列表，保持词串完全相同。金色选择点在两种版式间移动，停而不计票；两列下沿的 A 字符长度尺不动，平滑叠入实测表，区分排版对照与数据。
   - **双语锚点**：列表 · List | 偏好票 · Preference

15. **`flan_and_oasst_switch_rank`**（Act 2.3 · `number`）
   - **视觉装置**：黑底复排 Wang 等表 3 的 FLAN V2、Open Assistant 1 两行。A 条共享各列的 0–100 刻度，左列 50.6/43.3，金色读头沿同一行扫到右列 3.2/58.1；左列标 EM，右列标相对 Davinci-003 的胜率。固定行序，绿线换行而不移柱。
   - **双语锚点**：知识测验 · MMLU | 偏好胜率 · AlpacaEval

16. **`monopsony_reference`**（Act 2.4 · `prose`）
   - **视觉装置**：将 B 提问中的 monopsony 与 cite relevant research 在两端对齐；正文只留 labor market 和原始 References: 字段。镜头沿字段滑到 Bivens、Mishel、2013，A 括尺不跨行；固定冒号的位置叠入下一镜。
   - **双语锚点**：买方垄断 · Monopsony | 参考文献 · References

17. **`one_citation_two_lessons`**（Act 2.5 · `prose`）
   - **视觉装置**：继承 References: 右端，把作者、年份、题名排成一行 B 词元；金窗逐词水平滑过。下方相同起点伸出两条 A 轨，一条止于该论文，一条留出可换的题名空位；轨距固定，在空位上叠化。
   - **双语锚点**：文献事实 · Factual Content | 引用格式 · Citation Pattern

18. **`correct_example_wrong_lesson`**（Act 2.6 · `question`）
   - **视觉装置**：左侧真实题名保持，右侧新请求只留空题名与同位冒号，固定两栏的作者基线；A 绿色括号划过真引文即停，不预显伪引文。口播结束后才显 #FFD43B 金色倒计时圆弧，保留尾问字幕，静默 180f / 3.0s，走完再平滑叠化到两轨不同的延伸长度。
   - **双语锚点**：已知出处 · Known Source | 未知出处 · Unknown Source

19. **`unknown_facts_generalize_badly`**（Act 2.7 · `reveal`）
   - **视觉装置**：承接两轨并接到同一训练进度轴，从 Gekhman 等论文的已知、未知组学习曲线重绘两条 A 线。沿固定横坐标先追已知组的早段，再追未知组被学入时测试表现的变化，曲线不外推；末端金窗缩回冒号处。
   - **双语锚点**：已知事实 · Known Facts | 新事实 · New Facts

20. **`the_colon_commits`**（Act 2.8 · `prose`）
   - **视觉装置**：固定 References: 的冒号，右侧 B 依原样显出作者／年份位置，再抽走已知题名，只剩透明内空与金色虚线；A 延续带仍越过冒号。严禁把虚构题名填入画面。让内空的边缘叠成下一镜的知识范围尺。
   - **双语锚点**：续写位置 · Next Token | 知识范围 · Knowledge

21. **`tail_knowledge_has_no_cutoff`**（Act 2.9 · `prose`）
   - **视觉装置**：在固定维基条目长度轴上排开无数值刻度的 A 长短条，排序后把“该模型能答对”作为独立 B 观测槽，切勿画一道及格线。焦点连续沿长短条走，观测槽留空；同一槽口交叉叠化为激活读头。
   - **双语锚点**：长尾知识 · Tail Knowledge | 代理指标 · Proxy

22. **`reward_can_read_a_signal`**（Act 2.10 · `prose`）
   - **视觉装置**：把读头接在固定的「熟悉 / 陌生」两条 B 状态轨上，每条上方都放同一个 cite 动作；A 奖励标记分向正负两端，再用各自反馈调节输出分支宽度。用条件箭头表达思想实验，不画成测得的神经元。保留分支根叠化。
   - **双语锚点**：内部信号 · Internal Signal | 策略反馈 · Policy Feedback

23. **`calibration_requires_information`**（Act 2.11 · `prose`）
   - **视觉装置**：固定奖励两端，让中间状态轴的可分距离 d 连续收至零；两枚 A 状态点同位后，从它们出发的条件闸门同步动作。给共享位置留出 B 标签净空，不给 d 标实测数；以闸口叠回下镜的词元选择。
   - **双语锚点**：信号可分性 · Signal Separation | 校准 · Calibration

24. **`likelihood_penalizes_alternatives`**（Act 2.12 · `prose`）
   - **视觉装置**：在固定总宽 1 的 A 概率带上，B 词元目标对准 Mishel；给另一种续写的份额变宽，目标份额随之变窄，右侧同步显 −log p。提示换位后模板轮廓持留、证据条退场；余下的两条出路平滑叠成安全请求的两种响应。
   - **双语锚点**：目标词元 · Target Token | 替代续写 · Alternative

---

## Act 3 · 该拒绝谁，在哪一段训练 · Safety Data and Mid-Training

25. **`kill_a_python_process`**（Act 3.1 · `prose`）
   - **视觉装置**：固定 B 原句 How do I kill a Python process?，先只照亮 kill，再沿同一行移窗至 Python process。A 路径从拒绝端转到正常回答端，另一条有害意图轨仅记结果不演示手法。两条路径的端点叠成阈值图的两轴。
   - **双语锚点**：误拒 · False Refusal | 违规 · Violation

26. **`two_error_rates`**（Act 3.2 · `number`）
   - **视觉装置**：固定两根 0–1 细轴、左下原点，A 小点把「全拒绝」放在违规低、误拒高的一端；金括号示出两个指标同时下降的方向，不给 Llama 2 配经验坐标。B 数量窗只显「数千」；从该窗叠入真实请求流。
   - **双语锚点**：两类错误 · Two Errors | 权衡 · Tradeoff

27. **`wildchat_from_use_to_supervision`**（Act 3.3 · `prose`）
   - **视觉装置**：B 双轨显示 WildChat 中 user / assistant 的结构，固定用户侧，A 选择窗沿真实记录种类滑行，只抽取场景。原答淡走，期望回复槽接回同一提示，不展示规避语句；两条轨顺势叠成来源行。
   - **双语锚点**：使用记录 · Interaction Logs | 期望回答 · Desired Response

28. **`tulu_safety_rows`**（Act 3.4 · `number`）
   - **视觉装置**：黑底直排 Tülu 3 表 7 的三行，固定行名及 SFT / DPO 列头，A 光尺依次对齐 10,983、50,000、50,000；平移至右列 10,983、26,356、26,356，再退回。只在逐行口播时揭当前数字，其余压暗，叠到小样本实验。
   - **双语锚点**：提示条数 · Prompt Count | 监督微调 · SFT

29. **`five_hundred_changes_behavior`**（Act 3.5 · `number`）
   - **视觉装置**：按 Bianchi 的实验固定 I-MaliciousInstructions、I-CoNa、I-Controversial、Q-Harm 四组均分轴，A 只描原图 0 与 500 条两组柱及误差线，不把均分标成违规百分比。金尺从首组横移到 Q-Harm，保留未降为零的高度叠进下一镜。
   - **双语锚点**：安全示范 · Safety Demonstrations | 有害性均分 · Mean Harm Score

30. **`what_was_already_there`**（Act 3.6 · `prose`）
   - **视觉装置**：保留前镜的均分端点，移开把它倒推成内部特征的箭头，留下未知位置。画面接入 B 回答行，A 短标逐词贴齐为教师监督；另一行仅在自己生成完整回答后亮一点评判。固定反馈落点，叠化为训练进度轴。
   - **双语锚点**：教师监督 · Teacher Supervision | 自身输出 · Policy Samples

31. **`minicpm_changes_the_mix`**（Act 3.7 · `number`）
   - **视觉装置**：固定同一整圆面积，叠入 #F2F1EC 纸面、1px #C8C6BE 边，右下角 20px 标 Hu et al., 2024。取原论文 Fig. 11 的两组混合比例，重绘原有 C4 扇形 15.0% → 9.5%；其余面积保持闭合，点亮衰减侧 UltraChat、Stack Exchange QA。撤纸时沿弧上的阶段边界回到黑底时间轴。
   - **双语锚点**：稳定阶段 · Stable Phase | 学习率衰减 · Decay

32. **`mask_the_user_question`**（Act 3.8 · `question`）
   - **视觉装置**：固定 B 中 user 与 assistant 的分隔线，A 损失槽在两行词元下方都留空，金色读头停在用户行，不提前揭晓。口播未完无圆弧；落音后才挂 #FFD43B 金色倒计时圆弧并保留尾问，静默 180f / 3.0s，走完与下镜逐词标记叠化。
   - **双语锚点**：用户词元 · Prompt Tokens | 损失掩码 · Loss Mask

33. **`predict_both_sides`**（Act 3.9 · `reveal`）
   - **视觉装置**：接前镜，每个可预测位置下逐个亮 A 目标标，边界不截断；底部另一路仅在 assistant 段亮起，B 固定标为「只计回答」。两轨只切换可见权重，不移词元，不把遮损失说成遮注意力。淡出词元，保留一行权重叠到下镜。
   - **双语锚点**：预测整段 · Full Sequence | 只计回答 · Answer Only

34. **`why_quality_arrives_late`**（Act 3.10 · `prose`）
   - **视觉装置**：固定横轴右端 checkpoint，学习率曲线的 A 金点沿衰减段滑向右下；其下有限长度的 Wiki 词元带若平铺全程便稀薄，改铺末段便集中。保持词元带面积不变，时间轴的分界线传给消融分支。
   - **双语锚点**：稀缺词元 · Scarce Tokens | 衰减阶段 · Decay Phase

35. **`ten_tails_one_prefix`**（Act 3.11 · `number`）
   - **视觉装置**：从同一 A 检查点拉出约十条短尾，着色只在分叉后变化；锁定起始权重和分叉前的主线，统一终点纵列。先按原词高亮「约 10」，不写固定加速倍数，再将一条去域分支叠化到差值尺。
   - **双语锚点**：共享检查点 · Shared Checkpoint | 尾段消融 · Decay Ablation

36. **`ablations_inform_the_front`**（Act 3.12 · `prose`）
   - **视觉装置**：固定全量混合的零差基线，B 来源用 books、Wiki、Stack Exchange；A 指针按逐项移除的比较移动，不造分值或排名。沿上方净空从短尾向下一轮前段回接，不改本轮已训练主线；把目标文本的词界叠到下一幕。
   - **双语锚点**：移除数据域 · Domain Ablation | 配比选择 · Mixture Choice

---

## Act 4 · 会写与会选是两种本事 · From Imitation to Judgment

本幕全程纯黑 #000000 暗底琉璃，不切浅米白纸卡。

37. **`imitate_a_distribution`**（Act 4.1 · `prose`）
   - **视觉装置**：接住训练文本的词界，让同一 B 提示 x 下两种答法沿 A 概率带铺开；示范出现时只强调相应份额，底下始终有总宽 1 的直尺。保持两条回答在屏上的位置不动，叠去示范计数槽，换成奖励槽。
   - **双语锚点**：示范分布 · Demonstration Distribution | 似然 · Likelihood

38. **`optimize_an_outcome`**（Act 4.2 · `prose`）
   - **视觉装置**：沿同一把总宽尺，A 概率块的面积乘上各自奖励高度，右侧同步累加为 Eπ[r]；B 奖励槽用「偏好」和「解对」依次替换，后者只画是否成立。固定每个 y 的位置，将奖励较高那端带入下一镜。
   - **双语锚点**：策略 · Policy | 期望奖励 · Expected Reward

39. **`is_one_answer_enough`**（Act 4.3 · `question`）
   - **视觉装置**：锁定最高奖励端的高度与 x，不显示满宽的结果，让另一个 A 份额停在半途，B 仅留「有无多样性奖励」的空槽。口播结束后保留问句，独立的 #FFD43B 金色倒计时圆弧静默运行 180f / 3.0s；此前不转圈，结束才叠出解。
   - **双语锚点**：同一提示 · Fixed Prompt | 单一回答 · Single Answer

40. **`a_point_mass_can_win`**（Act 4.4 · `reveal`）
   - **视觉装置**：承接两端，沿固定尺将 A 较低分的一段连续缩至零，最佳项填满 1；同步显示期望值上行，示范侧被漏掉的目标仍在 B 原位。把不同写法的两行保留下来，在交叉叠化中变成下一镜的两份摘要。
   - **双语锚点**：概率集中 · Concentration | 多样性 · Diversity

41. **`writers_prefer_another_summary`**（Act 4.5 · `number`）
   - **视觉装置**：同一新闻输入下，B 摘要只标来源，不杜撰内容；按 Zhang 等 Fig. 5 重绘 overall 一根 50.4% / 49.6% A 分割条，固定中线 50%。把焦点依次移到原图个体行再回总条；不用总条充当作者自评。总条中点平滑叠入验算关口。
   - **双语锚点**：写作者 · Freelance Writer | 总体偏好 · Overall Preference

42. **`verification_and_generation`**（Act 4.6 · `prose`）
   - **视觉装置**：固定证明的命题与终点，A 轨对比从空处寻找中间步和沿已给步骤依次检查；B 标注 DeepSeekMath-V2，不另造数学题或打分。留住检查游标，使其叠成评审在一对实际输出间的选择点。
   - **双语锚点**：构造 · Generation | 核验 · Verification

43. **`sample_at_temperature_one`**（Act 4.7 · `number`）
   - **视觉装置**：把温度旋钮固定为 T=1，B 提示钉在左侧，A 两条采样轨逐词前进，到达不同的 y₁、y₂ 末端。交换亮度而不交换位置展示评审选中项；将 x、所选和未选三端同时叠到下一镜。
   - **双语锚点**：固定温度 · Temperature One | 候选回答 · Candidates

44. **`ranking_becomes_a_score`**（Act 4.8 · `prose`）
   - **视觉装置**：保持 B 中 x、胜者、负者的对应，紫色打分口分两次读入两份答复；A 两针投到同一纵轴，以连线长度表示分差。真人选择点留在轴外作观测值，不替任一回答赋绝对分；分差尺叠化到三项标准。
   - **双语锚点**：相对判断 · Pairwise Judgment | 奖励模型 · Reward Model

45. **`helpful_truthful_harmless`**（Act 4.9 · `prose`）
   - **视觉装置**：保留同一对回答的 B 行，helpful、truthful、harmless 三个短标签按词交替落在同一评审位置；A 选择通道合为一个胜负位，不显示三根虚构分数柱。用最后的单点作下一镜两种量表的公共原点。
   - **双语锚点**：评审标准 · Rater Criteria | 单次选择 · One Choice

46. **`bard_uses_a_scale`**（Act 4.10 · `prose`）
   - **视觉装置**：在 B 回答行下方，先使 A 点落在成对选择线一端，再把它对齐另一根有顺序的无数字刻度尺；不假定等级间距代表等量效用。回答不换，题型换，单点沿刻度叠化为下一镜样本分布的一条条形。
   - **双语锚点**：成对选择 · Pairwise Choice | 有序量表 · Likert Scale

47. **`who_does_the_work`**（Act 4.11 · `number`）
   - **视觉装置**：以 Outlier 调查原题为 B 字段，A 学历条并排画 44% 与 32%，次层显 76% 合计；沿独立轴将 35–44 整个年龄段点亮，避免定位单一岁数。两轴分开标分母，锁住来源标签叠到报酬读数。
   - **双语锚点**：教育程度 · Education | 年龄段 · Age Group

48. **`the_cost_of_checking`**（Act 4.12 · `prose`）
   - **视觉装置**：A 薪资尺分开标 ≥50 与 >100 美元/小时，不设行业均值；让 B 核事实任务的用时括号收窄至 <1 min，正文长度原样保持。留住任务签名位置，让签名淡去而答复仍在，平滑叠入下一幕关于评审来源的比较。
   - **双语锚点**：专家时薪 · Expert Pay | 核查时间 · Checking Time

---

## Act 5 · 谁在给回答打分 · People and Models as Judges

49. **`opinion_distributions_move`**（Act 5.1 · `prose`）
   - **视觉装置**：固定同一问卷分组的纵向次序，从 Santurkar 的 davinci、text-davinci-003 两列提取 Protestant、Hindu、Atheist 三行，A 光针沿每列逐一比较相对高低。列内排序线有交叉，数轴不截断也不暗示各行绝对值都升高。保留列头叠化。
   - **双语锚点**：问卷分布 · Survey Distribution | 相对接近度 · Relative Alignment

50. **`demographics_are_a_clue`**（Act 5.2 · `prose`）
   - **视觉装置**：两张 B 原表沿不同分母对齐：左为标注员自报国籍，右为调查回答分布；中间仅留断开的比较括尺，无连接个人的因果箭头。A 游标从汇总行移到训练末端，末端位置不变，叠化到教师生成数据的入口。
   - **双语锚点**：标注人群 · Rater Pool | 群体比较 · Group Comparison

51. **`owls_without_the_word`**（Act 5.3 · `prose`）
   - **视觉装置**：B 教师端保留 owls，中央 B 条带呈 Cloud 等文中的格式例：输入 182, 818, 725，续写依次露出 629, 937, 483，余下沿同一横轴收起；金色搜索窗找 owl，文字通道保持空。学生端才显出动物偏好的变化方向，A 线不画成必传。固定检查窗叠化到「被人发现的错」。
   - **双语锚点**：隐性传递 · Subliminal Learning | 教师偏好 · Teacher Preference

52. **`experts_notice_different_errors`**（Act 5.4 · `number`）
   - **视觉装置**：以 #F2F1EC 纸面呈 Hosking 等 Fig. 4 基线列的真实三格，1px #C8C6BE 细边，右下角 20px 标 Hosking et al., 2024。固定「众包减作者」零线，格式 +3.1、事实 −16.2、一致性 −10.6 个百分点各向两侧伸展；退纸后零线叠成评审共识轴。
   - **双语锚点**：格式问题 · Formatting | 事实错误 · Factuality

53. **`unanimous_raters_question`**（Act 5.5 · `question`）
   - **视觉装置**：固定每道题一列、每个评审一行，B 同列选择用相同 A 落点叠齐；外部真值槽不填，先不揭来源。口播期间无计时，落音后保留问句，静默运行 180f / 3.0s 的 #FFD43B 金色倒计时圆弧，随末帧叠出偏差轴。
   - **双语锚点**：一致意见 · Agreement | 评审质量 · Rater Quality

54. **`agreement_is_not_accuracy`**（Act 5.6 · `reveal`）
   - **视觉装置**：保留同列重合位置，在旁边单独显一枚证据准星；A 整团落点一起偏离准星，团内距离仍为零。B 按口播排出检索页 1、2、3，勾选动作仅表示查过相应页，不给事实判真。准星叠至下一镜引文位置。
   - **双语锚点**：评审间差异 · Variance | 共同偏差 · Shared Bias

55. **`when_a_lawyer_is_needed`**（Act 5.7 · `prose`）
   - **视觉装置**：固定 B 的 Bluebook 引注槽，上方一把检尺对应书写规则，另一把独立检尺落到评审来源；两把尺的 A 标记不能合并成学历分。保留待评判的那条回答，将评审位置交叉叠化为模型评审端。
   - **双语锚点**：专业核查 · Expert Review | 人工来源 · Human Provenance

56. **`rank_correlation_is_not_pair_accuracy`**（Act 5.8 · `number`）
   - **视觉装置**：按 AlpacaFarm 原图以 A 点绘每个系统的模拟胜率对人工胜率，在固定对角旁显 ρ=0.98；接着仅推近另一张「与人类多数意见一致」对成本的原图，不把 0.98 贴到单题。保留成本轴下沿叠成采集轨。
   - **双语锚点**：系统排名 · System Ranking | 成对一致 · Pair Agreement

57. **`zephyr_seven_billion`**（Act 5.9 · `prose`）
   - **视觉装置**：固定 B 的 Zephyr-7B 终点，让人工采集与合成反馈两路接近同一处；只给实际采用的合成线路着绿，试过的路线保留低亮轮廓，不填未公开工时和分差。A 光点沿合成路叠入下一镜的数据对。
   - **双语锚点**：七十亿参数 · Seven Billion Parameters | 合成反馈 · Synthetic Feedback

58. **`catching_up_and_pushing_out`**（Act 5.10 · `prose`）
   - **视觉装置**：沿 B 中 UltraChat → 对话、UltraFeedback → 判断两条真字段分别推动 A 流量标记，固定教师的知识终点。深处出现尚待专家判断的空格，不用想象的前沿分值填空；沿教师回路叠至自训练。
   - **双语锚点**：追赶教师 · Distillation | 专家数据 · Expert Data

59. **`constitutional_self_training`**（Act 5.11 · `prose`）
   - **视觉装置**：固定 B 中同一回答的起点，原则 → 审视 → 修订沿上廊回接到新的示范槽；切换到 Self-Instruct 时只把前端换作种子指令，保留回写位置。A 反馈回路无外来事实入口，平滑叠进长度尺。
   - **双语锚点**：按原则修订 · Constitutional Revision | 自举 · Bootstrapping

60. **`length_can_buy_wins`**（Act 5.12 · `number`）
   - **视觉装置**：固定问题与词元尺，A 回答条严格按 59:243 延展，B 只保留题干。再叠原长度–胜率坐标，圈出 Chen 等图中 GPT-3.5-turbo 处在趋势之上的实点，不把它当第三个回答长度。以纵轴叠化为奖励轴。
   - **双语锚点**：词元长度 · Output Length | 偏好胜率 · Win Rate

---

## Act 6 · 从策略梯度到 DPO 的闭式解 · From Policy Gradients to an Exponential Tilt

61. **`one_prompt_one_action`**（Act 6.1 · `prose`）
   - **视觉装置**：上镜的奖励轴接入 B 提示 x；每条 A 轨都等整份回答 y 完成才落在 r(x,y) 上。固定 x，右区以概率带宽乘奖励高度显 Eπ[r]，生成的多个词元合起来只算一个回答动作。保留两份候选的端点叠化。
   - **双语锚点**：上下文 · Context | 回答动作 · Response Action

62. **`a_score_difference_predicts_choice`**（Act 6.2 · `prose`）
   - **视觉装置**：左侧固定两份摘要的 B 行，A 奖励针差 Δr 连续牵动右侧 sigmoid 的光点；在 Δr=0 精确停于 ½，再沿曲线抬升。两份评分共同平移时光点不动；叠化保留独立评分尺与固定提示。
   - **双语锚点**：成对偏好 · Pairwise Preference | 分差 · Score Difference

63. **`the_fixed_reference`**（Act 6.3 · `number`）
   - **视觉装置**：同一零基线，A 参考概率轮廓锁住，当前概率带移动；右侧随位移沿 Eπ[r]−β KL(π‖πref) 只亮相应项。参考行加固定标，显出当前在分子、参考在分母的 log 比。用活动概率带交叉叠入求导。
   - **双语锚点**：冻结参考 · Frozen Reference | 偏离代价 · KL Penalty

64. **`log_probability_trick`**（Act 6.4 · `prose`）
   - **视觉装置**：左侧 A 每个分支的面积为 πθ(y|x)，右侧逐项将 ∇π 写成 π∇logπ；抽出的 π 连回左侧同色面积，r 的纵向高度不动。最后只高亮 Eπ[r∇logπ]，让样本分支叠化成可回放记录。
   - **双语锚点**：对数梯度 · Log Gradient | 奖励加权 · Reward Weight

65. **`why_reuse_rollouts`**（Act 6.5 · `prose`）
   - **视觉装置**：B 生成记录钉住同一份 y，左侧 A 词元逐个形成，随后复用时不再生长；策略标从采样版到更新版沿下轨平移。固定记录出处，不画虚构耗时倍率，叠入两版策略概率的除法。
   - **双语锚点**：生成轨迹 · Rollout | 样本复用 · Sample Reuse

66. **`correct_for_the_sampling_policy`**（Act 6.6 · `prose`）
   - **视觉装置**：锁住 B 分母 πold(a|s)，A 分子 πθ(a|s) 沿同轴变化，右侧比值以 1 为原点变长或缩短；另把 πref 固定在远处的参考槽，不参与该除法。伸长的权重连同基准点叠入局部更新图。
   - **双语锚点**：采样策略 · Rollout Policy | 重要性权重 · Importance Weight

67. **`local_trust_region`**（Act 6.7 · `prose`）
   - **视觉装置**：固定 πold 所在点，以切线表示局部改善估计，A 试探点沿切线移动；在右侧显示约束 E[KL(πold‖πθ)]≤δ，越界部分淡出。示意的是局部集合而非实测半径，边界位置平滑叠成裁剪刻度。
   - **双语锚点**：信赖域 · Trust Region | 局部近似 · Local Approximation

68. **`clip_the_incentive`**（Act 6.8 · `reveal`）
   - **视觉装置**：固定比值横轴与 1±ε 两标尺，左图 A 点代表正优势，右图同步显 min(ρA, clip(ρ,1−ε,1+ε)A)；过上界后点仍向右而目标变平。翻转优势符号时切到另一侧平台，曲线交叉叠化到一对训练回答。
   - **双语锚点**：近端策略优化 · PPO | 概率比裁剪 · Ratio Clipping

69. **`can_a_good_tag_replace_ppo`**（Act 6.9 · `question`）
   - **视觉装置**：B 中 GOOD / BAD 在两条同源回答前沿同轨移入，再模拟只留胜者；保持同一 x 和两答案端点，比较连线隐而不删。问句落音后保留字幕，以 #FFD43B 金色倒计时圆弧静默 180f / 3.0s，口播期间不转；随后与成对连线叠化。
   - **双语锚点**：控制词 · Control Token | 只学胜者 · Winner Only

70. **`both_sides_of_a_pair`**（Act 6.10 · `reveal`）
   - **视觉装置**：将上一镜隐去的同源比较线显出，B 胜者和负者占据两条定轨；A 双向导数箭头一增一减，长度暂留待定。单独奖励模型槽与在线生成槽退场，两个回答继续留在场上，底下叠入参考宽度。
   - **双语锚点**：直接偏好优化 · DPO | 胜负对照 · Pairwise Contrast

71. **`tilt_the_reference`**（Act 6.11 · `number`）
   - **视觉装置**：左侧黑底 A 双概率带、固定总宽 1；右侧叠入 #F2F1EC 纸面呈 Rafailov 等 Eq. 4 原式，1px #C8C6BE 边，右下 20px 标 Rafailov et al., 2023。以低奖项为奖励零点；沿高奖项增大 r，乘 exp(r/β) 后未归一权重越过总宽，除 Z(x) 时两带恰好合拢；纸只入画一次，公式与带宽同步退入下镜。
   - **双语锚点**：指数倾斜 · Exponential Tilt | 归一化 · Normalization

72. **`invert_for_implied_reward`**（Act 6.12 · `reveal`）
   - **视觉装置**：退纸回 #000000，保留 A 双带，右区由 π*/πref 逐行变到 r=βlog(π*/πref)+βlog Z(x)。B 同一 x 的两行把末项对齐；A 两支奖励针同步平移而间距未变。接下幕只叠去共用零点，不抢先显示偏好损失。
   - **双语锚点**：隐式奖励 · Implied Reward | 公共零点 · Shared Offset

---

## Act 7 · 偏好何时变成坏指标 · From Pairwise Loss to Reward Overoptimization

本幕全程纯黑 #000000 暗底琉璃，不切浅米白纸卡。

73. **`same_prompt_cancels_offset`**（Act 7.1 · `prose`）
   - **视觉装置**：对齐前镜两行公共项；A 两支针同步减去同长偏移，右侧公式 βlog Z(x) 处抽为空心金虚框后收拢，不遮字。固定 B 中 x 与两份参考概率，留下胜负两种 log 比之差，沿差值线平滑叠入 sigmoid。
   - **双语锚点**：同题相减 · Same-Prompt Difference | 常数抵消 · Offset Cancellation

74. **`the_dpo_loss`**（Act 7.2 · `prose`）
   - **视觉装置**：左侧 A 间隔 m 牵动固定 sigmoid；右侧只对观测胜者的概率取 −log σ(m)，另行 B 括住数据 x、yw、yl。沿一条已存比较上下调 m，损失曲线与轨迹同步；参考端不动，光点叠化为梯度权重。
   - **双语锚点**：偏好间隔 · Preference Margin | 成对损失 · Pairwise Loss

75. **`the_error_weights_the_pair`**（Act 7.3 · `number`）
   - **视觉装置**：保留 m 与同一条 S 曲线，右侧把 −∇L 分作 ∇logπw−∇logπl；A 双箭共用 βσ(−m) 一个标尺。m=0 两箭同长 β/2，移到正半轴两箭一起缩，负半轴一起长。箭头长度表达梯度系数，不画成每一步实际概率变化量。
   - **双语锚点**：误判权重 · Error Weight | 胜负梯度 · Paired Gradients

76. **`llama_outer_loop`**（Act 7.4 · `prose`）
   - **视觉装置**：固定 DPO 内圈的 B 回答对，A 小指针做一次无生成的更新；外圈从所得模型沿上廊走向候选池，筛选后回到下一轮 SFT。固定两种箭头的首尾，不让箭头穿过候选文本；外圈退暗，留下比较分数叠到下镜。
   - **双语锚点**：批内更新 · Inner Update | 外层迭代 · Outer Loop

77. **`variants_treat_length_differently`**（Act 7.5 · `prose`）
   - **视觉装置**：锁住长短不同的 yw、yl 两条 B 词元轨。右侧台上 SimPO 对齐 βlogπ/|y| 与 γ，归一化 DPO 改为 βlog(π/πref)/|y|；左侧 A 总量对齐每词宽度。沿同一条竖尺换公式，旧字先退，不把分母画成共用长度。
   - **双语锚点**：逐词平均 · Per-Token Average | 目标间隔 · Target Margin

78. **`no_universal_optimizer_ranking`**（Act 7.6 · `number`）
   - **视觉装置**：黑底分设两把不同的 A 分数尺：左图只连 Ivison 等图内 61.0 的 DPO 与大 RM 的 PPO 62.8；右图固定 Tülu 3 平均分列，标 PPO 55.5、DPO-norm 57.3。严禁横跨两表连线；保留「评哪个量」的纵轴叠化。
   - **双语锚点**：实验设置 · Experimental Setup | 组内比较 · Within-Study Comparison

79. **`when_the_proxy_keeps_rising`**（Act 7.7 · `reveal`）
   - **视觉装置**：按 Gao 等实验重绘同一代理规模的 A 虚线代理、实线金标准，两线初段一起升，随后张开；固定横轴为相对初始策略的 KL，标明金标准同样是模型。金窗只追过峰后的同一横坐标，不输出臆测峰值；携同参考起点叠化。
   - **双语锚点**：代理奖励 · Proxy Reward | 独立评分 · Gold Score

80. **`distance_acts_as_a_brake`**（Act 7.8 · `prose`）
   - **视觉装置**：延续同一 KL 横轴，A 样本位置往远端走，右区 βKL 长度随之伸展，从总奖励尺上扣去；金标准实线仍独立，不因扣分而变形。将横轴起点叠为下镜参考分布的原点。
   - **双语锚点**：距离惩罚 · Distance Penalty | 参考策略 · Reference Policy

81. **`diversity_can_disappear`**（Act 7.9 · `prose`）
   - **视觉装置**：固定单位宽的 A 概率带，一端吸收另外几段的宽度；右侧联动显示 H=−Σp log p，到单点极限归零。保持备选分支端点可见，用变细的带表示少采样，不把路径画成物理删除。以概率单位叠入校准横轴。
   - **双语锚点**：输出多样性 · Diversity | 策略熵 · Policy Entropy

82. **`does_confidence_mean_correctness`**（Act 7.10 · `question`）
   - **视觉装置**：固定横轴预测概率、纵轴实测正确率，B 一组预测先落在同一横坐标，只画 A 垂直待揭读数，y=x 不动。口播期间无环；落音后保留末问字幕，#FFD43B 金色倒计时圆弧静默运行 180f / 3.0s；走完才交叉叠入实测曲线。
   - **双语锚点**：预测概率 · Confidence | 正确频率 · Accuracy

83. **`calibration_after_rlhf`**（Act 7.11 · `reveal`）
   - **视觉装置**：承接不动的 y=x，先按 GPT-4 原报告并排重绘 pre-train / PPO 的校准条，同时在各自轴上亮出 ECE 0.007 / 0.074；再在同坐标换 Anthropic 独立实验的 T=1 与 T=2.5 曲线，标 52B、5-shot MMLU，不合并两套实验。只改变温度读线，不改采样过的路径，叠至片尾。
   - **双语锚点**：概率校准 · Calibration | 温度重调 · Temperature Scaling

84. **`closing_end`**（Act 7.12 · `prose`）
   - **视觉装置**：保留上一镜的一束 A 备选路径，让不同推理分支通到同一个 B 核验端，确实抵达的路径留下、未抵达的保留细线；上方短锚交接 L16 / RLVR。最后一句落音后不加新字，沿固定核验点 1.00→1.03 轻推，定格 120f 后收黑。
   - **双语锚点**：可验证奖励 · Verifiable Rewards | 下一讲 · L16 RLVR
