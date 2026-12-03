# 分镜 · L12 完整原课 44 分钟版（怎样才算好模型：从困惑度到考题污染）

7 幕 × 12 镜，60 fps。英文 Orus 口播，中文字幕，双语短锚点按需轮替。下列原片时码用来找证据；成片动作和字幕只跟随选定配音的整数帧表及逐词节拍。

**一条贯穿全片的视觉线索**：金括线标出此刻到底把什么计进分数。它先圈住被预测的词，再圈住被选中的答案、通过的测试，最后圈住进入样本的人和题。模型、题面或坐标轴尽量留在原位，让观众看见改变的究竟是对象、分母还是裁判。

- **固定舞台**：正文纯黑 `#000000`；各镜的 A/色名、B/色名取自 `PALETTE`，分别标明数据体和载字容器。A 类无字数据几何体用 cyan / green / purple 等实心色（不透明度 0.86，白边 1–1.5px）；B 类载字容器用同色通透琉璃（0.36，饱和描边 2px，纯白字）。只用平面直角。gold 标当前计量，coral 标失败，axis 只画细刻度；未聚焦项降到 0.18。黄色题格用 yellow，与计时环的 gold 区分。
- **读图与接点**：稳定装置占安全区宽 55–86%、高 45–78%。图形止于 y≤890，字幕 y=930–1060；轴签和数据标签 ≥20px，出处 ≥18px。中文宋体、英文与数学用 Latin Modern；同屏非样本、非公式的中文 ≤20 字。一个词锚驱动一次动作，数值与词首相差不超过 9 帧。位置走浮点缓动，文字整字上浮淡入，改形前先退字；同物传同姿，换装置走按图元叠化或 24 帧黑场，不设章门。
- **两处文献纸面**：只在 Act 3.7（镜 31，预计成片 15:45）和 Act 6.8（镜 68，预计 35:09）短暂进入 `PALETTE.paper`（`#F2F1EC`，1px `#C8C6BE` 直角边）。纸面正文用深色油墨自排，黑底上的 A/B 材质留在纸外；文献留读约 6–8 秒后回黑。按约 160 词/分预排，即使整镜占纸，从第一张退场到第二张入场也约 18 分 54 秒；定轨按前次退场至下次入场 ≥18,000 帧（300 秒）执行。Act 1、2、4、5、7 全程黑底琉璃；Act 3、6 的其余镜也不切纸面。
- **问句与尾音**：七次提问的最后一句字幕留到思考窗结束；`f < row.frames` 不显示也不旋转计时环，在 `f = row.frames` 才挂载金环，`holdFrames = 180`。其余字幕逐句覆盖至实际落音，片尾单留 120 帧。图表中的课中榜值以录课时为准；没有逐点数值的图只编码已知的关系，不生成虚构的行情、样本或概率。

## Act 1 · 从训练循环到困惑度：好模型由谁定义 · What counts as good? · 原录 [00:00:05–00:09:43]

1. **`behavior_before_data`**（Act 1.1 · `prose`）
   - **视觉装置**：将训练循环的输入位留空，架构与优化器保持原位；先让代码字符、再让 A、C、G、T 沿同一水平读头推进。右侧只保留 code、English 两个待测输出槽；焦点移向输出，不给预测能力编分数。 材质：A/cyan 入料脉冲；B/blue 训练循环。
   - **双语锚点**：训练数据 · Training data | 模型行为 · Behavior

2. **`score_shapes_training`**（Act 1.2 · `prose`）
   - **视觉装置**：输出槽接到同一条答卷线上；正确项进入分子，全部作答留在分母。保持题行不动，把金色选择括线从「计哪些作答」移到下一轮模型的输入侧，以回路代替口号。 材质：A/green 正确标记；B/blue 作答行。
   - **双语锚点**：正确率 · Accuracy | 衡量进步 · Measure of progress

3. **`what_would_count`**（Act 1.3 · `question`）
   - **视觉装置**：把原来的分母圈展开成 conversation、reasoning 两个载字玻璃槽；同一根取样指针悬在还没选定的量尺上。口播中圆弧不出现；落音后保留问句，金色倒计时环独走 180f / 3.0s，尺和指针不动。 材质：A/gold 待选标尺；B/cyan 目标槽。
   - **双语锚点**：抽象目标 · Construct | 观测量 · Measure

4. **`index_aggregates`**（Act 1.4 · `reveal`）
   - **视觉装置**：圆弧退场，取样指针落到真实榜名 Artificial Analysis。沿课中出现的同一模型名 GPT-5.5 逆向展开「数据集 → 指数」的汇合线；不伪造原榜未念出的精确点位或权重。 材质：A/gold 汇合读头；B/cyan 数据集名。
   - **双语锚点**：智能指数 · Intelligence Index | 任务集合 · Benchmark suite

5. **`price_second_axis`**（Act 1.5 · `prose`）
   - **视觉装置**：竖向指数标尺原位不动，从轴脚横向展开推理费用轴；用空心投影线在纵轴读能力、横轴读费用。只沿课堂图的方向关系追踪点群轮廓，横向离散保留，不补价格刻度。 材质：A/cyan 模型点；B/blue 模型名签。
   - **双语锚点**：推理费用 · Inference cost | 智能指数 · Intelligence Index

