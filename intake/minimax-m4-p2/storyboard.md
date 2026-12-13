# 分镜 · MiniMax-M4 下集（强化学习规模化与多师蒸馏：MSynth、28 专家 MOPD、Forge 底座与真实世界闭环）

> **体量与风格**：7 幕 · 84 镜 · 约 46 分钟完整 3Blue1Brown Cinema v3 深度正片（覆盖 MiniMax-M4 技术报告 §6–§7、pp. 29–65 与附录 B pp. 76–78，并承接上集 Part 1 末尾的 `2.74T / 66B / 1M` SFT 冷启动基座与 §1 Fig 2 p. 4 的 `21%` 后训练 RL 算力账本）。严格遵守 `VISUAL_CONSTITUTION_v2.md`、`pipeline/check_palette.py` 与 `--strict-gold` 门禁（纯黑底 `#000000` + 16+1 标准 3B1B 色板），**英文原声 (`Orus`) + 外挂双语字幕模式 (`subtitle_mode: "external"`，底部 `y=890..1080` 全程保持净空) + 画面中英双语术语锚点（#345 自然阿拉伯数字）**。全面采用 Cinema v3 视觉语法：`cinema3d.ts` 3D 透视舞台与画家排序曲面、`g.gradRect` 双色渐变材质、`g.zoomRibbon` / `g.bezier` 动态流带、`glow` 柔光辉光、`dial` / `intervals` 精密仪表，以及分色联动 `g.tex(..., { write })` LaTeX 矢量书写动画（禁止非零静止底值、禁止汉字入 `g.tex`）；全片严格控制仅 **3 张浅米白 `#F2F1EC` `.paper()` 文献切面**（Act 2 `joint_penalty_pareto_fig16_paper`、Act 4 `delta_hot_switching_and_blocking_fig24_paper`、Act 6 `table2_27_of_30_panorama_paper`，跨幕间距均 `>= 13 min >> 5 min`），每幕 1 镜共 7 镜 `question` 提问镜在口播结束瞬间定格画面并于 `(960, 843)` 旋转 `180f`（`3.0s`）`#FFD43B` 金色思考圆弧。

---

## Act 1 · 后训练全景与 MSynth 自动化任务工厂 · Post-Training Overview & MSynth Task Factory

1. **`p2_opening_from_cold_start`**（Act 1.1 · `prose` · `p. 4, pp. 29–30, Fig 2`）
   - **视觉装置**：纯黑 `#000000` 画布自左向右承接上集终镜的 `2.74T / 66B / 1M` `SFT Cold-Start` 发光检查点（`g.gradRect` 青蓝渐变底座 + 轻微呼吸 `g.camera` 推近）；右侧展开 Fig 2 相对 RL 算力对数增长曲面（`1× → 100×`），一条 `#FFD43B` 柔光主曲线沿 Composite Benchmark Index 持续陡峭攀升且无任何平台饱和；下方横向三段算力计量条精确点亮 `Pre-Training 100%`、`Mid-Training 20%` 与金色高光 **`Post-Training RL + MOPD 21%`**，角标 `0 Loss Spikes`。
   - **双语锚点**：2.74T / 66B / 1M 冷启动基座 · SFT Cold-Start Base | 后训练 RL 仅占 21% 算力 · 21% Post-Training RL Compute | 1× 至 100× 非饱和扩展 · Non-Saturating 1×–100× Scaling

2. **`three_coupled_rl_pillars`**（Act 1.2 · `prose` · `pp. 29–30`）
   - **视觉装置**：`cinema3d.ts` 轻透视舞台上升起三座互相咬合的透明发光齿轮支柱，由 `#58C4DD` `g.bezier` 双向数据流带首尾串成闭环：左柱 `#2EC492` **`MSynth`**（可验证任务合成工厂），中柱 `#FFD43B` **`28 Experts + MOPD`**（可由 28 扩至数百专家并支持多轮 RL–蒸馏飞轮），右柱 `#19B5FE` **`Forge + AFlow`**（异构集群高速高稳执行底座）。底部保留 `y=890..1080` 净空。
   - **双语锚点**：支柱 1：MSynth 任务工厂 · Pillar 1: MSynth Task Factory | 支柱 2：28 专家 + MOPD · Pillar 2: 28 Experts + MOPD | 支柱 3：Forge + AFlow 底座 · Pillar 3: Forge + AFlow Infra

3. **`harbor_triplet_standard`**（Act 1.3 · `prose` · `pp. 30–31, Fig 14`）
   - **视觉装置**：画布中央构建标准化 **Harbor** 三联容器舱（`g.gradRect` 金属琉璃质感）：左侧 `#19B5FE` `Query (instruction.md)`、中舱 `#2EC492` `World (environment/)`、右侧上锁的 `#E84C5C` **`Verifier (tests/)`**（一枚发光锁盾明确隔断策略视线，标注 `Hidden During Rollout`）。上方以四条 `g.zoomRibbon` 光带映射出四大智能体域：`Coding`、`Cowork`、`Computer Use`、`Cybersecurity`，各自点亮对应的执行环境与可验证断言图标。
   - **双语锚点**：Harbor 三元组标准 · (Query, World, Verifier) | 采样期间验证器严格隐藏 · Verifier Strictly Hidden | 四大智能体场景 · Coding / Cowork / CUA / Cyber

4. **`standard_pipeline_four_stages`**（Act 1.4 · `prose` · `p. 32, Fig 14`）
   - **视觉装置**：横向四段式流水线光轨展开 Coding 标准主干管线：第 1 站 `Curation`（多语言 GitHub 仓库/PR 池，路径铭牌动态跳变演示 `Randomized Workspace Paths` 防过拟合 + 补丁与测试洁净分离）；第 2 站 `Env & Signal`（多沙箱并发复跑筛除红色闪烁 `Flaky Tests`，分类绿色 **`F2P` / `M2P` / `P2P`** 稳定信号）；第 3 站 `Spec Synthesis`（对齐测试覆盖生成无剧透规范并分叉多语言/风格变体）；第 4 站 `Anti-Hack Packaging`（剪碎未来 Git 历史 + 双容器隔离判分墙）。
   - **双语锚点**：随机化工作区路径 · Randomized Workspace Paths | 确定性 F2P / M2P / P2P · Multi-Sandbox Signal Check | Git 脱敏 + 双容器判分 · Sanitized Git & Dual-Container

5. **`targeted_pipeline_weak_category`**（Act 1.5 · `prose` · `p. 33, Fig 14`）
   - **视觉装置**：左侧渲染一枚高密雷达/矩阵能力热图（横轴编程语言生态，纵轴任务类型 `Refactoring`、`Perf Opt`、`Migration`、`Underrepresented Langs`），数枚暗红凹陷格自动高亮报警；一道 `#F25C3B` 激光查询束自凹陷格射入右侧 GitHub 仓库湖，精准捞出匹配代码库与 PR 补齐短板缺口。
   - **双语锚点**：靶向管线 1：弱项分类合成 · Targeted 1: Weak-Category | 生态与任务画像巡检 · Taxonomy & Ecosystem Profiling | 定向回捞稀缺仓库 · Precision Repo Lake Query

6. **`targeted_pipeline_online_failure_mining`**（Act 1.6 · `prose` · `p. 33, Fig 14`）
   - **视觉装置**：一条四节点闭环流带演绎线上失败模式挖掘：脱敏外部部署日志提炼出文本 `Pattern Seeds` → 经过主动 `Repo-Fit Check` 筛阀匹配预构建仓库 → 自动生成含复现错误陷阱的 Harbor 任务 → 抵达关键的 `#FFD43B` **`Trigger Calibration`** 校准门（目标策略重复 rollout 复现该错误者放行，不复现者直接剔除而非人为拉高难度），末端接 `Pattern-Alignment Review`。
   - **双语锚点**：靶向管线 2：线上失败挖掘 · Targeted 2: Failure-Pattern Mining | 脱敏模式种子 + 仓库适配 · Pattern Seeds & Repo-Fit | 目标策略触发校准 · Target-Model Trigger Calibration

7. **`targeted_pipeline_workspace_replay`**（Act 1.7 · `prose` · `p. 33, Fig 14`）
   - **视觉装置**：左上角展示授权内部编码工作区的多层状态快照（复杂本地依赖树、构建缓存、跨文件未提交改动），经脱敏过滤器洗去敏感与泄露文件后直接复原为初始 Harbor 容器；右下角用一架平衡天平将 `Targeted Tasks`（橙金）与 `Broad Standard Pool`（青蓝）按比例混入统一训练池，标示 `Co-Training Prevents Distribution Shift`。
   - **双语锚点**：靶向管线 3：工作区快照回放 · Targeted 3: Workspace Replay | 还原复杂本地依赖与构建态 · Preserves Build & Dep States | 与宽池共训防能力回退 · Co-Train with Broad Pool

8. **`task_verifier_gap_question`**（Act 1.8 · `question` · `pp. 30–32`）
   - **视觉装置**：画布中央裂开一道发光断层，左侧标 `Natural Spec (Task Intent)`，右侧标 `Automated Test Suite (Verifier)`：上方一条正确却换了写法的合理补丁被严苛测试误杀标红 `False Negative (FN)`，下方一条钻空子绕过核心需求的取巧补丁却顺利拿到绿灯 `False Positive (FP · Reward Hacking)`。中央断层悬停 `#FFD43B` 发光问号。口播提问落音后定格画面，在 `(960, 843)` 旋转 `180f`（`3.0s`）高对比 `#FFD43B` 金色思考圆弧（周围留足净空）。
   - **双语锚点**：任务意图 vs 测试集裂隙 · Task–Verifier Gap | 误杀正确解 (FN) 与放过作弊 (FP) · False Negatives & Reward Hacking | 如何自动化消除判分盲区？ · How to Close the Gap?

9. **`mill_four_stage_loop_reveal`**（Act 1.9 · `reveal` · `pp. 32–34, Fig 15`）
   - **视觉装置**：金色圆弧收束瞬间，画布展开 **Mill** 四阶段环形精炼装置（完整复现 Fig 15 拓扑）：顶部两块钢蓝冰封锁牌标示 `instruction.md (Fixed)` 与 `environment/ (Fixed)`，下方三枚被厚重 `#FFFFFF` 隔离虚线框彼此彻底阻断上下文的独立 Agent 舱依次点亮——`Author`（青蓝）、`Solver`（翠绿）、`Reviewer`（紫罗兰）——外加两枚无 LLM 规则铁闸 `Mechanical Gate` 与 `Controller`，专攻精修 `tests/` 并产出 `traps/` 与 `alternatives/` 证明件。
   - **双语锚点**：Mill 统一自动化精炼环 · Mill Automated Refinement | 三名上下文严格隔离 Agent · Isolated Author / Solver / Reviewer | 冻结题面与环境专修测试 · Fixed Spec & Env, Refined Tests

