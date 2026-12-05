# L11 分镜 · 小模型选的学习率，大模型还能用吗？ · Scaling Case Studies, Muon & μP

> **7 幕 · 84 镜 · 44 分钟目标。** 英文 Tatsu Hashimoto 风格口播（`Orus`），底部纯中文字幕，画面关键锚点 `中文 · English` 双语对照。一根垂直学习率标尺贯穿全片：先在 MiniCPM（μP + WSD）与 DeepSeek LLM（经验拟合）之间展开双路线交锋，巡礼 Qwen / Kimi K2 / Hunyuan / Llama 3 / MiniMax 实战，再深挖 Step Law、Muon 与优化器跨尺度验证，最终从谱条件第一性原理推导 μP 并经 Lingle 压力测试收束。

**材质、构图与时钟**：正文纯黑 `#000000` 暗色琉璃舞台，严格使用 3B1B 16+1 色板（A 类纯数据几何 `fillOpacity: 0.78~0.92` + `1–1.5px #FFFFFF` 锐边；B 类载字玻璃框 `fillOpacity: 0.32~0.40` + `2px` 高饱和描边 + `#FFFFFF` 纯白字；零圆角卡片、零 3D 立方体、零汉字描边动画）。核心装置占安全区宽 `62%–86%`、高 `52%–78%`，图元下界不超过 `y=890`，字幕居 `y=930–1060`；每镜严格配 **3 组 `中文 · English` 双语锚点**。全片仅在第 **16、32、46、67、81** 镜切入 5 次 `#F2F1EC` 文献暖纸切面（间距 `16/14/21/14` 镜 ≥ 5 分钟，1px `#C8C6BE` 纸边，右下角 `≥18px` 作者年份，图号不入画）。7 个 `question` 镜（第 7、21、35、47、57、61、75 镜）在口播结束后挂载 `180f`（`3.0s`）金色倒计时圆弧。

---

## Act 1 · 怎样让谷底不动 · Holding the Minimum Still

> 原录 `[00:00:05–00:10:05]` · 第 1–12 镜。本幕全程为纯黑 `#000000` 暗色琉璃舞台，不切暖纸；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

1. **`carry_the_rate`**（Act 1.1 · `prose`）
   - **视觉装置**：纯黑 `#000000` 画布顶部滑出三讲脉络条（`L09 Scaling I` → `L10 Inference` → `#FFD43B` 亮金点亮 `L11 Scaling II: Case Studies, Muon & μP`），0.4s 展开占安全区 84% 宽高的主坐标舞台：横轴为 `log Base Learning Rate η`，纵轴为 `Loss`；先后浮现 `#19B5FE` 窄模型与 `#F25C3B` 宽模型的两条 U 形损失曲线，一枚 `#FFD43B` 亮金竖直参照线钉在小模型谷底，而宽模型谷底明显向左滑移拉出刺眼错位间距，下方并排亮起两条路线预告牌 `Pin the Minimum (μP)` 与 `Predict the Drift (Fit)`。
   - **双语锚点**：第十一讲进阶缩放 · Lecture 11 Scaling II | 宽模型谷底向左漂移 · Width Shifts LR Minimum | 钉死谷底或预测漂移 · Pin vs Predict Drift

2. **`after_chinchilla`**（Act 1.2 · `prose`）
   - **视觉装置**：保留右侧未决学习率标尺，左侧横向铺开占安全区 84% 宽的缩放演进时间轴（`2017 → 2026`）：前半段 `#29ABCA` `Classical Canon` 依次挂牌 `Hestness 2017` → `Kaplan 2020` → `Chinchilla 2022`；跨过 `2022` 竖直分界线后，主干裂变为两条通向 `2026 Kimi K2` 的开源实战路线——上支 `#2EC492` `MiniCPM (2024 · μP Invariance)` 与下支 `#B87BFF` `DeepSeek LLM (2024 · Direct Power-Law Fit)`，两支齐头并进。
   - **双语锚点**：经典正典止于二二 · Classical Canon (~2022) | 开源前沿双路线对读 · MiniCPM vs DeepSeek | 疾驰迈向 Kimi K2 · Road to Kimi K2

3. **`small_is_not_free`**（Act 1.3 · `number`）
   - **视觉装置**：纯黑双区算力账本舞台（占安全区 84% 宽、70% 高）：左侧廉价区 `#19B5FE` 排开数枚轻巧实心代理小模型实验条，精准锁定学习率、批量与数据配比；右侧 `Target 1B–2B Bracket` 处先闪现一排打红叉的 `#E84C5C` 虚影 `Brute-Force Hundreds of Runs ✗`，随即收束为唯一一枚璀璨的 `#FFD43B` 空心大训练目标环 `Get It Right First Try`，右下轻注 `2024 Context · Gemma 2B/3B Today`。
   - **双语锚点**：一两 B 档位实战蓝图 · MiniCPM 1B–2B Blueprint | 拒绝百次暴力试错 · No Brute-Force Sweeps | 廉价代理一次命中 · Small Proxies, One Big Run

4. **`fivefold_gap`**（Act 1.4 · `number`）
   - **视觉装置**：横跨画布 84% 宽的对数非嵌入参数标尺清晰铺开 `MiniCPM` 真实代理阶梯（右下角 `18px` 宋体标 `Hu et al., 2024 · MiniCPM`）：七枚高饱和 `#19B5FE` 青蓝实心圆点依次点亮——`9M`、`30M`、`70M`、`0.1B`、`0.17B`、`0.2B`、`0.5B`；最右侧 `2.4B` 位置悬停一枚 `#FFD43B` 亮金空心目标环，一枚醒目的亮金双向卡尺跨越 `0.5B → 2.4B` 标出 `~5× Extrapolation Gap (4.81×)`。
   - **双语锚点**：七级真实代理阶梯 · 9M → 0.5B Proxy Ladder | 五倍跨度外推目标 · ~5× Gap to 2.4B Target | 非嵌入参数精确刻度 · Non-Embedding Scale

5. **`what_mup_changes`**（Act 1.5 · `prose`）
   - **视觉装置**：把阶梯上的一座扁平二维 Transformer 层剖面放大占满安全区 84% 宽、74% 高（零 3D 块）：沿前向数据流依次点亮 `MiniCPM μP` 改动的五处精密旋钮——① 底部 `#19B5FE` `Embedding Output × 12`、② 主干支路 `#2EC492` `Residual Branch × 1.4 / √L`（主残差干道保持 `1×` 不动）、③ 隐藏矩阵 `#FFD43B` `Init Std = 0.1 / √r`、④ 矩阵步长 `#B87BFF` `LR = η₀ / r`、⑤ 顶层 `#F25C3B` `LM Head Logits / r`，顶部固定定义 `r = d_model / d_base`。
   - **双语锚点**：五处精密 μP 缩放 · 5 Concrete μP Rules | 残差支路除根号层数 · Residual × 1.4/√L | 宽度比 r 统领全局 · Width Ratio r = d/d_base

6. **`one_base_many_steps`**（Act 1.6 · `prose`）
   - **视觉装置**：镜头聚焦顶部唯一外部旋钮 `#FFD43B` `Shared Base LR η₀` 并向下分流两条清晰通道（占安全区 84% 宽、70% 高）：左侧宽幅通道标出隐藏矩阵参数更新步长 `Matrix Weights → η₀ / r`（随 `r` 变宽步长自动收小），右侧通道标出输出头读出缩放 `Output Logits → Logits / r`；两条箭头分别落到「权重更新端」与「前向读出端」，底部注明 `Different Internal Scales, One External Knob`。
   - **双语锚点**：唯一外部基础旋钮 · One Shared Base η₀ | 分参数矩阵层步长 · Matrix Step = η₀ / r | 内部重标换外部稳定 · Rescale Inside, Freeze Out

7. **`where_is_the_minimum`**（Act 1.7 · `question`）
   - **视觉装置**：纯黑舞台展开 `MiniCPM` 多规模学习率扫描悬念图（占安全区 84% 宽、72% 高）：横轴为 `log Base LR η₀`，纵轴为 `Loss`；四条由高到低排开的彩色曲线（小模型在上、大模型在下）清晰露出左右两翼下滑与上扬坡面，唯独中央谷底区间被一道竖直 `#FFD43B` 亮金迷雾窗遮蔽，顶部一枚空心定位游标左右轻摆标出 `Drift Left or Stack Vertically?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
   - **双语锚点**：多规模同扫基础率 · Sweep Base η₀ Across Sizes | 纵轴绝对损失各异 · Different Vertical Heights | 谷底漂移还是对齐？ · Drift Left or Align?
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

8. **`minicpm_aligned_minima`**（Act 1.8 · `reveal`）
   - **视觉装置**：金色圆弧收束瞬间驱散迷雾窗，完整显露 `MiniCPM` 实测学习率谷底（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Hu et al., 2024 · MiniCPM`）：一道璀璨的 `#FFD43B` 亮金竖直准线精准钉在 `η₀ = 10⁻²` 上，稳稳贯穿各档大模型谷底（诚实保留最上方迷你小模型的轻微偏移，纵轴绝不做伪归一化）；右侧点亮 `#2EC492` 成功徽标 `μP Success: Base LR Transfers Zero-Shot!`。
   - **双语锚点**：谷底齐聚十负二次方 · Minima Stack at 10⁻² | 诚实保留微模型略偏 · Tiny Model Slightly Off | 零样本迁移学习率 · Zero-Shot LR Transfer

