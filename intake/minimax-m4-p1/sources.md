# 资料来源与事实核对 · MiniMax-M4 上集（算力约束下的底层重构：MSA2、硬件 Roofline 与极限推理底座）

## 唯一一手主文献

- **MiniMax (2026)**, *MiniMax-M4: Scaling Model Intelligence Under Compute Constraints*（本地一手原稿：`local/sources/minimax-m4/MiniMax_M4_Technical_Report.pdf`，共 78 页；本集精编覆盖 **§1–§5（pp. 1–29）**、**附录 C Table 3 & Eq 37（pp. 77–78）**，以及 **§6 导引段（p. 29）** 用于自然衔接下集 Part 2）。

## 报告内核心引用文献（按本集涉及模块整理）

- **MSA2 与稀疏注意力**：
  - Lai et al. (2026a), *MiniMax Sparse Attention* (`arXiv:2606.13392`).
  - Lai et al. (2026b), *MiniMax Sparse Attention 2: Hardware-Efficient Long-Context Modeling at Frontier Scale* (MiniMax Technical Report).
  - Shazeer (2019), *Fast Transformer Decoding: One Write-Head is All You Need* (`arXiv:1911.02150`, MQA).
  - Su et al. (2023), *RoFormer: Enhanced Transformer with Rotary Position Embedding* (`arXiv:2104.09864`); Su (2025), *VO-RoPE / Rotary Position Embedding of the Second Kind*.
  - DeepSeek-AI (2026a), *DeepSeek-V4* (`arXiv:2606.19348`, VO-RoPE & CSA); DeepSeek-AI (2026b), *DeepSeek-V4.1-Flash* (`arXiv:2609.19969`, gradient-decoupled draft); Qiu et al. (2026), *Qwen3.8-Next* (`arXiv:2608.30320`, QSA); GLM-5 Team et al. (2026), *GLM-5* (`arXiv:2602.15763`, GLM DSA).
  - Zadouri et al. (2026), *FlashAttention-4: Algorithm and Kernel Pipelining Co-Design for Asymmetric Hardware Scaling* (`arXiv:2603.05451`, SFU exponential bottleneck).
  - Peng et al. (2024), *YaRN: Efficient Context Window Extension of Large Language Models* (`ICLR 2024`).
- **原生多模态、Muon 优化器、路由与 QAT**：
  - Dosovitskiy et al. (2021), *ViT* (`ICLR 2021`, ViT-H backbone); Yu et al. (2022), *CoCa* (`arXiv:2205.01917`).
  - Jordan et al. (2024), *Muon*; Liu et al. (2025), *Muon is Scalable for LLM Training* (`arXiv:2502.16982`, `0.2·sqrt(max(m, n))` scaling); Henry et al. (2020), *Query-Key Normalization*; Amsel et al. (2026), *The Polar Express* (`ICLR 2026`).
  - Wang et al. (2024), *Auxiliary-Loss-Free Load Balancing Strategy for Mixture-of-Experts* (`arXiv:2408.15664`).
  - Zhang et al. (2026a), *Attn-QAT: 4-Bit Attention with Quantization-Aware Training* (`ICML 2026`).
  - Chen et al. (2026), *The MiniMax-M2 Series* (`arXiv:2605.26494`, MTP); Cheng et al. (2026), *DSpark: Confidence-Scheduled Speculative Decoding with Semi-Autoregressive Generation* (`arXiv:2607.05147`).
- **大规模训练与容错基础设施**：
  - Chen et al. (2016) & Korthikanti et al. (2023), *Selective Activation Recomputation*; Qi et al. (2024), *Zero Bubble Pipeline Parallelism* (`ICLR 2024`, delayed wgrad).
  - Wei et al. (2026), *UltraEP* (`arXiv:2606.04101`); Zhao et al. (2025), *DeepEP*; Graham (1969), *LPT Scheduling*.
  - Tao & Huang (2025), *MagiAttention* (foundation of MagiSparse).
  - Kokolis et al. (2025), *ETTR*; Ao et al. (2026), *MGraph*; Lin et al. (2025), *What-If Straggler Replay* (`OSDI 2025`); Mohan et al. (2021), *CheckFreq*; Wang et al. (2023), *GEMINI In-Memory Checkpoints*; Wan et al. (2025a), *ByteCheckpoint*; PyTorch (2026), *Flight Recorder*; Tillet et al. (2019), *Triton*.