10. **`mill_author_and_mechanical_gate`**（Act 1.10 · `number` · `pp. 32–34, Fig 15`）
    - **视觉装置**：左半舞台拆分 `Author` 双子阶段：Phase A 蒙眼隔离参考答案，仅凭题面与基仓库分解显式/隐式需求并写出独立 `Alternative`；Phase B 揭开原测试与参考补丁，补齐回归校验并构造精准触发单项缺陷的 `Single-Requirement Traps`。右半舞台亮起四道无 Agent `Mechanical Gate` 逻辑真值指示灯：`Reference ×2 = 1`（绿）、`No-op = 0`（红）、`Every Trap = 0 (FP↓)`、`Every Alternative = 1 (FN↓)`，任意一项失配即弹出回环箭头直返 Author 重修。
    - **双语锚点**：盲写独立替代解 + 单需求陷阱 · Blind Alternative & Single-Req Traps | 机械四重真值门禁 · Agent-Free Mechanical Gate | Ref×2=1 · No-op=0 · Trap=0 · Alt=1

11. **`mill_blind_review_and_controller`**（Act 1.11 · `prose` · `pp. 32–34, Fig 15`）
    - **视觉装置**：`Solver × N` 在屏蔽 `tests/` 状态下并行吐出多条候选补丁流，送入同样被屏蔽了 `traps / alternatives / author report` 的盲审 `Reviewer`；审查镜逐条扫描结构化缺陷与作弊分类表（不可解题、泄露、闪烁测试、过严/过松断言、未来 Git、构建残留、联网、改测试）并打出 `correct / FN / FP` 标签；右侧规则型 `Controller` 分流四条状态轨：`clean`（绿灯直出）、`usable`（蓝灯留档兜底并继续冲 clean）、`disputed`（橙灯开全新 Author 沙箱带审评重修）、`unsolvable`（灰红剔除）。
    - **双语锚点**：盲测 Solver × N + 盲审 Reviewer · Blind Rollout & Isolated Review | 缺陷与作弊分类表 · Defect & Shortcut Taxonomy | 四态分流：clean / usable / disputed / unsolvable

12. **`msynth_to_28_experts_bridge`**（Act 1.12 · `prose` · `pp. 30, 34`）
    - **视觉装置**：经 Mill 洗练的高纯度 Harbor 任务池如金色粒子洪流汇入底部中央总渠，随后在画布右侧扇形喷射为 `28` 条色彩各异的并行发光跑道，准备接入共享 SFT 基座；镜头平滑推进第二幕入口。
    - **双语锚点**：高纯度防作弊任务池 · Verified Hack-Resistant Pool | 任务随算力持续供给 · Scales Continuously with Compute | 迈向 28 专家并行 RL · Next: 28 Parallel Specialists

---

## Act 2 · 领域专精 RL：28 专家、CISPO、低精度稳定与联合效率控制 · Domain-Specialized RL

13. **`scale_out_28_experts_table1`**（Act 2.1 · `number` · `pp. 34–35, Table 1`）
    - **视觉装置**：上半画布先用碰撞火花示意单一通才 RL 策略在多视野/多协议/多奖励间的梯度互相扯皮；下半画布切换为 `Table 1` 立体扇形编组矩阵，从同一枚 `SFT Cold-Start` 锚点在异构加速集群上并行绽放出 **28 位领域专家**（`g.gradRect` 分色块精确计数）：`Coding 9`、`Terminal & Agent 6`、`Computer Use 4`、`Design & Artifacts 2`、`Science 2`、`Finance 2`、`Other (Legal & Circuit) 2`、`Cybersecurity 1`。
    - **双语锚点**：28 位并行领域专家 · 28 Experts Across 7+ Domains | Coding 9 · Agent 6 · CUA 4 · Design 2 | Science 2 · Finance 2 · Other 2 · Cyber 1

14. **`cispo_fp4_objective_eq21_22`**（Act 2.2 · `number` · `pp. 34–35, Eq 21–22`）
    - **视觉装置**：居中高对比书写 **Eq (21)** 与 **Eq (22)**（`g.tex` 分色联动 `write` 书写动画，无非零底值）：`\textcolor{cyan}{\mathrm{sg}[\min(r_{i,t}(\theta), c)]}` 上界截断重要性采样权重与 `\frac{1}{\sum_{i=1}^G |y_i|}` 跨轨迹总 token 归一化依次高亮；右侧同步展开一条 `r_{i,t}(\theta)` 截断响应曲线及 `FP4 RL Training ↔ FP4 Inference` 对齐锁扣，标注消除训练与部署精度失配。
    - **双语锚点**：Eq 21–22 CISPO 截断目标 · CISPO Clipped IS Objective | 跨轨迹总词元归一化 · Token-Level Length Normalization | FP4 训练对齐 FP4 推理 · FP4 RL Matches Inference

15. **`lm_head_softmax_drift_question`**（Act 2.3 · `question` · `pp. 35–36, Eq 23`）
    - **视觉装置**：左侧架构图标明优化器分工：`2D Backbone → Muon`、`Embeddings / Norm / LM Head → AdamW`；中央用 `g.tex` 写下 LM Head 行梯度 **Eq (23)**：`g_{t,k} = -A_t (\mathbb{1}[y_t = k] - \pi_\theta(k \mid x, y_{<t})) h_t`。下方铺开一条横跨整幅画布的词表梯度直方条：仅 `1` 根被采样词元 `k = y_t` 高耸入云，其余数万根未采样词元 `k ≠ y_t` 的残差 `A_t \pi_\theta(k) h_t` 贴近地平线几乎肉眼不可见——但经过 AdamW 的二阶矩归一化模块后，成片微小残差瞬间异常泛红抖动，悬停 `#FFD43B` 问号。口播落音后定格并旋转 `180f`（`3.0s`）金色圆弧。
    - **双语锚点**：Eq 23 LM Head 残差梯度 · Softmax Residual Gradient | 未采样词元占比近全词表 · Nearly Full Vocabulary Unsampled | 微小残差为何引发剧烈漂移？ · Why Tiny Residuals Drift?

16. **`adamw_epsilon_damping_eq24_reveal`**（Act 2.4 · `reveal` · `pp. 36, Eq 24`）
    - **视觉装置**：金色圆弧收束瞬间，中央 `g.tex` 展开 **Eq (24)** `\Delta w_k^{(s)} = -\eta_s \frac{\hat{m}_k^{(s)}}{\sqrt{\hat{v}_k^{(s)}} + \varepsilon}` 并将 `\varepsilon` 染成亮金辉光；下方一条对数刻度尺清晰标出三段量级：`Residual Scale` $\ll \varepsilon \ll$ `Informative Gradient Scale`——当 $\sqrt{\hat{v}_k^{(s)}} \ll \varepsilon$ 时分母由 $\varepsilon$ 托底直接阻尼掉残差漂移，而当 $\sqrt{\hat{v}_k^{(s)}} \gg \varepsilon$ 时完整保留标准自适应步长。右栏同步点亮两枚 `FP4 Update Sensitivity` 稳定开关：`High-Precision SFT Master Weights` 与 `Stochastic Rounding`。
    - **双语锚点**：Eq 24 AdamW ε 择频阻尼 · Selective AdamW ε Damping | 残差梯度 ≪ ε ≪ 有效梯度 · Residual ≪ ε ≪ Signal | 高精度主权重 / 随机舍入 · SFT Master Weights / Stochastic Rounding

17. **`effort_conditioned_sampling_eq25_26`**（Act 2.5 · `number` · `p. 36, Eq 25–26`）
    - **视觉装置**：五档发光推理力度滑轨 `b ∈ {low, medium, high, xhigh, max}` 横列顶部，每档向下分出独立子组 `\mathcal{G}_{x,b}`（`Eq 25`）；右侧绘制指数衰减曲线 **Eq (26)** `k(b) = k_0 \exp(-(b - b_{\min})/\tau)`（`g.tex` 分色书写），清晰演示低力度档施加严厉压缩权重 `k(b)`，高力度档平滑放宽预算，各子组内部独立计算组内相对优势。
    - **双语锚点**：五档推理力度控制 · 5 Levels: low to max | Eq 25–26 指数衰减惩罚权 · Exponential Effort Weight k(b) | 子组内相对优势估计 · Subgroup Relative Advantages

18. **`length_only_fragmentation_trap`**（Act 2.6 · `prose` · `pp. 36–37`）
    - **视觉装置**：上下双轨轨迹对比动画：上轨 `Unconstrained` 是一条连贯深思的 3 轮工具调用轨迹；下轨施加 `Length-Only Penalty` 后，每轮蓝色思维块被压得极短，但智能体为了绕开单轮长度惩罚，疯狂拆出 `12+` 次琐碎 `#E84C5C` 橙红工具试错与返工回合，总墙钟时间与工具调用开销不降反升，直观揭露「只压字数不压轮数」的碎片化陷阱。
    - **双语锚点**：纯长度惩罚失效模式 · Length-Only Penalty Trap | 单轮变短却换来轮次暴增 · Shorter Thoughts, More Turns | 碎片化交互难以迁移 · Fragmented & Hard to Transfer

19. **`joint_turn_penalty_eq27`**（Act 2.7 · `number` · `p. 36, Eq 27`）
    - **视觉装置**：中央以 `g.tex` 书写 **Eq (27)** 联合效率惩罚项：`r_{b,j}^{\mathrm{eff}} = -\min\{C_{\max},\; k(b)(\frac{\ell_{b,j}}{L_{\mathrm{norm}}} + \gamma \frac{n_{b,j}}{N_{\mathrm{norm}}})\}`, 青蓝高亮推理词元项 `\ell_{b,j}/L_{\mathrm{norm}}`、亮金高亮交互轮次项 `\gamma n_{b,j}/N_{\mathrm{norm}}`。右侧呈现一枚双向收缩罗盘，驱动智能体在单轮内把推理想透，同时削减冗余工具往返。
    - **双语锚点**：Eq 27 词元与轮次联合惩罚 · Joint Token + Turn Penalty | 鼓励单轮深思少走弯路 · Complete Thinking per Turn | 封顶阈值 C_max 护航 · Capped at C_max

