# 分镜 · L03 完整原课 44 分钟正片版（归一化只挪了一步：现代大模型架构演进）

> **体量与风格**：7 幕 · 84 镜 · 约 44 分钟完整 3Blue1Brown 深度正片。严格遵守 `VISUAL_CONSTITUTION_v2.md` 与 `pipeline/check_palette.py`（纯黑底 `#000000` + 16+1 标准 3B1B 色板），**英文原声 (`Orus`) + 纯中文字幕 + 画面关键术语中英对照**。总片头（5s OP）置入 Act 1 核心提问 `norm_one_step_q` 之后直接切入揭晓；内部 4s 章卡自 Act 2 起用；末镜保留 3.5s 沉静定格接 END。

---

## Act 1 · 从 2017 原版到现代共识：归一化位置的一步之差 · From 2017 Vaswani to Pre-Norm & Sandwich Consensus

1. **`inscrutable_architecture_trilemma`**（Act 1.1 · `prose`）
   - **视觉装置**：纯黑 `#000000` 画布左侧先浮现一行微缩统计学习公式 `VC(H) = d` 并平滑压暗至 `opacity: 0.16`；主画布展开占安全区 `75%` 宽度的等边张力三角装置，三顶点立起锐利直角通透琉璃锚点框（`fillOpacity: 0.35`，`2px` 描边，纯白字 `#FFFFFF`）：顶角 `泛化能力 · Generalization`（青 `#19B5FE`）、左下 `硬件满载 · GPU Utilization`（亮金 `#FFD43B`）、右下 `训练稳定 · Stability`（翠绿 `#2EC492`），中央亮白光点随三向矢量牵引实时微幅摆动，下方微缩损失轨闪现珊瑚红 `#E84C5C` 半程尖峰预警。
   - **双语锚点**：三元张力 · Architecture Trilemma | 硬件吞吐 · GPU Throughput | 半程尖峰 · Mid-Run Blowup

2. **`vaswani_vs_assignment_one`**（Act 1.2 · `prose`）
   - **视觉装置**：`0.4s` 清空画布后左右对称竖立两座扁平直角 Transformer 层结构栈（无圆角，通透琉璃 `fillOpacity: 0.34`）：左栈 `Vaswani 2017` 以紫色 `#B87BFF` 描边标出底端加法 `Sinusoidal PE`、块内 `ReLU + Bias` 及嵌在主干上的 `Post-Norm LayerNorm`；右栈 `CS336 A1 · Modern` 以青色 `#19B5FE` 与翠绿 `#2EC492` 高亮支路前端 `Pre-Norm RMSNorm`、注意力内 `RoPE`、双路 `SwiGLU` 及金色 `#FFD43B` 虚线抽离的无偏置切口，三道亮金横向对照光束精准锁定差异位。
   - **双语锚点**：2017 初代块 · Vanilla Transformer | 现代基线 · Modern LLaMA Block | 四处演进 · Four Core Edits

3. **`empirical_survey_19_dense_to_2026`**（Act 1.3 · `number`）
   - **视觉装置**：镜头拉远将右栈收拢至左缘，主舞台铺开占据画布 `78%` 宽度的 `2024–2026` 真实模型架构横评矩阵（微缩真实模型行：`Qwen 2`、`Gemma 3`、`InternLM2`、`Nemotron-4`、`Qwen 3`、`Gemma 4`、`OLMo 3`、`Marin 8B`）。上方亮青 `#58C4DD` 实心计数条（`fillOpacity: 0.86`，`1px #FFFFFF` 细边）跳出 `19 Dense Models (2024–25)`，下方金色 `#FFD43B` 扫描条逐列点亮全表高度一致的共识列，将可变自由列压暗至 `opacity: 0.18`。
   - **双语锚点**：横评矩阵 · Empirical Survey | 19 稠密模型 · 19 Dense LMs | 共识与自由度 · Fixed vs Free Knobs

4. **`historical_arc_gpt3_llama2_eras`**（Act 1.4 · `prose`）
   - **视觉装置**：复用模型矩阵并转为自左向右贯穿全屏的 `2017 — 2026` 演化流带（轴线 `#666666`）：首段 `2017–2020 (GPT-3)` 多条彩色细轨发散试错；中段在 `2023 · LLaMA 2` 节点强力收束为一束高饱和亮金 `#FFD43B` 主干流；后段 `2024–2026` 先镀上一层翠绿 `#2EC492` 防爆护甲带（稳定性改良），随即向右分出亮青 `#58C4DD` 长上下文与 `MoE` 混合支流。
   - **双语锚点**：早期试错 · Early Exploration | 开源收束 · LLaMA 2 Convergence | 稳定与长上下文 · Stability & Long Context

5. **`post_norm_residual_block_anatomy`**（Act 1.5 · `prose`）
   - **视觉装置**：`0.4s` 切回放大的 `2017 Post-Norm` 垂直数据流台：纯白 `#FFFFFF` 主干向量 `x` 自底向上行进，与右侧 `#29ABCA` 通透支路 `Attn(x)` 相加后，迎头撞上直接横亘在残差主干中央的珊瑚红 `#E84C5C` 琉璃闸门 `LayerNorm(x + Δx)`，主干箭头每过一关便被迫重算均值方差并发生宽度压缩变形，右侧同步展示公式 `x_{l+1} = LN(x_l + f_l(x_l))`。
   - **双语锚点**：后置归一化 · Post-Norm (Residual Norm) | 主干设卡 · Trunk Bottleneck | 逐层重缩放 · Per-Layer Rescaling

6. **`lone_holdout_opt_350m`**（Act 1.6 · `number`）
   - **视觉装置**：保持左半区残差主干剖面，右半区调出 `16` 行真实模型归一化位置微缩核对表（`GPT-3`、`LLaMA 2`、`PaLM`、`Qwen 3`、`Gemma 4`、`OLMo 3`、`Marin 8B` 等）：`15` 行统一亮起翠绿 `#2EC492` 实心块锚定 `Outside Residual`，唯独中间一行 `OPT-350M` 闪烁孤立的珊瑚红 `#E84C5C` 高亮框，其余非聚焦行平滑压暗至 `opacity: 0.20` 凸显这一唯一反例。
   - **双语锚点**：残差外置共识 · Off-Trunk Consensus | 唯一反例 · Lone Holdout OPT-350M | 历史孤本 · Cautionary Relic

7. **`norm_one_step_q`**（Act 1.7 · `question`）
   - **视觉装置**：双通道并列对峙构图：左通道 `Post-Norm` 中珊瑚红 `#E84C5C` 的 `LayerNorm` 压在主干上；右通道 `Pre-Norm` 用一道亮金 `#FFD43B` 虚线平移轨迹将该 `LayerNorm` 向右横移一步落入支路入口，顶部等宽参数标尺显示 `Params = Identical · FLOPs = Identical`。问句尾音落下后，底部中央亮起高可见度亮金 `#FFD43B` 圆弧进度计时器走完思考停顿，随即切入 `5s` 总片头 OP。
   - **双语锚点**：一步移位 · One-Step Shift | 同参数同算力 · Zero Extra Cost | 收敛生死线 · Smooth vs Collapse?

8. **`clean_residual_gradient_highway`**（Act 1.8 · `reveal`）
   - **视觉装置**：总片头结束后直切双通道反向传播联动屏：右侧 `Pre-Norm` 的中央残差主干化作一条笔直刺眼的纯白与青蓝 `#19B5FE` 高速光束，顶部反向梯度脉冲 `∂L/∂x` 经纯加法节点（旁标单位雅可比 `J = I`，翠绿 `#2EC492`）无损直贯底层，柱状范数表全程持平；左侧 `Post-Norm` 压暗背景中，反向脉冲每穿过一层主干 `LN` 便被削弱一截，到底层萎缩成微弱暗红细线。
   - **双语锚点**：纯净残差流 · Clean Residual Stream | 单位雅可比 · Identity Jacobian (J = I) | 梯度衰减 · Gradient Attenuation

9. **`tears_warmup_and_gradient_spikes`**（Act 1.9 · `prose`）
   - **视觉装置**：切入本幕唯一一次浅米白 `#F2F1EC` 真实文献切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标注 `Nguyen & Salazar, 2019`）：左图重现无 `Warmup` 条件下紫色 `#B87BFF` 虚线 `Post-Norm` 高位停滞与蓝色 `#19B5FE` 实线 `Pre-Norm` 顺滑收敛的对照曲线；右图在纯黑联动区实时滚动梯度范数波形，`Post-Norm` 频爆珊瑚红 `#E84C5C` 尖刺，而 `Pre-Norm` 稳定贴合翠绿 `#2EC492` 低幅走廊。
   - **双语锚点**：无预热收敛 · No-Warmup Convergence | 梯度尖峰抑制 · Spike Suppression | 无泪训练 · Transformers without Tears

