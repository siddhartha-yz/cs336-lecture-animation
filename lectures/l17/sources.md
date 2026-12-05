# 资料来源与事实核对 · L17（看懂一张图，为什么还画不出它？从 CLIP 到 Chameleon）

## 原录定次序，代码分年份

- **哪一堂课**：Percy Liang，[Stanford CS336 Spring 2026 · Lecture 17](https://www.youtube.com/watch?v=26FtD08ZpOU)，[当季课表](https://cs336.stanford.edu/)列为 **5 月 27 日，Alignment – multimodality**。原话、设问和场内改口以 `local/transcripts/l17/cs336-l17-2026.en.txt` 为准：**1,612 行，00:00:05–01:17:32**；同目录原 WebVTT 为 `local/transcripts/l17/26FtD08ZpOU.en.vtt`。[transcript.md](transcript.md) 把每段落到录制秒码及镜号。
- **本地同名文件不是这堂课**：`local/transcripts/l17/lecture_17.py` 的 562 行与[官方 spring2025 版本](https://github.com/stanford-cs336/lectures/blob/spring2025/lecture_17.py)逐字相同。[本地 L17–L23](https://github.com/stanford-cs336/lectures/blob/spring2025/lecture_17.py#L17-L23) 明写 “deep dive into the mechanics of policy gradient”；[本地 L128–L141](https://github.com/stanford-cs336/lectures/blob/spring2025/lecture_17.py#L128-L141) 是 GRPO 演练，[本地 L144–L164](https://github.com/stanford-cs336/lectures/blob/spring2025/lecture_17.py#L144-L164) 是排序奖励，[本地 L538–L555](https://github.com/stanford-cs336/lectures/blob/spring2025/lecture_17.py#L538-L555) 比较不同奖励基线。这份文件没有 CLIP、SigLIP 或 Chameleon 的数值；它与原片开头“原计划讲强化学习”的叙述吻合，但不能为多模态事实作证。
- **以下技术行号的唯一版本**：[授课当天的官方 `lecture_17.py`，固定提交 401aef1](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py)，共 **302 行**，行号从 1 起，空行计入。入口依次调用 CLIP、SigLIP、LLaVA、OneVision、三代 Qwen 与 Chameleon [当季 L26–L38](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L26-L38)。下表的“当季”均指这份文件；只在一手论文或现场问答出现的细目分别标明。例：当季 L220 同时见到 224、2×2 和 66，但补出那两个边界标记要读 Qwen2-VL §2.1。原片秒码不是 44 分钟精编版的帧钟。

## 分类文献：每篇用来核什么

**从词元到全图语义**

- Alec Radford et al.（2021，ICML），[Learning Transferable Visual Models From Natural Language Supervision，arXiv:2103.00020](https://arxiv.org/abs/2103.00020)。[当季 L48–L61](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L48-L61)、[当季 L80–L95](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L80-L95)；原文 Fig. 2 是处理图像数对零样本准确率，Fig. 3 是行/列交叉熵伪代码。预处理见[官方 CLIP 实现](https://github.com/openai/CLIP/blob/main/clip/clip.py#L79-L86)，分支读出见[模型实现](https://github.com/openai/CLIP/blob/main/clip/model.py)。
- Alexey Dosovitskiy et al.（2020 预印本，ICLR 2021），[An Image is Worth 16x16 Words，arXiv:2010.11929](https://arxiv.org/abs/2010.11929)，[当季 L74–L78](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L74-L78)，另见原论文 Table 8 的位置消融。Kaiming He et al.（2015 预印本，CVPR 2016），[Deep Residual Learning for Image Recognition，arXiv:1512.03385](https://arxiv.org/abs/1512.03385)；Olga Russakovsky et al.（2014 预印本，IJCV 2015），[ImageNet Large Scale Visual Recognition Challenge，arXiv:1409.0575](https://arxiv.org/abs/1409.0575)。后两篇识别[当季 L84–L85](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L84-L85) 中的基线与任务。
- Mehdi Cherti et al.（2022 预印本，CVPR 2023），[Reproducible Scaling Laws for Contrastive Language-Image Learning，arXiv:2212.07143](https://arxiv.org/abs/2212.07143)，是[当季 L63–L69](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L63-L69) 所链的 OpenCLIP 工作。数据论文另为 Christoph Schuhmann et al.（NeurIPS 2022 Datasets and Benchmarks），[LAION-5B，arXiv:2210.08402](https://arxiv.org/abs/2210.08402)。听众问到的无文本对照是 Ting Chen et al.（ICML 2020），[SimCLR，arXiv:2002.05709](https://arxiv.org/abs/2002.05709)，仅由原录点名，并非当季 Python 中的链接。

**SigLIP：改变一格损失，改变整批通信**

- Xiaohua Zhai, Basil Mustafa, Alexander Kolesnikov & Lucas Beyer（ICCV 2023），[Sigmoid Loss for Language Image Pre-Training，arXiv:2303.15343](https://arxiv.org/abs/2303.15343)。[当季 L98–L104](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L98-L104)、[当季 L113–L121](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L113-L121)。核 Algorithm 1（符号与偏置）、Fig. 1（分块）、Fig. 2（批量）和 Table 1（硬件/时间）；不要把小型配方的 TPU 比较认作 OpenAI 原始 ViT-L/14 的训练日志。
- Xi Chen et al.（2022 预印本，ICLR 2023），[PaLI: A Jointly-Scaled Multilingual Language-Image Model，arXiv:2209.06794](https://arxiv.org/abs/2209.06794)。[当季 L106–L111](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L106-L111) 所链的 WebLI 数据出处；论文 §3.2 / 附录区分网页 alt-text、图内 OCR 和筛选后的配对。
 
**LLaVA：谁出题，谁看图**

- Haotian Liu, Chunyuan Li, Qingyang Wu & Yong Jae Lee（NeurIPS 2023），[Visual Instruction Tuning，arXiv:2304.08485](https://arxiv.org/abs/2304.08485)。[当季 L124–L145](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L124-L145)；论文 Table 1 的黑车装行李样本以归一化角点给出 person (0.681, 0.242, 0.774, 0.694) 和 backpack (0.384, 0.696, 0.485, 0.914)。§3 列三类合成指令，§4.1 Eq. 1 给出投影 W，结果部分有车上熨衣的对话。语言底座见 [LMSYS，Vicuna，2023](https://lmsys.org/blog/2023-03-30-vicuna/)。图片和人工标注来自 Tsung-Yi Lin et al.（ECCV 2014），[Microsoft COCO，arXiv:1405.0312](https://arxiv.org/abs/1405.0312)。
- [当季 L137–L140](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L137-L140) 提到两种更复杂的接法：Jean-Baptiste Alayrac et al.（NeurIPS 2022），[Flamingo，arXiv:2204.14198](https://arxiv.org/abs/2204.14198)；Junnan Li et al.（ICML 2023），[BLIP-2，arXiv:2301.12597](https://arxiv.org/abs/2301.12597) 的 Q-Former。它们是接头的对照，原 LLaVA 没有把这两种接头串进 W。
- Haotian Liu et al.（2023 预印本，CVPR 2024），[Improved Baselines with Visual Instruction Tuning，arXiv:2310.03744](https://arxiv.org/abs/2310.03744)，对应[当季 L158–L164](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L158-L164) 链到的 LLaVA-1.5 论文及其中的高分辨率分块探索。Bo Li et al.（2024），[LLaVA-OneVision: Easy Visual Task Transfer，arXiv:2408.03326](https://arxiv.org/abs/2408.03326)，[当季 L148–L156](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L148-L156)、[当季 L165–L192](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L165-L192)。[原文](https://arxiv.org/html/2408.03326v1) Table 1 与 App. 对预算和可训练参数给实数；§7 的 S1 / S2 / S8 分别对应图表、界面和圈选球员。

**Qwen：长度、位置、深度是三种不同的量**

- Jinze Bai et al.（2023），[Qwen-VL: A Versatile Vision-Language Model for Understanding, Localization, Text Reading, and Beyond，arXiv:2308.12966](https://arxiv.org/abs/2308.12966)。[当季 L195–L211](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L195-L211)。论文 §2–3 认定视觉骨干为 OpenCLIP **ViT-bigG**，并给出采样前后的规模、可训练模块和三种边界标记。
- Peng Wang et al.（2024），[Qwen2-VL，arXiv:2409.12191](https://arxiv.org/abs/2409.12191)，[当季 L214–L233](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L214-L233)。[§2.1–2.2](https://arxiv.org/html/2409.12191v2) 阐明 224×224 的算式、视频上限与时间/高度/宽度三轴。视觉初值来自 Alex Fang et al.（2023 预印本），[Data Filtering Networks，arXiv:2309.17425](https://arxiv.org/abs/2309.17425)，由[当季 L223–L230](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L223-L230) 明确链接；旋转相对位置的背景为 Jianlin Su et al.（2021 预印本），[RoFormer，arXiv:2104.09864](https://arxiv.org/abs/2104.09864)。
- Shuai Bai et al.（2025），[Qwen3-VL Technical Report，arXiv:2511.21631](https://arxiv.org/abs/2511.21631)，[当季 L236–L259](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L236-L259)。[报告 §2–3](https://arxiv.org/html/2511.21631v2) 区分交错频带、帧组前的时间字符串、跨层合并器和 S0–S3 预算；[PDF Table 2](https://arxiv.org/pdf/2511.21631) 是视觉任务的分项比较表。
- Michael Tschannen et al.（2025），[SigLIP 2，arXiv:2502.14786](https://arxiv.org/abs/2502.14786)，[当季 L244–L249](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L244-L249)。Lingchen Meng et al.（2024），[DeepStack: Deeply Stacking Visual Tokens is Surprisingly Simple and Effective for LMMs，arXiv:2406.04334](https://arxiv.org/abs/2406.04334)，[当季 L251–L252](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L251-L252)；名字是 DeepStack，不能由此推断作者来自 DeepSeek。Qwen 借鉴的是分层送入视觉信号的思路，自己的版本使用中间 ViT 层。
- Matt Deitke et al.（2024），[Molmo and PixMo: Open Weights and Open Data for State-of-the-Art Vision-Language Models，arXiv:2409.17146](https://arxiv.org/abs/2409.17146)。补正 **01:06:41** 当场提到的 AI2 工作；[当季 L261–L265](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L261-L265) 讲 Qwen 的数据披露程度，未给 Molmo 链接。

**Chameleon：离散码能否兼顾读取和生成**

- Chameleon Team（2024），[Chameleon: Mixed-Modal Early-Fusion Foundation Models，arXiv:2405.09818](https://arxiv.org/abs/2405.09818)，[当季 L268–L289](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L268-L289)、[当季 L291–L298](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L291-L298)。[原文 §2.1–2.3](https://arxiv.org/html/2405.09818v1) 区分图像编码长度、码本、联合词表、训练混合和 logit 漂移；鸟图与文字交错是生成示例，而非外部检索。
- Oran Gafni et al.（ECCV 2022），[Make-A-Scene: Scene-Based Text-to-Image Generation with Human Priors，arXiv:2203.13131](https://arxiv.org/abs/2203.13131)，是[当季 L279–L284](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L279-L284) 的视觉编码器渊源。Aaron van den Oord, Oriol Vinyals & Koray Kavukcuoglu（NeurIPS 2017），[Neural Discrete Representation Learning，arXiv:1711.00937](https://arxiv.org/abs/1711.00937)，同段的 VQ-VAE，Eq. 1–2 给最近码的选择与查表，不是 Chameleon 那篇的作者或年份。

## 逐幕关键数值、代码行号与术语勘误核对表

同一行内先给实际采用的值，再标明原录、代码和原论文不一致之处。正文用的几何等式是由该行原值算出；影片的视觉制作参数另见 [storyboard.md](storyboard.md)。

### Act 1 · Transformer 怎样读进一张图

| 镜号 | 原录区间 | 数值、机制与字幕辨字 | 当季代码定位 |
|---|---|---|---|
| 1–2 | `00:00:05–00:01:53` | 原计划 RL → 临时定为多模态；全模态要同时支持任意组合输入与输出。声音转图只是愿景中的一个例子，视频没有展开音频编码器。 | [当季 L5–L13](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L5-L13) |
| 3–4 | `00:02:18–00:04:15` | 词元可以离散或连续；单个像素通常不是语义单位。提问一是如何读入，二是如何生成，本讲以一为主。ASR `BP tokenizer`（00:03:25、00:03:49）→ **BPE**；`non-ext`（00:03:42）→ **non-text**。 | [当季 L15–L24](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L15-L24) |
| 5–8 | `00:04:19–00:08:09` | `GPD3`（00:04:49）→ GPT-3；`imageet`（00:05:06）→ ImageNet；`stop product`（00:07:45）→ dot product。课堂约 32,000，代码举例 **N=32,768 对**。令 Sᵢⱼ=exp(t)·cos(Iᵢ,Tⱼ)，目标 yᵢ=i；L=(CE行+CE列)/2，每个 CE 在 N 个样本上取均值，共 2N 个选择问题。t 是可学的对数尺度，不是把概率再乘温度。 | [当季 L48–L61](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L48-L61) |
| 9 | `00:08:17–00:09:33` | CLIP：约 **50 万条查询、每条最多 2 万对、最终 4 亿对**。2 万是原论文 §2.2 的上限，不能相乘当实得数。OpenCLIP 用独立公开数据复现；`lion 5B`（00:09:10）→ **LAION-5B**，5B 是数据集名及课堂量级，不是 CLIP 私有语料的开放版。 | [当季 L63–L69](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L63-L69) |
| 10 | `00:09:37–00:10:49` | 评估时先双三次等比缩放短边，再居中裁成 **336×336**；原录也讲到 **224×224**。别把这个推理预处理写成所有训练步都用中心裁剪。 | [当季 L69–L72](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L69-L72) |
| 11–12 | `00:11:05–00:12:32` | `sim clear`（00:11:46）→ **SimCLR**；学生问只用图像可不可以，梁借裁剪、旋转的直觉解释不同犬种及语义对齐，不把旋转列成 SimCLR 的固定默认配方。这段问答只见原录；所列代码行是配文带来语义的对应结论。 | [当季 L92–L95](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L92-L95) |

### Act 2 · 一只狗，能配几句话

| 镜号 | 原录区间 | 数值、机制与字幕辨字 | 当季代码定位 |
|---|---|---|---|
| 13–14 | `00:12:36–00:13:38` | `resnats`（00:12:44）→ ResNets。ViT 论文题名为 16×16；本镜的 CLIP ViT-L/14 是 **14×14 像素/块，RGB 三通道，14×14×3=588 个标量/块**。先投影再加位置；588 不等于最终隐藏宽度。 | [当季 L74–L78](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L74-L78) |
| 15 | `00:13:41–00:14:37` | 整幅图应有一个对比读出。注意力池化用全局平均特征作 Q、各位置作 K/V；原论文 §2.3 / 官方 model.py 的 AttentionPool2d 在 **ResNet** 分支，ViT 取 **class token**。当季笔记把两种编码器与 pooling 连写，不能由同段排版推断二者用了同一读出。 | [当季 L74–L82](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L74-L82) |
| 16 | `00:14:42–00:16:17` | `14x4`（00:14:59）→ **14×14**。ViT-L/14@336px：24 层（CLIP 附录模型规格），336/14=24，每边 24 个位置、共 **576 个图块**，另有分类词元。先在较低分辨率训练，最后额外一个 epoch 用 336。学生问一维/二维位置：可参 ViT App. D.4、Table 8；原录是梁对分类场景的回忆。 | [当季 L74–L78](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L74-L78) |
| 17–18 | `00:16:24–00:18:34` | 文本用 GPT-2 风格、起止标记，**顶层 EOS** 作句表示；笔记中的 **63M、12 层**是基础文本配置，CLIP 也按模型规模调整宽度。`zero shop`（00:18:29）→ zero-shot。梁和代码说超过在约 120 万图上训练的 ResNet-50，原论文摘要及 Fig. 13 写 **相当**（76.2%）；配音取后者。 | [当季 L80–L85](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L80-L85) |
| 19–20 | `00:18:40–00:20:09` | 同批另一张狗照片会构成假负例；配文也可能根本不说狗。对角/非对角是**收集时的配对关系**，不是语义真值表。苹果、猫来自现场回答；代码仅定义配对和噪声语义。 | [当季 L56–L61](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L56-L61)；[当季 L92–L95](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L92-L95) |
| 21–23 | `00:20:13–00:22:34` | Fig. 2 横轴已处理的图像数，纵轴 ImageNet 零样本准确率；三条曲线是 Transformer LM、词袋预测、词袋对比，不是三个 ViT 尺寸。N=1 时 softmax=eˢ/eˢ=1、交叉熵为零，无区分信号；多设备分担整批时同一分母涉及远端分数。`paralyze`（00:22:29）在这里指并行。 | [当季 L87–L95](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L87-L95) |
| 24 | `00:22:37–00:24:00` | `cichlip`（00:22:43）→ **SigLIP**。zᵢⱼ=+1（对角）或 −1（其余），单项损失 −log σ(zᵢⱼ·sᵢⱼ)，s 含学习的缩放和偏置；原文 Algorithm 1 的偏置按其代码记号与温度配合。此处不需对整行/整列取 softmax。 | [当季 L98–L104](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L98-L104) |

### Act 3 · 把图文配对接到会说话的模型上

| 镜号 | 原录区间 | 数值、机制与字幕辨字 | 当季代码定位 |
|---|---|---|---|
| 25–26 | `00:24:03–00:25:23` | 现场问采样：N 项正、N(N−1) 项负，无须另找难负例才能定义损失。`web li`（00:25:06）→ **WebLI**。笔记概括数十亿量级、100 种语言、取最高 10%；PaLI 报告原始约 100 亿张图、120 亿条 alt-text、**109 种语言**，原始图文对最高一成约 **10 亿对**。另有图内 OCR，对应不同来源。 | [当季 L101–L111](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L101-L111) |
| 27 | `00:25:27–00:26:26` | 对照是 SigLIP 论文引述的 CLIP 训练约 **10 天×256 TPUv3 cores**，SigLIP **5 天×32 TPUv4 chips**；不是初代 OpenAI CLIP 的原始硬件。设备代际和计数单位不同，不能直接换成纯算法加速比。梁关于 v4 比 v3 慢的即席猜测（00:26:06 附近）不作硬件规格。 | [当季 L113–L116](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L113-L116) |
| 28–29 | `00:26:29–00:27:33` | 同一设备保留一组图，先处理同地文字，再以轮传依次接收另一组（原录卡一收到 **T₅…T₈、T₉…T₁₂**）。覆盖正项与全部跨设备负项；省同时驻留的整个相似度表，不代表完全没有通信。Fig. 1 + §3.3。 | [当季 L113–L116](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L113-L116) |
| 30–31 | `00:27:37–00:29:37` | 论文 Fig. 2：小批量（课堂取 **<16K**）sigmoid 优势明显；**32K** 在该设定已足够，扩展试验达 **约 1M**。单个配对损失不换分母；若负样本比例随批量改变，总目标加权仍会变。随后讲者把问题从检索配对转成图文输入生成回答。 | [当季 L118–L125](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L118-L125) |
| 32–33 | `00:29:40–00:31:59` | `Lava and Quen`（00:29:07）→ **LLaVA / Qwen**；`Vunia`（00:30:25）→ **Vicuna**；`GPD4`（00:31:29）→ GPT-4。COCO 配文与目标框作为教师的文字输入，不把图片传给文字教师。原文 §3：**58K 对话 + 23K 详细描述 + 77K 复杂推理 = 158K** 指令样本。 | [当季 L124–L135](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L124-L135) |
| 34–36 | `00:32:01–00:35:21` | 第二处 `14x4`（00:32:18）仍是 **14×14**。LLaVA 用网格特征 Z，经共享线性 W 得视觉序列 H=WZ（原文 Eq. 1），不把整图对比向量误作一个输入词。阶段 1 仅 W；阶段 2 固定视觉端、更新 W 与 Vicuna。汽车后部熨衣的问答见原论文，问题正常与否不决定物体位置。 | [当季 L137–L145](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L137-L145) |

### Act 4 · 看清纸上的小字，跟住视频里的人

| 镜号 | 原录区间 | 数值、机制与字幕辨字 | 当季代码定位 |
|---|---|---|---|
| 37–38 | `00:35:25–00:37:06` | 2023 LLaVA → 2024 **LLaVA-OneVision**，中间有 1.5、NeXT。`Lava 1 vision`（00:35:30–00:35:33）指 OneVision。SigLIP 网格特征、**Qwen2-72B**（非唯一规模）、**两层 MLP**；不在适配器里再做图文检索。 | [当季 L148–L156](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L148-L156) |
| 39–41 | `00:37:08–00:39:32` | `336 x36`（00:37:32）→ 讲者用于说明旧式裁图的 **336×336**。AnyRes 把全图缩略视图和 a×b 个局部视图各编码，再拼接，超预算时在**特征格**上做双线性插值。不要把课堂举的 336 当成 OneVision 的实际基础视窗 **384×384**；其 SigLIP 每个基础视图 729 个特征。 | [当季 L158–L170](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L158-L170) |
| 42–43 | `00:39:35–00:41:06` | 论文 §3、App. 的 AnyResMax-9：单图预算约 **729×(1+9)=7,290**，是基础视图加最多九份等价满分辨率格，不必理解为原图永不切超过九块。多图各用基础视图；视频最多 **32 帧**，每帧插值后 **196 个**，据此 32×196=6,272。论文附录同段末式误印 32×729；本片不将它当插值后总数。 | [当季 L165–L170](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L165-L170) |
| 44–45 | `00:41:12–00:43:24` | 高质量、任务导向的合成数据（表格问答、找不同）；有些从 GPT-4 蒸馏。[当季 L172–L179](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L172-L179) 只列原则并引用训练图。原论文 Table 1 阶段名 **1 / 1.5 / 2**：投影层 → 全模型知识学习 → 全模型指令学习，末段又分单图与 OneVision 混合训练。 | [当季 L172–L179](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L172-L179) |
| 46–48 | `00:43:30–00:45:58` | 跨任务证据各自独立：单图表/图 → 两图联合读数（S1，Table 6）；单图 OCR + 多图关系 → 手机截图操作说明（S2，Table 7）；单图圈选 → 视频圈选球员（S8，Table 14）。`guey agents`（00:44:24）→ **GUI agents**。这是能力组合的样例，不是所有未见任务的通过率。团队公开权重和数据。 | [当季 L181–L192](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L181-L192) |

### Act 5 · 一张图该占几个位置

| 镜号 | 原录区间 | 数值、机制与字幕辨字 | 当季代码定位 |
|---|---|---|---|
| 49–50 | `00:46:01–00:47:11` | `QuenVL`（00:46:12）→ **Qwen-VL**。笔记 L199 写 *ViT-bigC*，作者报告 §2 写 **OpenCLIP ViT-bigG/14**；一层交叉注意力、2D 位置、**256 个查询/输出位置**，并非 256 维。原课被 HTML 隐去的三种标记是 `<img>`、`<box>`、`<ref>`。 | [当季 L195–L201](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L195-L201) |
| 51–52 | `00:47:16–00:48:26` | 第一阶段网页数据清理后约 **1.4B 对**，不等于训练实际消费约 1.5B 样本。固定 LM，训视觉与接头；第二阶段 **224×224→448×448**，全参，多任务高质量数据；第三阶段指令微调冻结视觉、训 LM 与适配器。规模从代码内所引 stage1 图及原论文 §3 核。 | [当季 L203–L209](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L203-L209) |
| 53–54 | `00:48:29–00:50:06` | 画回蜘蛛侠/绿巨人外框是显示层使用文字坐标。`Quinn 2`（00:49:16）→ **Qwen2-VL**。这代 ViT **675M**；梁口称更大，但初代报告视觉端 **1.9B**，两代不能按口误画成递增。大图约 11,000、小公式约 8 tokens 是梁指图所说的两个例子，不是固定压缩率。 | [当季 L209–L221](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L209-L221) |
| 55–56 | `00:50:12–00:50:49` | `NRA`（00:50:16）→ **AnyRes**，是类比。Qwen2-VL 本身是原生动态分辨率，不逐张强制平铺 224 方块。就一张 224×224 图：224/14=16，16²=256；每 2×2 邻块并一，剩 8²=64；图像段首、段尾各加 1，**共 66**。不是每块 66 个内容词元。 | [当季 L217–L221](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L217-L221) |
| 57–59 | `00:50:49–00:52:12` | 视频 **2 fps** 为模型采样率，与成片 60 fps 无关；**16,384** 是单个训练视频的词元上限。M-RoPE 分配时间/高/宽三个坐标，各自控制相应通道旋转；静图时间不变，纯文字三个 ID 同步。相对位移作用于点积的旋转部分，内容项还在。 | [当季 L219–L226](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L219-L226) |
| 60 | `00:52:16–00:52:47` | 语言端初始化 Qwen2；视觉端是 **DFN 的 ViT**（前面 00:50:31 顺口说 OpenCLIP，属上一代）。三个阶段分别训视觉侧、全参数、指令跟随的语言侧；视频问答、数学、代码、函数调用为录中能力举例。 | [当季 L226–L233](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L226-L233) |

### Act 6 · 把时间写给模型看

| 镜号 | 原录区间 | 数值、机制与字幕辨字 | 当季代码定位 |
|---|---|---|---|
| 61 | `00:52:50–00:54:02` | `dense ande`（00:53:26）→ **dense / MoE**；最大 **235B-A22B** 是总计 235B、每词元激活 22B。上下文 **256K=262,144**。`cichlip 2`（00:53:51）→ **SigLIP 2**，是兼容基础架构，Qwen 还对动态分辨率继续训练。 | [当季 L236–L246](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L236-L246) |
| 62–64 | `00:54:02–00:56:43` | `interle them`（00:54:44）→ **interleave**：频率固定，分配给 (t,h,w) 的通道交错，三轴都分到快慢旋转。时间戳为帧组前的文字串（可含多个词元），原课用 0 秒、2 秒说明。平方根重加权是报告的事实；把 n 个等权受监督项之和除以 √n，是梁 00:56:30 起给的直觉解释，不等同于论文给出了完整实现。 | [当季 L244–L249](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L244-L249) |
| 65 | `00:56:45–00:57:50` | 在 00:57:04–00:57:09，讲者口头联想到 DeepSeek。原始 **DeepStack** 论文署名 Meng et al.；Qwen3-VL §2.2 取 **三层** ViT 的中间特征，经各自合并器加进 **前三层** LM 隐状态，不给序列平添三组视觉词元。 | [当季 L251–L252](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L251-L252) |
| 66–67 | `00:57:54–00:59:17` | 预训练四阶段，按 S0→S3 对齐 **窗口/训练预算**：8,192/67B（只训 merger），8,192/约1T、32,768/约1T、262,144/100B（后三段全参）。后训练为长 CoT 的 SFT、蒸馏、RL；按 PDF Table 2 同一 HallusionBench 行比较推理版本：Qwen3-VL-235B-A22B 66.7，Gemini 2.5 Pro 63.7*（转引），GPT-5 High 65.7，Opus 4.1 Thinking 60.4。加粗是推理配置内最高，非推理配置的最佳值另用下划线。`GPD5`（00:59:01）→ **GPT-5**；Opus 4.1 不要写成其他代际。 | [当季 L254–L259](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L254-L259) |
| 68–70 | `00:59:21–01:02:53` | 学生实际问视频还是文字输出；梁说这些 Qwen-VL 只出**文字**，除 RL 等阶段外训练目标由回答词元给定。另一个问题把视频 I/O 与权重分开：异步加载影响利用率，长样本的混合权重影响目标。Q&A 在 Python 中没有逐句文字，相关的是其输入模型定义及平方根重加权。 | [当季 L244–L249](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L244-L249)；[当季 L268–L272](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L268-L272) |
| 71–72 | `01:02:56–01:07:16` | 第一阶段固定预训练两端，**67B** 是给定预算，不是自适应停止阈值。梁翻的是另一套模型的表：OneVision Table 1 大型行是 **72.7B 语言骨干 / 72.0M 可训练 projector**，口头简称 72B / 72M（01:05:24、01:05:45），不属于 Qwen3 的参数表。`mobile paper`（01:06:41）→ **Molmo**。 | [当季 L254–L256](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L254-L256)；[当季 L153–L156](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L153-L156)；[当季 L177–L179](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L177-L179)；[当季 L261–L265](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L261-L265) |

### Act 7 · 看懂和画出，需要留下什么

| 镜号 | 原录区间 | 数值、机制与字幕辨字 | 当季代码定位 |
|---|---|---|---|
| 73–74 | `01:07:19–01:09:18` | Meta **Chameleon（2024）** 用离散图像码与文本混合预测；用户想看鸟，回复可以文字→图→文字→图。`command paper`（01:08:51）→ **Chameleon paper**。挂扩散头是讲者在 01:07:55 提到的另一路，不是 Chameleon 的解码器。 | [当季 L268–L277](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L268-L277) |
| 75–76 | `01:09:22–01:10:44` | `variation encoder`（01:09:40）、`VQEs`（01:10:30）、`VKU VAEs`（01:14:04）→ **VQ-VAE，vector quantized variational autoencoder**。每个 z 选 k=argminⱼ ‖z−eⱼ‖₂，存 k；查 eₖ 并解码重建。VQ-VAE Eq. 1–3 区分最近码、解码输入和损失；最近邻不可直接求通常梯度。 | [当季 L279–L285](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L279-L285) |
| 77 | `01:10:46–01:11:20` | `a,024 tokens`（01:10:53）→ **1,024**；口头约 8,000 项 → **8,192**。512×512 图像编码为 32×32 个位置，每位置只选一个码本条目。另训的 BPE 联合词表总计 **65,536**，其中包括这 8,192 个视觉码（Chameleon §2.1），不能把码本数当序列长度或整个词表。 | [当季 L279–L285](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L279-L285) |
| 78 | `01:11:24–01:12:01` | Chameleon 预训练时间 **80% / 20%**。前段可用数据为 **2.9T 纯文词元、1.5T 图文配对词元、400B 图文交错词元**（数据量而非每轮实耗）；后段配方 **一半沿用前段、一半高质量**，不是把整个训练的一半都换成指令数据。 | [当季 L285–L289](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L285-L289) |
| 79–81 | `01:12:05–01:13:12` | 同一表征接口下，模型预测具体色调通常比续写普通文字有更高的条件熵；混合训练观察到范数增长/失稳。softmax(z+c)=softmax(z) 说明公共偏移可漂移而概率不变。QK norm 在注意力内部约束查询/键尺度，z-loss 正则化输出端 log∑exp，不是给像素做归一化。 | [当季 L291–L298](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L291-L298) |
| 82–84 | `01:13:17–01:17:32` | 细字量化后重建困难；识别主体只需较粗语义，OCR 与生成对细节更挑剔。视频与文本权重需平衡。**01:15:27** 梁明确将闭源系统可能采用「连续编码器 + Transformer + 扩散生成」称为自己的推测；**01:17:23** 说明没有这部分作业。代码列的是课末讨论的候选方向，未披露任何厂商私有架构。 | [当季 L295–L298](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L295-L298)；[当季 L40–L45](https://github.com/stanford-cs336/lectures/blob/401aef185ab7a7ac7e322353318981289cdf59e8/lecture_17.py#L40-L45) |

## 素材与许可

- 原录像、字幕、课堂图及各论文图文的权利归各自权利人。这里的短摘用于定位课堂推理，不分发视频、课堂音轨、原始 VTT、整页论文或网页抓取的图片。网页配文和 COCO 图像也不因进入训练集而自动获得再发布许可。
- 仅镜 **8 / 29 / 56 / 75** 切入浅米白文献面。依次重排 **Radford et al., 2021，Fig. 3** 的对称损失；**Zhai et al., 2023，Fig. 1** 的循环分块；**Wang et al., 2024，§2.1** 的 224×224 样本计数；**van den Oord et al., 2017，Eq. 1** 的最近码选择。右下净署作者与年份。其余犬图、熨衣场景、球员、鸟与设备图均用自绘平面图或已获准使用的微缩材料，不借用人物原照或商业角色美术。
- 真实样本按文献列出的实体和条件还原；不虚构分类概率、框坐标或性能读数。后续若直接采用原图、字体、录音或数据库中的照片，由剪辑者按所选素材核许可和署名。本包是文字及配乐提示词，未生成音轨或成片。