6. **`choice_and_usage`**（Act 1.6 · `prose`）
   - **视觉装置**：费用轴端点接出两份匿名回答的 A、B 选择触点；一张票漂到偏好栏，请求流则从双方下方独立经过。固定同一位发问者，票与调用分轨，不以票冒充使用量。 材质：A/gold 选票；B/purple 匿名回答。
   - **双语锚点**：作答偏好 · Preference | 实际使用 · Usage

7. **`router_sample`**（Act 1.7 · `prose`）
   - **视觉装置**：让请求线穿过 OpenRouter 的 B 类入口再分流，入口外的调用线始终绕行。只在入口内加总，玻璃边界与统计分母同时高亮，远处未观测部分保持空心，不画市场份额。 材质：A/green 平台内请求流；B/blue 入口。
   - **双语锚点**：统一入口 · Endpoint | 平台用量 · Platform usage

8. **`probability_of_corpus`**（Act 1.8 · `prose`）
   - **视觉装置**：路由入口平滑收束成语料读头，以 Penn Treebank 的 WSJ 来源标识固定文本带；p₁、p₂、… 每读一格进入乘积符号。条宽只表示同一步的条件概率质量，未提供的小数不作测量值显示。 材质：A/gold 条件质量条；B/cyan 词元带。
   - **双语锚点**：序列概率 · Sequence probability | 条件概率 · Conditional probability

9. **`normalize_per_token`**（Act 1.9 · `number`）
   - **视觉装置**：读头不换轨；左边每个词元贡献一段实心负对数长度，右边同步从联合概率变成 −log p(D)/n，再取 exp。分母 n 与已读格数一起增长，固定一条均值基线，沿它读出 PPL。 材质：A/gold 累积损失；B/cyan 被评分词元。
   - **双语锚点**：逐词元损失 · Loss per token | 困惑度 · Perplexity

10. **`one_billion_words`**（Act 1.10 · `number`）
   - **视觉装置**：把三条语料带按各自的 train/test 接缝对齐，聚焦 1BW，另两条降至 0.18。固定纵向 PPL 尺，旧点 51.3 与新点 30.0 错列显现，金色括线从两端合拢量差，不把它读成准确率。 材质：A/green 新模型数据点；B/blue 语料来源。
   - **双语锚点**：同分布 · In-distribution | 十亿词基准 · One Billion Word

11. **`webtext_changes_split`**（Act 1.11 · `prose`）
   - **视觉装置**：原来的测试半幅留在同一坐标，训练半幅退开，单条 WebText 40 GB 文本带从另一侧接入 GPT-2，再伸向各测试集。读到 zero-shot 的含义时高亮被绕开的本地训练入口。 材质：A/gold 语料量条；B/blue 模型与语料名。
   - **双语锚点**：网页语料 · WebText | 零样本 · Zero-shot

12. **`small_corpus_reversal`**（Act 1.12 · `reveal`）
   - **视觉装置**：保留基准行和低值优先的轴，在 PTB 行将约 46 与约 35 两点连起来；1BW 行只给出已知相对次序，不添读数。训练与测试来源之间留下未判定的重叠区，最后让测试文本带接入下一幕。 材质：A/cyan 旧点、gold 新点；B/blue 测试集行。
   - **双语锚点**：迁移 · Transfer | 分布外评测 · Out-of-distribution evaluation

---

## Act 2 · 只给哪些词打分 · Which tokens count? · 原录 [00:09:43–00:18:13]

13. **`believers_objective`**（Act 2.1 · `prose`）
   - **视觉装置**：接住上幕测试带，把真分布 t 的轮廓钉在上方；下方模型 p 的高饱和质量条沿同一词元轴调整。语料读头随样本走，固定总概率质量与词元位置，保留跨镜同姿。 材质：A/cyan 模型质量条；B/blue 取样来源。
   - **双语锚点**：真实分布 · True distribution | 模型分布 · Model distribution

14. **`entropy_floor`**（Act 2.2 · `reveal`）
   - **视觉装置**：上方 t 不动，令下方两块等量反向移动；右边 H(t,p)=H(t)+KL(t‖p) 的余量随两轮廓对齐收至零。把 H(t) 的最低点垂直投到 exp(H(t))，两轴单位分开，原位留下 p=t。 材质：A/gold 额外损失段；B/cyan 词元行。
   - **双语锚点**：熵下限 · Entropy floor | 同一最优点 · Same minimizer

15. **`condition_on_problem`**（Act 2.3 · `prose`）
   - **视觉装置**：从重合的分布轮廓中选一条「问题」切片，左侧前缀锁定、右侧解答带随条件改变收缩。把生成解法的支路接回总损失尺，保留未被当前问题调用的概率质量。 材质：A/green 所选切片；B/blue 问题前缀。
   - **双语锚点**：给定问题 · Condition on a problem | 生成解法 · Sample a solution

16. **`stanford_year`**（Act 2.4 · `number`）
   - **视觉装置**：把录中原句 Stanford was founded in 1885 横排在 B 类词格内，逐词滑过时下方 A 类损失槽同步开启；不假定年份是所有分词器的一枚词元。定住句首和年份下方的同款计分括线。 材质：A/gold 计分位置；B/cyan 原句词格。
   - **双语锚点**：建校年份 · Founding year | 全句计分 · All positions

17. **`score_only_answer`**（Act 2.5 · `prose`）
   - **视觉装置**：前缀保留原位及白字，只使其计分槽退暗；分子和分母的金括线一起缩到 1885 对应的词元。右侧完整展示 p(年份∣前缀)，不能把条件文字也删掉。 材质：A/gold 参与平均的区段；B/blue 已知前缀。
   - **双语锚点**：条件困惑度 · Conditional perplexity | 作答区 · Response span