10. **`pre_norm_activation_growth_tradeoff`**（Act 1.10 · `prose`）
    - **视觉装置**：`0.4s` 回归纯黑 `#000000` 画布，放大 `Pre-Norm` 纵向 `32` 层微缩堆叠柱：随着各层未经约束的子层输出 `Δx_l` 不断汇入纯白残差主干，右侧联动的激活方差实心面积条 `Var(x_l)`（亮橙 `#F25C3B`，`fillOpacity: 0.85`）随层深节节攀高；与此同时，一枚亮金 `#FFD43B` 虚线候选框滑向支路计算出口、残差加号之前，探问支路后置可行性。
    - **双语锚点**：深层方差累积 · Activation Variance Growth | 主干禁区 · Keep Trunk Clear | 支路出口候选 · Post-Sublayer Slot

11. **`post_sublayer_and_sandwich_norm`**（Act 1.11 · `prose`）
    - **视觉装置**：沿用同一支路装置原地演化：先点亮支路出口处的亮青 `#58C4DD` 琉璃块 `Post-Sublayer Norm`（旁标微缩锚点 `Grok · Gemma 2 · OLMo 2`），再同步点亮支路入口 `#19B5FE` 与出口 `#2EC492` 两枚归一化框，构成严整的三明治双归一化 `x + Norm(Sublayer(Norm(x)))`；右侧深层激活方差条立刻回落至平稳水平带，中央纯白残差高速路依旧畅通无阻。
    - **双语锚点**：残差外后置 · Post-Sublayer Norm | 三明治双归一化 · Sandwich / Double Norm | 有界增量 · Bounded Residual Delta

12. **`sprinkle_norms_heuristic`**（Act 1.12 · `prose`）
    - **视觉装置**：镜头拉远俯瞰整座 Transformer 层拓扑：中央纯白 `#FFFFFF` 残差主干被亮金 `#FFD43B` 平行护栏标为净空区，外侧支路入口、支路出口各枚 `#2EC492` 归一化块依次闪亮，并在注意力块内部预留两枚虚线闪烁槽位（伏笔第六幕 `QK-Norm`）；最末镜头平滑推入左上第一枚 `Norm` 方块内部，衔接第二幕章卡。
    - **双语锚点**：外置撒网法则 · Sprinkle Norms Off-Trunk | 稳定防波堤 · Stability Guardrail | 深入算子内部 · Inside the Norm Box

---

## Act 2 · 少即是多：RMSNorm 访存悖论、去偏置与并行块权衡 · Less Is More: RMSNorm Memory Wall, Zero Biases & Parallel Blocks

13. **`layernorm_vs_rmsnorm_math`**（Act 2.1 · `prose`）
    - **视觉装置**：`4s` 章卡后展开纯黑 `#000000` 上下双轨算式解剖台：上轨 `LayerNorm` 依次排开四座 `#29ABCA` 通透琉璃算子格 `− μ`、`÷ √(σ²+ε)`、`⊙ γ`、`+ β`；下轨 `RMSNorm`（角标 `Zhang & Sennrich, 2019`）用亮金 `#FFD43B` 虚线框将上轨的 `− μ` 与 `+ β` 抽离消隐，仅保留高饱和翠绿 `#2EC492` 的 `÷ √(mean(x²)+ε)` 与 `⊙ γ`，左侧同步联动一根 `8` 维真实激活条完成纯比例缩放。
    - **双语锚点**：四步层归一化 · Classic LayerNorm | 均方根归一化 · RMSNorm | 砍除均值与偏置 · Drop μ & β

14. **`expressiveness_vs_codesign`**（Act 2.2 · `prose`）
    - **视觉装置**：复用双轨解剖台：左区二维特征平面上，`LayerNorm` 演示平移中心加缩放（紫 `#B87BFF`），`RMSNorm` 演示沿射线纯径向缩放到单位圆（青 `#19B5FE`）；右区并列两条实测验证损失下降曲线（亮金 `#FFD43B` 与翠绿 `#2EC492`），两条曲线从头到尾严丝合缝完全重合（`ΔLoss ≈ 0.00`），底部亮起 `Architecture × Systems Co-Design` 双语结构锚点。
    - **双语锚点**：表征包含关系 · Expressiveness | 零精度损失 · Zero Perplexity Loss | 软硬协同设计 · Systems Co-Design

15. **`rmsnorm_memory_wall_q`**（Act 2.3 · `question`）
    - **视觉装置**：`0.4s` 清空后在纯黑画布中央立起两根视觉反差极强的 A 类高饱和实心对比横条（`fillOpacity: 0.88`，`1.5px #FFFFFF` 边框）：上条 `Share of Total FLOPs` 中，稠密矩阵乘占满 `99.83%`（压暗至 `opacity: 0.20`），左端 `Stat Norm` 仅占一根细如发丝的亮青 `#58C4DD` 窄线 `0.17%`；下条 `Share of Wall-Clock Runtime` 中，珊瑚红 `#E84C5C` 实心块猛然扩张吞下整整 `25%` 宽度！问句落音后亮起底部 `#FFD43B` 金色圆弧计时器。
    - **双语锚点**：计算量尘埃 · 0.17% of FLOPs | 运行时巨兽 · Up to 25% Runtime | 性能悖论 · Profiling Paradox?

16. **`roofline_two_pass_hbm_shock`**（Act 2.4 · `reveal`）
    - **视觉装置**：双区联动揭晓：左半区绘制扁平 2D GPU 剖面——深蓝 `#29ABCA` 大容量 `HBM` 与右侧亮金 `#FFD43B` `SRAM + Tensor Cores` 之间，大块激活张量因归约均值与方差被珊瑚红 `#E84C5C` 宽箭头反复来回搬运，核心计算灯大片熄灭等待；右半区双对数 `Roofline` 图（`#666666` 轴）上，`MatMul` 稳坐右上翠绿 `#2EC492` 平顶，而 `LayerNorm` 被死死钉在左下低算术强度斜坡底部。
    - **双语锚点**：屋顶线斜坡 · Memory-Bound Slope | 算术强度悬殊 · Arithmetic Intensity | 显存往返拥堵 · HBM Data Movement

17. **`rmsnorm_single_reduction_speedup`**（Act 2.5 · `prose`）
    - **视觉装置**：推镜聚焦左半区 `HBM ↔ SRAM` 通道做上下脉冲对比：上轨 `LayerNorm` 必须先跑第一趟归约求 `μ`、再跑依赖 `μ` 的第二趟归约求 `σ²` 并额外加载 `β`（珊瑚红 `#E84C5C` 双重阻塞）；下轨 `RMSNorm` 化作一道利落的翠绿 `#2EC492` 单趟流式脉冲，片上一次平方求和 `∑xᵢ²/d` 乘 `γ` 直接写回，右侧寄存器占用柱同步下降三分之一。
    - **双语锚点**：两趟耦合统计 · Two-Pass μ & σ² | 单趟平方归约 · Single-Pass mean(x²) | 融合核减负 · Lean Fused Kernel

18. **`narang_200m_benchmark_proof`**（Act 2.6 · `number`）
    - **视觉装置**：切入本幕唯一一次浅米白 `#F2F1EC` 真实文献切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标注 `Narang et al., 2020`）：呈现 `200M` 参数 Transformer 受控横评表核心行，高亮 `RMSNorm` 对比 `Standard LayerNorm` 的 `steps / sec` 吞吐跃升箭头与验证分数微增读数；右侧纯黑联动区升起双柱对比（翠绿 `#2EC492` 速度柱增高、损失柱微降），定格免费系统红利。
    - **双语锚点**：两亿参数横评 · 200M T5 Ablation | 步速提升 · Higher Steps/Sec | 免费系统红利 · Free Systems Win

19. **`dropping_all_linear_biases`**（Act 2.7 · `prose`）
    - **视觉装置**：`0.4s` 回到纯黑 `#000000` 全层线性投影矩阵图：依次排开 `W_Q`、`W_K`、`W_V`、`W_O`、`W_1`、`W_2` 六块 `#19B5FE` 通透琉璃权重块，原本尾随其后的六条小窄条 `+ b`（橙 `#F25C3B`）同步变为亮金 `#FFD43B` 虚线空框并消散归零，旁侧代码窗亮起 `nn.Linear(d_in, d_out, bias=False)`（翠绿 `#2EC492`），底部显存带宽计随之回落。
    - **双语锚点**：全网去偏置 · bias = False | 消除低密访存 · Cut Vector Traffic | 抑制偏置漂移 · Prevent Bias Drift

20. **`chalkboard_vs_collective_empiricism`**（Act 2.8 · `prose`）
    - **视觉装置**：左半区绘制一块极简黑板框（`#666666` 细边），先验推导问号 `Prove ΔLoss = 0 ?` 呈暗淡无解态（`opacity: 0.20`）；右半区点亮 `24` 枚真实开源与前沿训练实验格（`PaLM`、`LLaMA 1–4`、`Qwen`、`OLMo`、`Mistral`、`Marin` 等，翠绿 `#2EC492` 与亮青 `#58C4DD` 阵列），多路实测收敛轨迹共同托起顶部亮金 `#FFD43B` 实证准则锚点。
    - **双语锚点**：黑板不可先证 · No A Priori Proof | 百次实训共识 · Collective Empiricism | 无益即删 · Strip Zero-Gain Ops