9. **`batch_is_a_new_axis`**（Act 1.9 · `prose`）
   - **视觉装置**：保留右上角已锁定的 `#2EC492` `η₀ = 10⁻² ✓` 徽章，0.4s 彻底退去学习率横轴，重建 `MiniCPM` 批量热力坐标台（占安全区 86% 宽、74% 高）：横轴换为 `Batch Size B`，纵轴换为 `Tokens Seen D`，散点颜色按独立色标映射 `Loss`；横向并列三座小规模实验面板——`9M`、`30M` 与 `170M`，点明「即便 μP 钉死了学习率，批量大小依然随规模变化」。
   - **双语锚点**：学习率稳批量仍变 · Batch Still Shifts | 横轴批量纵轴词元 · Batch B vs Tokens D | 颜色独立编码损失 · Color Encodes Loss

10. **`read_the_columns`**（Act 1.10 · `prose`）
    - **视觉装置**：推镜放大单块批量热力图并配右侧一维剖面联动窗（占安全区 86% 宽、74% 高）：第一拍一道 `#19B5FE` 竖直光带沿单一固定批量 `B` 从下往上扫亮，明示「一竖列是同一次训练读更多词元」；第二拍在固定词元高度 `D₀` 处射出一道 `#FFD43B` 亮金水平切片横跨各列，把同高度各列的真实损失实时送入右侧 `(Batch B, Loss)` 剖面拟合平滑二次曲线，精准落标谷底 `B_opt(D₀)`。
    - **双语锚点**：竖列即单次训练轨迹 · Column = One Run | 水平切片等词元比拼 · Horizontal Slice = Fixed D | 二次拟合锁定最优批 · Quadratic Min → B_opt

11. **`batch_by_loss`**（Act 1.11 · `number`）
    - **视觉装置**：从三档规模面板提取的全部 `B_opt` 测点平滑汇入同一双对数主坐标（占安全区 84% 宽、74% 高，右下角 `18px` 宋体标 `Hu et al., 2024 · MiniCPM`）：横轴锁定左小右大的 `log Target Loss`，纵轴为 `log Optimal Batch Size B`；一条锐利向左上攀升的 `#FFD43B` 负斜率幂律直线 `log B = −6.24 log L + 20.91` 精准穿过三色测点，左侧标出 `Lower Target Loss → Larger Batch Size`，与第九讲临界批量完美接轨。
    - **双语锚点**：最优批量对目标损失 · B_opt vs Target Loss | 负斜率干净幂律直线 · Negative-Slope Power Law | 低损失需要更大批量 · Lower Loss → Bigger B

12. **`two_knobs_one_budget`**（Act 1.12 · `prose`）
    - **视觉装置**：纯黑双轨收束舞台总结第一幕双旋钮闭环（占安全区 84% 宽、70% 高）：左侧由 `μP` 垂线直接读出 `η₀ = 10⁻²`，右侧由目标损失幂律线直接查出 `B_opt`，两枚旋钮双双落锁绿灯；底部悬停一条亟待扫描的 `#B87BFF` `Data Horizon D` 长进度条，亮起悬念牌 `Next Bottleneck: Cosine Schedule Forces Full Restarts`，顺势推门进入第二幕。
    - **双语锚点**：双最敏感旋钮落锁 · Both Sensitive Knobs Set | 学习率与批量各归位 · μP for LR, Law for Batch | 迎战日程重跑痛点 · Next: Schedule Restarts

---

## Act 2 · 一条训练轨迹，多个终点 · One Run, Many Endpoints

> 原录 `[00:10:05–00:22:34]` · 第 13–24 镜。本幕仅在第 16 镜切入全片首张 `#F2F1EC` 文献暖纸切面（`Hu et al., 2024 · MiniCPM`），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

13. **`cosine_has_an_endpoint`**（Act 2.1 · `prose`）
    - **视觉装置**：纯黑舞台沿同一横向序列进度轴 `0 → 4M → 8M Sequences` 绘制两条标准余弦学习率日程（占安全区 84% 宽、72% 高）：`#19B5FE` 短程 `4M Cosine` 在 `4M` 处已彻底衰减归零；`#FFD43B` 长程 `8M Cosine` 跨越整个轴，在 `4M` 处仍高悬于半峰之上！一枚亮白竖直游标停在 `4M` 刻度，两曲线之间的刺眼 `#E84C5C` 落差卡尺清晰标出 `Incompatible State: Cannot Resume 4M into 8M`。
    - **双语锚点**：余弦日程须预知终点 · Cosine Needs Known End | 四百万与八百万错位 · 4M vs 8M Mismatch | 衰减归零无法续训 · Cannot Resume Decayed Run

14. **`restarts_add_up`**（Act 2.2 · `prose`）
    - **视觉装置**：把上一镜的短长两条序列带竖直码开，扩展为 `k = 5` 档等距终点的重启阶梯账本（占安全区 84% 宽、74% 高）：`Run 1 (t)`、`Run 2 (2t)`、`Run 3 (3t)`、`Run 4 (4t)`、`Run 5 (5t)` 每次都被迫从左端 `0` 从头重跑；左侧完全重复的前缀段全部闪烁刺眼的 `#E84C5C` 浪费斜纹，右侧算式实时累加 `t · (1 + 2 + … + k) = t · k(k+1)/2`，直观量化反复重启带来的二次方开销。
    - **双语锚点**：每探新终点须从零跑 · Restart From Scratch | 前缀算力反复白烧 · Redundant Prefix Waste | 评估点数呈平方开销 · O(k²) Cumulative Cost

15. **`trapezoid_three_phases`**（Act 2.3 · `number`）
    - **视觉装置**：0.4s 叠化勾勒出占安全区 84% 宽的璀璨巨型梯形 `Warmup-Stable-Decay (WSD)` 学习率日程（占安全区 72% 高）：三段高饱和分色清晰呈现——左段 `#19B5FE` `Warmup (Fixed Steps · Horizon-Independent)`、中段宽阔平直的 `#2EC492` `Stable Plateau (Constant Peak LR)`、右段陡降的 `#FFD43B` `Decay Tail`；底部用独立水平括弧标 `10%–20% of Run Duration`，右侧用独立竖直括弧标 `End LR: 0 or ~10% of Peak`（绝不混用两套百分比标尺）。
    - **双语锚点**：巨型梯形三段日程 · WSD Trapezoid Schedule | 固定步预热配长平台 · Fixed Warmup + Plateau | 短尾衰减十至二十趴 · 10%–20% Steep Decay Tail

16. **`restart_from_the_plateau`**（Act 2.4 · `reveal`）
    - **视觉装置**：镜首切入全片首张 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标 `Hu et al., 2024 · MiniCPM`，图号不入画），呈现原论文 WSD 曲线与分叉复用的真实形态；退纸回纯黑舞台后，一条贯穿全屏的 `#2EC492` 主干平台向右平推，沿途在 `t`、`2t`、`3t`、`4t` 四个稳定检查点依次向下分叉出短小精致的 `#FFD43B` 衰减尾段（仅各耗 `~10%` 成本），彻底把二次方重跑压缩成近似一次主干加若干短尾！
    - **双语锚点**：平台检查点随时分叉 · Branch From Plateau | 仅付约一成短尾衰减 · Pay Only ~10% Decay | 告别反复重跑前半程 · Reuse Entire Prefix

17. **`the_late_drop`**（Act 2.5 · `prose`）
    - **视觉装置**：纯黑损失轨迹对比台重现 WSD 的「厚积薄发」（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Hu et al. 2024 · Hägele, Jaggi et al. 2024`）：`#F25C3B` `Tuned Cosine` 全程平滑稳步下滑；`#19B5FE` `WSD` 在前 `80%` 平台期明显高悬在橙线上方看似落后，可就在踏入末端 `Decay Phase` 的瞬间，蓝线猛然垂直俯冲完成惊艳 `Late Drop`，终点精准追平甚至微超橙线，右侧附客观注记 `Cosine Slightly Edgy Fixed · WSD Wins Versatility`。
    - **双语锚点**：平台期看似落后余弦 · Lags During Plateau | 衰减瞬间断崖猛跌 · Dramatic Late Drop | 终点追平兼具弹性 · Matches Cosine + Flexible

18. **`envelope_and_joint_fit`**（Act 2.6 · `prose`）
    - **视觉装置**：利用 WSD 分叉点构建 `MiniCPM` 双方法 Chinchilla 复现屏（占安全区 86% 宽、74% 高）：左屏展示 `Method 1: Lower Envelope` 多条模型曲线与线性下包络，右屏展示 `Method 3: Joint Surface L(N, D) = E + A/Nᵅ + B/Dᵝ`（标注拟合平均 `α ≈ 0.29, β ≈ 0.23`）；下方比值尺对比 `Chinchilla (~20:1)` 与 `MiniCPM Joint Fit (~192:1)` 的悬殊落差，并挂上谨慎问号标牌 `Data Difference or Joint-Fit Sensitivity?`。
    - **双语锚点**：分叉轻松跑通缩放 · Easy Sweeps via WSD | 下包络配联合曲面 · Methods 1 & 3 Replicated | 更高配比仍存疑点 · ~192:1 vs ~20:1 Caution

