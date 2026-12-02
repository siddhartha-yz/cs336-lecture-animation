# 资料来源与事实核对 · L03 完整原课 44 分钟正片版（归一化只挪了一步：现代大模型架构演进）

## 一手视频与官方作业参考
- **Stanford CS336 · Lecture 3: Architectures and Hyperparameters**（Spring 2026，主讲：Prof. Tatsunori Hashimoto）：https://www.youtube.com/watch?v=lVynu4bo1rY
- **本地逐字英文字幕**：`local/transcripts/l03/cs336-l03-2026.en.txt`（共 2,648 行，完整覆盖 `00:00:05–01:29:08`）。
- **Stanford CS336 Assignment 1（Basics）**：从零实现现代 LLaMA 风格 Transformer（Pre-Norm `RMSNorm` + 无偏置线性层 + `RoPE` + `SwiGLU` + `AdamW` + Cosine 学习率调度）。

---

## Act 1 · 从 2017 原版到现代共识：归一化位置的一步之差 · From 2017 Vaswani to Pre-Norm & Sandwich Consensus

- **课堂开场与三元权衡框架**：核验自 `cs336-l03-2026.en.txt` `[00:00:05–00:01:48]` 与 `[00:05:45–00:06:18]`。Hashimoto 将本讲戏称为 *"Everything you didn't want to know about architectures and hyperparameters"*，对比理想化的统计学习理论（如 VC 维）与真实大模型架构设计中的三重硬约束：从数据泛化（generalize）、在 GPU 上高效训练（train efficiently on GPUs）、且绝不在中途发散炸毁（not blow up halfway through training）。
- **2017 原版 vs Assignment 1 现代实现**：核验自 `[00:01:55–00:02:56]`。Vaswani et al. (2017) *Attention Is All You Need* 采用正余弦位置编码、带偏置的 `ReLU` 前馈层与残差主干内的 Post-Norm `LayerNorm`；CS336 Assignment 1 对标 `LLaMA` 现代共识，将归一化前移至子层入口并换用 `RMSNorm`，位置编码换用 `RoPE`，激活函数换用 `SwiGLU`。
- **年度模型横评样本与三大历史阶段**：核验自 `[00:03:01–00:04:53]` 与 `[00:06:22–00:07:29]`。2024–2025 年涌现约 `19` 个新稠密模型（`Qwen 2`、`Gemma 3`、`InternLM2`、`Nemotron-4` 等），2025–2026 年转向混合专家（`MoE`）与长上下文混合架构（`Qwen 3`、授课前周四刚发布的 `Gemma 4`、`OLMo 3`、斯坦福 `Marin 8B`）。演进脉络分为三段：`2017–2020`（至 `GPT-3`）百花齐放探索期、`2023` `LLaMA 2` 统一开源基线期、以及 `2024–2026` 围绕训练稳定性与长上下文的再分化期。
- **Post-Norm 唯一现代反例 `OPT-350M`**：核验自 `[00:07:35–00:09:40]`。几乎所有现代语言模型均将 LayerNorm 移出残差流（residual stream），唯一著名反例是 Meta 的 `OPT-350M`（Zhang et al., 2022），仍将 LayerNorm 留在残差主干上。
- **残差高速路、无 Warmup 收敛与梯度尖峰抑制**：核验自 `[00:09:44–00:12:45]`。引用 **Nguyen & Salazar (2019)** *Transformers without Tears: Improving the Normalization of Self-Attention*（字幕拼写为 `Salazar and UN`）与 **Xiong et al. (2020)**：Post-Norm 在每个块末端重缩放残差主干，反向传播时引起梯度衰减（gradient attenuation），一旦去掉学习率预热（warmup）便难以收敛且频发梯度尖峰；Pre-Norm 保持残差主干 `x_{l+1} = x_l + f_l(Norm(x_l))` 恒等直通，使反向梯度范数跨深层保持稳定。
- **残差外后置与双归一化（Sandwich / Double Norm）**：核验自 `[00:12:48–00:13:55]`。一旦明确核心原则是“不阻塞残差主干”，归一化亦可置于子层计算之后、并入残差之前，或在子层入口与出口同时放置（如 `Grok`、`Gemma 2` / `3` / `4`、`OLMo 2`），限制支路输出方差冲击主干。

## Act 2 · 少即是多：RMSNorm 访存悖论、去偏置与并行块权衡 · Less Is More: RMSNorm Memory Wall, Zero Biases & Parallel Blocks