- **极限推理与训练配方**：
  - Zhu et al. (2025), *MegaScale-Infer* (`arXiv:2504.02263`); StepFun Team (2025), *Step-3* (`arXiv:2507.19427`); SemiAnalysis *InferenceX* (NVIDIA GB200/GB300 baseline curves in Fig 1b).
  - Hu et al. (2024), *MiniCPM / WSD Schedule*; Ouyang et al. (2022), *SFT*; Ma et al. (2026), *MOPD* (`arXiv:2606.30406`).

---

## 逐幕精确页码、图号、公式与数值核对表

### Act 1 · §1 全景与算力约束下的设计哲学（pp. 1, 3–4, Fig 1–2）
- **模型规模（p. 1）**：`2.74T` 总参数、`66B` 每 token 激活参数、`1M` token 上下文窗口、开源权重（open-weight）、原生多模态 MoE。
- **核心智能体基准（Fig 1a, p. 1）**：六大基准均创开源 SOTA：`FrontierCode-AA 2.0 = 33.0`（对比 Kimi K3.1 `25.5`、DS V4.1 `28.2`、GLM 5.3 `21.6`）、`Code Arena (WebDev) = 1725`、`Agent Arena = 1194`、`Posttrain Bench v1.2 = 38.2`、`Finance Agent v2.1 = 66.7`、`Design Arena (HTML) = 1440`。
- **华为昇腾 950DT vs 英伟达 GB300 硬件规格与推理吞吐（Fig 1b, p. 1）**：
  - HBM 容量：`144 GB` vs `288 GB`（`0.50×`）；HBM 带宽：`4 TB/s` vs `8 TB/s`（`0.50×`）；FP8 峰值：`1 PF` vs `5 PF`（`0.20×`）；FP4 峰值：`2 PF` vs `15 PF`（`0.13×`）。
  - 实测性能：`2.7T` M4 在 950DT 上达到 **`1,589 tps/chip` @ `100 tps/user`**，追平运行在 GB300 上的主流开源同行（包括更小的 `DS-V4-Pro 1.6T`、`GLM-5.3 0.75T` 以及 `2.8T` 的 `Kimi K3.1`）并全面超越全部 GB200 基线。
- **三大支柱与算力分配（pp. 3–4, Fig 2）**：
  - MSA2 + MFlashKV（运行时 KV Cache 直卸 SSD 不损延迟）；硬件感知模型与训练–推理全栈（逼近硬件功耗墙）；Scale-Out 28 个跨 7+ 领域 RL 专家 → Scale-In MOPD 蒸馏合一。
  - 算力占比：中训占预训练算力的 **`20%`**，后训练 RL（含 28 专家 + MOPD）占预训练算力的 **`21%`**；全程零 loss spike，Composite Benchmark Index 随相对 RL 算力从 `1×` 扩展至 `100×` 仍无明显饱和迹象。