19. **`deepseek_lets_rates_move`**（Act 2.7 · `prose`）
    - **视觉装置**：0.4s 净切进入第二大案例 `DeepSeek LLM (2024 · Dense 7B & 67B)` 双哲学对比台（占安全区 84% 宽、72% 高，右下角 `18px` 宋体标 `DeepSeek-AI, 2024`）：左侧压暗的 `MiniCPM` 挂牌 `Freeze LR with μP`；右侧点亮 `#B87BFF` `DeepSeek Strategy: Let LR & Batch Drift, Fit Power Laws Directly`；下方铺开一张密集的二维 `(Batch B, Learning Rate η)` 彩色网格热图，金色星标稳稳点亮最浅色最低损失区，展示网格搜优起点。
    - **双语锚点**：初代稠密 DeepSeek 蓝图 · DeepSeek LLM (2024) | 任由最优超参漂移 · Let Optima Drift Freely | 直接网格搜优再拟合 · Grid Search & Fit Laws

20. **`fit_near_optima`**（Act 2.8 · `number`）
    - **视觉装置**：展开 `DeepSeek LLM` 双联超参数幂律拟合舞台（占安全区 86% 宽、74% 高，横轴均为非嵌入训练算力 `log C`）：先在左上小窗展示「保留最优 `0.25%` 误差带内全部近优点」的筛选框；随后左主图绘出上升的 `#2EC492` 批量直线 `B_opt = 0.2920 · C⁰·³²⁷¹`（`Tokens / Batch`），右主图绘出下降的 `#19B5FE` 学习率直线 `η_opt = 0.3118 · C⁻⁰·¹²⁵⁰`，两侧远端均标出实跑大模型的 `#FFD43B` 亮金星标。
    - **双语锚点**：保留零点二五近优带 · Keep Within 0.25% Loss | 批量按算力正幂上升 · B_opt ∝ C⁰·³²⁷¹ | 学习率按负幂下降 · η_opt ∝ C⁻⁰·¹²⁵⁰

21. **`a_column_of_rates`**（Act 2.9 · `question`）
    - **视觉装置**：推镜放大右侧 `DeepSeek` 学习率对算力 `C` 的散点图（占安全区 84% 宽、72% 高）：清晰呈现横排离散网格量化台阶，并用一根高饱和 `#FFD43B` 亮金竖直光柱精准罩住横轴某一固定 `C₀` 上方竖直叠成一列的五六枚灰色近优点（跨越近一个数量级的纵轴学习率区间！），顶栏亮起悬念问牌 `Same Training FLOPs C₀ → Wide Vertical Spread in Optimal η?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：网格离散量化台阶 · Grid Quantization Shelves | 同算力竖排多学习率 · Vertical Stack at Same C | 为何最优点如此发散？ · Why Spread at Fixed C?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

22. **`budgets_hide_model_size`**（Act 2.10 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，竖直光柱里的五枚灰点瞬间展开各自隐藏的 `(Model Size N, Tokens D)` 身份铭牌（占安全区 86% 宽、74% 高）：顶部点亮分解式 `C = M · D`（非嵌入每词元算力乘词元数），直观拆出同一算力 `C₀` 背后截然不同的组合——顶部偏高学习率对应 `#2EC492` `Smaller N · Longer D`，底部偏低学习率对应 `#B87BFF` `Larger N · Shorter D`！右侧标出清晰警示 `Fixed C Confounds Model Size N`。
    - **双语锚点**：总算力折叠尺寸数据 · C = M·D Hides N & D | 同算力藏异尺寸模型 · Different Sizes, Same C | 单按算力拟合的短板 · Confounding Drawback

23. **`two_decays_one_isoflop`**（Act 2.11 · `number`）
    - **视觉装置**：左右双区展现 `DeepSeek LLM` 的两段阶梯衰减与等算力谷底（占安全区 86% 宽、74% 高）：左区绘出 `2,000-Step Warmup` 后平推至 `80%` 词元陡降至 `31.6% Peak`、至 `90%` 词元再降至 `10% Peak` 的独特两级阶梯日程；右区完整呈现多档固定算力 `IsoFLOPs` 实测 U 形谷底及简洁的平衡分配线，印证 Chinchilla 在严肃开源算力上的稳健复现。
    - **双语锚点**：八成与九成两级降速 · 31.6% @ 80%, 10% @ 90% | 干净等算力 U 形谷底 · Clean IsoFLOP Valleys | 开源大算力复现验证 · Chinchilla Replicated

24. **`stars_outside_the_fit`**（Act 2.12 · `prose`）
    - **视觉装置**：纯黑压轴验证舞台复现 `DeepSeek LLM` 终极外推图（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `DeepSeek-AI, 2024`）：左半区铺满用于拟合的小规模 `#19B5FE` 灰蓝实点并向右射出一道笔直的 `#FFD43B` 外推虚线（纵轴为验证 `bits / byte`）；最右端高算力区依次点亮两颗实测巨星——`DeepSeek 7B (2T Tokens)` 与 `DeepSeek 67B (2T Tokens)`，双双紧贴外推虚线落位，为双路线案例画下有力句号。
    - **双语锚点**：小跑拟合外推虚线 · Small-Run Fit Line | 七 B 六十七 B 两实星 · 7B & 67B (2T) Stars | 验证比特率精准命中 · Accurate bits/byte Forecast

---

## Act 3 · 开放模型究竟在选什么 · What the Reports Actually Choose

> 原录 `[00:22:34–00:30:29]` · 第 25–36 镜。本幕仅在第 32 镜切入 `#F2F1EC` 文献暖纸切面（`Dubey et al., 2024 · Llama 3`，距第 16 镜相隔 16 镜 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

25. **`qwen_reuses_a_search`**（Act 3.1 · `prose`）
    - **视觉装置**：纯黑舞台并排展示两代千问报告的缩放章节演进（占安全区 84% 宽、70% 高，右下角 `18px` 宋体标 `Qwen2.5 2024 · Qwen3 2025`）：左侧 `Qwen2.5` B 类玻璃框清晰映射出 `N, D, Sparse MoE → Scaling Sweeps → (LR, Batch)` 完整流程（旁标 `Similar to DeepSeek`）；右侧 `Qwen3` 框直接拉出一条 `#2EC492` 复用途径牌 `Reused Qwen2.5 Machinery (Core Plumbing Now Standard)`，形象呈现基础缩放已成默认共识。
    - **双语锚点**：千问二点五扫参拟合 · Qwen2.5 Scaling Sweeps | 千问三直接复用管线 · Qwen3 Reuses Recipe | 基础缩放已成水电煤 · Core Plumbing Standardized

26. **`count_the_active_experts`**（Act 3.2 · `prose`）
    - **视觉装置**：纯黑舞台展开 `Kimi K2` 稀疏专家池计数解剖台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Moonshot AI, 2025 · Kimi K2`）：上方锁定每词元激活的 `#2EC492` `8 Active Routed Experts` 与独立侧挂的 `#B87BFF` `1 Shared Expert`；下方横向扩充总路由专家池 `64 → 128 → 256 → 384`，顶部高亮精确比率定义 `Sparsity = Total Routed / Active Routed`（醒目划叉提示 `≠ Active Count · ≠ Percentage`）。
    - **双语锚点**：全面转向混合专家 · Frontier Shift to MoE | 八路由加一共享专家 · 8 Routed + 1 Shared | 稀疏度即总路由比激活 · Ratio = Total / Active

27. **`read_sparsity_at_fixed_compute`**（Act 3.3 · `prose`）
    - **视觉装置**：复现 `Kimi K2` 稀疏度等算力缩放曲线与边际收益阶梯（占安全区 86% 宽、74% 高）：左主图 `(log FLOPs, Validation Loss)` 上四条曲线随稀疏度 `8 → 16 → 32 → 48` 逐级下沉，在水平参照线 `Loss = 1.5` 处量出相对稀疏度 48 的算力节省因子；右区立起三根递减的 `#FFD43B` 收益柱——vs `8`: `1.69×`、vs `16`: `1.39×`、vs `32`: `1.15×`，清晰展现收益递减曲线。
    - **双语锚点**：等算力高稀疏降损 · Higher Sparsity, Lower Loss | 一点五损失算力红利 · 1.69× / 1.39× / 1.15× | 边际收益递减显形 · Diminishing Returns Visible

28. **`forty_eight_is_a_ratio`**（Act 3.4 · `number`）
    - **视觉装置**：大字算力除法器在纯黑中央定格 `Kimi K2` 选型定锤（占安全区 84% 宽、70% 高）：左侧分子 `384 Routed Experts` 与分母 `8 Active Experts` 精确相除亮出亮金大字 `384 / 8 = 48`（旁独立标注 `+ 1 Shared`）；右侧同步架起两根反向天平柱——下滑的 `#2EC492` `Marginal FLOP Gain` 与抬头的 `#E84C5C` `Comm & Memory Overhead`，金色平衡点稳稳落定在 `48`。
    - **双语锚点**：三八四除以八等于四八 · 384 / 8 = 48 Ratio | 算力收益碰通信开销 · Gain vs Comm Overhead | 缩放曲线定量定锤 · Rational Sparsity Choice

29. **`hunyuan_holds_sparsity`**（Act 3.5 · `number`）
    - **视觉装置**：0.4s 旋转坐标轴对比腾讯 `Hunyuan-Large` 策略（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Tencent, 2024 · Hunyuan-Large`）：左上锁死 `#B87BFF` `Fixed Sparsity` 铭牌；主区绘出 `IsoFLOPs` 谷底，左侧标出拟合最优点 `5.6T / 58.1B Active ≈ 96.4 Tokens/Active Param`（绝不以 389B 总参数作分母），右侧沿着平缓宽谷底标出实际落子点 `#FFD43B` `7T Tokens · 52B Active (389B Total)`。
    - **双语锚点**：混元先锁死稀疏度 · Hunyuan Fixes Sparsity | 拟合每激活参九十六 · Fit: ~96 Tokens / Active | 借宽谷实选七万亿 · Shipped: 7T & 52B Active

