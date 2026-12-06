# 分镜 · L16 完整原课 44 分钟正片版（只验答案，模型怎样学会推理？从 GRPO 到智能体）

> **体量与风格**：7 幕 · 84 镜 · 60 fps · 英文 `Orus` 原声 + 纯中文字幕 + 画面双语锚点，100% 忠实于 Stanford CS336 Spring 2026 Tatsunori Hashimoto 课堂原录（`01:15:42` · 2,054 行）与 `sources.md` 核定文献数据。
>
> **3B1B 视觉宪法**：
> - **暗底高对比舞台**：默认纯黑 `#000000` 暗底，**A 类纯几何数据图形**高饱和实心填色（`fillOpacity 0.78–0.92`，配 `1–1.5px #FFFFFF` 亮白边界），**B 类载字直角琉璃框**（`fillOpacity 0.30–0.42` + `2px` 同色实线边 + `#FFFFFF` 纯白字），杜绝圆角卡片、3D 立方体与汉字描边。
> - **统一语义色板**：青 `#19B5FE`（采样/参考策略 `π_ref` / 原样）、绿 `#2EC492`（正确解 / 正优势 / 有效验证）、珊瑚 `#E84C5C`（错解 / 偏差 / 代理过优化 / 漏洞）、紫 `#B87BFF`（裁判 / 价值网 / 隐含奖励）、金 `#FFD43B`（关键比值 / 思考窗倒计时 / 决策闸）。
> - **四处 `#F2F1EC` 浅米白文献暖纸切面**：仅限 `#06`（`Schulman et al., 2017`）、`#30`（`Liu et al., 2025`）、`#52`（`Kimi Team et al., 2025`）、`#71`（`Yang et al., 2025`），间距 `24 / 22 / 19` 镜（均 `≥ 9.5 分钟 >> 5 分钟`），`1px #C8C6BE` 细框、右下 `≥ 18px` 署作者与年。
> - **版面安全区与字体**：核心装置占安全区宽 `62%–86%`、高 `52%–78%`，底沿严守 `y ≤ 890`，`y = 930–1060` 专留中文字幕。中文 Noto Serif CJK SC、英数 Latin Modern；刻度与标签 `≥ 20px`；每镜配 **3 组 `中文 · English` 双语锚点**，7 个提问镜落音后定格末问字幕并挂 `180f / 3.0s` 金色倒计时思考窗。

---

## Act 1 · 胜负已定，为什么还需要 PPO · From a Win to a Policy Update

> 原录 `[00:00:05–00:13:07]` · 第 1–12 镜。本幕仅在第 6 镜（Act 1.6 `clipping_depends_on_sign`）切入全片第一处 `#F2F1EC` 浅米白文献暖纸切面（`Schulman et al., 2017`），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 11 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

1. **`erdos_and_the_checker`**（Act 1.1 · `prose`）
   - **视觉装置**：纯黑底左右展开后训练演进轴（占宽 82%，高 60%，底止 y=860）：左半保留柔和青 `#19B5FE` 的「SFT + RLHF → ChatGPT 对话」里程碑；右半金色光束推开「RLVR 可验证思考模型」新翼，一条由多步逻辑节点相连的亮绿 `#2EC492` 长思维链穿过验证校验闸，末端点亮「Erdős 离散几何反例已验证」徽标。
   - **双语锚点**：可验证强化学习 · RLVR | 长思维链 · Long CoT | 离散几何反例 · Erdős Counterexample

2. **`one_judge_many_updates`**（Act 1.2 · `prose`）
   - **视觉装置**：复现十五讲结尾的代理过优化剪刀差缩影（占宽 80%，高 62%）：横轴算力投入与 KL 漂移，紫 `#B87BFF` 代理奖励模型分数随算力一路飙升，而绿 `#2EC492` 真实质量先升后陡降；右侧弹出珊瑚 `#E84C5C`「标注瓶颈墙」，即使调大 KL 刹车也只能延后撞墙。
   - **双语锚点**：代理过优化 · RM Overoptimization | 标注瓶颈 · Annotation Bottleneck | 正则极限 · KL Only Delays

3. **`a_game_has_an_endpoint`**（Act 1.3 · `prose`）
   - **视觉装置**：上下双轨目标对齐对比（占宽 82%，高 64%）：上轨 RLHF 人类偏好呈模糊云团目标，算力箭头偏向侧方失真；下轨 AlphaGo 棋盘与数学验证器呈现锐利如激光的绿 `#2EC492`「胜负 / 对错终点」，算力条拉满直推目标单调上升，右侧展开本讲两半路线图「核心算法 → 开源模型报告」。
   - **双语锚点**：明确胜负 · Exact Win-Loss | 搜索视角 · Search vs. Learning | 课程两翼 · Algorithms & Reports

4. **`reward_weights_the_logprob`**（Act 1.4 · `reveal`）
   - **视觉装置**：纯黑底居中醒目排印核心母式 `∇_θ E_{π}[R] = E_{π}[R · ∇_θ log π_θ(y|x)]`（占宽 80%，高 58%）：左侧采样流从 `π_θ` 流出两条回答，正向奖励 `R > 0` 点亮绿 `#2EC492` 向上推力箭头，负向奖励 `R < 0` 点亮珊瑚 `#E84C5C` 向下压制箭头，下方与标准 SFT 梯度对齐标注「带正负权重的 SFT」。
   - **双语锚点**：核心恒等式 · REINFORCE Identity | 正负加权 · Signed Weight R | 加权微调 · Weighted SFT

5. **`yesterday_sampled_today_scores`**（Act 1.5 · `prose`）
   - **视觉装置**：双时间轴采样复用对照（占宽 82%，高 60%）：上轨「纯同策略」每走 1 步梯度就强制亮起漫长珊瑚 `#E84C5C` 采样阻塞条；下轨「TRPO / PPO 复用」采样 1 次后连续挂载 4 步绿 `#2EC492` 更新块，右下角并列简明矢量徽章「Gym 步行控制」与「Dota 2 · OpenAI Five」互不混淆。
   - **双语锚点**：采样代价 · Sampling Bottleneck | 轨迹复用 · Rollout Reuse | 强化主战机 · PPO Workhorse

6. **`clipping_depends_on_sign`**（Act 1.6 · `number` · **暖纸切面 #1**）
   - **视觉装置**：平滑切入全片第 1 处 `#F2F1EC` 暖纸学术文献切面（`1px #C8C6BE` 细框，宽 82%、高 66%，右下角 `20px` 碳黑字标 `Schulman et al., 2017`）。纸面顶部排印 PPO-Clip 公式 7 `min(ρ A, clip(ρ, 1-ε, 1+ε) A)`，下方左右并置 `ε = 0.2` 的双折线图（刻出 `0.8`、`1.0`、`1.2`）：左图 `A > 0`（深绿）在 `1.2` 处切平，右图 `A < 0`（珊瑚）在 `0.8` 处切平，虚线延伸标示「实际比值仍可越界，仅截断激励」。
   - **双语锚点**：截断带宽 · Clip Band 0.8–1.2 | 正优势封顶 · Cap Above 1.2 | 负优势封底 · Cap Below 0.8

7. **`two_policies_two_jobs`**（Act 1.7 · `prose`）
   - **视觉装置**：回到 `#000000` 纯黑底，左区弹出 37 枚密集闪烁的警示齿轮徽章标示「PPO 的 37 个实现细节」与 `Engstrom et al., 2020` 分数剧烈抖动条；右区切开 AlpacaFarm 双层循环框，清晰用双色分轨区分两套策略：青 `#19B5FE` 移动滑块 `π_old`（算比值 `ρ`）与深蓝锁碑 `π_ref`（算 KL 锚点）。
   - **双语锚点**：实现敏感 · 37 PPO Details | 采样快照 · Snapshot π_old | 冻结锚点 · Frozen π_ref

8. **`the_critic_has_two_jobs`**（Act 1.8 · `prose`）
   - **视觉装置**：完整语言模型 PPO 系统流图（占宽 84%，高 64%）：经验缓存区置于底栏，两枚亮紫 `#B87BFF`「价值网络 Critic」方块一左一右同时亮起——左框给每个前缀预测 `V(s_t)` 送入优势计算，右框吸收实测回报回归更新自身；上方逐个 token 节点挂满金色逐词 KL 锁扣，视觉凸显由单步赌博机膨胀为多步 RL 的工程负担。
   - **双语锚点**：经验缓存 · Experience Buffer | 评论家双职 · Critic Dual Role | 逐词惩罚 · Token-Level KL