- **`LayerNorm` vs `RMSNorm` 精确算式**：核验自 `[00:13:58–00:14:55]` 与 **Zhang & Sennrich (2019)** *Root Mean Square Layer Normalization*。标准 `LayerNorm` 计算均值 $\mu = \frac{1}{d}\sum_{i=1}^d x_i$ 与方差 $\sigma^2 = \frac{1}{d}\sum_{i=1}^d (x_i - \mu)^2$，执行 $\frac{x - \mu}{\sqrt{\sigma^2 + \varepsilon}} \odot \gamma + \beta$；`RMSNorm` 删去减均值与加偏置 $\beta$，简化为 $\text{RMSNorm}(x) = \frac{x}{\sqrt{\frac{1}{d}\sum_{i=1}^d x_i^2 + \varepsilon}} \odot \gamma$。
- **`0.17%` FLOPs vs `25%` 运行时间（Ivanov et al., 2021 *Data Movement Is All You Need*）**：核验自 `[00:15:34–00:17:30]`。统计归一化仅占全网约 **`0.17%`** 的浮点运算量（FLOPs），但由于算术强度（arithmetic intensity）极低、需在片外 HBM 与片上 SRAM 间往返读写庞大的激活张量并执行两趟归约（均值与方差），在低算术强度或小模型负载下可吞噬高达 **`25%`** 的实际运行时间（runtime）。
- **Narang et al. (2020) `200M` 模型实测**：核验自 `[00:17:31–00:18:02]`（字幕转写为 `They're on Get All in 2020`），即 **Sharan Narang et al. (2021 / arXiv:2102.11972)** *Do Transformer Modifications Transfer Across Implementations and Applications?*：在 `200M` 参数 Transformer 上将 LayerNorm 替换为 `RMSNorm` 后，每秒训练步数（`steps/sec`）显著提升，同时验证损失与下游指标持平甚至微幅占优。
- **全面去除线性层与归一化偏置（`bias=False`）**：核验自 `[00:18:04–00:20:09]`。原始 Transformer 的所有线性层均带偏置 $+b$；现代架构（`PaLM`、`LLaMA` 等）统一删去全部线性与归一化偏置，既省去低算术强度的显存读写，又消除大规模训练中偏置漂移诱发的不稳定隐患。
- **串行块 vs 并行块（`GPT-J`、`PaLM`、`Cohere`）及 `15%` 吞吐增益**：核验自 `[00:27:17–00:29:28]` 与课堂问答 `[00:40:20–00:41:24]`。EleutherAI `GPT-J`（Wang & Komatsuzaki, 2021）、Google `PaLM`（Chowdhery et al., 2022）与 `Cohere` 将串行块改为并行 $y = x + \text{Attn}(\text{Norm}(x)) + \text{MLP}(\text{Norm}(x))$，共享归一化并将 `QKV` 与 MLP 输入投影融合为单一大矩阵乘，`PaLM` 报告获得约 **`15%`** 系统利用率提升；但并行化令单层内 MLP 无法读取当前层注意力输出，等效顺序深度折半，随着串行融合核函数成熟，近年主流（含后续 Google `Gemma` 系列）纷纷回归串行结构。

## Act 3 · 前馈网络进化史：从 ReLU 到 SwiGLU 与 `2/3` 参数守恒 · FFN Evolution: ReLU to SwiGLU & the 2/3 Rule