21. **`serial_vs_parallel_blocks_idea`**（Act 2.9 · `prose`）
    - **视觉装置**：`0.4s` 展开串行与并行 Transformer 块左右对照舞台：左列 `Serial Block` 中，数据流先入 `#19B5FE` `Attn` 回主干，再入 `#2EC492` `MLP` 回主干，呈两级上下阶梯；右列 `Parallel Block`（标 `GPT-J · PaLM · Cohere`）从单枚共享 `RMSNorm` 同时左右分叉喂给并排的 `Attn` 与 `MLP`，两股输出在底部同一枚 `+` 节点汇回纯白残差主干。
    - **双语锚点**：串行阶梯 · Serial Attn → MLP | 并行分叉 · Parallel Attn + MLP | 共享前置归一化 · Shared Pre-Norm

22. **`parallel_fusion_15pct_gain`**（Act 2.10 · `number`）
    - **视觉装置**：推镜放大右列并行块的矩阵拼接动效：原本分离的 `[W_Q | W_K | W_V]`（青 `#19B5FE`）与 `[W_1 | V]`（翠绿 `#2EC492`）横向严丝合缝焊成一整块巨型实心矩阵，单次通过亮金 `#FFD43B` 张量核心流水线；右侧硬件利用率实心柱（`PaLM 540B`）向上跃升一截高饱和亮金增量块，精准跳出 `+15% Utilization`。
    - **双语锚点**：单次巨型矩阵乘 · Fused QKV + MLP GEMM | 减少核启动 · Fewer Kernel Launches | +15% 硬件利用率 · PaLM +15% Gain

23. **`parallel_half_depth_retreat`**（Act 2.11 · `reveal`）
    - **视觉装置**：镜头拉出 `L` 层堆叠的因果复合路径对比：左列串行块形成 `2L` 步交错接力折线 `Attn₁ → MLP₁ → Attn₂ → MLP₂`（翠绿 `#2EC492` 满格深度）；右列并行块因同层互不可见，有效顺序深度标尺被珊瑚红 `#E84C5C` 警示线拦腰砍为 `L`（`Effective Depth ÷ 2`）。同时左侧串行块亮起融合算子加速光环追平吞吐，右侧 `2024–2026` 模型点纷纷熄灭退回左列串行阵营。
    - **双语锚点**：顺序深度腰斩 · Half Sequential Depth | 串行算子追平 · Fast Serial Kernels | 重归串行主流 · Return to Serial

24. **`dense_backbone_resilience`**（Act 2.12 · `prose`）
    - **视觉装置**：拉回全幅架构演化矩阵（占据画布 `76%` 宽度）：`RMSNorm`（`#19B5FE`）、`Serial`（`#2EC492`）、`No Bias`（`#58C4DD`）三列全线稳定高亮，衬托 `2017` 残差串行骨架的持久生命力；随即聚光灯将前三列压暗至 `opacity: 0.18`，单独照亮最右侧一列火热的亮金 `#FFD43B` `Gated FFN (SwiGLU / GeGLU)`，顺势推入第三幕。
    - **双语锚点**：串行骨架长青 · Resilient 2017 Backbone | 无偏置 RMSNorm · Lean Consensus | 聚焦门控前馈 · Next: Gated FFN

---

## Act 3 · 前馈网络进化史：从 ReLU 到 SwiGLU 与 `2/3` 参数守恒 · FFN Evolution: ReLU to SwiGLU & the 2/3 Rule

25. **`ffn_activation_zoo_intro`**（Act 3.1 · `prose`）
    - **视觉装置**：`4s` 章卡后纯黑 `#000000` 画布左侧立起稠密大模型参数占比实心柱（`FFN ≈ 67%–80%` 亮金 `#FFD43B` 高亮，其余压暗至 `0.18`）；右侧展开 `3×3` 扁平直角琉璃图鉴阵列（`ReLU`、`GELU`、`Swish`、`ELU`、`SELU`、`ReGLU`、`GeGLU`、`SwiGLU`、`LiGLU`），每格内嵌真实微型函数曲线，最终聚光灯锁定底排三枚发光的翠绿 `#2EC492` `GLU` 门控家族格。
    - **双语锚点**：参数重镇 · FFN Parameter Share | 激活函数图鉴 · Activation Zoo | 门控家族胜出 · GLU Convergence

26. **`relu_to_gelu_and_swish`**（Act 3.2 · `prose`）
    - **视觉装置**：在占宽 `75%` 的直角坐标系（`#666666` 轴线）上同步绘制三条高精度函数曲线与下方导数轨：`ReLU(z) = max(0, z)` 以 `#B0B8C4` 折线在原点硬折断；`GELU(z)`（青 `#19B5FE`，标 `GPT-3 · Chinchilla`）经局部放大镜凸显零点左侧平滑负凹坑 `z ≈ −0.17` 及连续非零导数；`Swish(z) = z · σ(z)` 以亮金 `#FFD43B` 叠加平滑自门控轨迹。
    - **双语锚点**：硬阈值截断 · ReLU折点 | 零侧微凹平滑 · GELU Smooth Divot | 自门控曲线 · Swish / SiLU

27. **`dauphin_shazeer_glu_architecture`**（Act 3.3 · `prose`）
    - **视觉装置**：坐标曲线收拢至左上角，主舞台展开扁平张量流演化图：上方传统单路 `x → W₁ → σ(·) → W₂` 平滑压暗至 `opacity: 0.18`；下方从输入向量 `x` 分裂出上下平行双支路——上支 `x W₁ → σ(·)`（青 `#19B5FE`）与下支线性投影 `x V`（亮金 `#FFD43B`）汇入中央翠绿 `#2EC492` 逐元素乘法节点 `⊙`，调幅后再经 `W₂` 降维输出。
    - **双语锚点**：传统双矩阵 · Classic 2-Matrix MLP | 平行门控支路 · Parallel Gate xV | 逐元素调制 · Entrywise Product (⊙)

28. **`why_multiplicative_gating_works`**（Act 3.4 · `prose`）
    - **视觉装置**：延续双支路舞台做微缩真实激活通道演示（展开 `6` 个通道格）：上支 `σ(x W₁)` 各格随输入词元切换实时显现 `0.05 ~ 0.96` 开合比例（青 `#19B5FE` 阀门），精准缩放下支 `x V` 的特征幅度；反向传播时，一道纯白 `#FFFFFF` 梯度光束绕开上方饱和区，直接沿下方无激活阻拦的线性 `x V` 通道顺畅回流（翠绿 `#2EC492` 高亮）。
    - **双语锚点**：动态词元阀门 · Token-Conditional Valve | 二阶特征路由 · Bilinear Feature Routing | 线性梯度直通 · Unblocked V Gradient

29. **`reglu_geglu_swiglu_families`**（Act 3.5 · `prose`）
    - **视觉装置**：中央门控阀门槽依次切换三枚内嵌激活芯片并联动右侧现代模型谱系矩阵：嵌入 `ReLU` 亮起 `#58C4DD` `ReGLU`；嵌入 `GELU` 亮起 `#B87BFF` `GeGLU` 并点亮右侧 `T5 v1.1 · Gemma 2 / 3 / 4`；嵌入 `Swish` 亮起 `100%` 饱和亮金 `#FFD43B` `SwiGLU`，点亮整片 `PaLM · LLaMA 1–4 · Qwen · OLMo · CS336 A1` 主流阵营。
    - **双语锚点**：门控命名法则 · [Activation] + GLU | 谷歌系配方 · GeGLU (T5 / Gemma) | 主流标配 · SwiGLU (LLaMA / Qwen)

30. **`swiglu_parameter_trap_q`**（Act 3.6 · `question`）
    - **视觉装置**：`0.4s` 切入严格的 A 类实心矩阵面积账本（`fillOpacity: 0.86`，`1.5px #FFFFFF` 细边）：左栏标准 MLP 摆放两块 `d_model × 4d_model` 蓝色 `#29ABCA` 实心矩形（`W₁, W₂`，总面积 `8 d²`）；右栏 `SwiGLU` 若按原宽度摆放 `W₁, V, W₂` 三块等大矩形，第 3 块矩阵呈珊瑚红 `#E84C5C` 溢出虚线框（总面积暴涨至 `12 d²`，`+50% Params & FLOPs`）！尾音亮起底部 `#FFD43B` 金色圆弧计时器。
    - **双语锚点**：两矩阵变三矩阵 · 2 → 3 Matrices | 参数暴涨五成 · +50% Parameter Trap | 等算力缩放系数 · Rescale Factor?

31. **`two_thirds_parameter_conservation`**（Act 3.7 · `reveal`）
    - **视觉装置**：双区联动面积证明：右栏三块实心矩阵 `W₁, V, W₂` 在保持纵向 `d_model` 不变的同时，横向宽度同步平滑压缩至原来的 `2/3`（翠绿 `#2EC492` 实心高亮），三块新矩形拼合总面积与左栏两块旧矩形严丝合缝完全相等！上方同步跳出代数恒等式 `3 · d · d_ff' = 8 d²  ⇒  d_ff' = (2/3) · 4d = (8/3)d ≈ 2.67 d_model`。
    - **双语锚点**：三分之二法则 · The 2/3 Rule | 等参数等算力 · Matched 8d² Budget | 黄金倍率 · 8/3 ≈ 2.67 d_model

