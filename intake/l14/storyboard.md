# 分镜 · L14（哪些数据值得再读：从网页过滤、MinHash 去重到混合与后训练）

7 幕 × 12 镜，60 fps。金色读头始终指出模型下一次究竟读到什么：网页上的一段正文、重复片段中的一个代表、混合池里的一条序列，最后是教师给同一道题的另一种回答。原录时码用于查证；本片不照搬原片钟。

- **舞台与材质**：正文纯黑 `#000000`，以下色名均取自 `PALETTE`。A 类是无字或极简数字的实心数据几何，不透明度 0.86、白边 1–1.5px；B 类载字容器用直角琉璃，不透明度 0.36、2px 饱和描边、白字。gold 指正读对象，green 指保留或命中，coral 指排除；未聚焦同级降至 0.18，axis 只画细轴。稳定装置宽占安全区 55–86%、高占 45–78%。数学镜保持一侧实物或计数、一侧随之变形的公式。
- **字与接点**：全程二维，正文至 y=890，主字幕 y=930–1060。中文用 Noto Serif CJK SC，英文与数学用 Latin Modern，代码用等宽体。轴签 ≥20px、出处 ≥18px；双语短锚点轮替，同帧非公式、非样本中文说明 ≤20 字。汉字整字上浮淡入；位置和缩放用浮点缓动，不插值字号。变形前 15f 退字，同物传同姿，换物按图元叠化（相邻帧总透明度差 <12）或 24f 净黑，不另设章门。
- **帧钟**：定轨后从 `intake/l14/voice-manifest.json` 取口播镜长，从 `intake/l14/word-timings.json` 取词首整数帧；字幕与动作共用 60 fps 帧表。读数在对应词首 ±9f 内落位；分句拼回须与整条中文字幕一致，字幕覆盖尾音。问镜按下列逐镜指令留问，普通镜不另加静默演算。
- **仅两处暖纸**：镜 10（Act 1.10，fastText 的 PyTorch 表达式）和镜 66（Act 6.6，Olmix 原表节选）。纸为 `PALETTE.paper`（`#F2F1EC`），1px `#C8C6BE` 直边，右下署名；只在对应语句内留读约 6–8 秒。两纸之间有 55 个完整镜头、4,590 个英文词；即使两张纸各占满本镜，以 170 词/分且不计静默，上次退纸至下次入纸仍有 27 分 0 秒以上。定轨留足 54,000f / 15 分钟，严于 18,000f / 5 分钟下限；其余镜均为纯黑舞台。

## Act 1 · 一张网页怎样摊成一行词 · From page to token stream · 原录 [00:00:05–00:11:27]

本幕仅镜 10 短入暖纸，其余全为纯黑 `#000000` 舞台与深色琉璃。

1. **`page_before_words`**（Act 1.1 · `prose`）
   - **视觉装置**：固定 B/blue 的 HTML 起行，金色读头穿过 nav、ad 才抵达 article；读头右侧同一基线留给输出词流。GitHub → dump/crawl 的来源签沿上方路径退场，不挤进正文。
   - **双语锚点**：正文 · Article | 抓取 · Crawl

2. **`keep_navigation`**（Act 1.2 · `prose`）
   - **视觉装置**：沿用 article 起行，B/cyan 的 nav、footer 在两份 HTML 中对齐；切换焦点到页面结构时，先前退到 0.18 的 nav 原位回亮。输出括线随保留范围伸缩，坐标原点不动。
   - **双语锚点**：导航 · Navigation | 保留范围 · Selection

3. **`nested_table`**（Act 1.3 · `question`）
   - **视觉装置**：在同一 B/blue 表行中展开真实 HTML 标签 table、tr、td，再从一个 td 向下露出内层 tr；横向和纵向两条 A/cyan 读路停在分叉，不提前选择。保留嵌套格到答镜。
   - **双语锚点**：嵌套表 · Nested table | 读序 · Reading order
   - **思考窗**：口播期间（f < row.frames）不挂环、不转动；仅在落音 f = row.frames 才启动 180f / 3.0s 金色倒计时圆弧（PALETTE.gold，holdFrames = 180）。保留最后一句问字幕，环走完才揭晓。

4. **`lossy_order`**（Act 1.4 · `reveal`）
   - **视觉装置**：从分叉承接，读头沿外行、内行、返回外行连续移动；下方 B/green 单行随之延长，上方原表锁定。点亮两个顺序相邻却属于不同层的 td，随后淡去边界，仅保留词流。
   - **双语锚点**：线性化 · Linearization | 层级 · Hierarchy

5. **`parser_choice`**（Act 1.5 · `prose`）
   - **视觉装置**：让同一 B/cyan 源行分送 Resiliparse 与 Trafilatura，比较端仅用 A/gold 括线指出 extended DCLM 一侧的优胜关系，不造分数。上游的 article 基线原位留到下一镜。
   - **双语锚点**：抽取器 · Extractor | 下游评测 · Evaluation

