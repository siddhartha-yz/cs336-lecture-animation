# 分镜 · L02 全片（矩阵开跑前：PyTorch、einops 与资源账本）

严格遵循 [视觉宪法 v2](../../lectures/l01/VISUAL_CONSTITUTION_v2.md)（纯黑 `#000000` 画布、16+1 合法 3B1B 色板、A/B 双轨材质、现代扁平 2D 几何装置、单帧非样本汉字 ≤ 20、双语短标签、禁止 `Write` 描边汉字、禁止 3D 立方体与 PPT 卡片）。全片 **6 幕 · 40 意群**，目标时长 **16–18 分钟**（60 fps）。

---

## Act 1 · 餐巾纸算账与系统直觉（意群 1–6）

> 总片头 5 秒排在 `act1_core_question` 悬念尾音 1.5 秒呼吸留白之后，或开场直入 Act 1 并在 `act1_core_question` 后切入总片头（遵循“总片头后直接接正文，Act 2 起用 4 秒章卡”）。

1. **`cold_open_marin`**：纯黑舞台展开一组 Marin 等算力曲线（`isoFLOPs Curves`，亮青 `#58C4DD` 与蓝 `#29ABCA` 实心散点弧线），一条亮金 `#FFD43B` 缩放律拟合线向右延伸，实跑红点（珊瑚红 `#E84C5C`）稳稳落进虚线误差带 `±0.05` 内；随后右侧浮出两根等高硬资源上限标尺：`算力 Compute (FLOPs)` 与 `显存 Memory (HBM)`。
2. **`napkin_q1_time`**：双栏账本左栏展开「算力时长账」：`70B params`、`15T tokens`、`1,024 H100` 三枚通透琉璃块依次汇入分数线公式 `6 N D / (1024 × 989.5 TFLOP/s × 0.5 × 86400s)`；分子亮金跳出 `6.3×10²⁴ FLOPs`，结果以亮金大字定格 `≈ 144 days`（括号微标 `143.9 d`）。
3. **`napkin_q2_memory`**：右栏同步展开「显存容量账」：8 条亮青 `#19B5FE` 扁平显存条拼出 `8 × 80 GB = 640 GB`，下方四段实心彩色拼接条展示 `2B (Param) + 2B (Grad) + 4B (m) + 4B (v) = 12 B/param` → 推出 `≈ 53B params`；随后右侧叠出一条虚线金框 `+4B (FP32 Master) → 16 B/param → 40B`，最右端亮起珊瑚红闪烁占位区 `Activations = ?`。
4. **`act1_core_question`（`N=4` · 提问 + 1.5s 呼吸留白 + 5s 全局 OP）**：左右账本中的三个神秘数字同时拉起金色虚线聚焦框——`6 N D`、`MFU = 0.5`、`12–16 B/param`，舞台中央悬停一枚金色问号；尾音后留 `1.5s` 静止微推镜（`1.00 → 1.03`），随即切入 `5s` 全局总片头。
5. **`systems_mindset`**：三联横向扁平玻璃阶梯（非圆角卡片，锐利 `2px` 描边）：`机制 Mechanics`（青 `#19B5FE`）、`习惯 Mindset`（金 `#FFD43B`）、`直觉 Intuitions`（翠绿 `#2EC492`），各配一行极简英文锚点（`PyTorch Tensors` / `Resource Ledger` / `FLOPs & HBM`）。
6. **`bottom_up_map`**：纵深向上的六层扁平积木塔自底向上逐级点亮：`Tensors & Precision` → `Strides & Views` → `einops` → `FLOPs & Roofline` → `6 N D Backprop` → `Optimizers & Checkpointing`，镜头顺势下推至最底层第一块。

---

## Act 2 · 张量、浮点精度与底层内存布局（意群 7–14）

> 幕前切入 4 秒 Act 2 章卡（交错上浮 `FadeIn`：`Act 2 · 张量与精度账本 / Tensors & Precision`）。