30. **`llama_changes_the_target`**（Act 3.6 · `prose`）
    - **视觉装置**：纯黑舞台展开 `Meta Llama 3` 缩放双目标桥梁（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Dubey et al., 2024 · Llama 3`）：左上小栏快速交代 `IsoFLOPs (6×10¹⁸ → 10²²)` 指向 `~39:1`（拟合 `402B/16.55T` vs 实跑 `405B/15.6T`）；主区中央把原先断开的 `Training FLOPs` 与 `Discrete Benchmark Accuracy` 拆为两座连拱桥——第一跨 `FLOPs → Answer NLL`、第二跨 `Answer NLL → Accuracy`，为下两镜埋好布局。
    - **双语锚点**：四零五 B 约三九比一 · ~39:1 Token-Param Ratio | 打通算力到下游正确率 · Compute → Accuracy Bridge | 拆成两步连续映射 · Two-Stage Forecast

31. **`compute_to_answer_loss`**（Act 3.7 · `prose`）
    - **视觉装置**：聚焦 `Llama 3` 第一跨桥梁 `Stage 1: Compute → Correct-Answer NLL`（占安全区 84% 宽、74% 高）：顶部小窗呈现一道 `ARC-Challenge` 多选题，高亮正确选项并提取其连续的 `#19B5FE` `Char-Normalized Negative Log-Likelihood`；下方主坐标 `(log Compute FLOPs, Answer NLL)` 绘出跨越四个数量级的丝滑向下幂律直段，直观展现把离散考题连续化后的惊人规律性。
    - **双语锚点**：正确答案负对数似然 · Correct-Answer NLL | 离散选择转连续分数 · Discrete → Continuous | 跨量级平滑幂律下降 · Clean Power-Law Decay

32. **`loss_to_accuracy`**（Act 3.8 · `reveal`）
    - **视觉装置**：镜首切入本幕唯一 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标 `Dubey et al., 2024 · Llama 3`，图号不入画），高清晰呈现 `ARC-Challenge` 损失到准确率 Sigmoid 实测原图；退纸回纯黑舞台后，保留左侧 `Answer NLL` 横轴与右侧 `ARC-Challenge Accuracy` 纵轴，亮金 `#FFD43B` Sigmoid 拟合线上特意用亮白短箭标出 `#B87BFF` 紫色观测点的系统性偏离，诚实呈现「紧密耦合但不唯一」的科学判断。
    - **双语锚点**：损失映准确率 S 曲线 · NLL → Accuracy Sigmoid | 紫点存在系统性偏离 · Systematic Deviations | 紧耦合而非唯一真理 · Tight Link, Not Gospel

33. **`minimax_compares_attention`**（Act 3.9 · `prose`）
    - **视觉装置**：构建 `MiniMax-01` 三架构注意力同台等算力对比台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `MiniMax, 2025 · MiniMax-01`）：左侧三枚 B 类结构缩略牌——`#19B5FE` `Full Softmax (O(S²))`、`#2EC492` `Lightning (Linear)` 与 `#FFD43B` `Hybrid Lightning`；右侧双联坐标横跨 `70M → 7B` 参数与等算力轴，分别对比三条曲线的验证损失与最优规模分布（诚实保留细微间距，绝不画成完全重合）。
    - **双语锚点**：三种注意力同台对决 · Softmax vs Lightning vs Hybrid | 横跨七十 M 到七 B 扫描 · 70M–7B FLOP Sweeps | 检验线性注意力掉队否 · Test Linear Scaling Risk

34. **`comparable_is_enough`**（Act 3.10 · `prose`）
    - **视觉装置**：放大上一镜三曲线右端高算力区，用一道亮白竖直切片量出三条曲线几乎齐头并进的微小落差（占安全区 84% 宽、70% 高）：顶部亮出清晰工程判据 `Need Not Crush Softmax — Staying Comparable Is Enough!`；右侧一枚绿色部署通行印章盖在 `#FFD43B` `Hybrid Lightning Attention` 上，直观定格「缩放不掉队 + 推理更高效 = 果断上线」的实战逻辑。
    - **双语锚点**：趋势相当即足够胜出 · Comparable Is Enough | 放大未现掉队征兆 · No Scale Degradation | 护航混合架构上线 · Justifies Hybrid Deployment

35. **`what_about_posttraining`**（Act 3.11 · `question`）
    - **视觉装置**：纯黑舞台将前面五家开源报告的缩放徽标（`MiniCPM · DeepSeek · Kimi · Llama 3 · MiniMax`）齐刷刷收拢至左半 `#19B5FE` `Pretraining Stage` 玻璃舱内（占安全区 84% 宽、72% 高）；右侧推开一座同等体量、闪耀 `#FFD43B` 亮金光芒的 `Post-Training & RL Stage` 大门，两舱之间架起一条悬空的金色虚线问号桥 `How Does Post-Training Change Pretraining Laws?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：现有报告全锁预训练 · Reports Cover Pretraining | 后训练已成标准环节 · Standardized Post-Training | 后训练会改写定律吗？ · Impact on Scaling Laws?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

36. **`coverage_is_an_open_question`**（Act 3.12 · `prose`）
    - **视觉装置**：金色圆弧收束瞬间，中央虚线桥点亮 `#F25C3B` 醒目标牌 `Major Open Research Frontier · No Unified Law Yet`（占安全区 84% 宽、70% 高）：桥下方浮现两枚代表早期萌芽方向的 `#2EC492` 探索光点——`Pretraining Coverage (Pass@k Potential)` 与 `Output Diversity for RL Exploration`，其余大片空域保留探索网格，顺势切入第四幕 `Step Law` 超参数地形深度剖析。
    - **双语锚点**：联合缩放仍属空白 · No Integrated Law Yet | 覆盖度与输出多样性 · Coverage & Diversity | 前沿开放研究方向 · Nascent Frontier Topic

---

## Act 4 · 把学习率和批量放在同一张图上 · Mapping the Loss Basin

> 原录 `[00:30:29–00:41:39]` · 第 37–48 镜。本幕仅在第 46 镜切入 `#F2F1EC` 文献暖纸切面（`Li et al., 2025 · Step Law`，距第 32 镜相隔 14 镜 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

37. **`choose_the_inputs`**（Act 4.1 · `prose`）
    - **视觉装置**：纯黑舞台铺开三行高对比文献输入对照矩阵（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Li et al., 2025 · Step Law`）：三行分别亮出三套互不相同的批量输入变量——`Kaplan (2020) → Target Loss L`（`#29ABCA`）、`DeepSeek (2024) → Compute C`（`#B87BFF`）、`Step Law (2025) → Tokens D`（`#FFD43B`）；左侧大括号标出反差惊叹 `Labs Don't Even Agree on the Input Variable!`，立刻抓住观众注意力。
    - **双语锚点**：三家输入变量各异 · Different Input Variables | 损失算力数据三岔路 · L vs C vs D | 分歧早于具体指数 · Disagreement Before Exponents

38. **`grid_is_made_of_runs`**（Act 4.2 · `prose`）
    - **视觉装置**：构建 `StepFun` 大规模超参数扫描棋盘（占安全区 84% 宽、74% 高）：横轴 `Batch Size B`、纵轴 `Learning Rate η` 铺满高密度网格节点，随着多档 `(N, D)` 切片轮换，每一枚网格点化作实心亮青测点逐批落位（标注 `Real Completed Runs · Huge Compute`），底部附冷静提示条 `Fragile Across Recipes · Rich Phenomena Inside`。
    - **双语锚点**：高密度实训超参网格 · Dense Real-Run Grid | 横跨多档规模与数据 · Across N & D Budgets | 谨防迷信单一公式 · Learn Phenomena, Not Gospel

39. **`slice_one_billion`**（Act 4.3 · `number`）
    - **视觉装置**：锁定 `N = 1B Non-Embedding · D = 100B Tokens` 单一切片，展开由 `120` 枚真实实测点绘成的二维扁平高对比损失等高地形盆地（零 3D 立方体，占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Li et al., 2025 · Step Law`）：由外围 `#E84C5C` 高损区向中心 `#2EC492` / `#FFD43B` 亮金低谷层层收拢，清晰标出 `120 Independent Runs`，呈现规整可搜的超参数盆地。
    - **双语锚点**：十亿参千亿词元切片 · 1B Params, 100B Tokens | 百廿次实训构碗盆地 · 120 Runs Form Clean Basin | 平滑地形证实可搜索 · Smooth & Tractable Space

40. **`two_cross_sections`**（Act 4.4 · `prose`）
    - **视觉装置**：在上一镜二维盆地上划出正交的亮金十字切线——水平切线锁死 `η` 扫 `B`，竖直切线锁死 `B` 扫 `η`（占安全区 86% 宽、74% 高）：右侧上下并排同步弹出两条光滑 U 形一维损失曲线，谷底宽阔平缓且标有容错金带；下方醒目注记 `Hyperparameter Plane Smoothness ≠ Weight-Space Convexity`，精准防范概念混淆。
    - **双语锚点**：双正交一维剖面切线 · Orthogonal 1D Slices | 谷底平缓具备容错带 · Broad Forgiving Floor | 超参平滑非权重凸性 · Not Weight Convexity