6. **`truncated_pdf`**（Act 1.6 · `prose`）
   - **视觉装置**：同一 URL 签不动，B/purple 的 PDF 字节流在 EOF 前断开；复取只补齐后段，完成后才在同处显出页面。读头停在图像边界，刻意和下一镜的文字基线错层。
   - **双语锚点**：截断 · Truncation | 重新抓取 · Recrawl

7. **`pdf_layout`**（Act 1.7 · `prose`）
   - **视觉装置**：B/purple 扫描页的字形与旁侧 B/blue 的 h1、p 在同一高度对齐。A/gold 扫线连续下移，字形进入词流，标签仍只挂在 HTML 一侧；不显示虚构识别率。
   - **双语锚点**：文字识别 · OCR | 版面 · Layout

8. **`target_and_raw`**（Act 1.8 · `prose`）
   - **视觉装置**：B/blue 的 T 小集悬在原位，B/green 的 T′ 从 R 内部抽出，始终不复制 T；A/gold 读头贯穿 R 的整条词流，把 100T 锚在输入端，不能贴在筛后端。
   - **双语锚点**：目标集 · Target | 原始池 · Raw pool

9. **`kenlm_counts`**（Act 1.9 · `number`）
   - **视觉装置**：固定 B/cyan 的 the cat，把 in 贴到右侧，左侧 A/gold 分子括三词、分母括前两词；遇到未见上下文时缩到 cat。右侧排出伴随代码中的 Stanford、regrade、asdf、the 四个短输入，不配虚构分值。
   - **双语锚点**：词组计数 · N-gram count | 平滑 · Smoothing

10. **`classifier_projection`**（Act 1.10 · `prose`）
   - **视觉装置**：镜 10 入第一处暖纸：自排 L123 的真实 PyTorch 表达式，右下角 Stanford CS336 · fastText；纸外 A/cyan 向量列在固定平均线上相加，B/blue 类别行保持原位。纸退后接 the cat、cat in → 同一桶 2。
   - **双语锚点**：词向量 · Embedding | 类别分数 · Class score

11. **`density_ratio`**（Act 1.11 · `reveal`）
   - **视觉装置**：同一词位改看两列 A/green、A/blue 概率：固定词号 0…3，照 L191–192 排 p、q，末列 0.4／0.1 得 4；下方按已抽到的样本归一，不把分布比读成概率。
   - **双语锚点**：密度比 · Density ratio | 重采样 · Resampling

12. **`budget_at_filter`**（Act 1.12 · `prose`）
   - **视觉装置**：B/blue 原文输入不变，同一分数轴先起竖直截线，再替换为随分数升高的保留概率线；A/gold 读头从被筛页过渡到下一幕同轴的语言概率。无具体模型输出处不标小数。
   - **双语锚点**：保留概率 · Retention | 训练预算 · Token budget

## Act 2 · 同一把筛子，为何要换刻度 · A cutoff depends on the run · 原录 [00:11:27–00:22:55]

全幕纯黑 `#000000`，仅用实心数据体与深色琉璃。

13. **`language_gate`**（Act 2.1 · `prose`）
   - **视觉装置**：让 B/blue 的 Wikipedia、Tatoeba、SETimes 三排并入 lid.176；A/green 保留线固定在 0.5，金色读头划过 English 标签，只显示规则端的数，不给输入配概率。
   - **双语锚点**：语种 · Language | 英语门槛 · English cutoff

14. **`one_label`**（Act 2.2 · `prose`）
   - **视觉装置**：固定 B/cyan 句框，依次换 Hello!、Bonjour!、Feliz Navidad 与 Merry Christmas 的同句两端；A/gold 读头越过语种交界，输出只留一个槽。短问候和混语不叠字。
   - **双语锚点**：短文本 · Short text | 语码转换 · Code-switching

15. **`math_gate`**（Act 2.3 · `number`）
   - **视觉装置**：B/blue 网页行分出 LaTeX 标记；A/cyan 的困惑度标尺显示 <15000，标记位与尺分开，文档身份不动。第三个读头从同一行读出数学分类分数。
   - **双语锚点**：数学标记 · Math markup | 困惑度 · Perplexity

16. **`math_thresholds`**（Act 2.4 · `reveal`）
   - **视觉装置**：两根同尺度 A/gold 门线分别滑到 0.17、0.8；B/green 入选流在同一出口相接，仅出口计 14.7B tokens。随后将 1.4B parameters 挂在模型一侧，与词元量错开。
   - **双语锚点**：条件门槛 · Conditional cutoff | 数学语料 · Math corpus

17. **`positive_examples`**（Act 2.5 · `prose`）
   - **视觉装置**：B/blue 的 Wikipedia、WebText2、Books1、Books2 进入正例端，Common Crawl 占另一端。保持 Wikipedia 锚点不动，把 A/gold 括线沿 citation 链移到外页；外页再进入 LLaMA 正例端。
   - **双语锚点**：正例 · Positive | 被引网页 · Cited page