7. **`tensor_foundation`**：浅米白 `#F2F1EC` 真实文献切面（Layer 2，右下角 `18px` 标 `DeepSeek-V3.2 / GPT-3`）快扫模型权重清单后切回纯黑舞台：左侧微缩 `4 × 8` FP32 网格高亮 `32 × 4B = 128 B`，右侧按比例骤然拉出巨型扁平矩形 `49,152 × 12,288 (GPT-3 FFN)`，以珊瑚红实心条标出 `2.3 GB (2,304 MiB)`。
8. **`fp32_to_fp16_trap`**：双区联动比特位条带装置：上方 32 格实心比特带分三色——`Sign 1`（白）、`Exp 8`（金 `#FFD43B`）、`Mantissa 23`（青 `#19B5FE`）；下方 16 格 `FP16` 比特带仅留 `Exp 5` + `Mantissa 10`。左下数值探针输入 `1e-8`：落进 FP32 稳亮绿灯，落进 FP16 瞬间跌穿指数下界塌陷成珊瑚红 `0.0 (Underflow)`，伴随 `NaN` 警示脉冲。
9. **`bf16_reveal`（`N=4` · 核心揭示 + 1.5s 留白）**：FP16 比特带现场变形：3 枚青色尾数格直接变色为金色并左移并入指数区，铸成 `BF16 (1 + 8 + 7)`！上下 `FP32` 与 `BF16` 的金色 8 位指数区拉出等宽对齐竖线，数值探针 `1e-8` 在 BF16 通道亮起翠绿 `!= 0`；右侧误差分布带展示随机梯度噪声远大于截断尾数误差。
10. **`mixed_precision_amp`**：左右分流管线装置（`AMP Mixed Precision`）：上轨亮青 `BF16 (2B)` 流经 `Params`、`Activations`、`Gradients` 与巨型 `MatMul` 模块；下轨亮金 `FP32 (4B)` 保护 `Optimizer State` 与 `exp() / Softmax` 模块，自动类型转换门控以白色脉冲箭头标示安全切轨。
11. **`fp8_frontier`**：在 16 位带下方再切半至 8 格 `FP8` 双分支：上支 `E4M3`（4 金 + 3 青，动态范围条 `[-448, 448]`，分辨率刻度密）；下支 `E5M2`（5 金 + 2 青，动态范围条 `[-57344, 57344]`，刻度疏），右端标 `H100 Transformer Engine`。
12. **`nvfp4_block_scaling`**：继续对折至 4 格 `NVFP4`：舞台中央画出一条极简实数轴，16 个实心发光刻度点全部挤在 `[-6, +6]` 之间；随即镜头拉远，将一排权重划成 4 个独立区块，每块头顶挂一枚紫色 `#B87BFF` `Block Scale` 滑块，拖动缩放因子使局部 4 位比例整体平移覆盖大动态范围（角标 `Nemotron-3 Super`）；右下小对比条标注 `1-bit: Inference Quantization ≠ Pretraining`。
13. **`storage_and_strides`**：PyTorch 内存底层透视图：上方 `4 × 4` 二维矩阵 `0..15` 与下方一维连续扁平内存带 `0..15` 同步联动。选中 `(1, 2)` 时，绿色步幅弧线从顶部净空通道先跳 `1 × stride(0)=4`，再跳 `2 × stride(1)=1`，精准命中底层下标 `6`；演示 `x.transpose(1, 0)` 仅翻转元数据步幅 `(1, 4)`，改 `x[0][0] = 100` 时两者同步变金。
14. **`contiguity_and_gpu`**：沿用 `y = x.transpose(1, 0)` 装置：访问顺序折线在底部一维带上来回跳跃（标 `Non-contiguous`），调用 `.view(2, 3)` 触发珊瑚红 `RuntimeError`；调用 `.contiguous()` 后底部骤然新开辟一条亮橙 `#F25C3B` 拷贝带（标 `+Memory +Compute`）。画面右端拉出 `CPU RAM` → `PCIe` → `GPU HBM (cuda:0)` 迁移动画。

---

## Act 3 · 用 `einops` 命名维度思考张量运算（意群 15–19）

> 幕前切入 4 秒 Act 3 章卡（`Act 3 · 命名维度与 einops / Named Dimensions`）。

