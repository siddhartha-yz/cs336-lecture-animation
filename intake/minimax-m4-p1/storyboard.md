# 分镜 · MiniMax-M4 上集（算力约束下的底层重构：MSA2、硬件 Roofline 与极限推理底座）

> **体量与风格**：7 幕 · 84 镜 · 约 46 分钟完整 3Blue1Brown 深度正片（覆盖 MiniMax-M4 技术报告 §1–§5、pp. 1–29 与附录 C Table 3 pp. 77–78）。严格遵守 `VISUAL_CONSTITUTION_v2.md` 与 `pipeline/check_palette.py`（纯黑底 `#000000` + 16+1 标准 3B1B 色板），**英文原声 (`Orus`) + 1:1 逐句全译中文字幕 + 画面关键术语中英对照（#345 自然阿拉伯数字）**。A 类纯数据几何体采用高不透明度实心填充（`fillOpacity: 0.78~0.92` + `1px~1.5px #FFFFFF` 锐边），B 类载字容器采用通透琉璃（`fillOpacity: 0.32~0.40` + `2px` 高饱和描边 + `#FFFFFF` 纯白字），全程零圆角卡片、零 3D 立方体、零汉字描边动画；全片严格控制仅 3 张浅米白 `#F2F1EC` 文献切面（Act 2 / Act 4 / Act 6，跨幕间距均 `>= 13 min >> 5 min`）。

---

## Act 1 · 算力约束下的设计哲学：从 HBM 墙到国产超节点追平 GB300 · Scaling Intelligence Under Compute Constraints

1. **`m4_compute_constraints_opening`**（Act 1.1 · `prose` · `p. 1, p. 3`）
   - **视觉装置**：纯黑 `#000000` 画布中央展开一座由 68 层扁平横条构成的模型剖面矩阵（占安全区 72% 宽），外框 `#19B5FE` 青蓝通透琉璃标示 `2.74T Total MoE`；一束亮金 `#FFD43B` 词元流穿塔而过，每层仅点亮 `4 + 1` 枚专家槽（标注 `66B Active / Token`），上方细轴线自 `0` 平滑延展至 `1M Context`。右侧并列立起双目标天平：`Open Intelligence Frontier`（`#2EC492`）与 `Intelligence / Compute`（`#FFD43B`），直观定下「算力约束下模型—系统—硬件联合重构」的开篇母题。
   - **双语锚点**：2.74T 总参数 / 66B 激活 · 2.74T Total / 66B Active | 1M 原生多模态上下文 · 1M Multimodal Context | 单位算力智能效率 · Intelligence per Compute

2. **`long_horizon_agent_hbm_wall`**（Act 1.2 · `number` · `p. 3`）
   - **视觉装置**：画布构建单卡 HBM 容量纵剖面（白色虚线顶界标 `Accelerator HBM Cap`）：底部已被厚重的 `#19B5FE` 实心权重块 `Model Weights` 占据大半；左侧一条长程智能体多回合轨迹 `Turn 1 → Turn 100+` 不断吐出 `#F25C3B` 亮橙 KV Cache 积木叠入剩余空间。随着并发请求槽 `Req 1, Req 2, ...` 横向铺开，每个请求不断膨胀的橙色 KV 柱猛然顶穿 HBM 红线，右侧并发计数器从满载骤跌并同步触发 `Online Serving` 与 `RL Rollout` 双重减速警报。
   - **双语锚点**：长程轨迹 KV 膨胀 · Growing Agent KV Cache | 权重与并发互挤 · Weights vs Concurrency | 异构 HBM 容量墙 · Heterogeneous HBM Wall

3. **`ascend_950dt_vs_gb300_specs`**（Act 1.3 · `number` · `p. 1, Fig 1b inset`）
   - **视觉装置**：左右展开四组 A 类高饱和实心对比横条（`fillOpacity: 0.86`，`1.5px #FFFFFF` 锐边，右下角 `18px` 标注 `MiniMax-M4 Fig 1b`）：灰色基准满条代表 `NVIDIA GB300`，叠加的 `#E84C5C` 珊瑚红与 `#F25C3B` 亮橙短条代表 `Huawei Ascend 950DT`——依次亮出 `HBM Cap: 144 vs 288 GB (0.50×)`、`HBM BW: 4 vs 8 TB/s (0.50×)`、`FP8 Peak: 1 vs 5 PF (0.20×)` 与 `FP4 Peak: 2 vs 15 PF (0.13×)`，让物理纸面硬件差距一览无余。
   - **双语锚点**：HBM 容量/带宽 0.50× · 144 GB / 4 TB/s | FP8 峰值 0.20× · 1 vs 5 PF | FP4 峰值 0.13× · 2 vs 15 PF

4. **`ascend_950dt_matches_gb300_question`**（Act 1.4 · `question` · `p. 1, Fig 1b`）
   - **视觉装置**：0.4s 叠化进入二维 Pareto 效率坐标系（横轴 `Per-User Speed (tps): 75–150`，纵轴 `Per-Chip Decoding Throughput (tps): 0–2.5k`，`#666666` 细轴）：先行绘出 `#B0B8C4` 虚线组 `GB200 Peers` 与 `#58C4DD` 实线组 `GB300 Peers`（`DS-V4-Pro 1.6T`、`GLM-5.3 0.75T`、`Kimi K3.1 2.8T`）；在横轴 `100 tps/user` 垂直标尺处悬停一枚闪耀的 `#FFD43B` 问号锚点 `2.74T M4 on Ascend 950DT → ?`。口播提问完全落音后定格画面，底部保留问句字幕并启动 `180f`（`3.0s`）高可见度 `#FFD43B` 金色倒计时圆弧。
   - **双语锚点**：0.50× 显存与 0.13× FP4 · 0.50× HBM & 0.13× FP4 | 100 tps/user 延迟线 · 100 tps/user Target | 国产卡如何追平 GB300？ · Match GB300 Peers?

5. **`ascend_950dt_1589_tps_reveal`**（Act 1.5 · `reveal` · `p. 1, Fig 1b`）
   - **视觉装置**：金色圆弧收束瞬间，一条炽烈的 `#E84C5C` 与 `#FFD43B` 双光晕曲线直接冲穿整片 `GB200` 基线群，稳稳钉死在 `GB300` 前沿曲线上的坐标点 **`(100 tps/user, 1,589 tps/chip)`**！右侧跳出高饱和 `#2EC492` 对比标牌：`M4 (2.74T, 950DT) = 1,589 tps/chip`，追平 `GB300` 上的更小模型并全面领先全部 `GB200` 基线（角标 `SemiAnalysis InferenceX`），视觉化证明「架构与系统协同利用率」可越级对抗峰值算力代差。
   - **双语锚点**：1,589 tps/chip 实测 · 1,589 tps/chip @ 100 tps/user | 追平 GB300 阵营 · Matches GB300 Peers | 全面超越 GB200 · Beats All GB200 Baselines

6. **`six_agentic_benchmarks_sota`**（Act 1.6 · `number` · `p. 1, Fig 1a`）
   - **视觉装置**：六宫格扁平柱状矩阵（`2 × 3`，A 类实心柱 + `#FFFFFF` 顶值标）：每格左侧 `#E84C5C` / `#FFD43B` 高亮柱展示 `MiniMax-M4` 全面领跑开源同行（`Kimi K3.1`、`DS V4.1`、`GLM 5.3`）并紧贴闭源前沿——依次精准点亮 `FrontierCode-AA 2.0: 33.0`、`Code Arena (WebDev): 1725`、`Agent Arena: 1194`、`Posttrain Bench v1.2: 38.2`、`Finance Agent v2.1: 66.7`、`Design Arena (HTML): 1440`。
   - **双语锚点**：6 项核心基准开源 SOTA · Open-Weight SOTA (6/6) | FrontierCode 33.0 / Finance 66.7 | Code 1725 / Agent 1194 / Design 1440

7. **`pillar_one_msa2_mflashkv`**（Act 1.7 · `prose` · `p. 1, p. 3`）
   - **视觉装置**：画布切换为三支柱总图的第一根支柱（左侧高饱和 `#19B5FE` 琉璃柱点亮，其余两柱微暗待命）：顶部是压缩 `4×` 的 `MSA2 Shared-KV` 窄带，下方通过 `#58C4DD` 异步预取通道直连底层大容量 `#2EC492` `SSD Cold KV Pool`，展示冷历史上下文卸至 SSD、HBM 仅驻留热索引与工作集，从而彻底拆毁 HBM 容量墙。
   - **双语锚点**：支柱 1：MSA2 + MFlashKV · Pillar 1: Model–Storage | 运行时 KV 直卸 SSD · Direct SSD KV Offload | 零延迟牺牲 · Without Latency Penalty

8. **`pillar_two_power_wall_stack`**（Act 1.8 · `prose` · `p. 1, p. 3`）
   - **视觉装置**：中央第二根 `#FFD43B` 亮金支柱点亮，展示一张自下而上的执行堆叠剖面：`Hardware Power Wall` 横线悬于顶层，下方 `MagiSparse`、`AFD`、`Power-Aware Tuning`、`Fast MegaEngine` 四枚紧密咬合的扁平模块将训练与推理负载的利用率柱一路推顶至功耗红线（标示 `Pushed to Power Wall`），右侧并行接通多款异构加速器与国产芯片池。
   - **双语锚点**：支柱 2：逼近功耗墙全栈 · Pillar 2: Power-Wall Stack | 硬件感知算子协同 · Hardware-Aware Co-Design | 异构与国产算力池 · Heterogeneous Silicon Pool

9. **`pillar_three_scale_out_scale_in`**（Act 1.9 · `prose` · `p. 3–4, Fig 2 left`）
   - **视觉装置**：右侧第三根 `#B87BFF` 紫罗兰支柱展开 `Scale-Out → Scale-In` 漏斗拓扑（对应 Fig 2 左图）：左侧单一 `SFT Cold-Start` 基座经异构多集群向外扇形裂变为 `28` 条色彩分明的领域专家轨（标出 `Coding`、`Science`、`Design`、`Computer Use`、`Agent` 等 `7+ Domains`），随后全部汇聚入中央 `#FFD43B` 亮金融合阀 `MOPD Consolidation`，输出唯一通用的 `MiniMax-M4` 模型。
   - **双语锚点**：支柱 3：先扩后收 RL · Scale-Out-then-Scale-In | 28 领域并行专家 · 28 RL Specialists (7+ Domains) | MOPD 多师蒸馏合一 · MOPD Consolidation

10. **`compute_budget_20_21_percent`**（Act 1.10 · `number` · `p. 3`）
    - **视觉装置**：水平三段式算力账本条（A 类实心填充，`1.5px #FFFFFF` 锐边）：第一段深青 `#19B5FE` 基准条标 `Pre-Training (100% · 24K Sparse from Scratch)`；紧接第二段 `#2EC492` 翠绿条精确按 `0.20` 比例标 `Mid-Training (20% · 24K→192K→1M + SFT)`；第三段 `#FFD43B` 亮金条精确按 `0.21` 比例标 `Post-Training RL + MOPD (21%)`。上方同步掠过一条极其平滑的 `#58C4DD` 全程训练损失曲线，标注 `0 Loss Spikes`。
    - **双语锚点**：24K 起步稀疏预训练 · 24K Sparse Pre-Training | 中训 20% / 后训 RL 21% · Mid 20% / RL 21% Budget | 全程零 Loss Spike · Zero Loss Spikes