18. **`educational_code`**（Act 2.6 · `prose`）
   - **视觉装置**：B/cyan 的 The Stack 仅保留 Python 分支，把真实提示短语 educational value 与 basic coding concepts 对到抽出的 100K。A/gold 标签从 GPT-4 送入随机森林；特征另走 CodeGen 通道。
   - **双语锚点**：教育价值 · Educational value | 教师标签 · Teacher labels

19. **`humaneval_steps`**（Act 2.7 · `number`）
   - **视觉装置**：固定两条 B/blue 样本行与 1.3B 参数签，A/cyan 训练步尺停在 96K、36K，旁边同零点 A/green 分数柱停在 12.19%、17.68%。两把尺独立带单位，按口播成对到位。
   - **双语锚点**：训练步数 · Steps | 通过率 · HumanEval

20. **`talk_page_labels`**（Act 2.8 · `prose`）
   - **视觉装置**：B/blue 讨论页标签按 threat、insult、obscene 依次聚焦，同一 obscene 送入两种分组。将 I love strawberries 与 I hate strawberries 在固定词位换动，只亮变词，不替模型填写标签。
   - **双语锚点**：讨论页 · Talk page | 粗俗用语 · Obscenity

21. **`one_cutoff`**（Act 2.9 · `question`）
   - **视觉装置**：把 B/blue 的同一页池锁在两条预算尺上，A/gold 竖线暂对齐 0.9；短跑与长跑读头尚未推进。留住池两端与线的位置，思考窗内不显示谁会移线。
   - **双语锚点**：过滤阈值 · Cutoff | 词元预算 · Token budget
   - **思考窗**：口播期间（f < row.frames）不挂环、不转动；仅在落音 f = row.frames 才启动 180f / 3.0s 金色倒计时圆弧（PALETTE.gold，holdFrames = 180）。保留最后一句问字幕，环走完才揭晓。

22. **`epoch_turn`**（Act 2.10 · `reveal`）
   - **视觉装置**：把实有 DCLM 曲线的三段走势画在固定对数词元轴和 LIMA 损失轴，竖标按每 97.6M 词元一轮。A/blue 游标沿源图数据位置前进；过最低采样点后才显上涨段，不插造训练点。
   - **双语锚点**：训练轮次 · Epoch | 评估损失 · Eval loss

23. **`broader_pool`**（Act 2.11 · `number`）
   - **视觉装置**：保留上一镜双轴和最低观测点，叠 A/purple 的 Resiliparse 源图轨迹，首轮标 4.42B；同一刻度先比早期两点，再移到较长训练端与蓝线最低点比较。两处比较不暗示训练量相等。
   - **双语锚点**：宽池 · Broader pool | 首轮容量 · Tokens per pass

24. **`confidence_and_cost`**（Act 2.12 · `prose`）
   - **视觉装置**：将一个源图实测点放大，B/blue 对应一条 run；旁边未做的重复不添误差棒。镜尾让同一条被选文档横向出现第二份，接到去重台上，两份共用起行。
   - **双语锚点**：单次运行 · Single run | 重复测量 · Replicate

## Act 3 · 六万次出现的同一段话 · What counts as a copy · 原录 [00:22:55–00:31:21]

全幕纯黑 `#000000`，仅用实心数据体与深色琉璃。

25. **`two_addresses`**（Act 3.1 · `prose`）
   - **视觉装置**：从前幕两份同文起行接到 B/blue 的 Gutenberg 镜像地址，再换为 GitHub 原仓与 fork；同文重合的 A/cyan 段不动，仅少数修改段错开。地址和正文各有独立对齐线。
   - **双语锚点**：镜像 · Mirror | 派生仓库 · Fork

26. **`shared_passage`**（Act 3.2 · `prose`）
   - **视觉装置**：固定两条 B/cyan 基线，先齐排 MIT License 段，余文淡至 0.18；金括线缩到单个逗号，再到 Canada / USA 的替换位。始终看得到不相等的两份全文边界。
   - **双语锚点**：共享段落 · Shared passage | 近重复 · Near duplicate

27. **`sixty_one_thousand`**（Act 3.3 · `reveal`）
   - **视觉装置**：B/blue 样本保留原文短语 design in your wedding，对齐商品名 Graffiti Gas Mask；A/gold 括向单一片段，计数定在 61,036 occurrences，不铺假网页。保持高亮片段交给下一镜。
   - **双语锚点**：出现次数 · Occurrences | 商品描述 · Description

28. **`reuse_and_leakage`**（Act 3.4 · `prose`）
   - **视觉装置**：将重复片段按 A/cyan 读入次数收拢到一行，B/green 留一份；再固定测试集边界，一条匹配线跨到训练侧，区分训练内部重复与跨集污染。私有文字不作为显示样本。
   - **双语锚点**：记忆 · Memorization | 测试污染 · Contamination