18. **`lambada_missing_word`**（Act 2.6 · `prose`）
   - **视觉装置**：在原录的 Do you honestly think I will want you to have a 后放一个空词格，问号在格外；把条件括线移到空位；上文展开成延伸的文本带，不填造遗失的答案。让空位下的精确匹配标记取代上一镜的概率读数。 材质：A/gold 末词命中位；B/cyan 原文短句。
   - **双语锚点**：完形填词 · Cloze | 末词 · Final word

19. **`distant_context`**（Act 2.7 · `prose`）
   - **视觉装置**：钉住同一个空位，先缩短阅读窗口再沿上沿向左展开；远处上下文到末词的弧线只走上方净空。焦点跟窗口边界移动，答案及字幕基线不动。 材质：A/cyan 远距关联端点；B/blue 上文词格。
   - **双语锚点**：长距离依赖 · Long-range dependency | 上下文窗口 · Context window

20. **`hellaswag_continuation`**（Act 2.8 · `prose`）
   - **视觉装置**：沿用前缀基线，把实录中的 A woman is outside… 与 The dog is running around, she… 接到四条候选末端。各端以选项字母标识，移动选择括线展示机制，不杜撰完整候选或标准答案。 材质：A/gold 续文选择点；B/blue 四个候选槽。
   - **双语锚点**：常识续写 · HellaSwag | 候选结尾 · Candidate endings

21. **`blackbox_scores_question`**（Act 2.9 · `question`）
   - **视觉装置**：在固定的评测端和提交端之间往返 D 与 log p；只收到目标词一格，其余候选位置留透明轮廓。口播结束前金弧不动且不显示；落音才保留末问字幕并走满 180f / 3.0s 金色倒计时环。 材质：A/gold 已收到的读数；B/cyan 返回字段。
   - **双语锚点**：返回值 · Reported log probability | 归一化 · Normalization

22. **`always_one`**（Act 2.10 · `reveal`）
   - **视觉装置**：金环合拢后在同前缀的不同候选旁各立一条高度为 1 的实心条；叠加后越过固定的总质量 1 横线。右轴仍读 log p=0、PPL=1，突出两个仪表各自回答了什么。 材质：A/coral 超额质量；B/blue 同前缀候选。
   - **双语锚点**：总质量 · Total mass | 对数概率 · Log probability

23. **`outputs_vs_bounds`**（Act 2.11 · `prose`）
   - **视觉装置**：保持收件端固定，上支路返回作答字母、与答案键原位比对；下支路返回似然界，实际似然位置以开区间保留。把先前的归一化尺逐步退下，两个检验入口不混用。 材质：A/green 匹配标记；B/cyan 答案与似然界。
   - **双语锚点**：答案核验 · Answer check | 似然界 · Likelihood bound

24. **`smooth_signal`**（Act 2.12 · `prose`）
   - **视觉装置**：把似然尺转为随训练规模连续变化的损失轨迹，旁边的作答只在跨过正确选项时改变标记；只画关系形状不标实测刻度。保留答案键，把下一幕考卷沿同一阅读基线送进。 材质：A/cyan 连续损失轨迹；B/blue 作答槽。
   - **双语锚点**：缩放规律 · Scaling laws | 逐题作答 · Task accuracy

---

## Act 3 · 四个选项也能难住专家 · How hard is an exam? · 原录 [00:18:13–00:31:52]

25. **`exam_sets_subject`**（Act 3.1 · `prose`）
   - **视觉装置**：答案键平滑对齐考卷的答题槽，数学、美国史、法律、道德四个真实科目依次经过同一命题窗口。聚焦中的一行保持饱和，其余留作背景，正确项先不揭晓。 材质：A/gold 命题位置；B/blue 科目行。
   - **双语锚点**：考试基准 · Exam benchmark | 答案键 · Answer key

26. **`mmlu_few_shot`**（Act 3.2 · `number`）
   - **视觉装置**：科目窗停在 high school mathematics，下面同轴展开已答的 Q→A 对和新的 Q→空格；左侧 57 个学科刻痕保持不动。已答项作为上下文退暗，最后一格单独计分。 材质：A/gold 学科刻痕；B/cyan 已答题对。
   - **双语锚点**：多学科测验 · MMLU | 少样本提示 · Few-shot prompting

27. **`mmlu_ceiling`**（Act 3.3 · `prose`）
   - **视觉装置**：固定 0–100% 准确率轴与四选一机会线 25%；较小模型、较大 GPT-3、录课时九十分段按顺序着色，只对已知数值落刻度。从顶端剩余带反推回一格未答对的题。 材质：A/green 成绩点；B/blue 模型名。
   - **双语锚点**：随机猜测 · Chance | 饱和 · Saturation

28. **`pro_changes_test`**（Act 3.4 · `reveal`）
   - **视觉装置**：同一题位先撤去有噪声的行，再横向展开 A–D 至最多 A–J；固定分母旁的机会标尺从 1/4 走到 1/10。在输出字母前给推理文本腾出独立通道，两种改动分别着色；末拍在独立准确率尺读到跨卷降幅 16%–33%，不与随机猜测共轴。 材质：A/gold 可选位置；B/cyan 字母槽。
   - **双语锚点**：进阶测验 · MMLU-Pro | 思维链 · Chain of thought