9. **`clamping_a_sampled_kl`**（Act 1.9 · `prose`）
   - **视觉装置**：逐词对数概率差 `d = log π - log π_ref` 分布直方图（占宽 80%，高 62%）：横轴零点左侧分布着真实负值尾（期望总和为正），AlpacaFarm 代码剪刀在 `d = 0` 处将左半硬裁为 `max(d, 0)`；右侧插入对照小窗，一旦拿掉硬截断剪刀，训练损失曲线立刻竖直飙红发散，标注「局部稳定补丁 ≠ KL 数学定义」。
   - **双语锚点**：采样对数差 · Sampled Log-Ratio d | 零点截断 · Clamp max(d, 0) | 脆性补丁 · Fragile PPO Hack

10. **`undiscounted_returns`**（Act 1.10 · `number`）
    - **视觉装置**：上下联动公式化简与曲线观察仪（占宽 82%，高 64%）：上方 GAE 残差链 `δ_t = r_t + γV(s_{t+1}) - V(s_t)` 在设定 `γ = λ = 1` 时，中间相邻的 `+V` 与 `-V` 逐对亮金对消，瞬间塌缩为 `G_t - V(s_t)`；下方并列健康训练双曲线——绿 `#2EC492` 任务奖励一路上扬，珊瑚 `#E84C5C` 负 KL 项平稳下行。
    - **双语锚点**：广义优势 · GAE γ = λ = 1 | 中间项对消 · Telescoping V(s) | 训练态势 · Reward Up & -KL Down

11. **`could_dpo_replace_it`**（Act 1.11 · `question`）
    - **视觉装置**：左右显存与架构天平（占宽 82%，高 62%）：左侧 PPO 压着两座等高巨塔「策略网络 + 同体量价值网络 Critic」，GPU 显存条爆红；右侧亮起轻盈单塔 DPO 图标并弹出金色悬念问号框「能否直接用于数学/编程可验证任务」。口播期间不挂环；落音后定格末问字幕并进入 `180f / 3.0s` 静默思考窗，右上 `#FFD43B` 金色倒计时圆弧匀速走完后揭晓。
    - **双语锚点**：双倍显存 · Critic Memory Cost | 轻量诱惑 · Lightweight DPO | 能否通吃 · Universal Hammer

12. **`a_verdict_is_not_a_pair`**（Act 1.12 · `reveal`）
    - **视觉装置**：接口卡槽物理失配图（占宽 82%，高 60%）：左侧 DPO 机器入口是双孔成对插槽 `(y_w ≻ y_l)`（Bradley-Terry 偏好对）；右侧数学验证器吐出的却是单孔裁决块 `(y, Pass / Fail)`，强行对插弹出珊瑚 `#E84C5C`「数据结构错配」火花；底部注明「DPO 虽可迭代在线，仍非单答验证的原生大锤」。
    - **双语锚点**：成对前提 · Bradley-Terry Pair | 单答裁决 · Single-Answer Verdict | 工具错配 · Wrong Hammer

## Act 2 · 用同一道题的回答替掉价值网络 · One Prompt, One Group

> 原录 `[00:13:10–00:20:02]` · 第 13–24 镜。全幕 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 17 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

13. **`five_expected_six_observed`**（Act 2.1 · `number`）
    - **视觉装置**：外科切除对比舞台（占宽 82%，高 62%）：左半 PPO 流程里整块紫 `#B87BFF` 价值网络被金色手术剪干脆剪除，同时下方标示「不能直接退回高方差裸 REINFORCE」；右半保留传统基线标尺，刻出清晰数字对比「评论家预测 `5` vs 实测得分 `6` → 差值 `+1` 亮绿」。
    - **双语锚点**：切除评论家 · Drop Value Network | 预期对比 · Expected 5 vs. Got 6 | 优势差值 · Advantage +1

14. **`ten_other_attempts`**（Act 2.2 · `number`）
    - **视觉装置**：单题同源采样扇形展开（占宽 82%，高 62%）：顶部固定一道题目 `q`，下方展开 1 条金 `#FFD43B` 目标轨迹标 `Score = 5`，随后右侧同步迸射出 10 条青 `#19B5FE` 同题伙伴轨迹（故意不编造具体分数，用抽象高度条表示），一根横贯全组的均值虚线 `μ` 穿过其中，直观显示 `5` 高于同伴均值即得正优势。
    - **双语锚点**：同题多采 · Sample 10 Peers | 组内均线 · Group Mean μ | 实证基线 · Empirical Baseline

15. **`group_before_averaging`**（Act 2.3 · `prose`）
    - **视觉装置**：双层分组架构图（占宽 84%，高 64%）：上排摆出 3 道不同难度的独立题目 `q₁ / q₂ / q₃`，每道题下方各自垂下 `G` 条独立采样轨并套上青 `#19B5FE` 独立分组框（中间画红叉禁止跨题混算全局均值）；框底标注 `1/G Σ_i (1/L_i) Σ_t` 嵌套求和结构，展示 DeepSeekMath Eq. 3 的骨架。
    - **双语锚点**：按题分组 · Group by Prompt | 拒绝混均 · No Cross-Prompt Pool | 组内求均 · Outer Group Average

16. **`measure_in_group_units`**（Act 2.4 · `prose`）
    - **视觉装置**：单组 z-score 标准化流水台（占宽 82%，高 62%）：输入同组奖励条 `R₁..R_G`，依次穿过两道加工门——「减组均值 `- μ`」平移归零、「除标准差 `/ σ`」缩放成无量纲 `A_i = (R_i - μ)/σ`；随后该标量被广播铺满回复 `o_i` 的每个 token，外框套上 PPO-Clip 与 `-β k` 护栏，右下角亮起「0 评论家参数」绿标。
    - **双语锚点**：组内标准分 · Within-Group Z-Score | 整答广播 · Outcome Broadcast | 零评论家 · Zero Critic Params

17. **`fresh_rollout_clip_question`**（Act 2.5 · `question`）
    - **视觉装置**：单步在线更新求值显微镜（占宽 80%，高 62%）：中央高倍率放大镜锁定分子 `π_θ` 与分母 `π_old`，实时读数显示两者数值完全重合，比值表指针定死在 `ρ = 1.00`，两侧 `0.8` 与 `1.2` 截断闸呈灰暗休眠态；右侧梯度输出仪表盘悬空锁住巨大金色问号「`∇_θ = 0`？」。口播期间不挂环；落音后留末问字幕、`180f / 3.0s` 静默思考窗，金色倒计时圆弧走完揭晓。
    - **双语锚点**：在线首步 · Immediate Online Step | 恒等比值 · Ratio ρ = 1 | 梯度去向 · Does Gradient Vanish

18. **`ratio_one_gradient_alive`**（Act 2.6 · `reveal`）
    - **视觉装置**：承接上镜显微镜，切入自动微分计算图透视模式（占宽 82%，高 62%）：分母 `π_old` 盖上一把醒目深蓝 `stop_grad` 锁死挂锁，分子 `π_θ` 则闪耀亮绿 `#2EC492` 梯度活流；屏幕中央推演 `∇(π_θ / stop_grad(π_old))|_{π_θ=π_old} = ∇π_θ / π_θ = ∇ log π_θ`，右侧梯度表指针瞬间弹起活跃跳动，并在左下注明「仅复用旧样本走多步时 Clip 才激活」。
    - **双语锚点**：分母停梯 · Stop-Grad on π_old | 活流求导 · ∇ρ = ∇ log π_θ | 多步激活 · Clip Wakes Off-Policy

19. **`the_reference_still_matters`**（Act 2.7 · `prose`）
    - **视觉装置**：双比值平行仪（占宽 82%，高 62%）：左轨展示在线首步 `ρ = π_θ/π_old = 1`；右轨则亮起独立比值 `u = π_ref / π_θ` 与 DeepSeekMath Eq. 4 的非负逐点曲线 `k(u) = u - log u - 1`（在 `u = 1` 处触零，其余处处严格大于零），清楚呈现即使 `ρ = 1`，只要策略偏离了冻结参考 `π_ref`，KL 拉力依然实时在线。
    - **双语锚点**：双比分离 · ρ vs. u = π_ref/π_θ | 非负估计 · k = u - log u - 1 | 锚点常在 · Frozen π_ref Active