11. **`non_saturating_rl_scaling_curve`**（Act 1.11 · `number` · `p. 4, Fig 2 right`）
    - **视觉装置**：复现 Fig 2 右图对数/相对算力扩展曲线（横轴 `Relative RL Compute: 1× → 20× → 40× → 60× → 80× → 100×`，纵轴 `Composite Benchmark Index: 50 → 70`）：实测数据点沿 `#E84C5C` 锐利折线从 `Small Scale` 一路陡峭攀升穿过 `Large Scale`，右端过渡为 `#FFD43B` 虚线箭头与淡金光带伸入 `Unexplored Compute Regime`，定格非饱和上升态势。
    - **双语锚点**：RL 算力非饱和收益 · Non-Saturating RL Scaling | 1× 至 100× 相对算力 · 1× to 100× RL Compute | 迈向未探索算力区 · Unexplored Compute Regime

12. **`part1_roadmap_five_layers`**（Act 1.12 · `prose` · `p. 2`）
    - **视觉装置**：全集 7 幕纵向架构总览阶梯展开：底层向上依次点亮 `Act 2: MSA2`、`Act 3: Multimodal + Muon + MoE/QAT`、`Act 4: Roofline & 4 KiB SSD`、`Act 5: Training Infra`、`Act 6: Supernode / MFlashKV / AFD`、`Act 7: Power Wall / Fast MegaEngine / 24K→1M`；顶层一道虚线光门标注 `Part 2: MSynth · 28 Experts · MOPD · Forge`，随后镜头推入第二幕 `MSA2` 入口。
    - **双语锚点**：上集 §1–§5 底层全栈 · Part 1: Arch + Infra + 1M | 7 幕逐层拆解 · 7-Act Deep Dive | 承接下集 RL 扩展 · Paving Way for Part 2

---

## Act 2 · MSA2 核心机制：共享 KV、去旋转 Value、4× 压缩索引与两层前瞻 · MiniMax Sparse Attention 2

13. **`msa_two_branch_foundation`**（Act 2.1 · `prose` · `p. 4–5, Fig 3`）
    - **视觉装置**：4s 第二幕章卡后，纯黑 `#000000` 画布展开单层 `MSA2` 双分支扁平电路图（对应 Fig 3 中下部）：左侧宽阔的 `#19B5FE` 主干 `Main Branch (Exact Softmax)`，右侧轻巧的 `#B87BFF` 旁路 `Index Branch (Block Selector)`。一段历史上下文条被切分为整齐的块格，右侧索引分支发出金色选块连线挑出稀疏子集，交由左侧主分支计算精确 Softmax，标注 `All 68 Attention Layers`。
    - **双语锚点**：全 68 层 MSA2 · MSA2 Across All 68 Layers | 轻量索引分支 · Lightweight Index Branch | 主干精确 Softmax · Main Exact Softmax

14. **`msa2_four_evolutions_overview`**（Act 2.2 · `prose` · `p. 4–5`）
    - **视觉装置**：在 `MSA v1` 瓶颈警示标（`KV Capacity`、`Arithmetic Intensity`、`Long-Context Indexing`）下方，四枚编号为 `1..4` 的通透琉璃模块依次亮起并由 `#FFD43B` 脉冲串成闭环：`1. Shared-KV MQA + Rotary-Free V`、`2. Fine-Grained B_k=16`、`3. 4× Compressed Multi-Head Indexer`、`4. m=2 Lookahead`，预告接下来十镜逐一解剖的四大演进。
    - **双语锚点**：MSA2 四项演进 · Four MSA2 Advances | 共享 KV + 细粒度块 · Shared-KV & B_k=16 | 压缩索引 + 两层前瞻 · 4× Indexer & m=2 Lookahead

15. **`shared_kv_mqa_128_to_1`**（Act 2.3 · `number` · `p. 5`）
    - **视觉装置**：主舞台构建 `H_q = 128` 对 `H_kv = 1` 的扇入几何阵列：左侧排开 128 道纤细 `#19B5FE` Query 射线（标注 `H_q = 128`），全部汇聚到右侧唯一一根 `#2EC492` 实心共享向量柱 `c_j ∈ R^{256}`（同时标注 `Shared K & V`）。右上角并排立起两枚存储体块：`MSA KV Footprint (4×)` 迅速坍缩至 `MSA2 Shared-KV (1×)`，旁侧算术强度指针猛然跃升 `>10×`。
    - **双语锚点**：H_q=128 共享 H_kv=1 · 128 Query Heads → 1 KV | 单向量 d_h=256 · One Shared c_j ∈ R²⁵⁶ | KV 显存降 4× · 4× Smaller KV Footprint

16. **`vo_rope_rounding_trap_question`**（Act 2.4 · `question` · `p. 5–6`）
    - **视觉装置**：镜头放大单枚共享向量 `c_j`：前 `64` 维旋入 `#F25C3B` `R_j` 旋转矩阵生成 `k_j`，若直接将完整 `k_j` 复用为 `v_j`，输出便沾染绝对位置相位；左侧演示 `VO-RoPE` 在输出端乘以逆旋转 `R_j⁻¹` 的理想数学抵消 `R_j⁻¹ R_j = I`。然而在两道旋转之间突然切入一枚闪烁的 `#E84C5C` `BF16 / FP8 Quantization` 窄门与一条冲天离群通道尖峰，右侧位置 `j = i` 处浮现 `#FFD43B` 问号：`Exact Cancellation Broken in BF16/FP8 → ?`。口播落音后定格并旋转 `180f`（`3.0s`）`#FFD43B` 倒计时圆弧。
    - **双语锚点**：共享向量位置污染 · Position Leakage in V | VO-RoPE 逆旋转抵消 · Inverse Rotation VO-RoPE | 低精度为何失效？ · Why Breaks in BF16/FP8?

17. **`rotary_free_value_192_reveal`**（Act 2.5 · `reveal` · `p. 5–6, Fig 3 & Eq 1`）
    - **视觉装置**：**全片第 1 张浅米白 `#F2F1EC` 文献切面**（`1px #C8C6BE` 细框，右下角 `18px` 标注 `MiniMax-M4 §2.1 · Fig 3 & Eq 1`）：上半区直观对比离群通道在 `BF16 / FP8` 两次旋转间被粗粒度尾数不可逆截断、`j = i` 自注意末尾词元 Value 梯度误差飙升；下半区高对比墨黑与钴蓝绘出 **Eq (1)** 切片图：`c_j = [c_j^R (64) ; c_j^N (192)]` → `k_j = [R_j c_j^R ; c_j^N]`（全 `256` 维 Key）而 **`v_j = c_j^N ∈ R^{192}`**（纯非旋转 `192` 维 Value），彻底省去逆旋转、零离群截断、零额外 KV 字节！
    - **双语锚点**：离群通道不可逆舍入 · Irreversible Outlier Rounding | Eq 1 去旋转 Value (192 维) · Rotary-Free v_j ∈ R¹⁹² | 全 256 维 Key 零增量 · Full 256-D Key, 0 Extra KV

18. **`fine_grained_block_sparse_eq2`**（Act 2.6 · `number` · `p. 6, Eq 2`）
    - **视觉装置**：0.4s 切回纯黑 `#000000` 画布，上下并列对比两条等长上下文检索带（总预算同为 `2,048` tokens）：上轨 `MSA v1` 仅有 `16` 枚笨重的 `#B0B8C4` 巨块（`B_k = 128, k = 16`），被迫把大量无关词元与零星关键金色脉冲打包吞下；下轨 `MSA2` 将同一条上下文切碎为 `B_k = 16` 的纤巧块格，精准点亮 `k = 128` 枚 `#FFD43B` 分散亮块，中央浮现 **Eq (2)** 与醒目标记 `8× Finer Selection · Same 2,048 Budget`。
    - **双语锚点**：B_k=16, k=128 细粒度 · B_k=16, k=128 Sparse | 维持 2,048 预算 · Same 2,048-Token Budget | 粒度细化 8× · 8× Finer Granularity

19. **`why_16_beats_token_level_1`**（Act 2.7 · `prose` · `p. 6`）
    - **视觉装置**：三栏频谱尺度对比台：左栏 `B_k = 128` 标 `Coarse (Wasted Tokens)`；右栏 `B_k = 1` 呈密密麻麻碎片红点，触发 `16× Candidate Explosion`、`Wide Index Bits` 与 `Random I/O Fragmentation` 三重红警；中央 `#2EC492` 翠绿高亮锁定 `B_k = 16` 甜点，下方规整映射出连续的 HBM 突发传输段与 `4 KiB SSD Page` 对齐框。
    - **双语锚点**：规避 B_k=1 碎片化 · Avoids B_k=1 Fragmentation | 候选池缩小 16× · 16× Smaller Candidate Pool | 连续对齐 HBM 与 SSD · Contiguous HBM & SSD

20. **`compressed_multi_head_indexer_eq3`**（Act 2.8 · `number` · `p. 6, Eq 3`）
    - **视觉装置**：镜头切入右侧 `Index Branch` 内部结构：左侧 `128` 个主分支 Query 头按每 `8` 个一组划分为 `16` 个彩色束带，对应映射到右侧 `H_I = 16` 个 `#B87BFF` 索引查询头与 `1` 个 `#58C4DD` 索引键头（`d_I = 128`，前 `d_R = 64` 维标 RoPE）。上方清晰排布 **Eq (3)**：`[q^I_{1,i}; ...; q^I_{16,i}] = RoPE(Norm(W^{IQ} x^I_i))` 与 `k^I_j = RoPE(Norm(W^{IK} x^I_j))`。
    - **双语锚点**：16 头轻量索引器 · H_I=16 Index Query Heads | d_I=128 / d_R=64 RoPE · Eq 3 Index Projection | 捕获多元检索模式 · Diverse Retrieval Patterns

21. **`four_x_key_compression_eq4`**（Act 2.9 · `number` · `p. 6, Eq 4`）
    - **视觉装置**：展开单个 `16`-token 块内的索引键池化流水线：`16` 枚 `#58C4DD` 索引键按文档边界每 `4` 枚划为一窗 `W`（共 `4` 窗）；一枚 `#FFD43B` 可学习逐层向量 `q̂ ∈ R^{128}` 扫过每窗，按 **Eq (4)** 计算 Softmax 权重 `w_j` 将 `4` 枚键加权压合为 `1` 枚饱满的 `#2EC492` 代表键 `k̄^I_W`！顶部两条进度条同步缩窄至 `1/4`：`Indexer Compute ÷ 4` 与 `Index Cache ÷ 4`，同时左侧标明 `Main Branch KV = Uncompressed`。
    - **双语锚点**：4 连续键加权池化 · Eq 4 Learned Pooling q̂ | 索引算力与缓存降 4× · 4× Compute & Cache Cut | 主干仍读无损 KV · Uncompressed Main KV

