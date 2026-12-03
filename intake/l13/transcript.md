# 真实课堂原录底稿 · L13（训练数据从哪来：一个网页怎样走进语言模型）

**Stanford CS336: Language Models from Scratch · Spring 2026 · Lecture 13: Training Data I**。主讲：**Percy Liang**。[课堂录像](https://www.youtube.com/watch?v=-qm0ln33G24)。完整英文转录：`local/transcripts/l13/cs336-l13-2026.en.txt`，共 **2,133 行**；`wc -w` 为 14,307（含每行时戳）。原片总时长 **01:21:56**，本稿覆盖 **00:00:04–01:21:56**。英文字幕轨 `local/transcripts/l13/-qm0ln33G24.en.vtt` 首条起于 00:00:04.640，末条止于 01:21:56.640；文本末行的 01:21:53 是起点。

以下均为**原片时码**。各段首尾相接；「原话」可在对应时段逐字查回，只合并了原字幕的换行。剪辑沿着录像走：讲者先把在线服务、版权与诉讼交代清楚，再开箱看数据集，最后讲 The Stack 和 Common Pile。随课代码另有长上下文与指令数据实例，放在第一幕训练阶段的说明中，以下单列其出处。[数值与文献](sources.md) · [双语声稿](narration.json) · [逐镜画面](storyboard.md)。

## Act 1 · 谁把互联网变成了一份文件 · From live service to snapshot · [00:00:04–00:14:20]

- **[00:00:04–00:02:19] 模型配方中空着的一栏。** 上次已经讨论怎样评价模型。梁教授翻开 Llama 3 的论文：开放权重能让人看见架构，训练过程也有交代，所用材料却只说来自多种来源。数据的竞争价值与版权风险都可能使开发者保持沉默；人工劳动则从标样本转向选源、清理长尾。 原话：“So, today we're going to talk about data.”

- **[00:02:19–00:04:27] 三种训练阶段看 OLMo。** 预训练读网页、研究论文和证明；中期训练把材料集中到某些能力上，如长上下文；后训练再引入聊天、推理、编码、安全数据或强化学习环境。基座与对话模型只是常见分界，未发布中间检查点时，外人未必能重建它。 原话：“In practice, the lines are a bit blurry.”

  **随课代码补充，非该时段的引语**：镜 1.4–1.6 在这里展开长上下文、任务模板与对话来源。LongLoRA 的 4K → 100K、Super-NaturalInstructions / Flan、Alpaca、Vicuna / ShareGPT、Llama 2 chat、WildChat 分别见 `local/transcripts/l13/lecture_13.py` L519–546、549–587。录像此处只给出阶段和 OLMo 的例子，片尾也没有再讲一遍这些项目。

- **[00:04:27–00:07:34] 训练循环读不到一个在线服务。** 把「训练用的是整个互联网」照字面理解，就得有个智能体在网上活动。实际上先要有爬虫或站点导出，才能从不断变化的服务取得材料；同一网址后面的应用可能要点按钮、填表单、登录或订阅，Discord 和新闻站的情形各不相同。 原话：“the URL isn't even as full a specification of the content.”

- **[00:07:34–00:09:52] 请求能够发出，不等于应该发出。** robots.txt 声明对特定爬虫和路径的约定；人机验证、封锁地址和限速是在技术上限制访问；服务条款及作品许可又是另一层。讲者用《纽约时报》站点说明三种限制落在不同地方。 原话：“there's technical restrictions on what you can actually uh crawl.”

- **[00:09:52–00:12:50] 同一批网站，经过几年还能抓到多少。** 《Consent in Crisis》回看常用数据集中网站的 robots.txt 与服务条款。讲者指着图说明 2023 年中以后限制增多；网站承受的请求还可能推高维护成本、挤占读者的服务资源，Read the Docs 是他提到的例子。 原话：“the restrictions have increased over time.”

- **[00:12:50–00:14:20] 影子图书馆也能被找到。** LibGen、Anna’s Archive 的书和论文可以在网上出现，作品权利并不随可访问性转移。从服务能返回什么，转到能用这些副本做什么。 原话：“you can't actually get all of it.”

## Act 2 · 有了副本，能拿它做什么 · Permission and fair use · [00:14:20–00:32:17]

- **[00:14:20–00:16:20] 遵守限速以后还有版权。** 取得副本的过程没有给服务器添麻烦，依然没解决训练用途。讲者从鼓励创作的目的谈到英国《安妮法令》和美国 1976 年版权法，保护对象是固定下来的独创表达。 原话：“incentivize the creation of intellectual goods.”

- **[00:16:20–00:19:03] 电话号码与快速排序。** 电话号码本身是事实，编排若有独创性则另论；同样，排序思想与某人写出的具体实现可分开。作品固定即可能获保护，登记、起诉、公有领域又是不同问题；录课的单一期限数不当作通则。 原话：“copyright applies to an expression not the idea.”

- **[00:19:03–00:21:12] 许可可以免费，也可以谈价。** 创作者可用知识共享许可允许别人按条件使用作品，不必等版权到期；商业协议也能授予特定训练权限。相同的免费访问价格，并不代表同样的权利。 原话：“you can use this this work in the ways that the license permits.”

- **[00:21:12–00:23:30] 没有许可时看哪四件事。** 目的与性质、原作性质、取用部分的数量与重要性、对当前和潜在市场的影响，要放在一起考察。教育与商业、史实与诗、摘一段与复制全篇，都是判断的材料，不是自动判定的开关。 原话：“none of these are, you know, hard rules.”

- **[00:23:30–00:25:27] 图书检索不是把整本书交给读者。** 作家协会诉谷歌案区分后台建索引与前台只展示片段。表达也能保存在情节、人物中；戏仿则可能有不同目的。因此逐字相同并非唯一尺度。 原话：“It's definitely not about n-gram overlap.”

- **[00:25:27–00:27:35] 取得、训练、输出和市场分开看。** 梁教授说训练有转换性的论据，同时复制本身就带来权利问题，写作者的市场也可能受影响。即便作品带有使用许可，平台仍可能对取得方式另设条款，如通过自动化方式下载视频。 原话：“the mere fact of copying”

- **[00:27:35–00:30:31] 三起纠纷，三组不同主张。** 《纽约时报》以近乎逐字的输出起诉；录课时讲者称案子未决。Bartz 案讨论训练、购书扫描、盗版入库及和解；Kadrey 案中训练相关裁判与传播主张分开。讲者没有从涉及 Anthropic 或 Meta 的裁判推出普遍训练许可。 原话：“The new rulings have so far been, you know, narrow.”

- **[00:30:31–00:32:17] 听众问到更换许可。** 关于语音服务的问题，讲者说不熟悉，留待课后；关于网站更换许可，则以 Reddit 举例，把原条款下取得的旧材料与持续增加的新内容区分开来。 原话：“There's constantly new content being created”

## Act 3 · 同一网页，两种训练文本 · From response to text · [00:32:17–00:45:07]

- **[00:32:17–00:33:41] 自己跑，还是用 Common Crawl。** 想控制采集范围的开发者可以自建爬虫。Common Crawl 约每月抓取，快照相互重叠又尽量覆盖新页；口头列出的单轮和累计页面数不能当成独立 URL 总数。 原话：“each crawl has some overlap with a previous crawl”

- **[00:33:41–00:35:00] 网址是队列里的地址，不是内容身份。** 弹出地址、抓取、把发现的链接加入队列；多机并行仍需选择、礼貌访问和重访政策。一个地址随状态变化能给出不同内容，多个镜像网址也能给出同一内容。 原话：“It's basically graph traversal.”

- **[00:35:00–00:36:14] 同一次响应能抽出不同文本。** WARC 保留原始 HTTP 响应；制成 WET 文本是有损转换。DCLM 的比较换用 Trafilatura、Resiliparse，后续任务表现会变。原字幕在此把 WET 记为 WAT，两者见资料表。 原话：“this is the raw HTTP response.”

- **[00:36:14–00:38:10] Wikipedia 的选择与修订。** 条目需有依据和显著性，引用还包括网上难以取得的书。约 6700 万条是原录对当时各语言合计的说法。少数编辑贡献许多修订，管理员或机器人会纠正破坏。 原话：“there's a small set of people who do most of the work.”

- **[00:38:10–00:39:50] 快照不会跟着在线更正。** 站点定期导出，没必要逐页抓。即使活跃社区后来纠正了错误，已经发出的副本仍可能保存坏内容；可信来源同样需要检查具体版本。 原话：“you don't need to crawl Wikipedia.”

- **[00:39:50–00:41:56] GitHub 的目录与它的活动记录。** 代码之外还有提交、议题、评论；复制和派生仓库带来重复。GH Archive 按小时归档事件，Software Heritage 则跨 GitHub、GitLab、Bitbucket 等平台汇集仓库内容。 原话：“It's not a file.”

- **[00:41:56–00:43:19] 一篇 arXiv 投稿交付了哪些东西。** 原录约 300 万份投稿，包含元数据、PDF 以及可选的 LaTeX 源。选择哪种表示、怎样提取、全文许可是否合适，是三项不同的选择；可按站点提供的途径批量获取。 原话：“the metadata, a PDF, and optional LaTeX source.”

- **[00:43:19–00:45:07] 通用抓取能保证没有盗版书吗。** 一个听众先问合成数据可否使用，讲者留待后面；另一位追问如何确认抓取里每本书的出处。讲者说大规模抓取无法逐站保证，后面会展示更审慎的纳入方法。 原话：“you can't look at all the websites.”

## Act 4 · 用什么当好文本的参照 · Votes, likelihoods and rules · [00:45:07–00:54:05]

- **[00:45:07–00:46:50] BERT 的书是从哪家书店来的。** Smashwords 让作者定价、自行出版；BookCorpus 收集其中标价为零的书，后来因服务条款问题下架。对 BERT 来说，书籍和 Wikipedia 提供了连续文档，区别于孤立句子的旧式基准。 原话：“the sequences were documents rather than sentences.”

- **[00:46:50–00:48:02] GPT-2 跟谁的链接走。** Reddit 得票是帖子的信号，进入 WebText 的是外链目标页。原集未发布，OpenWebText 根据帖子外链复做，再识别英语、去近重。页数与门槛以随课代码校正。 原话：“good posts must link to good good good websites.”

- **[00:48:02–00:49:31] CCNet 把百科变成一把尺。** 为了让乌尔都语等低资源语言也能使用，先去重复段落、判语种，再用 Wikipedia 上训练的五元模型给文档打分。以此从更大的网页池选文，训练出的 BERT 在比较中好过只用百科训练。 原话：“keep documents that look like Wikipedia.”

- **[00:49:31–00:51:45] C4 把规则写到了行和页上。** T5 的文本到文本任务之外，还有 C4 这一项数据贡献。面对单轮抓取的杂质，用行末标点、行长、全页句数筛文本；屏蔽词、花括号、套话、英语识别又各丢掉不同内容。原录约 800 GB；代码记 806 GB、156B 词元。 原话：“the curly brace, which, you know, filters out a lot of code.”

- **[00:51:45–00:52:42] 十二份快照仍找不齐 WebText。** 在 12 份 Common Crawl 中按外链找页面，得 17 GB；原始 WebText 有 40 GB。这是在特定链接集上的差额，不能换算成整个网络的覆盖率。 原话：“Common Crawl is is, you know, maybe incomplete”

- **[00:52:42–00:54:05] GPT-3 让优选来源训练分类器。** 处理过的网页与扩充的 WebText、Books1、Books2、Wikipedia 混合；用分类器选文并做模糊去重。两套互联网图书语料的身份没有公开，不能从名称倒推出书单。 原话：“this remains a mystery exactly what it is.”

## Act 5 · 一本书怎样传进下一代语料 · How datasets inherit sources · [00:54:05–01:04:37]

- **[00:54:05–00:55:22] The Pile 按文本的来历组队。** EleutherAI 志愿者在 Discord 上协作。22 个来源包括 Pile-CC、PubMed Central、arXiv、GitHub、IRC、哲学作品和 Enron 邮件；调查中公开的邮件虽然稀有，但分布并不代表普通人的通信。 原话：“a weird distribution I think for um email”

- **[00:55:22–00:56:45] 一本书的两个上游。** 古登堡计划重视权利核查，讲者把 PG-19 说成来自 2019 年以前的书，项目实际按原书出版于 1919 年前选取。Books3 则从 Bibliotik 来，口述约 20 万本，代码为 196K，后来下架。两者都提供长文，不能互换其许可来历。 原话：“it only includes books that received copyright clearance.”

- **[00:56:45–00:58:05] 在预训练里就能读到对话。** Stack Exchange 让人回答别人的实际问题，还有可用于筛选的得票元数据及带元数据的导出。后来模型表现出的问答行为，在网页里已经有可模仿的样本。 原话：“this type of data does exist on the web.”

- **[00:58:05–00:59:40] Gopher 的规则能检查，书单仍不透明。** MassiveText 混合 MassiveWeb、C4、书籍、新闻、GitHub 与 Wikipedia；网页部分说明了英语、去重和人工规则。库存 10.5 TB 与 Gopher 实际训练 300B 词元分列。 原话：“their quality filtering was also based on manual rules.”

- **[00:59:40–01:01:19] 初代 LLaMA 借用百科编辑的判断。** 分类器正例改为 Wikipedia 引用的页面，借用编辑的取舍，又不局限于百科文体。C4、宽松许可代码、多语种 Wikipedia、Gutenberg、Books3、arXiv 和 Stack Exchange 各有处理办法。 原话：“maybe Wikipedia articles are like too stylized.”

- **[01:01:19–01:01:53] 配方本身也会被继承。** 公开的细节让 Together 得以做 RedPajama v1。Books3 的问题也传到后来的复做语料，后来又被剔除。 原话：“Red Pajama V1 initially also contained Books3”

- **[01:01:53–01:03:26] RefinedWeb 与 FineWeb 再试网页一路。** RefinedWeb 自抽 HTML、用 Gopher 规则、去近重，担心学习式质量筛选过窄。5T 词元中约 600B 开放。紧随其后的 FineWeb 在 95 份快照上做语言筛选、规则清理、去近重与隐私处理，得到 15T。 原话：“They released about 600 billion of them.”

- **[01:03:26–01:04:37] Dolma 把网页接回多来源混合物。** Pushshift 的 Reddit 记录、Semantic Scholar 衍生学术语料、代码和网页走进同一个集合。语种识别可用模型，质量筛选可用规则，有害内容筛查兼用两者；3T 是整套语料的规模。 原话：“a rules and a classifier.”

## Act 6 · 两百四十万亿词元，留下哪些 · What survives the filter · [01:04:37–01:11:00]

- **[01:04:37–01:05:17] 先给数据方法一个公平的比较。** DataComp-LM 让不同处理流程共享起点并进行可比的训练评测；后来很多人直接拿它发布的基线语料来训练。 原话：“try different data methods um in a standard way and show results.”

- **[01:05:17–01:05:58] 候选池大，筛后的子集小。** DCLM-pool 约 240T 词元，经语种、规则、去重及学习式筛选。讲者现场从图上读到的 1.4% 与两组取整数相除不是同一个精确值。 原话：“something that's 1.4%.”

- **[01:05:58–01:07:25] 正例是指令和通俗问答。** OpenHermes 2.5 和 Reddit ELI5 提供正例，RefinedWeb 提供负例。fastText 学的是两组样本的差别；选出约 3.8T 词元，实际比较的是用不同筛法训练的模型表现。 原话：“negative examples are anything from Refined Web”

- **[01:07:25–01:08:22] Nemotron-CC 想多留下些材料。** 讲者转述 NVIDIA 的反问：若筛掉的太多，即便留下的质量好，规模也未必够。先评网页的教育价值，用这些判断训练快分类器，再与 DCLM 的分类器组合。 原话：“It's removing like most of the data.”

- **[01:08:22–01:09:20] 一页材料还能变成另一种练习。** 低分材料可改述成更清楚的说明，高分材料可生成问答、摘要任务和信息抽取。合成材料在这里已经进入预训练。代码给出 6.3T 总量，含 1.1T 的高质量子集。 原话：“extract key information from it”

- **[01:09:20–01:10:07] 训练读过的词元可以重复计。** Llama 3 的 15T 与 Qwen 3 的 36T 是训练读入量。相同的材料读两轮，也会把读入数翻倍；比较筛选方法时还须说清在哪个子集上评了什么。 原话：“two epochs that's twice the number of tokens.”

- **[01:10:07–01:11:00] 同一个网页池，不同的质量与数量取舍。** 人工规则与学得的分类器都要作选择；如果走学习式路线，就得先定义哪些样本代表好材料。没有一个普遍适用的最佳保留量。 原话：“I have to decide what looks like good data”

## Act 7 · 追到每条训练样本的来处 · Provenance to the last document · [01:11:00–01:21:56]

- **[01:11:00–01:11:38] The Stack 先看代码和许可。** 初版从公开仓库索引取得仓库、查宽松许可、除去近似重复文件。口播中的仓库数没有转清楚，代码记为 137M 仓库、51B 文件、5B 不同文件，结果 3.1 TB。 原话：“They kept the ones that were permissively licensed”

- **[01:11:38–01:13:32] 第二版也收软件开发过程。** 仓库内容来自 Software Heritage，事件还包括议题、评论、拉取请求，另有开发文档。过滤二进制文件、机器人消息等，做隐私处理与抽样。Nim 这样的低资源语言可与编译得到的 LLVM 中间表示配对。 原话：“the shared low-level representation”

- **[01:13:32–01:14:44] 同一个改动可以写成三种序列。** 只给改动的一行、附上邻行、纳入整文件：改动没变，模型读到的证据却不同。类似 XML 的序列能将差异、评论和评审状态连起来。 原话：“maybe a few lines around it, maybe the entire file surrounding that diff.”

- **[01:14:44–01:16:28] Common Pile 把准入条件反过来。** 只用公有领域和可核实开放许可的数据，去找代码、政府记录、维基、教育资源、论文、论坛等，汇成约 8 TB。先查清为什么能收，再把材料放进训练池。 原话：“how far you can you get.”

- **[01:16:28–01:18:34] 标了许可，也要问是谁标的。** 未经授权的人可能在副本上加 CC BY；合集的许可也不能自动覆盖内部的每部作品。项目还主动放弃合成数据，因为开放模型的权重许可无法说明它学过哪些作品。 原话：“collection licenses don't extend to the individual works.”

- **[01:18:34–01:19:29] 这条路能走多远。** 在讲者展示的基准上，这批语料训练的模型对比若干较早模型有竞争力，仍不及其中较强的 Qwen。还能找到多少许可明确、值得训练的文本，是开放的问题。 原话：“it's still, uh, pretty tough to compete without, um, doing more tokens.”

- **[01:19:29–01:21:45] 回到训练循环的第一份文本。** 在线服务要先有导出或抓取，之后要有人决定怎样转换、筛选、去重。同类 Transformer 架构可能因数据处理不同而表现迥异；很多阈值还是经验选择。梁教授把改进它们的问题留给做第四次作业的学生。 原话：“data has to come from somewhere”

- **[01:21:45–01:21:56] 把未解的问题交给 Data II。** 讲者在告别时点名后训练数据与过滤。第十四讲开头进一步列出转换、筛选、去重和混合；片尾用这项交接引出去重，不把它增写成第十三讲最后一句。 原话：“I'll do talk a bit about uh post-training data and a bit more about uh you know, filtering.”