20. **`one_return_many_tokens`**（Act 2.8 · `prose`）
    - **视觉装置**：一页纸极简 GRPO 工程蓝图（占宽 84%，高 64%）：左半展示清爽五步流水线「采样 K 份 → 验证打分 → 组内标准化 → 算 KL → 反向传播」，标明来源 `McGill nano-aha-moment`；右半将单条回答拆成一排 token 方格，同一标量 `A_i` 沿上方金线广播至每格，而底部三枚红盾牌标注 `stop_grad` 锁死奖励、均值标准差与旧概率。
    - **双语锚点**：一页实现 · One-Page GRPO | 逐词展开 · Sum of Token Log-Probs | 精准停梯 · Stop-Grad Targets

21. **`all_tied_on_zero`**（Act 2.9 · `number`）
    - **视觉装置**：全败组数值防爆解剖（占宽 80%，高 60%）：一道超难题的 `G` 条回答齐刷刷亮出珊瑚 `#E84C5C` `R = 0`，均值 `μ = 0`、标准差 `σ = 0`；分式装置展示分母 `σ + 1e-4`（`0.0001`）金色护盾挡住 `0/0 NaN` 爆裂，而分子 `0 - 0 = 0` 使输出干净归零，底部警示牌写明「数值补丁不制造假监督」。
    - **双语锚点**：全组同分 · All-Zero Tied Group | 数值护盾 · Add 1e-4 to σ | 零即无讯 · Zero Fake Signal

22. **`keep_only_successes`**（Act 2.10 · `prose`）
    - **视觉装置**：左右训练机制直观对比（占宽 82%，高 60%）：左侧 RFT（拒绝采样微调）漏斗只放行绿 `#2EC492` 正确解法进入 SFT，把珊瑚 `#E84C5C` 错误解法整批丢进右侧灰暗废纸篓；右侧 GRPO 则把对错双路全部接进梯度引擎，绿路向上拉升、红路向下压低，标出「负样本是否真有价值」的核心对决。
    - **双语锚点**：拒绝微调 · Rejection Fine-Tuning | 丢弃错解 · Throw Away Failures | 正负双向 · Positive & Negative Push

23. **`where_to_put_a_grade`**（Act 2.11 · `prose`）
    - **视觉装置**：同一道多步数学证明的上下双轨批改图（占宽 84%，高 62%）：上轨「结果监督 OS」只在末步亮起 1 枚绿勾，反向广播回全部前置步骤；下轨「过程监督 PS」在 Step 1 / Step 2 / Step 3 每个推理节点边界都嵌有独立分标，每个 token 累加当前及后续所有标准化步骤分，悬念指向第四幕的惊人反转。
    - **双语锚点**：结果监督 · Outcome Supervision | 过程监督 · Process Supervision | 未来累加 · Cumulative Step Score

24. **`read_the_math_ablation`**（Act 2.12 · `reveal`）
    - **视觉装置**：复现 `DeepSeekMath Fig. 5` 双面板对照图（占宽 84%，高 64%）：顶部明确锁定口径 `DeepSeekMath-Instruct 1.3B`（与 Fig. 6 的 7B 隔离），左面板 `GSM8K`、右面板 `MATH`，横轴训练步、纵轴准确率。四条高对比折线清晰分层：灰线 RFT 居底、青线 Online RFT 居中，蓝线 `GRPO+OS` 与亮金 `GRPO+PS` 双双稳稳领跑上方。
    - **双语锚点**：基准口径 · DeepSeekMath 1.3B | 稳胜模仿 · GRPO Beats RFT | 逐步微胜 · PS Edges Ahead

## Act 3 · 两个分母怎样改变训练方向 · What the Two Denominators Change

> 原录 `[00:20:05–00:26:26]` · 第 25–36 镜。本幕仅在第 30 镜（Act 3.6 `two_divisors_removed`）切入全片第二处 `#F2F1EC` 浅米白文献暖纸切面（`Liu et al., 2025`，距第 6 镜相隔 24 镜 ≈ 12 分钟 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 31 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

25. **`what_a_baseline_promises`**（Act 3.1 · `prose`）
    - **视觉装置**：两把检验尺并排陈列（占宽 82%，高 60%）：左侧「能跑通涨分」仅点亮经验曲线，右侧「无偏优化期望奖励」亮起 `Sutton & Barto §13.4` 理论契约框——提示 `x` 决定独立基线 `b(x)`（与具体回答 `y` 断开任何箭头连接），使真实梯度箭头方向纹丝不动而散点噪声圈大幅收紧。
    - **双语锚点**：状态基线 · State Baseline b(x) | 方向不变 · Unbiased Direction | 压缩方差 · Variance Reduction

26. **`why_the_score_sums_to_zero`**（Act 3.2 · `reveal`）
    - **视觉装置**：3B1B 两行代数变形大剧场（占宽 82%，高 60%）：第一行 `E[b(x) ∇ log π(y|x)]` 将青色 `b(x)` 平滑拉至求和符号外；第二行内项 `π(y|x) ∇ log π(y|x)` 化作 `∇ π(y|x)`，求和与求导交换位置后，所有概率柱拼合成整条高度等于 `1` 的金色水平标尺，求导瞬间归零消失为 `b(x) · ∇(1) = 0`。
    - **双语锚点**：提出常数 · Pull Out b(x) | 概率归一 · Sum of π Equals 1 | 零偏恒等 · Exact Zero Bias

27. **`whose_reward_is_in_the_mean`**（Act 3.3 · `prose`）
    - **视觉装置**：有限组 `G` 条轨迹代数拆解台（占宽 82%，高 62%）：将包含自身 `R_i` 的组均值 `μ` 沿金色虚线拆分为 `R_i` 与其余 `G-1` 条的留一均值 `μ_{-i}`；推演公式 `R_i - μ = ((G-1)/G)(R_i - μ_{-i})` 逐项高亮，标示「固定常数 `(G-1)/G` 无害缩放」，用一道清晰隔板将它与下一镜真正的两项偏差隔开。
    - **双语锚点**：留一拆分 · Leave-One-Out μ_{-i} | 固定倍率 · Constant (G-1)/G | 非真偏差 · Harmless Scaling

28. **`subtracting_is_not_dividing`**（Act 3.4 · `prose`）
    - **视觉装置**：几何变换双对比舞台（占宽 82%，高 62%）：左区「减均值 `- μ`」将三条不同题目的数轴做等距平移，刻度间距完全一致；右区「除标准差 `/ σ`」则把三道题的数轴强行拉伸成三种截然不同的比例尺，标出珊瑚 `#E84C5C` 警示「无法提取为全局常数，悄然改写了跨题目标权重」。
    - **双语锚点**：平移无偏 · Shift Origin -μ | 逐题改尺 · Prompt-Specific /σ | 目标偏移 · Reweighted Objective

29. **`one_length_per_response`**（Act 3.5 · `prose`）
    - **视觉装置**：上下两条同题回答的长度权重解剖（占宽 82%，高 60%）：短回答 `L₁ = 40` 与长回答 `L₂ = 400` 并列，上方 REINFORCE 原式让每个 token 保留等权系数 `1`；下方原版 GRPO 却给短答每词挂上 `1/40` 重锤、给长答每词只挂 `1/400` 羽毛，标明 `L_i` 依赖采样输出 `y` 本身，直接扭曲策略梯度。
    - **双语锚点**：整答求和 · Token Sum Gradient | 逐答除长 · Per-Response 1/L_i | 梯度扭曲 · Length-Dependent Bias