41. **`batch_follows_the_tokens`**（Act 4.5 · `reveal`）
    - **视觉装置**：迎来第四幕最震撼的数据合流揭晓（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Li et al., 2025 · Step Law`）：主双对数坐标 `(log Tokens D, log Optimal Batch B)` 上，来自五档不同模型规模（五种高对比色点）的最优批量实测点竟齐刷刷汇拢成一条几乎无分叉的 `#FFD43B` 亮金直线！顶部高亮公式 `B_opt = 0.58 · D⁰·⁵⁷¹ ≈ √D`，点明最优批量几乎纯粹由总词元数驱动。
    - **双语锚点**：多规模批量一线合流 · All Sizes Collapse to Line | 近似跟随词元平方根 · B_opt = 0.58 D⁰·⁵⁷¹ (≈√D) | 数据总量主导批量 · Driven Almost Purely by D

42. **`two_signs_for_the_rate`**（Act 4.6 · `number`）
    - **视觉装置**：切换至左侧学习率面板，双色拆解正负相反的双指数（占安全区 86% 宽、74% 高）：顶部公式 `η_opt = 1.79 · N⁻⁰·⁷¹³ · D⁺⁰·³⁰⁷` 中，`N⁻⁰·⁷¹³` 染作 `#19B5FE` 向下箭头、`D⁺⁰·³⁰⁷` 染作 `#F25C3B` 向上箭头；下方坐标横轴为 `D`、不同色线代表从蓝到粉递增的 `N`，展示「曲线随模型变大整体下移，但每条单线随词元增多反而微微上翘」的反直觉画面。
    - **双语锚点**：模型与数据异号驱动 · Opposite Exponents on N & D | 参数越大步长越低 · Larger N → Lower LR (−0.713) | 固定模型多数据微升 · More D → Higher LR (+0.307)

43. **`do_not_promote_a_sign`**（Act 4.7 · `prose`）
    - **视觉装置**：纯黑警醒对比台放大公式里的 `#F25C3B` `+0.307` 指数（占安全区 84% 宽、70% 高，右下角 `18px` 宋体标 `Zhou et al., 2026`）：左侧保留 `Step Law` 特定配方下微微上扬的曲线，右侧并列另一套不同日程/权重衰减配置下转为下倾的 `#B87BFF` 虚线（标出 `Other Recipes Can Reverse D Sign`），底部金句牌 `Empirical Trend Inside One Recipe ≠ Universal Law`。
    - **双语锚点**：数据正指数高度脆弱 · Fragile Positive D Sign | 换配方方向可能反转 · Schedule/Decay Can Flip It | 区分局部现象与铁律 · Recipe Trend ≠ Natural Law

44. **`check_transfer_to_experts`**（Act 4.8 · `prose`）
    - **视觉装置**：纯黑舞台构建稠密到 `MoE` 的跨架构迁移核查台（占安全区 86% 宽、72% 高）：左上小标牌先点出日常经验区间 `10⁻³ ↔ 10⁻⁴`；主区展开三档不同稀疏度的 `MoE` 损失盆地，每一盆地内按激活参数量代入稠密公式落下的 `#FFD43B` 黄色预测星标，全部精准落在实测最优 `#E84C5C` 红色叉号近旁（标注 `Control for Active Parameters`）。
    - **双语锚点**：常规学习率经验区间 · Ballpark 10⁻³ to 10⁻⁴ | 稠密星标对标 MoE 红叉 · Dense Stars vs MoE X's | 对齐激活参迁移稳健 · Transfers via Active Params

45. **`change_the_corpus`**（Act 4.9 · `prose`）
    - **视觉装置**：保持盆地坐标系不变，上方依次切换三套截然不同的训练语料带——`#19B5FE` `General Web` → `#2EC492` `Bilingual Mix` → `#B87BFF` `Code-Dominated`（占安全区 84% 宽、72% 高）：每换一次语料，实测红叉最优位置就在 `(B, η)` 平面上肉眼可见地偏移出原先的黄色星标圈，直观证明拟合常数依附于具体数据分布。
    - **双语锚点**：切换语料最优点漂移 · Corpus Shift Moves Optima | 网页双语代码各异 · Web vs Bilingual vs Code | 拟合常数依附语料 · Constants Are Data-Contingent

46. **`walk_the_joint_path`**（Act 4.10 · `number`）
    - **视觉装置**：镜首切入本幕唯一 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标 `Li et al., 2025 · Step Law`，图号不入画），并列展示 `B_opt` 与 `η_opt` 两条核心拟合式；退纸回纯黑舞台后，在 `(log N, log D)` 平面沿斜率 `+1` 的 `Chinchilla Joint Path`（`N, D` 同倍放大）推演指数合成动画：`−0.713 + 0.307 = −0.406`（学习率稳步下降），同步对照 `DeepSeek` 算力负指数，两篇论文瞬间握手言和！
    - **双语锚点**：沿联合路径同倍放大 · Chinchilla Joint Path | 指数相加得负零点四一 · −0.713 + 0.307 = −0.406 | 完美和解 DeepSeek 趋势 · Reconciles With DeepSeek

47. **`use_the_law_or_search`**（Act 4.11 · `question`）
    - **视觉装置**：纯黑舞台左右对峙展开工程师开训前决策岔路口（占安全区 84% 宽、72% 高）：左路 `#19B5FE` 标牌 `Plug In Published Law (Zero Search Cost)` 旁挂隐忧标签 `Corpus / Weight Decay Mismatch?`；右路 `#FFD43B` 标牌 `Run Custom Grid Search (High Compute Cost)` 旁挂高额算力表；中央悬停亮金决策问号 `Reuse Published Law or Search Yourself?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：直接套用已发表定律 · Plug In Published Law | 重跑专属网格搜索 · Run Own Grid Search | 实战该选哪条路？ · Reuse Law or Search?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

48. **`check_your_regime`**（Act 4.12 · `prose`）
    - **视觉装置**：金色圆弧收束瞬间展开二维决策矩阵（占安全区 84% 宽、72% 高）：左下 `#2EC492` `Close Regime + Standard Recipe → Use Step Law Defaults`；右上 `#FFD43B` `Flagship Budget + Custom Weight Decay / Arch → Re-Verify Locally`；底部弹出坦诚金句牌 `Beyond Fitting Lines: Judging Regime Similarity Is Still Part Art`，随即推门切入第五幕优化器与 Muon 风暴。
    - **双语锚点**：相近配置用现成默认 · Close Regime: Good Default | 旗舰重注须本地复核 · Flagship: Re-Verify Locally | 缩放兼具科学与直觉 · Science Plus Engineering Art
---

## Act 5 · 换一个优化器，优势还在吗 · Optimizers & Muon Under Scale

> 原录 `[00:41:39–00:54:45]` · 第 49–60 镜。本幕全 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 57 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

49. **`the_speedrun_advantage`**（Act 5.1 · `prose`）
    - **视觉装置**：纯黑舞台展开 `Keller Jordan · nanoGPT Speedrun` 墙钟竞速双线赛道（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Jordan et al., 2024 · nanoGPT`）：横轴 `Wall-Clock Time`、纵轴 `Validation Loss`，上方亮起目标虚线；经典 `#19B5FE` 蓝色 `Adam` 轨迹平稳滑降，而 `#B87BFF` 紫色 `Muon` 轨迹如闪电般大幅领先率先冲线！右侧亮起悬念问号牌 `Tiny Model Win → Survives at Scale?`。
    - **双语锚点**：nanoGPT 小模型速通赛 · nanoGPT Speedrun | Muon 紫线大幅领先 Adam · Muon Crushes Adam Early | 放大规模红利还在吗 · Does Gain Survive Scale?

50. **`tune_the_baseline`**（Act 5.2 · `number`）
    - **视觉装置**：切入 `C4/EN 130M` 优化器审计基准台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Wen et al., 2025`）：横向坐标列出 `AdamW` 不同学习率下的达标步数柱状条——左侧弱调基线 `LR = 6e-4` 柱条高耸，右侧精调基线 `LR = 8e-3` 柱条瞬间腰斩近半，亮金括号醒目标出 `~2× Step Swing From Baseline Tuning Alone!`，警示未调优基线的虚幻胜率。
    - **双语锚点**：一亿三千万参 C4 基准 · 130M C4 Benchmark | 精调基线步数几近腰斩 · 6e-4 vs 8e-3: ~2× Swing | 弱基线制造虚假大胜 · Untuned Baseline Misleads

51. **`decay_is_not_interchangeable`**（Act 5.3 · `prose`）
    - **视觉装置**：沿用审计面板切出右侧解耦权重衰减对照曲线（占安全区 84% 宽、72% 高，右下角 `18px` 宋体标 `Wen et al., 2025`）：横轴 `Weight Decay λ` 上，`#19B5FE` `AdamW` 谷底位于左侧低值区，而 `#F25C3B` `Lion` 谷底远在右侧 `λ ≈ 0.6`；若用一把锁把两者强钉在同一 `λ` 垂线上，另一方瞬间飘到高损区并亮红警 `Unfair Shared Hyperparameter`。
    - **双语锚点**：权重衰减不可直接照搬 · Decay Not Interchangeable | Lion 最优衰减接近零点六 · Lion Sweet Spot ≈ 0.6 | 每位选手须独立调优 · Tune Each Optimizer Independently