15. **`transpose_headache`**：左右对照代码舞台：左侧传统 PyTorch `z = x @ y.transpose(-2, -1)` 的 `-2` 与 `-1` 闪烁珊瑚红问号箭头，形状 `(2, 3, 4)` 轴号反复错位；右侧浮出 `jaxtyping` 类型标注 `Float[Tensor, "batch seq heads hidden"]` 与亮翠绿 `einops` 引擎徽标。
16. **`einsum_bookkeeping`**：双区联动矩阵收缩装置：上方代码 `einsum(x, y, "batch seq1 hidden, batch seq2 hidden -> batch seq1 seq2")`；下方左侧两块 2D 分层扁平张量以同色标亮三轴——`batch`（紫 `#B87BFF`）、`seq1/seq2`（青 `#19B5FE` / 绿 `#2EC492`）、`hidden`（金 `#FFD43B`）。两块张量的金色 `hidden` 轴自动对齐相乘坍缩消失，无需任何转置步骤，直接生成 `batch × seq1 × seq2`。
17. **`einsum_ellipsis`**：在上方表达式中，将 `batch`、外层 `heads`、`chunks` 多重彩色前缀压缩折叠进一枚亮白发光省略号 `...`（`"... seq1 hidden, ... seq2 hidden -> ... seq1 seq2"`），下方演示 3D、4D、5D 张量无缝穿入同一条算子管线。
18. **`einops_reduce`**：单张量规约动画：`x` 的金色 `hidden` 维度沿箭尾坍缩消融成标量切片，代码从 `x.sum(dim=-1)` 切换为 `reduce(x, "... hidden -> ...", "sum")`，右侧快速轮播 `"mean"` / `"max"` / `"min"` 切换标签；底部扁平速度对比条显示 `PyTorch == einops`（`0% Overhead / Syntactic Sugar`）。
19. **`einops_rearrange`**：多头维度拆合流水线：宽度为 `8` 的单条 `total_hidden` 亮青色条，按 `(heads hidden1)`（`heads=2`）从中间精准切裂成两段各长 `4` 的独立轨道 `heads=2 × hidden1=4`；依次穿过紫色 `W (4×4)` 矩阵乘后，再按 `"... heads hidden2 -> ... (heads hidden2)"` 无缝拼接回宽度 `8`，括号内高亮左到右展开顺序箭头。

---

## Act 4 · FLOPs 账本、MFU、算术强度与 Roofline 天花板（意群 20–28）

> 幕前切入 4 秒 Act 4 章卡（`Act 4 · 算力、访存与屋顶线 / FLOPs & The Roofline`）。

20. **`flops_vs_flops_per_sec`**：舞台中线一分为二：左侧 `FLOPs（总量 Work）` 纵向对数标尺依次亮起三座里程碑——`GPT-3: 3.14×10²³`、`GPT-4: ~2×10²⁵`、`EO Threshold: 10²⁶`；右侧 `FLOP/s（速率 Speed）` 显示斜杠 `/s` 亮金脉冲，配动态吞吐仪表盘。
21. **`spec_sheet_trap`**：浅米白 `#F2F1EC` 真实硬件参数表切面（右下角标 `NVIDIA H100 / A100 Datasheet`）：`H100 BF16: 1,979 TFLOP/s` 旁放大一颗金色星号脚注 `* with 2:4 sparsity`，随即亮红斜杠一刀对半切为 **`989.5 TFLOP/s (Dense)`**，并列对比 `A100: 312 TFLOP/s`；切回纯黑舞台后，8 卡节点 × 7 天积木算出 `≈ 5×10²¹ FLOPs`。
22. **`matmul_2bdk`**：双区联动几何推导：`X (B × D)`（青）乘 `W (D × K)`（紫）生成 `Y (B × K)`（绿）；高亮单行 × 单列的一对元素闪现 `×` 与 `+`（`2 FLOPs`），三轴相乘展开立方计数体 `2 · B · D · K`，底部同步映射：`B → # tokens`、`D·K → # params` → 金色框定 `Forward = 2 N D`；旁侧极矮灰蓝柱标注 `Elementwise: O(m n)` 被彻底淹没。
23. **`cuda_sync_and_mfu`**：上下双时间轴对照：上轴无 `cuda.synchronize()`，CPU 发射核函数瞬间返回，测出虚假 `0.02 ms`（珊瑚红叉）；下轴前后竖起两道金色同步闸门 `torch.cuda.synchronize()`，量出真实耗时。右侧展开 `MFU = Actual / Promised` 横向刻度尺：标出 `0.10`（红区 Bug）、`0.50`（绿区 LLM 达标）、`0.80`（金区纯大矩阵乘）。
24. **`mfu_why_question`（`N=4` · 提问 + 1.5s 呼吸留白）**：MFU 刻度尺上的 `50%` 缺口化为一道巨大金色虚线问号空白区，下方并列一块极简 `ReLU` 块标出 `1,000× slower than compute?`，留 `1.5s` 静默思考。
25. **`hbm_wall_and_ridge`（`N=4` · 核心揭示 + 1.5s 留白）**：双层 GPU 架构简图——底层亮青宽矩形 `HBM (3.35 TB/s)`，顶层亮金密集运算阵列 `Tensor Cores (989.5 TFLOP/s)`，中间是一条明显偏窄的垂直数据通道！上下双计时条演示 `T_total = max(T_comm, T_comp)`；右侧推出金色除法公式 `989.5 TFLOP/s ÷ 3.35 TB/s = 295 FLOPs/byte`，脊点刻度亮金锁定 `≈ 300`。
26. **`relu_gelu_memory_bound`**：沿用 HBM→Cores 管道，实测 `N = 10⁶` BF16 向量：
    - `ReLU` 通道搬运 `4N` 字节耗时条长 `1 μs`（珊瑚红），计算耗时条仅 `1 ns`（极细绿线，差 `1,000×`），强度标牌 `AI = 0.25 << 295`；
    - 切换 `GELU`（`~20N FLOPs`）：计算条拉长 20 倍至 `20 ns`，但搬运条依然纹丝不动停在 `1 μs`，强度 `AI = 5 << 295`——两条总耗时进度条几乎同时撞线！