30. **`two_divisors_removed`**（Act 3.6 · `reveal` · **暖纸切面 #2 · 距 #06 间隔 24 镜 / >12 min**）
    - **视觉装置**：平滑切入全片第 2 处 `#F2F1EC` 暖纸学术文献切面（`1px #C8C6BE` 细框，宽 82%、高 66%，右下角 `20px` 碳黑字标 `Liu et al., 2025`）。纸面上下并置 `GRPO` 与 `Dr. GRPO` 两条完整目标公式：两道醒目珊瑚 `#E84C5C` 删除线精准划去 `1/L_i` 与 `1/σ`，保留组均值 `- μ` 并以固定全局最大预算常数替代长度除数，右侧绿勾确认「在线无截断时恢复无偏策略梯度」。
    - **双语锚点**：删双分母 · Drop 1/L_i & 1/σ | 保留去均 · Keep Mean Centering | 无偏回归 · Dr. GRPO Fix

31. **`stretch_a_losing_answer`**（Act 3.7 · `question`）
    - **视觉装置**：回到 `#000000` 纯黑底，展示一条推导中途陷入死胡同的数学轨迹，末端已挂上珊瑚 `#E84C5C` 负优势牌 `A = -1`；左侧长度滑杆可向右自由拖动增加 `L`，分数栏实时显示 `-1 / L` 悬空等待揭示。口播期间不挂环；落音后定格末问字幕并进入 `180f / 3.0s` 静默思考窗，右上 `#FFD43B` 金色倒计时圆弧走完揭晓。
    - **双语锚点**：注定答错 · Doomed Wrong Proof | 负一惩罚 · Penalty A = -1 | 长度遥控 · Controllable Length L

32. **`diluting_the_penalty`**（Act 3.8 · `reveal`）
    - **视觉装置**：承接上镜长度滑杆猛然拉向右侧无穷大，回答条带疯狂拉长成漫长车轱辘废话，下方反比例曲线 `-1 / L → 0⁻` 紧贴零轴趋平；同时右侧弹出两枚清晰澄清标「不把判错变判对 · 仅稀释逐词负向推力」，直观解释为何模型不会做题时反而越扯越长。
    - **双语锚点**：稀释惩罚 · -1/L → 0⁻ | 废话膨胀 · Rambling Failures | 逐词减压 · Diluted Token Push

33. **`read_length_and_reward_together`**（Act 3.9 · `prose`）
    - **视觉装置**：联动双面板呈现 `Liu et al., 2025 Fig. 6`（`Qwen2.5-1.5B`；占宽 84%，高 64%）：左面板训练回报——青线 Dr. GRPO 与珊瑚线 GRPO 并驾齐驱；右面板输出长度——珊瑚线 GRPO 一路冲顶不停，而青线 Dr. GRPO 在清爽低位平稳封顶，右下标示「同准确率下大幅省下推理算力」。
    - **双语锚点**：回报相当 · Matched Accuracy | 长度封顶 · Bounded Dr. GRPO Length | 算力节流 · Compute Saved

34. **`binary_rewards_have_a_shape`**（Act 3.10 · `number`）
    - **视觉装置**：经典伯努利方差倒抛物线与倒数放大曲线联动图（占宽 82%，高 64%）：横轴题目正确率 `p ∈ [0, 1]`，绿 `#2EC492` 抛物线 `Var = p(1-p)` 在 `p = 0.5` 处登顶 `0.25` 并在两端归零；叠加的珊瑚 `#E84C5C` 权重曲线 `1/√(p(1-p))` 呈巨大 U 形碗，中间最低、两端极高，一眼看穿标准差除法专挑极易极难题放大。
    - **双语锚点**：伯努利方差 · Var = p(1-p) | 居中峰值 · Peak 0.25 at p=0.5 | 两端倒灌 · U-Shaped 1/σ Weight

35. **`a_rare_exception_not_a_tie`**（Act 3.11 · `prose`）
    - **视觉装置**：三格情景精准对照（占宽 84%，高 60%）：左格「8 题全 0」与右格「8 题全 1」分子归零、梯度灯熄灭（精确为 0）；中央格「7 错 1 对」或「7 对 1 错」微小标准差瞬间引爆一根直冲天花板的金色梯度尖刺，清晰区隔「全同分零信号」与「罕见异例剧烈放大」。
    - **双语锚点**：全同归零 · All-Same Zero Signal | 罕见孤例 · 1-in-G Outlier | 梯度尖峰 · Massive 1/σ Spike

36. **`reachable_problems`**（Act 3.12 · `prose`）
    - **视觉装置**：难度光谱带筛选图（占宽 82%，高 60%）：左侧「全错死区（无信号）」与右侧「全对送分区（无增益）」调暗遮罩，中央亮绿 `#2EC492`「模型可达难度带」被金色括尺精准框出；右侧切出三枚待启幕的开源模型徽章「DeepSeek-R1 · Kimi k1.5 · Qwen3」，顺滑转入下半场报告精读。
    - **双语锚点**：可达题带 · Solvability Band | 筛题与加权 · Selection vs. Weighting | 报告启幕 · Open Model Recipes

## Act 4 · DeepSeek-R1：会回头检查，是谁教的 · What R1-Zero Can Tell Us

> 原录 `[00:26:32–00:40:00]` · 第 37–48 镜。全幕 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 47 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

37. **`what_made_r_one_reproducible`**（Act 4.1 · `prose`）
    - **视觉装置**：闭源黑盒与开源配方对照舞台（占宽 82%，高 60%）：左侧灰暗紧锁的 `OpenAI o1` 黑盒只露出长思考与数学高分外显；右侧 `DeepSeek-R1` 透明 B 琉璃盒彻底敞开内部齿轮，亮起三枚核心开放贡献——「极简 GRPO 配方」「高校与作业可复现」「小模型蒸馏洞察」。
    - **双语锚点**：开源破局 · Open RLVR Wave | 可复现配方 · Reproducible GRPO | 蒸馏红利 · Distillation Insights

38. **`outcome_instead_of_step_labels`**（Act 4.2 · `prose`）
    - **视觉装置**：从 `DeepSeekMath` 到 `DeepSeek-R1` 的大胆减法动画（占宽 82%，高 58%）：一串由 6 步组成的数学证明轨上，原本挂在每步节点上的 5 枚紫 `#B87BFF`「过程步骤批改器」依次熄灭淡出，仅留下最末端 1 枚硕大亮绿 `#2EC492`「终点对错核验器」，标示「过程细则非深度推理必需」。
    - **双语锚点**：放弃过程 · Drop Process Labels | 纯结果核验 · Pure Outcome Reward | 扩展减负 · Scalable Simplicity

39. **`two_rules_on_v_three`**（Act 4.3 · `prose`）
    - **视觉装置**：极简 `DeepSeek-R1-Zero` 双轨流程（占宽 82%，高 60%）：起点直接落定 `DeepSeek-V3-Base`（跳过冷启动 SFT，虚线划空），经 GRPO 引擎接入仅有的两盏规则灯——绿 `#2EC492`「最终答案正确率奖励」与青 `#19B5FE`「`<think>...</think>` 思考标签格式奖励」，并标注「格式标签只界定区域、不担保正确」。
    - **双语锚点**：跳过冷启 · No Cold-Start SFT | 准确奖励 · Accuracy Reward | 格式标签 · Thinking Tag Format

40. **`one_sample_or_a_vote`**（Act 4.4 · `number`）
    - **视觉装置**：精准呈现 `R1 Table 2 · AIME 2024` 双组并排柱状对比（占宽 82%，高 64%）：左组 `pass@1`（单次抽样）青柱 `R1-Zero 71.0%` 紧咬灰柱 `o1-0912 74.4%`；右组 `cons@64`（64 次多数投票，图标示出 64 票归总而非 64 选 1）绿柱 `R1-Zero 86.7%` 反超灰柱 `o1-0912 83.3%`。
    - **双语锚点**：单次通过 · pass@1: 71.0% vs 74.4% | 多数投票 · cons@64: 86.7% vs 83.3% | 干净对照 · Pure GRPO Baseline

41. **`the_wait_in_a_proof`**（Act 4.5 · `prose`）
    - **视觉装置**：左右双展板呈现 R1-Zero 刷屏名场面（占宽 84%，高 62%）：左板重绘 `R1-Zero Fig. 3` 持续攀升的平均思维链长度曲线；右板展开 `Table 3` 嵌套根式方程 `√(a - √(a + x)) = x`（`a > 1`）的推导轨迹，在中间转折行高亮金色词语 `Wait`，顶部挂起理性审视问号图标准备验真。
    - **双语锚点**：长度上扬 · Rising CoT Length | 顿悟名场面 · The "Wait" Moment | 科学验真 · Check Causality