32. **`shazeer_2020_replicated_error_bars`**（Act 3.8 · `number`）
    - **视觉装置**：切入本幕唯一一次浅米白 `#F2F1EC` 真实文献切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标注 `Shazeer, 2020`）：左侧列出等参数维度对照 `d_ff = 3072 (MLP) vs 2048 (GLU)`，右侧在联动坐标区绘制多随机种子重复实验均值点与工字误差棒——`SwiGLU` 与 `GeGLU`（翠绿 `#2EC492`）的完整误差棒区间显著低于 `ReLU / GELU / Swish`（`#666666` 与 `#29ABCA`）。
    - **双语锚点**：维度精准折算 · 3072 → 2048 | 多种子误差棒 · Replicated Error Bars | 同预算稳定胜出 · Parameter-Matched Win

33. **`narang_cross_task_transfer`**（Act 3.9 · `prose`）
    - **视觉装置**：`0.4s` 回到纯黑 `#000000` 画布，铺开 `12` 行候选架构变体跨任务迁移记分矩阵（列含 `Pretraining Loss · SuperGLUE · Translation · Summarization`）：上方 `9` 行花哨变体在切换任务列时纷纷转为暗灰或珊瑚红 `#E84C5C`（`opacity: 0.18`），唯独底部高亮的 `RMSNorm`、`SwiGLU` 与 `GeGLU` 三行在全部四列点亮翠绿 `#2EC492` 实心正向增益块。
    - **双语锚点**：跨代码库复核 · Cross-Codebase Audit | 花哨变体失灵 · Non-Transferring Tweaks | 普适赢家 · RMSNorm & GLU

34. **`nemotron_340b_squared_relu`**（Act 3.10 · `number`）
    - **视觉装置**：左半区绘制 `ReLU(z)² = max(0, z)²` 的品红 `#DF5296` 抛物线激活曲线（负半轴贴零形成天然高稀疏度，正半轴二次上扬）；右半区展示 `Nemotron-4 340B` 的双矩阵扁平张量并行切分块（仅 `W₁, W₂` 两块 `#19B5FE` 矩阵跨 `8` 卡利落切分，无第 3 块矩阵开销），与右侧 `95%` 主流 `SwiGLU` 星群形成鲜明对照。
    - **双语锚点**：平方 ReLU · Squared ReLU | 340B 非门控特例 · Nemotron-4 340B | 激活稀疏与双矩阵 · Sparsity & 2-Matrix TP

35. **`assignment_one_swiglu_wiring`**（Act 3.11 · `number`）
    - **视觉装置**：纯黑 `#000000` 画布展开 CS336 作业一真实 PyTorch 张量形状装配台：左侧通透琉璃代码窗（`fillOpacity: 0.35`，`2px #19B5FE` 描边）显示 `d_ff = 64 * ceil((8/3 * d_model) / 64)` 与 `W1, W2, W3` 无偏置定义；右侧动态高亮 `[B, N, d_model]` 经融合 `[W1; W3]` 升维、`SiLU(xW1) ⊙ (xW3)` 门控相乘、再经 `W2` 投回纯白残差主干的完整闭环。
    - **双语锚点**：64 倍数对齐 · Multiple-of-64 Alignment | 三矩阵装配 · W1 · W2 · W3 (No Bias) | 作业一实战 · CS336 A1 Implementation

36. **`act3_synthesis_to_positions`**（Act 3.12 · `prose`）
    - **视觉装置**：镜头拉远呈现已点亮四枚翠绿 `#2EC492` 徽记的现代单层骨架（`Outer Norm · RMSNorm · No Bias · 2/3 SwiGLU`）；随即向底端输入一串真实词元 `[ "dog", "bites", "man" ]`，将其与洗牌后的 `[ "man", "bites", "dog" ]` 并排送入无位置编码的模型，各通道输出集合完全重合（闪烁亮金 `#FFD43B` 警示框），引出第四幕章卡。
    - **双语锚点**：通道组件齐备 · Channel Ops Complete | 词序完全盲视 · Blind to Word Order | 下一站：位置几何 · Next: RoPE Geometry

---

## Act 4 · 旋转位置编码 RoPE：用二维旋转矩阵刻画相对距离 · Rotary Position Embeddings: Relative Distance via 2D Rotations

37. **`attention_permutation_blindness`**（Act 4.1 · `prose`）
    - **视觉装置**：`4s` 章卡后纯黑 `#000000` 画布中央铺开 `3×3` 注意力内积矩阵 `Q Kᵀ`（A 类实心色块，内标精确小数）与右侧加权求和 `∑ αᵢⱼ vⱼ`：顶部输入词元格 `["dog", "bites", "man"]`（青 `#19B5FE`）执行一次平滑置换洗牌变为 `["man", "bites", "dog"]`，下方对应的行与列同步交换，每个词分到的上下文混合向量数值一字不差（珊瑚红 `#E84C5C` 框标 `Bag-of-Words Equivariance`）。
    - **双语锚点**：纯内积与求和 · Dot Products & Sums | 置换等变性 · Permutation Equivariance | 词袋退化 · Unordered Bag of Words

38. **`sinusoidal_and_learned_absolute_flaws`**（Act 4.2 · `prose`）
    - **视觉装置**：上下分栏演示前两代绝对位置方案：上栏绘制 `2017` 多频正余弦波叠加入底端词向量 `xᵢ + pᵢ`（蓝 `#29ABCA`）；下栏绘制 `GPT-2 / GPT-3` 的离散位置嵌入查找表 `0 .. N_max−1`（紫 `#B87BFF`）。同一短语 `"we know"` 在下标 `(0, 1)` 与 `(500, 501)` 处亮起截然不同的合成向量，而当序列游标越过右侧 `N_max` 红线时，查找表悬空触发珊瑚红 `#E84C5C` 越界断崖。
    - **双语锚点**：底端加法编码 · Additive Input PE | 绝对下标失配 · Shift Mismatch | 窗口硬断崖 · Context Cliff (> N_max)

39. **`t5_relative_biases_and_alibi`**（Act 4.3 · `prose`）
    - **视觉装置**：聚焦中央 `N × N` 注意力打分网格（`T5 · Chinchilla · ALiBi`）：底层词向量保持纯净，另一块按对角线距离 `i − j` 阶梯递减的亮橙 `#F25C3B` 偏置矩阵 `+ B_{i−j}` 从侧方直接拍入 `Q Kᵀ` 网格之上。右侧公式 `score(i,j) = qᵢᵀ kⱼ + b(i−j)` 中，`+ b(i−j)` 被亮金 `#FFD43B` 虚线框标出无法拆回左右单向量的内积乘积。
    - **双语锚点**：矩阵内注入偏置 · Attention Matrix Bias | 对角距离阶梯 · T5 & ALiBi Offsets | 内积分解失效 · No q̃ᵢᵀ k̃ⱼ Factorization

40. **`rope_inner_product_desideratum_q`**（Act 4.4 · `question`）
    - **视觉装置**：纯黑画布上半区居中点亮黄金目标方程 `⟨ f(x, i), f(y, j) ⟩ = g(x, y, i − j)`（纯白 `#FFFFFF` 公式配亮金 `#FFD43B` 下框高亮 `i − j`）；下半区并列三枚已排查方案槽——`Sinusoidal`（漏绝对交叉项）、`Learned Absolute`（非相对）、`ALiBi`（非纯内积）均压暗至 `opacity: 0.18`，中央留出一座待解锁的亮青 `#58C4DD` 二维单位圆几何台，底部亮起 `#FFD43B` 圆弧计时器。
    - **双语锚点**：相对内积方程 · Pure Relative Dot Product | 零绝对交叉项 · Zero Cross-Terms | 几何不变量 · Geometric Invariant?

41. **`additive_cross_terms_vs_orthogonal_rotation`**（Act 4.5 · `reveal`）
    - **视觉装置**：左右双区联动证明：左区展开加法内积 `(x + pᵢ)ᵀ(y + pⱼ) = xᵀy + xᵀpⱼ + pᵢᵀy + pᵢᵀpⱼ`，中间两项绝对交叉项泛起珊瑚红 `#E84C5C` 警示并压暗；右区二维单位圆（`#666666` 细圆环）上，向量 `R(iθ)x`（青 `#19B5FE`）与 `R(jθ)y`（亮金 `#FFD43B`）同步旋转，下方代数式 `xᵀ R(iθ)ᵀ R(jθ) y = xᵀ R((j−i)θ) y` 瞬间收拢抵消绝对下标，翠绿 `#2EC492` 内积读数纹丝不动！
    - **双语锚点**：加法交叉项污染 · Additive Cross-Terms | 正交旋转相消 · R(iθ)ᵀR(jθ) = R((j−i)θ) | 纯相对夹角 · Pure Relative Angle

42. **`we_know_classroom_hand_trace`**（Act 4.6 · `number`）
    - **视觉装置**：复用二维单位圆展开上下双圆盘课堂手算追踪：上盘对应短语 `"we know that"`——`we`（下标 `0`）停在基准角 `0θ`（青 `#19B5FE`），`know`（下标 `1`）逆时针转 `1θ`（金 `#FFD43B`），扇形夹角高亮为 `1θ`；下盘对应 `"of course we know"`——前两词压暗，`we`（下标 `2`）转 `2θ`，`know`（下标 `3`）转 `3θ`，两根指针同步前旋 `+2θ`，夹角弧精准锁定 `3θ − 2θ = 1θ`（翠绿 `#2EC492` 等号锁定点积相等）。
    - **双语锚点**：we know that (0θ, 1θ) | of course we know (2θ, 3θ) | 夹角恒为一倍 θ · Gap 3θ − 2θ = 1θ