29. **`moving_exam_target`**（Act 3.5 · `prose`）
   - **视觉装置**：维持新卷的百分比纵轴，在 33% 附近与约 88% 各留一个历史读数；不把两点间连成连续实测曲线。摄像机沿空出的上边界移向 GPQA 的「可检索」入口。 材质：A/gold 新卷实测点；B/blue 基准版本。
   - **双语锚点**：分数回升 · Rising scores | 防搜索问答 · GPQA

30. **`google_proof_question`**（Act 3.6 · `question`）
   - **视觉装置**：固定一份题面，让出题人、同行、可搜索的外行三条答题路径绕其分开；钻石子集入口留空，答案不抢显。问句读完才保留末句字幕，让金色倒计时环走 180f / 3.0s，问题和三条路径原位。 材质：A/gold 空的准入阈位；B/blue 三类读者。
   - **双语锚点**：专家复核 · Expert validation | 钻石子集 · Diamond

31. **`diamond_review`**（Act 3.7 · `reveal`）
   - **视觉装置**：纸面切入①（PALETTE.paper，#F2F1EC）：按 Rein 等图 1 的真实作答记录重排，同行初答 A、B，复核后 B、B；外行 C、B、A。固定标准项 B，沿两行分别数出一致与至多一人命中；右下署 Rein et al., 2023。纸面退出只带走两组结果。 材质：A/green 认可标记；B/blue 读者及初答。
   - **双语锚点**：同行一致 · Expert agreement | 外行命中 · Nonexpert success

32. **`gpqa_baselines`**（Act 3.8 · `number`）
   - **视觉装置**：回到黑底，在同一 25% 机会线上展开专家 65%、外行 34%、GPT-4 39% 三根实心条；另以隔开的录课时间戳引出约 94%，不将之并作同次人机对照。缩小模型一侧的可分辨区仍保持亮色。 材质：A/cyan 人类柱、purple 模型柱；B/blue 测试条件。
   - **双语锚点**：人类基线 · Human baseline | 录课时读数 · Lecture snapshot

33. **`question_in_training`**（Act 3.9 · `prose`）
   - **视觉装置**：锁住刚才的成绩条，沿题目的上游追溯：题库文件与训练语料不必直接相连，同一来源可以分叉流入两边。关键分叉先亮蓝再转金，未知训练内容不涂成已证实的重叠。 材质：A/gold 共同来源的分叉点；B/blue 数据来源。
   - **双语锚点**：题目来源 · Source material | 训练暴露 · Prior exposure

34. **`last_exam_incentives`**（Act 3.10 · `number`）
   - **视觉装置**：把投稿沿图文两种输入轨送入审阅和模型筛选的固定窄口；出口聚成 2,500 道题的量条。$500k 与署名锚点轮替出现于征题端，既不暗示每题奖金，也不虚构淘汰率。 材质：A/cyan 入选题量条；B/blue 题型。
   - **双语锚点**：人类最后的考试 · Humanity’s Last Exam | 征题奖励 · Prize pool

35. **`private_exam_snapshot`**（Act 3.11 · `prose`）
   - **视觉装置**：同一题库从公开支路分出私有封套，只在送测接口处开启。沿独立的成绩轴从个位数区移焦到原录 64.7%，保留到 100% 的余量；不把两份题库误作这根轴的分母。 材质：A/gold 已得准确率；B/blue 公开与私有题集。
   - **双语锚点**：私有留出集 · Private holdout | 得分余量 · Headroom

36. **`grade_a_letter`**（Act 3.12 · `prose`）
   - **视觉装置**：固定答案键 C，让直接生成的 C 与推理末尾提取的 C 沿不同路径落在同一格；只对提取结果判等。淡出字母格，留下容纳自由文本的同宽回答区域，接入甜菜沙拉的请求。 材质：A/green 命中标记；B/cyan 生成与提取的选项。
   - **双语锚点**：答案提取 · Answer extraction | 精确匹配 · Exact match

---

## Act 4 · 甜菜沙拉没有答案键 · Who judges an open answer? · 原录 [00:31:52–00:44:58]

37. **`beet_salad`**（Act 4.1 · `prose`）
   - **视觉装置**：沿上一镜空出的回答区铺开实录里的 beet salad、herbs、work well、won’t 四个请求片段；固定问题，把唯一答案键撤出。留下两条开放续答路径，不替模型编食谱。 材质：A/gold 两条续答分支；B/cyan 请求原词。
   - **双语锚点**：甜菜沙拉 · Beet salad | 开放请求 · Open-ended request

38. **`two_anonymous_answers`**（Act 4.2 · `prose`）
   - **视觉装置**：同一甜菜问题上方分岔，末端只露匿名 A、B，模型名留在不可见侧。按 A、B、同样好、都不好依次给出可选票位；选票落入对应模型对之间，固定问题基线。 材质：A/gold 单张选票；B/blue 匿名输出位。
   - **双语锚点**：匿名对答 · Blind pair | 两两偏好 · Pairwise preference

39. **`ratings_from_votes`**（Act 4.3 · `number`）
   - **视觉装置**：左侧票据以模型对为基线累积；右侧固定横轴 Rₐ−Rᵦ 与平滑胜率曲线。金点沿曲线连续移动，零分差处标 1/2，只示拟合关系，不填现场未报的 Elo 积分。 材质：A/gold 曲线上读点；B/blue 参评模型对。
   - **双语锚点**：埃洛分差 · Elo rating difference | 偏好概率 · Preference probability

