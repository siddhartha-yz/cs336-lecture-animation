# L10 推理 · 事实、单位与出处

[Stanford Online 原片：Lecture 10, Inference](https://www.youtube.com/watch?v=EfM546A79aM) 决定叙事顺序。[春季课表](https://cs336.stanford.edu/) 确认 2026-04-29 为 Percy Liang 的 Inference，下一讲 05-04 由 Tatsunori Hashimoto 接回 Scaling Laws。原片长 01:25:30。`local/transcripts/l10/cs336-l10-2026.en.txt` 共 2,268 行；`local/transcripts/l10/EfM546A79aM.en.vtt` 区分末句起点 01:25:21 与字幕终点 01:25:24.880。逐字引文及起始行见 `intake/l10/transcript.md`。

下文的 `lecture_10.py:起行-止行` 均指本地存档 `local/transcripts/l10/lecture_10.py`（556 行，行号从 1 起）。它和[斯坦福发布的当季源文件](https://github.com/stanford-cs336/lectures/blob/main/lecture_10.py)不是同一文本；后者用来核实当季实体名称，不能沿用前者的行号。下面区分原录口读值、按本地等式复算值和论文各自的实测条件。

## Act 1 · 指标的分母是谁 [00:00:05–00:14:22]

- [02:02] 课堂当时的估计是 OpenAI 每日约 8.6T tokens；[当季材料的 landscape 段](https://github.com/stanford-cs336/lectures/blob/main/lecture_10.py)写的是处理量，32T 的参照对象是 DeepSeek-V4。[DeepSeek 团队报告](https://arxiv.org/abs/2606.19348)细分 Flash 32T、Pro 33T。32/8.6≈3.72 天，只比较词元数量；一次训练 token 的 FLOPs 不是一次解码 token 的 FLOPs。不要用本地存档旧配图的数替换原录。
- [04:00–04:50] 闭源 API 与开放权重服务是两种业务；课堂点到的实现为 [vLLM](https://github.com/vllm-project/vllm)、[SGLang](https://github.com/sgl-project/sglang)、[NVIDIA TensorRT-LLM](https://github.com/NVIDIA/TensorRT-LLM)、[llama.cpp](https://github.com/ggml-org/llama.cpp)。SGLang 对应智能体场景，llama.cpp 对应本机 CPU。`lecture_10.py:61-88` 中的 TGI 只在存档清单，不替换原录中的软件名。
- [05:11–07:05] TTFT=t₁−t请求（秒）；单请求相邻输出间隔 Δt（秒／词元）；系统吞吐=多请求输出总数／经过的秒数（词元／秒）。流式回答与 1 PB 离线处理优化目标不同。`lecture_10.py:72-79`。
- [09:00–14:18] Percy 明确归功于 Austin 等的 How to Scale Your Model：[Transformer 张量图](https://jax-ml.github.io/scaling-book/transformers/)与[推理章](https://jax-ml.github.io/scaling-book/inference/)。B 批，S 历史，T 本次查询，D 模型宽，F 前馈内宽，N 查询头数，K 键值头数，H 头宽，L 层数，V 词表大小。N=KG，D=NH，F=4D 是一般形状约定，不覆盖 Act 4 的实际 F。`lecture_10.py:6-12`、`lecture_10.py:91-94`。

## Act 2 · 从矩阵的面积算到带宽 [00:14:22–00:25:22]

- `lecture_10.py:99-114`：X[B,D] 与 W[D,F] 相乘得到 Y[B,F]。读 X=2BD 字节，读 W=2DF 字节，写 Y=2BF 字节。点积按一乘一加算 2 FLOPs，合计 2BDF。
- `lecture_10.py:116-124`：I=BDF/(BD+DF+BF) FLOP/byte。方阵 B=D=F=n 得 n/3；D=F=cB 则 I=Bc/(c+2)，c→∞ 得 B。B=1 且权重远大于输入输出，I≈1，并非任意有限形状恰等于 1。
- `lecture_10.py:126-139`：[H100 SXM](https://www.nvidia.com/en-us/data-center/h100/) 的 HBM 带宽 3.35×10¹² byte/s，课堂密集 BF16 取 989×10¹² FLOP/s。两率相除约 295.22 FLOP/byte。在上述宽矩阵近似下 B 超过约 295 才有机会跨过硬件平衡点。规格页注明稀疏加速的峰值不可直接作密集 BF16 分子。
- [18:50–20:23] 现场修正 K 为 KV 头数／组数，G 为每组查询头数。随后 `lecture_10.py:145-156` 核实 O(T³) 是固定起始提示、每步把增长的整段前缀重送所累积的注意力 FLOPs。因果前缀原有位置不变，KV 可以缓存；缓存仍要读。歌句见原录 20:44、22:11–22:25、23:30–23:52，图见前述 Scaling Book 推理章。

## Act 3 · 前馈复用权重，注意力读取私有历史 [00:25:22–00:35:07]

- `lecture_10.py:158-181`：上投影、门控和下投影各 2BTDF FLOPs。BF16 的主项流量：输入和输出合计 4BTD，两个中间写回合计 4BTF，三张权重 6DF，单位均为字节。`lecture_10.py:183-195` 得 I=6BTDF/(4BTD+4BTF+6DF)；BT≪D,F 时趋近 BT。预填充 T=S 得约 BS，解码 T=1 得约 B；这里用的是指定的矩阵乘和写回计数。
- `lecture_10.py:197-213`：普通多头、KV 合宽 D；Q 与输出各 2BTD 字节，K 与 V 各 2BSD 字节。QKᵀ 与归一化权重乘 V 各 2BSTD FLOPs，总量 4BSTD；I=ST/(S+T)。[Dao 等，FlashAttention](https://arxiv.org/abs/2205.14135)，原论文 Fig. 1 左图只核不向 HBM 物化整张分数矩阵；课堂理想流量不是所有实际内核的逐字节计数。
- `lecture_10.py:215-230`：预填充 S/2；生成 S/(S+1)<1，在长历史下趋近 1。B 出现在注意力两边，属于成对的批下标；不同请求有不同 KV。不能把这个普通多头基线当作对分组或潜在注意力的硬上限。

## Act 4 · Llama 2 13B：先算字节，再算秒 [00:35:07–00:45:47]

[Meta 的 Llama 2 报告](https://arxiv.org/abs/2307.09288)给出模型家族；本题的具体配置以 `lecture_10.py:262-268` 为准：S=1024，D=5120，F=13824，N=K=40，H=128，L=40，V=32000，带宽 β=3.35×10¹² byte/s。以下按十进制 GB、单卡理想带宽、无额外运行时开销计算。

- `lecture_10.py:237-248`：参数数 P=2VD+3DFL+(2DNH+2DKH)L，权重 W=2P 字节。普通多头 P=13,015,449,600，W=26,030,899,200 字节。每条序列 C=S·K·H·L·2·2=1024×40×128×40×2×2=838,860,800 字节（800 MiB）；每层每个词元存一份键、一份值，每个标量 2 字节。总量 M=W+BC，不把固定模型复制 B 份。
- `lecture_10.py:249-258`、`lecture_10.py:270-292`：步时 t=M/β（秒）；单个用户每步得到 1 token；整批 R=B/t（tokens/s）。下表以未取整字节计算再显示。B=1 口读约 0.008 秒及 124 tokens/s；复算 8.021 ms、124.675 tokens/s，勿把口读尾数解释为另一套机器数据。

| KV 头 K | 批 B | 总量 M（GB） | t（ms/步） | R（tokens/s） | 读法 |
|---:|---:|---:|---:|---:|---|
| 40 | 1 | 26.869760 | 8.021 | 124.68 | 一人速率等于总速率 |
| 40 | 64 | 79.717990 | 23.796 | 2,689.48 | 靠近 80 GB，未计运行时余量 |
| 40 | 256 | 240.779264 | 71.874 | 3,561.77 | 超容量，只是公式外推 |
| 8 | 64 | 33.412874 | 9.974 | 6,416.69 | Act 5 固定 B 对照 |
| 8 | 256 | 65.625129 | 19.590 | 13,068.16 | Act 5 用省下的容量扩批 |

- R=β/(W/B+C)，即使容量无限，K=40 时渐近线也只有 β/C≈3,993.51 tokens/s。公交比喻讲的是单人等候与集体运力的区别。`lecture_10.py:294-299`：M 个独立副本有足够流量时，总吞吐为原来的 M 倍，单副本延迟不变；此处 M 指副本数。TTFT 主要由预填充决定。并未在台上推导分布式推理策略。

## Act 5 · 沿头、特征、层与位置压缩 [00:45:47–01:04:29]

- `lecture_10.py:307-329`：[Shazeer，MQA](https://arxiv.org/abs/1911.02150) 对应 K=1；[Ainslie 等，GQA](https://arxiv.org/abs/2305.13245) 对应 1<K<N，K=N 则为 MHA。同样的 N、H、L、S，缓存缩小 N/K 倍；40/8=5。代码不只缩缓存，也重算 K、V 投影：K=8 时 P=11,337,728,000，W=22,675,456,000 字节，C=167,772,160 字节（160 MiB）。由此前表可复算两个 B。2023 论文的 time per sample 与质量对照是实测，不能把这些带宽估算称为论文跑分。
- `lecture_10.py:331-342`：[DeepSeek-V2](https://arxiv.org/html/2405.04434v5)，第 2.1 节与附录 D。展开一组头的宽度 NH=16,384，共享内容潜变量 512，加位置键的解耦 RoPE 分量 64，缓存共 576 项／层／词元，不再为潜变量额外乘“键、值两份”。RoPE 作用于查询与键的位置通道，不旋转值。Table 8 是 7B 稠密模型：MMLU 准确率 MQA/GQA/MHA 为 37.9/41.2/45.2；Table 9 是不同规模的 MoE 比 MHA 与 MLA，大模型 MMLU 57.5 对 59.0。两表不是同一组模型上的四方比赛，亦未直接比较“只减全局模型宽度”的控制组。
- `lecture_10.py:344-348`：[Brandon 等，CLA](https://arxiv.org/abs/2405.12981)。比较的是给定 KV 预算的质量前沿；共享的是层间键值，不是层间全部激活。
- `lecture_10.py:350-359`：局部或稀疏连边的原始参照：[Sparse Transformer](https://arxiv.org/abs/1904.10509)、[Longformer](https://arxiv.org/abs/2004.05150)、[Mistral 7B](https://arxiv.org/abs/2310.06825)。若窗口宽 w 包含当前位置，一层能回看 w−1 个更早的位置；L 层的最远影响距离可到 L(w−1)。仅局部层的缓存长度是 min(S,w)，混合模型里仍做全局注意力的层继续存 S。存档指向 [Character.AI 的混合层实例](https://research.character.ai/optimizing-inference/)，原录讲的是交错原则，没有口报该实例的层比。
- [59:12–01:02:17] 线性注意力／状态空间的答疑：压缩所有过去与保存一个局部窗口，不是同一类信息保留。[Mamba](https://arxiv.org/abs/2312.00752)、[DeltaNet 的 delta rule](https://arxiv.org/abs/2406.06484)、[Gated Delta Networks](https://arxiv.org/abs/2412.06464)供核名；原录没有陈述三者的统一胜率。`lecture_10.py:373-389` 含更长的备选背景；收束到 [Diffusion-LM](https://arxiv.org/abs/2205.14217) 的非自回归方向时，`lecture_10.py:391-401` 的演示与跑分不在现场展开。
- [01:02:17–01:03:41] 当季源文件及 [DeepSeek-V4 发布资料](https://deepseek.com/en/news/v4-preview/)：CSA 按位置每 m 个压成一个；DSA 的轻量索引器对候选打分挑选，HCA 则进一步压缩。它们不能和 V2 的 512+64 特征维压缩混为一个算式。本地 556 行版没有这段，旁白取自这段口述。

## Act 6 · 近似误差与精确采样分开核对 [01:04:29–01:16:55]

- `lecture_10.py:404-417`：BF16 每项 2 字节，INT4 理想打包每项 0.5 字节；只算权重载荷，不含尺度、零点或对齐。QAT 在前向模拟量化误差，PTQ 用校准样本定尺度与零点。[Frantar 等，GPTQ](https://arxiv.org/abs/2210.17323) 的近似二阶信息用于补偿误差；原录 01:06:20 起点名，本地版本没有 GPTQ 一段。
- `lecture_10.py:430-434`：[Lin 等，AWQ](https://arxiv.org/html/2306.00978v6)，Fig. 2 与第 3 节。课堂讲的 FP16→INT3、少量重要通道保持高精度，对应原图的动机对照；论文部署方法用通道缩放保护它们，避免实际存混合精度权重。存档记 0.1%–1%、4×、3.2×，其中后两者不能由位宽直接推出，也不是本堂口读的 INT3 对照结果。
- `lecture_10.py:437-449`：[Muralidharan 等，NVIDIA 剪枝与蒸馏](https://arxiv.org/abs/2407.14679)。存档 calibration set=1024 个样本；原录 01:08:53 左右口报 15B→8B，少量质量损失、更少修复训练。01:09:53 起问如何评估重要性；01:11:21 的常数 100 反例说明要区分均值与方差。把一个恒定输入的贡献吸收入下游偏置，与直接归零不是同一个操作。
- `lecture_10.py:452-477`：[Leviathan 等](https://arxiv.org/abs/2211.17192)、[Chen 等](https://arxiv.org/abs/2302.01318)分别给出精确的推测解码／采样法；课堂播放[Google Research 的演示](https://research.google/blog/looking-back-at-speculative-decoding/)。沿用 Percy 的字母 p=草稿、q=目标。对已采得的 x，α(x)=min(1,q(x)/p(x))；首拒时在同一前缀下按 r(x)=max(q(x)−p(x),0)/Σᵧmax(q(y)−p(y),0) 抽替代项，丢掉后面的草稿。若全数接受，原算法可再从目标的下一位置分布取一项。p=q 时不会发生拒绝，不需把零残差归一化。
- 备查恒等式：保留质量 p(x)α(x)=min(p(x),q(x))；它与正残差之和逐项等于 q(x)。二词表情形 p(A)>q(A) 时，残差归一化后只支持 B，不是说未归一化正差已等于 1。录音在 01:15:20 跳过证明，只精编算法和保证。口报草稿示例 4 个、原图折中 3–4 个；`lecture_10.py:479-495` 的 70B/8B、8B/1B 配对及 [Medusa](https://arxiv.org/abs/2401.10774)、[EAGLE](https://arxiv.org/abs/2401.15077) 是存档扩展，原录未逐项讲。

## Act 7 · 碎片、索引与写入时刻 [01:16:55–01:25:30]

- `lecture_10.py:498-518`：[Yu 等，Orca，OSDI 2022](https://www.usenix.org/conference/osdi22/presentation/yu)。按迭代增删活跃请求；注意力分开处理，非注意力层可合并位置。3、9、5 各行相加=17，形成 17×H 的前馈输入；这里沿用例图的 H 表示共有的向量宽度，勿与上面的注意力头宽混用。
- `lecture_10.py:521-537`：[Kwon 等，vLLM / PagedAttention](https://arxiv.org/html/2309.06180)，第 4.1–4.2 节、Fig. 5。课堂假设最大长度 1024 个位置；连续预留内部没用完与外部小洞是两种碎片。图中块大小是 4 个位置，不是 4 个字节：第一块 Four / score / and / seven，第二块 years / ago / our / fathers，第三块 brought / forth。图例中的分词并非所有词表的统一切法。
- `lecture_10.py:539-550`：系统提示与同提示多次采样可共享前缀。分叉时如要改写仍共享的未满块，按块写时复制；满块继续共享。末尾仅提到还有内核优化，没有逐讲融合读取、FlashDecoding 或 CUDA graphs。
- 课上说的是预填充与解码的计算差异，以及不同批大小的选择；没有讲 chunked prefill（分块预填充）或 prefill–decode disaggregation（预填充与解码分离部署），不能把这两种系统策略归给 Orca 或当作本讲段落。01:24:40 起重提状态空间、线性注意力、扩散的潜力，01:25:15–01:25:22 交回第十一讲缩放定律第二部分。

## 回听时容易误认的词

| 原录定位 | 自动字幕或口误 | 对照后的读法 |
|---|---|---|
| 00:02:08、00:02:21 | GPT-4 | 同季源文件 landscape 与 DeepSeek 报告均指 DeepSeek-V4；32T 是训练词元数。 |
| 00:04:21–00:04:46、01:19:35 | v l m / VLM、s g lang、llama c p p | vLLM、SGLang、llama.cpp；VLM 在此处不是视觉语言模型。 |
| 00:14:40、00:17:26、00:17:52 | NLP、HPM、mammal | 按形状和语境分别为 MLP、HBM、matmul。 |
| 00:19:33–00:20:23 | 初次解说组与每组头数容易颠倒 | 以 Percy 接受学生修正后的 K、G 为准；K 个 KV 组，每组 G 个查询头。 |
| 00:23:21–00:24:06、00:31:20 | logic / logics、each 100、bottom neck | logits，H100，bottleneck；前者是抽样所用的未归一化分数。 |
| 00:51:01–00:54:32 | JQA、multi-layered attention、rope | GQA、Multi-head Latent Attention、RoPE；跨层共享是稍后介绍的 CLA。 |
| 00:59:56、01:01:20 | GateNet, DeltaNet / Mamba DeltaNet | 当季材料写 GatedDeltaNet；问答也分别说到 Mamba 与 DeltaNet，不另造名为 GateNet 的模型。 |
| 01:04:47 | higher latency and throughput | 同样批次、同样有效带宽下，字节更少意味着延迟降低、吞吐提高；参照 00:49:40–00:50:02 的对比。 |
| 01:07:02–01:07:35 | FE16、N3 | FP16、INT3。 |
| 01:14:11–01:14:43 | Q is a draft（随即自纠）、min one over this ratio | p 草稿，q 目标；是取 1 和 q/p 的较小者，不是取其倒数。 |
| 01:21:12–01:21:18、01:22:50 | Four score / fourscore、our / or | 分块按 Kwon 原图的英文词元；第二块的词是 our。 |
| 01:25:18–01:25:21 | Tats | Tatsunori Hashimoto；scaling laws part two 是告别时的原话。 |