43. **`block_diagonal_2d_slices_in_d_dim`**（Act 4.7 · `prose`）
    - **视觉装置**：镜头拉远将一根竖直 `d` 维列向量（演示 `8` 格微缩切片 `[x₀, x₁ | x₂, x₃ | ...]`）按相邻两维涂成四组不同高饱和色对（`#19B5FE`、`#2EC492`、`#FFD43B`、`#B87BFF`）；右侧同步展开 `d × d` 分块对角旋转矩阵，主对角线上整齐排列 `d/2` 枚独立的 `2×2` 实心旋转小方块 `[cos mθₖ, −sin mθₖ; sin mθₖ, cos mθₖ]`，其余非对角空白区全为零。
    - **双语锚点**：两两切片配对 · d/2 Coordinate Pairs | 分块对角旋转 · Block-Diagonal 2×2 | 化高维为二维 · Reduce d-Dim to 2D

44. **`multi_scale_frequency_spectrum`**（Act 4.8 · `prose`）
    - **视觉装置**：将 `d/2` 对二维切片展开为一字排开的 `6` 只微型旋转表盘阵列（自左 `k = 0` 至右 `k = d/2−1`，标注 `θₖ = 10000^(−2k/d)`）：随着顶部词元游标 `m = 1, 2, ... 100` 快速推进，左端亮金 `#FFD43B` 高频表盘飞速旋转捕捉紧邻词距，中段亮青 `#58C4DD` 中频盘稳步推进，右端紫色 `#B87BFF` 超低频表盘如时针般缓慢偏转，锚定千词跨度。
    - **双语锚点**：几何频率谱 · θₖ = 10000^(−2k/d) | 高频抓近邻 · Fast Local Syntax | 低频锁长程 · Slow Long-Range

45. **`sparse_sin_cos_implementation_qk_only`**（Act 4.9 · `prose`）
    - **视觉装置**：切回单层多头注意力内部扁平接线图：底端词嵌入输入保持纯白洁净无加法；在每层注意力内部，预计算好的 `cos(mθ), sin(mθ)` 稀疏乘法器（翠绿 `#2EC492`）精准夹在 `Q` 与 `K` 两条支路上完成 `O(d)` 逐对旋转，而右侧第三条 `V` 支路（`#29ABCA`）笔直绕过旋转器原样进入加权求和，顶部高亮 `Apply at Every Attention Layer`。
    - **双语锚点**：线性稀疏乘法 · O(d) Sin/Cos Multiply | 仅旋转 Q 与 K · Rotate Q & K Only (V Raw) | 逐层刷新位置 · Every Attention Layer

46. **`su_blog_to_gptj_to_universal_standard`**（Act 4.10 · `prose`）
    - **视觉装置**：切入本幕唯一一次浅米白 `#F2F1EC` 真实文献切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标注 `Su et al., 2021`）：左半展示复平面欧拉乘子 `⟨Re(q e^{imθ}), Re(k e^{inθ})⟩` 核心式，右半纯黑联动时间轨从 `2021 苏剑林博客 / RoFormer` 点亮 `#19B5FE`，传至开源先驱 `EleutherAI GPT-J`（`#FFD43B`），再扩散点亮 `PaLM → LLaMA → 2024+ 全行业标配`（翠绿 `#2EC492`）。
    - **双语锚点**：复平面渊源 · RoFormer (Su, 2021) | 开源验证先驱 · GPT-J Adoption | 2024+ 全行业统治 · Universal Standard

47. **`gemma4_proportional_rope_prope`**（Act 4.11 · `prose`）
    - **视觉装置**：`0.4s` 回归纯黑画布，重新调出 `6` 只从高频到超低频的二维表盘阵列（角标 `Gemma 4 · p-RoPE`）：先观察最右侧两只极低频表盘指针近乎静止不动，随即一道亮金 `#FFD43B` 分界线落下，仅保留左侧部分坐标对继续执行 `#19B5FE` 旋转，将右侧低频通道关闭旋转、化作笔直的翠绿 `#2EC492` 纯语义直通向量槽。
    - **双语锚点**：比例旋转编码 · Proportional RoPE (p-RoPE) | 省去极低频旋转 · Drop Static Low-Freq | 纯语义直通槽 · Pure Semantic Channels

48. **`preview_nope_and_context_flux`**（Act 4.12 · `prose`）
    - **视觉装置**：镜头拉远将四座核心积木（`Outer Norm`、`RMSNorm + No Bias`、`2/3 SwiGLU`、`RoPE / p-RoPE`）拼成完整发光的现代 Transformer 层蓝图，右上角闪现一枚局部 `RoPE` 交替全局 `NoPE` 的微缩层叠预告标；随后蓝图平滑收拢至左侧，右侧弹出一份待填数字的 `TransformerConfig` 参数表（`d_ff = ? · n_heads = ? · n_layers = ? · vocab = ? · wd = ?`），衔接第五幕。
    - **双语锚点**：局部与无位置混合 · RoPE + NoPE Preview | 现代积木合龙 · Modern Block Complete | 实例化参数表 · Config Hyperparameters

---

## Act 5 · 超参数盆地与单轮预训练的权重衰减之谜 · Hyperparameter Basins & The Weight Decay Paradox

49. **`instantiating_hyperparameter_wall`**（Act 5.1 · `prose`）
    - **视觉装置**：`4s` 章卡后纯黑 `#000000` 画布展开占宽 `76%` 的直角通透琉璃配置窗 `TransformerConfig`（`fillOpacity: 0.35`，`2px #19B5FE` 描边，等宽纯白文本），右侧联动展开五轴微缩搜索网格：`d_ff / d_model`、`n_heads × d_head`、`d_model / n_layers`、`vocab_size`、`weight_decay`；起初网格星点散乱（`opacity: 0.20`），伴随口播迅速向五条清晰的亮金 `#FFD43B` 行业窄带聚拢。
    - **双语锚点**：配置实例化 · Model Instantiation | 五维超参空间 · 5 Hyperparameter Axes | 行业收敛带 · Industry Consensus

50. **`ffn_multiplier_4x_267x_35x`**（Act 5.2 · `number`）
    - **视觉装置**：聚焦第一根水平比例标尺 `d_ff / d_model`（`#666666` 刻度线，范围 `1× — 6×`）：自右向左再居中依次点亮三座高饱和实心锚点柱——`4.0×` 经典非门控 MLP（青 `#19B5FE`，标 `Vaswani · GPT-3`）、经 `× 2/3` 参数折算落点的 `2.5× – 2.67×` 标准门控带（翠绿 `#2EC492`，标 `PaLM · Qwen · OLMo`），以及乘 `1.33` 补偿注意力精简的 `3.5×`（亮金 `#FFD43B`，标 `LLaMA 2`）。
    - **双语锚点**：经典四倍律 · Classic 4.0× MLP | 门控折算带 · 2.5× – 2.67× GLU | 容量倾斜 · LLaMA 2 (~3.5×)

51. **`t5_64x_hubris_and_v11_retreat`**（Act 5.3 · `number`）
    - **视觉装置**：水平标尺向右剧烈拉宽切换为对数轴 `1× — 100×`：左端 `2.5× – 4×` 行业簇保持常亮，远端 `64×` 刻度处孤零零升起一根高耸的亮橙 `#F25C3B` 实心巨柱（标 `Original T5 · 64×`，内嵌巨型矩阵乘示意块）；紧接着一道俏皮的亮金 `#FFD43B` 虚线回跳弧从 `64×` 凌空跨过整条坐标轴，精准落回左端翠绿 `#2EC492` 的 `2.5×`（标 `T5 v1.1`）。
    - **双语锚点**：极端六十四倍 · Original T5 (64×) | 大矩阵执念 · Giant MatMul MFU | 悄然回调 · T5 v1.1 → 2.5×

52. **`kaplan_flat_basin_1_to_10`**（Act 5.4 · `number`）
    - **视觉装置**：切入本幕唯一一次浅米白 `#F2F1EC` 真实文献切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标注 `Kaplan et al., 2020`）：呈现固定参数量下 `d_ff / d_model` 对验证损失的扫描曲线，并在右侧纯黑联动区同步放大——`1×` 至 `10×` 底部铺开宽阔平坦的翠绿 `#2EC492` 盆地（`2.5×, 2.67×, 3.5×, 4×` 均稳坐谷底，`ΔLoss ≈ 0`），而越过 `10×` 迈向 `64×–100×` 右壁呈珊瑚红 `#E84C5C` 二次方陡升。
    - **双语锚点**：宽阔平坦盆地 · 1× – 10× Flat Basin | 算力低效陡壁 · Quadratic Rise (>10×) | 缩放定律扫参 · Kaplan Sweep

