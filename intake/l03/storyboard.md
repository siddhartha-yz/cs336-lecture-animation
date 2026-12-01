# 分镜 · L03 全片（归一化只挪了一步：现代大模型架构演进）

严格遵循 [视觉宪法 v2](../../production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v2.md) 与 3B1B 唯一合法色板（纯黑画布 `#000000`；数据实心块 + 载字琉璃容器 `fillOpacity: 0.30~0.42` 配 `2px` 描边与纯白字 `#FFFFFF`；无圆角卡片、无 3D 立方体、无 PPT 横幅、无汉字 `Write`、单帧非样本中文说明 ≤ 20 字）。屏显核心术语统一采用**精炼中英双语标签**（如 `残差主干 · Residual Stream`），并在全片末镜保留 **1.5s 沉静定格**（叠加 `1.00 -> 1.03` 极轻推镜）接 END。

全片共 **6 幕 · 40 个意群**（目标时长 **16–18 分钟**）。总片头（5s OP）置入 Act 1 核心提问 `norm_one_step_q` 之后直接切入揭晓；内部 4s 章卡自 Act 2 起用。

---

## Act 1 · 归一化挪出一步与算术强度（意群 1–8）

1. **`cold_open`**：纯黑画布展开 2017–2026 模型矩阵热力带（微缩真实行：`Vaswani 2017`、`GPT-3`、`LLaMA 2`、`Gemma 2`、`OLMo 2`、`Qwen 3`、`Gemma 4`、`Marin 8B`），逐行点亮右侧三元力平衡三角：`泛化能力 · Generalize`（`#19B5FE`）、`GPU 效率 · GPU Speed`（`#FFD43B`）、`训练稳定 · Stability`（`#2EC492`）。
2. **`vaswani_vs_modern`**：同一画布左右对列两套扁平锐利 Transformer 块装置：左列 `2017 经典块 · Vanilla`（`Sinusoidal` / `ReLU` / `Post-Norm` 标 `#B87BFF`）；右列 `现代架构 · Modern`（`RoPE` / `SwiGLU` / `Pre-Norm RMSNorm` 标 `#19B5FE`）。两列骨架重合，仅高亮三处差异连线。
3. **`norm_one_step_q`（核心提问 + 1.5s 呼吸停顿 + 5s OP）**：推镜放大左列 `LayerNorm` 块（`#E84C5C` 珊瑚红描边），它正横亘在残差主干上；金色虚线轨迹箭头指向一旁支路入口，亮出金色双语锚点 `归一化移位 · Norm Placement`，尾音留 1.5s 呼吸停顿，切入 5 秒总片头。
4. **`clean_residual_highway`（核心反转，+ 1.5s 呼吸留白）**：OP 后直接回到双通道残差装置。左通道 `后置归一化 · Post-Norm`（角标 `OPT-350M`）：反向梯度脉冲（`#FFD43B`）每撞一次主干 `LayerNorm` 便畸变衰减；右通道 `前置归一化 · Pre-Norm`：`LayerNorm` 移至 `Attention / FFN` 支路入口，主干 `x` 亮起笔直无阻的青色高速光束（`#19B5FE`），右侧同步曲线显示梯度尖峰骤降（`#2EC492` vs `#E84C5C`）。
5. **`double_norm_sprinkle`**：沿用右侧纯净残差主干装置，动态演示将 `Norm` 块滑到支路出口（`残差外后置 · Post-Sublayer`），再同时点亮支路首尾两枚 `Norm` 块（`双归一化 · Double Norm`，侧栏微缩高亮 `Grok`、`Gemma 2`、`OLMo 2`），残差主干始终保持无障碍直通。
6. **`rmsnorm_flops_trap`**：推镜切入单个归一化块内部，上方双公式并列：`LayerNorm` 标出 `-\mu` 与 `+\beta`（珊瑚红虚线框标出待删项），`RMSNorm` 仅保留 `/ \text{RMS}(x) \odot \gamma`（`#2EC492`）。下方双实心面积条强烈对比：`计算量 · FLOPs = 0.17%`（极细青条 `#19B5FE`）vs `运行时间 · Runtime ≤ 25%`（宽大橙条 `#F25C3B`），配右侧内存往返带宽动画。
7. **`rmsnorm_and_no_bias`（核心反转）**：GPU 算术强度双区装置：左区大矩阵乘 `MatMul`（高密度金色计算体 `#FFD43B`）对比低密度访存小算子；伴随口播将 `-\mu`、`+\beta` 及所有线性层 `+ b`（`偏置项 · Bias`）以金色虚线框抽离消散，右侧微缩文献卡片（Layer 2 `#F2F1EC`，右下角 `Narang et al., 2020`）显示 `200M` 模型换用 `RMSNorm` 后吞吐提升且损失微降。
8. **`act1_bridge`**：镜头拉远，完整 Transformer 块骨架上已完成高亮的 `Pre-Norm RMSNorm` 与 `无偏置 · No Bias` 锁定为 `#2EC492`，聚光灯移向块内中段的 `前馈网络 · FFN` 扁平矩形块。