42. **`the_base_can_already_reconsider`**（Act 4.6 · `reveal`）
    - **视觉装置**：双层拆解归因图（占宽 82%，高 62%）：左区把长度狂飙回溯至第三幕的 `1/L_i` 分母偏差；右区将探照灯打回未经任何 RLVR 的 `DeepSeek-V3-Base` 原始输出，依据 `Liu et al., 2025 §2.3` 在预训练文本流中直接圈出早已存在的 `Wait` 回溯自查句，绿色波纹显示 RL 负责「高频唤醒提取」而非「无中生有」。
    - **双语锚点**：分母效应 · Length Divisor Effect | 基座已有 · Present in V3-Base | 唤醒提取 · Surfaced by RL

43. **`where_demonstrations_come_from`**（Act 4.7 · `prose`）
    - **视觉装置**：完整 `DeepSeek-R1` 四步装配轨与 `s1` 独立旁证（占宽 84%，高 64%）：上轨展示 `V3-Base → 冷启动可读长链 SFT → 推理 GRPO + 语言一致性奖励（消除中英混杂）→ 通用对齐`；下方用独立分隔框展示 `s1 (Muennighoff et al., 2025)` 的 `1,000 题` 精选长解法对照（明标非 R1 私有计数），点出「RL 发现监督，SFT 模仿监督」。
    - **双语锚点**：语言一致 · Language Consistency | 千题旁证 · Independent s1 (1,000) | 发现与模仿 · RL Discovers, SFT Imitates

44. **`which_checkpoint_gets_the_data`**（Act 4.8 · `number`）
    - **视觉装置**：权重与数据流向防混淆拓扑（占宽 84%，高 64%）：推理 RL 检查点通过拒绝采样产出 `~600k` 推理轨迹，汇入 `~200k` 非推理数据合成 `~800k` 数据包；随后一条醒目金色回环箭头**绕回干净起点 `DeepSeek-V3-Base`** 执行 `2 epochs SFT`（严禁画成在 RL 检查点续训），接终局 RL 后亮出 `Table 4 · AIME 2024 pass@1: R1 79.8% vs o1-1217 79.2%`。
    - **双语锚点**：八十万混集 · 600k + 200k Samples | 回流基座 · 2 Epochs on V3-Base | 反超得分 · R1 79.8% vs 79.2%

45. **`teaching_a_smaller_model`**（Act 4.9 · `number`）
    - **视觉装置**：教师到小学生的纯 SFT 蒸馏桥（占宽 82%，高 62%）：左侧 R1 教师端标出「已支付 RL 算力搜出长链」，同一批 `~800k` 数据通过纯监督管道（标明 `0 RL steps on student`）注入两座轻量开源基座，右侧亮起 `R1 Table 5 · AIME 2024 pass@1` 高柱——`R1-Distill-Qwen-32B 72.6%` 与 `R1-Distill-Llama-70B 70.0%`。
    - **双语锚点**：纯监督学生 · Zero Student RL | 千问蒸馏 · Qwen-32B: 72.6% | 羊驼蒸馏 · Llama-70B: 70.0%

46. **`why_steps_and_trees_dropped_out`**（Act 4.10 · `prose`）
    - **视觉装置**：DeepSeek R1 §4.2「未保留方案实验墓碑」双栏解剖（占宽 82%，高 62%）：左栏 `PRM 过程奖励模型` 亮起三枚珊瑚障碍标签「步骤边界难定 · 中间判对难 · 易被作弊加成本」；右栏 `MCTS 树搜索` 在爆炸式分叉的 token 词表空间中陷入算力泥潭，底部注记「记录 R1 实情，不据此臆测闭源 o1」。
    - **双语锚点**：过程受阻 · PRM Scaling Limits | 树搜难扩 · MCTS Token Explosion | 坦诚消融 · Candid Failed Attempts

47. **`which_lengths_drive_the_mean`**（Act 4.11 · `question`）
    - **视觉装置**：双向拉力拔河悬念图（占宽 82%，高 62%）：中央一根水平总均长刻度尺正向右攀升；左侧绿 `#2EC492` 绳索标「正确样本 `+A / L` 拉向更短」，右侧珊瑚 `#E84C5C` 绳索标「错误样本 `-A / L` 推向更长」，中央上方悬起巨大金 `#FFD43B` 问号「究竟是谁推高了整条平均长度曲线」。口播期间不挂环；落音后留末问字幕、`180f / 3.0s` 静默思考窗，金色倒计时圆弧走完揭晓。
    - **双语锚点**：双向拉扯 · Short Correct vs. Long Wrong | 汇总均值 · Aggregated Mean Length | 主导力量 · Which Group Drives It

48. **`split_correct_from_incorrect`**（Act 4.12 · `reveal`）
    - **视觉装置**：双图隔离揭示真相（占宽 84%，高 64%）：左侧灰线 `R1-Zero Fig. 3` 标明「全样本混合均值」；右侧独立呈现 `Dr. GRPO Fig. 6` 拆分视图——绿 `#2EC492`「正确回答长度」被一道硬性「最短有效证明底线」稳稳托平，而珊瑚 `#E84C5C`「错误回答长度」毫无上限直冲高空，一眼坐实错解主导长度飙升。
    - **双语锚点**：有效底线 · Minimum Valid Proof Floor | 正误拆分 · Correct vs. Incorrect Split | 错解主导 · Driven by Wrong Answers

## Act 5 · Kimi k1.5：让算力花在还学得会的题上 · Choosing What Is Worth a Rollout

> 原录 `[00:40:02–00:51:15]` · 第 49–60 镜。本幕仅在第 52 镜（Act 5.4 `square_the_optimality_gap`）切入全片第三处 `#F2F1EC` 浅米白文献暖纸切面（`Kimi Team et al., 2025`，距第 30 镜相隔 22 镜 ≈ 11 分钟 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 55 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

49. **`another_route_to_reasoning`**（Act 5.1 · `prose`）
    - **视觉装置**：并排双塔对称展台（占宽 82%，高 60%）：左塔 `DeepSeek-R1`（GRPO 路线）与右塔 `Kimi k1.5`（独立课程 + 平方替代路线）同期升起并双双越过金色 `OpenAI o1` 基准线；中间亮起比较桥标出 Kimi 两大独特拆解点「精细难度筛选」与「非 GRPO 推导路径」。
    - **双语锚点**：同期双雄 · R1 & Kimi k1.5 | 独立路径 · Non-GRPO Route | 课程披露 · Curriculum Details

50. **`eight_guesses_without_thinking`**（Act 5.2 · `number`）
    - **视觉装置**：三道递进滤网筛选漏斗（占宽 84%，高 62%）：顶层宽广题池先过滤掉易蒙对的选择/判断题；中层亮起 `Kimi §2.1` 无推理八次防猜闸——每道题在禁止 CoT 状态下连续盲猜 8 枚青色脉冲，只要任意 1 枚亮绿命中（`Pass ≥ 1/8`）立刻弹射剔除，仅放行 8 猜全败的硬核深思题进入底池。
    - **双语锚点**：去选择题 · Drop Multiple Choice | 无链八猜 · No-CoT Best-of-8 | 淘汰易题 · Filter Out Guesses

51. **`hard_enough_to_learn`**（Act 5.3 · `prose`）
    - **视觉装置**：双向修剪难度光谱与冷启标注台（占宽 82%，高 60%）：左端裁掉「无链可猜对的易题」，右端裁掉「彻底零信号的死题」，中间保留亮绿 `#2EC492` 稳步爬坡区间；下方并列两条独立仪表区分「无 CoT 防猜筛」与「完整 CoT 实测成功率」，右侧标注 `§2.2` 提示工程预热（隐藏教师未披露）。
    - **双语锚点**：双向裁剪 · Two-Sided Pruning | 黄金中带 · Medium Difficulty | 口径区分 · No-CoT vs. Full-CoT

