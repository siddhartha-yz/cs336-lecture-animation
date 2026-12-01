# 资料来源与事实核对 · L04 全片（注意力变体与稀疏专家）

## 一手课堂与学术来源
1. **Stanford CS336 *Language Modeling from Scratch* (Spring 2026) · Lecture 4: Attention Alternatives & MoE**（主讲：Tatsunori Hashimoto）
   - 官方课程视频：https://www.youtube.com/watch?v=cKSwj_qZ8Jg
   - 本地完整英文字幕：`local/transcripts/l04/cs336-l04-2026.en.txt`（覆盖全片 `00:00:05–01:26:13`）
   - 官方课程主页与代码仓库：https://stanford-cs336.github.io/spring2025/ 与 https://github.com/stanford-cs336/lectures
2. **高效注意力与状态空间核心论文**
   - **FlashAttention**: Dao et al. (2022), *FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness*
   - **Linear Attention**: Katharopoulos et al. (2020), *Transformers are RNNs: Fast Autoregressive Transformers with Linear Attention*
   - **Mamba-2**: Dao & Gu (2024), *Transformers are SSMs: Generalized Models and Efficient Algorithms Through Structured State Space Duality*
   - **Gated DeltaNet**: Yang et al. (2024), *Gated Delta Networks: Improving Mamba2 with Delta Rule*
   - **MiniMax-M1** (2025): 7:1 Lightning/Linear Attention + Softmax Attention Hybrid
   - **NVIDIA Nemotron 3** (2025): Mamba-2 + Softmax Hybrid & Latent MoE projection
   - **Qwen3-Next / Qwen 3.5** (2025–2026): 3:1 Gated DeltaNet + Full Attention Hybrid
   - **ByteDance Seed & UC Santa Cruz Hybrid Ratio Study**: Controlled sweep of hybrid RNN/linear-to-attention ratios on long-context QA & retrieval
   - **DeepSeek-V3.2 & GLM-5** (2025–2026): DeepSeek Sparse Attention (DSA) with Lightning Indexer & long-context bolt-on extension
3. **稀疏专家模型（MoE）核心论文**
   - **Outrageously Large Neural Networks (Noisy Top-K)**: Shazeer et al. (2017)
   - **GShard**: Lepikhin et al. (2020)
   - **Switch Transformers**: Fedus et al. (2022) — Load-balancing auxiliary loss & scaling curves
   - **ST-MoE**: Zoph et al. (2022) — Router `float32`, Z-loss, fine-tuning overfitting analysis
   - **Sparse Upcycling**: Komatsuzaki et al. (2022); MiniCPM-MoE & Qwen 1.5-MoE upcycling reports
   - **MegaBlocks**: Gale et al. (2023) — Dropless MoE with block-sparse GPU kernels
   - **OLMoE**: Muennighoff et al. (2024, AI2) — Controlled ablations on dense vs. MoE speed, token-choice vs. expert-choice, shared experts, load-balancing removal, router Z-loss（注：原录自动字幕多处将 `OLMoE` 误听为 `Olmo`/`Elmo`、将 `AI2` 误听为 `AIQ`，本片核正为规范名称）
   - **DeepSeekMoE / DeepSeek-V2 / DeepSeek-V3**: DeepSeek-AI (2024) — Fine-grained + shared experts, device/comm balancing, aux-loss-free bias balancing, MLA, MTP

---

## 关键公式、基准与数字逐项核对
1. **局部/全局混合与 FlashAttention 常数因子（`00:02:51–00:04:55`）**
   - 混合局部注意力示例：每 `8` 层仅保留 `1` 层全局注意力，其余为局部窗口注意力。
   - FlashAttention 对比（原录读图）：短序列下基础 PyTorch 约 `30–40 TFLOP/s`；FlashAttention 通过减少显存搬运、不显式物化 $N \times N$ 矩阵，获得 `2x` 以上加速且在原生 PyTorch 显存溢出（OOM）的序列长度上仍可运行，但渐近复杂度仍为 $O(N^2)$。
   - 迈向 `5M–10M`（五百万到一千万）词元上下文时，仅靠常数因子优化已不足以撑住。
2. **乘法结合律与线性注意力—RNN 对偶（`00:05:58–00:11:10`, `00:21:17`）**
   - 标准 Softmax 注意力：$\rho(Q K^\top) V$，复杂度 $O(N^2 d_k)$。
   - 去掉 $\rho$（**有损步骤**）并移动括号：$Q (K^\top V)$，复杂度转为 $O(N d_k d_v)$（$N$ 可达数百万，而 $d_k, d_v$ 仅在数千到数万量级）。
   - 自回归因果形式下的**精确对偶**：$S_t = S_{t-1} + k_t v_t^\top$，$y_t = q_t^\top S_t$；训练用并行矩阵乘，推理用定长状态递推。
   - **MiniMax-M1**：`7:1` 线性注意力与全量 Softmax 注意力混合，效果对标 OpenAI o3 与 DeepSeek-R1；全线性方案至今尚未在前沿大规模场景独自跑通，生产模型全为混合架构。