- **激活函数谱系**：核验自 `[00:20:13–00:21:48]`。涵盖 `ReLU`（Vaswani et al., 2017）、在零点左侧带平滑负值微凹从而改善零点附近梯度的 `GELU`（Hendrycks & Gimpel, 2016；用于 `GPT-2`、`GPT-3`、`Chinchilla`）、以及自门控 `Swish` / `SiLU` $\text{Swish}_\beta(z) = z \cdot \sigma(\beta z)$（Ramachandran et al., 2017）。
- **门控线性单元（GLU）机制与家族分工**：核验自 `[00:21:52–00:24:09]`，源出 **Dauphin et al. (2017)** 与 **Noam Shazeer (2020, arXiv:2002.05202)** *GLU Variants Improve Transformer*。标准两矩阵 FFN 为 $\sigma(x W_1) W_2$；门控 FFN 引入第三块平行投影矩阵 $V$ 作逐元素门控调制：$\text{GLU}(x) = (\sigma(x W_1) \odot (x V)) W_2$。配 `ReLU` 得 `ReGLU`；配 `GELU` 得 `GeGLU`（Google `T5 v1.1`、`Gemma` 系列采用）；配 `Swish` 得 `SwiGLU`（`PaLM`、`LLaMA 1–4`、`Qwen`、`Mistral`、`OLMo`、CS336 Assignment 1 采用）。
- **`2/3` 参数与算力守恒代数推导**：核验自 `[00:24:10–00:25:40]` 与 `[00:45:26–00:46:37]`。无偏置标准 FFN 每层参数量为 $2 d_{\text{model}} d_{\text{ff}}$（当 $d_{\text{ff}} = 4 d_{\text{model}}$ 时为 $8 d_{\text{model}}^2$）；三矩阵 GLU 每层参数量为 $3 d_{\text{model}} d_{\text{ff}}'$。令 $3 d_{\text{model}} d_{\text{ff}}' = 2 d_{\text{model}} d_{\text{ff}}$，精确解得 $d_{\text{ff}}' = \frac{2}{3} d_{\text{ff}} = \frac{8}{3} d_{\text{model}} \approx 2.67 d_{\text{model}}$（工程上对齐至 `64` / `128` / `256` 倍数；`LLaMA 2` 因采用高效键值头结构额外乘以 `1.33`，落在约 `3.5×`）。
- **Shazeer 多重随机种子误差棒与 Narang 跨任务验证**：核验自 `[00:25:01–00:26:42]`。Shazeer (2020) 在严格等参数预算下跑多组重复实验并给出误差棒，证明 `SwiGLU` / `GeGLU` 稳定优于非门控激活；Narang et al. (2020) 在大规模 T5 跨任务评测中再次确认 GLU 是极少数稳定迁移的架构改进。
- **现代非 GLU 特例 `Nemotron-4 340B`**：核验自 `[00:26:44–00:27:09]`。NVIDIA `Nemotron-4 340B`（2024）采用两矩阵 `Squared ReLU`（$\max(0, x)^2$，源自 So et al. 2021 *Primer*），兼顾两矩阵张量并行简洁性与高激活稀疏度。

## Act 4 · 旋转位置编码 RoPE：用二维旋转矩阵刻画相对距离 · Rotary Position Embeddings: Relative Distance via 2D Rotations

- **自注意力置换不变性与前三代位置编码局限**：核验自 `[00:31:04–00:32:23]` 与 `[00:42:03–00:43:35]`。裸内积注意力对词序完全不敏感；Vaswani 正余弦加法编码会产生绝对位置交叉项；`GPT-2/3` 可学习绝对位置编码无法自然外推；`T5`、`Chinchilla` 与 `ALiBi`（Press et al., 2021）直接向 $N \times N$ 注意力矩阵注入相对偏置 $b(i-j)$，破坏了纯内积分解结构 $\langle f(x,i), f(y,j)\rangle$。
- **RoPE 核心内积不变性方程与二维旋转证明**：核验自 `[00:32:27–00:34:56]`、**苏剑林（Su et al., 2021 / arXiv:2104.09864, *RoFormer*）** 与 EleutherAI `GPT-J`。目标约束：$\langle f(x, i), f(y, j) \rangle = g(x, y, i - j)$。加法嵌入 $(x + p_i)^\top (y + p_j) = x^\top y + x^\top p_j + p_i^\top y + p_i^\top p_j$ 含绝对位置交叉项；二维正交旋转 $f(x, i) = R(i\theta)x$ 利用 $R(i\theta)^\top R(j\theta) = R((j - i)\theta)$，令内积 $x^\top R((j - i)\theta) y$ 严格只依赖相对距离 $j - i$。
- **课堂双短语手算核验（`"we know that"` vs `"of course we know"`）**：核验自 `[00:35:01–00:36:05]`。短语一 `"we know that"` 中 `we` 在下标 `0`（转 $0\theta$），`know` 在下标 `1`（转 $1\theta$），相对夹角 $1\theta - 0\theta = 1\theta$；短语二 `"of course we know"` 中 `we` 移至下标 `2`（转 $2\theta$），`know` 移至下标 `3`（转 $3\theta$），两者同步前转 $2\theta$，相对夹角 $3\theta - 2\theta = 1\theta$ 与内积完全不变。
- **$d$ 维分块 $2 \times 2$ 旋转、多尺度频率谱与 $Q, K$ 乘法注入**：核验自 `[00:36:06–00:38:53]`。将 $d$ 维头向量切为 $d/2$ 对二维坐标，施加分块对角旋转 $\bigoplus_{k=0}^{d/2-1} R(i \theta_k)$，其中几何频率 $\theta_k = \Theta^{-2k/d}$（经典基数 $\Theta = 10000$）：高频对捕捉紧邻语序，低频对捕捉长程依赖。实现上在每层注意力内部对 $Q$ 与 $K$ 做稀疏正余弦乘法（$V$ 不旋转），彻底消除交叉项。
- **2026 前沿变体 `Gemma 4` 比例旋转（`p-RoPE`）**：核验自 `[00:37:15–00:37:34]` 与 `[00:41:27–00:42:01]`。`Gemma 4` 采用比例旋转 `p-RoPE`，仅对部分坐标对施加旋转，省去几乎不转动的超低频维度以保留纯粹语义通道。