53. **`multi_head_conservation_rule`**（Act 5.5 · `number`）
    - **视觉装置**：`0.4s` 回归纯黑 `#000000` 画布，展开多头维度守恒几何尺 `(n_heads × d_head) / d_model`：上方将宽 `d_model` 的整条青色 `#19B5FE` 向量等分为 `H = 32` 格宽 `d_head = d/H` 的子块，乘积严丝合缝拼回原宽；下方模型散点条上，几乎全部现代模型凝结在 `Ratio = 1.0` 的翠绿 `#2EC492` 中心线上，仅两侧暗淡标出谷歌特例 `T5` 与 `LaMDA`（`opacity: 0.22`）。
    - **双语锚点**：多头总维守恒 · H × d_head = d_model | 共识比值 1.0 · Ratio ≈ 1.0 | 宽容盆地 · Forgiving Head Basin

54. **`aspect_ratio_100_sweet_spot`**（Act 5.6 · `number`）
    - **视觉装置**：画布左半区演示三种等参数矩形剪影对比：极深细高塔（压暗 `0.18`）、居中黄金比例矩形 `d_model / n_layers ≈ 100`（`100%` 饱和亮金 `#FFD43B` 描边）、极扁宽平层（压暗 `0.18`）；右半区绘制跨尺度等算力曲线簇（`GPT-3 · LLaMA 1–3 · Qwen` 实测点），无论模型从 `1B` 放大至 `100B+`，各条曲线谷底均整齐对齐在横轴 `Aspect Ratio ≈ 100` 垂线上。
    - **双语锚点**：深宽纵横比 · d_model / n_layers | 百维每层甜点 · Sweet Spot ≈ 100 | 等比例放大 · Scale-Invariant Shape

55. **`tay_scale_efficiently_tp_vs_pp`**（Act 5.7 · `prose`）
    - **视觉装置**：上下双区联动揭示 `≈ 100` 背后的系统铁律（角标 `Tay et al., 2021`）：上区展示同 FLOPs 预算下中等深宽变化的损失水平线；下区对比 `8× GPU` 分布式切分——左侧超深窄模型被迫按层切段做 `Pipeline Parallelism`，泳道间露出大片珊瑚红 `#E84C5C` 气泡等待空隙；右侧适宽模型在节点内沿高速 `NVLink` 纵向切开矩阵做 `Tensor Parallelism`，翠绿 `#2EC492` 计算块满格紧凑对齐。
    - **双语锚点**：总算力主导 · Total FLOPs Dominate | 流水线并行气泡 · Pipeline Bubbles | 张量并行满载 · Clean Tensor Parallel

56. **`vocab_30k_to_200k_and_bits_per_byte`**（Act 5.8 · `number`）
    - **视觉装置**：`0.4s` 切换为左右联动的词表世代与公平评测台：左区升起两簇高饱和实心阶梯柱——早期英文单语簇 `~30,000`（蓝 `#29ABCA`）对比后 LLaMA 多语种生产簇 `100,000 – 200,000`（亮金 `#FFD43B`，标 `GPT-4 · LLaMA 3 · Qwen · Gemma`）；右区展示同一段 `UTF-8` 原始字节流，划去不可跨词表直比的 `Per-Token Perplexity`（珊瑚红叉），高亮公平不变量 `Bits per Byte = Total NLL / Raw Bytes`（翠绿 `#2EC492`）。
    - **双语锚点**：词表世代跃迁 · 30k → 100k–200k | 多语言大词表 · Multilingual Vocab | 每字节比特数 · Bits per Byte (BPB)

57. **`single_pass_overfitting_paradox_q`**（Act 5.9 · `question`）
    - **视觉装置**：`0.4s` 清空画布展开单轮预训练传送带装置：左侧海量网页词元流单向穿过模型仅 `1 Epoch`（标 `Single-Pass SGD · Tokens > FLOPs`），绝不回头重读；左下角 `Dropout` 琉璃开关熄灭压暗至 `opacity: 0.16`，右下角 `Weight Decay (λ = 0.1)` 却闪烁刺眼的亮金 `#FFD43B` 高亮框与悬念问号，尾音启动底部金色圆弧思考倒计时器。
    - **双语锚点**：单轮语料遍历 · Single-Pass Pretraining | Dropout 退场 · Zero Memorization | 权重衰减之谜 · Why Weight Decay?

58. **`weight_decay_not_regularizer_on_yx`**（Act 5.10 · `prose`）
    - **视觉装置**：左半区绘制精准的 `Training Loss`（横轴）对 `Validation Loss`（纵轴）二维散点图（`#666666` 坐标轴）：一条锐利的纯白虚线标出 `y = x` 对角线，从 `λ = 0` 到强 `Weight Decay` 的 `6` 枚彩色实验实心圆点（`#58C4DD`、`#19B5FE`、`#FFD43B`、`#2EC492`）分毫不差全部串在 `y = x` 直线上，泛化间距标尺显示 `Val − Train = 0.000`！
    - **双语锚点**：严格贴合对角线 · On the y = x Line | 零泛化缺口 · Zero Overfitting Gap | 非传统正则化 · Not a Regularizer

59. **`weight_decay_lr_cooldown_synergy`**（Act 5.11 · `reveal`）
    - **视觉装置**：保留左区 `y = x` 散点作证，右半区展开上下联动的 `Training Loss` 轨迹与底部 `Cosine / Cooldown LR` 学习率退火曲线（角标 `D'Angelo et al., 2024`）：恒定高学习率前段，`λ = 0` 橙线 `#F25C3B` 略微领先，强权重衰减青线 `#19B5FE` 稳控参数范数 `‖W‖` 蓄力；一旦学习率曲线开始下坡冷却，青线瞬间转为翠绿 `#2EC492` 陡峭下潜反超，定格于显著更低的终点训练损失！
    - **双语锚点**：耦合学习率退火 · WD × LR Cooldown | 调控有效步长 · Effective Step Scale | 终局陡峭下潜 · Deeper Final Minimum

60. **`act5_basins_vs_couplings`**（Act 5.12 · `prose`）
    - **视觉装置**：镜头拉远收拢全幕五块仪表盘：左四块结构仪表（`FFN 2.67×–4×`、`Head Ratio 1.0`、`Aspect ≈ 100`、`Vocab 100k–200k`）稳稳亮着翠绿 `#2EC492` 平坦盆地指示灯；唯独右侧优化耦合区闪起紧迫的珊瑚红 `#E84C5C` 高额算力预警波纹，引出百万美元级中途尖峰危机，衔接第六幕章卡。
    - **双语锚点**：宽容结构盆地 · Forgiving Shape Basins | 优化器强耦合 · Optimizer Couplings | 百万美元防崩 · Frontier Stability

---

## Act 6 · 驯服指数爆炸：Z-Loss、QK-Norm 与软截断实证 · Taming Exponentials: Z-Loss, QK-Norm & Soft-Capping

61. **`million_dollar_loss_spikes`**（Act 6.1 · `prose`）
    - **视觉装置**：`4s` 章卡后纯黑 `#000000` 画布展开全幅前沿预训练监控台（横轴 `Steps`，双纵轴 `Training Loss` 与 `‖∇W‖`）：前 `50%` 赛程亮青 `#58C4DD` 损失曲线平滑下行，行至中点突然连续炸起三根直冲画布顶端的珊瑚红 `#E84C5C` 摩天锯齿尖峰，下方梯度范数同步爆表跳出 `NaN / Unrecoverable`，右上角亮金预算表停滞在 `$5,000,000+ Burned` 警示态。
    - **双语锚点**：中途损失尖峰 · Mid-Training Loss Spikes | 梯度范数爆表 · Exploding Gradient Norms | 不可逆坏死 · Unrecoverable Run

62. **`anatomy_of_two_softmax_chokepoints`**（Act 6.2 · `prose`）
    - **视觉装置**：`0.4s` 清空后左半区竖立现代 Transformer 全塔剖面，将其余线性与残差层压暗至 `opacity: 0.18`，唯独点亮顶端 `Output Vocabulary Softmax` 与每层内部的 `Attention Softmax` 两处珊瑚红 `#E84C5C` 高危框；右半区放大公式 `Softmax(u)ᵢ = exp(uᵢ) / ∑ⱼ exp(uⱼ)`，用亮橙 `#F25C3B` 框出分子指数 `exp(uᵢ)`（上溢风险），用珊瑚红框出分母除法 `/ Z`（趋零与爆炸风险）。
    - **双语锚点**：两处数值雷区 · Two Softmax Danger Zones | 指数上溢 · Exponential Overflow | 配分除法风险 · Partition Division

63. **`output_softmax_shift_overparameterization`**（Act 6.3 · `prose`）
    - **视觉装置**：推镜聚焦顶端 `Output Softmax` 双区联动台：上方展示对数概率分解 `log p(x) = uₓ − log Z`（其中 `Z = ∑ exp(uᵥ)`，横跨 `128k` 词表）；下方并列原始打分柱 `u` 与输出概率柱 `p`。当一枚亮橙 `#F25C3B` 平移滑块给全部 `u` 同步加上漂移常数 `+ c`（`+10 → +80`）时，右侧概率柱 `p` 纹丝不动，而中间的 `log Z` 读数条却一路狂飙撞碎 `BF16` 上限红线！
    - **双语锚点**：对数配分分解 · log p(x) = uₓ − log Z | 平移过参数化 · Shift Overparameterization | 配分漂移溢出 · Unchecked log Z Drift