### Act 2 · §2.1 MSA2 核心机制（pp. 4–7, Fig 3, Eq 1–6）
- **Shared-KV MQA & 去旋转 Value（pp. 5–6, Eq 1）**：`H_q = 128`, `H_kv = 1`, 每 token 每层仅缓存 1 个共享向量 `c_j ∈ R^{256}`（KV 占用较 MSA 降 **`4×`**，核函数算术强度提升超 1 个数量级）。RoPE 仅作用于 `d_R = 64` 维：`c_j = [c_j^R; c_j^N]`、`k_j = [R_j c_j^R; c_j^N]`、`v_j = c_j^N ∈ R^{192}`（Eq 1）。对比 VO-RoPE：BF16/FP8 下两次旋转间的离群通道产生不可逆舍入误差，在自注意位置 `j = i` 处对末尾 token 的 Value 梯度造成严重相对误差；限制 `v_j` 为 `192` 非旋转维彻底规避逆旋转且不增 KV 体积。
- **细粒度块稀疏（p. 6, Eq 2）**：MSA 使用 `B_k = 128, k = 16`；MSA2 利用 128 query head 维的算力密度解耦块大小，设为 **`B_k = 16, k = 128`**，维持 `2,048` token 注意力预算同时将选择粒度细化 **`8×`**；对比 `B_k = 1` 避免索引与 I/O 碎片化。
- **4× 压缩多头索引器（pp. 6–7, Eq 3–5）**：`H_I = 16` 索引查询头、`1` 索引键头、`d_I = 128`（其中 `d_R = 64` 用 RoPE，Eq 3）；每 `4` 个连续索引键通过可学习逐层查询 `q̂ ∈ R^{d_I}` softmax 加权池化为 1 个代表键（Eq 4），索引计算与键缓存双降 **`4×`**（每 16-token 块留 4 个压缩键）；块打分取跨头跨窗最大缩放点积（Eq 5），纯矩阵乘+max 归约零指数运算，恒含首块与局部块；训练时索引分支从主干 detach，用 KL 损失使每个索引头对齐其对应 `H_q / H_I = 8` 个主干查询头的平均注意力分布。
- **两层 Lookahead（p. 7, Eq 6）**：`m = 2`，对层 `n ≥ 2` 取层 `n - 2` 注意力之后、MoE 之前的残差流 `x'_{n-2}` 经 `RMSNorm_n` 送入索引器（层 `0, 1` 用自身 `x_n`），提供 **2 个 MoE 块 + 1 个注意力块** 的重叠调度窗口。

### Act 3 · §2.2–§2.4 原生多模态、10 步 Muon、视觉路由与 FP4 QAT（pp. 7–11, Fig 4–5, Eq 7–10, Table 3 & Eq 37 pp. 77–78）
- **MiniMax ViT（pp. 7–9, Fig 4）**：动态分辨率保持长宽比并对齐 `28` 像素倍数（`14×14` patch + `2×2` 合并）；ViT-H 规格约 **`631M`** 参数、`32` 层、GELU、pre-LN、线性层含 bias、无绝对位置编码、无 CLS token；段内双向自注意力，单图为 1 段，视频每段至多 `F_max = 4` 压缩帧（≤ `8` 采样输入帧），段间零跨界。
- **3D RoPE（p. 8, Eq 7）**：每 `80` 维注意力头按 **`26 + 26 + 26 + 2`** 分配给 `(t, h, w)` 与 2 维不变通道，频率 `θ_j = 10000^{-2j/26}, j = 0..12`；时间索引每段归零重启。
- **时空双压缩（pp. 8–9, Eq 8）**：输入端相邻 2 帧配对（静图自复制、奇数帧复制末帧）经无偏置 `2×14×14` 线性投影（等价 3D 卷积）；输出端按 `(t, h_blk, w_blk, h_m, w_m)` 序列化经两级 GELU MLP `z_i = MLP_proj(h_i)` 与 `e_m = MLP_merge([z_{4m}..z_{4m+3}])`，相对每帧 `14×14` patch 实现图像 **`4×`**、视频成对帧 **`8×`** 词元压缩。
- **Muon 与 10 步 Newton–Schulz（pp. 9–10, Fig 5; pp. 77–78, Table 3 & Eq 37）**：更新缩放 `0.2·sqrt(max(m, n))` 对齐 AdamW 的 `~0.2` RMS + per-head QK-Norm；Embedding、LM Head 与 ViT 保持 AdamW；按语义矩阵边界拆分（QKV 按头、MLP `fc1` 拆 `gate`/`up`、MTP 融合投影拆 embed/hidden、MSA2 index-Q 按头）；10 步五次 Newton–Schulz `X_k = a_k X_{k-1} + b_k(X_{k-1}X_{k-1}^T)X_{k-1} + c_k(X_{k-1}X_{k-1}^T)^2 X_{k-1}`（Eq 37，Table 3 系数如 Step 1 `4.7325, -12.3350, 8.7963`，Step 4–7 `3.6404, -4.5833, 1.7338`，Step 10 `2.0, -1.5, 0.5`）可将低至 **`10⁻⁵`** 的归一化奇异值拉近 `1`，同时在 `1` 附近保持与 Polar Express / DeepSeek-V4 同等 TF32 精度。
- **模态分离 MoE 路由（pp. 9–10, Eq 9–10）**：文本用有状态偏置 `TopK_e(s_{i,e} + b_e, k)` 与无偏置重归一化（Eq 9）+ 有界符号不平衡计数器；视觉用 **Block-Wise Expert Choice**（Eq 10），在每个最大连续视觉块 `B` 内各专家独立选 top `c_B = min(ceil(k|B|/E), |B|)` token 并按 token 跨专家归一化，封顶视觉负载、零因果泄漏，且仅文本 token 贡献 `b_e` 与辅助均衡损失。
- **QAT 与草稿模型（pp. 10–11）**：自 **1M** 中训起全程启用一致 QAT（路由 MoE 线性层用无随机 Hadamard 的 1D 块缩放 **FP4** + 融合 per-token 缩放打包，BF16 反向反量化操作数；注意力与共享专家线性层用 **FP8**；稀疏注意力用无块缩放 **FP8 E4M3** qkv + Attn-QAT 风格概率 `P` 重演；索引器 Q/K 经块缩放 **FP4** 量化后再反量化做 BF16 打分）。单 MTP 加速预训练收敛，1M 起换为 **5 层稠密 DSpark** 草稿模型且梯度不回传主干；YaRN 扩展频率但不启用注意力温度缩放。

