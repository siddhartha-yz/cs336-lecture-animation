# 真实课堂原录底稿 · L17（看懂一张图，为什么还画不出它？从 CLIP 到 Chameleon）

> **Stanford CS336 · Language Modeling from Scratch · Spring 2026 · Lecture 17: Multimodality / Multimodal Models**，Percy Liang。[Stanford Online 课堂原片](https://www.youtube.com/watch?v=26FtD08ZpOU)（视频 ID：`26FtD08ZpOU`）。本地英文逐字稿：`local/transcripts/l17/cs336-l17-2026.en.txt`，**1,612 行，01:17:32**（末行秒码；首行为 00:00:05）。`local/transcripts/l17/26FtD08ZpOU.en.vtt` 的末条字幕出点为 01:17:35.640。下列时间均指原录，镜号才指向精编稿。
>
> 开头梁亲自解释为何把原计划的强化学习换成多模态。本地同名 `local/transcripts/l17/lecture_17.py` 是 2025 年的策略梯度课；以下次序、重点和问答均按这场录像，数值另用[授课当天的 2026 版代码](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py)及其所引原论文核对，逐项见 [sources.md](sources.md)。引号内保留英文自动字幕原貌，仅把跨行空格接回；“Audience Q&A”表示现场问答，其余设问取自讲者的推演。

---

## Act 1 · Transformer 怎样读进一张图 · From Pixels to Pairs

- **`[00:00:05–00:01:53]`（镜 1–2 · Why a different last lecture）**：梁原想接着讲强化学习，临时把自己最后一堂课留给多模态。文本早已容得下代码、诗、乃至 DNA 符号串；真正变了的是两端的介质。图和视频能一起接受提问，声音也可以成为出图条件。全模态是愿景，本次只拆解其中一部分。 原话（`00:00:05`）：*“originally the plan was to talk more about reinforcement learning”*。

- **`[00:01:55–00:04:15]`（镜 3–4 · What counts as a token?）**：先承认工程前提：Transformer 在大规模训练中好用，但吃进来的是词元。一个像素不像子词那样已有可用语义；可把若干测量变成连续向量，未必非得给它们编离散号。梁从第一讲的 BPE 过渡到输入和生成两个问题，并明确把时间押在输入上。 原话（`00:02:58`）：*“a pixel is is certainly not uh meaningful by itself.”*。

- **`[00:04:19–00:05:57]`（镜 5 · The web already contains pairs）**：回到 2021 年，语言建模能靠网页文字扩展，而当时视觉分类通常依靠人工标注、ResNet 和增强。CLIP 的起点是网页上的图片与配文。不是给现有类别词表添更多类别，而是改用这些原有配对当监督。 原话（`00:05:44`）：*“what was the equivalent of that for for images?”*。

- **`[00:05:59–00:08:09]`（镜 6–8 · Read I₁,T₁ in two directions）**：梁在黑板上取约 32,000 对，先分别编码，再围着 I₁ 与 T₁ 的同一个交点读一行和一列。归一化向量的点积按温度缩放；每对既要在同图候选文字中胜出，也要在同文候选图片中胜出。有 N 行、N 列，即 2N 道多分类题。 原话（`00:06:46`）：*“I1 is associated with aligned with t1 right.”*。

- **`[00:08:15–00:10:49]`（镜 9–10 · Collection, filtering and cropping）**：原 CLIP 的四亿图文对没有公开，OpenCLIP 用公开的 LAION 数据走通训练，已有 CLIP 还参与过滤。随后梁拿长条图说明先缩短边、再居中裁成 336 或 224 方图的代价：对中心物体分类时可以裁背景，换任务便未必安全。 原话（`00:09:19`）：*“they actually used clip for the data filtering”*。

- **`[00:10:53–00:12:32]`（镜 11–12 · Audience Q&A: why not images alone?）**：学生追问配文有什么用，梁先复述问题，再拿 SimCLR 的视图增强作答。一只狗的旋转、裁剪仍是原来那一只，增强不会自然地把一个犬种变成另一个；同一段语言却能跨过这个视觉差别。 原话（`00:12:09`）：*“from like one type of dog to another dog”*。

---

## Act 2 · 一只狗，能配几句话 · What CLIP Learns to Keep

- **`[00:12:36–00:13:38]`（镜 13–14 · Pixels to positions）**：CLIP 比过 ResNet 和 ViT，后者把邻近像素切块，投影后加位置嵌入，再送进标准 Transformer。原 ViT 标题里的 16×16 与本例 ViT-L/14 的 14×14 分开；RGB 三通道是后面数 588 个输入量的依据。 原话（`00:13:23`）：*“each patch is in some sense a a well a token”*。

- **`[00:13:41–00:15:25]`（镜 15–16 · One image, one readout）**：梁先比较平均池化和用均值做查询的注意力汇聚，再读 ViT-L/14@336px 的名字、颜色通道及先低分辨率后升分辨率的训练安排。原论文把上述注意力池化用于改造的 ResNet，ViT 分支读分类词元；镜 15 把两个读出器画开。 原话（`00:14:14`）：*“the global average of all the activations”*。

- **`[00:15:28–00:16:17]`（镜 16 · Audience Q&A: one axis or two?）**：学生问，照片有两个方向，位置为什么要当一维序列来编码。讲者记得当时分类差别不大，随即限定是分类任务，也预告后面的时空位置编码；没有把回忆画成 CLIP 的正式消融数据。 原话（`00:16:11`）：*“for classification, maybe it doesn't matter.”*。

- **`[00:16:24–00:18:34]`（镜 17–18 · EOS and zero-shot labels）**：文本端用 GPT-2 式编码，取顶层结束标记；图文互检两次交叉熵。零样本分类改用类别描述作为候选文字。梁以约 120 万张 ImageNet 标注图训练的 ResNet-50 作参照，也提醒网页原有的配文一样是人的劳动。 原话（`00:18:16`）：*“with the various labels and see which one's the highest.”*。

- **`[00:18:40–00:20:09]`（镜 19–20 · Audience Q&A: two dogs in a batch）**：一个批里可以有两只狗，表中被当成负例的配文也可能说得通。梁的回答是换批后还有苹果、猫等别的对手；而网页图片的邻文、替代文字本就未必直陈画面上的物体，正例也有噪声。 原话（`00:18:55`）：*“would that confuse the model”*。

- **`[00:20:13–00:22:34]`（镜 21–23 · Predict the words or rank the pair?）**：梁比较逐词生成、词袋预测与对比排序的效率，指标仍是零样本图像分类；处理图像数与准确率才是原图坐标。随后把批缩到一对来揭示软最大值的代价：候选由整批决定，和独立文本序列先分别算损失不同。 原话（`00:21:11`）：*“modeling the exact token sequences of of the caption isn't um so important”*。

- **`[00:22:37–00:24:00]`（镜 24 · One binary target per cell）**：转到 SigLIP，保留原来的图文表，把问题改成这一对是否相配。对角符号 +1，非对角 −1；归一化点积经缩放与偏置，再计算带符号的负对数 sigmoid，单格不需要整行的分母。 原话（`00:23:31`）：*“the off diagonal are negative examples.”*。

---

## Act 3 · 把图文配对接到会说话的模型上 · From Pair Scores to Conversation

- **`[00:24:03–00:25:23]`（镜 25–26 · Audience Q&A: which negatives?）**：学生问是否要控制采样。梁承认正负不平衡、挑难负例在别的方法里重要，但原始构造直接用同一批的非对角项。随后介绍 Google 的多语言 WebLI：网页配文之外，还以 OCR 从图片里读文字作监督。 原话（`00:24:17`）：*“does this require any sophisticated sampling uh strategies”*。

- **`[00:25:27–00:27:33]`（镜 27–29 · Device one waits for new text）**：原录把两次训练概括为 256 个 v3 跑 10 天与 32 个 v4 跑 5 天；原文区分 v3 核与 v4 芯片。真正能推演的改进是分块：每卡先算本地，卡一再收 T₅…T₈、T₉…T₁₂，轮转直至覆盖非对角块。镜 28 是把讲者的推演留给观众，不是新加的学生发问。 原话（`00:27:30`）：*“rotate around until you cover all the the off diagonal uh block entries.”*。

- **`[00:27:37–00:29:37]`（镜 30–31 · A smaller batch, then a talking model）**：梁比较小于 16K 的批量，指出约 32K 已无须再一味增大；实验上限与收益拐点要分开。接下来从给图片配向量转向回答问题，LLaVA 与 Qwen 都从已有视觉端和已有语言端接起，不是重新端到端从零学。 原话（`00:29:32`）：*“stitch it together rather than training something from scratch.”*。

- **`[00:29:40–00:31:59]`（镜 32–33 · The teacher reads annotations）**：2023 年 LLaVA 把 CLIP 接上由 ShareGPT 对话微调的 Vicuna。COCO 人工标注的配文、物体和位置给文字教师 GPT-4，得到对话、描述、复杂推理三类合成指令，共 158K，再配回原图。教师输入与学生输入不同。 原话（`00:31:08`）：*“captions or the detected objects”*。

- **`[00:32:01–00:34:32]`（镜 34–35 · What moves on each training pass）**：ViT-L/14 提供网格特征；W 把它们投到词嵌入宽度，与问题嵌入拼作一段序列。第一阶段只学 W，两端固定；第二阶段视觉端仍固定，W 和语言模型一起调。此处所谓图像像文字，指能占输入位置，不是匹配成了词表中的单词。 原话（`00:33:34`）：*“only train this matrix W.”*。

- **`[00:34:38–00:35:21]`（镜 36 · Ironing where?）**：学生模型回答画面哪里奇怪，指出在车后部熨衣服这一反常搭配；普通描述提示下也提到它。这里检验的是活动与场所的关系，不是把照片里的物体各认一遍。 原话（`00:34:53`）：*“you don't usually iron on the back of a minivan.”*。

---

## Act 4 · 看清纸上的小字，跟住视频里的人 · One Image, Many Images, Video

- **`[00:35:25–00:37:06]`（镜 37–38 · The same connector, stronger parts）**：梁略过 LLaVA 1.5、NeXT 的版本细节，直接看 2024 OneVision 如何把一张图扩成多图、视频。视觉换 SigLIP，语言换 Qwen2，投影换两层 MLP；连线还是同一套。 原话（`00:36:47`）：*“a two-layer MLP instead of a linear projection.”*。

- **`[00:37:08–00:38:23]`（镜 39–40 · The stroke that distinguishes J from I）**：原课用 J、I 的差别提问分辨率：CLIP 式缩小、中心裁剪会让整页字迹不可读。AnyRes 让固定视窗逐块编码后再拼接；镜 39 的停顿是从这个例子剪出的设问。336 是讲课时的窗口例子，OneVision 的实际基础输入为 384。 原话（`00:37:19`）：*“a J looks like a I”*。

- **`[00:38:25–00:39:32]`（镜 41 · A global view plus local views）**：梁指出序列长度可变恰是 Transformer 原有本领。文档先留一份全局缩略图，另分块各编码；特征太多时再插值缩减。整页给布局，局部给笔画。 原话（`00:39:11`）：*“a down sampled encoding of the entire paper.”*。

- **`[00:39:35–00:41:06]`（镜 42–43 · What a minute of video costs）**：图可精读，单图有全局视图加最多九份等价局部预算；多图按基础分辨率，视频每帧再省。相似帧累积会耗上下文，所以演示用最多 32 帧，并非 32 秒的视频上限。 原话（`00:40:46`）：*“they only use up to 32 frames.”*。

- **`[00:41:12–00:43:24]`（镜 44–45 · Is this just teaching to the task?）**：视觉问答、表格问答、两图找异、蒸馏 GPT-4：梁说这是很有针对性的后训练，在没有高额标注预算时尤其有吸引力。三段训练由仅投影层到全模型，从知识数据转到更像实际任务的指令；不把阶段数讲成定律。 原话（`00:42:26`）：*“you're trying to spot the difference.”*。

- **`[00:43:30–00:44:31]`（镜 46–47 · A table, a chart and two screens）**：原来单图见过表或图，多图学过比较，测试才要求把一张表与另一张图联系起来。单图 OCR 和多图关系推理也能在一串界面截图上合用；证据是识读、描述或指示操作，而非录像中执行了界面动作。 原话（`00:44:00`）：*“one for uh the the table and one for the chart”*。

- **`[00:44:36–00:45:58]`（镜 48 · The circle follows a player）**：学自静态图内圈选目标的提示，能用到运动员跨帧的描述上。梁原以为任务这么针对性强很像分别做监督学习，这组迁移例子让他改观；LLaVA 同时开放权重和数据，能查模型究竟见过哪些组合。 原话（`00:45:00`）：*“describe the player highlighted in the video”*。

---

## Act 5 · 一张图该占几个位置 · From Fixed Slots to Dynamic Resolution

- **`[00:46:01–00:47:11]`（镜 49–50 · Fixed queries and invisible tags）**：第一代 Qwen-VL 用 OpenCLIP、新增一层交叉注意力、二维位置与固定 256 个输出位置。网页把形似 HTML 的标签吞了，梁口头补出 image、box、ref：依次区分视觉内容、坐标和被指物。 原话（`00:47:02`）：*“they have an image tag and a box tag”*。

- **`[00:47:16–00:48:26]`（镜 51–52 · Three different sets of trainable weights）**：先冻结语言端、训练视觉与适配器，规模约 1.4B 对；再转较高质量任务数据，升分辨率并全模型更新；最后做指令微调，冻结视觉、更新接头与语言模型。与 LLaVA 最初只训投影层作对照。 原话（`00:47:32`）：*“They freeze the um the language model”*。

- **`[00:48:29–00:49:12]`（镜 53 · Localizing Spider-Man and the Hulk）**：中文示例、代码、OCR 和框选角色都属于模型可给的回答。屏上出框不等于生成图像，模型返回坐标文字，查看器才在原图上画出来。 原话（`00:49:01`）：*“It doesn't actually output an image.”*。

- **`[00:49:16–00:50:06]`（镜 54 · A tiny equation does not need a large grid）**：转入 Qwen2-VL 的动态分辨率。讲者指着一张大图和一小幅公式，说可能分别要约 11,000 与 8 个位置；是两幅图的近似读数，不是每个公式或每张照片的定额。 原话（`00:50:03`）：*“mapped to eight tokens”*。

- **`[00:50:12–00:50:55]`（镜 55–57 · Count one image, then budget a video）**：将 224×224 单幅图经 ViT/14 切为 16×16 个图块；2×2 合一后有 64 个内容位置，连图像首尾标记才是 66。镜 55 留观众自己算。视频按 2 帧/秒取样，原话约 16,000，报告的每视频训练上限是 16,384。 原话（`00:50:39`）：*“compress every 2x two into one.”*。

- **`[00:50:59–00:52:12]`（镜 58–59 · The earlier position question returns）**：一维 RoPE 把相对位移带入点积；视频位置有时间、高度、宽度三个坐标。M-RoPE 分别旋转再组合；不是说整个注意力得分只由距离决定。这里留着分段占频带的问题，下一幕才展开。 原话（`00:51:58`）：*“for every dimension you compute the rope and then you concatenate.”*。

- **`[00:52:16–00:52:47]`（镜 60 · A reader with its own prior knowledge）**：Qwen2 语言底座、视觉侧初始化及三阶段训练，结果包括视频理解、数学、代码和函数调用。原片较早处把视觉起点顺口说成 OpenCLIP，此处按当季代码与报告区分 DFN 的 ViT 和上一代的 OpenCLIP。 原话（`00:52:42`）：*“it can do math and code”*。

---

## Act 6 · 把时间写给模型看 · Time, Depth and Training in Qwen3-VL

- **`[00:52:50–00:54:56]`（镜 61–62 · Split the frequencies, not just the axes）**：Qwen3 系列包括稠密与混合专家底座、256K 上下文、SigLIP 2 视觉端。梁回到 RoPE：若整段维度给一个轴，该轴只得到一截频谱；改成交错分配，让时间和两个空间轴都能用到高低频。 原话（`00:54:48`）：*“the axes are exposed to both low and high frequency.”*。

- **`[00:54:58–00:56:43]`（镜 63–64 · Seconds one can name; losses one can weight）**：帧序本来已带有时间信息，显式的时间字符串让提问和视觉内容可以指向同一时刻。接下来梁谈平方根归一化，明确说精确细节未讲清；本片将按长度开方的图标为他的解释，区分上下文开销与有监督词元的权重。 原话（`00:55:53`）：*“what happened at you know after two seconds.”*。

- **`[00:56:45–00:57:50]`（镜 65 · More than a black-box encoder）**：从 W、MLP、交叉注意力转到 DeepStack。视觉网络已经计算了不同深度的表示，何不在语言模型读到一半时把它们也加进去？Qwen 版本的三处早层注入由论文核实；口头团队归属以原论文署名为准。 原话（`00:57:26`）：*“directly into the residual stream”*。

- **`[00:57:54–00:59:17]`（镜 66–67 · The long-context curriculum）**：前训练四阶段，先只训接头，其后三档全模型窗口从 8K 到 32K 到 256K；大头预算在中间两段。后训练三段依次是长思维链 SFT、蒸馏、RL。梁读含 Gemini、GPT-5、Opus 4.1 的表，强调加粗是本行最佳。 原话（`00:58:20`）：*“most of the tokens are in the stages two and three.”*。

- **`[00:59:21–01:00:37]`（镜 68–69 · Audience Q&A: who tells it to output video?）**：梁复述学生关于如何选择视频或文本输出的问题，指出这些模型的多模态在输入侧。通常由数据给出目标词元，强化学习另计，并没有一个评判器在普通监督阶段决定要不要换输出媒介。 原话（`01:00:08`）：*“you're always generating uh text”*。

- **`[01:00:40–01:02:53]`（镜 70 · Audience Q&A: is training harder on the systems side?）**：加载视频本身就会成为负担，数据准备应与实际计算重叠。学生补充视频词元更多，梁把问题转到混合权重：长样本可降权，文本语料本身也很大，不能仅由一个视频的长度推算全库占比。 原话（`01:01:49`）：*“your data loading is happening async”*。

- **`[01:02:56–01:03:56]`（镜 71 · Audience Q&A: align to what, and until when?）**：接头有意义，因为另一侧已经有会读语言的预训练模型。这里给定预算 67B 词元；跑到这个预算，并没有自适应的完美对齐阈值。 原话（`01:03:50`）：*“pick a token budget 67 billion”*。

- **`[01:04:00–01:07:16]`（镜 72 · Audience Q&A: million or billion?）**：梁回看 OneVision 表格：语言骨干约 72B，投影层是 72M，ViT 通常小于十亿。他的解释是很多知识、推理仍在语言端，不是说 ViT 的注意力只能看本地。最后指出晚期千问公开的数据混合细节有限，想查数据可看 LLaVA 或 AI2 的 Molmo。 原话（`01:05:45`）：*“this is 72 million okay”*。

---

## Act 7 · 看懂和画出，需要留下什么 · A Vocabulary That Can Draw

- **`[01:07:19–01:09:18]`（镜 73–74 · Let an answer contain birds, not just bird names）**：此前的 VLM 只能出文字，可以外挂扩散头；梁偏爱细看 Meta Chameleon 的另一条路：若图文都变成离散符号，就既能读图，也能在同一回复里把字、鸟图、字、图依次写出来。 原话（`01:08:54`）：*“I'm bored can you show me some birds”*。

- **`[01:09:22–01:10:44]`（镜 75–76 · Round in a learned space）**：梁从 2017 年的 VQ-VAE 搭桥：连续网格向量找到最近码本向量，交出索引；解码、重建并用误差训练。最近邻不可微，还需其他项，原讲就停在这里，未另作梯度推导。 原话（`01:09:56`）：*“rounded to the nearest code.”*。

- **`[01:10:46–01:12:01]`（镜 77–78 · Many positions, one shared alphabet）**：512×512 图像变成 1,024 个视觉词元，每个从 8,192 项中选；再训练新 BPE 词表。主 Transformer 只做下一个符号预测。先用大规模无监督的纯文、图文与交错数据，再混入高质量数据。 原话（`01:11:35`）：*“there's just a language model now.”*。

- **`[01:12:05–01:13:12]`（镜 79–81 · Predicting a shade of blue）**：图像与文字虽共一套接口，条件熵却不同。镜 79 把梁比较下一个词和下一块蓝色的想法留作设问；讲者随即说到范数增长与训练失稳、QK norm 和 z-loss。图中的 logit 平移来自论文对漂移的解释。 原话（`01:12:46`）：*“what shade of blue this exact token is going to be.”*。

- **`[01:13:17–01:14:40]`（镜 82 · Can the decoder read fine print?）**：梁没有展开成绩表，转而问离散化究竟丢了什么。小字在量化时失真，随后就难以读回；扩散模型提供另一种可行的图像生成端，减少凡事都先做成离散词元的动机。 原话（`01:13:48`）：*“very small print you're not going to be able to read it anymore.”*。

- **`[01:14:43–01:16:17]`（镜 83 · A guess about closed systems）**：Gemini、GPT 表现出的多模态能力不能反推出其内部实现。连续编码、Transformer、扩散生成是讲者的猜想。他回扣 CLIP 的分类消融：识别允许保留粗语义，OCR 和出图却可能需要精确到很小的高频细节。 原话（`01:15:27`）：*“that's you know my speculation.”*。

- **`[01:16:20–01:17:32]`（镜 84 · Weight what the medium contributes）**：视频重复帧多，不能只凭词元数就让视频压过文字。梁再提 CLIP 一类连续编码器与扩散的分工，明确没在本讲细讲扩散；不设多模态作业，以邀请大家动手训练收尾。 原话（`01:17:28`）：*“I encourage you to play around with um you know training some of these models.”*。