22. **`exp_free_scoring_and_kl_align_eq5`**（Act 2.10 · `prose` · `p. 6–7, Eq 5`）
    - **视觉装置**：左右分屏呈现推理打分与训练对齐：左屏演示 **Eq (5)** 推理路径——`16` 索引头与 `4` 压缩窗做纯矩阵点积，经双层 `max` 归约直接送入 `TopK_b`（首块 `Sink` 与局部块亮金常驻），全程划掉红色 `exp()` 标牌标 `Zero Exponentials`；右屏演示训练路径——索引分支用一道白色虚线剪刀 `Stop-Grad / Detached` 与主干解耦，用 `#B87BFF` `KL Loss` 箭头将每个索引头对齐至其 `8` 个主干查询头的平均注意力分布。
    - **双语锚点**：纯点积 + Max 零指数 · Eq 5 Exp-Free Scoring | 锚定首块与局部块 · Pinned Sink & Local Blocks | 8:1 分组 KL 对齐 · Detached KL Alignment

23. **`indexer_lookahead_m2_eq6`**（Act 2.11 · `reveal` · `p. 7, Eq 6 & Fig 3`）
    - **视觉装置**：纵向立起连续三层堆叠 `Layer n-2 → Layer n-1 → Layer n`（对应 Fig 3 左侧紫色 `lookahead` 跨层飞线）：从 `Layer n-2` 的 `Attn` 之后、`MoE` 之前精确抽出残差流 `x'_{n-2}`，经 `RMSNorm_n`（**Eq 6**）跨过整整两层直连 `Layer n` 索引器！一道横跨 `MoE_{n-2} + Attn_{n-1} + MoE_{n-1}` 的璀璨 `#FFD43B` 调度窗括号展开，标出 `Window = 2 MoE + 1 Attn` 用于并行重叠 EP 通信与 SSD 异步预取（层 `0, 1` 标 `No Lookahead`）。
    - **双语锚点**：m=2 两层前瞻 · Eq 6 Pre-MoE x'_{n-2} | 2 MoE + 1 Attn 窗口 · 2 MoE + 1 Attn Slack | 踢出解码关键路径 · Off Critical Path

24. **`msa2_to_multimodal_bridge`**（Act 2.12 · `prose` · `p. 7`）
    - **视觉装置**：将 MSA2 四枚模块缩收为一枚精致的 `#19B5FE` 心脏晶片嵌入 68 层主干，左侧平滑伸出一条全新的 `#2EC492` 视觉编码支流与 `#B87BFF` Muon 优化器齿轮、MoE 路由分流阀，预告第三幕从注意力核心扩展到原生多模态视觉、10 步 Muon 与 FP4 量化感知训练。
    - **双语锚点**：MSA2 四维闭环 · Four-Part MSA2 Synergy | 迈向原生多模态 · Native Vision Pathway | Muon 与模态路由 · Muon & Modality Routing

---

## Act 3 · 原生多模态、10 步 Muon、视觉路由与 FP4 QAT · Native Multimodality, 10-Step Muon & Modality-Separated MoE

25. **`native_multimodal_dynamic_28px`**（Act 3.1 · `number` · `p. 7–8, Fig 4`）
    - **视觉装置**：4s 第三幕章卡后，纯黑 `#000000` 画布展开 Fig 4 视觉通路左半段：不同长宽比的静态图与视频帧经动态缩放网格对齐至 `28 px` 整数倍（标注 `14×14 Patch × 2×2 Merge`），进入 `631M` 参数的 `32-Layer MiniMax ViT`（ViT-H 骨干，通透 `#2EC492` 琉璃柱，内标 `GELU · Pre-LN · Bias` 并划掉 `Abs Pos` 与 `CLS Token`）。
    - **双语锚点**：动态分辨率对齐 28px · Dynamic 28px Alignment | 631M 32 层 ViT-H · 631M 32-Layer MiniMax ViT | 零绝对位置编码与 CLS · No Abs-Pos / No CLS

26. **`within_segment_bidirectional_attn`**（Act 3.2 · `prose` · `p. 7–8, Fig 4`）
    - **视觉装置**：复现 Fig 4 右下 `Cross-Frame Attention` 掩码矩阵：长视频被切分为连续视觉段（每段至多 `F_max = 4` 压缩帧 = `8` 采样输入帧），单图独立成段；掩码矩阵对角线上绽放两块饱满实心块——`Segment 1 (4×4 Bidirectional)`（`#19B5FE`）与 `Segment 2 (2×2 Bidirectional)`（`#E84C5C`），块外全黑零注意力连接，底部标示 `Packed · No Padding · Zero Cross-Boundary`。
    - **双语锚点**：每段 ≤4 压缩帧 (8 帧) · F_max=4 Compressed Frames | 段内跨帧双向注意 · Within-Segment Bidirectional | 变长打包零填充 · Packed Variable-Length

27. **`three_d_rope_26_26_26_2_eq7`**（Act 3.3 · `number` · `p. 8, Fig 4 & Eq 7`）
    - **视觉装置**：将一个 `80` 维 ViT 注意力头横向剖成四段彩色实心带（`1.5px #FFFFFF` 锐边）：`26` 维 `#B87BFF` `t (Time)`、`26` 维 `#19B5FE` `h (Height)`、`26` 维 `#2EC492` `w (Width)` 与末尾 `2` 维 `#B0B8C4` `Unchanged`！上方浮现 **Eq (7)** `θ_j = 10000^{-2j/26} (j = 0..12)`，旁侧二维格栅与时间轴随坐标 `(t, h, w)` 旋转出精确相对位移，段边界处 `t` 清零重启。
    - **双语锚点**：80 维头 26+26+26+2 · 3D RoPE: 26t+26h+26w+2 | Eq 7 网格直算频率 · θ_j = 10000^(-2j/26) | 任意比例免插值 · Arbitrary Aspect Ratios

28. **`spatio_temporal_4x_8x_compression_eq8`**（Act 3.4 · `number` · `p. 8–9, Fig 4 & Eq 8`）
    - **视觉装置**：展示两级视觉词元压缩漏斗：左端输入处将相邻 2 帧配对（静图自复制、奇数帧补末帧），用 `2×14×14` 无偏置 3D 卷积框压成单张压缩帧（`2× Temporal`）；穿过 `32` 层 ViT 后，右端按 `(t, h_blk, w_blk, h_m, w_m)` 序列化将 `2×2` 邻域 4 枚 patch 经 **Eq (8)** 两级 GELU MLP `z_i = MLP_proj(h_i)` → `e_m = MLP_merge([z_{4m}..z_{4m+3}])` 压为 1 枚语言模型 token（`4× Spatial`），右侧计数牌跳出 **`Image 4× / Video 8× Reduction`** 并与文本 token 交错汇入统一 1D-RoPE 主干。
    - **双语锚点**：2×14×14 时域压缩 · 2-Frame Temporal Merge | 2×2 双 MLP 空域融合 · Eq 8 Spatial Merge | 图像 4× / 视频 8× 瘦身 · 4× Image / 8× Video Cut

29. **`muon_scaling_and_semantic_boundaries`**（Act 3.5 · `prose` · `p. 9`）
    - **视觉装置**：进入 §2.3 优化器解剖台：左区展示参数分工——主干 2D 权重矩阵走 `#FFD43B` `Muon`（缩放因子 `0.2·√max(m, n)` 匹配 AdamW `0.2` RMS + `Per-Head QK-Norm`），而 `Embeddings`、`LM Head` 与 `Pretrained ViT` 保留在 `#58C4DD` `AdamW` 轨道；右区一把金色激光刀沿 **语义矩阵边界** 切开拼接大矩阵：`QKV` 按头切分、`MLP fc1` 切分 `gate / up`、`MTP` 切分 `embed / hidden`、`MSA2 Index-Q` 按头切分，逐块独立正交化再拼回！
    - **双语锚点**：Muon 0.2·√max(m,n) 缩放 · Muon RMS 0.2 + QK-Norm | ViT/Embed/Head 留 AdamW · AdamW for Exceptions | 语义边界独立正交 · Semantic Matrix Boundaries

30. **`newton_schulz_10_step_small_sv`**（Act 3.6 · `reveal` · `p. 9–10, Fig 5; pp. 77–78, Table 3 & Eq 37`）
    - **视觉装置**：左右双联坐标图精准复现 Fig 5（对数横轴 `Input Singular Value σ`，纵轴 `Mapped Value F(σ)`）：左图区间 `10⁻⁸ → 10⁻³` 上，金色 `Polar Express (10 steps)` 与紫蓝 `DeepSeek-V4 (10 steps)` 在 `10⁻⁴` 处已陡坠归零，唯独 `#E84C5C` 亮红的 **`MiniMax-M4 (10 steps)`** 一路向左挺进至 **`10⁻⁵`** 仍将小奇异值稳稳拉近 `1.0`；右图区间 `10⁻⁵ → 1` 放大 `0.996–1.004` 展示三者在 TF32 下近 `1` 精度旗鼓相当。底部同步展示 **Eq (37)** 五次迭代式与 **Table 3** 首中末系数快照（`Step 1: 4.7325, -12.3350, 8.7963`；`Step 4–7: 3.6404`；`Step 10: 2.0, -1.5, 0.5`）。
    - **双语锚点**：自研 10 步 Newton-Schulz · Custom 10-Step NS (Table 3) | 放大 10⁻⁵ 小奇异值 · Amplifies σ Down to 10⁻⁵ | 全层恢复 0.2 RMS · Restores 0.2 Update RMS

31. **`text_routing_stateful_bias_eq9`**（Act 3.7 · `number` · `p. 9–10, Eq 9`）
    - **视觉装置**：切入 §2.4.1 MoE 路由分流器左翼 `Text Tokens`：文本词元经 Sigmoid 算出无偏置亲和力 `s_{i,e} = σ(ℓ_{i,e})`，叠加上每专家偏置 `b_e` 执行 `TopK_e(s_{i,e} + b_e, k)` 选出专家，随后严格按 **Eq (9)** 用纯无偏置 `s_{i,e}` 归一化权重 `g_{i,e}`。下方绘出一枚带上下限挡板的 `#58C4DD` 双向计数器 `Bounded Signed Imbalance Counter`：连续同向失衡则加速累加至封顶，方向反转瞬间清零回弹。
    - **双语锚点**：文本有状态偏置路由 · Eq 9 Stateful Bias b_e | 无偏置重归一化门控 · Bias-Free Weight Renorm | 有界符号不平衡计数 · Bounded Signed Counter