---

## Act 2 · 门控激活与串行/并行块之争（意群 9–13）

9. **`activation_zoo`（4s 章卡 → 进入 Act 2）**：纯黑坐标轴叠加展示激活函数曲线簇：`ReLU`（`#666666` 压暗）、`GELU`（`#19B5FE` 放大零点附近微凹处，标注 `GPT-3 / Chinchilla`）、`Swish`（`#FFD43B`）与 `ReLU²`（`#DF5296`，标注 `Nemotron-4 340B`），下方微缩模型阵列高亮 `GLU` 主流带。
10. **`glu_mechanism`**：扁平数据流图原地演化：上方旧路径 `x → W1 → ReLU → W2` 压暗至 `0.20`；下方裂变出双支路——主支 `x W1 → Swish/GELU`（`#19B5FE`）与门控支 `x V`（`#FFD43B`）在逐元素乘算子 `\odot` 处实时调制，再经 `W2` 投影输出，切换标亮 `SwiGLU`（`PaLM / LLaMA`）与 `GeGLU`（`T5 / Gemma`）。
11. **`glu_two_thirds_math`**：同一 FFN 矩阵尺寸面板双区联动：上方并列 2 块矩阵（`W1, W2`，宽 `4d`）与 3 块矩阵（`W1, V, W2`）；将 3 块矩阵高度平滑压至 `2/3`（`#2EC492` 等面积框锁定参数总量一致）。右侧柱状误差棒对比（`Shazeer, 2020`）：等参数下 `SwiGLU / GeGLU` 稳定压低损失。
12. **`parallel_block_q`（核心提问）**：串联块 `串行 · Serial`（`Attn` 接 `MLP`，两级串行阶梯）滑向画布左侧；右侧展开 `并行 · Parallel` 布局（`GPT-J / PaLM / Cohere`），`Attn` 与 `MLP` 共享同一 `Norm` 并排流入残差加号，金色数字跳出 `+15% 利用率 · Utilization`，顶部亮出问号。
13. **`parallel_block_verdict`（核心反转）**：串行与并行两列等层数堆叠对比：右侧并行块等效顺序深度被标尺拦腰折半（`有效深度减半 · Half Depth`，珊瑚红警示 `#E84C5C`）；左侧串行块伴随融合内核脉冲加速追平，随后 2024–2026 模型表里蓝色并行点逐一转暗、串行主流亮起。

---

## Act 3 · 旋转空间：RoPE 的二维几何直觉（意群 14–19）