## Act 5 · 超参数盆地与单轮预训练的权重衰减之谜 · Hyperparameter Basins & The Weight Decay Paradox

- **FFN 倍数盆地与 `T5` `64×` → `T5 v1.1` `2.5×` 回调**：核验自 `[00:44:37–00:49:45]` 与 **Kaplan et al. (2020, arXiv:2001.08361)**。初代 `T5`（Raffel et al., 2020）为追求大矩阵硬件效率取 `64×`（如 T5-11B 中 $d_{\text{model}}=1024, d_{\text{ff}}=65536$），而在改良版 `T5 v1.1` 中悄然回调至标准 `2.5×`（GeGLU）；Kaplan 扫参证实 `1×–10×` 为极平坦损失盆地，超过 `10×` 迈向 `100×` 时损失呈二次方劣化。
- **多头维度守恒 $n_{\text{heads}} \cdot d_{\text{head}} / d_{\text{model}} \approx 1$ 与纵横比 $d_{\text{model}} / n_{\text{layers}} \approx 100$**：核验自 `[00:49:53–00:55:08]` 与 **Tay et al. (2021, arXiv:2109.10686)** *Scale Efficiently*（字幕转写为 `ETA and others`）。除 `T5` 与 `LaMDA` 外，主流模型头维乘积均紧贴 $d_{\text{model}}$；宽度与层数之比（aspect ratio）在 `GPT-3`、`LLaMA` 及 Kaplan 扫参中集中于 `~100`。Tay et al. 证明宽容区间内总 FLOPs 主导损失，而系统工程厌恶深窄模型被迫采用的跨节点流水线并行（Pipeline Parallelism），偏爱宽矩阵易切分的节点内张量并行（Tensor Parallelism）。
- **词表规模跃迁（`~30k` → `100k–200k`）与 Bits-per-Byte 公平对比**：核验自 `[00:55:12–00:58:56]`。早期单语英文模型词表约 `30,000`，后 LLaMA 时代多语言与生产级大模型（`GPT-4`、`LLaMA 3`、`Qwen`、`Gemma`）扩展至 `100,000–200,000`；跨不同分词器对比生成建模质量时，须按固定原始字节数归一化为 `bits per byte`（BPD/BPB），方为严格合法的概率对比。
- **单轮预训练零过拟合与权重衰减优化反转（D'Angelo et al., 2024）**：核验自 `[00:59:21–01:04:58]` 与 **D'Angelo, Andriushchenko, Varre, & Flammarion (2024, arXiv:2310.04415)** *Why Do We Need Weight Decay in Modern Deep Learning?*。海量语料单轮遍历（single-pass SGD）几乎无过拟合，训练与验证损失严格落在 $y = x$ 对角线上，`Dropout` 因此退场；`Weight Decay` 并未缩小泛化差距，而是通过约束参数范数调控有效步长，与学习率余弦/退火衰减（LR decay）产生强烈协同，在退火阶段下潜至显著更低的训练损失。

## Act 6 · 驯服指数爆炸：Z-Loss、QK-Norm 与软截断实证 · Taming Exponentials: Z-Loss, QK-Norm & Soft-Capping