32. **`visual_hotspot_routing_question`**（Act 3.8 · `question` · `p. 10, Fig 3 top-right`）
    - **视觉装置**：镜头横移至右翼 `Visual Tokens`：一排高相似度的蓝色天空与网格视觉词元涌入传统 Token-Choice 路由器，全部蜂拥撞向 `Expert 2` 与 `Expert 5`，两根红色负载柱瞬间爆顶（标 `Severe Expert Hotspots`），其溢出统计还逆向污染左侧文本偏置 `b_e`！若直接改用跨全序列的 Expert Choice，又会立刻触发 `Causal Leakage` 红叉。中央浮现 `#FFD43B` 问号：`Bound Visual Load + Zero Causal Leakage → ?`。口播落音后定格并启动 `180f`（`3.0s`）`#FFD43B` 倒计时圆弧。
    - **双语锚点**：视觉词元高度同质 · High Visual Similarity | 传统路由引发热点 · Severe Expert Hotspots | 无泄漏如何封顶负载？ · Cap Load Without Leakage?

33. **`block_wise_expert_choice_eq10_reveal`**（Act 3.9 · `reveal` · `p. 10, Eq 10 & Fig 3 top-right`）
    - **视觉装置**：金色圆弧收束瞬间，序列中的每段最大连续视觉词元被一道 `#2EC492` 坚固边框锁定为独立 `Visual Block B`（对应 Fig 3 右上 `Expert Choice` 棋盘格）：在块 `B` 内，每个专家 `e` 独立反向挑选得分最高的 **`c_B = min(⌈k|B|/E⌉, |B|)`** 个视觉词元（**Eq 10**），再按词元跨选中专家归一化 `g^{EC}_{i,e}`！原本爆顶的热点红柱瞬间削平为齐整绿线，块间零因果泄漏，且右侧隔断墙标明 `Text-Only Load Stats → b_e`。
    - **双语锚点**：块级专家选择路由 · Eq 10 Block-Wise Expert Choice | 严格封顶 c_B 负载 · Hard Cap c_B = ⌈k·len(B)/E⌉ | 零因果泄漏 + 模态隔离 · Zero Leakage & Isolated b_e

34. **`qat_1m_fp4_fp8_precision_match`**（Act 3.10 · `number` · `p. 10–11`）
    - **视觉装置**：构建 §2.4.2 精度映射矩阵（顶部时间标尺锁定 `From 1M Mid-Training → SFT → RL → Serving`）：左侧 `Routed MoE Experts` 亮起 `#FFD43B` 1D 块缩放 `FP4`（标注 `No Randomized Hadamard · Fused Scale+Pack · BF16 Dequant Bwd`）；中区 `Attention & Shared Experts` 亮起 `#19B5FE` `FP8` 与无块缩放 `FP8 E4M3` 稀疏注意（反向重放缩放与舍入重构 `P`）；右区 `Indexer Q & K` 经 `FP4` 量化再反量化进 `BF16` 打分，让稀疏选块在训练期就亲历索引量化噪声！
    - **双语锚点**：1M 起全链路一致 QAT · Unified 1M→RL→Serve QAT | 路由专家 1D 块缩放 FP4 · 1D Block-Scaled FP4 MoE | 索引器 FP4 量化暴露 · FP4-Aware Indexer Scoring

35. **`dspark_5layer_gradient_decoupled_draft`**（Act 3.11 · `prose` · `p. 11`）
    - **视觉装置**：左右分屏展示草稿模型演进与位置编码：左屏前段显示 `Pre-Training` 期的单层 `#58C4DD` `MTP Module` 助推收敛，抵达 `1M` 节点后平滑切换为 `5-Layer Dense DSpark` 伴生模块——一条醒目的 `#E84C5C` 单向止回阀 `Stop-Grad` 拦住 DSpark 梯度回流，保证主干表征零扰动；右屏展示 `YaRN` 频率重缩放，并划掉 `Attention Temp Scaling`（因 MSA2 选中 `2,048` 词元数不随序列变长而膨胀）。
    - **双语锚点**：5 层稠密 DSpark 草稿 · 5-Layer Dense DSpark | 梯度解耦零扰动 · Gradient-Decoupled Draft | YaRN 省去温度缩放 · YaRN Without Temp Scaling

36. **`arch_to_hardware_roofline_bridge`**（Act 3.12 · `prose` · `p. 11`）
    - **视觉装置**：将整个第二、三幕的模型公式蓝图叠印在一块发亮的硅片矩阵计算单元（MMA）与 HBM 通道平面之上：公式纸面 FLOPs 虽已大降，硅片监控表却弹出警示灯 `Fewer Tokens ≠ Faster Kernel`，顺势推开第四幕硬件 Roofline 深度推导之门。
    - **双语锚点**：模型架构全貌定格 · Full M4 Architecture Set | 算得少不等于跑得快 · Fewer Tokens ≠ Faster | 切入硬件 Roofline · Into Hardware Roofline (Act 4)

---

## Act 4 · MSA2 硬件 Roofline 与 4 KiB SSD 页对齐 · MSA2 Hardware Roofline & 4 KiB SSD Alignment

37. **`fewer_tokens_not_faster_myth`**（Act 4.1 · `prose` · `p. 11`）
    - **视觉装置**：4s 第四幕章卡后，纯黑 `#000000` 画布展开经典 Roofline 折线图（横轴 `Arithmetic Intensity (FLOPs/Byte)`，纵轴 `Achieved TFLOP/s`）：一枚朴素稀疏注意力光点虽然砍掉了 95% token，却因为低 KV 复用、小瓦片 padding 浪费与 SFU 指数阻塞，一路向左下滑落进左侧深红的 `Memory-Bound Slope`，实测吞吐反而惨跌，确立「四维硬件对齐」推导前提。
    - **双语锚点**：选得少不等于更快 · Fewer Tokens ≠ Faster | 低复用拖垮算术强度 · Low Reuse Hurts Intensity | MMA 瓦片与 SFU 瓶颈 · MMA Tiles & SFU Limits

38. **`q_kv_head_ratio_intensity_eq11_12`**（Act 4.2 · `number` · `p. 11–12, Eq 11–12`）
    - **视觉装置**：黑板式双栏推导台：左侧依次清晰展开 **Eq (11)** 矩阵乘总算力 `F_MMA = 2 H_q N k B_k (d_k + d_v)` 与 **Eq (12)** 显存流量 `IO = H_q N (s_Q + s_O) + H_kv N k B_k s_KV`；当 KV 读取主导时，上下消去 `N k B_k` 瞬间亮出 `#FFD43B` 核心比值 **`F_MMA / IO ≈ 2 G (d_k + d_v) / s_KV`**！右侧同步展示 `G = H_q / H_kv` 滑块推至 **`G = 128`**，将 128 个查询头紧密塞满整块 MMA 瓦片行维（零 padding），光点沿 Roofline 一路攀上绿色算力平台。
    - **双语锚点**：Eq 11–12 算术强度推导 · F_MMA / IO ≈ 2G(d_k+d_v)/s_KV | G=128 拉满 KV 复用 · G=128 Maximizes Reuse | 零填充填满 MMA 瓦片 · Full MMA Tile Utilization

39. **`sfu_exponential_wall_dh256_eq13`**（Act 4.3 · `number` · `p. 12–13, Eq 13`）
    - **视觉装置**：双轨硬件演进速率对比（引用 `Zadouri et al., 2026`）：上轨 `#19B5FE` `Tensor Core / MMA Throughput`（尤其切至 FP8/FP4 后）呈火箭般暴涨，下轨 `#E84C5C` `SFU exp() Throughput` 却缓慢爬行！中央导出 **Eq (13)** **`N_exp = H_q N k B_k`、`F_MMA / N_exp = 2 (d_k + d_v)`**。下方同步拉动头维 `d_h` 滑尺：太小则撞上 `SFU Softmax Wall`，太大则反向片上寄存器/SRAM 爆仓被迫缩瓦片——指针稳稳落定在黄金平衡点 **`d_h = 256`**！
    - **双语锚点**：SFU 指数墙 · Asymmetric SFU exp() Wall | Eq 13 算力指数比 · F_MMA / N_exp = 2(d_k+d_v) | d_h=256 双向甜点 · d_h=256 Sweet Spot

40. **`backward_traversal_order_question`**（Act 4.4 · `question` · `p. 13`）
    - **视觉装置**：左右分屏拆解稀疏注意力反向传播的两种循环遍历方案：左屏 `Q-Outer / KV-Inner`（每工作组守住 1 个查询位的 `128` 头，流过选中 KV 块，片上攒 `dQ`、全局原子写 `dK, dV`）；右屏 `KV-Outer / Q-Inner`（每工作组守住 1 枚 `B_k = 16` 逻辑块，逐块重读 `Q, dO` 并全局原子写 `dQ`）。中央天平悬停 `#FFD43B` 问号：`G=128, B_k=16 → Inner Read Ratio = ?`。口播落音后定格并旋转 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧。
    - **双语锚点**：Q-outer vs KV-outer 遍历 · Two Backward Traversals | G=128 与 B_k=16 组合 · Large G & Small B_k | 内循环读流量差几倍？ · Inner Read Ratio?

41. **`q_outer_vs_kv_outer_ratio_eq14_16_reveal`**（Act 4.5 · `reveal` · `p. 13, Eq 14–16`）
    - **视觉装置**：金色圆弧收束瞬间，上下齐刷刷展开 **Eq (14)** `IO_{Q-outer}`（流量与逻辑块大小 `B_k` 完全无关！）与 **Eq (15)** `IO_{KV-outer}`（重复读 `Q, dO` 与原子写 `dQ` 均带刺眼的 `T / B_k` 因子！）。两项相除立刻爆出 `#FFD43B` 亮金 **Eq (16)**：**`IO^{KV-outer}_{read Q,dO} / IO^{Q-outer}_{read K,V} = G / B_k = 128 / 16 = 8×`**！同时右侧动画演示 Q-outer 还能用稀疏 Gather 将多枚小块拼成大 MMA 瓦片，完胜被单块 `16` 锁死瓦片的 KV-outer。
    - **双语锚点**：Eq 14–15 反向 IO 账本 · Q-Outer vs KV-Outer IO | Eq 16 精确 8× 倍率 · Inner Read Ratio = G/B_k = 8× | Q-outer 解放瓦片尺寸 · Q-Outer Unlocks Large Tiles

42. **`shared_kv_atomic_cut_eq17`**（Act 4.6 · `number` · `p. 14, Eq 17`）
    - **视觉装置**：直面 Q-outer 唯一代价：在 Eq (14) 中，FP32 `dK, dV` 全局原子读改写高达内循环 K/V 读的 `4×`（高耸的 `#E84C5C` 珊瑚红柱 `8 H_kv N T (d_k + d_v)`）！此时 MSA2 的 **Shared-KV** 再次显威：片上寄存器当场将 `dK` 与 `dV` 梯度合并为一束，仅向共享缓冲区发一次原子写——红柱按 **Eq (17)** 骤削至 `#2EC492` 翠绿柱 **`8 H_kv N T d_k`**，精确缩减为原流量的 **`d_k / (d_k + d_v) = 256 / 448 ≈ 57.1%`**（直砍 `~43%` 原子争用）！
    - **双语锚点**：FP32 原子写占 4× 读 · 4× Global Atomic Cost | 片上合并 dK+dV 单次写 · On-Chip Merge to 1 Atomic | Eq 17 降至 d_k/(d_k+d_v) · Cuts Atomic to 57.1%