14. **`position_blindness`（4s 章卡 → 进入 Act 3）**：上方词元序列 `["The", "cat", "sat"]` 经过无位置自注意力点积网格，执行一次随机洗牌动画后，注意力权重数值矩阵保持纹丝不动（`置换不变 · Permutation Invariant`）；下方三小槽依次扫过 `正余弦 · Sinusoidal`、`绝对嵌入 · Absolute`、`相对偏置 · T5 / ALiBi`。
15. **`rope_requirement_q`（核心提问）**：双区联动推导屏：上方白色公式写下目标约束 `\langle f(x, i), f(y, j) \rangle = g(x, y, i - j)`；下方三条约束排查红叉依次打在 `Sinusoidal`（绝对交叉项）、`Absolute`（非相对）、`ALiBi`（非内积分解），留出中央金色虚线几何平面与旋转问号。
16. **`rope_2d_rotation`（核心反转）**：纯黑二维单位圆坐标平面展开，两根高饱和向量（`#19B5FE` 与 `#FFD43B`）夹角为 `\phi`；整幅坐标系同步逆时针旋转角度 `\alpha`，右侧实时跳动的点积数值 `q · k` 纹丝不动，揭示核心几何铁律：`刚体旋转保内积 · Rotation Preserves Dot Product`。
17. **`rope_we_know_example`**：同一二维圆盘上下双轨道实战手算：上轨 `"we know that"`——`we`（位置 `0`，转 `0\theta`）、`know`（位置 `1`，转 `1\theta`），两向量夹角弧标为 `1\theta`；下轨 `"of course we know"`——`we`（位置 `2`，转 `2\theta`）、`know`（位置 `3`，转 `3\theta`），两向量同步前转 `2\theta`，夹角弧依然精确锁定 `3\theta - 2\theta = 1\theta`（`#2EC492` 绿灯相等）。
18. **`rope_high_dim_pairs`**：将一根 `d` 维列向量横向切成 `d/2` 对独立 2D 坐标对，每对弹出一个微型二维旋转盘排成阵列：左端高频盘指针飞速旋转（标注 `局部近邻 · Local` `#FFD43B`），右端低频盘缓缓转动（标注 `长程依赖 · Long Range` `#B87BFF`）。
19. **`rope_multiplicative_prope`**：拉回标准注意力模块图：高亮 `R(\theta)` 以**乘法**直接作用在每层注意力内部的 `Q` 与 `K` 支路（`无交叉项 · Zero Cross-Terms`），而非底端词嵌入加法；右侧局部特写 `Gemma 4 · p-RoPE`，将最右侧极低频旋转盘关闭为不旋转直通通道。

---

## Act 4 · 超参数平坦盆地与权重衰减反转（意群 20–26）

20. **`ffn_ratio_landscape`（4s 章卡 → 进入 Act 4）**：水平标尺轴展开 `FFN 倍数 · d_ff / d_model`：依次点亮三枚行业锚点——`4.0×`（经典 MLP，`#19B5FE`）、`2.67×`（标准 GLU `8/3`，`#2EC492`）、`3.5×`（`LLaMA 2` 乘 `1.33` 补偿，`#FFD43B`）。
21. **`t5_64x_basin`**：标尺向右剧烈拉宽至对数轴，远端 `64×` 孤立亮起珊瑚红灯塔（`T5`），随即动画画出一道回跳虚线折回 `2.5×`（`T5 v1.1`）；下方同步叠加 `Kaplan et al., 2020` 损失曲线，高亮 `1× ~ 10×` 宽阔平坦绿色盆地（`平坦盆地 · Flat Basin` `#2EC492`），超过 `10×` 曲线陡峭上扬。
22. **`head_dim_and_aspect`**：同一坐标双联图：左面板展示 `n_heads × d_head / d_model` 几乎全部钉在 `1.0`（旁注 `T5 / LaMDA` 偏离点）；右面板展示模型宽度与深度比 `纵横比 · d_model / n_layers`，`GPT-3`、`LLaMA` 等光点聚集在 `~100` 盆地中央，滑块拖动显示同 FLOPs 下盆地内损失近乎持平。
23. **`aspect_systems_vocab`**：上方并行硬件切分对比：极深细高网络被迫横向层切（`流水线并行 · Pipeline Parallel` `#E84C5C` 气泡停顿），较宽网络纵向矩阵切分（`张量并行 · Tensor Parallel` `#2EC492` 满载流水）；下方词表双峰柱图对比：`早期英文 · ~30k` vs `现代多语言 · 100k–200k`（`GPT-4 / LLaMA / Google`）。
24. **`regularization_paradox_q`（核心提问）**：训练 vs 验证损失二维散点图，数据流从海量语料单程流过模型（`单轮遍历 · Single-Pass SGD`），所有点严格落在 `y = x` 对角线上（`零过拟合 · Zero Overfitting`）；右下角亮起 `Dropout`（熄灭）与 `权重衰减 · Weight Decay`（持续高亮）问号。
25. **`weight_decay_twist`（核心反转）**：保留右侧 `y = x` 散点不动，左侧展开训练步数-损失双曲线联动学习率余弦衰减条（`学习率衰减 · LR Decay`）：低权重衰减灰线前期领先却后劲不足；强权重衰减亮青线（`#19B5FE`）前半程略高，一旦进入 LR Decay 骤然下潜并收于显著更低的训练损失（`优化助推 · Optimization Trick` `#2EC492`）。
26. **`hyperparam_takeaway`**：拉远呈现四枚超参数仪表的总览星图：结构比例仪表皆稳坐宽阔绿区，唯有右下角 `Weight Decay × LR Schedule` 闪烁金色耦合齿轮波纹，收束本幕。