52. **`follow_compute_up`**（Act 5.4 · `number`）
    - **视觉装置**：展开第一条规模轴 `Scale Axis 1: Model Size at Fixed 8× Chinchilla`（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Wen et al., 2025`）：横轴依次排开 `130M`、`300M`、`520M`、`1.2B`，纵轴为 `Relative Sample Efficiency vs AdamW (= 1.0)` 水平虚基准线；`#B87BFF` `Muon` 折线虽带轻微起伏，但整体趋势明显自 `~1.4×` 向下滑落至 `~1.1×`，优势幅度肉眼收窄。
    - **双语锚点**：固定八倍词元放大规模 · 130M → 1.2B at 8× D/N | 相对样本效率持续收窄 · Efficiency Shrinks 1.4× → 1.1× | 小模型红利未必等比放大 · Gains Dampen at Scale

53. **`another_axis_of_scale`**（Act 5.5 · `prose`）
    - **视觉装置**：纯黑舞台建立二维规模坐标系（占安全区 84% 宽、72% 高）：横轴标出刚看过的 `Total Compute C`，纵轴崭新升起常被遗忘的第二轴 `Chinchilla Ratio D/N`！下方 `Low D/N (Overparameterized)` 亮起 `#29ABCA` 标签 `Implicit Regularization Dominates`，上方 `High D/N (Data-Rich)` 亮起 `#FFD43B` 标签 `Raw Optimization / Capacity Packing Dominates`，两区机制泾渭分明。
    - **双语锚点**：第二缩放轴词元参数比 · Axis 2: Chinchilla Ratio D/N | 低比过参看隐式正则化 · Low D/N: Regularization | 高比富数据看硬核优化力 · High D/N: Packing Power

54. **`ratio_check_did_not_reverse`**（Act 5.6 · `prose`）
    - **视觉装置**：锁定 `520M` 参数切片横向铺开 `1×`、`2×`、`4×`、`8× Chinchilla` 四列排名轨迹（占安全区 84% 宽、72% 高，右下角 `18px` 宋体标 `Wen et al., 2025`）：多条优化器色带横跨四档数据比基本保持平行无交叉（标出 `Ranking Held Roughly Consistent Here`），右侧叠加双轴巡检清单印章 `Always Check Both C & D/N`，提醒切忌把单次幸运当成规律。
    - **双语锚点**：五亿两千万参横扫四档比 · 520M Across 1× to 8× D/N | 本轮优化器排位未倒挂 · No Rank Reversal Here | 仍须双轴同时严密监控 · Always Track Both Axes

55. **`marin_publishes_the_miss`**（Act 5.7 · `reveal`）
    - **视觉装置**：纯黑舞台致敬开源坦诚精神，绘制 `Marin · Delphi` 真实缩放翻车双对数图（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Held et al., 2025 · Marin`）：左侧 `≤ 10²⁰ FLOPs` 区间内 `#2EC492` 实心点沿拟合虚线划出极美直线；越过虚线进入右侧 `Held-Out Large Scale` 后，实测点先明显高飘偏离，随后 `#E84C5C` 警报红线猛然上翘发散！底端浮现事后修复胶囊 `Fixed via μP + Optimizer Swap (AdamH)`。
    - **双语锚点**：Marin 开源公开翻车实录 · Marin Publishes Real Miss | 百亿亿算力内曲线极美 · Clean Trend ≤ 10²⁰ FLOPs | 外推大模型偏离并崩盘 · Held-Out Run Diverges

56. **`momentum_is_a_matrix`**（Act 5.8 · `prose`）
    - **视觉装置**：从实证切入算法几何内核（占安全区 86% 宽、74% 高）：顶部亮出动量递推式 `B_t = μ B_{t-1} + G_t`；下方左右分屏——左区一维扁平长条标记 `RMSNorm Vectors → AdamW`（`#19B5FE`），右区展开高对比二维琉璃矩阵网格标记 `Attention / MLP Weights ∈ R^{m×n} → Muon`（`#B87BFF`），矩阵内部浮现高低错落的奇异值柱谱，点明矩阵与向量的本质结构差异。
    - **双语锚点**：标准动量拍扁全部参数 · Momentum Flattens Weights | 向量交由 AdamW 矩阵归 Muon · Vectors vs 2D Matrices | 权重矩阵自带奇异值谱 · Matrices Carry Spectra

57. **`which_directions_to_normalize`**（Act 5.9 · `question`）
    - **视觉装置**：纯黑舞台左右对峙展开归一化类比桥（占安全区 86% 宽、74% 高）：左侧展示 `AdaGrad / Adam` 逐坐标向量除以其幅度 `g_i / |g_i| → ±1`，每根坐标柱拉齐等高；右侧展示动量矩阵分解式 `B_t = U Σ Vᵀ`，中间奇异值对角阵 `Σ` 悬空着一根极高 `#E84C5C` 柱与几根极矮 `#29ABCA` 柱，上方悬停金色大问号 `Normalize Matrix in Spectral Norm: What Happens to Σ?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：Adam 逐坐标拉齐步长 · Coordinate-Wise Norm | 动量矩阵奇异值分解 · Matrix SVD: B_t = U Σ Vᵀ | 极大极小奇异值该咋变？ · What Happens to Σ?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

58. **`flatten_the_spectrum`**（Act 5.10 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，中央奇异值对角阵 `Σ` 发生极具爽感的平谱形变动画（占安全区 86% 宽、74% 高）：极高 `#E84C5C` 柱流畅压低、极矮 `#29ABCA` 柱同步拉升，所有非零奇异值齐刷刷卡入 `#FFD43B` 单位高度 `1.0`！公式 `B_t = U Σ Vᵀ` 瞬间坍缩化简为亮金极因子 `Polar Factor = U Vᵀ`，左右奇异子空间 `U`、`Vᵀ` 高亮锁定不变。
    - **双语锚点**：抹平奇异值全部归一 · Flatten Every σ_i → 1 | 化作正交极因子 U Vᵀ · Polar Factor U Vᵀ | 保留左右正交奇异子空间 · Subspaces U, Vᵀ Intact

59. **`kimi_trains_with_muon`**（Act 5.11 · `prose`）
    - **视觉装置**：纯黑舞台铺开三幕剧情反转时间轴（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Kimi Team, 2025 · Kimi K2`）：节点一 `#B87BFF` `nanoGPT Speedrun Win` → 节点二 `#FFD43B` `Wen et al. Shrinking Gains`（走势下弯）→ 节点三猛然亮起 `#2EC492` 冲天灯塔 `Kimi K2 Flagship Trained With Muon!`；灯塔旁展开稳定护盾 `MuonClip / QK-Clip`，实时削平冲顶的注意力 logits 尖刺。
    - **双语锚点**：剧情三段反转跌宕起伏 · Three-Act Plot Twist | Kimi K2 旗舰全程 Muon · Kimi K2 Flagship on Muon | QK-Clip 稳压注意力尖刺 · QK-Clip Tames Logits

60. **`feasibility_is_not_a_race`**（Act 5.12 · `prose`）
    - **视觉装置**：纯黑舞台切出科学准绳双栏核对板（占安全区 84% 宽、70% 高）：左栏 `#2EC492` 打勾确认 `Proven: Viable & Stable at Trillion Scale (With QK-Clip)`；右栏 `#FFD43B` 标出空白对照组空心虚框 `Unproven: No Equal-Scale Tuned AdamW Twin`；底部亮起温润致敬条 `Small Speedruns Remain Vital Idea Engines for Frontier Science`，顺势开启第六幕 GPU 工程与 μP 推导。
    - **双语锚点**：证实万亿尺度稳定可行 · Viable at Frontier Scale | 尚缺同等规模 AdamW 对照 · No Equal-Scale AdamW Twin | 速通仍是前沿创意引擎 · Speedruns Feed Science

---

## Act 6 · 宽度翻倍时，怎样把初始化钉住 · From Newton-Schulz to μP Init

> 原录 `[00:54:45–01:05:18]` · 第 61–72 镜。本幕仅在第 67 镜切入 `#F2F1EC` 文献暖纸切面（`Yang, Simon & Bernstein, 2023`，距第 46 镜相隔 21 镜 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 61 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