43. **`decoupled_logical_vs_compute_tiles`**（Act 4.7 · `prose` · `p. 14`）
    - **视觉装置**：绘制「逻辑选择块 vs 计算瓦片」解耦机械图：左侧分散在长序列中的多枚纤巧 `#58C4DD` `16-Token Logical Blocks` 经一条平滑 `#FFD43B` `Sparse Gather` 漏斗自动紧凑拼接，装入右侧一枚硕大饱满的 `#2EC492` `Large MMA Compute Tile` 送入矩阵核，直观展现「细粒度语义选择」与「粗粒度硬件计算」如何鱼与熊掌兼得。
    - **双语锚点**：逻辑块与计算瓦片解耦 · Logical vs Compute Tiles | 稀疏聚合装满大瓦片 · Sparse Gather Packing | 兼顾细粒度与高吞吐 · Fine Selection + Full MMA

44. **`ssd_4kib_page_alignment_magic`**（Act 4.8 · `number` · `p. 14`）
    - **视觉装置**：画布中央上演极具美感的整数字节对齐推导：横向展开一枚 `B_k = 16 tokens` × 纵向 `d_h = 256 dims` × 深度 `1 byte (8-bit KV)` 的实心矩阵片，乘积光标一闪定格 **`16 × 256 × 1 B = 4,096 B = 4 KiB`**！下方一块标着 `4 KiB NVMe SSD Page` 的物理存储页槽严丝合缝卡住该矩阵片，左右两侧 `Read Amplification` 仪表盘归零亮出 `#2EC492` `1.0× Exact Alignment · Zero Waste`！
    - **双语锚点**：16 × 256 × 1B = 4 KiB · Exact 4,096-Byte Block | 1:1 对齐单页 SSD · Aligns 1:1 with 4 KiB Page | 彻底消除读放大 · Zero Read Amplification

45. **`topk_65536_32bit_packed_keys`**（Act 4.9 · `number` · `p. 14`）
    - **视觉装置**：展示 `1M`-token 下的极速 TopK 位级打包艺术：顶部算式 `1,048,576 ÷ 16 = 65,536 Candidates` 点亮精确的 `2¹⁶` 整数标尺；中央绘出一根锐利的 `32-bit Native Key` 比特条——高 `16 bits` 为保序编码的 `#FFD43B` `FP16 Score`，低 `16 bits` 为 `#19B5FE` `Block ID (0..65,535)`！多根 32-bit 键直接滑入 GPU 原生 `32-bit Compare & Subgroup Reduction` 比较树，一次指令同时完成分数排序与 ID 携带。
    - **双语锚点**：1M 下精确 65,536 块 · 65,536 Blocks @ 1M Context | 16-bit 分数 + 16-bit ID · Order-Preserving 32-Bit Pack | 原生 32-bit 子组归约 · Native 32-Bit TopK

46. **`msa2_kernel_throughput_fig6_paper`**（Act 4.10 · `reveal` · `p. 12 & p. 14, Fig 6`）
    - **视觉装置**：**全片第 2 张浅米白 `#F2F1EC` 文献切面**（`1px #C8C6BE` 细框，右下角 `18px` 标注 `MiniMax-M4 §3.1 · Fig 6 & Eq 14–17`）：精准复现 Fig 6 四组五柱实测吞吐对比（基准 `MSA = 1×`，对比 `QSA`、`GLM DSA`、`V4-Pro CSA`、`MSA`、`MSA2`）：亮红实心柱 `MSA2` 在全部四项负载横扫第一——**`BF16 Forward: 3.98×`**、**`BF16 Backward: 1.54×`**、**`FP8 Prefill: 4.48×`**，以及一骑绝尘的 **`FP8 Decode: 8.00×`**（对比 CSA `6.30×`、DSA `3.88×`、QSA `0.70×`）！
    - **双语锚点**：BF16 前向 3.98× / 反向 1.54× · 3.98× Fwd / 1.54× Bwd | FP8 Prefill 4.48× · 4.48× FP8 Prefill | FP8 Decode 8.00× · 8.00× FP8 Decode (Fig 6)

47. **`roofline_lessons_four_knobs`**（Act 4.11 · `prose` · `p. 11–14`）
    - **视觉装置**：0.4s 切回纯黑 `#000000` 画布，将四枚硬件旋钮拼成一座精密的四联控制盘：`G = 128`（KV 复用）、`d_h = 256`（SFU 平衡）、`Shared-KV Q-Outer`（`8×` 读减 + `57.1%` 原子写）、`B_k = 16`（`4 KiB` 页 + `32-bit` TopK），每拧动一枚旋钮，下方 Roofline 实测效率条便稳步推进至巅峰。
    - **双语锚点**：四维硬件旋钮联动 · Four Co-Design Knobs | 从寄存器到 SSD 页 · From Registers to SSD Pages | 算力内存全面对齐 · Full Hardware Alignment

48. **`kernel_to_cluster_training_bridge`**（Act 4.12 · `prose` · `p. 14`）
    - **视觉装置**：镜头自单核 Roofline 急速拉远，将发亮的 MSA2 核嵌入千卡级多模态 MoE 训练集群晶格——然而晶格中突然闪出几处刺眼的红斑：`MoE Hotspots`、`ViT Skew`、`CP Comm Stalls` 与 `Node Failures`，顺势切入第五幕大规模训练底座。
    - **双语锚点**：单核快不等于集群快 · Kernel Speed ≠ Cluster MFU | 多模态 MoE 同步瓶颈 · Multimodal Sync Bottlenecks | 进入训练底座 · Into Training Infra (Act 5)

---
## Act 5 · 大规模训练底座：Combined-1F1B、UltraEP、三级视觉均衡、MagiSparse 与 MGraph 容错 · Large-Scale Training Infrastructure

49. **`decoupled_vit_combined_1f1b_fig7a`**（Act 5.1 · `prose` · `p. 14–15, Fig 7a`）
    - **视觉装置**：4s 第五幕章卡后，纯黑 `#000000` 画布精准复现 Fig 7(a) 四行训练调度甘特图（`Rank 0..3`, `PP = 4, VPP = 2, 8 Micro-Batches`）：最左端全卡先齐刷刷跑完 `#2EC492` `ViT fwd`（视觉与 LLM 彻底解耦）；中段进入 LLM 交错 `Combined-1F1B`（暖机红块 → 稳态上红下蓝合并 `F&B` 砖 → 冷却蓝块）；右端先重算再跑 `ViT bwd` 并与 LLM 的 DP `All-Gather / Grad-Reduce` 完美重叠，最后落入 `Optimizer Step`。
    - **双语锚点**：ViT 与 LLM 解耦调度 · Decoupled ViT Execution | 交错 Combined-1F1B · Interleaved Combined-1F1B | 重叠参数同步与梯度归约 · Overlapped DP Collectives

50. **`selective_recompute_over_offload`**（Act 5.2 · `prose` · `p. 15`）
    - **视觉装置**：左右对比两条显存压降路线：左轨 `Activation Offloading` 将激活沿 PCIe 推向主机内存，瞬间与同链路上奔涌的 `#E84C5C` `RDMA MoE Dispatch / Combine` 剧烈撞车堵死互连带宽；右轨 `#2EC492` `Selective Recomputation` 零主机搬运，辅以四道精准的内存即时回收火花（`MoE Acts`、`FC1 Outputs`、`EP Buffers`、`Perm Grads` 用毕即释）以及 cooldown 期 `Bounded Host Submission Lookahead` 闸门，将显存峰值压成平直低谷。
    - **双语锚点**：选择性重算胜过卸载 · Selective Recompute > Offload | 避开 RDMA 互连争抢 · Protects MoE RDMA BW | 即用即释 + 冷却限流 · Immediate Free & Bounded Lookahead

51. **`ultraep_async_weight_and_dma_fig7b`**（Act 5.3 · `number` · `p. 15–16, Fig 7b`）
    - **视觉装置**：镜头拉近 Fig 7(b) 单层 `Combined F&B` 内部三轨并行图（`Micro-Batch 6 Fwd` 重叠 `Micro-Batch 1 Bwd`）：上轨 `Compute Stream` 流畅接力 `Attn Fwd → MLP Bwd → MLP Wgrad → MLP Fwd → Attn Bwd → Attn Wgrad`；中轨 `DeepEP Comm Stream` 并行穿梭 `Combine / Dispatch`；下轨 `#FFD43B` `UltraEP Stream (Copy Engines)` 在 `Attn Fwd` 期间异步推送热专家副本权重（经 `Per-Peer Release/Acquire` 仅在 `Expert GEMM` 前等待），随后借 **GPU DMA 拷贝引擎 + 异步块拷贝** 在 `Attn Bwd` 下方极低算力完成副本梯度归约（兼容延迟 `wgrad`），并彻底斩断造成长尾阻塞的跨卡清空等待！
    - **双语锚点**：UltraEP 异步权重同步 · Async Replica Weight Sync | DMA 拷贝引擎低算力归约 · Copy-Engine Grad Reduction | 零跨卡清空长尾等待 · Eliminates Tail Wait

52. **`vit_three_tier_load_balance_fig8`**（Act 5.4 · `number` · `p. 16–17, Fig 8`）
    - **视觉装置**：三栏递进动画完整演绎 Fig 8 三级级联 ViT 负载均衡（`Rank 0..3`，虚线标均值线）：左栏 `Tier 1 · DP Level` 加载前仅凭元数据重分整样本（含步间轮转跨节点破平），将堆积在 `Rank 0` 的巨图 `B` 与多图 `A` 初步打散；中栏 `Tier 2 · Image Level` 按二次复杂度 `Cost ≈ p + α·p²` 用最小堆 **LPT** 将样本 `A` 的单张图片精细挪到空闲 `Rank 2, 3`；右栏 `Tier 3 · Token Level` 检测残余巨图 `B` 满足 **`max / mean > 1.5`**，当场按需激活虚拟 **`ViT-CP = 2`** 沿 token 切开 `B` 压平全部四柱（其余无偏斜组标 `No CP` 零常驻开销）！
    - **双语锚点**：Tier 1 元数据重分整样本 · DP-Level Sample Reassign | Tier 2 二次代价最小堆 LPT · Image LPT (p + α·p²) | Tier 3 max/mean > 1.5 启虚拟 CP · Adaptive ViT-CP (>1.5)