29. **`unit_match_action`**（Act 3.5 · `prose`）
   - **视觉装置**：B/blue 共用许可证实例保持不动，A/gold 括口先改变比对单位，再改变命中范围，终于只在同组留一件或全退。动作分三拍，避免把选单位画成删除操作。
   - **双语锚点**：比对单位 · Unit | 处置 · Action

30. **`small_fingerprint`**（Act 3.6 · `prose`）
   - **视觉装置**：B/cyan 的六个真实字符串排在一轴，稠密比较线退净，各自垂直到短键；A/gold 读头停在 hello → 613153351。跨机相同键沿上方净空汇合，不画跨字连线。
   - **双语锚点**：哈希键 · Hash key | 碰撞 · Collision

31. **`hello_groups`**（Act 3.7 · `number`）
   - **视觉装置**：保持每个文字 B/blue 的身份，按 L423、L426–429 将六项缓动到键分组，两个 hello 重合；输出依次 hi、bye、hello、hello there、Hello!。A/green 计数 6→5；演示代码只按键分组。
   - **双语锚点**：按键分组 · Group by key | 留一份 · Keep one

32. **`seen_before`**（Act 3.8 · `question`）
   - **视觉装置**：B/cyan 输入固定为 the cat in the hat，下方 8 个 A/blue 位从零开始；只向位 1 送入 in，再使 what 的探针落到同位。问窗只留一个亮位和双词，不展示判断。
   - **双语锚点**：已见词 · Seen item | 位表 · Bit array
   - **思考窗**：口播期间（f < row.frames）不挂环、不转动；仅在落音 f = row.frames 才启动 180f / 3.0s 金色倒计时圆弧（PALETTE.gold，holdFrames = 180）。保留最后一句问字幕，环走完才揭晓。

33. **`bloom_asymmetry`**（Act 3.9 · `reveal`）
   - **视觉装置**：把上镜词序全部插入，再按种子 0、1 重建 8 位；锁定横坐标 0…7，A/coral 指着 who 的 (4,0) 与暗位 0，A/green 指着 what 的 (1,4)。两个结论按词到达，不同步揭晓。
   - **双语锚点**：肯定未见 · Definitely absent | 可能见过 · Possibly present

34. **`bloom_rate`**（Act 3.10 · `number`）
   - **视觉装置**：左侧固定单个位 i，在 A/cyan 命中量尺上累计 kn 次；右侧同步从 (1−1/m) 到 q=1−(1−1/m)^(kn)，再到 F≈q^k。取 L483–485 的 m=1000、n=100、k=10 时只亮 q≈0.6323、F≈0.0102。
   - **双语锚点**：填充率 · Occupancy | 误报率 · False-positive rate

35. **`bloom_optimum`**（Act 3.11 · `number`）
   - **视觉装置**：横轴 k 与纵轴 F 固定，左侧固定 10 bits/item，清楚标出 k≈6.93 及整数 7；右半同步把 q≈0.5 与 F≈0.0082 放在不同高度。Dolma 的 10⁻¹⁵ 单独贴到段落标签。
   - **双语锚点**：每项位数 · Bits per item | 最优散列数 · Optimal hashes

36. **`missing_sentences`**（Act 3.12 · `prose`）
   - **视觉装置**：B/blue 两份文档以句边界对齐，固定一端的 A/green 三句跨距，另一端同跨距抽空，两边缓慢合拢，保留接缝。再让逗号进入保留跨距，作为下一幕比较集合的动机。
   - **双语锚点**：三句片段 · Three-sentence span | 连贯性 · Coherence

## Act 4 · 让相似的文档碰到一起 · Collisions by design · 原录 [00:31:21–00:49:19]

全幕纯黑 `#000000`，仅用实心数据体与深色琉璃。

37. **`three_of_five`**（Act 4.1 · `number`）
   - **视觉装置**：B/blue、B/green 两列按 1…5 固定行排开，A/gold 括双亮的三行、再括至少一亮的五行；右尺 3/5 与 0.6 同时落位，保留这张表到证明末端。
   - **双语锚点**：交集 · Intersection | 并集 · Union

38. **`wanted_collisions`**（Act 4.2 · `prose`）
   - **视觉装置**：两列成员固定，右侧 J 轴将 0.99 标为检索目标；A/cyan 指针保持在此例的 0.6。把「每列独自求键」的端口伸出矩阵，不让目标线冒充碰撞概率。
   - **双语锚点**：近重复 · Near duplicate | 相似度 · Similarity