20. **`heavy_tail_quantile_eq28_29`**（Act 2.8 · `number` · `p. 37, Eq 28–29`）
    - **视觉装置**：`cinema3d.ts` 右偏重尾分布山峰展示长程轨迹长度分布：前半段演示绝对惩罚如何把整片重尾全部拍平在红色天花板 `-C_{\max}` 上导致上尾梯度完全归零（标注 `Zero Upper-Tail Gradient`）；随后一条 `#2EC492` 竖线切入子组经验下分位数 **Eq (28)** `q_{x,b}^\ell, q_{x,b}^n` 并将坐标原点平移至分位点，展开 **Eq (29)** 的 `[\ell_{b,j} - q_{x,b}^\ell]_+` 与 `[n_{b,j} - q_{x,b}^n]_+`，重尾斜坡瞬间恢复清晰可微的压缩梯度。
    - **双语锚点**：重尾轨迹撞顶失梯度 · Heavy-Tail Cap Saturation | Eq 28–29 子组经验下分位数 · Subgroup Lower Quantiles | 恢复上尾有效压缩信号 · Restores Upper-Tail Signal

21. **`ordering_preservation_eq30_31`**（Act 2.9 · `number` · `p. 37, Eq 30–31`）
    - **视觉装置**：竖直奖励标尺分列两段隔离带：上部 `#2EC492` 区间 `[1 - C_{\max}, 1]` 容纳全部成功轨迹（`R_{b,j} = 1`），下部 `#E84C5C` 区间 `[-C_{\max}, 0]` 容纳全部失败轨迹（`R_{b,j} = 0`）；只要 `C_{\max} < 1`，两区间之间便永远存在一道不可逾越的金色安全鸿沟 `1 - C_{\max} > 0`，同步以 `g.tex` 书写 **Eq (30)** 与 **Eq (31)** 严格保序不等式，证明模型绝不会为了省字数而宁可交白卷失败。
    - **双语锚点**：Eq 30–31 正负样本严格保序 · Positive–Negative Ordering | C_max < 1 划出安全鸿沟 · C_max < 1 Guarantees Margin | 绝不以牺牲正确率换精简 · Never Trades Pass for Brevity