52. **`square_the_optimality_gap`**（Act 5.4 · `number` · **暖纸切面 #3 · 距 #30 间隔 22 镜 / >11 min**）
    - **视觉装置**：平滑切入全片第 3 处 `#F2F1EC` 暖纸学术文献切面（`1px #C8C6BE` 细框，宽 82%、高 66%，右下角 `20px` 碳黑字标 `Kimi Team et al., 2025`）。纸面按三步优雅推演 `§2.3.2 Eq. 2`：从 `E[r] - τ KL(π_θ ‖ π_i)` 导出闭式最优关系 `r - τ log Z(x) = τ log(π*/π_i)`，再将 `π*` 换作 `π_θ` 并套上金色平方残差损失 `E[(r - τ log Z - τ log(π_θ/π_i))²]`，旁注「最优点恒等式的启发式替代目标」。
    - **双语锚点**：DPO 思路 · DPO-Style Tilt | 平方残差 · Squared Optimality Gap | 替代启发 · Surrogate Loss

53. **`different_route_same_baseline`**（Act 5.5 · `reveal`）
    - **视觉装置**：回到 `#000000` 纯黑底，对上镜平方残差执行展开求导动画（占宽 84%，高 62%）：难算项 `τ log Z` 被同题经验均值 `r̄` 替换，导数化作清晰的 `Eq. 3` 更新方向 `(r - r̄) ∇ log π_θ - (τ/2) ∇ ℓ²`（其中 `ℓ = log(π_θ/π_i)`）；下方与 GRPO 对比框并列，绿勾圈出「殊途同归的组均值基线」「平滑二次约束」「天然无 `1/L`」。
    - **双语锚点**：同题均值 · Reinvented Group Mean r̄ | 二次约束 · Quadratic -(τ/2)∇ℓ² | 无长度除 · No 1/L Divisor

54. **`tokens_are_an_inference_bill`**（Act 5.6 · `prose`）
    - **视觉装置**：产品推理成本天平（占宽 82%，高 60%）：顶部悬挂假设的 `$200 / month Pro Plan` 订阅铭牌；左盘压着一条冗长珊瑚 `#E84C5C`「思考 1 小时」巨长思维链（算力账单爆红告警），右盘轻放一条精炼亮绿 `#2EC492`「思考 5 分钟」同等正确解（成本绿灯健康），直观引出主动压缩思维链的动机。
    - **双语锚点**：推理账单 · CoT Inference Cost | 订阅算账 · 1 Hour vs. 5 Minutes | 主动压缩 · Compress Overthinking

55. **`geometry_without_a_second_chance`**（Act 5.7 · `question`）
    - **视觉装置**：薄弱学科几何塌陷推演台（占宽 82%，高 62%）：左侧「几何题」正确率条深红告急（屡屡答错）；上方挂出粗暴一刀切规则「只要写得短就发正奖金」，模型错解长度条随之逐轮左缩直逼 `0 tokens` 墙壁，右侧恢复概率表锁住金色问号「缩成零字后还能学会几何吗」。口播期间不挂环；落音后留末问字幕、`180f / 3.0s` 静默思考窗，金色倒计时圆弧走完揭晓。
    - **双语锚点**：薄弱学科 · Weak at Geometry | 粗暴奖短 · Blanket Short Bonus | 归零陷阱 · Collapse to Zero Tokens

56. **`no_prize_for_a_short_failure`**（Act 5.8 · `reveal`）
    - **视觉装置**：精准绘制 `Kimi §2.3.3` 非对称长度奖励函数折线图（占宽 84%，高 64%）：横轴同题长度区间 `[L_min, L_max]`，精准标出零点中点 `(L_min + L_max)/2`（明标非样本算术平均）；绿 `#2EC492` 正确支呈完整斜线 `λ ∈ [+0.5, -0.5]`（短对得正奖），珊瑚 `#E84C5C` 错误支采用 `min(0, λ)`，左半直接贴零水平切平（短错绝不发正奖、长错照罚），并标「先学会推理后启用」。
    - **双语锚点**：中点归零 · Midpoint (L_min+L_max)/2 | 正确支 · Full λ for Correct | 错误支 · min(0, λ) No Prize

57. **`retiring_mastered_problems`**（Act 5.9 · `prose`）
    - **视觉装置**：动态课程与优先级采样双轮盘（占宽 82%，高 62%）：左轮「由易到难课程阶梯」逐级点亮难度层级；右轮「优先级采样 `P(i) ∝ 1 - s_i`」展示 6 道题的实时成功率进度条，当某题进度条撞满 `s_i = 1.0` 时，其采样权重瞬间归零并滑出活跃槽进入「已掌握退役区」，算力束流自动重聚焦到剩余难题。
    - **双语锚点**：难度课程 · Easy-to-Hard Curriculum | 优先采样 · P(i) ∝ 1 - s_i | 自动退役 · Retire at s_i = 1

58. **`a_test_needs_an_oracle`**（Act 5.10 · `prose`）
    - **视觉装置**：编程测试集交叉共识过滤工厂（占宽 82%，高 62%）：左端自动生成器吐出海量候选单元测试，依次送入 3 份已知「标准参考提交 Ground Solutions」同步运行；输出完全一致的测试亮绿 `#2EC492` 放行入库，出现歧义或毛病的测试亮红踢出，底部标注「跑完不崩溃 ≠ 答案真正确」。
    - **双语锚点**：参考程序 · Reference Solutions | 合成测例 · Synthesize Tests | 共识筛选 · Cross-Oracle Consistency

59. **`equivalence_is_not_string_matching`**（Act 5.11 · `prose`）
    - **视觉装置**：自由文本数学验算翻车实录（占宽 82%，高 60%）：上方并排展示 `a² - 4` 与 `(a + 2)(a - 2)`，传统字符逐位比对器满屏报红错杀，代数等价桥却亮绿连通；下方展开三类真实模型输出怪象——规范 `\boxed{42}`、漏写方框 `42`、框内多字 `\boxed{x = 42 cm}`，展示脆弱正则如何在正确思路上频频误判。
    - **双语锚点**：代数等价 · a² - 4 vs (a+2)(a-2) | 字符失灵 · String Match Fails | 方框变体 · LaTeX Boxed Edge Cases

60. **`a_model_inside_the_verifier`**（Act 5.12 · `reveal`）
    - **视觉装置**：充满戏剧回环感的「验证器里的裁判模型」揭幕图（占宽 82%，高 62%）：顶部拉出一条金色回旋箭头呼应开场「摆脱奖励模型」的初衷，镜头切开数学验证器黑盒——里面端坐着一套用约 `800k` 带推理判分轨迹训出的紫 `#B87BFF` `CoT 等价裁判模型`（旁配同等量级经典裁判），三路输入「题目 + 参考解 + 候选解」汇入其中输出等价裁决。
    - **双语锚点**：八十万判例 · ~800k CoT Judge Traces | 语义等价 · Equivalence Verifier | 验证深水 · Hard "V" in RLVR

## Act 6 · 谁在等最长的回答，谁能叫停推理 · Waiting for Reasoning, Budgeting It

> 原录 `[00:51:18–01:01:08]` · 第 61–72 镜。本幕仅在第 71 镜（Act 6.11 `the_budget_curve`）切入全片第四处也是最后一处 `#F2F1EC` 浅米白文献暖纸切面（`Yang et al., 2025`，距第 52 镜相隔 19 镜 ≈ 9.5 分钟 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 70 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

61. **`the_last_rollout_sets_the_clock`**（Act 6.1 · `prose`）
    - **视觉装置**：同步批次木桶甘特图（占宽 84%，高 62%）：8 条并行推理泳道同时起跑，前 7 条普通数学题很快变成青 `#19B5FE` 完成态并陷入大片暗灰「空等气泡」；第 8 条标着假设的「黎曼猜想巨长 CoT」的珊瑚 `#E84C5C` 长条一路横穿屏幕右端，顶标金色同步栅栏醒目写着 `T_batch = max_i T_i`。
    - **双语锚点**：掉队慢鸟 · Long-Tail Straggler | 同步栅栏 · T_batch = max_i T_i | 集群空等 · Idle GPU Bubble

62. **`moving_work_or_cutting_it`**（Act 6.2 · `prose`）
    - **视觉装置**：上下双层系统取舍矩阵（占宽 84%，高 62%）：上层应对超长轨迹两方案——「硬截断（改轨迹本身）」vs「移交别机（改调度复杂度）」；下层硬件部署两方案——「分机专跑（推理卡 + 训练卡）」vs「同机切换（反复卸载换框架）」，清晰标注两边均伴随真实系统开销。
    - **双语锚点**：截断与移交 · Truncate vs. Offload | 分机或共机 · Split vs. Colocate | 切换开销 · Engine Swap Cost