### Act 4 · §3.1 MSA2 硬件 Roofline 与 4 KiB SSD 对齐（pp. 11–14, Fig 6, Eq 11–17）
- **Q/KV 头比（p. 12, Eq 11–12）**：`F_MMA = 2 H_q N k B_k (d_k + d_v)`，`IO = H_q N (s_Q + s_O) + H_kv N k B_k s_KV`；KV 读取主导时 `F_MMA / IO ≈ 2 G (d_k + d_v) / s_KV`，取 `G = 128`。
- **头维与 SFU 指数墙（pp. 12–13, Eq 13）**：`N_exp = H_q N k B_k`，`F_MMA / N_exp = 2(d_k + d_v)`；权衡 SFU 指数摊薄与反向片上缓存瓦片尺寸，取 `d_h = 256`。
- **Q-outer vs KV-outer 反向 IO（p. 13, Eq 14–16）**：Q-outer 流量与 `B_k` 无关，KV-outer 重复读 `Q, dO` 与原子写 `dQ` 按 `1 / B_k` 放大；内循环操作数读取比 **`IO^{KV-outer}_{read Q,dO} / IO^{Q-outer}_{read K,V} = G / B_k`**（`128 / 16 = 8×`）。
- **共享 KV 原子写削减（p. 14, Eq 17）**：Q-outer 下 FP32 `dK, dV` 原子写为内循环 K/V 读的 `4×`；共享 KV 在片上合并梯度后发单次原子累加，流量从 `8 H_kv N T (d_k + d_v)` 降至 `8 H_kv N T d_k`，缩至 **`d_k / (d_k + d_v)`**（`256 / 448 ≈ 57.1%`）。
- **4 KiB SSD 对齐与 32-bit 打包 TopK（p. 14）**：`B_k = 16, d_h = 256` 下 8-bit KV 每块正好 `16 × 256 × 1B = 4 KiB`，1:1 对齐单页 SSD 零读放大；`1M` 上下文下共 `65,536` 候选块（16-bit ID），与保序 16-bit FP16 分数打包为单 32-bit 键做原生 32-bit 比较与子组归约。
- **Fig 6 核函数相对吞吐（p. 12, p. 14, MSA = 1×）**：BF16 Forward `3.98×`（QSA `0.23×` / GLM DSA `2.32×` / V4-Pro CSA `3.57×`）；BF16 Backward `1.54×`（`0.09×` / `0.83×` / `0.96×`）；FP8 Prefill `4.48×`（`0.96×` / `2.41×` / `3.26×`）；FP8 Decode **`8.00×`**（`0.70×` / `3.88×` / `6.30×`）。