39. **`first_row_question`**（Act 4.3 · `question`）
   - **视觉装置**：B/blue、B/green 两列连同行首编号作为整体浮点换序；两根 A/gold 读针在首行上方等待。全窗保留成员关系和未揭晓的首行括口，绝不提前点亮有利行。
   - **双语锚点**：最小哈希 · MinHash | 首行 · First row
   - **思考窗**：口播期间（f < row.frames）不挂环、不转动；仅在落音 f = row.frames 才启动 180f / 3.0s 金色倒计时圆弧（PALETTE.gold，holdFrames = 180）。保留最后一句问字幕，环走完才揭晓。

40. **`uniform_minimum`**（Act 4.4 · `reveal`）
   - **视觉装置**：先抬一行 1 至顶，两针同停；换 4、5 时只有一针停，另一根继续。保持列签与首行基线，A/green 有利行数 3 对 A/cyan 候选行数 5，右式由 P[同键] 接成 J。
   - **双语锚点**：随机次序 · Random order | 同键 · Match

41. **`hundred_seeds`**（Act 4.5 · `number`）
   - **视觉装置**：原位矩阵收成两条 B/blue 签名；按种子 0…99 比较，A/green 累加实际匹配到 60/100。只用已算的种子序列，不把总数均匀撒成假分布；一格匹配单独留亮。
   - **双语锚点**：签名 · Signature | 匹配频率 · Match rate

42. **`three_bands`**（Act 4.6 · `number`）
   - **视觉装置**：两条 B/cyan 签名用相同 12 个种子编号；固定 1、5、9 的组起点，以 A/gold 跨距 4 分三带。组界出现时同列两份文档始终同轴，数值位留给下一镜。
   - **双语锚点**：分带 · Banding | 每带行数 · Rows per band

43. **`band_logic`**（Act 4.7 · `prose`）
   - **视觉装置**：固定中段 5…8，四支 A/green 夹线逐一跨文档而非跨行；带内全齐才把一枚候选脉冲送过或门。两旁带维持不匹配，读头不跳组。
   - **双语锚点**：带内与 · AND | 带间或 · OR

44. **`one_band`**（Act 4.8 · `number`）
   - **视觉装置**：淡出内文再把三带重排为 5×10，B/blue 第一带保持原点；A/green 单带概率条从 0.8 随独立行连乘到 0.107374。其余四带暂暗，预留并列同尺。
   - **双语锚点**：单带命中 · Band match | 独立行 · Independent rows

45. **`at_least_one`**（Act 4.9 · `reveal`）
   - **视觉装置**：由实到空，固定一条总宽为 1 的 A/blue 尺，让五带全失的面积连续缩到 (1−0.8¹⁰)⁵；右式展开 1−(1−sʳ)ᵇ，互补部分 A/green 指为 0.4333，尺度全程不变。
   - **双语锚点**：全带落空 · All miss | 候选概率 · Candidate probability

46. **`move_the_curve`**（Act 4.10 · `number`）
   - **视觉装置**：固定单位方轴，A/cyan、A/purple 两条函数曲线按 b=10、r=10→20 叠化；金探针沿 s=0.7 竖线从 0.2491 降到 0.00795。候选出口接回上一幕真实集合，表示可复核。
   - **双语锚点**：相似度 · Similarity | 候选复核 · Verify candidate

47. **`knee_location`**（Act 4.11 · `number`）
   - **视觉装置**：沿用单位方轴，把金探针滑向 0.9，b 从 10 增为 20，读数 0.7264→0.9252；右侧固定期望尺 E=b sʳ，在 E=1 处下投影 (1/b)^(1/r)，不标成半高点。
   - **双语锚点**：期望带数 · Expected matches | 转折位置 · Knee

48. **`across_corpora`**（Act 4.12 · `prose`）
   - **视觉装置**：固定 E=1 投影，b=20、r=450 时用局部放大窗并保留全轴位置：横轴 0.993365 与纵轴 0.641514 分开。B/blue 的两个来源再合入同一候选桶，引出下一幕的多源池。
   - **双语锚点**：九千个哈希 · Nine thousand hashes | 跨源去重 · Cross-source deduplication

## Act 5 · 一半的预算，五十遍的书 · Weights become epochs · 原录 [00:49:19–00:59:59]

全幕纯黑 `#000000`，仅用实心数据体与深色琉璃。

49. **`many_sources`**（Act 5.1 · `prose`）
   - **视觉装置**：在去重桶右侧展平 B/blue 材料名 Nemotron、FinePDFs、books、code；A/gold 读头停在下一条序列的空位。仅并列源名，不用未核的库存比例规定条宽。
   - **双语锚点**：数据来源 · Sources | 下一序列 · Next sequence

50. **`weight_not_size`**（Act 5.2 · `prose`）
   - **视觉装置**：B/blue 三源并列，单条 A/cyan 总预算尺按 0.3、0.5、0.2 截分；下层库存不随权重改变。把假设配方与上镜实际 Marin 清单用 24f 黑切分开，避免误认真实权重。
   - **双语锚点**：抽样权重 · Sampling weight | 来源容量 · Source size