40. **`visitors_are_a_sample`**（Act 4.4 · `prose`）
   - **视觉装置**：沿投票端反向拉远，只圈住确实来到 Arena 的人；免费入口接到真实提问流，异常投票用另一支路表示可能性。固定样本边界，圈外人群不补比例。 材质：A/cyan 样本内票流；B/blue 访问入口。
   - **双语锚点**：访问者样本 · Visitor sample | 自我选择 · Self-selection

41. **`preference_question`**（Act 4.5 · `question`）
   - **视觉装置**：将棋局结果与同一张聊天选票在两行对齐，胜负一侧可判定，聊天一侧「符合意图」「事实正确」仍分开悬置。口播期间不画弧，末问落音后锁定两行及末句字幕，金色倒计时环独走 180f / 3.0s。 材质：A/gold 待解释的一票；B/blue 作答者位置。
   - **双语锚点**：胜负 · Game result | 用户意图 · User intent

42. **`pleasant_or_correct`**（Act 4.6 · `reveal`）
   - **视觉装置**：环退后一张实心选票沿原路落位；从票背后分别引出文风、正确性、迎合三个可能依据，一票不能把它们反解。未核实的事实保留空心轮廓，投票读数保持不变。 材质：A/gold 实投票；B/purple 潜在依据。
   - **双语锚点**：迎合 · Sycophancy | 正确性 · Correctness

43. **`sparse_match_graph`**（Act 4.7 · `prose`）
   - **视觉装置**：固定原有模型节点，票据压成一条比较边；依次让新节点用一条边接入连通部分。未对战的模型对之间保持空白，摄像机沿已有路径寻路，不凭空补成全连接图。 材质：A/cyan 连通节点；B/blue 模型名签。
   - **双语锚点**：比较图 · Comparison graph | 连通 · Connected

44. **`alpaca_reference`**（Act 4.8 · `number`）
   - **视觉装置**：将流动提问收成固定的 805 条指令带；同一条指令分送两路，对照端和裁判端同时描亮 GPT-4 Preview 的同色边框。每道胜负进入同一胜率分母，两个角色绝不合为一框。 材质：A/green 获胜票；B/purple 参照与裁判。
   - **双语锚点**：羊驼评测 · AlpacaEval | 参照回答 · Baseline response

45. **`length_reward`**（Act 4.9 · `reveal`）
   - **视觉装置**：固定两份回答的文本及原投票，长度差作为独立横轴，拟合偏好曲线不动；沿曲线把读数点滑到 Δ长度=0，再投影胜率。不要让模型输出真的被裁短，亦不画未经给出的胜率增幅。 材质：A/gold 等长位置；B/blue 原始回答。
   - **双语锚点**：长度控制 · Length control | 等长胜率 · Adjusted win rate

46. **`metric_for_a_metric`**（Act 4.10 · `number`）
   - **视觉装置**：沿用等长读数位，左右对齐 AlpacaEval 与 Arena 的同批模型名次；中间只显示秩相关 0.98。将覆盖此批模型的括线锁定，未来模型留在括线外，不把 0.98 涂成逐题命中率。 材质：A/cyan 对齐的名次点；B/blue 模型集合。
   - **双语锚点**：排名相关 · Rank correlation | 人类偏好 · Human preference

47. **`wildbench_checklist`**（Act 4.11 · `number`）
   - **视觉装置**：把 1,000,000 次对话收束到 1,024 个实例；固定其中一个请求，将请求条件逐条接到它自己的检查行。沿用上镜的相关尺读 0.95，原 0.98 退暗，两组比较不相加。 材质：A/gold 选中实例；B/blue 分项检查清单。
   - **双语锚点**：逐题清单 · Task-specific checklist | 真实对话评测 · WildBench

48. **`direction_not_absolute`**（Act 4.12 · `prose`）
   - **视觉装置**：将固定的两份答卷从任意的 7/10、8/10 刻度下移开，改在两者之间放一根有方向的偏好箭头。沿用逐题清单，轮换人类与模型两个阅卷入口，末帧留出下一幕可执行的输出槽。 材质：A/green 方向标；B/cyan 评分细则。
   - **双语锚点**：相对判断 · Pairwise judgment | 评分细则 · Rubric

---

## Act 5 · 从一段回答到一份能用的补丁 · What did the agent do? · 原录 [00:44:58–00:53:56]

49. **`from_text_to_action`**（Act 5.1 · `prose`）
   - **视觉装置**：让上一镜作答槽接到软件仓库的前后状态；原位保留模型框，在框外接入决定可见信息和工具的 B 类框架。可移动量是仓库状态，参考系是同一份任务要求。 材质：A/green 状态差分；B/blue 模型与运行框架。
   - **双语锚点**：行动结果 · Outcome | 运行框架 · Scaffold

50. **`repository_and_issue`**（Act 5.2 · `number`）
   - **视觉装置**：展开 12 条仓库脊线，在汇总端标 2,294；焦点缩到单个 issue 与同版本代码的交点。沿交点抽出一张有加减行位的补丁，不凭空写问题编号、文件内容或通过数。 材质：A/gold 仓库与任务刻痕；B/cyan 问题单和补丁。
   - **双语锚点**：问题单 · Issue | 代码补丁 · Patch