- **百万美元级训练尖峰与两处 Softmax 数值雷区**：核验自 `[01:05:01–01:07:05]`。Softmax $\frac{e^{u_i}}{\sum_j e^{u_j}}$ 同时包含易溢出的指数运算与易除零/下溢的分母除法；语言模型中恰有两处 Softmax 雷区：顶层词表输出 Softmax 与每层内部的注意力 Softmax。
- **`Z-Loss` 消除平移过参数化漂移（Devlin et al., 2014）**：核验自 `[01:07:06–01:09:26]` 与 **Devlin et al. (2014)**（ACL 2014）。输出对数似然 $\log p(x) = u_x - \log Z$ 对全体 logits 平移 $+c$ 不变，导致配分函数对数 $\log Z = \log \sum_v e^{u_v}$ 在训练中自由漂移直至数值爆炸；加入辅助惩罚项 $\alpha (\log Z)^2$ 将 $\log Z$ 锚定在 `0` 附近（$Z \approx 1$），丝毫不损概率表达力，被 `PaLM`、`Baichuan`、`DCLM`、`OLMo` 广泛采用。
- **`QK-Norm` 源流与机制（ViT-22B / IDEFICS / Chameleon）**：核验自 `[01:09:27–01:12:03]`、**Dehghani et al. (2023, ViT-22B)**、**Laurençon et al. (2023, IDEFICS)** 与 **Chameleon Team (2024)**。在计算 $Q K^\top$ 前对每个头的 $Q$ 与 $K$ 施加 `RMSNorm`，将进入点积与 Softmax 的激活尺度锁在 `~1` 附近，彻底消除注意力熵坍缩与梯度尖峰。
- **`Gemma 2/3/4` Logit Soft-Capping 与 NVIDIA 受控消融对比**：核验自 `[01:12:05–01:13:52]`（参见 NVIDIA *Methods of Improving LLM Training Stability*, Rybakov et al., 2024）。Google `Gemma 2`、`Gemma 3`、`Gemma 4` 对注意力 logits 施加 $c \cdot \tanh(\text{logits} / c)$ 硬性封顶；NVIDIA 消融实测表明，单独使用 Soft-Capping 会限制 Softmax 表达高置信尖锐分布而小幅损伤困惑度，而 `QK-Norm` 无质量损失且允许采用更高学习率，取得更优最终收敛。

## Act 7 · 推理内存墙重塑架构：KV Cache、MQA/GQA 与长上下文混合层 · Inference-Driven Design: KV Cache, MQA/GQA & Hybrid Schedules

- **预填充（Prefill）vs 自回归增量解码（Decode）算术强度推导**：核验自 `[01:15:16–01:19:31]` 与 **Shazeer (2019, arXiv:1911.02150)** *Fast Transformer Decoding: One Write-Head is All You Need*。训练与预填充阶段并行处理整段序列，总算力 $O(B N d^2)$，总访存 $O(B N d + B N^2 + d^2)$，访存/计算比约为 $\frac{1}{k} + \frac{1}{B N}$（其中 $k = d_{\text{head}}$），GPU 轻松跑满；自回归逐词解码虽借 `KV Cache` 省去历史重算、维持总算力同阶，但 $N$ 步内每步均须重读全部权重与累积 KV 缓存，总访存膨胀为 $O(B N^2 d + N d^2)$，除以 $O(B N d^2)$ 后访存/计算比飙升至 **$\frac{N}{d} + \frac{1}{B}$**。
- **`MQA`（Shazeer, 2019）与 `GQA`（Ainslie et al., 2023）帕累托最优**：核验自 `[01:19:32–01:23:14]`。`MQA` 让全部 $H$ 个查询头共享唯一一组 $K, V$ 头，将顽固项 $\frac{N}{d}$ 压缩为 **$\frac{N}{d \cdot H}$**，但表达力明显受损；**Ainslie et al. (2023, arXiv:2305.13245)** 提出分组查询注意力 `GQA`，以 $G$ 组键值头（每组由 $H/G$ 个查询头共享）在延迟-质量曲线上同时逼近 `MQA` 的低推理延迟与 `MHA` 的无损质量（课堂并提及 `DeepSeek-V2` 的多头潜在注意力 `MLA` 与 `Gemma 4` 逐层独立嵌入留待后续展开）。
- **滑动窗口注意力复兴、`NoPE` 与 2025–2026 `3:1` 混合层浪潮**：核验自 `[01:25:08–01:28:35]`。局部对角带状滑动窗口（源于 `GPT-3` 交替稀疏注意力）在超长上下文时代全面复兴：`Cohere Command A`（2025）采用每 `4` 层含 **`3` 层滑动窗口 + `1` 层全局注意力** 的 `3:1` 节拍，并在全局层去除位置编码（`NoPE`, Kazemnejad et al., 2023）；2025–2026 年发布的 `Llama 4`、`Gemma 4`、`OLMo 3` 均采用滑动窗口与带 `RoPE` 全局注意力交替混合，而 `Qwen 3.5` 以同样的 **`3:1`** 周期将 3 层线性复杂度状态空间层 **`Gated DeltaNet`**（Yang et al., 2024）与 1 层全局注意力交织，衔接到第 4 讲混合专家与状态空间架构。