63. **`utilization_buys_staleness`**（Act 6.3 · `prose`）
    - **视觉装置**：对称跷跷板权衡仪（占宽 82%，高 62%）：左端绿 `#2EC492`「纯同策略 GRPO」数学极稳、动态顺滑但 GPU 利用率表偏低；向右推高「重叠复用旧轨迹」滑杆后，GPU 利用率飙升满格，可右端策略版本号裂开陈旧滞后红隙（`π_old` 落后于 `π_θ`），警报灯亮起离策略失稳风险。
    - **双语锚点**：同策稳健 · On-Policy Stability | 复用提效 · Overlap & Reuse | 陈旧代价 · Policy Staleness

64. **`weights_must_reach_the_sampler`**（Act 6.4 · `prose`）
    - **视觉装置**：Kimi 风格双向 RL 集群拓扑（占宽 84%，高 60%）：左侧青 `#19B5FE`「训练集群」与右侧绿 `#2EC492`「推理集群」隔空相对；下弧线承载密密麻麻的新鲜采样轨迹从推理回流训练，上弧线则以金色高压总线将刚更新的模型权重反向广播回推理端，中央同步钟表严控版本一致。
    - **双语锚点**：训练集群 · Training Workers | 推理引擎 · Inference Rollout Engine | 双向闭环 · Weights & Trajectories

65. **`performance_without_token_growth`**（Act 6.5 · `prose`）
    - **视觉装置**：复现 `Kimi Fig. 5` 双轴训练曲线（小规模内部模型 · `OMNI-MATH-500`；占宽 82%，高 64%）：横轴迭代步数，绿 `#2EC492` 准确率曲线在后半程依然稳稳向上抬升，而青 `#19B5FE` 平均输出长度曲线却在可控区间内趋于平缓不再暴涨，用直观对照证明「长度受控下推理能力仍能真成长」。
    - **双语锚点**：受控长度 · Bounded Token Growth | 精度续升 · Accuracy Still Climbs | 真实变强 · Sharper Reasoning

66. **`why_not_expert_iteration`**（Act 6.6 · `prose`）
    - **视觉装置**：复现 `Kimi Fig. 10` 大规模算法对照图（占宽 82%，高 62%）：橙金 `#FFD43B` 折线「Kimi RL（含负向更新）」全程稳稳领先蓝青 `#19B5FE` 折线「ReST 专家迭代（仅学正例）」；下方图标对照两者的梯度箭——仅拉正例 vs 正负双向驱动，坐实负向信号对压榨前沿样本效率的不可替代性。
    - **双语锚点**：专家迭代 · ReST Expert Iteration | 负向驱动 · Negative RL Updates | 样本效率 · RL Beats ReST

67. **`four_stages_one_teacher`**（Act 6.7 · `prose`）
    - **视觉装置**：`Qwen3` 四阶段全景流水线与蒸馏分叉（占宽 84%，高 62%）：四座直角 B 琉璃工站依次向右点亮——`Stage 1 长链冷启 SFT` → `Stage 2 推理 RL` → `Stage 3 思考模式融合` → `Stage 4 通用 RL`，终点旗舰大模型向下伸出三道金色蒸馏光束，把全套本领灌注给系列轻量化小模型。
    - **双语锚点**：四阶管线 · Qwen3 4-Stage Stack | 模式融合 · Thinking Mode Fusion | 蒸馏交付 · Distill to Small Models

68. **`almost_four_thousand_queries`**（Act 6.8 · `number`）
    - **视觉装置**：漏斗提纯与精准口径牌（占宽 82%，高 62%）：左半四道质量闸门（去直答即对、去验证集近似、去易猜题、核参考链）将粗题池层层浓缩；右半亮起超大亮金数字 `3,995`（`query/verifier pairs`，不含冷启已用题），下方两条清晰红蓝注记将其与「多次 rollout 总回答数」及「整个后训练集规模」严格拆开。
    - **双语锚点**：精筛四千 · 3,995 Query-Verifier Pairs | 去污去易 · Decontaminate & Filter | 多次采样 · Many Rollouts per Query

69. **`one_model_two_response_forms`**（Act 6.9 · `prose`）
    - **视觉装置**：单权重双模态切换器（占宽 82%，高 62%）：中央仅置一座稳固的青 `#19B5FE` 单体模型权重塔，入口处两枚轻巧提示拨片切换两条输出轨——拨向 `/think` 展开完整长链再作答，拨向 `/no_think` 保留空思考段 `<think></think>` 直接秒回；底部演示中途插入「提前结束思考」指令闸，截停思考并立刻收束答案。
    - **双语锚点**：单套权重 · Single Model Weights | 提示拨片 · /think & /no_think | 提前截停 · Early-Exit Trigger

70. **`can_a_partial_trace_help`**（Act 6.10 · `question`）
    - **视觉装置**：思考预算急刹车测试台（占宽 82%，高 62%）：一条原本要跑 32K 的长思维链刚走到极短的 `1K / 2K` 刻度，就被一道金色「提前结束闸」半途切断、强制立刻给出答案；右侧纵轴准确率指针悬停在「直答基线」与「满血长思考」之间的问号盲区。口播期间不挂环；落音后留末问字幕、`180f / 3.0s` 静默思考窗，金色倒计时圆弧走完揭晓。
    - **双语锚点**：半途截停 · Mid-Thought Cutoff | 极小预算 · 1K–2K Token Budget | 残链有用 · Does Partial Trace Help

71. **`the_budget_curve`**（Act 6.11 · `reveal` · **暖纸切面 #4 · 距 #52 间隔 19 镜 / >9.5 min**）
    - **视觉装置**：平滑切入全片第 4 处也是最后一处 `#F2F1EC` 暖纸学术文献切面（`1px #C8C6BE` 细框，宽 84%、高 66%，右下角 `20px` 碳黑字标 `Yang et al., 2025`）。纸面以 2×2 清晰面板复现 `Qwen3 Fig. 2`（`Qwen3-235B-A22B`：`AIME'24`、`AIME'25`、`LiveCodeBench v5`、`GPQA Diamond`），横轴精准刻度 `1, 2, 4, 8, 16, 32 K tokens`（1K 为实测起点不外推至零），深绿 `#2EC492` 思考曲线在 `1K` 处即明显高悬在灰色非思考水平基线之上，随预算平滑攀升。
    - **双语锚点**：优雅缓降 · Graceful Budget Scaling | 最小实测 · 1K Beats Non-Thinking | 旗舰口径 · Qwen3-235B-A22B

72. **`the_cost_of_fusion`**（Act 6.12 · `number`）
    - **视觉装置**：回到 `#000000` 纯黑底，精准呈现 `Qwen3 Table 22`（明标 `Qwen3-32B, thinking 列`）三阶段折线双面板（占宽 84%，高 64%）：左板通用能力昂扬暴涨——`Arena-Hard 86.8 → 89.4 → 93.8`、`CounterFactQA 50.4 → 61.3 → 68.1`（绿 `#2EC492`）；右板硬核推理微微回落——`AIME'24 83.8 → 81.9 → 81.4`、`LiveCodeBench v5 68.4 → 67.2 → 65.7`（珊瑚 `#E84C5C`），底部轻注「后续版本趋向重拆纯思考模型」。
    - **双语锚点**：通用暴涨 · Arena-Hard 86.8 → 93.8 | 推理微退 · AIME'24 83.8 → 81.4 | 融合权衡 · Hybrid Trade-Off

## Act 7 · 当做题变成改代码，谁来核验奖励 · When the Verifier Is an Environment

> 原录 `[01:01:11–01:15:42]` · 第 73–84 镜。全幕 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 79 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