### Act 5 · §3.2 大规模训练底座（pp. 14–19, Fig 7–10, Eq 18）
- **调度器与显存优化（pp. 14–15, Fig 7a）**：ViT 与 LLM 解耦（ViT 全卡复制，LLM 前跑 ViT 前向、后重算跑 ViT 反向并与 DP all-gather/grad-reduce 重叠）；LLM 采用交错 **Combined-1F1B**（Fig 7a 展示 `PP=4, VPP=2, 8` 微批）+ EP + CP；选选择性重算而非激活卸载（免与 RDMA MoE dispatch/combine 抢带宽），用毕即释缓冲并限制 cooldown 主机提交前瞻。
- **UltraEP 实时冗余专家（pp. 15–16, Fig 7b）**：每微批每层按精确门控后负载复制热专家；异步权重同步移至配对注意力前向并用 per-peer release/acquire 协议确认；副本梯度归约经 GPU **DMA 拷贝引擎** + 异步块拷贝本地归约（支持延迟 wgrad），取消跨卡清空等待。
- **三级级联 ViT 负载均衡（pp. 16–17, Fig 8）**：Tier 1（DP 级：加载前仅凭元数据按估耗重分整样本 + 轮转跨节点破平）→ Tier 2（单图级：二次复杂度 `Cost ≈ p + α·p²` 驱动最小堆 **LPT** 迁移单图）→ Tier 3（Token 级：虚拟 ViT-CP 仅在 **`max / mean > 1.5`** 时按需激活）。
- **MagiSparse 与 KL 反向预取（pp. 17–18, Fig 9–10）**：基于 MagiAttention，无 padding 均衡 CP；Fig 9 前反向跨分支重叠通信与计算；Fig 10 利用索引器 KL 反向仅依赖前向张量与统计量这一性质，将投影重算、K/KV 交换与稀疏重放+KL 反向前移至 MoE dispatch-backward 依赖之前，掩盖 MoE 阻塞等待。
- **训练稳定性与 MGraph 容错（pp. 18–19, Eq 18）**：`T_lost = T_detect + T_diagnose + T_restart + T_reload`；三层遥测（硬件/中间件含 `py-spy` 与 PyTorch Flight Recorder/应用层全局时钟对齐事件剖析）+ 技能化 **LLM Agent** + **MGraph** 全卡依赖图关键路径与 **what-if 重放**；容器预编 C++ 扩展、共享 Triton 缓存、节点级单次索引加载、页缓存预取 + 固定 **`/dev/shm`** 缓冲异步检查点（避免可扩展分配器下跨进程 GPU 共享开销）。

### Act 6 · §3.3.1–§3.3.3 国产超节点、MFlashKV 与 AFD 解耦（pp. 20–24, Fig 11–12, Eq 19–20）
- **真武 M890 / 昇腾 950DT 三大优化（pp. 20–21）**：
  1. 投机在线 Softmax：利用 TopK 降序输出与在线 Softmax 参考值 `m` 不变性，省去逐块 max 归约与输出重缩放，违例回退保精度，MSA2 核提速 **`~10%`**。
  2. 2 层 Lookahead 索引器独立卡部署：超节点卡间通信极快导致传统重叠收益有限，拆分索引器到独立设备组并行前跑，端到端延迟降 **`~10%`**、吞吐损失 **`<2%`**。
  3. 融合计算与通信的 TP QK/O GEMM：预处理与跨卡通信重叠，QK GEMM 融合跨 rank/tile 同步后 per-head RMSNorm + RoPE + FP8 量化 + KV 写，O GEMM 融合 reduce-scatter 省去 HBM 往返，端到端延迟降 **`~8%`**。