51. **`repair_without_regression`**（Act 5.3 · `prose`）
   - **视觉装置**：测试名作为固定行，补丁沿中央时间线通过后，第一组结果由珊瑚色转绿，第二组绿灯原位不变。替换另一份补丁只重走测试线，不以文本相似度给分。 材质：A/green 通过灯、coral 失败灯；B/blue 测试行名。
   - **双语锚点**：修复测试 · Fail to pass | 回归测试 · Pass to pass

52. **`verified_time_series`**（Act 5.4 · `reveal`）
   - **视觉装置**：固定 Verified 版本铭牌和百分比轴，先亮 2024 年约 16% 再亮录课时约 93% 的端点。沿结果线回溯到实际测试，把原题库总数留在前镜，不拿它当 Verified 的分母。 材质：A/gold 已解决比例；B/blue 复核版标签。
   - **双语锚点**：复核题集 · SWE-bench Verified | 解决率 · Resolved rate

53. **`terminal_environment`**（Act 5.5 · `number`）
   - **视觉装置**：上镜仓库缩入终端窗口一角，固定命令行输入边界，在另一端把 93 位贡献者和 89 项任务分别归组。人类工时轴从约 1 小时延至超过 1 周，末端开放，不画成模型用时。 材质：A/cyan 工时跨度；B/blue 终端任务。
   - **双语锚点**：终端环境 · Terminal Bench | 人类工时 · Human completion time

54. **`same_model_question`**（Act 5.6 · `question`）
   - **视觉装置**：固定两行相同的 model 与任务集，两条结果端留不同位置但不加杜撰数值；遮去框架名，位置只留金色虚框。口播中不显环，落音保留问句并启动 180f / 3.0s 金色倒计时环。 材质：A/gold 两个读数端点；B/blue 相同模型名。
   - **双语锚点**：相同权重 · Same weights | 差异归因 · Attribution

55. **`scaffold_changes_result`**（Act 5.7 · `reveal`）
   - **视觉装置**：金环退去，两行透出各自的 scaffold 槽；同一模型轮廓保持套准，把框架选入下一次调用的不同信息路径逐一描亮。不同结果端点只代表原录中的有差别，不指称特定框架胜出。 材质：A/green 评定结果；B/purple 框架名。
   - **双语锚点**：系统组合 · Model plus scaffold | 框架选择 · Agent scaffold

56. **`cybench_evidence`**（Act 5.8 · `number`）
   - **视觉装置**：在固定比赛边界内放置 40 个无字挑战格，完成证据用 flag 与核验槽对齐；另在上边单列首解时长轴，两种读数分离。只画评定输入和结果，不展示攻击内容。 材质：A/green 核验命中；B/blue 挑战及标记位。
   - **双语锚点**：夺旗竞赛 · CyBench | 首解时间 · First-solve time

57. **`solved_benchmark`**（Act 5.9 · `prose`）
   - **视觉装置**：沿用挑战格，固定整套题的位置，早期约 10% 与录课时全解依次显现；把时间拨回只改变亮格，不画出逐题解法。末端抽出一条变长的通用任务记录，接下镜数据工作。 材质：A/cyan 完成格；B/blue 题集版本。
   - **双语锚点**：完成率 · Completion rate | 任务记录 · Task history

58. **`kaggle_submission`**（Act 5.10 · `number`）
   - **视觉装置**：固定一次 Kaggle 提交的评分口，任务描述、数据、训练结果沿时间轴先后入位；75 是竞赛总数，标在集合括号外。代码注释与实际提交物分层，只有提交物进入评分口。 材质：A/gold 提交节点；B/blue 竞赛工作项。
   - **双语锚点**：机器学习竞赛 · MLE-bench | 竞赛提交 · Submission

59. **`plan_and_delegate`**（Act 5.11 · `prose`）
   - **视觉装置**：保留竞赛工作线，把「读数据、训练、提交」按真实因果摆成可勾选的计划；一次已完成的训练子任务只把结果返回主线，细节止于分支。任务终点固定，变化的是上下文占用。 材质：A/green 完成勾；B/cyan 待办项。
   - **双语锚点**：明确计划 · Explicit plan | 分工 · Delegation

60. **`memory_and_system`**（Act 5.12 · `prose`）
   - **视觉装置**：固定上下文窗的容量边界，竞赛中间结果先写到外部文件，需要时仅移回相关一段。把 model 与 scaffold 一起框进成绩名下，外框沿下一幕网格边缘自然退场。 材质：A/gold 回读的结果；B/blue 文件与上下文窗。
   - **双语锚点**：持久记忆 · Persistent memory | 系统评测 · System evaluation

---

## Act 6 · 补上黄色矩形，再问何为安全 · Reasoning and safety · 原录 [00:53:56–01:05:09]

61. **`reasoning_without_facts`**（Act 6.1 · `prose`）
   - **视觉装置**：退去上一幕所有文本，只保留正对观众的平面输入输出格。用课程第一版矩形题的已给输入输出对作参照，固定格距与方向；不另造有名称的谜题或难度分数。 材质：A/cyan 网格中的已知格；B/blue 输入输出短签。
   - **双语锚点**：抽象与推理 · ARC-AGI | 陌生规则 · Novel rule

62. **`grid_prediction_question`**（Act 6.2 · `question`）
   - **视觉装置**：锁住给定图对及测试输入，只在相同格坐标之间移动观察框；目标图轮廓空置，黄色填充不预演。问句落音前不画环；之后保留末问字幕，以 180f / 3.0s 金色倒计时环留出观察时间。 材质：A/yellow 已给样本色格；B/blue 图对索引。
   - **双语锚点**：输入输出对 · Input–output pair | 待补图格 · Missing output