51. **`equal_sources`**（Act 5.3 · `prose`）
   - **视觉装置**：沿固定三源条的两条分隔线平滑改成 1/3 各份，B/blue 来源库存不动；A/gold 抽样游标逐次点向「一份来源」而非单一词元，标签手调后再看均匀。
   - **双语锚点**：均匀抽样 · Uniform sampling | 来源条目 · Source entry

52. **`by_inventory`**（Act 5.4 · `prose`）
   - **视觉装置**：B/cyan 源库存栏与 A/green 预算栏分层；固定其他来源，让一源存量伸长，预算尺仍总宽为 1，显示相对权重随之改变。不标不存在的质量分数。
   - **双语锚点**：按量分配 · Proportional mixing | 相对权重 · Relative weight

53. **`incomparable_text`**（Act 5.5 · `reveal`）
   - **视觉装置**：将 B/purple 文学、B/blue 论文、B/green 代码并列在同一抽取口；A/gold 压向论文时，代码端的训练流消失但库存仍在。焦点移到各自有限的库存末端。
   - **双语锚点**：领域多样性 · Diversity | 未读词元 · Unread tokens

54. **`finite_shelves`**（Act 5.6 · `number`）
   - **视觉装置**：固定 B/blue、B/green 的来源及单位，用 A/cyan 库存轴标 10T 与 10B；旁边独立预算轴标 1T。小值用局部放大并保留倍率标识；库存刻度不兼作已读次数。
   - **双语锚点**：库存量 · Stock | 训练读入 · Tokens processed

55. **`half_each`**（Act 5.7 · `question`）
   - **视觉装置**：锁住上镜库存尺，等宽的 A/gold 两个半预算各写 500B，下方 E=pT/D 的两个结果都留空。到问窗结束前库存前沿与循环计数不动。
   - **双语锚点**：各一半 · Half each | 等效轮次 · Effective epochs
   - **思考窗**：口播期间（f < row.frames）不挂环、不转动；仅在落音 f = row.frames 才启动 180f / 3.0s 金色倒计时圆弧（PALETTE.gold，holdFrames = 180）。保留最后一句问字幕，环走完才揭晓。

56. **`fifty_passes`**（Act 5.8 · `reveal`）
   - **视觉装置**：同一条 500B 需求尺依次除以两条库存，左边只点亮 0.05 轮，右边按实际整轮累加至 50。右侧公式先替换分母再出读数，绝不将 50 写成百分数。
   - **双语锚点**：部分遍历 · Fractional pass | 五十轮 · Fifty passes

57. **`implicit_epochs`**（Act 5.9 · `prose`）
   - **视觉装置**：B/green 小源的第 50 遍沿原行覆盖，A/gold 的读入累计仍增，独有材料数固定在 10B。保留「50」与 p 的连线方向，不虚构第几轮开始过拟合。
   - **双语锚点**：重复读取 · Rereading | 过拟合 · Overfitting

58. **`inside_the_batch`**（Act 5.10 · `prose`）
   - **视觉装置**：B/blue 批次行按序填入、每一条序列只接一个来源；A/gold 括口从词元缩放到整序列，再环抱混合批。不画某一批必须严格五五开，批内位置始终固定。
   - **双语锚点**：序列抽样 · Sequence draw | 混合批次 · Mixed batch

59. **`flattening_weights`**（Act 5.11 · `number`）
   - **视觉装置**：令同一批非空来源的权重按 Dᵅ/ΣDᵅ 联动，A/gold 游标从 α=1 移到 0，端点分别保持原比例、等权。小源库存尺始终固定，重叠的轮数才随权重改变。
   - **双语锚点**：幂次 · Exponent | 低资源语言 · Low-resource language

60. **`cap_and_redistribute`**（Act 5.12 · `prose`）
   - **视觉装置**：在小源原位锁住 A/gold 上限 C×D，取 C=20，未分配预算沿上方净空流向仍有余量的来源。B/blue 保留 pT≤CD 的词元单位，落点接下幕的权重坐标。
   - **双语锚点**：轮次上限 · Epoch cap | 余量 · Remaining budget

## Act 6 · 把大训练的稀缺搬进小实验 · Making a proxy feel scarcity · 原录 [00:59:59–01:12:57]

本幕仅镜 66 短入暖纸，其余全为纯黑 `#000000` 舞台与深色琉璃。

61. **`mixtures_to_measure`**（Act 6.1 · `prose`）
   - **视觉装置**：把三源 B/blue 配方重排成总和为 1 的三角域，A/gold 点移动时，旁侧三段预算尺此消彼长。50 个来源只在口播处用维数标记，不把五十维冒充三维图。
   - **双语锚点**：配方空间 · Mixture space | 目标损失 · Target loss

