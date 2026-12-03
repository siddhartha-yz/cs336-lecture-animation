# L11 课堂原录索引 · 小模型选的学习率，大模型还能用吗？从缩放定律到 Muon 与 μP

Stanford CS336 · Language Modeling from Scratch · Spring 2026。2026 年 5 月 4 日，Tatsunori Hashimoto 主讲 Lecture 11: *Scaling Laws*（进阶篇）。[Stanford Online 原视频](https://www.youtube.com/watch?v=vTfEyOyzV9E)，ID `vTfEyOyzV9E`。视频总时长 **01:17:04（4,624 秒）**，完整逐行英文底本 `local/transcripts/l11/cs336-l11-2026.en.txt` 共 **2,356 行**。首条文本 00:00:05，末条文本**起于** 01:16:55；`local/transcripts/l11/vTfEyOyzV9E.en.vtt` 给出的精确字幕边界为 **00:00:05.080–01:16:58.640**。最后 5.36 秒没有新的字幕。

以下时段均是原片位置，七幕按下一幕起点分界，与 44 分钟精编版的口播时钟分开。引文从所标原文行连续摘取，只把换行接为空格；引文前的时间是首个命中字幕行的起点。正文修正的模型名、计量单位和公式见 [事实核对表](sources.md)。

## Act 1 · 怎样让谷底不动 · Holding the Minimum Still [00:00:05–00:10:05]

**对应正片镜 1–12。**

- **[00:00:05–00:03:01] 为什么还要回到缩放**：隔着一堂推理课回到缩放：Hestness、Kaplan、Chinchilla 解决了什么，到了开放模型的真实规模还管不管用？桥本要比较两种控制学习率和批量的做法；初始化与优化器对规模都很敏感。
  原话 [00:01:24]（L40–L41）：“the classical, you know, scaling laws canon.”

- **[00:03:01–00:05:05] 两份值得对读的早期报告**：MiniCPM 和早期 DeepSeek LLM 都公开了足够的实验细节。前者面向 2024 年约 1B–2B 档的小模型；桥本提到今天同档已有更好的模型，看中这份报告是因为它把怎样选设置写了出来。
  原话 [00:03:25]（L106–L107）：“they take pretty different approaches”

- **[00:05:05–00:06:31] 想搬过去的是基础学习率**：μP 的目标是让最优基础学习率在尺度间近似稳定；实际动了嵌入输出、残差、矩阵初始化、逐组步长和输出头。不是把同一个步长原封不动交给所有矩阵。
  原话 [00:05:32]（L171–L173）：“I want to make sure that my optimal learning rate is the same as I scale up and down”

- **[00:06:31–00:07:26] 小模型也得省下搜索费**：代理梯与待发布模型之间仍差约五倍；希望从较小模型确定批量、学习率、词元与参数配比，而非把十几亿参数的目标模型训练几百次。
  原话 [00:06:54]（L213–L213）：“there's about a 5X gap”

- **[00:07:26–00:08:16] 看谷底的横坐标**：每条线代表一个规模。最低损失的绝对值不相等，但横向看，大多接近基础学习率 10⁻²；最小模型略有偏移。桥本把它视作 μP 的成功案例之一。
  原话 [00:07:48]（L242–L243）：“the minimal loss is basically right on 10 to the -2.”

- **[00:08:16–00:10:05] 竖读一次训练，横读一次比较**：固定批量的一列点是同一次训练读了越来越多词元；多个批量、多个模型的数据给出等条件的较优批量。改以目标损失为横轴，损失越低，需要的临界批量越大。
  原话 [00:09:24]（L291–L293）：“if your loss is lower on the left, your batch size should be bigger”

## Act 2 · 一条训练轨迹，多个终点 · One Run, Many Endpoints [00:10:05–00:22:34]

**对应正片镜 13–24。**

- **[00:10:05–00:11:14] 余弦必须预知终点**：四百万条序列的训练已经退火，八百万条的训练在同一位置本当还没退火。要测多个时限，分头重跑会重复支付前缀；这里的计量是序列，并非四百万、八百万个词元。
  原话 [00:10:33]（L328–L329）：“You need to know the terminal sort of total budget before you train”

- **[00:11:14–00:12:48] 梯形使检查点可以复用**：预热按固定步数，不按总时限比例；长平台后短衰减。课堂说衰减占约 10%–20%，末值可到峰值约 10%；复用的是最后一个稳定检查点，不是已衰减的终点。
  原话 [00:11:19]（L353–L353）：“it's basically a big trapezoid.”

- **[00:12:48–00:14:09] 未退火时落后，终点却能赶上**：训练中段 WSD 的损失看起来较高，衰减时才出现明显下降；终点可追平或有时超过余弦。桥本也提到有人觉得调好的余弦略好，这里比较的是质量与复跑代价。
  原话 [00:13:19]（L415–L415）：“until you hit the decay phase”

- **[00:14:09–00:15:57] MiniCPM 的配比结论有多稳**：沿数据量回滚分叉，再扫模型大小；方法一取下包络，方法三联合拟合。曲线尚算平滑，但指数、进而最优数据配比和 Chinchilla 不同。桥本对更高配比的解释保留意见。
  原话 [00:15:09]（L472–L473）：“they get pretty different exponents for their overall joint fit”

- **[00:15:57–00:19:33] DeepSeek 让最优点移动**：这是混合专家之前的稠密模型报告。小预算内联合扫描批量与步长，观察终点误差；换预算重复，得到非嵌入训练 FLOPs 上的近优点带。大规模的星号是实际采用的设置。批量上移，学习率下移，后者的散点不像一条干净的直线。
  原话 [00:18:44]（L578–L579）：“much higher batch sizes and much lower learning rates”

- **[00:19:33–00:20:12] 学生问：同样的 FLOPs，步长为何散开**：学生指着同一算力处纵向分布的点追问。桥本说可能与模型大小不同有关；此前还指出了网格的量化误差。报告对近优点的具体收集条件见事实表。
  原话 [00:19:33]（L603–L606）：“for the same number of training flops, there you get multiple data points with a large range of optimal learning rates.”

- **[00:20:12–00:22:34] 两段降速，等算力选规模**：DeepSeek 将稳定段接两次降速；桥本没有替它编造为何一定要两次的理由。等算力曲线的谷底复现了模型与数据的权衡；较小预算拟合的损失趋势，与最终两个真实模型的星号较接近。
  原话 [00:21:51]（L670–L671）：“The gray dots are their scaling law fits”

## Act 3 · 开放模型究竟在选什么 · What the Reports Actually Choose [00:22:34–00:30:29]

**对应正片镜 25–36。**

- **[00:22:34–00:23:32] 千问已经把调参写成常规操作**：Qwen2.5 用扫描实验拟合批量和学习率，也用于 MoE；Qwen3 沿用思路。桥本推测新报告变短，部分是基础程序已经广为人知。
  原话 [00:23:21]（L718–L719）：“We're just doing exactly the same thing”

- **[00:23:32–00:25:02] Kimi K2：稀疏度取到哪里**：转入 MoE。固定算力比较不同稀疏度的损失；越稀疏，在考察范围内越有利，但边际收益变小。桥本讲 Kimi 选择 48；原表指总路由专家数除以每次激活数。
  原话 [00:24:48]（L762–L763）：“we're going to use a sparsity of 48”

- **[00:25:02–00:25:39] 混元固定的是稀疏度**：Hunyuan-Large 不沿用 Kimi 的搜索轴：稀疏度既定，比较激活参数规模；报出每激活参数约 96 个训练词元。
  原话 [00:25:28]（L782–L783）：“96 data point per active parameter ratio.”

- **[00:25:39–00:26:49] Llama 3：从浮点运算到答对率**：先将训练算力映到基准中正确答案的归一化负对数似然，再把这个数映到下游正确率。后者的 S 形拟合有系统性偏离；它给出有用联系，尚不能确定唯一函数。
  原话 [00:26:34]（L814–L816）：“it is consistent with a sigmoidal scaling mapping from the loss to the accuracy”

- **[00:26:49–00:28:09] MiniMax-01：换的是注意力机制**：在 Lightning、全 softmax 与两者混合的架构间比较损失和最优规模。三组趋势总体接近，没有出现某种机制越放大越吃亏的明显迹象；据此支持实际部署中的混合架构。
  原话 [00:27:50]（L851–L852）：“hybrid and lightning and soft max are all comparable for the most part”

- **[00:28:09–00:29:26] 报告写短了，哪些决定仍值得测**：桥本回看两种主配方：直接拟合敏感参数，或者先让它稳定。近期报告仍会为稀疏度、架构或等算力分配给出新证据；基础扫描不再总占大篇幅。
  原话 [00:28:52]（L883–L883）：“the core scaling machinery”

- **[00:29:26–00:30:29] 学生问：后训练会不会改变预训练选择**：学生追问标准化后训练的影响。桥本说还没有好的整合定律：后续训练确实可能改变预训练应该做什么，数据覆盖与多样性只是一个早期研究方向。
  原话 [00:29:45]（L907–L908）：“I think that's still a big open question.”

## Act 4 · 把学习率和批量放在同一张图上 · Mapping the Loss Basin [00:30:29–00:41:39]

**对应正片镜 37–48。**

- **[00:30:29–00:33:22] 分歧先于指数**：先走 DeepSeek 的经验路线。StepFun 用大量训练铺开网格；Kaplan 按终点损失定临界批量，DeepSeek 按算力，StepFun 更看重数据量。各家甚至没给公式相同的输入。
  原话 [00:32:52]（L999–L1000）：“they don't even have the same inputs”

- **[00:33:22–00:35:20] 网格上的点是真正跑出来的模型**：多尺度、多数据量联合扫描；在约 1B 参数、100B 词元的固定切片上，沿学习率或批量的切线在谷底附近平滑、近似凸。这里说的是超参数地形，不是网络关于权重的损失凸。
  原话 [00:34:50]（L1058–L1059）：“Each slice is kind of nice and convex”

- **[00:35:20–00:36:48] 批量对数据量，步长看两个方向**：双对数图上不同模型的批量点大致合流；学习率随模型增大而减小，固定模型增大数据量时反而上升。桥本对后一个趋势的可迁移性尤其谨慎。
  原话 [00:36:19]（L1104–L1106）：“larger amounts of data have higher optimal learning rate”

- **[00:36:48–00:38:08] 实用起点、MoE 与换语料**：问大家明天开训会不会先试 10⁻³ 或 10⁻⁴。对齐激活规模时，MoE 上预测的星与实测的叉大致相近；换数据后两类最优值都有移动。
  原话 [00:37:38]（L1143–L1145）：“as long as you're you're roughly controlling for for active, uh, parameters.”

- **[00:38:08–00:39:55] 联合增长的方向**：批量近似随数据量的平方根增长。Chinchilla 式路径会同时增大 N 和 D，因而可能得到总算力越大、步长越小的合成趋势，与单独增加 D 的结论不冲突。
  原话 [00:38:46]（L1179–L1180）：“N and D are sort of both driven by compute”

- **[00:39:55–00:41:39] 学生问：用现成定律还是自己扫**：在相近算力区间，桥本宁用拟合而不靠猜；若要花大钱训练，强权重衰减等细小差异值得重测。能否迁移仍取决于实验条件相似到什么程度。
  原话 [00:40:15]（L1226–L1228）：“should we just take the scaling law and run them, or like should we just do our own grid search?”

## Act 5 · Muon 的胜负要在哪个尺度判 · An Optimizer Changes Scale [00:41:39–00:54:45]

**对应正片镜 49–60。**

- **[00:41:39–00:43:32] 速训榜带来了什么疑问**：nanoGPT 速训启发作业一；Muon 在小模型、短时间和实耗时间指标上有明显收益。桥本记得目标是三点几，并没有报出精确小数。真正的问题是能否放大。
  原话 [00:42:52]（L1307–L1308）：“Well, is this thing actually good at scale?”

- **[00:43:32–00:44:58] 调参不公平，领先就可能消失**：Wen、Hall、Ma、Liang 的优化器对照：仅改 AdamW 学习率就大幅改变比较；Lion 的最优衰减也不等于 AdamW 的。相同超参数不保证同样公平。
  原话 [00:44:20]（L1352–L1353）：“Wow, actually all my gains went away.”

- **[00:44:58–00:47:23] 两条规模轴不能混成一条**：固定词元参数比放大算力，Muon 相对调好基线的收益收窄；另固定模型而扫配比，检验数据多寡是否改变排序。在这次实验里大体未变，别的算法未必如此。
  原话 [00:47:16]（L1443–L1445）：“You always want to be vigilant about both of these scaling factors.”

- **[00:47:23–00:49:21] Marin 把失败的运行也公之于众**：Will Held 展示谨慎型 AdamC 加平方根规则的训练：拟合区整齐，留出点先稍差、再更差、最终发散。后来既换了优化器又改参数化，不能孤立地把修复归给其中一项。
  原话 [00:48:09]（L1471–L1471）：“publishing their failed runs.”

- **[00:49:21–00:52:52] Muon 操作的是动量矩阵**：保留标准动量计算，区别矩阵与向量。理想操作将非零奇异值归一，保留左右奇异方向；工程用只需矩阵乘的有限次 Newton–Schulz 近似。向量参数可沿用 AdamW。
  原话 [00:51:20]（L1571–L1572）：“instead of directly applying it to my parameters in line six”

- **[00:52:52–00:54:45] 可用和战胜基线，是两种结果**：从小规模获胜、放大收益减弱，再到 Kimi K2 带稳定化改动训成；后者没有最终规模的等条件 Adam 对照。桥本强调小实验作为想法来源仍然有价值。
  原话 [00:54:05]（L1657–L1658）：“it is certainly a valid and workable solution.”

## Act 6 · 把宽度拿掉，哪些量应当不变 · What Width Should Leave Alone [00:54:45–01:05:18]

**对应正片镜 61–72。**

- **[00:54:45–00:55:30] 学生问：显式奇异值分解在 GPU 上快吗**：桥本复述问题并回答，不快；实际执行的是只用矩阵乘法的有限次近似。矩阵结构、正交化目标、系统实现是三层不同的贡献。
  原话 [00:55:05]（L1687–L1688）：“SVD is not fast on GPUs, but they're not doing SVD.”

- **[00:55:30–00:56:15] 学生问：Muon 与 AdamW 共用设置吗**：答案是不共用；讲者先说逐层学习率，又当场改为逐层优化器。学生指出每套方法还要再单独调参，桥本说自己并不想做这份工作。
  原话 [00:55:59]（L1717–L1718）：“Like every layer should have its own optimizer”

- **[00:56:15–00:57:22] 学生追问超参数的相互作用**：学习率和批量以外的设置当然也会交互；所有轴同时网格搜索，代价随维数呈指数增长。实际先扫敏感参数，随后对权重衰减做单变量局部检查。
  原话 [00:56:42]（L1742–L1743）：“these things interact with a whole bunch of other hyper parameters”

- **[00:57:22–00:59:56] μP 与 Cerebras-GPT 的预测误差**：只放大宽度时，想转移的是基础学习率。Cerebras-GPT 标准全系列约 0.1B–13B；另有 μP 子系列，损失相对其缩放预测的起伏较小。桥本由实证转向解释。
  原话 [00:59:18]（L1818–L1819）：“their scaling law fits are generally more stable.”

- **[00:59:56–01:02:14] 两条不变量与特征学习**：桥本援引 Greg Yang 的 Tensor Programs 系列，转用 Yang、Simon、Bernstein 的谱视角。宽度增大时，初始化激活和一步后的特征改变量都应保持单位量级。NTK 极限可以让后者消失。
  原话 [01:00:54]（L1869–L1870）：“I'm going to assert two invariants”

- **[01:02:14–01:03:41] 从一个坐标换算整层范数**：典型分量 Θ(1)，整层欧氏长度 Θ(√n)。以下拿深层线性网络算量级：高斯矩阵的谱范数约为 σ(√扇入+√扇出)。任意输入的输出长度有范数上界；用上界估量级还需要条件。
  原话 [01:03:33]（L1951–L1951）：“This is always an upper bound”

- **[01:03:41–01:05:18] 代回初始化尺度**：从前层的 √扇入 出发，希望输出长为 √扇出，所需谱尺度就是两者之比。所选 σ 代回后得到这个比值；这一步只解决初始化，尚未约束第一次更新。
  原话 [01:04:59]（L1993–L1996）：“the size of my activations is roughly equal to the square root of the number of hidden units at that layer”

## Act 7 · 一步更新究竟走多远 · The Size of One Update [01:05:18–01:17:04]

**对应正片镜 73–84。**

- **[01:05:18–01:06:35] 单样本线性层的一步更新**：普通 SGD 的单层更新是输出梯度与输入激活的秩一外积。把新旧输出作差，先分成两组再展开成三项；保留同时改变权重与输入的交叉项。
  原话 [01:05:44]（L2013–L2013）：“it's going to be a rank one update”

- **[01:06:35–01:08:46] 约束更新的谱范数**：各项要和 √扇出 相容；归纳传入一项，更新沿旧输入一项，交叉一项只需上界。这里假设主导项不相消，是追踪数量级而非逐点证明。
  原话 [01:07:09]（L2055–L2056）：“if that's true and there's no cancellations”

- **[01:08:46–01:10:33] 不平凡的损失进展是附加假设**：把一步损失变化按宽度计为单位量级；用一阶内积、同向或反向的秩一矩阵范数，解出梯度尺度与所需步长。SGD 为扇出/扇入，Adam 的 1/扇入另行给出。
  原话 [01:08:54]（L2110–L2110）：“least palatable of the assumptions”

- **[01:10:33–01:12:35] 标准参数化与谱配方究竟差在哪里**：回到初始化标准差与逐层步长。收窄层多一个小于一的因子；Adam 中扇入越大的层步长越小。桥本强调从极限不变量倒推设计的思路。
  原话 [01:11:34]（L2189–L2190）：“layers that have big fan ins for Adam get smaller learning rates.”

- **[01:12:35–01:14:23] Lingle 的受控迁移实验**：基线和投影偏置变体里，不同宽度的最佳基础学习率都落在同一列。继而逐个加入门控激活、初始化变体和归一化等具体部件，而不是把效果统统归给宽度。
  原话 [01:13:50]（L2261–L2262）：“Projection biases for attention, both of those transfer very nicely.”

- **[01:14:23–01:15:11] 增益、Lion 与较强解耦衰减**：可学习 RMSNorm 增益会打破这项迁移，而去掉增益在这组模型里代价有限；Lion 也可错位。较强的解耦权重衰减是桥本特别担心的一项。
  原话 [01:15:00]（L2295–L2296）：“if you do large decoupled weight decay”

- **[01:15:11–01:15:53] 两条路线都留下**：标准参数化的最优点可随宽度大幅漂移；μP 能使很多设置更稳，但仍有反例。直接拟合漂移也是一条有希望的路。
  原话 [01:15:45]（L2319–L2321）：“There's also a lot of promise in just fitting scaling laws as well.”

- **[01:15:53–01:17:04] 真实收场：没有银弹，课后答问**：架构、优化器和超参数都用得上缩放实验；画线容易，判断它能外推多远仍要靠经验。桥本说还没有银弹，打趣也许明年才有一节说问题已解决，随后道谢并表示课后可以继续问。末条之后不续写下一讲预告。
  原话 [01:16:53]（L2355–L2356）：“Great. Thanks a lot. I can take questions afterwards.”