63. **`yellow_rectangle`**（Act 6.3 · `reveal`）
   - **视觉装置**：金环消退，按录课所述补黄成矩形，只让应改变的格平滑着色；原已占用格的轮廓钉住不动。高亮差分后将完整输出与上方已给样本按同坐标对齐。 材质：A/yellow 应填格；B/blue 给定与预测短签。
   - **双语锚点**：补全矩形 · Complete the rectangle | 改动格 · Changed cells

64. **`reasoning_models_arrive`**（Act 6.4 · `number`）
   - **视觉装置**：固定年份轴，ARC-AGI-1 在 2024 前靠近底部，o1、o3 到来区间出现上升，第二版另起一轨；均不伪造精确率。保留两代模型共享的预训练底层，不能把相关时间点画成因果量。 材质：A/cyan 第一版轨迹、green 第二版轨迹；B/blue 版本与模型名。
   - **双语锚点**：推理模型 · Reasoning models | 版本演进 · ARC-AGI-1 / 2

65. **`interactive_puzzles`**（Act 6.5 · `prose`）
   - **视觉装置**：保持方格舞台，移走静态输出槽，换成动作后可变化的场面与观察框；不把某条未证实的游戏规则画成原题。已有两版的轨迹退暗，第三版从自己的轴脚起笔。 材质：A/gold 观测位置；B/blue 交互记录。
   - **双语锚点**：交互环境 · ARC-AGI-3 | 观察反馈 · Feedback

66. **`human_prior`**（Act 6.6 · `prose`）
   - **视觉装置**：固定一块非测试用的已给网格，原格中心渐变成对应的文本字符，保留行列邻接。把「人可解」筛选框停在画侧，开放数学问题在它之外；不把讲者犹疑的边长当规格。 材质：A/cyan 对应格；B/blue 字符表示。
   - **双语锚点**：人类先验 · Human prior | 空间表示 · Spatial representation

67. **`crash_test_and_refusal`**（Act 6.7 · `number`）
   - **视觉装置**：网格边界化为碰撞试验的固定墙和乘员位置，车体平移到墙、乘员观测点保持可见；叠化为语言系统的请求和拒绝结果。510 标在行为集合括号上，不展示有害请求正文。 材质：A/coral 请求状态标记；B/blue 行为类别。
   - **双语锚点**：碰撞试验 · Crash test | 危害行为 · HarmBench

68. **`policy_taxonomy`**（Act 6.8 · `number`）
   - **视觉装置**：纸面切入②（PALETTE.paper，#F2F1EC）：排出 AIR-Bench 2024 原题名中的短语 Risk Categories from Regulations and Policies，金括线从 Regulations and Policies 指回 Risk Categories；将原文的 314 类、5,694 条分列于两端，右下署 AIR-Bench, 2024。镜末只带走分类树，背景退黑。 材质：A/gold 类别与提示数量条；B/blue 文献来源。
   - **双语锚点**：政策来源 · Policy sources | 风险分类 · Risk taxonomy

69. **`refusal_robustness`**（Act 6.9 · `prose`）
   - **视觉装置**：回到黑底，固定预期「拒绝」，并置开放模型与封闭服务的实际输出状态；只勾出历史实验中偏离预期的方向。实际危害的观测槽保留空心，不放提示串、示例请求或操作流程。 材质：A/coral 意外服从点；B/blue 测试条件。
   - **双语锚点**：跨模型迁移 · GCG transfer | 行为与后果 · Behavior and consequence

70. **`situated_risk`**（Act 6.10 · `prose`）
   - **视觉装置**：锁住同一枚「编造事实」输出标记，上方使用场景依次换为医疗、法律、金融、闲聊；后果沿独立轨分叉，无凭空设定的损失倍数。原有政策树在侧边淡出。 材质：A/coral 事实偏差点；B/blue 使用情境。
   - **双语锚点**：使用情境 · Context of use | 事实错误 · Hallucination

71. **`risk_direction`**（Act 6.11 · `reveal`）
   - **视觉装置**：以同一个能力提升方向作水平参照，医疗事实错误风险的箭头向下，可能的滥用风险另向分开；均用定性箭头不编风险概率。再把迎合与受益分配放在各自观察轴上，不能合成总分。 材质：A/green 正确性改善、coral 滥用风险方向；B/blue 风险名。
   - **双语锚点**：能力与安全 · Capability and safety | 风险方向 · Direction of risk

72. **`two_uses`**（Act 6.12 · `prose`）
   - **视觉装置**：将同一枚 CyBench 完成标记钉在中央，两条外向路径分别止于防护用途和滥用风险；固定标记不因换读者而改分。不画任何操作步骤，让「用途」这条线直接接下一幕的职业场景。 材质：A/gold 同一成绩点；B/blue 用途名称。
   - **双语锚点**：双重用途 · Dual use | 使用场景 · Setting of use

---

## Act 7 · 考题从哪里来，分数给谁用 · Realism, validity and purpose · 原录 [01:05:09–01:18:29]