53. **`magisparse_cp_dual_branch_overlap_fig9`**（Act 5.5 · `prose` · `p. 17, Fig 9`）
    - **视觉装置**：上下双面板复现 Fig 9 `MagiSparse`（基于 `MagiAttention`）无填充长上下文 CP 重叠时间轴：上面板 `Forward` 显示 `Compute` 轨的 `Main Q/K/V Proj` 完美遮住 `Transfer` 轨的 `Index K Exchange`，随后的 `Index Scoring + TopK` 完美遮住 `Main KV Exchange`；下面板 `Backward` 展示跨分支交叉掩护——`Main` 与 `Index` 的历史交换和 `Main dKV / Index dK` 归约分别隐伏在对侧分支的反向计算砖正下方！
    - **双语锚点**：MagiSparse 无填充 CP · Padding-Free MagiSparse CP | 前向跨分支通信隐藏 · Forward Dual-Branch Overlap | 反向交叉掩盖归约 · Backward Cross-Branch Overlap

54. **`moe_stall_kl_prefetch_question`**（Act 5.6 · `question` · `p. 18, Fig 10a`）
    - **视觉装置**：复现 Fig 10(a) 交错 `Combined-1F1B` 下的跨节点阻塞态：底层 `MoE Comm` 轨一条漫长的 `#E84C5C` `MoE Dispatch Backward` 通信砖横贯中段；顶层 `Compute` 轨跑完 `MLP Forward` 后竟落入一大片灰色虚线空洞 **`Wait for MoE`**，紧接着 `Main KV Exchange` 又逼出第二处空洞 **`Wait KV`**！画面将右侧的 `#B87BFF` `Indexer KL Backward` 砖标出亮金问号：`Why Must KL Wait for MoE Dispatch-Bwd?`。口播落音后定格并启动 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧。
    - **双语锚点**：MoE 反向分发阻塞 · Exposed MoE Dispatch Wait | 算力空等下游梯度 · Idle Compute Bubble | KL 反向非得等 MoE 吗？ · Must KL Wait for MoE?

55. **`kl_backward_prefetch_fig10_reveal`**（Act 5.7 · `reveal` · `p. 18, Fig 10b`）
    - **视觉装置**：金色圆弧收束瞬间，一道 `#FFD43B` 因果剪刀剪断 `Indexer KL Backward` 与下游注意力的虚假连线——亮牌揭晓 **`KL Backward Depends ONLY on Forward Tensors & Saved Stats`**！下方平滑变形为 Fig 10(b) 重排甘特图：`Main/Index QKV Recompute` 提前打头阵，`Main KV & Index Exchange` 完美藏入 `MLP Forward` 腹下，`Sparse Attn Recompute + Indexer KL Backward` 严丝合缝塞满整个 `MoE Dispatch Backward` 通信窗口，两处灰色空洞瞬间归零！
    - **双语锚点**：KL 仅依赖前向张量 · Forward-Only KL Dependency | 前移 KV 交换与 KL 反向 · KL Backward Prefetch | 彻底填平 MoE 阻塞空洞 · Zero Exposed MoE Wait

56. **`cluster_failure_tlost_eq18`**（Act 5.8 · `number` · `p. 18–19, Eq 18`）
    - **视觉装置**：切入 §3.2.4 大规模集群稳定性面板：千卡网格中随机闪烁四类日常故障灯——`EP/Collective Timeout`、`ECC Error`、`Numerical NaN` 与隐秘的 `Silent Data Corruption (SDC)`；每次中断触发上方一条四色串联耗时条，逐段展开 **Eq (18)**：**`T_lost = T_detect`（`#E84C5C`）`+ T_diagnose`（`#F25C3B`）`+ T_restart`（`#FFD43B`）`+ T_reload`（`#19B5FE`）**，右侧同步关联集群有效训练时间比 `ETTR` 仪表盘。
    - **双语锚点**：常规故障与静默错算 · Routine Faults & SDC | Eq 18 故障损耗分解 · T_lost = Detect+Diag+Restart+Reload | 守护集群有效工时 · Sustaining High ETTR

57. **`three_layer_telemetry_stack`**（Act 5.9 · `prose` · `p. 19`）
    - **视觉装置**：自底向上点亮三层全栈遥测透视塔（专攻 `T_detect` 极速压缩）：底层 `#29ABCA` `Hardware Layer`（GPU/链路/节点故障巡检与 `Fail-Slow` 慢节点捕捉）；中层 `#58C4DD` `Middleware Layer`（集合通信与 EP 探针、`py-spy`、GPU 核调试器、进程退出后仍留存挂死现场的 `PyTorch Flight Recorder`）；顶层 `#2EC492` `Application Layer`（结构化日志 + 全局统一时钟对齐的逐卡逐算子事件剖析）。
    - **双语锚点**：硬件层慢节点巡检 · Hardware Fail-Slow Detection | 中间件飞行记录仪 · Middleware & Flight Recorder | 全局时钟逐卡剖析 · Global-Clock App Profiling

58. **`llm_agent_and_mgraph_whatif`**（Act 5.10 · `reveal` · `p. 19`）
    - **视觉装置**：展示 `T_diagnose` 的自动化破局：左侧一名 `#B87BFF` `Diagnostic LLM Agent`（内置可复用诊断技能库）自动拉取三层遥测并驱动右侧核心引擎 **`MGraph`**——一张覆盖全集群共享拓扑模板的全卡执行依赖有向图！图中 `Rank 17` 到 `Rank 63` 全都泛红告警（看似全员卡顿），`MGraph` 沿关键路径执行 **`What-If Replay`**（将嫌疑算子耗时重置为健康基线重演），瞬间熄灭所有无辜受害者红灯，精准锁定唯一真凶 `Degraded Root-Cause GPU`！
    - **双语锚点**：技能化诊断 LLM Agent · Skill-Encoded Diagnostic Agent | MGraph 全卡依赖图 · MGraph Dependency Analyzer | What-If 重放剥离受害者 · What-If Replay Isolates Root Cause

59. **`fast_recovery_devshm_async_ckpt`**（Act 5.11 · `prose` · `p. 19`）
    - **视觉装置**：左右双轨压缩 `T_restart` 与 `T_reload`：左轨五连发冷启动加速——`Prebuilt C++ in Container`、`Shared Triton & Autotune Cache`、`Once-Per-Node Index Fetch`、`Page-Cache Checkpoint Prefetch` 与 `Collective/JIT Warm-Up`；右轨演绎零阻塞异步检查点——训练仅在参数与优化器状态拷入节点本地固定 **`/dev/shm`** 内存缓冲的极短瞬间停顿，随即把缓冲句柄交给后台进程异步刷盘，彻底绕开可扩展分配器下的高昂跨进程 GPU 共享，支撑更高频存盘与更少回退损失。
    - **双语锚点**：五重极速重启缓存 · Prebuilt C++ & Shared Triton | 固定 /dev/shm 内存层 · Pinned /dev/shm Async Tier | 绕开 GPU IPC 高频存盘 · Frequent Low-Loss Checkpoints

60. **`training_to_inference_bridge`**（Act 5.12 · `prose` · `p. 20`）
    - **视觉装置**：训练底座四根支柱（`Combined-1F1B + UltraEP`、`3-Tier ViT`、`MagiSparse + KL Prefetch`、`MGraph + /dev/shm`）稳稳托举起高 `MFU` 与高 `ETTR` 标牌；随后画布水平翻转，从训练集群切向同样吞噬海量算力的极限推理世界——国产超节点、`MFlashKV` 与 `AFD` 解耦蓄势待发！
    - **双语锚点**：高 MFU 与高 ETTR 底座 · High MFU & High ETTR | 转向极限推理战场 · Pivot to Inference Stack | 国产超节点与 SSD 卸载 · Supernodes, MFlashKV & AFD (Act 6)

---

## Act 6 · 极限推理底座（上）：国产超节点算子、MFlashKV 与 AFD 解耦 · Inference Engine I: Domestic Supernodes, MFlashKV & AFD

61. **`domestic_supernode_landscape`**（Act 6.1 · `prose` · `p. 20`）
    - **视觉装置**：4s 第六幕章卡后，纯黑 `#000000` 画布展开国产超节点物理特征面板（`Zhenwu M890` 与 `Ascend 950DT`）：芯片间以高亮度 `#58C4DD` 宽幅高速互连总线相连，算力与显存带宽比例紧凑平衡；上方点亮三枚针对关键路径与算子开销的手术刀徽章——`1. Speculative Online Softmax`、`2. Standalone Lookahead Indexer`、`3. Fused TP QK/O GEMMs`。
    - **双语锚点**：真武 M890 / 昇腾 950DT · Zhenwu M890 & Ascend 950DT | 极速卡间互连特征 · Ultra-Fast Supernode Fabric | 三大关键路径算子优化 · Three Critical-Path Optimizations

62. **`speculative_online_softmax_10pct`**（Act 6.2 · `number` · `p. 20`）
    - **视觉装置**：动态演示 `TopK` 降序排放的稀疏 KV 块序列（`Block 1 (Highest Score) → Block 2 → ... → Block 128`）：`Block 1` 几乎每次都已握住全局真实最大值 `m`！利用在线 Softmax 分子分母同享参考值 `m` 的数学不变性，核函数直接投机累加 `P = exp(S - m)`，用绿色跳过弧划掉后续 127 块的 `Per-Block Max Reduction` 与昂贵的 `Output Rescaling`；右侧保留一道保险支路 `Fallback on Violation → Exact Accuracy`，顶部提速表跃升 **`~10% MSA2 Kernel Speedup`**！
    - **双语锚点**：TopK 降序首块含极值 · Descending TopK First-Block Max | 参考值 m 不变性投机 · Reference-m Invariant Speculation | 违例回退提速 ~10% · Exact Fallback, ~10% Faster

63. **`standalone_indexer_and_fused_tp_gemm`**（Act 6.3 · `number` · `p. 20–21`）
    - **视觉装置**：上下双面板并列呈现第二与第三项国产超节点优化：上面板显示超节点卡间通信太快导致传统重叠收益极小，于是将 `2-Layer Lookahead Indexer` 剥离到 `#B87BFF` 独立专职设备组与主模型并行前跑，延迟条猛缩 **`-10% Latency`**（吞吐损失标注 **`<2%`**）；下面板绘出小批解码内存受限的 `TP QK / O GEMM` 融合管线——先将不同 DP 组的布局变换与量化和跨卡通信重叠，再将 `Per-Head RMSNorm`（等待跨卡 256 维列写齐）、`RoPE`、`FP8 Quant`、`KV Write` 全数焊入 `QK GEMM`，并将 `O GEMM` 与 `Reduce-Scatter` 直接融合省去 HBM 往返，再砍 **`-8% End-to-End Latency`**！
    - **双语锚点**：索引器独立设备并行 · Standalone Indexer (-10% Lat / <2% Tput) | 融合 TP QK/O GEMM · Fused QK+Norm/RoPE & O+RS | 消除 HBM 往返再降 ~8% · Zero Round Trip (-8% Latency)