---

## Act 5 · 驯服两处 Softmax 雷区（意群 27–32）

27. **`million_dollar_spike`（4s 章卡 → 进入 Act 5）**：真实风格训练损失与梯度范数折线图平稳下行，行至中段突然炸出剧烈锯齿尖峰（`损失尖峰 · Loss Spike` `#E84C5C`），梯度条冲顶爆红，整条曲线彻底脱轨发散，右下角跳动算力烧毁计数器示意不可逆停训。
28. **`two_softmax_zones`**：剖开一个完整的现代 Transformer 柱状透视图，仅点亮两枚闪烁珊瑚红预警框的模块：顶端的 `输出 Softmax · Output Softmax` 与层内的 `注意力 Softmax · Attention Softmax`；右侧放大公式 `\frac{e^{u_i}}{\sum_j e^{u_j}}`，分别用橙色与红色框标出两大数值炸药——`指数 · exp` 与 `除法 · div`。
29. **`z_loss_trick`**：聚焦顶端 `Output Softmax`，展开 `\log p(x) = u_x - \log Z`：演示给所有 logits `u` 同时加上漂移常数 `c`，概率柱完全不变，但 `\log Z` 滑块剧烈漂向极端引发数值溢出；随即切入金色二次抛物线碗 `Z-Loss: \alpha(\log Z)^2`（`Devlin et al., 2014`），将 `\log Z` 稳稳拉回 `0`（`Z \approx 1`），侧栏亮起 `Baichuan / DCLM / OLMo`。
30. **`qk_norm_q`（核心提问）**：镜头俯冲进层内 `Attention Softmax`：`Q` 与 `K` 向量箭头在训练推进中不断拉长，点积 `QK^\top` 柱子迅速突破阈值冲向指数饱和区，画面定格在爆点前一瞬，抛出核心提问。
31. **`qk_norm_solution`（核心反转）**：直接往 `Q` 与 `K` 两条支路前端各嵌入一枚青色 `RMSNorm` 块（`QK-Norm`，标注 `IDEFICS / Chameleon`）；超长 `Q / K` 箭头瞬间被归一化拉回单位半径圆（尺度 `\approx 1`），`QK^\top` 分布立刻回落安全区，顶部学习率滑块甚至得以进一步右推提速。
32. **`logit_soft_capping`**：在 `QK-Norm` 旁并列第二条支路：`Logit 软截断 · Soft-Capping`（`Gemma 2 / 3 / 4`），展示 `c \cdot \tanh(x / c)` 的 S 形硬顶曲线截断尖峰。下方并列质量对比条（NVIDIA 对比结论）：`QK-Norm` 绿条小幅超越基线，单独 `Soft-Capping` 橙条略有回落——清晰直观呈现“稳态上限 vs 锐利置信度”的权衡。