27. **`matvec_vs_matmul_ai`**：阶梯强度攀升表（与右侧 `295` 金线实时比对）：
    - `Dot Product (N)` → `AI = 0.5`（红，Memory-bound）；
    - `MatVec (N × N²)` → `AI = 1.0`（红，加单行注记 `#B0B8C4`：`LLM 逐词元推理即矩阵乘向量`）；
    - `MatMul (N×N × N×N)` → 搬运 `6N²`（面积）vs 计算 `2N³`（体积）→ `AI = N / 3`！滑动 `N` 滑块推到 `1,024`，翠绿柱条一口气冲破 `295` 停在 **`341`**（亮金加冕 `Compute-bound`）。
28. **`roofline_synthesis`**：标准双对数 **Roofline 屋顶线图** 占满安全区 75%：横轴 `Arithmetic Intensity (FLOPs/byte)`，纵轴 `Realized TFLOP/s`。左侧斜坡 `3.35 TB/s`（珊瑚红描边）依次钉住 `ReLU (0.25)`、`Dot (0.5)`、`MatVec (1)`、`GELU (5)`；拐点亮金垂线 `295`；右侧平坦屋顶 `989.5 TFLOP/s`（翠绿描边）高挂 `MatMul (341+)` 与 `Large-Batch Transformer`。

---

## Act 5 · 反向传播与 `6 N D` 公式推导（意群 29–33）

> 幕前切入 4 秒 Act 5 章卡（`Act 5 · 反向传播与 6 N D / Backprop & 6ND`）。

29. **`deep_net_and_autograd`**：左侧搭起 `L` 层扁平网络链 `X (B×D) → [W_1 → ReLU] → ... → [W_L → ReLU]`，顶部标 `P = L D²`；右侧微缩计算图现场演算 `x=[1,2,3]`、`w=[1,1,1]` → `pred=6` → `loss=0.5*(6-5)²=0.5`，红色反向脉冲沿边回流，仅在叶子节点点亮 `w.grad = [1, 2, 3]`，中间节点标暗灰 `None`。
30. **`backward_2x_question`（`N=4` · 提问 + 1.5s 呼吸留白）**：网络链上方亮起青色前向箭 `Forward: 2 N D`，下方反向红箭拉出双倍长度 `Backward: 4 N D = 2× Forward?` 并亮起金色问号，留 `1.5s` 静默。
31. **`chain_rule_two_matmuls`（`N=4` · 核心揭示 + 1.5s 留白）**：镜头放大至单层 `h1 —(W2)→ h2`，从右侧传入的 `h2.grad (batch, out)` 抵达节点后一分为二，分叉出两条亮色计算流：
    - 上路（翠绿）：`h1.grad = einsum(h2.grad, W2, "batch out, in out -> batch in")`（消去 `out`，继续向左传给前层）；
    - 下路（亮金）：`W2.grad = einsum(h2.grad, h1, "batch out, batch in -> in out")`（消去 `batch`，落入权重梯度槽）。