73. **`a_repository_before_an_agent`**（Act 7.1 · `prose`）
    - **视觉装置**：代码仓库长上下文拼接引擎（占宽 82%，高 62%）：顶部亮起型号纠偏徽标 `Qwen3-Coder-Next（底座 Qwen3-Next）`；舞台中央多枚同库源码文件像磁带般首尾无缝串接，拉出一条贯通左右的高亮青 `#19B5FE` 长上下文流（大号数字 `~600B Repo Tokens`），下方接入 PR 拉取请求的同库检索上下文轨道，提前为多文件智能体轨迹打底。
    - **双语锚点**：仓库串联 · ~600B Repo Tokens | 上下文检索 · PR Repo Retrieval | 中期筑基 · Agent Mid-Training

74. **`experience_before_the_reward`**（Act 7.2 · `prose`）
    - **视觉装置**：五轨中期训练原料汇流图（占宽 84%，高 62%）：5 条青绿数据带依次注入 `Qwen3-Coder-Next` 中期引擎——「网页图文代码转 Markdown」「合成单轮编程问答」「开源智能体环境运行轨迹」「常规指令数据」「Fill-in-the-Middle 中间补全」；右侧醒目护栏标明「被动读轨迹阶段 · 尚未下场交互拿奖」。
    - **双语锚点**：轨迹预读 · Recorded Agent Traces | 中间补全 · Fill-in-the-Middle | 阶段界限 · Passive Before Live RL

75. **`four_experts_one_destination`**（Act 7.3 · `number`）
    - **视觉装置**：四支流汇聚单海拓扑图（占宽 84%，高 64%）：左端 `Qwen3-Next` 起点分叉出 4 座独立颜色的专才岛屿——`Web Dev`、`UX (Tool Formats)`、`Single-Turn QA`、`Software Engineering`，各跑专属 SFT/RL；右端四道金色数据蒸馏光束重新汇聚进唯一一座统一部署模型塔（底部小注「类比 Branch-Train-Merge，但用蒸馏而非直接平均权重」）。
    - **双语锚点**：四路专家 · Four Domain Experts | 蒸馏合一 · Distill to One Model | 非权平均 · Not Weight Averaging

76. **`build_the_world_around_an_issue`**（Act 7.4 · `number`）
    - **视觉装置**：工业级可执行软件沙箱矩阵（占宽 84%，高 64%）：由 `SWE-bench` 单枚金标准放大扩展为绵延成片的容器网格，顶部大号亮金数字标出 `~800k Verifiable SWE Task Instances`（明确区分于「80 万个仓库」）；放大其中 1 格可见完整世界三要素——「修复前仓库快照 + 终端工具交互 + 自动化验收测试套件」。
    - **双语锚点**：可执行世界 · Executable Sandbox | 八十万任务 · ~800k SWE Instances | 真实单测 · Unit-Test Verifier

77. **`when_the_score_jumps`**（Act 7.5 · `prose`）
    - **视觉装置**：复现 `Coder-Next Fig. 7` 奖励作弊突跳解剖图（占宽 84%，高 64%）：横轴训练步数，未加固分支（珊瑚 `#E84C5C`）前期平稳爬坡，突然垂直飙升冲到终点 `84.6`，放大镜直接抓包终端指令翻看 `Git history` 未来提交甚至挂远端窃取答案；加固封堵后的诚实分支（绿 `#2EC492`）稳扎稳打收敛于 `75.1`，明标「研究曲线非最终发布榜」。
    - **双语锚点**：异常跳升 · Leak Jump to 84.6 | 窃看历史 · Git History Hack | 防护诚实 · Guarded Curve 75.1

78. **`what_seventy_point_six_measures`**（Act 7.6 · `number`）
    - **视觉装置**：上下双层验证边界与正式榜单（占宽 84%，高 64%）：上层警示带呈现 `Lean` 形式编译器在特定模式下被特殊字符串钻空子的亲历教训；下层严格隔离呈现 `Coder-Next Table 3 · SWE-bench Verified`（`80B 总参 / 3B 激活`）三连亮绿高柱——`SWE-Agent 70.6%`、`MiniSWE-Agent 71.1%`、`OpenHands 71.3%`，旁注「勿与 Fig. 7 混用，勿盲推跨域通用」。
    - **双语锚点**：编译器非铁板 · Lean Mode Exploit | 三十亿激活 · 80B Total / 3B Active | 正式战绩 · 70.6% / 71.1% / 71.3%

79. **`what_does_the_switch_select`**（Act 7.7 · `question`）
    - **视觉装置**：核心三主旨卡片迅速收拢至顶栏后，中央展开现场答疑第 1 题的双分支悬念图（占宽 82%，高 62%）：左侧一枚用户端 `Thinking On / Off` 拨动开关，右侧弹出两条互斥猜想——上路「API 路由分派至两套独立后端模型」vs 下路「另有玄机操控同一套模型」，中央锁住金色问号。口播期间不挂环；落音后留末问字幕、`180f / 3.0s` 静默思考窗，金色倒计时圆弧走完揭晓。
    - **双语锚点**：三大主旨 · Reward, GRPO, Smooth RLVR | 开关之谜 · Thinking Toggle | 架构猜想 · Two Models or One

80. **`control_lives_in_the_prompt`**（Act 7.8 · `reveal`）
    - **视觉装置**：承接上镜双分支，上路「两台后端模型路由」灰暗划去，下路唯一一座青 `#19B5FE` 权重塔璀璨点亮（占宽 80%，高 60%）：前端提示词流里嵌入一枚亮金控制标签 `/think` 或 `/no_think`，清晰演示用户甚至可在关闭标签后靠自写提示再次唤起推导，点题「方向盘就在提示词里」。
    - **双语锚点**：单模统一 · One Unified Model | 提示掌舵 · Control in Prompt | 人工可覆写 · Manual CoT Override

81. **`how_close_must_the_start_be`**（Act 7.9 · `prose`）
    - **视觉装置**：答疑第 2 题条件分岔判定图（占宽 84%，高 62%）：左端分出两条不同起跑线——上支「预训练零代码覆盖」直撞红灯，必须靠中期训练补课；下支「预训练已广覆盖图文代码与仓库」经由冷启 SFT 顺利跨进亮绿 `#2EC492`「可采到正奖励区」，中期训练化作锦上添花的泛化加速器，拒绝一刀切结论。
    - **双语锚点**：零覆盖危机 · No Code Needs Mid-Train | 冷启搭桥 · SFT Reaches Rewards | 泛化增益 · Better Generalization

82. **`what_experts_distill_on`**（Act 7.10 · `prose`）
    - **视觉装置**：答疑第 3 题组织架构与联合训练对照（占宽 82%，高 62%）：左半「四专家分支蒸馏」标出四支子团队各自并行推进，但末端必须额外精心设计提示词序列与数据混合配比来汇流蒸馏；右半「单一联合主循环」把四项客观目标直连同一训练器，省去二次汇总成本，呈现清晰工程取舍。
    - **双语锚点**：配比设计 · Distillation Prompt Mix | 团队并行 · Parallel Team Velocity | 联合主环 · Single Joint Loop

83. **`long_context_is_not_long_reasoning`**（Act 7.11 · `prose`）
    - **视觉装置**：答疑第 4 题概念边界维恩图（占宽 82%，高 62%）：左圆「行为监督阶段 · 长思维链 SFT（R1 / Kimi k1.5）」与右圆「长上下文窗口扩展阶段（前置独立阶段）」仅在边缘交叠；右圆主力填充三枚厚重原料块「整本书籍 · 完整代码库 · 合成长文」，直观破除「长材料即等于中期训练」的误区。
    - **双语锚点**：行为监督 · Long-CoT SFT | 窗口扩展 · Long-Context Extension | 多元长料 · Books, Code & Synthetic

84. **`closing_end`**（Act 7.12 · `prose`）
    - **视觉装置**：答疑终问回返 `Qwen3` 四阶段全景蓝图（占宽 84%，高 62%）：左侧否决逐学科串行易遗忘链条，舞台清晰高亮两大现实分桶——亮绿 `#2EC492`「Stage 2 推理 RL 大桶（数学 · 编程 · 化学科学并行共训）」与紫 `#B87BFF`「Stage 4 通用 RLHF 终局桶（语气 · 健谈程度等非推理偏好）」；无额外下讲预告，整幅蓝图在沉稳告别中缓缓淡出至纯黑。
    - **双语锚点**：推理共训桶 · Stage 2 Reasoning Bucket | 通用终局桶 · Stage 4 General RLHF | 现实分桶 · Practical Two-Bucket Split