64. **`devlin_z_loss_derivation`**（Act 6.4 · `number`）
    - **视觉装置**：沿用输出端联动台，在主交叉熵公式右侧嵌入高饱和亮金 `#FFD43B` 正则项 `+ α · (log Z)²`（角标 `Devlin et al., 2014`）：下方立即浮现一条以 `log Z = 0` 为谷底的光滑翠绿 `#2EC492` 二次抛物线势能碗，将原本向右乱漂的 `log Z` 小球稳稳拉回原点 `0`（旁显 `Z ≈ 1.00`），右侧点亮采用阵营锚点 `PaLM · Baichuan · DCLM · OLMo`。
    - **双语锚点**：Z-Loss 惩罚项 · α (log Z)² | 锚定配分归零 · Pin log Z ≈ 0 (Z ≈ 1) | 零表达力折损 · Zero Expressive Loss

65. **`attention_logit_growth_crisis`**（Act 6.5 · `prose`）
    - **视觉装置**：镜头由塔顶急速俯冲进入层内 `Multi-Head Attention` 腹地：虽然入口处有 `Pre-Norm`，但随着训练步数推进，无约束投影矩阵 `W_Q` 与 `W_K` 的范数柱缓缓长高，生成的查询向量 `qᵢ` 与键向量 `kⱼ` 箭头在圆盘外越拉越长，导致右侧点积矩阵 `Q Kᵀ / √d` 格点由温和蓝色迅速烧成刺眼的亮橙 `#F25C3B` 极端高值（`+60 ~ +120`）。
    - **双语锚点**：层内注意力雷区 · Attention Softmax | 查询键模长失控 · Unbounded Q & K Norms | 点积平方暴涨 · Extreme Logit Growth

66. **`attention_entropy_collapse_and_zero_grads_q`**（Act 6.6 · `question`）
    - **视觉装置**：保持高热 `Q Kᵀ` 格点，联动下方注意力分布柱与反向雅可比矩阵：当最大打分冲上 `+80`，`Softmax` 分布瞬间硬化为一根孤立的 `1.000` 独热尖刺（其余全 `0.000`，标 `Entropy Collapse`），下方导数流跌入死寂零线后紧接着触发剧烈珊瑚红 `#E84C5C` 反弹尖峰！画面定格于 `Q`、`K` 汇入点积前的空白接口，亮起底部 `#FFD43B` 圆弧思考计时器。
    - **双语锚点**：注意力熵坍缩 · One-Hot Entropy Collapse | 梯度归零与反弹 · Vanishing Jacobian & Spikes | 源头锁尺度 · Source Scale Clamp?

67. **`qk_norm_sprinkle_rmsnorm`**（Act 6.7 · `reveal`）
    - **视觉装置**：两枚高饱和翠绿 `#2EC492` 通透琉璃模块 `RMSNorm` 利落地嵌入 `Q` 与 `K` 进入矩阵乘之前的咽喉位置（点亮大字锚点 `QK-Norm`）！原本疯长的 `qᵢ` 与 `kⱼ` 向量穿过归一化闸门后瞬间被规整拉回单位半径安全环（`Scale ≈ 1.0`），右侧原本滚烫发红的 `Q Kᵀ` 矩阵立刻平复为温润均衡的青蓝 `#19B5FE` 分布，反向梯度恢复顺畅流动。
    - **双语锚点**：查询键归一化 · Per-Head QK-Norm | 锚定单位尺度 · Unit Input Scale (≈ 1) | 根除注意力退化 · Cure Attention Collapse

68. **`vit22b_chameleon_idefics_lineage`**（Act 6.8 · `prose`）
    - **视觉装置**：在 `QK-Norm` 右侧展开跨模态源流谱系台：上方先展示图像分块词元（亮橙 `#F25C3B` 高范数条）与文本词元（青 `#19B5FE` 常规范数条）混流进入 `ViT-22B · IDEFICS · Chameleon` 时经 `QK-Norm` 拉齐尺度（角标 `Dehghani et al., 2023`）；下方箭头顺势汇入 `2025–2026` 纯文本开源主力阵营（`OLMo 2 · Gemma 3/4 · Qwen 3 · Marin` 全数亮起翠绿 `#2EC492`）。
    - **双语锚点**：视觉与多模态起源 · ViT-22B & Chameleon | 跨模态范数对齐 · Align Modal Scales | 纯文本全面普及 · Standard LLM Armor

69. **`gemma_logit_soft_capping_tanh`**（Act 6.9 · `prose`）
    - **视觉装置**：`0.4s` 切入左右双方案机制对比台：左栏保留温和控输入的 `QK-Norm`；右栏展开谷歌 `Gemma 2 / 3 / 4` 的硬边界防线 `Logit Soft-Capping`——绘制 `y = c · tanh(x / c)` 的紫色 `#B87BFF` S 形平滑饱和曲线，上下两条水平珊瑚红 `#E84C5C` 渐近虚线死死标定硬天花板 `+c` 与 `-c`，任何冲高打分撞上曲线后均被强制压平在 `±c` 以内。
    - **双语锚点**：双曲正切软截断 · c · tanh(logits / c) | 硬性上下封顶 · Bounded at ±c | 谷歌家族防线 · Gemma 2 / 3 / 4

70. **`nvidia_ablation_qknorm_vs_softcap`**（Act 6.10 · `reveal`）
    - **视觉装置**：切入本幕唯一一次浅米白 `#F2F1EC` 真实文献切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标注 `Rybakov et al., NVIDIA, 2024`）联动纯黑精度对比柱：中间 `Baseline` 定为基准线；右柱 `Soft-Capping Alone` 因 `±c` 封顶挡死了极高置信度尖峰而出现亮橙 `#F25C3B` 困惑度劣化；左柱 `QK-Norm` 凭借可学习增益 `γ` 保住锐度并推高峰值学习率，亮起翠绿 `#2EC492` 最优收敛柱！
    - **双语锚点**：软截断锁死置信上限 · Confidence Ceiling Penalty | 推高学习率红利 · Higher Peak LR | QK-Norm 实测胜出 · NVIDIA Ablation Winner

71. **`norm_evolution_full_map`**（Act 6.11 · `prose`）
    - **视觉装置**：`0.4s` 回到纯黑 `#000000` 全景架构纵剖图做十年首尾呼应：左列微缩暗显 `2017` 主干上的两枚红锁 `LN`（`opacity: 0.18`）；右列放大 `2026` 现代块——中央纯白 `#FFFFFF` 残差高速路纤尘不染，外围依次点亮五处青绿守护星：`Pre-Norm`、`Post-Sublayer Norm`、`Q-Norm`、`K-Norm` 以及顶端的亮金 `#FFD43B` `Z-Loss`。
    - **双语锚点**：主干彻底净空 · Spotless Residual Highway | 四处外置 RMSNorm · Pre + Post + QK-Norm | 顶层配分护航 · Output Z-Loss

72. **`bridge_training_to_deployment`**（Act 6.12 · `prose`）
    - **视觉装置**：监控台上翠绿 `#2EC492` 预训练损失曲线平稳滑至终点并亮起 `Checkpoint Ready`；随即镜头向右大幅横移切换场景——单块训练权重矩阵被复制部署到线上推理服务器，右侧成千上万条实时并发用户对话框流涌入，自回归逐词光标一格一格跳动，显存带宽警示灯由绿转红，拉开第七幕终章。
    - **双语锚点**：预训练平安收官 · Stable Checkpoint | 线上交互并发 · Live User Serving | 训推瓶颈反转 · Deployment Bottleneck Flip

---

## Act 7 · 推理内存墙重塑架构：KV Cache、MQA/GQA 与长上下文混合层 · Inference-Driven Design: KV Cache, MQA/GQA & Hybrid Schedules

73. **`serving_two_bills_flops_and_hbm`**（Act 7.1 · `prose`）
    - **视觉装置**：`4s` 章卡后纯黑 `#000000` 画布中央并立两只高精度实时资源计量表：左表 `Compute FLOPs`（亮金 `#FFD43B` 实心刻度条）计量矩阵乘加算力开销，右表 `HBM Memory Accesses`（亮青 `#58C4DD` 实心刻度条）计量片外显存字节搬运量；下方横置算术强度天平 `Bytes / FLOP`，直观确立延迟与吞吐受双表共同制约的物理前提。
    - **双语锚点**：双份硬件账单 · FLOPs & HBM Traffic | 访存计算比 · Memory-to-Compute Ratio | 推理延迟命门 · Serving Latency & Utilization

74. **`prefill_parallel_compute_bound`**（Act 7.2 · `number`）
    - **视觉装置**：展开 `Training / Prompt Prefill` 并行数据流台：左侧形状为 `[B, N, d]` 的整块亮青 `#58C4DD` 提示词张量一次性撞上 `[d, d]` 权重矩阵，张量核心瞬间亮满翠绿 `#2EC492` 满载格！右侧双区联动公式清晰列出：`Ops = O(B N d²)`，`Mem = O(B N d + B N² + d²)`，相除化简亮出极小访存比 `1 / d_head + 1 / (B N)`，稳居屋顶线平顶。
    - **双语锚点**：并行预填充 · Parallel Prompt Prefill | 权重一次摊薄 · Amortized O(d²) Read | 高算术强度 · Ratio ≈ 1/k + 1/(BN)