---

## Act 6 · 推理解码瓶颈、GQA 与长上下文混合架构（意群 33–40）

33. **`prefill_vs_decode`（4s 章卡 → 进入 Act 6）**：切换至部署视角，双栏对比 `预填充 · Prefill`（左侧所有 `N` 个 token 并行冲入大矩阵乘）与 `增量解码 · Decode`。左侧计算量 `O(B N d^2)` 远压过访存，GPU 计算核呈饱和金色满载（`算力受限 · Compute-Bound` `#FFD43B`）。
34. **`kv_cache_bottleneck`**：推镜聚焦右侧增量解码：逐字生成动画不断往下方 `KV 缓存 · KV Cache` 蓝绿槽追加新列；每吐出 1 个新 token，红色内存带宽箭头都必须把全量权重与全量历史 KV 重新搬运一遍。右侧双区联动公式推导：访存从 `O(B N d + d^2)` 膨胀至 `O(B N^2 d + N d^2)`，访存/计算比飙升为 `N/d + 1/B`（`访存受限 · Memory-Bound` `#E84C5C`），GPU 算力表指针大幅跌落。
35. **`mqa_q`（核心提问）**：高亮公式中顽固的 `N / d` 项：把上下文长度滑块 `N` 向右拉长，KV 缓存带宽通道彻底堵红，算力核大面积变暗闲置，抛出核心提问。
36. **`mqa_to_gqa`（核心反转）**：三联注意力头拓扑并列演化：左 `MHA`（`H` 个 `Q` 配 `H` 组 `K, V`，KV 宽而重）；中 `MQA`（`H` 个 `Q` 挤向仅 `1` 组 `K, V`，公式变为 `N/(d \cdot H)`，带宽暴降但质量红灯警告）；右 `GQA`（`H` 个 `Q` 分组共享 `G` 组 `K, V`，`#2EC492` 高亮）。下方叠加质量-延迟散点前沿：`GQA` 精准落于左上角帕累托最优（旁注 `DeepSeek-V2 MLA` 留作下讲伏笔）。
37. **`sliding_window_revival`**：长上下文注意力 `N \times N` 下三角矩阵从致密全青色（`全局注意力 · Full Attention`）切换为窄对角带状（`滑动窗口 · Sliding Window` `#FFD43B`）。右侧展开 `Cohere Command A` 四层循环塔：3 层窄带滑动窗口叠 1 层全三角全局注意力（`3 : 1 混合 · Hybrid`），信息涟漪逐层汇入全局层。
38. **`nope_and_2026_hybrids`**：在四层循环塔上叠加位置编码徽章：局部滑动窗口层亮起 `RoPE` 旋转环，全局层熄灭旋转环标为 `NoPE`（无位置编码）。右侧并列 2026 两大混合范式：`Llama 4 / Gemma 4 / OLMo 3`（滑动窗口 + 全局）vs `Qwen 3.5`（3 层 `Gated DeltaNet` 状态空间层 + 1 层全局注意力）。
39. **`architecture_trilemma`**：镜头平稳拉远至全片终极全景架构图——一座发光的 2026 现代 Transformer 扁平纵剖面，九大共识构件依次亮起并连线回开场三元三角：`Pre-Norm RMSNorm`、`No Bias`、`SwiGLU`、`RoPE`、`Weight Decay`、`Z-Loss`、`QK-Norm`、`GQA`、`3:1 Hybrid`。
40. **`closing_end`（全片收束 + 1.5s 沉静定格）**：其余连线依次优雅退场，画面归回 Act 1 开场的那一步经典位移——`LayerNorm` 移离笔直发光的青色残差主干，整个现代 Transformer 骨架在纯黑画布上沉静微光。最后一句旁白落音后保持 **1.5s 完整画面定格**（叠加 `1.00 -> 1.03` 极轻缓推镜），随后平滑收黑接 END。