- **MFlashKV（pp. 21–22, Fig 11）**：冷历史存本地/远端 SSD，HBM 仅留压缩索引、固定 sink/局部块与缓存历史块；基于 Eq 6 提前去重规划并保留 `4 KiB` 受保护 HBM 槽（prefill 预热 decode 缓存）；**GPU 驱动无每 I/O CPU 处理异步 I/O**（独立 Submission 核发读即退、零常驻轮询核，Completion 核于注意力前校验可见性）。
- **AFD 注意力–FFN 解耦（pp. 22–24, Fig 12, Eq 19–20）**：
  - SwiGLU 路由专家 `h = 7,168, f = 5,120`，FP4 激活流量 `c = β_4 h + 2 β_4 f + 2 h`，算术强度 **`I_FFN(n_e) = (6 h f n_e) / (3 β_4 h f + c n_e) = I_max n_e / (n_e + n_{1/2})`**（Eq 19）。
  - 聚合负载 **`n^{AFD}_e = s K b (R_A / g) / E ≈ b R_A / (12 g)`**（Eq 20，`K = 4, E = 384`）；流水线间隔 `max(T_A, T_F, T_C)`。
  - 四项协同优化：跨微批共享专家融合（注意力卡本地共享专家跨微批合并单 GEMM）、小批 MSA2 核 + **INT8 Combine**（通信减半）、两级均衡、以及 **EP16** FFN 组（Fig 12：EP8 翻倍权重读取延迟；INT8 Combine 交叉点在 FFN 抵达算力屋顶前即到来且 EP8/16/32 单专家极限相同，EP32 不增单专家有效批次却折半交叉时间，迫使注意力微批缩水跌出高效饱和区）。

### Act 7 · §3.3.4–§3.3.5 & §4–§5 功耗墙、Fast MegaEngine 与 24K→1M 演进（pp. 23–29, Fig 13）
- **功耗墙与跨算子功耗外部性（pp. 23–25）**：消除停顿与气泡后持续 prefill 先撞功耗墙而非算力屋顶；快速瞬时保护 + 慢速多窗累积控制双时间尺度共享频率状态，高功耗 QKV/O 投影拖慢下游 MSA2/MoE；等时低功耗占位消融令下游原样算子提速 **`~10%`**（超直接跳过投影）。
- **功耗感知编程（pp. 24–25）**：`P_dyn ∝ f_clk^κ (κ > 2)` 推出 `E_op ∝ f_clk^{κ-1}`；顺应硬件降频优于硬限资源或串行化（硬限令受限核自身慢 **`60%–150%`**）；通过瓦片排序、数据布局变换与协同复用降低 O 投影 `E_op` 释放功耗预算，多层 prefill 延迟降近 **`6%`**（过半收益来自更快的下游算子）；通信在关键路径时主动降并发计算流占用；端到端 **ABBA** 交替测频评估。
- **Fast MegaEngine（pp. 25–26, Fig 13）**：8 路 TP、每层 2 个持久巨核（注意力 + MoE，每计算单元 1 workgroup，生产者/消费者分工）、68 层 **136** 核链（Rank 0 上 **137** 核）由早启动依赖链驱动（2 个捕获执行图零主机同步）；核内 TP All-Reduce 向对等映射 GPU arena 推送 **16-byte epoch-tagged** 记录并单拷贝原子读取（零网格栅栏、零集合通信库）；**Rank 0 专职索引卡**存 68 层压缩索引缓存，在层 `n` 从三槽残差环取 `x'_{n-1}` 算层 `n+1` 索引，借无路由专家工作的 MoE workgroup 执行精确 **Top-128** 并推送块 ID，令 Ranks 1–7 生产者提前预取 `2,048` 召回 token。
- **§4–§5 预训练与三阶段中训（pp. 26–29）**：68 层（4 稠密 + 64 MoE，384 路由选 4 + 1 共享，`h = 7,168, f = 5,120`）、零中心 RMSNorm、QK-Norm 加 `0.1` weight decay、WSD（峰值 LR `2 × 10⁻⁵`）、CoCa→VLM ViT 迁移（`0.1×` LR）、`24K` 起步稀疏预训练；中训经清洗/去重/去污染/回合级改写与缺陷回合损失掩码，覆盖 6 大智能体垂类（Coding、Cowork、CUA、Design、RSI、Cyber）、数十外部脚手架（Claude Code、Codex、OpenCode、Pi、WorkBuddy + MiniMax Code）与 5 档显式推理力度（`low, medium, high, xhigh, max`）；三阶段中训（YaRN 始终相对 `24K` 基线不叠加、每阶段重置优化器）：Stage 1 `24K → 192K`（升温+线性衰减）、Stage 2 `192K → 1M`（恒定 LR + QAT + 5 层 DSpark）、Stage 3 ChatML SFT（短升温+余弦衰减），自然衔接下集 Part 2（§6 MSynth / 28 专家 RL / MOPD / Forge）。