75. **`autoregressive_decode_and_kv_cache`**（Act 7.3 · `prose`）
    - **视觉装置**：平滑切入右半场 `Autoregressive Decode` 逐词生成台：顶部输出栏每次仅能吐出 `1` 枚亮金 `#FFD43B` 新词元并回环喂入下一步（标 `Sequential 1-by-1`）。下方显存槽内铺开不断向右生长的蓝青 `#29ABCA` 与 `#58C4DD` 双层长条矩阵 `KV Cache (Past Keys & Values)`，最新词元的单列 `qₜ` 扫过整条历史缓存免去重算前缀，省下 `O(N³)` 算力。
    - **双语锚点**：串行逐词生成 · One-by-One Decode | 历史键值缓存 · KV Cache Reuse | 免除前缀重算 · Save Redundant Compute

76. **`decode_arithmetic_intensity_collapse`**（Act 7.4 · `number`）
    - **视觉装置**：在同一解码台上叠加严峻的 `N` 步累计访存动画：每吐 `1` 词，一道珊瑚红 `#E84C5C` 宽脉冲不仅重搬整块 `d²` 权重（`N` 步累计 `N d²`），还把长度递增的 `KV Cache` 全量重读一遍（`N` 步三角形累加面积化作实心红块 `O(B N² d)`）！右侧公式同步相除：`O(B N² d + N d²) / O(B N d²)` 凝结为醒目的珊瑚红大字 `N / d + 1 / B`，GPU 利用率指针暴跌至谷底。
    - **双语锚点**：逐步重搬缓存 · O(B N² d + N d²) Memory | 算术强度崩塌 · Memory-Bound Decode | 核心瓶颈式 · Ratio = N/d + 1/B

77. **`stubborn_n_over_d_wall_q`**（Act 7.5 · `question`）
    - **视觉装置**：推镜放大公式 `N / d + 1 / B` 做双项滑块实验：先向右拉大并发批大小滑块 `B ↑`，右项 `1 / B` 迅速缩窄压暗至 `opacity: 0.20`；再向右拉长上下文长度滑块 `N → 128k`，分子分母中的 `B` 被一道亮金斜线同时划消，左项 `N / d` 化作一面高耸入云的珊瑚红 `#E84C5C` 显存带宽高墙堵死通道！底部中央亮起 `#FFD43B` 金色圆弧计时器。
    - **双语锚点**：拼批消解 1/B · Batching Shrinks 1/B | 批大小彻底相消 · B Cancels Out of N/d | 长上下文死结 · Slash N/d Wall?

78. **`shazeer_mqa_divide_by_h`**（Act 7.6 · `reveal`）
    - **视觉装置**：三联扁平注意力头拓扑原地展开前两列（角标 `Shazeer, 2019`）：左列标准 `MHA` 排开 `8` 枚青色 `#19B5FE` 查询头配 `8` 组独立键值头（宽厚 KV 块）；中列 `MQA` 保留全部 `8` 枚查询头，下方 `8` 组键值瞬间向中心坍缩合拢为唯一 `1` 枚亮金 `#FFD43B` 共享 `K` 头与 `1` 枚 `V` 头！右侧公式分母立刻跳入因子 `H` 变为 `N / (d · H)`，带宽红墙骤降八分之七，但精度表亮起橙色 `#F25C3B` 下滑警示。
    - **双语锚点**：多查询注意力 · Multi-Query Attention (MQA) | 单组键值全共享 · 1 Shared KV Head | 分母乘入头数 · N / (d · H) Speedup

79. **`ainslie_gqa_pareto_sweet_spot`**（Act 7.7 · `number`）
    - **视觉装置**：点亮右列第三拓扑 `Grouped-Query Attention (GQA)` 并切入本幕唯一一次浅米白 `#F2F1EC` 真实文献切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标注 `Ainslie et al., 2023`）：`8` 枚查询头每 `4` 个一组汇入 `G = 2` 组翠绿 `#2EC492` 共享键值头；联动帕累托图（横轴 `Time / Sample`，纵轴 `Downstream Score`）上，`GQA` 精准钉在左上角黄金拐点——速度紧贴 `MQA`，质量紧贴 `MHA`！
    - **双语锚点**：分组查询注意力 · Grouped-Query Attention (GQA) | 组共享旋钮 · G Key-Value Groups | 帕累托最优 · Speed of MQA + Quality of MHA

80. **`mla_and_gemma4_per_layer_embeddings`**（Act 7.8 · `prose`）
    - **视觉装置**：`0.4s` 回到纯黑 `#000000` 画布，左右并列两座前沿训推权衡微缩装置：左框 `DeepSeek-V2 · MLA` 展示键值经低秩下投影压入极窄亮金 `#FFD43B` 潜向量缓存槽 `c_KV` 再上投影还原（标 `Next Lecture Preview`）；右框 `Gemma 4` 展示每层独立挂载紫色 `#B87BFF` 词嵌入查找表 `Per-Layer Embeddings`，以廉价参数显存换取计算表达力。
    - **双语锚点**：多头潜在注意力 · DeepSeek-V2 MLA | 逐层独立嵌入 · Gemma 4 Layer Embeddings | 显存换算力 · Memory-FLOPs Tradeoff

81. **`long_context_sliding_window_revival`**（Act 7.9 · `number`）
    - **视觉装置**：左半区绘制超长序列 `N × N` 下三角注意力掩码方阵：原本占满下半三角的高昂珊瑚红全注意力，切换为紧贴主对角线的窄带亮青 `#58C4DD` 局部滑动窗口 `Sliding Window`；右半区竖起 `Cohere Command A` 的四层循环模块塔——底层连续 `3` 层亮青局部窗口层，顶叠 `1` 层亮金 `#FFD43B` 全三角全局注意力层（醒目标注 `3 : 1 Cadence`），局部感受野逐层汇聚贯通全篇。
    - **双语锚点**：窄带滑动窗口 · Banded Sliding Window | 四层三比一循环 · 3 Local : 1 Global | 开源长窗复兴 · Cohere Command A

82. **`nope_and_2026_hybrid_stacks`**（Act 7.10 · `prose`）
    - **视觉装置**：沿用四层混合塔横向铺开 `2025–2026` 三大门派并列图谱：首列 `Cohere Command A` 在 `3` 层局部窗标 `RoPE`、顶层全局层摘除旋转环亮出 `#B87BFF` `NoPE`（纯内容检索）；次列 `Llama 4 · Gemma 4 · OLMo 3` 四层全挂 `#19B5FE` `RoPE` 配 `3:1` 滑窗与全局混合；末列 `Qwen 3.5` 保持严格 `3 : 1` 节拍，将下面 `3` 层替换为翠绿 `#2EC492` 线性状态空间块 `Gated DeltaNet`！
    - **双语锚点**：全局无位置编码 · Global NoPE | 滑窗全局交织 · Llama 4 / Gemma 4 / OLMo 3 | 状态空间混合 · Qwen 3.5 (3× Gated DeltaNet : 1× Attn)

83. **`grand_synthesis_2017_to_2026`**（Act 7.11 · `prose`）
    - **视觉装置**：镜头平稳拉远，展开横跨安全区 `80%` 宽度的 `2017 → 2026` 现代大模型终极全景架构图与开场三元三角联动映射：左侧立起全副武装的现代 Transformer 层纵剖面，九枚核心构件依次点亮并发射彩色光轨汇入右侧三顶点——`2/3 SwiGLU · RoPE · WD×Cooldown` 汇入青色 `#19B5FE` `Generalization`；`RMSNorm · No Bias · GQA · 3:1 Hybrid` 汇入亮金 `#FFD43B` `GPU Speed`；`Outer Norms · Z-Loss · QK-Norm` 汇入翠绿 `#2EC492` `Stability`。
    - **双语锚点**：十年共识全景 · 2017–2026 Master Synthesis | 九大核心演进 · Nine Consensus Upgrades | 三元支柱闭环 · Expressivity · Speed · Stability

84. **`closing_one_step_blueprint`**（Act 7.12 · `prose`）
    - **视觉装置**：外围辅助光轨优雅淡出，纯黑 `#000000` 画布中央唯留那座洁净通透的现代 Transformer 蓝图：笔直无阻的纯白 `#FFFFFF` 残差主干熠熠生辉，支路入口那枚从主干旁移一步落定的青色 `#19B5FE` `RMSNorm` 静静发光，底部浮现 `CS336 Assignment 1 · Build From Scratch` 极简双语锚点。最后一句旁白落音后，画面保持 `3.5s` 沉静呼吸定格（叠加 `1.00 -> 1.03` 极轻缓推镜），随钢琴尾音自然衰减平滑收黑接 END。
    - **双语锚点**：始于一步移位 · One Step Off the Trunk | 屋顶线与防爆锻造 · Forged by Silicon & Scale | 从零亲手构建 · Build From Scratch