62. **`small_model_swarm`**（Act 6.2 · `number`）
   - **视觉装置**：A/gold 依次停在三角域不同位置；每次将 B/cyan 的配方与评估槽并排绑定，300M 参数标签固定在共用训练端。未给出的实测成绩不填数字。
   - **双语锚点**：代理模型 · Proxy model | 实测点 · Measured run

63. **`regression_search`**（Act 6.3 · `prose`）
   - **视觉装置**：保留已测位置，沿其中两源的 A/cyan 权重截线引入拟合函数 L̂(p)；可计算区与 B/green 真实训练回执分层。读头先搜预测值，再把所选坐标送往一次大训练。
   - **双语锚点**：回归 · Regression | 预测损失 · Predicted loss

64. **`choose_the_swarm`**（Act 6.4 · `prose`）
   - **视觉装置**：相同三角边界上以 A/cyan 强弱显示 Dirichlet 取样重心怎样改变，不冒充具体实验点；B/blue 输入坐标留住，预测端轮换 linear 与 boosted trees 的名称。
   - **双语锚点**：狄利克雷分布 · Dirichlet | 采样范围 · Coverage

65. **`code_or_poetry`**（Act 6.5 · `prose`）
   - **视觉装置**：B/blue 同一代理输出分出 code、poetry 两个评估位；只把 code 回接到配方点，后者移向代码顶角。poetry 留为未纳入目标的空读数，不杜撰诗句或性能跌幅。
   - **双语锚点**：下游目标 · Objective | 未测能力 · Unmeasured skill

66. **`proxy_table`**（Act 6.6 · `number`）
   - **视觉装置**：镜 66 入第二处暖纸：自排 OLMix 方法表的 RegMix / OLMixBase 两列与 proxy size、swarm size 两行（1M / 30M；512 / 3(m+1)）；逐行高亮，右下角 OLMix, 2026。退纸回黑后再亮两列的 LightGBM / log-linear。
   - **双语锚点**：代理规模 · Proxy size | 试跑次数 · Swarm size

67. **`best_prediction_question`**（Act 6.7 · `question`）
   - **视觉装置**：固定取样点和边界，A/gold 搜索针沿预测轮廓靠近稀疏角落；B/blue 留有预测槽与空实测槽。问窗停在两槽并置处，未做实验不填答案。
   - **双语锚点**：最小点 · Minimizer | 观测覆盖 · Coverage
   - **思考窗**：口播期间（f < row.frames）不挂环、不转动；仅在落音 f = row.frames 才启动 180f / 3.0s 金色倒计时圆弧（PALETTE.gold，holdFrames = 180）。保留最后一句问字幕，环走完才揭晓。

68. **`two_leaps`**（Act 6.8 · `reveal`）
   - **视觉装置**：把同一坐标从随机点移到最小点，只突出空实测槽；再固定该坐标、拉长 B/purple 大训练的 token 尺。横移与纵向预算变化分两拍，绝不表现成同一个误差。
   - **双语锚点**：选择误差 · Selection error | 跨规模迁移 · Scale transfer

69. **`proxy_without_scarcity`**（Act 6.9 · `prose`）
   - **视觉装置**：复用原 10B 小源及 10T 大源，让 p高=0.9 的假设点不动，两条预算尺从 10B 切到 1T，需求逼过小源末端；把可行边界收在 pT≤CD。
   - **双语锚点**：代理预算 · Proxy budget | 重复约束 · Repetition cap

70. **`simulate_epoching`**（Act 6.10 · `reveal`）
   - **视觉装置**：同一 p 权重保持不动，A/gold 将 T 和 D 同时缩为 1/100，10B→100M、10T→100B；左右实时等效轮数尺原位不变，公式项高亮和尺同步。保留可见分母。
   - **双语锚点**：模拟重复 · Simulated epoching | 等比缩小 · Common factor

71. **`rounding_away`**（Act 6.11 · `prose`）
   - **视觉装置**：两级缩尺保持 E 不变，微小来源另开 B/blue 实际样本格；连续预算到离散抽样时 1 与 0 的差显现，A/gold 将至少一次的处理落到单格，不将它写成所有来源的新权重。
   - **双语锚点**：连续配额 · Allocation | 离散抽取 · Discrete draw

72. **`domains_inside_web`**（Act 6.12 · `prose`）
   - **视觉装置**：从固定 Common Crawl 边界生出二维交叉坐标 topic×quality，B/cyan 行保持主题、A/green 选一格为独立抽样项；将外部 code 等源靠在同一分配轴外侧。末尾把一个词流出口换成下一幕的任务入口。
   - **双语锚点**：主题 · Topic | 质量分层 · Quality stratum

## Act 7 · 一道题可以长出多少条轨迹 · Questions, teachers and trajectories · 原录 [01:12:57–01:24:39]

全幕纯黑 `#000000`，仅用实心数据体与深色琉璃。