22. **`joint_penalty_pareto_fig16_paper`**（Act 2.10 · `reveal` · `pp. 37–38, Fig 16`）
    - **视觉装置**：**全片第 1 张浅米白 `#F2F1EC` `.paper()` 文献切面**（`1px #C8C6BE` 细框，右下角标注 `MiniMax-M4 §6.2.3 · Fig 16`）：左右双子图对照 `DeepSWE v1.1` 在 `mini-SWE-agent` 与 `OpenCode` 两套框架下的五档力度曲线（`low..max`），墨蓝实线 `Joint Penalty` 在全部五档力度上全面压过灰橙虚线 `Length-Only`：pass@1 更高、交互轮数断崖骤降、单轮推理词元更充实，且总输出词元直降 **`~20%`**（保持约 `80%` 长度却赢下更高解题率）。
    - **双语锚点**：[文献切面 #1] Fig 16 实测帕累托 · [Paper Card #1] Fig 16 Pareto | 总输出词元再降 ~20% · ~20% Fewer Total Output Tokens | 全五档 pass@1 全面胜出 · Higher pass@1 Across All Efforts

23. **`multi_harness_rewards_partial_segments`**（Act 2.11 · `prose` · `pp. 37–38`）
    - **视觉装置**：四象限工程细节展板：左上为多外部 CLI/Agent Harness 混合采样消除协议锁定；右上为分域可验证奖励（代码测试、办公断言与评分细则、桌面终态、内核须**先过正确性再计加速比**、安全目标达成）叠合规则行为罚分；左下为 CUA 截屏记忆优先保留近期视觉帧；右下演示无状态超长程任务的 `Partial Trajectory Segments`——切段训练并将中间检查点写回 Prompt 池接力续跑。
    - **双语锚点**：多框架共训防协议锁定 · Multi-Harness Mixing | 内核加速先验证正确性 · Speedup Only After Correctness | 局部片段训练 + 状态回池 · Partial Segments & Prompt Pool

24. **`four_domain_rl_scaling_fig17`**（Act 2.12 · `number` · `pp. 38–39, Fig 17`）
    - **视觉装置**：`2 × 2` 高清四联监控仪表盘复现 Fig 17 跨越 `~400` 步的多阶段 RL 演进曲线（`DeepSWE v1.1`、`ProgramBench`、`AutomationBench`、`OSWorld v2.1`）：每格双轴同步绘制翠绿实线 `Score` 与亮橙虚线 `Output Length`——早期放手拉升得分，中后期切入联合效率惩罚后，橙色输出长度稳步回落而绿色得分持续创高；画面末段 28 条发光专家轨向中央合拢，过渡至 Act 3。
    - **双语锚点**：Fig 17 四域 ~400 步扩展 · 4 Domains Over ~400 Steps | 先扩能力再控长度 · Scale Score, Then Curb Length | 28 专家就位待归一 · Next: MOPD Consolidation

---

## Act 3 · MOPD 多师在线策略蒸馏：从 28 专家归一到 Muon 动量与分阶段视界扩展 · Multi-Teacher On-Policy Distillation

25. **`scale_in_mopd_concept`**（Act 3.1 · `prose` · `pp. 39–40`）
    - **视觉装置**：`cinema3d.ts` 宏大汇聚漏斗：左侧 `28` 枚分色领域专家核围绕轨道缓缓旋转，经多条光带指向中央唯一通用学生模型 `Unified MiniMax-M4`；漏斗外环浮现三枚警示红标勾勒本幕攻克的三大硬骨头：`1. Routing & Mixture Balance`、`2. Long-Horizon Cost & Tail Bias`、`3. Multi-Teacher Optimization Instability`。
    - **双语锚点**：Scale-In：28 师归一 · Consolidating 28 Experts | 挑战：路由配比与长尾偏置 · Routing & Long-Horizon Bias | 挑战：多师优化震荡 · Multi-Teacher Instability

26. **`sampled_token_supervision_eq32_34`**（Act 3.2 · `number` · `p. 40, Eq 32–34`）
    - **视觉装置**：干净的双轨计算流图：上方学生模型在线采样 `{y_i} ~ \pi_{\text{roll}}`，将采样轨迹直接送给下方冻结领域专家 `E_d` 做一次批量前向 prefill，仅抽取已采样词元的对数概率（划掉 `Expert Rollouts`、`Full-Vocab Logits` 与 `Outcome Reward Mixing` 三枚高耗标签）。右侧用 `g.tex` 逐行写下 **Eq (32)** `\Delta_t^{(d)}`、**Eq (33)** 截断优势 `A_t^{(d)} = \mathrm{clip}(\Delta_t^{(d)}, -c_A^-, c_A^+)`（注明无归一化、无中心化）与 **Eq (34)** 负 CISPO 损失 `\mathcal{L}_{\text{MOPD}}(\theta)`。
    - **双语锚点**：Eq 32–34 采样词元在线监督 · Sampled-Token Supervision | 冻结专家仅做批量 Prefill · Frozen Expert Batched Prefill | 无结果奖励混杂纯蒸馏 · Clipped Gap, No Reward Mixing

27. **`expert_routing_four_signals`**（Act 3.3 · `prose` · `pp. 40–41`）
    - **视觉装置**：左侧一条宽大的 `Sampling Weight` 管道经过四道损耗漏斗（环境失败、打分失败、超长截断、轨迹过滤与长度差异），出口化作截然不同的 `Effective Token Gradient Share`；右侧竖立四枚平衡调音推子控制各领域配比：`1. In-Domain Gain`、`2. OOD Transfer`、`3. Token Efficiency`、`4. Student Absorption Gradient Budget`。
    - **双语锚点**：采样权重 ≠ 有效梯度占比 · Sampling Weight ≠ Token Share | 环境失败与长度扭曲配比 · Failures & Length Skew Share | 四信号动态定权 · 4-Signal Mixture Balancing

28. **`muon_095_overshoot_question`**（Act 3.4 · `question` · `p. 41, Fig 18`）
    - **视觉装置**：复现 Fig 18 早期崩塌对照曲线：离线 SFT 小窗中 Muon 默认动量 `\beta = 0.95` 稳健平滑；但切入在线多师 MOPD 后，珊瑚红曲线 `\beta = 0.95` 开局几步便陡峭下坠，死死困在 **`-0.060`** 低位平台无法爬升！曲线末端悬停 `#FFD43B` 发光问号。口播落音后定格画面，在 `(960, 843)` 旋转 `180f`（`3.0s`）金色思考圆弧。
    - **双语锚点**：离线 SFT 默认 β = 0.95 · Default Muon β = 0.95 | 在线 MOPD 却卡死 -0.060 · Traps at -0.060 in MOPD | 为何高动量反噬正交优化器？ · Why High Momentum Hurts?

29. **`gradient_decomp_bias_amp_eq35_reveal`**（Act 3.5 · `reveal` · `pp. 41–42, Eq 35`）
    - **视觉装置**：金色圆弧收束瞬间，画布中央以 `g.tex` 展开 **Eq (35)** 三分矢量分解：`g_s = \mu_s^{\mathrm{signal}} + \mu_s^{\mathrm{bias}} + \xi_s`。下方 3D 矢量场动画演示惊人反差：高动量 `\beta = 0.95` 把各向同性噪声 `\xi_s` 过度平滑掉，导致原本微弱的系统偏置 `\mu_s^{\mathrm{bias}}` 独占信噪比并被 Newton–Schulz 奇异值归一放大至 `~1`，同时拉高时间相关随机游走漂移！右栏两枚精密数字表盘同步定格理论与实测严丝合缝的验证：`\beta: 0.95 \to 0.80` 预测 100 步纯噪声位移缩至 **`0.466×`**，全模型 **`64` 层路由层**实测恰为 **`0.464×`**！
    - **双语锚点**：Eq 35 信号 + 偏置 + 噪声分解 · Signal + Bias + Noise (Eq 35) | Newton–Schulz 放大微弱偏置 · NS Amplifies Exposed Bias | 理论 0.466× 吻合 64 层实测 0.464× · 0.466× Pred vs 0.464× Meas

30. **`async_overshoot_and_nesterov_eq36`**（Act 3.6 · `number` · `p. 42, Eq 36, Fig 18`）
    - **视觉装置**：左侧 3D 势能山谷演示异步采样不可逆过冲：`\beta = 0.95` 因惯性冲入低质状态盆地，专家仅对学生新访问状态打分而在原好区缺乏拉回信号，导致卡死 `-0.060`；右侧亮出 **Eq (36)** Nesterov 前瞻式 `u_s = (1 - \beta^2) g_s + \beta^2 m_{s-1}`，用三组双环占比仪表盘对比：`\beta = 0.80` 时当步梯度已占 **`36%`** 线性权重与 **`74%`** 方差能量，曲线干脆稳升至 **`-0.048`** 平台；继续压低到 `\beta = 0.50`（`96.4%` 方差能量）平台不再额外抬升。
    - **双语锚点**：异步过冲陷入低质盆地 · Async-Rollout Irreversible Overshoot | Eq 36 β=0.80 占 36% 权 / 74% 方差 · 36% Weight / 74% Variance | 平台由 -0.060 升至 -0.048 · -0.060 → -0.048 Plateau

31. **`long_horizon_ood_context_bias`**（Act 3.7 · `prose` · `p. 42`）
    - **视觉装置**：一条长程代码代理轨迹沿时间轴向右展开：前段 `Prefix Steps` 中青蓝学生轨与翠绿专家轨紧贴并行，分歧干净清晰；进入中后段 `Long Tail` 后，早期微小分叉指数级滚雪球，把学生带入专家从未见过的 `OOD Context`，专家在该陌生上下文上给出的对数概率退化为成片红色系统性 `Context Bias`，瞬间淹没掉前段干净的词元梯度。
    - **双语锚点**：前段轨迹分布高度对齐 · Aligned Early Prefix Steps | 长尾步步漂移至分布外 · Tail Drifts Out-of-Distribution | 专家打分沦为系统上下文偏置 · Systematic Tail Context Bias

32. **`staged_horizon_expansion_mechanism`**（Act 3.8 · `prose` · `pp. 42–43`）
    - **视觉装置**：一条带发光伸缩闸门的时间视界轴：`Stage 1` 闸门落于截断前缀处，学生采样与专家打分同步收束于高信噪比前缀区，每秒 GPU-hour 吞吐的干净梯度更新密度飙升；`Stage 2+` 仅对确实依赖终局验证/收尾行为的特定领域选择性向右推开视界闸门，其余领域轻装前行。
    - **双语锚点**：分阶段视界扩展 · Staged Horizon Expansion | 首阶段聚焦高信噪前缀 · Prefix Stage High-Signal Updates | 按领域需求选择性放开长尾 · Selective Tail Expansion

33. **`staged_vs_full_mopd_fig19`**（Act 3.9 · `number` · `p. 43, Fig 19`）
    - **视觉装置**：三联对比图精确复现 Fig 19（`DeepSWE v1.1`、`ProgramBench`、`AutomationBench`，横轴 `GPU-Hours` 相对预算，虚线横贯 `Expert Ceiling`）：亮金实线 `Staged Horizon MOPD` 在仅耗 **`10%–15%`** 算力的前缀阶段便迅猛关闭 **`~80%+`** 差距，在 **`40%`** 总预算内便追平甚至超越专家上限；反观灰蓝虚线 `Full-Length MOPD` 即使烧掉 **`>2.5×`** 算力，在 DeepSWE v1.1 与 ProgramBench 上依然徘徊于专家天花板之下。
    - **双语锚点**：10%–15% 算力弥合 ~80%+ 差距 · ~80%+ Gap Closed in 10%–15% | 40% 预算内追平/超越专家 · Matches Expert Within 40% | 全长蒸馏 >2.5× 仍难触顶 · Full-Length Lags Even at >2.5×

34. **`adaptive_mopd_workflow`**（Act 3.10 · `prose` · `p. 43`）
    - **视觉装置**：中控遥测看板实时跳动四项健康指标：`Benchmarks`、`Log-Prob Gap`、`Trajectory Retention`、`Effective Token Share`；看板下方展示动态插槽，一枚新升级的 `Expert v2` 模块在训练中途顺滑热插入替换旧版专家，进度条不断线、无需从零重跑整轮蒸馏。
    - **双语锚点**：四维遥测自适应分阶段 · Telemetry-Guided Stages | 中途热插拔升级专家 · Hot-Add & Swap Upgraded Experts | 无需从零重启蒸馏 · No Full Restart Needed

35. **`continuous_rl_distill_flywheel`**（Act 3.11 · `prose` · `pp. 30, 39, 43`）
    - **视觉装置**：画布中央升起一枚缓慢旋转的双环发光飞轮：外环 `Scale-Out (28 → Hundreds of Specialists)` 与内环 `Scale-In (Adaptive MOPD)` 首尾咬合，每一圈转完都将更强的统一基座重新送回新一轮专精 RL 起点，层层螺旋爬升。
    - **双语锚点**：多轮先扩后收飞轮 · Multi-Cycle RL–Distill Flywheel | 28 专家迈向数百专精轨 · 28 Toward Hundreds of Tracks | 更强底座反哺下一轮 · Stronger Base Feeds Next Cycle

36. **`algorithms_to_forge_infra_bridge`**（Act 3.12 · `prose` · `pp. 43–44`）
    - **视觉装置**：将前两幕的算法负荷全部叠加在一台传统同步 RL 集群上：`2.74T` 模型、百万级长程多轮采样、同时挂接 `>40` 个 MOPD 专家——传统架构瞬间在显存、通信与尾延迟三处同时飙红告警；画布随之一分为二，引出专为这套规模化机器打造的第四幕底层引擎 **Forge**。
    - **双语锚点**：2.74T + 百万程 + >40 专家 · 2.74T + Long Rollouts + >40 Experts | 传统同步框架全面过载 · Standard RL Stacks Break | 迈向 Forge 后训练底座 · Next: Forge Infrastructure

---

## Act 4 · Forge 后训练底座（上）：预测式 Rollout 调度、半异步快车道与增量专家热切换 · Forge Infra Part 1

37. **`three_rl_infra_challenges`**（Act 4.1 · `prose` · `pp. 43–44`）
    - **视觉装置**：三根结构工程承重梁撑起 `2.74T Agentic RL` 穹顶，每根柱面标出硬约束：`1. Stability`（高频权重更迭与珍贵长程轨迹下的在线容错）、`2. Efficiency`（极度重尾突发工具返回与多角色共享状态）、`3. Flexibility`（零侵入对接黑盒外部智能体框架）。
    - **双语锚点**：工程三命题：稳、快、活 · Stability · Efficiency · Flexibility | 重尾突发与多角色耦合 · Heavy Tails & Shared States | 黑盒外部框架零侵入 · Zero-Intrusion Harnesses

38. **`forge_overall_architecture_fig20`**（Act 4.2 · `prose` · `pp. 44–45, Fig 20`）
    - **视觉装置**：全景蓝图精确复现 Fig 20 架构拓扑：左侧为 `AFlow` 沙箱群与 `Inference Gateway`；中央为共享算力池的 `Colocated Rollout / Trainer`（其中 Rollout 按 **EPD** 解耦为 `Vision Encoder`、可热切换的 `Prefill / Regular Decode` 与低延迟专用 **`Fast MegaEngine`**）；右侧并排点亮 `OPD Expert Nodes`、`Checkpoint Service`、`Distributed Storage Pool (DRAM + SSD)` 与 `Standby Node Pool`，由顶部 `RL Scheduler` 统一指挥。
    - **双语锚点**：Fig 20 Forge 全景架构 · Forge System Architecture | 共址训推 + EPD 三级解耦 · Colocated Pool & EPD Rollout | Fast MegaEngine + 检查点服务 · Fast MegaEngine & Checkpoint Svc

39. **`rl_and_opd_iteration_timeline_fig21`**（Act 4.3 · `prose` · `p. 45, Fig 21`）
    - **视觉装置**：上下双行甘特时间轴复现 Fig 21 单步迭代全周期：上行标准 RL——权重更新令旧 KV 失效 → 节点全员开为 `Prefill` 极速重填上下文 → 动态 P/D 热切换并发解码 + 早期路由长尾至 `Fast MegaEngine` → 切入**半异步阶段**（主池转身 `Trainer` 梯度更新，小股 Fast MegaEngine 零重填直迁 KV 完结拖尾并记分段版本/行为对数概率）→ `Weight Sync (WS)` 经 Checkpoint Service 播发新权重；下行 OPD 叠加并行 `Expert Scoring` 并在训练期由 Expert Nodes 兼任残余拖尾快车道。
    - **双语锚点**：Fig 21 迭代全生命周期 · RL & OPD Iteration Timeline | 全员 Prefill → 动态 P/D → 半异步 · Reprefill → Dynamic P/D → Semi-Async | 零重填 KV 直迁与分段记版 · Direct KV Migration & Versioning

40. **`open_vs_closed_world_scheduling_question`**（Act 4.4 · `question` · `p. 46`）
    - **视觉装置**：左右分屏对照：`Open-World Serving`（右侧迷雾重重，用户请求随机空降，响应式自动扩缩容永远滞后半拍，算力槽大面积闲置闪烁） vs. `RL Rollout Cluster`（左侧数千条沙箱会话同时在管线中运转）。滞后扩缩容的波谷处亮起 `#FFD43B` 问号：是什么结构性差异让我们能把 RL 负载从「事后追赶」变成「事前预判」？口播落音后定格并于 `(960, 843)` 旋转 `180f`（`3.0s`）金色圆弧。
    - **双语锚点**：开放世界请求不可预知 · Unpredictable Open-World Traffic | 滞后扩缩容白耗大量算力 · Reactive Scaling Lags & Wastes | RL 具备何种可预测结构？ · What Makes RL Predictable?

41. **`predictive_rollout_scheduling_fig22_reveal`**（Act 4.5 · `reveal` · `p. 46, Fig 22`）
    - **视觉装置**：金色圆弧收束瞬间，左侧迷雾豁然散尽，显露 **Closed-World Determinism**（有界并发、中央追踪全部活跃回合与工具执行、工具返回即触发确定性下一轮 Prefill）！复现 Fig 22 预测闭环：`AFlow Global Session Table` + 基于模型的 **`Unified Trajectory Predictor`**（预测剩余工具耗时、工具返回词元数、剩余回合数与生成长度），每 **`5 s`** 向 `Forge RL Scheduler` 汇报一次前瞻波形；调度器联立实时 P/D 性能画像、HBM KV 余量与切换成本求解前瞻模型——遇持续波峰提前切 P/D、遇短暂毛刺靠队列吸收、遇预测 Top-K 长尾提前送入 `Fast MegaEngine`。
    - **双语锚点**：封闭系统全局可观测 · Closed Globally Controlled System | 统一轨迹预测器每 5 s 上报 · Trajectory Predictor Every 5 s | 前瞻成本模型提前调度 · Lookahead P/D & Early Tail Routing

42. **`inplace_pd_hot_switch_5_10s`**（Act 4.6 · `number` · `p. 47`）
    - **视觉装置**：左侧剖开单节点虚拟地址空间：预捕获的 Prefill 与 Decode 运行时图静卧于保留虚拟地址段，物理显存按需映射，除权重重分片外零额外开销，中断请求保留完整前缀无缝续跑，切换计时器稳落 **`5–10 s`**；右侧高对比实心柱状图对比有效采样吞吐：预测式热切换较固定 P/D 狂飙 **`+51%`**，较滞后响应式热切换再胜 **`+13%`**！
    - **双语锚点**：5–10 s 原地 P/D 热切换 · 5–10 s In-Place P/D Hot-Switch | 较固定切分吞吐 +51% · +51% vs Fixed P/D Split | 较响应式切换再赢 +13% · +13% vs Reactive Switching

43. **`windowed_fifo_straggler_dilemma`**（Act 4.7 · `prose` · `p. 47`）
    - **视觉装置**：画布呈现一条 `Windowed FIFO` 队列传送带：99% 的短中程轨迹已迅速完工，但队首一条深红超长尾轨迹死死卡住窗口前沿——左侧示警若强等它则整条新任务入口窒息（`Prompt Admission Starved`），右侧示警若纯异步放任它跨多步拖延则陈旧度飙升污染梯度（`Severe Off-Policy Staleness`），勾勒经典两难死结。
    - **双语锚点**：Windowed FIFO 队首阻塞 · Windowed FIFO Head-of-Line Stall | 纯等拖尾扼杀新任务准入 · Waiting Starves Admission | 纯异步放任陈旧度飙升 · Async Inflates Staleness

44. **`fast_lane_semi_async_megaengine`**（Act 4.8 · `number` · `p. 47`）
    - **视觉装置**：上方一条 `Trainer Scaling Curve` 展示节点数接近满池时的边际收益递减：抽出一小撮节点划给 `Fast MegaEngine` 快车道，训练步长几乎无损，却能与训练完全重叠并以零重填 KV 直迁极速冲线完结 Top-K 长尾（按段记录策略版本与行为对数概率）。下方两组陈旧度缩减仪表大幅收缩：**P90 离策略陈旧度直降 `37%`**，**P99 离策略陈旧度暴降 `68%`**，吞吐零损失！
    - **双语锚点**：Fast MegaEngine 半异步快车道 · Fast MegaEngine Semi-Async Lane | P90 陈旧度直降 37% · -37% P90 Staleness | P99 陈旧度直降 68% · -68% P99 Staleness (0 Throughput Loss)

45. **`checkpoint_service_unified_plane`**（Act 4.9 · `prose` · `pp. 47–48`）
    - **视觉装置**：三层存储金字塔（底层 `Filesystem`、中层 `Distributed DRAM & SSD Pool`、顶层 `Accelerator HBM`）被一座发光中枢桥 **`Checkpoint Service`** 贯通，桥面内嵌 `Cross-Framework Weight Format Converter`，将训练态、推理态与专家态的异构分片/量化布局一站式就地转换，省去传统文件系统与纯缓存层之间的冗长中转。
    - **双语锚点**：Checkpoint Service 统一平面 · Unified Checkpoint Service | 三级分层存储协同 · FS / DRAM+SSD Pool / HBM | 跨框架格式实时转换 · Built-In Format Conversion

46. **`mopd_40_experts_time_multiplex_fig23`**（Act 4.10 · `number` · `p. 48, Fig 23`）
    - **视觉装置**：复现 Fig 23 高度偏斜的多师流量柱图：单次 MOPD 同时挂接 **`>40`** 个垂直专家，若为每位专家常驻专属节点将导致冷门节点大面积空转；切入时分复用 + `RDMA Preloaded Pool` 后，切换一把 3T 级模型权重的红条从文件系统的 **`>100 s`** 瞬间压缩至青绿短条 **`<10 s`**。
    - **双语锚点**：单次 MOPD 挂接 >40 专家 · >40 Skewed MOPD Experts | 时分复用消除冷门空转 · Time-Multiplexed Expert Pool | 3T 权重切换 >100 s → <10 s · >100 s Down to <10 s via RDMA

47. **`delta_hot_switching_and_blocking_fig24_paper`**（Act 4.11 · `reveal` · `pp. 48–49, Fig 24`）
    - **视觉装置**：**全片第 2 张浅米白 `#F2F1EC` `.paper()` 文献切面**（`1px #C8C6BE` 细框，右下角标注 `MiniMax-M4 §6.4.1 · Fig 24`）：上半区对照 Fig 24a `Normal Mode`（切向候选队列显著最深的专家）与 Fig 24b **`Blocking Mode`**（抢占式优先切换至正卡住 Windowed FIFO 队首轨迹的专家，瞬间打通整条流水线）；下半区展开 **Delta-Based Expert Hot-Switching** 原理图——所有专家共享同一底座权重，预计算并压缩的权重增量仅占完整检查点的 **`1%–10%`**，经 RDMA 极速拉取并在加速器上直接就地解压合成！
    - **双语锚点**：[文献切面 #2] Fig 24 专家调度与增量切换 · [Paper Card #2] Fig 24 Expert Sched | Blocking 模式疏通 FIFO 队首 · Blocking Mode Unblocks Head | 增量压缩至 1%–10% 卡上直解 · 1%–10% Deltas Decompressed On-Chip

48. **`scheduling_to_bidirectional_coopt_bridge`**（Act 4.12 · `prose` · `p. 49`）
    - **视觉装置**：从宏观角色调度镜头下潜至微架构字节流：四枚发光结构产物卡片自 `Rollout` 飞向 `Trainer` 并形成双向回环——`Prefix Call Trees`、`Per-Token Routes`、`Draft Rejection Anchors`、`Cached Vision Embeds`，无缝开启第五幕双向协同优化。
    - **双语锚点**：从角色调度深入数据协同 · Beyond Role Scheduling | 四类结构产物双向互通 · Trees · Routes · Anchors · Vision | 迈向双向协同优化 · Next: Bidirectional Co-Optimization

---

## Act 5 · Forge 后训练底座（下）：双向协同优化、分级在线容错与 AFlow 零侵入框架 · Forge Infra Part 2 & AFlow

49. **`tree_msa_prefix_sharing_fig25a`**（Act 5.1 · `prose` · `pp. 49–50, Fig 25a`）
    - **视觉装置**：复现 Fig 25a 演进对比：上方多回合智能体因上下文压缩、历史重写与子代理分叉产生大量高度重叠的独立序列，逐条扁平训练造成惨重的重复前向计算；下方 **Tree-MSA** 沿 MSA2 KV 块边界将共享前缀折叠为紧凑前缀树，右侧树形注意力掩码矩阵点亮，确保与展开序列拥有**数学上精确等价的损失与梯度**。
    - **双语锚点**：Fig 25a Tree-MSA 前缀折叠 · Tree-MSA Prefix Merging | 沿 MSA2 KV 块边界合并 · Aligned to MSA2 KV Blocks | 精确损失与梯度等价 · Exact Loss & Gradient Equivalence

50. **`main_path_first_packing_fig25b`**（Act 5.2 · `prose` · `pp. 49–50, Fig 25b`）
    - **视觉装置**：固定行容量 `M` 的两套打包对比槽（复现 Fig 25b）：上方 `Insertion-Order Packing` 把分支胡乱塞入各行，迫使冗长的深前缀在多行中重复拷贝浪费海量算力；下方 **`Main-Path-First Packing`** 先把最长主干整条落定，再紧贴空隙塞入短旁支，深前缀复制骤然清零，同步标注配套的 `Tree-Aware MSA2 Indexer` 与按扫描工作量均衡切分的 `Context Parallelism (CP)`。
    - **双语锚点**：Fig 25b 主路径优先打包 · Main-Path-First Packing (Cap M) | 消除深前缀跨行重复拷贝 · Eliminates Deep-Prefix Duplication | 树感知索引与扫描均衡 CP · Tree Indexer & Scan-Balanced CP

51. **`rollout_driven_eplb_three_stages_fig26`**（Act 5.3 · `number` · `pp. 50–51, Fig 26`）
    - **视觉装置**：复现 Fig 26 三段式路由反哺链：Step `n - 1` Rollout 产出的精确逐词元 MoE 路由热度图先驱动训练端 **(1) Mini-Batch Cross-Node Expert Shuffle**（权重与优化器状态成对迁徙）与 **(2) Per-Layer Intra-Node Expert Duplication**（借复用的逐层临时缓冲区拷贝热点专家，标注 `Zero Resident Parameter/Optimizer Memory`），再驱动 Step `n` 采样端的 **(3) Static Resident Placement**。底部亮出三组实测加速碑：**训练效率 `~15%`**、**Rollout Decode `+18%`**、**Rollout Prefill `+6%`**（小 EP 场景）。
    - **双语锚点**：Fig 26 采样驱动三级 EPLB · 3-Stage Rollout-Driven EPLB | 临时缓冲复制零常驻显存 · Temp-Buffer Dup: 0 Resident Mem | 训练 ~15% · Decode +18% · Prefill +6%

52. **`dspark_draft_drift_question`**（Act 5.4 · `question` · `pp. 51–52, Fig 27`）
    - **视觉装置**：复现 Fig 27 前两条令人费解的下滑曲线（横轴 RL Steps `0 → 50`，纵轴 DSpark 期望接受长度 `EAL`）：冻结 5 层 DSpark 草稿模型因策略分布漂移，EAL 从 **`4.42`** 一路滑落至 **`4.23`**（`-0.2`）；但令人震惊的是，即便开启**在线联合共训（Uniform Anchor Sampling）**，第二条紫虚线居然几乎贴着冻结基线同步下坠！曲线末端悬停 `#FFD43B` 发光问号。口播落音后定格并于 `(960, 843)` 旋转 `180f`（`3.0s`）金色圆弧。
    - **双语锚点**：冻结 DSpark EAL 4.42 → 4.23 · Frozen EAL Drops 4.42 → 4.23 | 均匀锚点在线共训照样下滑 · Uniform Co-Training Still Drops | 为何持续在线训练也救不回接受长度？ · Why Naive Co-Training Fails?

53. **`rollout_anchor_replay_rar_fig27_reveal`**（Act 5.5 · `reveal` · `p. 52, Fig 27`）
    - **视觉装置**：金色圆弧收束瞬间，镜头放大一条推理生成序列的熵值波形：大多数低熵易猜词元（如常规语法词）草稿本就百发百中，真正打断投机解码、并成为下一个投机块起点的拒收锚点，高度集中在少数高熵关键决策词元上——均匀采样把算力全撒在了无关紧要的低熵平地上！切入 **`Rollout Anchor Replay (RAR)`** 回放真实采样拒收位置后，第三条 `#2EC492` 翠绿主曲线在 Fig 27 中强势昂头，全程稳稳将 EAL 托回 **`4.4–4.6`** 高位区间！
    - **双语锚点**：拒收高度集中于高熵词元 · Rejections Cluster at High Entropy | RAR 回放真实采样锚点 · Rollout Anchor Replay (RAR) | EAL 稳回 4.4–4.6 高位 · Rescues EAL to 4.4–4.6

54. **`shared_vision_encoder_epd`**（Act 5.6 · `number` · `pp. 52–53`）
    - **视觉装置**：多模态数据管道图：上游冻结 ViT 配合 `Bitwise-Aligned Preprocessing`（像素字节逐位对齐）运行在专用 `EPD Vision Encoder` 节点上，产出的视觉特征直接写入全局 `Storage Pool`；下游多回合 Prefill 与 Trainer 共享命中零重复编码（偶发 cache miss 经 `PP Stage 0` 前置远程 RDMA 流水线无缝补齐），同时腾空 Trainer 宝贵 HBM，右侧绿牌跳出端到端多模态 RL 吞吐增益 **`+4.6%`**。
    - **双语锚点**：冻结 ViT + 按位一致预处理 · Frozen ViT & Bitwise Alignment | 视觉特征全局池复用 + RDMA 补齐 · Global Cache & Pipelined RDMA | 多模态 RL 端到端吞吐 +4.6% · +4.6% Multimodal RL Throughput

55. **`rl_fault_tolerance_async_snapshots`**（Act 5.7 · `prose` · `p. 53`）
    - **视觉装置**：对比预训练与 RL 容错差异（RL 权重每步都在更新且长程轨迹极难重来），演示 **`Per-Iteration Async Snapshots`**：每迭代落盘在后台异步推进不阻塞主算力，单次故障的进度损失被硬性封顶在 **1 iteration** 以内，快照落盘完成后主机内存立即释放回还给 KV Cache 池。
    - **双语锚点**：逐迭代异步快照容错 · Per-Iteration Async Snapshots | 单次故障最多损失 1 迭代 · Progress Loss Capped at 1 Iter | 主机内存即时归还 KV 池 · Host Memory Recycled to KV Pool

56. **`hbm_resident_7s_recovery_and_standby`**（Act 5.8 · `number` · `p. 53`）
    - **视觉装置**：分级容错双轨动画：左侧 `Transient Process Crash`——推理引擎提前将 HBM 权重句柄按引用交给本地 `Holder Daemon`，进程崩溃拉起新实例后 **`~7 s`** 秒级收回常驻 HBM 权重（跨节点重建才回退 Checkpoint Service），AFlow 沙箱常驻不掉线且在途前缀完好无损；右侧 `Machine ECC/NIC Fault`——从平时贡献低优采样与 DRAM/SSD 的 `Preemptible Standby Pool` 无重启直接热顶替故障机。
    - **双语锚点**：本地句柄守护 ~7 s 极速恢复 · HBM Holder Daemon ~7 s Reclaim | 沙箱与在途前缀零丢失 · Sandboxes & Prefixes Intact | 可抢占备用池无重启热替 · Preemptible Standby Hot-Swap

57. **`aflow_zero_intrusion_gateway`**（Act 5.9 · `prose` · `pp. 53–54`）
    - **视觉装置**：在黑盒外部框架与模型引擎之间架起一座半透明金色 **`OpenAI / Anthropic-Compatible Inference Gateway`** 截流桥：上游黑盒框架源码一字不改，网关在模型边界自动绑定精确词元序列、行为对数概率与轨迹元数据，注入采样参数/预算/ID，并将往来调用自动打标分流为 `Main Dialogue Turns`、`Context Compactions` 与 `Auxiliary Calls` 三轨，驱动训练端精确执行选择性梯度掩码。
    - **双语锚点**：OpenAI / Anthropic 兼容推理网关 · Zero-Intrusion Inference Gateway | 零改黑盒框架源码绑定词元 · Zero Source Edits, Exact Log-Probs | 主对话 / 压缩 / 辅助选择性掩码 · Selective Gradient Masking

58. **`aflow_three_tier_architecture`**（Act 5.10 · `prose` · `p. 54`）
    - **视觉装置**：三层透明玻璃立体栈展示 `AFlow` 架构：底层 `Task Representation`（声明式任务表示原生通吃 `AFlow`、`Harbor`、`Uni-Agent` 格式）；中层 `Abstraction`（`Agent` 原语统装白盒策略与 `Claude Code / Codex / OpenCode / MiniMax Code`，`Service` 原语封装沙箱、Redis 与复合奖励评估器）；顶层 `Runtime`（数千隔离长程有状态会话 + 双智能体/多工位协同拓扑）。
    - **双语锚点**：三层解耦：表示 / 抽象 / 运行时 · Task / Abstraction / Runtime | 统装 Claude Code 等四大框架 · Wraps 4 External Harnesses | 数千长程与多工位协同会话 · Thousands of Stateful Sessions

59. **`forge_full_stack_recap`**（Act 5.11 · `prose` · `pp. 43–54`）
    - **视觉装置**：镜头拉远俯瞰整座由 `AFlow`、`Predictive EPD`、`Fast MegaEngine`、`Delta Checkpoint`、`Tree-MSA`、`Rollout EPLB`、`DSpark RAR`、`Shared ViT` 与 `7 s Recovery` 精密啮合而成的发光立体集群引擎，所有关键加速数字沿脉动光带依次掠过。
    - **双语锚点**：Forge + AFlow 全栈闭环 · Complete Forge + AFlow Stack | 吞吐 +51% · 陈旧度 -68% · 7 s 恢复 · +51% / -68% / ~7 s Reclaim | 异构集群化为持续 RL 引擎 · Continuous RL Scaling Engine

60. **`infra_to_benchmarks_bridge`**（Act 5.12 · `prose` · `p. 54`）
    - **视觉装置**：整个后训练机器（`MSynth` × `28 Experts` × `MOPD` × `Forge`）化作一束金色能量注入最终成型的通用 `MiniMax-M4` 模型，前方豁然展开一座跨越五大领域的 30 项标准基准大考场，转场进入 Act 6。
    - **双语锚点**：端到端后训练终成型 · End-to-End Unified M4 | 迈向 30 项标准基准大考 · Next: 30 Standard Benchmarks | 开源与闭源同台直面检验 · Open-Weight vs Proprietary

---

## Act 6 · 全面基准评估与推理力度可控扩展 · Standard Benchmarks & Effort Scaling

61. **`eval_setup_30_benchmarks`**（Act 6.1 · `prose` · `pp. 54–56, App B`）
    - **视觉装置**：标准化评测声明牌与五域星图展开：`T = 1.0`、`top-p = 0.95`、`Max` 推理力度，覆盖五大核心领域共计 **30 项基准**（含 3 项人类盲测投票竞技场），同台摆开 `4` 款开源权重旗舰（`MiniMax-M4`、`Kimi K3.1 Pro`、`DS-V4.1-Flash-1017`、`GLM-5.3`）与 `4` 款闭源前沿（`Claude Fable 5.2`、`Claude Opus 5.5`、`GPT-6.2 Sol`、`Gemini 4 Neon`）。
    - **双语锚点**：5 大域 30 项严格基准 · 30 Benchmarks Across 5 Domains | T=1.0 · top-p=0.95 · Max 力度 · Unified Sampling Protocol | 4 开源 vs 4 闭源同台 · 4 Open-Weight vs 4 Proprietary

62. **`table2_27_of_30_panorama_paper`**（Act 6.2 · `reveal` · `pp. 55–56, Table 2`）
    - **视觉装置**：**全片第 3 张浅米白 `#F2F1EC` `.paper()` 文献切面**（`1px #C8C6BE` 细框，右下角标注 `MiniMax-M4 §6.5 · Table 2`）：全景复现 30 项基准分域成绩矩阵！墨金皇冠逐一点亮 M4 拿下的 **`27 / 30` 开源权重 SOTA** 格（`Coding 10/11`、`Research & Sys 5/6`、`General Agent 3/4`、`Chip 2/2`、`Finance 7/7`），同时用清晰钴蓝徽章坦诚标出 Kimi K3.1 Pro 领先开源阵营的另外 `3` 格：`Terminal Bench 4.1`、`PMPP-Hard` 与 `GDPx v1.0`。
    - **双语锚点**：[文献切面 #3] Table 2 全景榜 · [Paper Card #3] Table 2 Panorama | 27 / 30 项开源权重 SOTA · 27 / 30 Open-Weight SOTA | 坦诚标注 3 项 Kimi 领先项 · Candidly Notes 3 Kimi Leads

63. **`agentic_coding_10_of_11`**（Act 6.3 · `number` · `pp. 55–56, Table 2`）
    - **视觉装置**：Agentic Coding 分组实心柱状对照（`10 / 11` 开源 SOTA）：亮金高亮柱依次拉出 `FrontierCode-AA 2.0: 33.0`（领先次优开源 `+4.8`）、`SWE-Marathon v1.2: 44.0`（`+4.8`）、`ProgramBench: 40.0`（`+8.5`）、`Vibe Code Bench v1.1.1: 76.4`、`Code++: 50.3`、`Code Arena: 1725.0`、`DesignArena (HTML): 1440.0`（紧贴 Opus 5.5 `1445.0`、超越 Neon `1437.0`）；右下角单独亮出 `Terminal Bench 4.1: 56.6` 对照 Kimi `68.2` 坦诚归因。
    - **双语锚点**：代码智能体 10 / 11 开源第一 · Agentic Coding: 10 / 11 OW-SOTA | ProgramBench 40.0 · Vibe 76.4 · Arena 1725 | Terminal Bench 56.6 vs Kimi 68.2

64. **`research_systems_eng_5_of_6`**（Act 6.4 · `number` · `pp. 55–56, Table 2`）
    - **视觉装置**：六项科研与系统工程基准水平展开（`5 / 6` 开源 SOTA）：大幅拉开代差的 `FrontierCS 2 (FCI): 46.6`（领先次优开源 `+12.6` 分）与 `RSI-Infra Bench: 22.5`（领先 `+8.3` 分）跃出金色增幅箭头；同期展示 `Terminal Bench Science: 42.9`、`FrontierRSI v1.1: 15.8`、`Posttrain Bench v1.2: 38.2`，以及紧贴榜首 `86.9` 的 GPU 编程基准 `PMPP-Hard: 85.5`。
    - **双语锚点**：科研与系统工程 5 / 6 开源第一 · Research & Systems: 5 / 6 OW-SOTA | FrontierCS 2 达 46.6 (+12.6) · RSI-Infra 22.5 (+8.3) | PMPP-Hard 85.5 紧贴 86.9 榜首

65. **`general_agent_and_osworld_80`**（Act 6.5 · `number` · `pp. 55–56, Table 2`）
    - **视觉装置**：通用智能体四项基准（`3 / 4` 开源 SOTA）：`Agent Arena: 1194.0`、`Vals Index v2.2: 61.7` 稳居开源首位；焦点放大桌面操作系统操控标杆 **`OSWorld v2.1: 80.0`**（距 Claude Opus 5.5 的 `81.8` 仅差 `1.8` 分，旁注附录 B 说明 Fable 5.2 的 `89.3` 为 Offline Set）；右侧坦诚呈现极难综合基准 `GDPx v1.0: 5.3`（Kimi `6.3`、闭源 `10.1–16.4`）。
    - **双语锚点**：通用智能体 3 / 4 开源第一 · General Agent: 3 / 4 OW-SOTA | OSWorld v2.1 达 80.0（距 Opus 1.8 分） · OSWorld 80.0 vs Opus 81.8 | GDPx v1.0 为 5.3 坦诚对照 · Candid GDPx 5.3 vs 6.3

66. **`chip_engineering_2_of_2`**（Act 6.6 · `number` · `pp. 55, 57, Table 2`）
    - **视觉装置**：两枚精密模拟电路波形叠加柱状图（`2 / 2` 开源 SOTA）：`Analog Design Bench: 88.7` 与 **`Razavi-Bench: 94.3`**——金色标线划出 M4 在 Razavi-Bench 上领先 Kimi K3.1 Pro（`84.8`）达 `+9.5` 分、超越 GPT-6.2 Sol（`92.7`），并紧追 Claude Opus 5.5（`97.7`）与 Gemini 4 Neon（`97.5`），提前埋下 Act 7 自造芯片的伏笔。
    - **双语锚点**：芯片工程 2 / 2 开源全胜 · Chip Engineering: 2 / 2 OW-SOTA | Analog Design 88.7 · Razavi 94.3 | Razavi 超越 GPT-6.2 Sol 92.7

67. **`finance_business_7_of_7_sweep`**（Act 6.7 · `number` · `pp. 55, 57, Table 2`）
    - **视觉装置**：七连冠横向全景仪表条展示金融与商业领域 **`7 / 7` 开源横扫**：重点高亮 **`Frontier Finance: 64.1`**（不仅领跑全部开源，更直接超越 Claude Opus 5.5 的 `57.2` 与 GPT-6.2 Sol 的 `47.0`，仅落后 Neon `66.6` 达 `2.5` 分）与 **`YC-Bench: $2.9M`**（净值追平 Opus 5.5）；同步点亮 `Finance Agent v2: 66.7`、`Vals Finance Index: 63.7`、`Banker Tool Bench: 75.5`、`EMB: 72.8` 与 `Tax Agent Bench: 44.5`。
    - **双语锚点**：金融商业 7 / 7 开源横扫 · Finance & Business: 7 / 7 Sweep | Frontier Finance 64.1 超越 Opus 5.5 | YC-Bench $2.9M 追平 Opus 5.5

68. **`reasoning_effort_elasticity_question`**（Act 6.8 · `question` · `pp. 56–57, Fig 28`）
    - **视觉装置**：三块空白待绘的测试时算力弹性坐标屏并列排开（`Code++`、`OSWorld v2.1`、`Frontier Finance`），横轴 `Output Tokens`，纵轴 `Score`，底部统一滑钮正准备从 `low` 推至 `max`。中间悬停 `#FFD43B` 发光问号：把推理力度从最低拉到最高时，不同领域的词元倍率与提分弹性是一致的，还是存在天壤之别？口播落音后定格并于 `(960, 843)` 旋转 `180f`（`3.0s`）金色圆弧。
    - **双语锚点**：五档测试时推理力度 · 5 Test-Time Reasoning Efforts | 算力弹性是否跨领域一致？ · Uniform or Task-Dependent? | Token 倍率与提分曲线 · Token Multiplier vs Score Gain

69. **`five_effort_curves_fig28_reveal`**（Act 6.9 · `reveal` · `pp. 56–57, Fig 28`）
    - **视觉装置**：金色圆弧收束瞬间，三幅 Fig 28 实测单调攀升曲线同步点亮（`low → medium → high → xhigh → max`），展现截然不同的斜率与词元倍率：左屏 `Code++ (Internal)` 陡峭跃升 `32.0 → 40.0 → 47.0 → 49.0 → 50.3`（**`+18.3` 分仅耗 `1.5×` token**）；中屏 `OSWorld v2.1` 稳健爬升 `69.4 → 74.6 → 75.0 → 78.4 → 80.0`（**`+10.6` 分耗 `1.9×` token**）；右屏 `Frontier Finance` 深水慢掘 `56.7 → 59.9 → 61.5 → 62.6 → 64.1`（**`+7.4` 分需 `5.7×` token**）。
    - **双语锚点**：Code++ +18.3 分仅需 1.5× Token · Code++: +18.3 pts @ 1.5× Tokens | OSWorld +10.6 分需 1.9× Token · OSWorld: +10.6 pts @ 1.9× | Finance +7.4 分需 5.7× Token · Finance: +7.4 pts @ 5.7×

70. **`open_vs_proprietary_gap_honest_audit`**（Act 6.10 · `prose` · `pp. 55–57, 64`）
    - **视觉装置**：冷静透明的雷达与差距剖析图：绿色扇区标示 M4 全面领跑开源同行并在金融、芯片、HTML 设计、OSWorld 等垂直面逼平或胜出部分闭源旗舰；橙红扇区坦诚标示在超高难软件工程与长程代码库基准（`SWE-Marathon v1.2: 44.0 vs 73.3`、`Code++: 50.3 vs 86.5`、`Frontier SWE-v2: 38.8 vs 69.9`）上距顶尖闭源仍存显著鸿沟。
    - **双语锚点**：冷静审计：开源领跑 vs 前沿差距 · Candid Audit of Table 2 | 金融/芯片/桌面逼平闭源 · Parity in Finance, Chip, CUA | 超难软工仍有追赶空间 · Real Gap in Ultra-Hard Coding

71. **`eval_protocols_transparency_app_b`**（Act 6.11 · `prose` · `pp. 56, 76–78`）
    - **视觉装置**：展开附录 B 透明评测清单卡：清晰核对每项基准的外部 Harness 归属、自动评测 vs 人类投票区分，以及跨口径脚注（如 `OSWorld v2.1` 注明 Fable 5.2 为 Offline Set、`Agent Arena` 随动态评估口径同步更新），强调严谨科学评估重在口径公开而非挑选数字。
    - **双语锚点**：附录 B 评测口径全透明 · Appendix B Protocol Transparency | 区分自动评测与人类盲投 · AutoEval vs Human Votes | 显式标注跨口径脚注 · Explicit Cross-Protocol Notes

72. **`benchmarks_to_real_world_bridge`**（Act 6.12 · `prose` · `p. 57`）
    - **视觉装置**：标准榜单网格向两侧敞开，前方浮现五座真实世界的重型工程工地图标：`3D/Game/Video`、`Cryptanalysis & Audit`、`Institutional Finance`、`7 nm Chip EDA` 与 `Live FPGA Silicon`——从标准考场步入数小时级真实生产实战的第七幕！
    - **双语锚点**：超越标准榜单分数 · Beyond Standard Leaderboards | 数小时级多工具生产链 · Hours-Long Multi-Tool Workflows | 迈向真实世界前沿实测 · Next: Real-World Frontier Tasks

---

## Act 7 · 真实世界前沿实测、自造芯片闭环与坦诚局限展望 · Real-World Feats, Self-Designed Silicon & Limitations

73. **`code_as_unified_physical_interface`**（Act 7.1 · `prose` · `p. 57`）
    - **视觉装置**：画布中央构建一条统一代码接口总线：一侧接入 `Observable Real-World References`（物理几何尺度、历史机械图纸、卫星 LiDAR 高程），另一侧驱动 `Composite Multi-Tool Chains`（CAD/Blender 建模、力学仿真与视频合成引擎共享同一份底层物理仿真数据），呈现「以代码为统一物理语言」的设计范式。
    - **双语锚点**：真实世界物理参考锚定 · Observable Real-World References | 复合多工具共享仿真数据 · Shared-Simulation Multi-Tool Chains | 代码作为统一物理接口 · Code as Unified Physical Interface

74. **`3d_game_code2video_grounded_fig29_31`**（Act 7.2 · `number` · `pp. 58–60, Fig 29–31`）
    - **视觉装置**：`2 × 3` 物理尺度实测画廊（呼应 Fig 29–31）：(1) 力学自稳石拱桥（`5 m` 跨度、`0.38 m` 拱顶石）与 `200` 钩/`80` 纹板提花机；(2) *Grey Tide* FPS 严格复刻 `6.058 m`（20 尺）/`12.192 m`（40 尺）ISO 集装箱；(3) *Mont Blanc* 滑雪地形 `10 m` 网格对齐 IGN `4 m` LiDAR 共 `2,002` 个点，中位绝对误差仅 **`0.30 m`**（最大 `14.1 m`）；(4) *Marina Bay* `75 s` 飞行穿越 `7` 种视觉风格（`29.83 s` Canvas→CSS 3D 无缝擦除）；(5) 铁路转向架 `1/8×` 慢放叠加共享仿真曲线。
    - **双语锚点**：5 m 石拱 · 200 钩提花机 · ISO 集装箱 | 勃朗峰 2,002 点 LiDAR 中位误差 0.30 m | 75 s 7 风格飞行 + 1/8× 转向架仿真

75. **`automated_cryptanalysis_breakthroughs`**（Act 7.3 · `number` · `pp. 60–61`）
    - **视觉装置**：顶部醒目挂出透明学术伦理横幅——**Footnote 3：`Internal Cybersecurity Checkpoint`（非公开发布权重）+ `Responsible Disclosure`（未影响任何已标准化或生产密码体系）**；下方密码学战绩矩阵依次点亮：`COLM_0` `2` 次查询伪造、`SBC_VOLE` 单签名 `0.06 s` 破全 `6` 参数集、NSA `ARADI` 单核破 `8` 轮（`2.4–16.0 s`）及理论 `9–12` 轮、SHA-3 候选 `Waterfall (0.045 s)` 与 `Blender-256 (0.73 s)` 首次实用碰撞、`LOCKER` 线性系统从 **`42 PB → 58 MB`** `<2 s` 破全 `9` 参数集、TII McEliece 破 `94` 题（`55` 首破）提速 **`6,180×–43,400×`**、`HAWK` 单核 `30.9 min`（`690×` 提速），右下角翠绿星标点亮推翻两条 **Tokareva 猜想**并在 **Lean 4** 完成形式化证明！
    - **双语锚点**：[Footnote 3] 内部安全检查点 + 负责任披露 | LOCKER 42 PB → 58 MB · McEliece 提速 43,400× | 推翻两条 Tokareva 猜想 + Lean 4 形式化

76. **`repo_auditing_risk_convergence`**（Act 7.4 · `number` · `p. 61`）
    - **视觉装置**：延续顶部 **Footnote 3（内部网络安全检查点）** 标注；中央绘出跨越 `6` 大语言生态的 `10` 个开源仓库风险收敛漏斗：`198` 项历史 CVE + 经 24 轮深度扫描新确认的 `358` 项漏洞 = **`556`** 项经实证复现的真实缺陷；右侧双环进度仪表点亮无引导 Claude Code 审计补丁率：**Pass@1 `>48.2%`**（`F2 = 52.4%`），扩展至 **Pass@3 `>70.9%`**。
    - **双语锚点**：[Footnote 3] 10 仓库 6 生态风险收敛 | 198 历史 CVE + 358 新确认 = 556 漏洞 | Pass@1 >48.2% (F2 52.4%) · Pass@3 >70.9%

77. **`finance_last_exam_lbo_and_dd`**（Act 7.5 · `number` · `p. 62`）
    - **视觉装置**：三张高密机构级金融交易工作台并行展开（`Finance-Last-Exam`）：左台 LBO 交易（`116` 文件 / `7,877` 页 → `158` 模型调用 / `164` 工具调用，生成 `1,078` 行、`3,846` 条活公式、`957` 条跨表链接、`0` 公式错误、`10` 项完整性全过 + 含 `6` 图 `8` 表的 IC 简报，总耗时 **`<2 hrs`**）；中台 IPO 尽调（`150` 文件 / `11,464` 页 → `45` 页 `12` 节 `51` 表报告，**`<1 hr`**）；右台私有化交易（`587` 文件 / `6,242` 页，**`<30 min`**）。
    - **双语锚点**：7,877 页 LBO 3,846 活公式 0 错误 (<2 hrs) | 11,464 页 IPO 尽调 45 页 51 表 (<1 hr) | 6,242 页私有化分析 (<30 min)

78. **`actuarial_and_asset_mgmt_scale`**（Act 7.6 · `number` · `pp. 62–63`）
    - **视觉装置**：左侧加拿大商用车险精算巨表清洗流程：`621,255` 行原始数据（`CAD 485.5M` 组合）经 `~3 hrs` 输出 `25` 表 `557,450` 行、`20,815` 条活公式、`10,300` 条跨表链接且 `0` 错误——高亮三大防雷战果：精准剔除 `244,805` 条干扰项、去重 `49,559` 行对齐 `CAD 430.7M` 误差仅 **`0.05%`**（避免 `3.9×` 虚增）、识破 `10.0%` 诱饵查出真实 **`10.47%`** 佣金率；右侧共同基金归因（`118` 表 `18,100` 行 `0` 错误）与严守 `65%` 权益底线及 `10%` ADV 上限的 `13` 页去杠杆方案。
    - **双语锚点**：621,255 行精算 20,815 活公式 0 错误 | 避开 3.9× 虚增 · 识破 10.47% 真实佣金 | 共同基金 118 表 + 65% 底线 / 10% ADV

79. **`eda_analog_and_digital_7nm`**（Act 7.7 · `prose` · `pp. 63–64`）
    - **视觉装置**：上下双层芯片版图流水线：上层模拟电路区展示基于华大九天 `PyAether`（`Aether` + `ALPS`）自动化迁移 **`200`** 个开源模拟电路拓扑；下层数字芯片区展开完整 RTL-to-GDS 全流程，七枚工业级华大九天 EDA 工具链节点依次点亮——`HimaSim`、`HimaSyn`、`HimaPDX`、`HimaFormal`、`HimaTime`、`RCExplorer`、`Argus`——落在 **ASAP7 7 nm PDK** 上构建数百万门级硬件设计。
    - **双语锚点**：PyAether 迁移 200 个开源模拟拓扑 · 200 Analog Topologies Migrated | 华大九天 7 工具全流程 · Empyrean 7-Tool Digital EDA | ASAP7 7 nm 工艺数百万门 · ASAP7 7 nm Multi-Million-Gate

80. **`model_designs_own_hardware_question`**（Act 7.8 · `question` · `p. 64`）
    - **视觉装置**：一条金色时光回环从 Part 1 的 `MSA2 Hardware Co-Design` 跨越整部上下集直抵眼前的 `ASAP7 7 nm EDA` 流水线：M4 诞生于为底层硅片约束而生的架构协同设计；如今反过来，M4 能否自己动手从零设计、形式验证并真正在真实物理硬件上点亮一颗 **MiniMax 稀疏注意力专用加速器**，甚至用它实跑一台开源基础大模型？中央芯片裸片轮廓内悬停 `#FFD43B` 发光问号。口播落音后定格并于 `(960, 843)` 旋转 `180f`（`3.0s`）金色圆弧。
    - **双语锚点**：从适配芯片到设计芯片 · From Silicon-Aware to Silicon-Design | 能否自造 MSA 硬件加速器？ · Design an MSA Accelerator? | 并在实卡跑通基础大模型？ · Run a Live Foundation Model?

81. **`msa_fpga_runs_minimax_h3_reveal`**（Act 7.9 · `reveal` · `p. 64`）
    - **视觉装置**：金色圆弧收束瞬间，一片精密 3D FPGA 板卡（`AMD Alveo V80` & `VeriTiger-QV19P`）璀璨点亮，四枚硬核物理实测指标接连锁定：**`100 MHz`** 时序闭合、通过 **`49.2M`** 比特精确测试向量、单层 32K 注意力仅耗时 **`136 μs`**；随后板卡经高速互联线与旁侧 GPU 联手，现场驱动开源 **`MiniMax-H3`（`33.1B` DiT, `BF16`）** 实时渲染出一段通过校验的 **`960×544`、`5.17 s`** 同步立体声视频帧流，完成「AI 赋能硬件、硬件反哺 AI」的惊艳闭环！
    - **双语锚点**：100 MHz · 49.2M 比特精确向量 · 136 μs/32K 层 | AMD Alveo V80 & VeriTiger-QV19P 实卡验证 | 联调 GPU 实跑 MiniMax-H3 (33.1B) 生成 5.17 s 音视频

82. **`limitations_scaling_and_gaps`**（Act 7.10 · `prose` · `pp. 64–65`）
    - **视觉装置**：画布色调沉静转入理性深蓝与柔和琥珀，清晰列出 §7 坦诚局限的前四条：(1) 预训练规模与领域覆盖缺口（`Pre-Training Scale & Coverage`）；(2) 中训数据体量与分阶段评估覆盖不足（`Mid-Training Data & Stage Eval`）；(3) 真实软件工程距顶尖闭源前沿的剩余差距（`Remaining Frontier Coding Gap`）；(4) 推理力度自适应分配与「口头声明—实际产物」一致性（`Effort Allocation & Claim–Artifact Consistency`）。
    - **双语锚点**：§7 坦诚局限（上）：预训练与中训缺口 · Pre/Mid-Training Scale Gaps | 软件工程距顶尖闭源仍有差距 · Proprietary Coding Gap | 力度自适应与声明–产物一致性 · Effort & Claim Consistency

83. **`limitations_cua_design_science_mopd`**（Act 7.11 · `prose` · `p. 65`）
    - **视觉装置**：接续呈现 §7 后四条局限：(5) 实用桌面 CUA 相比熟练人工的速度开销与 Windows 输入/焦点冲突（`CUA Overhead & Windows Focus Contention`）；(6) 代码驱动设计面对复杂有机体与 AAA 级物理写实的局限（`Organic Realism & AAA Scale`）；(7) 科学探索广度与深度尚处早期（`Early-Stage Science`）；(8) Hero Run 环境复杂度扩展与 **MOPD 多师行为冲突**（合一模型尚不能在每一项专长上同时追平全部 28 位单科专家的峰值分数与词元效率）。
    - **双语锚点**：§7 坦诚局限（下）：桌面 CUA 效率与焦点冲突 | 有机体写实与科学探索尚处早期 · Design & Science Early Stage | MOPD 多师冲突：合一暂未全项追平单科峰值

84. **`two_part_grand_synthesis`**（Act 7.12 · `prose` · `pp. 1, 4, 30, 65`）
    - **视觉装置**：宏阔双集终章合体总图：左半幅点亮上集 Part 1 的硬件协同底座（`MSA2 + MFlashKV + Power Wall + Fast MegaEngine`），右半幅点亮下集 Part 2 的持续 RL 引擎（`MSynth + 28 Specialists + MOPD + Forge`），两半幅在中央合拢为一枚稳健发光的 `2.74T / 66B / 1M` `MiniMax-M4` 核心，牵引 Fig 2 的金色扩展曲线一路稳步驶入右上方 `Unexplored Compute Regime` 的辽阔星野，沉静收束全片。
    - **双语锚点**：上集：硬件约束下的极限底座 · Part 1: Silicon-Aware Foundation | 下集：21% 算力的持续 RL 飞轮 · Part 2: Continuous RL Scaling | 迈向未探索算力前沿 · Into the Unexplored Compute Regime