3. **Mamba-2 与 Gated DeltaNet 递推式（`00:11:30–00:22:25`）**
   - **Mamba-2**：$S_t = \gamma_t S_{t-1} + k_t v_t^\top$，$y_t = q_t^\top S_t + D_t v_t$（$\gamma_t$ 仅依赖当前输入 $x_t$、不依赖旧状态 $S_{t-1}$，因而保留并行/串行对偶；$D_t v_t$ 为门控残差直通项）；落地于 **Nemotron 3**（对比 Qwen 3 thinking、GPT-OSS）。
   - **Gated DeltaNet**：引入第二门控 $\beta_t$ 与键擦除投影器 $(I - \beta_t k_t k_t^\top)$，写入新键值前先沿当前键方向 $k_t$ 清除旧记忆；同构于 Fast Weight Programming 与 Test-Time Training（TTT）。
   - **Qwen3-Next / Qwen 3.5**：`3:1` Gated DeltaNet 与全注意力混合，长上下文解码吞吐显著高于 Qwen 3。
   - **混合比例权衡（ByteDance Seed / UC Santa Cruz）**：低比例 RNN 几乎无损，比例升高后长上下文 QA 稳步下降，纯 RNN 端掉点明显——本质受限于定长状态压缩与精确召回的矛盾。
4. **DeepSeek Sparse Attention (DSA)（`00:23:13–00:32:30`）**
   - 组成：轻量 **Lightning Indexer**（低维投影、低精度 $Q K^\top$ 内积 + ReLU + 词元权重）→ 选出 **top-$K$** 位置 → 仅在受控上限 $K$ 上执行全精度 Softmax 注意力。
   - 复杂度澄清：Indexer 仍需扫描全部词元对，故整体仍为 $O(N^2)$，胜在极低常数因子与受控的 $K$。
   - 训练配方：常规短上下文预训练 → 在**长上下文扩展阶段**直接外挂 DSA Indexer → 后训练；验证于 **DeepSeek-V3.2**（对标 Claude 4.5 Sonnet、Gemini 3）与 **GLM-5**。
   - 低精度权衡：FP4 全量 Softmax 易触发上溢/下溢，低精度粗筛 + 全精度值向量加权兼顾速度与数值精度。
5. **MoE 范式与规模实证（`00:34:22–00:47:23`）**
   - 核心心智模型：把 1 个 FFN 换成 4 个同尺寸 FFN + 路由，总参数量 `4x`，每次前向/反向算力仍为 `1x`（解耦参数量与 FLOPs）。
   - **Switch Transformer**（Fedus et al., 2022）：固定激活参数与计算量，增加专家数持续降低语言模型测试损失并加快收敛。
   - **OLMoE**（AI2）：训练速度约为同效果稠密模型的 `2x`；token-choice 路由验证损失更低、下游得分高于 expert-choice。
   - **Qwen 1.5-MoE**：仅激活 `2.7B` 参数，超越同期诸多 `7B` 稠密模型。
   - **词元级朴素路由**：单次线性矩阵乘，不具备“医学专家/华尔街日报专家”式高层语义分工，常见聚类为标点、符号或非英语字符集。
6. **DeepSeekMoE 架构与负载均衡梯度（`00:53:23–01:11:36`）**
   - 细粒度切分 + 共享专家：对比 GShard 风格的 `16` 个粗粒度路由专家（0 共享专家），切细并增设常驻共享专家在 TriviaQA、Natural Questions 上提升显著；OLMoE 强烈支持细粒度切分，但认为共享专家收益有限。
   - **Switch 负载均衡辅助损失**：$L_{\text{aux}} = \alpha N \sum_{i=1}^N f_i P_i$（$f_i$ 为派发给专家 $i$ 的词元占比，$P_i$ 为路由器分配给专家 $i$ 的平均概率质量）。对 $P_i$ 求导得 $\frac{\partial L_{\text{aux}}}{\partial P_i} = \alpha N f_i$——越拥挤的专家承受越强的向下梯度压力。
   - **OLMoE 消融**：去掉负载均衡损失后，训练/验证损失恶化，几乎所有词元坍塌涌入仅 `2` 个专家；加回后全部专家均匀激活。
   - **DeepSeek-V2 / V3 演进**：V2 增加设备级与通信级均衡损失；V3 引入无辅助损失的每专家在线偏置调节（保留极小防极端失衡保护项）与 Sigmoid 归一化门控。
7. **系统协同、稳定性、微调与 Upcycling（`01:11:37–01:26:13`）**
   - **硬件协同**：数据并行受限于最大批大小，模型并行受限于切分点，**专家并行（EP）**提供第三维扩展；单卡内用结构化块稀疏矩阵乘替代零散小矩阵乘。
   - **Nemotron 3 通信压缩**：共享专家保留高维，路由专家激活先降维投影再执行全对全跨卡通信。
   - **丢词元与批内随机性**：早期定长队列在热门专家溢出时静默丢词元并返回零向量，导致多用户并发推理相互挤出队列；现代 **dropless** 算子（如 **MegaBlocks**）已根治。
   - **路由稳定性（ST-MoE, Zoph et al. & OLMoE）**：路由器单独升精度至 `float32` + 路由器 **Z-loss** 压平训练尖峰。
   - **微调过拟合**：稀疏大模型在 GLUE 等小数据集上训练/验证差距巨大，对策为仅微调注意力/非 MoE 层，或扩大微调数据至约 `1.4M`（140 万）条样本。
   - **Sparse Upcycling 历史实测**：**MiniCPM** 将 `2.4B` 稠密模型扩容为 `13.4B` MoE；**Qwen 1.5-MoE** 从 `1.8B` 稠密模型扩容为 `A2.7B` MoE；如今前沿大模型多直接从零训练 MoE。
   - **DeepSeek-V3 两项收官系统特性**：**MLA**（多头潜在注意力，缓存低维潜在向量 $c_t$ 并解耦非潜在 RoPE 维度以压缩 KV Cache）与 **MTP**（多词元预测，兼具统计前瞻与内置推测解码加速）。