64. **`mflashkv_ssd_hierarchy_fig11`**（Act 6.4 · `prose` · `p. 21, Fig 11`）
    - **视觉装置**：切入 §3.3.2 `MFlashKV` 两级存储金字塔：顶层紧俏的 `#19B5FE` `Accelerator HBM` 仅轻量驻留三样热状态——`4× Compressed Indices`、`Pinned Sink & Local Blocks`、`Cached Historical KV`；底层浩瀚的 `#2EC492` `Local / Remote SSD Pool` 完整承接多回合会话的全部冷历史，让长上下文并发槽数一举突破 HBM 容量天花板！
    - **双语锚点**：HBM 仅驻热索引与缓存 · Hot Indices & Working Cache in HBM | 完整冷历史直落 SSD · Cold Histories on Local/Remote SSD | 解耦长上下文并发上限 · Breaks HBM Concurrency Cap

65. **`mflashkv_early_fetch_dedup_4kib`**（Act 6.5 · `number` · `p. 21–22, Fig 11`）
    - **视觉装置**：放大 `Layer n-2 → Layer n` 之间的 `MFlashKV` 规划器齿轮：从 Eq (6) 拿到层 `n` 的真实选块列表后，三拍流畅联动——① 跨多查询位置合并去重（`Deduplicate`）、② 检出 HBM 命中项（`Resolve Hits`）、③ 为缺失的历史块在 HBM 锁出受保护的 **`4 KiB` 页对齐槽位**（`Reserve Protected Slots`，标注 `Prefill Warms Decode Cache`）。若偶发读延迟，目标层注意力安全等待而不篡改模型选块，保证数学完全无损。
    - **双语锚点**：基于 Eq 6 提前去重规划 · Dedup & Reserve from Eq 6 | 统一 4 KiB 读写缓存单元 · Unified 4 KiB Read & Cache Unit | 预填充预热解码缓存 · Prefill Warms Decode Cache

66. **`mflashkv_gpu_driven_async_io`**（Act 6.6 · `reveal` · `p. 21–22, Fig 11`）
    - **视觉装置**：精准复现 Fig 11 四轨并行时间轴（`Main Stream`、`Indexer Stream`、`I/O Stream`、`Async SSD I/O`）：画掉两端传统红色 `CPU Per-I/O Polling` 节点；在 `Idx n` 落地于 `Layer n-2` 末尾瞬间，一枚短小精悍的 `#FFD43B` `Submit Load KV Task` 核批量发射本地/远端 SSD 读指令后立即退出释放算力（零常驻轮询核！）；下方 `Async SSD I/O (KV n)` 优雅滑行在 `Attn n-1` 与 `MoE n-1` 正下方，直至 `Attn n` 启动前一刹那由独立的 `#2EC492` `Complete Load KV` 核校验可见性，无缝衔接！
    - **双语锚点**：GPU 驱动零 CPU 轮询 · Zero Per-I/O CPU Overhead | Submit 发读即退零常驻 · Submit Kernel Exits Immediately | Complete 核按时验明可见 · Completion Kernel Before Attn n

67. **`afd_colocation_asymmetry_eq19`**（Act 6.7 · `number` · `p. 22, Eq 19`）
    - **视觉装置**：切入 §3.3.3 非超节点高并发解码场景，画布绘出 `SwiGLU FP4` 路由专家（`h = 7,168, f = 5,120`, 激活流量 `c = β_4 h + 2 β_4 f + 2 h`）的算术强度饱和曲线 **Eq (19)**：**`I_FFN(n_e) = (6 h f n_e) / (3 β_4 h f + c n_e) = I_max · n_e / (n_e + n_{1/2})`**！横轴 `Tokens per Expert n_e` 在半饱和点 `n_{1/2}` 左侧被涂成深蓝 `Weight-Bound Flat Latency Regime`——这里专家可以吞下大得多的批次而延迟几乎不变，与偏爱小微批低延迟的注意力天然背道而驰！
    - **双语锚点**：注意力与 MoE 批尺寸冲突 · Attention vs MoE Asymmetry | Eq 19 FFN 算术强度曲线 · I_FFN(n_e) = I_max·n_e/(n_e+n_{1/2}) | 权重受限平缓延迟区 · Flat Weight-Bound Latency Regime

68. **`afd_aggregation_math_eq20`**（Act 6.8 · `number` · `p. 22–23, Eq 20`）
    - **视觉装置**：左右对比合置（Colocated）与解耦（AFD）拓扑：左侧合置公式 `n^{co}_e = s K D B_{co} / E`（`K = 4, E = 384`）标出两难——拉大 `B_{co}` 撞破延迟 SLO，拉大 `D` 炸穿跨节点通信扇出；右侧展开 `AFD` 两池微批流水线——`R_A` 张小批注意力卡汇聚喂给 `g` 组固定宽度 `EP16` FFN 组（共 `R_F = 16 g` 卡），导出 **Eq (20)** **`n^{AFD}_e = s K b (R_A / g) / E ≈ b R_A / (12 g)`**，顶部锁定稳态流水间隔 `max(T_A, T_F, T_C)`！
    - **双语锚点**：注意力池喂养固定 FFN 组 · Attention Pool → Fixed FFN Group | Eq 20 解耦聚合负载 · n_e^AFD ≈ b·R_A / (12g) | 流水节拍 max(T_A, T_F, T_C) · Steady Interval max(T_A, T_F, T_C)

69. **`why_not_ep32_question`**（Act 6.9 · `question` · `p. 23–24, Fig 12`）
    - **视觉装置**：三阶阶梯对比 `EP8 → EP16 → EP32` 的 FFN 单层权重读取耗时条：`EP8`（高柱，权重读耗时翻倍拖垮解码 TPS）→ `EP16`（耗时骤减一半，解码跃升）→ 右侧 `EP32` 阶梯处悬停一枚闪耀的 `#FFD43B` 问号：`EP32 Halves FFN Time Again → Faster Serving?`。口播落音后定格并启动 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧。
    - **双语锚点**：EP8 权重读取耗时翻倍 · EP8 Doubles Weight Read Time | EP16 折半单层延迟 · EP16 Halves Layer Latency | 为何不继续扩至 EP32？ · Why Not Scale to EP32?

70. **`ep16_combine_crossover_fig12_paper`**（Act 6.10 · `reveal` · `p. 23–24, Fig 12 & Eq 19–20`）
    - **视觉装置**：**全片第 3 张（亦是最后一张）浅米白 `#F2F1EC` 文献切面**（`1px #C8C6BE` 细框，右下角 `18px` 标注 `MiniMax-M4 §3.3.3 · Fig 12 & Eq 19–20`）：左右双图精准复现 Fig 12(a)(b)——左图随 `EP8 → EP16 → EP32` 加宽，`INT8 Combine` 虚线与 `FFN` 实线的交叉点一路左下移；右图将纵轴除以本地专家数、横轴归一化为每专家负载后惊人坍缩为一条曲线：**`EP8 / EP16 / EP32` 在到达 FFN 算力屋顶之前便撞上完全相同的 Combine 通信交叉点**！因此 `EP32` 毫不增加每专家有效批次，却把交叉时间折半，倒逼注意力微批缩水跌出高效饱和区，锁定 **`EP16` 唯一甜点**！
    - **双语锚点**：Combine 早于算力屋顶交叉 · Combine Bottleneck Before Roofline | EP8/16/32 单专家极限重合 · Same Per-Expert Limit (Fig 12b) | EP16 兼顾延迟与注意力饱和 · EP16 Sweet Spot

71. **`afd_shared_expert_fusion_int8`**（Act 6.11 · `prose` · `p. 23`）
    - **视觉装置**：0.4s 切回纯黑 `#000000` 舞台，展示 AFD 落地净收益的四项软硬协同细节：中央放大注意力卡上常驻的 `#2EC492` `Local Shared Expert`——因为它的输出要等远端路由 `Dispatch → FFN → Combine` 归来才在下一层使用，系统干脆把多个微批的共享专家输入合并为单次大 GEMM（摊薄权重读取！）；两侧同步亮出 `Small-Batch MSA2 Kernels`、`INT8 Combine (0.5× Comm)` 与 `Two-Level Balancing` 三枚加速扣。
    - **双语锚点**：跨微批共享专家融合 · Cross-Micro-Batch Shared Fusion | INT8 Combine 通信减半 · INT8 Combine Halves Traffic | 小批 MSA2 + 两级均衡 · Small-Batch MSA2 & Two-Level Balance

72. **`eliminated_stalls_hit_power_wall_bridge`**（Act 6.12 · `prose` · `p. 23`）
    - **视觉装置**：所有显存停顿、SSD 阻塞与流水气泡逐一熄灭，加速器利用率指针一路飙至满格；就在逼近顶部 `Compute Roofline` 的前一瞬，一道炽热的 `#E84C5C` 红色电力警戒横线 **`Hardware Power Limit (TDP)`** 突然横亘在半空拦住去路——顺势切入第七幕功耗墙物理与极限微秒解码！
    - **双语锚点**：停顿气泡全部清零 · Stalls & Bubbles Eliminated | 未达算力顶先撞功耗墙 · Hits Power Wall Before Roofline | 进入功耗感知时代 · Into Power-Aware Tuning (Act 7)

---

## Act 7 · 功耗墙、Fast MegaEngine、24K→1M 演进与下集引子 · Power-Aware Tuning, Fast MegaEngine & 24K→1M Evolution

73. **`power_wall_and_dual_timescales`**（Act 7.1 · `prose` · `p. 23–24`）
    - **视觉装置**：4s 第七幕章卡后，纯黑 `#000000` 画布展开持续 Prefill 多层频率监测示波器：横轴为连续层序 `Layer 1 → Layer 68`，纵轴为 `Operating Clock f_clk`；高功耗的 `#E84C5C` `QKV / O Projections` 从第 1 层起就被压在低频线，而中功耗的 `#19B5FE` `MSA2` 与 `#2EC492` `MoE Grouped GEMM` 虽从标称睿频起跑却逐层滑落！右侧浮现两枚互相咬合的芯片级功耗控制环：`Fast Instantaneous Protection`（微秒瞬时限频）与 `Slower Multi-Window Adaptive Control`（多窗累积调频），二者共同写入同一个全芯片共享状态 `Shared Frequency State`。
    - **双语锚点**：持续预填充撞上功耗墙 · Sustained Prefill Power Wall | 双时间尺度硬件降频 · Fast + Slow Adaptive Control | 共享频率状态耦合 · Shared Chip Frequency State

74. **`power_externality_10pct_ablation`**（Act 7.2 · `number` · `p. 24`）
    - **视觉装置**：上下双轨呈现令人拍案的「跨算子功耗外部性」消融实验：上轨 `Baseline` 中高功耗 `QKV / O` 投影拖低共享时钟，令下游 `MSA2` 与 `MoE` 拉长变慢；下轨 `Duration-Matched Low-Power Placeholder` 将投影替换为耗时完全相同但低于功耗墙的占位算子——未作任何修改的下游 `MSA2` 与 `MoE` 算子因重获高频竟凭空提速 **`~10%`**，收益甚至超过直接把投影层整个删掉！中央点亮概念铭牌 **`Cross-Operator Power Externality`**。
    - **双语锚点**：跨算子功耗外部性 · Power Externality Across Layers | 等时低功耗占位消融 · Duration-Matched Power Ablation | 下游原样算子提速 ~10% · ~10% Faster Unchanged Downstream

