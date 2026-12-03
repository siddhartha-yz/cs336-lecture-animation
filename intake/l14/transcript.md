# 真实课堂原录底稿 · L14（哪些数据值得再读：从网页过滤、MinHash 去重到混合与后训练）

**Stanford CS336 · Spring 2026 · Lecture 14: Training Data II（Data II）**。主讲：**Percy Liang，Stanford**。[课堂原视频](https://www.youtube.com/watch?v=5sxHosTLPF8) 条目题名为 *Stanford CS336 Language Modeling from Scratch | Spring 2026 | Lecture 14: Data*；当年课程代码开头标为 *Lecture 14: Data II*。完整逐字转录：`local/transcripts/l14/cs336-l14-2026.en.txt`，**1,811 行**，`wc -w` 为 **14,516**（含每行时戳）。本包按原字幕末端计原录总时长 **01:24:39**，取段 **00:00:05–01:24:39**；`local/transcripts/l14/5sxHosTLPF8.en.vtt` 首条始于 00:00:05.279，末条止于 01:24:39.639，逐字稿末行的 01:24:35 是起点。

以下是原片整秒时码，首尾相接。引号内是该区间逐字稿的连续原文，仅合并换行；引号外为中文整理。[双语声稿](narration.json) 按原录精编，随课代码补足的内容另标。代码分为本地 656 行版与贴合这次录像的 2026 年冻结版，行号与论文见[逐幕资料表](sources.md)。

## Act 1 · 一张网页怎样摊成一行词 · From page to token stream · [00:00:05–00:11:27]

- **[00:00:05–00:01:17] 文件已到手，词元还没有。** 上一讲从活的在线服务谈到抓取、转储，以及服务条款、版权和许可。梁教授把这堂课分成两段：前面从转换讲到筛选、去重和混合，最后才转向后训练用的合成数据。 原话：“So, today is the second day on data.”

- **[00:01:17–00:02:34] 导航要不要留下。** 抓回来的对象可能是 HTML、PDF，或者 GitHub 的目录。通常取正文、去广告与页眉页脚；但如果想让模型学网页的样子，菜单本身也能提供信息。 原话：“what is content and what is not content is not always clear”

- **[00:02:34–00:04:19] 把表格摊成一行。** 一层表格尚能写成 Markdown，嵌套表格、图片同周围文字的关系则未必保得住。规则足够快，模型若要介入也必须足够快；在讲者回顾的 DCLM 对照中，抽取器的选择会改变下游评测。 原话：“Simple tables you can render um using markdown”

- **[00:04:19–00:06:42] 字节齐全以后，扫描件仍得读。** FinePDFs 面对的 URL 未必带扩展名，大 PDF 还可能被截断而需要重抓。扫描件要识字，视觉语言模型的成本比文本规则高；页面保存的是版面，不一定保存标题或段落语义。讲者认为这批数量较小的材料往往值得处理。 原话：“PDFs are by design all about layout”

- **[00:06:42–00:08:54] 找的是目标集之外的好材料。** 用少量目标文本作参照，在庞大的原始池里找类似的新文本。语言、质量、毒性都能这样筛；过滤器既要能推广，又得足够便宜。讲者举输入约一百万亿词元、最后只取个位数百分比的量级。 原话：“you have to run it on the whole internet.”

- **[00:08:54–00:10:41] 两种分数代表两种问题。** KenLM 的五元模型估计目标文本怎样用词；fastText 分类器用目标样本作正例，原始池抽样作负例，估计新文档更像哪一类。定分以后仍可按阈值或概率保留。 原话：“some random subset of r your negative examples.”

- **[00:10:41–00:11:27] 筛得松紧也要付算力账单。** 一些较早的语料为了少引入制作者偏好，刻意不做模型质量筛选。算力紧的情况下，训练在低质量内容上花掉的计算不能再用一次。 原话：“Otherwise you're just wasting flops”

**随课代码穿插位置**：镜 1.9 用本地 656 行版 L56–101 的三元计数解释录像的五元模型；镜 1.10 的 PyTorch 表达式取自 L119–135。镜 1.11 的 DSIR（L143–205、227–229）是代码给出的第三种分数，录像在此只并列生成模型与判别模型。

## Act 2 · 同一把筛子，为何要换刻度 · A cutoff depends on the run · [00:11:27–00:22:55]

- **[00:11:27–00:12:43] 识别语言也有边界。** 现成的 fastText 语种识别器覆盖 176 种语言，训练材料来自多语站点。明显不同的语种只需看几个词，混合语言、方言就难说，判定阈值也是经验选择。 原话：“it supports 176 different languages.”

- **[00:12:43–00:14:26] 同一数学分数，两道门槛。** OpenWebMath 用标记规则、在 Proof-Pile 上训练的 KenLM 与 fastText 找数学文章。讲者先说反，随即改正：已有 LaTeX 线索时门槛较低。约 150 亿个词元在数学对照中胜过大量未针对数学筛选的材料。 原话：“There's no universal notion of quality.”

- **[00:14:26–00:15:04] 谁指向正例。** GPT-3 从百科、Reddit 热门帖的站外链接及书中取正例，从网页里抽负例。初代 LLaMA 改用百科引文指向的页，选文目标随之改变。 原话：“pages referenced by Wikipedia not Wikipedia articles themselves”

- **[00:15:04–00:16:32] 把昂贵的判断推广到整份代码库。** Phi-1 请 GPT-4 在 The Stack 的 Python 子集里评十万条代码的教育价值，再交给较便宜的随机森林处理其余代码。筛后数据训练步数更少，HumanEval 成绩更高；确切对照见资料表。 原话：“in their case a random forest”

- **[00:16:32–00:17:26] 从讨论页取得标注。** Jigsaw 为改善网上讨论收集 Wikipedia 讨论页的毒性标注。想找哪种材料就构造相应的正负例，再将廉价分类器用到抓取库。 原话：“help people have better discussions online.”

- **[00:17:26–00:20:14] 同一阈值遇上长训练。** 分数 0.9 不会天然最优。Michael Ryan 在 100 个 WARC 的有限池上做初步实验：DCLM 小池起步占优，反复训练后评估损失回升；只提取正文的宽池起步差，却能在更多词元上继续降低损失。 原话：“there's no optimal threshold.”

- **[00:20:14–00:22:55] 一个点是一轮训练实验。** 听众问是否应重复训练并给置信区间，讲者说理想上应做，但每次都很贵。另一个问题把「有限好数据」换成「能持续补充好数据」；他区分了两种条件，最后归纳出选参照或请教师打标、再训练小分类器的办法。 原话：“each of these points is a single training run”

**核数**：语种与毒性测试用的输入来自 L249–278、331–355，不是原声现场逐条跑出的分数。“OpenMathText”是转录与代码的叫法，所引论文题名为 OpenWebMath。数学与 HumanEval 的精确读数见 [sources.md](sources.md)；Michael Ryan 的长短跑是录像里的另一项初步实验。

## Act 3 · 六万次出现的同一段话 · What counts as a copy · [00:22:55–00:31:21]

- **[00:22:55–00:24:16] 两个地址，可以是同一份文档。** 质量筛选放行的材料仍会重复。镜像站的目的就是提供相同内容；派生仓库即使改了少数文件，其余文件仍可能原样保留。还有只差少数词元的近似副本。 原话：“the whole point of a mirror is that it's a duplicate”

- **[00:24:16–00:25:45] 一篇不同的文章也能藏着同一段。** MIT 许可证、服务条款、页眉页脚会反复出现；十亿词基准中的两个版本可能只差一个逗号，广告模板也会把 Canada 换成 USA。只按整页相等分组会漏掉它们。 原话：“one version with a comma and one version without a comma”

- **[00:25:45–00:27:14] 婚礼文案出现在防毒面具商品页上。** C4 审计发现同一段商品文案约 61000 次。少读这些副本能省计算，也能减轻逐字记忆所带来的版权和隐私问题；相关的去污染还要防测试样本流入训练。 原话：“this audit of the C4 data set found this product description 61,000 times in the data set.”

- **[00:27:14–00:28:29] 先确定单位、匹配规则和动作。** 句、段、篇都可当单位；可以比完全相等、共享子项或重叠比例；命中后要删光还是留一份也须明确。逐页筛选容易并行，全网两两比对的平方代价却难以承担。 原话：“Do you remove all the instances or do you remove all but one?”

- **[00:28:29–00:29:38] 哈希给文本一个短键。** 不同输入映到同一个键叫碰撞。课堂区分重抗碰撞的密码学哈希和重速度的表用哈希，后者便于把分组分散到多台机器。 原话：“hash tables where hash collisions aren't the end of the world.”

- **[00:29:38–00:31:21] 准确命中以后，该删哪里。** 字符串按哈希归组、每组留一个；这种写法便于并行，却抓不住近似文本。C4 的单位是连续三句：从文章内部挖走一段，可能破坏前后连贯。 原话：“you're just going to rip out three sentences from that document”

**精确成员查询放在哪里**：录像从字符串分组及 C4 直接走向 Jaccard；镜 3.8–3.11 在字符串分组之后插入随课代码 L442–546 的布隆过滤器，再回到 C4 的接缝。它回答「这个对象可能出现过吗」，不据它判定两篇近似文档。录像中不存在这四镜对应的布隆过滤器口述或独立时码。

## Act 4 · 让相似的文档碰到一起 · Collisions by design · [00:31:21–00:49:19]

- **[00:31:21–00:32:42] 两个集合到底有多像。** A 有 1、2、3、4，B 有 1、2、3、5；交集三个元素，并集五个，Jaccard 为 0.6。给定相似度目标如 0.99，问题变成怎样高效找出候选。 原话：“the size of the intersection over the size of a union.”

- **[00:32:42–00:34:18] 故意让相似的集合碰撞。** MinHash 要让一次碰撞的概率等于 Jaccard。给每个成员算哈希，同一随机顺序下，各取一个最小值；目标从「尽量别撞」变成「按相似度撞」。 原话：“You take the set and you hash every element in that set”

- **[00:34:18–00:36:30] 证明只需看并集的第一行。** 把五个不同元素各占一行，用两列标出在哪个集合中出现。同一个随机排列里，若 1、2 或 3 最先，两列一起停下；若 4 或 5 最先，两列分开。 原话：“each item has the same probability of being first.”

- **[00:36:30–00:38:00] 一百个种子，不是一百份文档。** 现场用一百个种子分别求两列最小值，匹配比例在这次计算中恰为 0.6。文档能各自算签名，再找键碰撞；单次碰撞仍不能证明超过阈值。 原话：“a collision doesn't tell us that jakard is above some threshold”

- **[00:38:00–00:41:02] 十二行分成三带。** LSH 用独立 MinHash 行把概率曲线变陡。三带、每带四行；要比较的是两份文档在同一行的值。带内全相等，任意一带满足就进候选。 原话：“for some band all of its hash functions return the same value.”

- **[00:41:02–00:43:50] 从一带命中算到至少一带命中。** 固定相似度 0.8，换作五带、每带十行。一带要连中十次，五带至少中一次则用五带全失的补事件；画出的曲线两端分别是零和一。 原话：“one minus that is the probability that some match”

- **[00:43:50–00:46:37] 两只旋钮往相反方向推。** 固定带数，加长每带就更难匹配；固定行数，增加带数就多了命中机会。原录的低相似度小数有吞音，逐点复算值在资料表里；候选可以再算集合相似度复核。 原话：“If you have more bands then there's more chances of matching.”

- **[00:46:37–00:48:55] 九千个哈希的阈值在哪。** Lee 等人的设置是 20 带、每带 450 行。以预期一带命中作参照时，单带概率为 1/20；总碰撞概率约为 0.64。这个横轴位置与纵轴概率不能混读，更多哈希也要支付计算成本。 原话：“the probability that a and b collide is um you know uh approximately uh it's a it's a constant.”

- **[00:48:55–00:49:19] 去重的边界要覆盖所有来源。** 新来源并非各自独立；只在数据库各自内部去重，会漏掉横跨两个数据库的副本。 原话：“you actually have to do duplication across your entire data set”

**复算点**：L549–595 给定集合和种子；L613–652 给定带数、行数与阈值读法。用这些数恢复字幕吞掉的小数；在原录中说的是“候选碰撞”，实际判重可再查 Jaccard。

## Act 5 · 一半的预算，五十遍的书 · Weights become epochs · [00:49:19–00:59:59]

- **[00:49:19–00:51:02] 同一训练可能向许多来源取料。** 从 HTML、PDF 取得文本，过滤与去重之后，同一语言模型仍需多源训练。Marin 的清单包括 Nemotron、FinePDFs、机构图书与代码；The Pile 展示了给各组成部分分权重的做法。 原话：“how do you combine these?”

- **[00:51:02–00:52:35] 按直觉、按源头还是按库存。** 手调很常见。均匀抽样给每个来源相同机会，按量混合则给词元多的来源更多预算，质量平平的大池也就可能吃掉大部分用量。 原话：“you sample proportional to the number of tokens in a source.”

- **[00:52:35–00:53:42] 一篇好论文换不来一次写代码的练习。** 文学、代码、论文在不同维度上有用；不能把所有权重都给看似最好的那一类。再者，每个来源都是有限的，读完了就得重复。 原话：“each source is actually finite”

- **[00:53:42–00:55:36] 同样五千亿，一边读不到一轮，一边读五十轮。** 低质量源有 10T 词元，高质量源有 10B。让一趟 1T 的训练各读一半，得到 500B/10T=0.05 轮与 500B/10B=50 轮；训练量允许重复计数。 原话：“I have to repeat each data point 50 times.”

- **[00:55:36–00:57:10] 五十轮是配方推出来的。** 一个学生追问为什么非要五十轮。回答是并没有人需要它，权重与预算已暗中做了决定；多读可能只浪费计算，也可能带来过拟合。 原话：“look at how many epochs you're actually doing on your data.”

- **[00:57:10–00:58:25] 怎样把权重变成一个批次。** 听众追问训练时是隔几步换一个来源，还是批内混。讲者说一般以序列为单位抽来源，再将不同来源的序列放入同一批，以减少波动。 原话：“Usually you every sequence comes from one mixture component.”

- **[00:58:25–00:59:59] 给小语种设一道轮次上限。** 过去的多语工作会给库存取幂，让比例变平。UniMax 尽量均分，但一个来源碰到轮数上限便不再索取；讲者举上限二十轮，剩下的用量给其他来源。 原话：“sample the sources uniformly but with a hard cap on the number of epochs.”

**补数位置**：本地 656 行版没有混合段。0.3、0.5、0.2 是同课 2026 年冻结代码里的假设三源配方，不能说成 The Pile 或 Marin 的实际权重。五十轮则是录像里现场算给学生看的。

## Act 6 · 把大训练的稀缺搬进小实验 · Making a proxy feel scarcity · [00:59:59–01:12:57]

- **[00:59:59–01:02:19] 先让小模型试配方。** 五十个来源便有五十个权重待定。RegMix、Olmix 等先训练一批小模型，改变混合比例，在同一目标上测损失或下游表现，再拟合权重到损失的回归函数，找出建议给大模型的配比。 原话：“you train a swarm of small models.”

- **[01:02:19–01:03:53] 试哪些点、拟合什么、以谁为裁判。** 狄利克雷分布可用于抽配方，回归可用线性模型或提升树。全拿代码分数当目标会倾向代码；若实际还想写诗，这种优化会暴露狭窄之处。代理太小难以代表大训练，太大则失去成本优势。 原话：“You need a distribution over distributions here.”

- **[01:03:53–01:04:50] Olmix 的对照表。** 比较不同方法的代理参数量、试验数、试点分布、回归函数和求解器；表中 m 是领域数。讲者口头先说成参数数目，随即改正。 原话：“sorry the number of domains rather”

- **[01:04:50–01:06:24] 从已测点到最小点，再从小训练到大训练。** 回归在随机配方处准，不能保证在优化器挑中的极端位置也准。小规模最优配方能否迁移，是另一层问题；此前长训练能容纳较低质量数据，已给出规模效应的例子。 原话：“you're essentially trying to go to potentially the extremes where you might not have as much coverage.”

- **[01:06:24–01:07:38] 代理没付过重复阅读的账。** 小池优质文本在短跑中可以一直供应新内容；同样的偏重拿到长跑就会大量重复。Olmix 的做法之一是给每个来源限制可读轮数。 原话：“you're not epoching.”

- **[01:07:38–01:09:37] 把库存和预算一起缩小。** 模拟重复借用课程中让小实验反映大实验的思路，讲者以 μP 的参数化作类比。10B 对 1T 是 1/100，同时把每个来源缩到百分之一，小模型也会经历大模型面对的稀缺。 原话：“simulating the data scarcity that you would get at in your high regime at a low scale.”

- **[01:09:37–01:11:44] 优化目标和离散取整。** 讲者归纳封顶与模拟重复，提醒可能优化错对象。听众问来源缩得太小怎么办：一次机会取整成零，就不再有代表性；他说可设法让它至少真正进入一次。 原话：“instead of training once on this data set you train like zero times by accident.”

- **[01:11:44–01:12:57] 一个来源内部也能混合。** 学生问能不能在同一数据集里做混合。讲者提到 Nemotron、OLMo、Ai2 Web Organizer：把网页按主题和质量分成格子，将每格视作一个组分，再加外部来源。 原话：“you have domains and you have quality and each of these like cells is something that you would data mix.”

**原图与假设分开**：所谓三亿参数是讲者用来解释试跑的设定；镜 6.6 的数来自他展示的 Olmix 方法表。按比例缩库只保证在给定权重下等效轮数相同，不能据此宣称最优配比总会跨规模迁移。

## Act 7 · 一道题可以长出多少条轨迹 · Questions, teachers and trajectories · [01:12:57–01:24:39]

- **[01:12:57–01:14:54] 从持续阅读转到完成任务。** 预训练和中期训练的数据相对通用，到了后训练往往要指定环境、任务及回答者。编码环境可以是真仓库，教师可以是强模型、人工或人机合作；雇人给回答较慢也较贵。 原话：“there's some teacher out there that's giving you responses.”

- **[01:14:54–01:16:26] OpenThoughts 在哪里找问题。** 从 o1 后引发的推理兴趣谈起。来源既有人提的问题也有合成问题，横跨编程、数学、科学；Stack Exchange、NuminaMath、代码高尔夫与代码审查的来历和现实程度不同。 原话：“there's like some synthetic sources as well.”

- **[01:16:26–01:17:43] 强解题者未必是好教师。** 在所述比较中，精选较少来源、每题多次生成有帮助；QwQ-32B 教出的学生胜过用 DeepSeek-R1 教的版本，基本的答案过滤未带来收益。从去重、抽题到多答，约 1.2M 是样本数，除以 16 才是问题数。 原话：“sampling multiple generations is helpful”

- **[01:17:43–01:19:02] SWE-smith 在真实环境里制造任务。** 用智能体把仓库安装到可用状态，引入并验证修改，得到约五万个合成任务。这个目标已经从写一段代码转为参与软件开发。 原话：“you modify the code in some way maybe introduce some bugs”

- **[01:19:02–01:21:05] SWE-Zero 不为每次采集还原执行环境。** 历史仓库依赖很难复原。讲者比较有、无执行反馈时的成功率，追问强模型靠阅读代码能做多少；用真实 GitHub PR 和 OpenHands 制作三十万条轨迹，限制教师执行仓库代码。 原话：“without execution feedback.”

- **[01:21:05–01:21:43] 有执行反馈的数据放在第二阶段。** 从大代码模型蒸馏，剔除违反执行限制的轨迹；另有约一万三千条 SWE-Hero 轨迹可以用到执行反馈。两阶段微调依次读两种数据。 原话：“13k agent trajectories that do require execution feedback.”

- **[01:21:43–01:22:59] 从可执行任务扩展到两类任务。** SWE-rebench 汇集 PR、重建环境；后来对其 v2 任务使用 SWE-Zero 的思路，能运行与不能运行的都可取样。由小代码模型生成的是约一千二百万条轨迹。 原话：“scale up to 12 million agent trajectories.”

- **[01:22:59–01:24:39] 回到一份实际训练材料。** 完全合成、真实环境配合成任务、真实需求，是不同的出题方式；回答者还得适合教学。讲者收回到过滤、去重、混合及后训练，最后再三强调数据工作费工夫、依领域而异，得看具体样本。 原话：“requires looking at concrete examples to make these high quality data sets”

**末段出处**：OpenThoughts、SWE-smith、SWE-Zero / SWE-Hero、SWE-rebench 与 12M 轨迹是原录片尾的真实次序。论文题名、轨迹与任务的单位及 v2 的 120K 均用 2026 年冻结代码核对，不从本地 656 行版的结尾推断。