61. **`must_the_gpu_factorize`**（Act 6.1 · `question`）
    - **视觉装置**：纯黑舞台展示硬件瓶颈直视台（占安全区 86% 宽、74% 高）：左侧是巨型 Transformer 权重矩阵流 `W ∈ R^{d×d}`，右侧是高耸的 `GPU Tensor Core` 算力块；中间横亘着亮红堵车警示模块 `Exact SVD per Step`（标出 `Slow & Hardware-Unfriendly`），阻塞箭头指向极因子 `U Vᵀ`，上方悬停金色大问号 `Run Full SVD Every Step on GPU?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：每步极因子硬件考题 · Polar Factor Systems Cost | 精确奇异值分解极慢 · Exact SVD Slow on GPUs | GPU 真得每步硬算吗？ · Full SVD Every Step?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

62. **`multiply_instead`**（Act 6.2 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，红色 `Exact SVD` 堵块炸散退场，无缝替换为五枚高速流转的亮青琉璃矩阵乘法环 `NewtonSchulz5 (5 Pure Matmul Iterations)`（占安全区 86% 宽、74% 高）：右侧同步点亮三重叠加勋章——`1. Matrix View` + `2. Spectral Orthogonalization` + `3. GPU-Native Matmuls`，整条流水线绿色全速畅通。
    - **双语锚点**：五步牛顿舒尔茨逼近 · NewtonSchulz5 Polynomial | 纯矩阵乘法吃满张量核 · Pure Tensor-Core Matmuls | 三重巧思叠加成就 Muon · Matrix + Ortho + Systems

63. **`different_optimizers_different_knobs`**（Act 6.3 · `prose`）
    - **视觉装置**：纯黑舞台展开多层混用调参台（占安全区 84% 宽、72% 高）：一座 Transformer 骨架上，嵌入层、注意力矩阵、MLP 矩阵与归一化层分别点亮各自独立的旋钮标牌（`Muon LR/WD` vs `AdamW LR/WD`）；右侧展开 `Jeremy Bernstein` 极限构想气泡 `Every Layer Type Gets Its Own Tailored Optimizer`，旁附 Tatsu 幽默吐槽标牌 `Elegant Theory · Scary Tuning Budget!`。
    - **双语锚点**：混用优化器须分拆调参 · Separate Knobs per Optimizer | 极限构想每层专属优化器 · Bernstein: Per-Layer Optimizers | 理论优雅但调参负担重 · Elegant vs Tuning Cost

64. **`the_grid_grows`**（Act 6.4 · `prose`）
    - **视觉装置**：纯黑舞台右侧实时演示超参数组合爆炸网格（占安全区 84% 宽、72% 高）：从一维 `m` → 二维 `m²` → 四维 `m⁴` 节点瞬间指数暴涨染红警报 `Combinatorial Explosion: m^k`；左侧切出务实工业解法——仅对核心二人组 `(LR, Batch)` 铺设高密度亮金二维网格，再对 `Weight Decay / Warmup` 挂出两条轻巧一维单轴核查杆。
    - **双语锚点**：多维联合网格指数爆炸 · Combinatorial Explosion m^k | 密集网格聚焦学习率批量 · Dense Grid on LR & Batch | 其余参数辅以一维核查 · 1D Checks on Decay/Warmup

65. **`width_is_the_experiment`**（Act 6.5 · `prose`）
    - **视觉装置**：正式转场进入 μP 第一性原理数学篇（占安全区 86% 宽、72% 高）：中央三座依次倍增宽度的琉璃网络柱（`Width w → 2w → 4w`）横向铺开，顶部共享一根纹丝不动的 `#FFD43B` 亮金基准线 `Stationary Optimal Base LR η₀`；下方三处待填问号插槽依次点亮——`Init Std σ(p,q)`、`Layer LR η(p,q)`、`Residual Scale`。
    - **双语锚点**：进入 μP 数学推导篇章 · Mathematical Core of μP | 网络加宽基础学习率不动 · Stationary η₀ Across Width | 联动调节初始化与层步长 · Rescale Init, LR & Residual

66. **`cerebras_tests_the_prediction`**（Act 6.6 · `number`）
    - **视觉装置**：呈现 `Cerebras-GPT` 双系列实证对比图（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Dey et al., 2023 · Cerebras-GPT`）：双对数坐标横轴从 `111M` 跨至 `13B`，`#E84C5C` 标准参数化测点围绕虚线剧烈上下晃动；而由 `40M` 代理零重调迁移至 `111M–2.7B` 的 `#29ABCA` `μP` 实心点几乎丝滑紧贴预测直线，噪声骤降一目了然。
    - **双语锚点**：Cerebras-GPT 双系列实测 · Standard vs μP Series | 四千万代理直迁二十七亿 · 40M Proxy → 2.7B Transfer | μP 测点紧贴幂律预测线 · Much Tighter Scaling Fit

67. **`two_width_invariants`**（Act 6.7 · `prose`）
    - **视觉装置**：镜首切入全片第四次 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标 `Yang, Simon & Bernstein, 2023`，图号不入画），浓缩呈现谱条件论文的两条核心不变量；退纸回纯黑舞台后，左右并立两块亮金物理公理琉璃碑（占安全区 86% 宽、72% 高）：左碑 `A1 (Init): h_i = Θ(1) at t = 0`，右碑 `A2 (Update): Δh_i = Θ(1) after 1 step`。
    - **双语锚点**：谱条件精炼两条不变量 · Spectral Condition Paper | 公理一初始激活稳居一阶 · A1: Init Activations Θ(1) | 公理二单步变化仍居一阶 · A2: 1-Step Shift Θ(1)

68. **`learn_features_after_one_step`**（Act 6.8 · `prose`）
    - **视觉装置**：纯黑舞台左右对决两种无穷宽极限（占安全区 86% 宽、72% 高）：左区 `#E84C5C` 暗淡冻结态标出 `NTK Regime (Δh → 0 as Width → ∞)`，特征点纹丝不动沦为固定随机核；右区 `#2EC492` 鲜活演化态标出 `μP Feature Learning (Δh = Θ(1))`，隐藏表征随单步梯度流畅位移重组，彰显深度学习核心灵魂。
    - **双语锚点**：NTK 极限表征彻底冻结 · NTK Limit: Δh → 0 | 退化为固定随机核机器 · Fixed Random Kernel | μP 保住无穷宽特征学习 · μP Preserves Feature Learning

69. **`from_coordinates_to_length`**（Act 6.9 · `number`）
    - **视觉装置**：几何-代数联动桥（左几何、右公式同步跳变，占安全区 86% 宽、72% 高）：左侧展开 `q` 维激活向量 `h = (h₁, ..., h_q)`，每根坐标分量均维持高度 `~1`；右侧同步推演 `∑_{i=1}^q h_i² = Θ(q)` → `‖h‖₂ = Θ(√q)` 与 `‖Δh‖₂ = Θ(√q)`，并在下方标出亮金警示条 `Per-Entry Scale Θ(1) ≠ Vector Length Θ(√q)`。
    - **双语锚点**：逐坐标一阶化为整向量 · Coordinates to Vector Norm | 平方求和开根得根号 q · ‖h‖₂ = Θ(√q), ‖Δh‖₂ = Θ(√q) | 区分单元素与总长度尺度 · Entry Scale 1 vs Length √q

70. **`gaussian_operator_scale`**（Act 6.10 · `prose`）
    - **视觉装置**：深层线性网络矩阵映射几何台（占安全区 86% 宽、74% 高）：中央渲染 `q × p` 琉璃权重矩阵 `W`（左侧标 `Fan-in p`，右侧标 `Fan-out q`），内部亮起 `W_{ij} ~ N(0, σ²)` 高斯采样纹理；下方亮起随机矩阵核心公式 `‖W‖_op ≈ σ (√p + √q)` 与算子界 `‖W h‖₂ ≤ ‖W‖_op ‖h‖₂`，左图向量拉伸与右式同步放大。
    - **双语锚点**：q 乘 p 独立高斯权重阵 · W ∈ R^{q×p}, N(0, σ²) | 随机矩阵典型算子范数 · ‖W‖_op ≈ σ(√p + √q) | 输出长度受控于算子范数 · ‖Wh‖₂ ≤ ‖W‖_op ‖h‖₂

71. **`choose_the_gain`**（Act 6.11 · `prose`）
    - **视觉装置**：紧承上一镜进行层间归纳求解（占安全区 86% 宽、74% 高）：左端输入向量标亮 `‖h_{l-1}‖₂ = Θ(√p)`，右端目标输出标亮 `‖h_l‖₂ = Θ(√q)`；中央大箭号强制锁出 `‖W‖_op = Θ(√(q/p))`！下方推导条一步解出亮金初始化法则 `σ = √(q/p) / (√p + √q) = Θ(p⁻¹ᐟ² · min(1, √(q/p)))`。
    - **双语锚点**：输入根号 p 映射输出根号 q · √p In → √q Out | 锁定算子范数根号 q 除 p · ‖W‖_op = Θ(√(q/p)) | 解出 μP 初始化标准差 · σ = Θ(p⁻¹ᐟ² min(1, √(q/p)))

72. **`width_in_the_initialization`**（Act 6.12 · `prose`）
    - **视觉装置**：将刚解出的 `σ` 代回多层线性网络验证台（占安全区 84% 宽、72% 高）：宽度滑块从 `1×` 拖到 `16×`，每一层右侧的逐坐标均方根读数表全部稳稳锁在 `1.00` 绿区（标出 `A1 Solved Cleanly!`）；画面右侧大门缓缓亮起金色预告牌 `Next in Act 7: Derive A2 → Layerwise Learning Rates`，顺势推进终章。
    - **双语锚点**：代入标准差各层稳态校验 · Plug σ Back Across Layers | 任意宽度均保一阶激活 · Stable Θ(1) at Any Width | 下幕攻坚更新不变量 A2 · Next: A2 & Layerwise LRs

---

## Act 7 · 一步更新之后，为什么还要再看实验 · μP Learning Rates & Reality Check

> 原录 `[01:05:18–01:17:04]` · 第 73–84 镜。本幕仅在第 81 镜切入 `#F2F1EC` 文献暖纸切面（`Lingle, 2024 · μ-Transfer`，距第 67 镜相隔 14 镜 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 75 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

73. **`one_example_one_outer_product`**（Act 7.1 · `prose`）
    - **视觉装置**：纯黑舞台构建单样本外积秩一几何图（占安全区 86% 宽、74% 高）：左侧竖直 `#F25C3B` 梯度列向量 `g ∈ R^q` 与上方水平 `#19B5FE` 输入行向量 `hᵀ ∈ R^{1×p}` 垂直相交，织成一张高对比琉璃外积矩阵 `G = g hᵀ`；乘上 `−η` 瞬间化作 `#FFD43B` 更新矩阵 `ΔW = −η g hᵀ`，醒目标出 `Rank-1 Matrix · Aligned With Input h`。
    - **双语锚点**：单样本梯度成秩一外积 · Single-Example G = g hᵀ | 权重更新严格对准旧输入 · ΔW = −η g hᵀ (Rank-1) | 展开第二不变量 A2 推导 · Deriving Invariant A2