73. **`nine_sectors`**（Act 7.1 · `prose`）
   - **视觉装置**：沿上幕用途线展开 9 个行业位置，从中拉出护士、地产经纪、影视剪辑的工作轨；14 年标在出题人的经验尺上。固定「实际工作」取样边界，不把职业画成行业或用年限代表任务时长。 材质：A/cyan 行业位置；B/blue 职业名。
   - **双语锚点**：生态效度 · Ecological validity | 行业任务 · GDPval

74. **`clinical_tasks`**（Act 7.2 · `number`）
   - **视觉装置**：保留职业轨里的临床人员，29 个贡献者刻痕与 121 项任务的集合分层连结；不要给每人平均分配任务。固定一份选择题的作答口，让临床工作输出在另一侧展开。 材质：A/green 任务集合；B/blue 临床来源。
   - **双语锚点**：临床应用评测 · MedHELM | 临床任务 · Clinical tasks

75. **`privacy_and_patterns`**（Act 7.3 · `prose`）
   - **视觉装置**：固定隐私边界，里面按会话分组、外面只让任务类别经过汇总口。想追查某次失误时把镜头沿同一路径退回，停在边界；不生成看似真实的私人病历或聊天记录。 材质：A/cyan 类别汇总量；B/blue 隐私边界内的会话。
   - **双语锚点**：使用模式 · Clio | 隐私边界 · Privacy

76. **`where_split_went`**（Act 7.4 · `prose`）
   - **视觉装置**：将 ImageNet、SQuAD 的 train/test 固定隔板，与公开网络语料中的不明边界叠化对照。正确答案保持同一位置，让两条可能的来源线并入该点，不点亮「已污染」结论。 材质：A/gold 同一正确结果；B/blue 训练与测试来源。
   - **双语锚点**：训练测试重叠 · Train–test overlap | 泛化 · Generalization

77. **`order_question`**（Act 7.5 · `question`）
   - **视觉装置**：在固定读头下移动整道题的玻璃条，同一条内的词和答案始终绑在一起，只换行序。概率读数暂不指向任一排列；问句落音后保留字幕，才显示并走完 180f / 3.0s 金色倒计时环。 材质：A/cyan 题序位置点；B/blue 带题号的整题条。
   - **双语锚点**：可交换性 · Exchangeability | 整题换序 · Permutation

78. **`original_order_and_disclosure`**（Act 7.6 · `reveal`）
   - **视觉装置**：金环归零后固定整题集合，把原序的对数似然与乱序分布并置，只标检验方向不造检出率。再让有自然先后的题保留顺序箭头；旁侧给模型提供方的分数接上重叠检查记录。 材质：A/gold 原序读数；B/blue 提供方披露字段。
   - **双语锚点**：原序偏好 · Canonical-order preference | 重叠披露 · Overlap reporting

79. **`fresh_after_cutoff`**（Act 7.7 · `prose`）
   - **视觉装置**：固定训练截止竖线，新网页、论文、代码分别在右侧落位；反向追踪新仓库的旧代码时，来源线越过截止线回到左侧。两个时间戳同时保留，不能只移动发布日期。 材质：A/cyan 发布点、gold 来源点；B/blue 版本与来源。
   - **双语锚点**：时间切分 · Temporal holdout | 内容来源 · Provenance

80. **`private_writing`**（Act 7.8 · `prose`）
   - **视觉装置**：保留公开边界，把「内部代码」「未发表退稿」两份来源固定在边界内。遮去内容只显示出处状态，读头沿私人文本取 log p；出题与标准答案的槽自然退场。 材质：A/gold 私有评分范围；B/blue 内部材料名。
   - **双语锚点**：私有评测 · Private evaluation | 私人文本 · Unpublished text

81. **`unanswerable_items`**（Act 7.9 · `prose`）
   - **视觉装置**：把一份可供核对的证据槽钉在题面旁；问曲线时槽内空缺，问袜子时脚部不可见。先后移除判错标记，再回到 SWE-bench 的原版与复核版之分，不补画缺失证据或假照片。 材质：A/coral 证据缺口的指示点；B/blue 问题残片。
   - **双语锚点**：题目审计 · Item audit | 缺失证据 · Missing evidence

82. **`empty_agent_output`**（Act 7.10 · `reveal`）
   - **视觉装置**：保持提交区真的为空，旁边的评测读数却停在约 38%；保留该失配至少 3.5s。沿一次成功判定逆向展开输入、输出和评分事件，把注意力移到缺失的核查，不捏造所涉基准名称。 材质：A/coral 空答所得分段；B/blue 提交和评定记录。
   - **双语锚点**：空回答 · Empty response | 轨迹审查 · Docent

83. **`purpose_and_method`**（Act 7.11 · `prose`）
   - **视觉装置**：将同一成绩交给采购、研究、政策、开发四个阅读位置，依次只亮一处；下方固定 train/test 后替换算法，再松开约束比较整套系统。沿用同一输出端，看哪些条件还保持相同。 材质：A/gold 当前决策位置；B/blue 读者角色。
   - **双语锚点**：评测目的 · Purpose | 方法与系统 · Methods and systems

84. **`closing_end`**（Act 7.12 · `prose`）
   - **视觉装置**：固定同一验证损失终点，计时线到达即停；比较产品时把选择焦点交给使用者。最后让 Act 1 的训练材料带回到读头，金色光标停在「训练数据 · Training data」，末句字幕保留至落音，再定格 120f / 2.0s 收黑。 材质：A/gold 达标点；B/blue 训练材料带。
   - **双语锚点**：速训竞赛 · nanoGPT speedrun | 训练数据 · Training data