32. **`backward_flops_4nd`**：三联等体积块并排对照：前向 `2 B D_in D_out`（青）、激活梯度 `2 B D_in D_out`（绿）、权重梯度 `2 B D_in D_out`（金），三块几何尺寸完全一致，仅高亮的求和消元轴分别为 `in`、`out`、`batch`；下方自动合并右侧两块：`2 + 2 = 4 B D_in D_out`（`4 N D`）。
33. **`six_nd_law_and_caveat`**：三块拼成完整亮金长条 **`2 N D + 4 N D = 6 N D`**，全屏稳稳定格；右侧弹出一条长上下文警示折线：当序列长度 `S` 剧增时，紫色二次项曲线 `+ O(S²)` 从 `6 N D` 水平基准线下方悄悄翘起。

---

## Act 6 · 优化器、完整显存账本与降显存双术（意群 34–40）

> 幕前切入 4 秒 Act 6 章卡（`Act 6 · 优化器与显存突围 / Optimizers & Memory Relief`）。

34. **`init_data_and_hygiene`**：三联微缩工程工作台依次点亮（单帧极简双语锚点）：
    - 左：`Xavier 1/√d_in` 分布钟形图对比——未缩放 `d_in=16384` 输出猛爆 `128×`（红），缩放并截断 `[-3, 3]` 稳稳收回 `O(1)`（绿）；
    - 中：`2.8 TB Disk → np.memmap → Pinned RAM → non_blocking GPU` 流水线重叠进度条；
    - 右：`torch / numpy / random` 三把同编号种子锁 + `checkpoint.pt (model + optimizer)` 存盘容错图标。
35. **`optimizer_lineage_and_fp32`**：优化器演化纵阶自上而下展开：`SGD (0B)` → `Momentum (m)` → `AdaGrad (g², 4B)` → `RMSProp (v)` → `AdamW (m + v, 8B)`。右下双轨精度对比：`BF16` 累加微小 `g²` 曲线迅速阶梯失真震荡（红），`FP32` 轨迹平滑收敛（绿），锚定优化器状态必须用 32 位。
36. **`four_part_memory_ledger`**：完整 `HBM 显存堆叠柱状图`（A 类实心色块 + `1px` 白线分隔）：底三层为静态参数相关项——`Params (2P, 青)`、`Grads (2P, 绿)`、`AdamW States (8P, 紫)`，总计 `12P`（外挂金虚线框 `+4P FP32 Master = 16P`）；顶层动态膨胀的亮橙 `#F25C3B` 块为 `Activations (2 B D L)`，拖动 `B` 与 `L` 滑块时顶层直冲红色 `80 GB HBM` 红线！
37. **`memory_vise_question`（`N=4` · 提问 + 1.5s 呼吸留白）**：左侧缩略 Roofline 箭头指向“加大 Batch Size 冲向计算屋顶”，右侧 HBM 显存条同时顶破 `80 GB OOM` 警报红线，两股反向力挤压舞台中央的 `Batch Size B` 滑块，亮起金色问号并留 `1.5s` 静默。
38. **`gradient_accumulation`**：动态微批流水线：原巨型亮橙 `Batch B` 被切成 4 块窄条 `Micro-batch B/4`，依次流过网络，激活区高度立降 4 倍；每次反向结束后，下方绿色 `.grad` 累加槽逐次加厚而不清零，走完第 4 步才亮金触发一次 `optimizer.step()` + `zero_grad()`。
39. **`activation_checkpointing`（`N=4` · 核心揭示 + 1.5s 留白）**：深度 `L` 层链条双模式切换动画：
    - 默认模式：每层 pre-ReLU 与 post-ReLU 全部亮橙驻留 HBM（`O(L)` 显存）；
    - 开启 `torch.utils.checkpoint`：丢弃块内 pre-ReLU 立省一半显存；进而只每隔 `√L` 层插一枚亮金图钉检查点，其余节点变暗虚空；反向波到来时，局部亮青弧线从最近金钉快速重算补齐。右下同步绘制折衷曲线：`All O(L)` vs `None O(L²) compute` vs 金色最优星标 **`√L Checkpoints → O(√L) Mem & Recompute`**。
40. **`closing_napkin_revisit`（`E5` · 沉静收束 + 1.5s 定格）**：画面平滑退回 Act 1 开场的左右两张餐巾纸账本，原本打着问号的所有黑箱系数此刻全部亮起对应主题色并实心填满——`144 days (6 N D / dense × MFU)` 与 `53B params (640 GB / 12B − Activations)`。所有辅助标签轻柔淡出，仅留中央一枚纯简双语账本徽标 `Bytes · FLOPs · Roofline`，最后一句落音后保持 **`1.5s`** 沉静定格（配极轻 `1.00 → 1.02` 推镜），随即淡黑接 END。