73. **`a_task_to_do`**（Act 7.1 · `prose`）
   - **视觉装置**：固定同一 B/blue 仓库边界，预训练文件词流在左，右侧逐次出现 environment、task、response 三个真实结构位；只在输入任务后打开生成出口。金读头由词行移到整条响应。
   - **双语锚点**：任务环境 · Environment | 作答 · Response

74. **`who_answers`**（Act 7.2 · `prose`）
   - **视觉装置**：B/blue 的问题行不动，回答端轮换 human、teacher model、human + model；再让人工来源标签只停在问题侧。A/gold 沿两条独立来路走到同一个配对端。
   - **双语锚点**：问题来历 · Prompt source | 回答来历 · Response source

75. **`thoughts_sources`**（Act 7.3 · `prose`）
   - **视觉装置**：B/cyan 的 Stack Exchange、NuminaMath 依来源汇到问题行；在 coding 中把 Code Golf 与 Code Review 分到不同列。A/gold 保留同一题的身份，为随后比较教师留出位置。
   - **双语锚点**：推理问题 · Reasoning prompt | 代码审查 · Code review

76. **`teacher_question`**（Act 7.4 · `question`）
   - **视觉装置**：同一 B/cyan 问题分给 QwQ-32B 和 DeepSeek-R1；教师自身表现与 B/green 学生表现放在不同读数位。思考窗只停在后者空位，不预填比较方向。
   - **双语锚点**：教师表现 · Teacher performance | 学生表现 · Student performance
   - **思考窗**：口播期间（f < row.frames）不挂环、不转动；仅在落音 f = row.frames 才启动 180f / 3.0s 金色倒计时圆弧（PALETTE.gold，holdFrames = 180）。保留最后一句问字幕，环走完才揭晓。

77. **`student_decides`**（Act 7.5 · `reveal`）
   - **视觉装置**：问窗退后，固定学生端才亮 A/green 的 QwQ-32B 路线，教师侧不加虚构差值。保留问题与学生，单条回答扩成多条；basic filter 只表示本对照没有改善。
   - **双语锚点**：教师选择 · Teacher choice | 多次作答 · Multiple responses

78. **`questions_not_answers`**（Act 7.6 · `number`）
   - **视觉装置**：B/blue 分类行落到 53K、16K、6K 后汇到 75K questions；在该位置固定输入，仅在右端复制 16 个 A/green 答案脉冲，合为 1.2M examples。各数不跨越自己的计量边界。
   - **双语锚点**：独立问题 · Distinct prompts | 回答数 · Responses

79. **`repo_tasks`**（Act 7.7 · `number`）
   - **视觉装置**：固定 B/blue 仓库版本，A/gold 依次指向安装、改动、验证；128 repositories 只挂在源端，50K tasks 只挂在输出。沿已验证任务的一条轨道接到下镜，不配虚构补丁。
   - **双语锚点**：真实仓库 · Real repository | 合成任务 · Synthetic task

80. **`old_dependencies`**（Act 7.8 · `prose`）
   - **视觉装置**：B/blue 的 PR 时间指针回到旧提交，依赖列表与仓库绑定；第二个仓库到来时复用箭头停在版本差异前。A/gold 指出执行反馈这一支，保留阅读代码的支路。
   - **双语锚点**：历史依赖 · Dependencies | 执行反馈 · Execution feedback

81. **`without_execution`**（Act 7.9 · `reveal`）
   - **视觉装置**：锁定同一 MiniMax-M2.5 / Verified 行与百分比零点，A/cyan 柱从有执行 80.2 对照无执行 69.5；B/blue 的轨迹保留 read、edit 位置，执行输出格淡走。数字只属于该模型与该列。
   - **双语锚点**：可执行 · Execution | 无执行反馈 · No feedback

82. **`two_stage_trajectories`**（Act 7.10 · `number`）
   - **视觉装置**：B/blue 的 PR 输入端 150K、轨迹输出端 300K 分开；按 OpenHands 轨迹是否符合约束作 A/coral 过滤。锁定同一学生模型，先接 SWE-Zero，再接 13K SWE-Hero，不把两阶段画成混合抽样。
   - **双语锚点**：轨迹蒸馏 · Distillation | 两段微调 · Two-stage tuning

83. **`twelve_million`**（Act 7.11 · `number`）
   - **视觉装置**：B/cyan 标 SWE-rebench-v2，两支 32K、120K tasks 平滑汇合；mini-coder-1.7b 置在生成端，A/green 累计到 12M trajectories。计数单位始终可见，不能用末端条宽比较两种单位。
   - **双语锚点**：可用任务 · Available tasks | 生成轨迹 · Trajectories

84. **`closing_end`**（Act 7.12 · `prose`）
   - **视觉装置**：让同一金色读头沿轨迹回到 task，再回到网页 article 和实际词行；答案生成、抽取权重、重复段落各退去，只留下被读的原始样本。末词落音后固定 120f / 2.0s，平滑收黑。
   - **双语锚点**：训练样本 · Training example | 实际文本 · Actual text