75. **`power_throttling_paradox_question`**（Act 7.3 · `question` · `p. 24`）
    - **视觉装置**：画布中央分出两条对抗路径的抉择岔口：上方红色阀门 `Hard Resource Cap / Pipeline Serialization`（主动闲置部分计算单元或串行化流水以躲避功耗墙、保住高频）；下方绿色轨道 `Accept Hardware Throttling + Cut E_op`（放任硬件自动降频并压降单次运算能耗）。两块端到端延迟仪表盘同时悬停 `#FFD43B` 问号：`Dodging Power Limit vs Accepting Throttling → Which Wins?`。口播落音后定格并启动 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧。
    - **双语锚点**：主动限核躲避功耗墙 · Hard Cap / Serialization | 顺应硬件动态降频 · Accept Hardware Throttling | 哪条路线真能提速？ · Which Wins End-to-End?

76. **`accept_throttling_and_energy_tuning_reveal`**（Act 7.4 · `reveal` · `p. 24–25`）
    - **视觉装置**：金色圆弧收束瞬间，左侧弹出CMOS 功耗物理双式：**`P_dyn ∝ f_clk^κ (κ > 2)`** ⇒ **`E_op ∝ P_dyn / f_clk ∝ f_clk^{κ-1}`**！上方硬限资源路线当场爆出刺眼红牌 **`+60% to +150% Slower (Strict Regression)`**（空闲气泡损算力远大于高频补偿）；下方绿轨则通过 **`Tile Ordering`、`Data-Layout Transforms`、`Cooperative Reuse`** 压低注意力 O 投影的访存与 `E_op`，把省出的功耗预算让渡给下游高频，多层 Prefill 总延迟直降近 **`6%`**（其中**过半收益**来自更快的下游 MSA2/MoE！），并标注通信关键路径主动降算力流 + 端到端 **`ABBA` 交替测频评估**！
    - **双语锚点**：P_dyn ∝ f^κ 推 E_op ∝ f^(κ-1) · Physics Favors Throttling | 硬限反慢 60%–150% · Hard Caps 60%–150% Slower | 能效瓦片重排提速近 6% + ABBA · Energy Tile Ordering (~6% & ABBA)

77. **`fast_megaengine_persistent_chain`**（Act 7.5 · `number` · `p. 25, Fig 13`）
    - **视觉装置**：切入 §3.3.5 面向交互式小批解码（`B = 1`）的 **`Fast MegaEngine`** 引擎室：绘出 `8-Way TP` 单步执行长链——每层恰好 2 枚扁平 `#19B5FE` / `#F25C3B` 持久巨核（`Attention-Side` + `MoE-Side`，每计算单元 1 个 workgroup，内部分裂为驱动 MMA 的 `Consumer` 线程组与经异步块拷贝喂权重/KV 入栅栏环的 `Producer` 线程组）；68 层串成 **`136 Persistent Kernels`**（索引卡 `137` 核），由 **`Early Dependent Kernel Launch`** 衔接——先完工的 workgroup 不等整核排空便把计算单元平滑移交下一核，全步仅凭 **`2 Captured Graphs · 0 Host Sync`** 无缝重放！
    - **双语锚点**：68 层 136 持久巨核链 · 136 Persistent Kernels (68 Layers) | 生产者/消费者分工 · Producer–Consumer Workgroups | 早启动依赖链零主机同步 · Early Launch, 2 Graphs, 0 Host Sync

78. **`in_kernel_16b_epoch_allreduce`**（Act 7.6 · `number` · `p. 25, Fig 13`）
    - **视觉装置**：放大巨核内部标注 `AR` 的斜纹通信舱：划掉外置的 `Grid Barrier` 与 `NCCL / Collective Library`；每张 GPU 直接向目标卡对等映射地址空间 `Peer-Mapped Arena` 推送精巧的 **`16-Byte Epoch-Tagged Record`**（内嵌数据 + 纪元标签），接收端 workgroup 仅轮询自己所需的标签，用单条 **`Single-Copy-Atomic Load`** 同时抓回数据与标签，将 `Reduce-Scatter + All-Gather` 彻底融化在巨核指令流之中！
    - **双语锚点**：16B 纪元标记对等推送 · 16-Byte Epoch-Tagged Records | 单拷贝原子读数与标签 · Single-Copy-Atomic Load | 零栅栏零集合通信库 · No Grid Barrier or Comm Lib

79. **`dedicated_rank0_indexer_fig13`**（Act 7.7 · `reveal` · `p. 25–26, Fig 13`）
    - **视觉装置**：完整复现 Fig 13 `B = 1` 解码双行巨核时间轴（`Layer n-1 → Layer n → Layer n+1`）：上行 **`Rank 0 (Dedicated Indexer)`** 独存全部 68 层索引投影与压缩索引缓存，在 `Layer n` 核内从三槽残差环读取 `x'_{n-1}` 提前计算 **`Idx n+1`**，再借无路由专家活干的空闲 MoE workgroup 跑完精确 **`Top-128`**，把选中的块 ID 径直推入下行 **`Ranks 1–7 (Main Branch, 128 Q Heads)`** 的 `Layer n+1` arena！下行生产者一开工便发现块 ID 就位，在消费者做归一化与投影的间隙同步预取全部 **`2,048` 召回词元**！
    - **双语锚点**：Rank 0 专职索引卡 · Dedicated Rank 0 Indexer | 超前 1 层推送 Top-128 · 1-Layer-Ahead Top-128 Push | Ranks 1–7 并行预取 2,048 词元 · Parallel Prefetch of 2,048 Tokens

80. **`pretraining_68_layer_24k_wsd`**（Act 7.8 · `number` · `p. 26–27`）
    - **视觉装置**：进入 §4 预训练全景蓝图：左侧多模态数据湖（`Web · Books · PDFs · Code · Video · OCR · GUI · Visual Coding`）经图像感知清洗与质量打分涌入中央 **`68-Layer Backbone`**（`h = 7,168`；前 `4` 层 `#19B5FE` 稠密层 + 后 `64` 层 `#FFD43B` MoE 层，每层 `384` 路由专家 `top-4` + `1` 共享专家，`f = 5,120`）；右侧绘出平滑的 **`WSD (Warmup–Stable–Decay)`** 学习率曲线（峰值 `2 × 10⁻⁵`，`Zero-Centered RMSNorm`，`QK-Norm` 含 `0.1` 权重衰减，`CoCa → VLM` 迁移 ViT 以 `0.1×` LR 联合训练），锁定起点 **`24K Sparse Pre-Training`**！
    - **双语锚点**：68 层 (4 稠密 + 64 MoE) · 68 Layers: 4 Dense + 64 MoE | 384 路由 top-4 + 1 共享 · 384 Routed (Top-4) + 1 Shared | 24K WSD 峰值 2×10⁻⁵ · 24K WSD (Peak LR 2×10⁻⁵)

81. **`midtraining_trajectory_pipeline_six_verticals`**（Act 7.9 · `prose` · `p. 27–28`）
    - **视觉装置**：展开 §5.1 中训智能体轨迹工程线：原始轨迹流依次经过 `Filter → Exact/Fuzzy Dedup → Decontaminate → Turn-Level Rewrite & Flawed-Turn Loss Mask` 四道闸门；下方围绕三轴环境 `(Task, File System, OS)` 亮起 **6 大核心智能体垂类**（`Coding`、`Cowork`、`CUA`、`Design`、`RSI`、`Cyber`），并排接入数十套外部脚手架（`Claude Code`、`Codex`、`OpenCode`、`Pi`、`WorkBuddy` + 原生 `MiniMax Code`），顶冠点亮 **5 档显式推理力度刻度**（`low · medium · high · xhigh · max`）！
    - **双语锚点**：回合级改写与缺陷掩码 · Turn Rewrite & Loss Masking | 6 大智能体垂类 + 多脚手架 · 6 Verticals & Dozens of Harnesses | 5 档显式推理力度 · 5 Reasoning Efforts (low→max)

82. **`midtraining_three_stage_24k_192k_1m`**（Act 7.10 · `number` · `p. 28–29`）
    - **视觉装置**：三阶阶梯推进图演绎 §5.2 中训三阶段（每阶顶部标注 `YaRN Relative to Base 24K (No Compounding) · Optimizer Reset`）：`Stage 1` 上下文从 `24K → 192K`（LR 升温后线性衰减，高比例自然长文档保基座+引入轨迹）；`Stage 2` 跃升至 **`192K → 1M`**（恒定 LR + 重调 1M 长度桶 + 同步开启 `FP4/FP8 QAT` 与 `5-Layer DSpark`）；`Stage 3` 进入轨迹主导的 `ChatML SFT`（同 `1M YaRN`，短升温+余弦衰减），锻造出稳健冷启动策略！
    - **双语锚点**：YaRN 始终相对 24K · Base-24K YaRN & Opt Reset | 24K → 192K → 1M 演进 · 3-Stage Context Extension | ChatML SFT 冷启动策略 · Trajectory-Dominated SFT

83. **`part1_co_design_synthesis`**（Act 7.11 · `prose` · `p. 1–29`）
    - **视觉装置**：全片技术因果长链在纯黑画布上以金色光脉一次贯通：左侧硅片物理约束（`0.50× HBM · 0.13× FP4 · TDP`）驱动中间层层咬合的数学与系统决策——`Shared-KV 192-D` → `B_k=16 / 4 KiB SSD` → `G/B_k=8× Q-Outer` → `10-Step Muon & Block-Wise EC` → `MagiSparse / MGraph` → `MFlashKV / EP16 AFD` → `Power-Aware & 136-Kernel Fast MegaEngine`，最终在右侧点亮 `2.74T / 66B / 1M` 冷启动基座！
    - **双语锚点**：硬件约束驱动全栈重构 · Constraints Drive Full-Stack Co-Design | 从公式到硅片功耗墙 · From Equations to Power Wall | 2.74T / 66B / 1M 基座就位 · 2.74T/66B/1M Cold-Start Ready

84. **`bridge_to_part2_rl_scaling`**（Act 7.12 · `prose` · `p. 29–30`）
    - **视觉装置**：镜头自就位的 `M4 SFT Cold-Start` 基座平滑推向右侧缓缓开启的下集大门（柔和 `#FFD43B` 与 `#B87BFF` 光带交汇）：门后依次浮现四大下集主角徽标——`MSynth (Harbor + Mill)`、`28 Domain RL Experts (CISPO)`、`MOPD Multi-Teacher Consolidation` 与 `Forge + AFlow`，右侧 `21% RL Compute` 攀升曲线继续伸向远方，画面在沉静余韵中优雅收束。
    - **双语锚点**：下集预告：后训练 RL 扩展 · Next in Part 2: RL Scaling | MSynth · 28 专家 · MOPD · Forge | 21% RL 算力撬动前沿智能 · Turning 21% RL into Frontier Agency