74. **`expand_the_new_activation`**（Act 7.2 · `prose`）
    - **视觉装置**：动态代数展开台（占安全区 86% 宽、72% 高）：上方原始式 `Δh_out = (W + ΔW)(h + Δh) − W h` 随口播逐项拆解为三块高对比色块并列展示——① `#29ABCA` `W Δh`（`Propagated Shift`）、② `#FFD43B` `ΔW h`（`New Weight on Old Input`）、③ `#B87BFF` `ΔW Δh`（`Cross Term`），三项脉络一清二楚。
    - **双语锚点**：新旧激活差精确展开 · Expand (W+ΔW)(h+Δh)−Wh | 拆出传导更新交叉三项 · WΔh + ΔWh + ΔWΔh | 逐项对齐目标输出量级 · Match All Terms to Θ(√q)

75. **`how_big_must_the_update_be`**（Act 7.3 · `question`）
    - **视觉装置**：沿用三项色块建立量级配平天平（占安全区 86% 宽、74% 高）：左端标注已知归纳条件 `‖h‖₂ = Θ(√p)`、`‖Δh‖₂ = Θ(√p)`；三块之中第一块 `#29ABCA` `W Δh` 已点亮绿勾 `= Θ(√q) (via A1)`，后两块 `ΔW h` 与 `ΔW Δh` 上方悬停金色大问号 `What ‖ΔW‖_op Hits Θ(√q)?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：第一项已借 A1 达标 · WΔh Already Θ(√q) | 假定三项不发生抵消 · Assume No Cancellation | 更新算子范数须多大？ · Required ‖ΔW‖_op?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

76. **`match_the_update_norm`**（Act 7.4 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，秩一对齐锁扣「咔嗒」合拢（占安全区 86% 宽、74% 高）：因为 `ΔW` 右奇异向量正对 `h`，公式亮出精确等号 `‖ΔW h‖₂ = ‖ΔW‖_op · ‖h‖₂ = ‖ΔW‖_op · Θ(√p) = Θ(√q)`，瞬间解出 `#FFD43B` 核心结论 `‖ΔW‖_op = Θ(√(q/p))`！旁侧亮起呼应连线，与第六幕初始化条件 `‖W‖_op = Θ(√(q/p))` 惊人重合。
    - **双语锚点**：秩一对齐吃满全部拉伸 · ‖ΔW h‖₂ = ‖ΔW‖_op ‖h‖₂ | 锁死更新算子范数条件 · ‖ΔW‖_op = Θ(√(q/p)) | 与初始化谱条件完全同形 · Matches Init Spectral Condition

77. **`ask_for_loss_progress`**（Act 7.5 · `prose`）
    - **视觉装置**：纯黑舞台亮出坦诚物理假设牌 `Physicist Step (Least Airtight Assumption)`（占安全区 86% 宽、72% 高）：顶部要求单步损失一阶下降 `Δℓ ≈ ⟨G, ΔW⟩ = Θ(1)`；中央利用秩一反向等价性展开 `⟨G, ΔW⟩ = ‖G‖_op · ‖ΔW‖_op = Θ(1)`，带入 `‖ΔW‖_op = Θ(√(q/p))` 立刻倒推出 `#19B5FE` 梯度尺度 `‖G‖_op = Θ(√(p/q))`。
    - **双语锚点**：要求单步损失一阶进展 · Demand Δℓ = Θ(1) | 秩一内积等于范数乘积 · ‖G‖_op · ‖ΔW‖_op = Θ(1) | 倒推梯度算子范数量级 · ‖G‖_op = Θ(√(p/q))

78. **`solve_for_the_layer_rate`**（Act 7.6 · `number`）
    - **视觉装置**：终极除法高光台（占安全区 86% 宽、74% 高）：中央硕大亮金分式同步演算 `η_SGD = ‖ΔW‖_op / ‖G‖_op = √(q/p) / √(p/q) = Θ(q / p)`（`Fan-Out / Fan-In`）！右侧同步翻出实用工业附注牌 `#2EC492` `For Adam (Coordinate Norm): η_Adam ∝ 1 / p (1 / Fan-In)`，两个最常用结论一次看清。
    - **双语锚点**：两范数相除立得步长律 · η = ‖ΔW‖_op / ‖G‖_op | SGD 学习率正比扇出除扇入 · η_SGD = Θ(q / p) | Adam 学习率反比于扇入 · η_Adam ∝ 1 / p

79. **`what_moves_under_the_base_rate`**（Act 7.7 · `prose`）
    - **视觉装置**：纯黑舞台并列展示两栏终极对照表（占安全区 86% 宽、72% 高）：左栏 `#9BA4B5` `Standard Parameterization`（`Init: 1/√p`、`LR: Constant η` → 最优列左漂）；右栏 `#FFD43B` `Maximal Update μP`（`Init: p⁻¹ᐟ² min(1, √(q/p))`、`Adam LR: η₀ / p` → 宽输入层步子按比例缩小）。底端浮现升华赞叹 `Deriving Training Algorithms Straight From Infinite-Width Invariants`。
    - **双语锚点**：标准与 μP 终极对照 · Standard vs μP Summary | 宽扇入层按比例缩步长 · Wider Fan-In → Smaller Step | 无穷宽不变量生出算法 · Invariants Yield Algorithms

80. **`test_the_transfer`**（Act 7.8 · `number`）
    - **视觉装置**：展开 `Lucas Lingle (2024)` 独立压测矩阵面板（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Lingle, 2024 · μ-Transfer`）：横轴铺开离散基础学习率 `2⁻¹⁰` 到 `2⁻²`，三条高对比曲线代表 `Width 128`（`#19B5FE`）、`Width 512`（`#2EC492`）与 `Width 2048`（`#FFD43B`）；一根亮金垂线精准穿过 `2⁻⁶` 列，串联三枚实测谷底 `3.695`、`2.953`、`2.511`，呈现教科书级列对齐。
    - **双语锚点**：三档宽度独立迁移压测 · Widths 128 / 512 / 2048 | 基线配置同压二的负六 · Clean Column Alignment at 2⁻⁶ | 验的是列对齐非等损失 · Same Column, Lower Loss

81. **`when_the_gain_is_trainable`**（Act 7.9 · `prose`）
    - **视觉装置**：镜首切入全片第五次也是最后一次 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，右下角 `18px` 宋体标 `Lingle, 2024 · μ-Transfer`，图号不入画），对照现代组件迁移网格；退纸回纯黑舞台后，左区绿勾亮出 `SwiGLU ✓` 与 `Squared ReLU ✓`（列仍对齐），右区猛然亮起 `#E84C5C` 红警 `Trainable RMSNorm Gains ✗`（大小宽度谷底错列，附注 `Removing Them Barely Hurts Loss`）。
    - **双语锚点**：SwiGLU 与平方 ReLU 稳过 · SwiGLU & ReLU² Transfer | 可训练 RMSNorm 增益破功 · Trainable RMSNorm Breaks It | 现代架构细节暗藏裂缝 · Modern Tweaks Fracture Theory

82. **`signs_and_weight_decay`**（Act 7.10 · `number`）
    - **视觉装置**：继续展示 Lingle 审计的两枚红灯破功案例（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Lingle, 2024 · μ-Transfer`）：上方警示卡点名 `Sign Optimizers (Lion / Muon Cousin) → Alignment Breaks`；主图重点放大 `Large Decoupled Weight Decay λ = 0.1`——`Width 128` 谷底留在 `2⁻⁸`，而 `Width 512` 与 `2048` 齐齐右跳两列至 `2⁻⁶`，红金错位双垂线警钟长鸣。
    - **双语锚点**：符号类优化器迁移失灵 · Sign Optimizers Break Transfer | 大权重衰减导致两列右移 · WD = 0.1 Shifts 2⁻⁸ → 2⁻⁶ | 日常预训练高危警报项 · High-Alert Practical Failure

83. **`keep_both_tools`**（Act 7.11 · `prose`）
    - **视觉装置**：纯黑舞台展开双工具箱平衡阵（占安全区 84% 宽、70% 高）：左侧亮青工具徽章 `Tool 1: μP Parameterization`（标注 `Stabilizes Width Drift · Grounded Theory`），右侧亮金工具徽章 `Tool 2: Empirical Scaling Laws`（标注 `Catches Real-World Decay & Arch Shifts`）；两枚徽章由坚固水平衡梁相连，底部定调 `Neither Silver Bullet · Keep Both Sharp`。
    - **双语锚点**：μP 仍是稳缩放硬武器 · μP Still Highly Valuable | 实证扫描守住实战底线 · Empirical Sweeps Catch Drift | 双工具并行不迷信单一 · Keep Both Tools Sharp

84. **`closing_end`**（Act 7.12 · `prose`）
    - **视觉装置**：纯黑终章全景回望（占安全区 86% 宽、72% 高）：全讲五座里程碑灯塔在深黑中温和齐亮——`MiniCPM (μP + WSD)`、`DeepSeek (Power Laws)`、`Step Law (Loss Basin)`、`Muon (Spectral Ortho)`、`μP Math & Lingle Audit`；贯穿全片的那根 `#FFD43B` 亮金垂线缓缓收束为一道平稳呼吸的光标，底部浮现温和收官题词 `Scaling in the Wild: Part Science, Part Judgment · No Silver Bullet Yet`，静静淡出黑屏结束本讲（无下讲预告）。
    - **双语锚点**：五大工程支柱全景合流 · Five Pillars of Modern Scaling | 野生缩放兼具科学与直觉 · Part Science, Part Judgment | 至今尚无一劳永逸银弹 · No Silver Bullet Yet
