# 分镜 · CS229 L18（Reinforcement Learning II & Reasoning in LLMs: PPO, Long Chain-of-Thought & RLVR）

> **体量与风格**：6 幕 × 10 镜 = 60 镜 · 60 fps · **CS229 Spring 2026 Master Edition 英文教授原声 `gemini:Orus`**（`Vertex AI global · gemini-3.8-flash-tts`，~155 词/分，全片 `6,728` 英文词，总片长约 `43.4 min` `master`）+ **100% 纯英文零中文画布（`on_screen_terms: "en"`）** + 外挂双语字幕（`subtitle_mode: "external"`，`--no-subtitles` 无硬字幕母片 + Cloud STT 后置导出 `.en.srt`/`.zh.srt`/`.zh.vtt`/`.zh.ass` 软封装）。100% 忠实于 Stanford CS229 Spring 2026 Lecture 20（Tengyu Ma 主讲，本季收官讲，[YouTube 原片](https://www.youtube.com/watch?v=J7CossjMvEg)，`01:18:48` · 2,598 行人工英文字稿）与官方 Spring 2026 `main_notes.pdf`（Ch. 21 pp. 258–265 & Ch. 18 pp. 220–225）。
>
> **True 3B1B v4 视觉与排版硬纪律（Locked · Zero-Chinese-On-Screen）**：
> - **ZERO 画面中文（`[V4-NO-ON-SCREEN-CJK]`）**：1920×1080 视频画布与 3 处 300gsm 档案棉纸卡片上**严禁出现任何汉字**！画布仅留纯净几何动画、单次分色 `g.tex` 公式与极稀疏 1–3 英文词物件标注；中文 100% 仅存于外挂/软封装字幕。
> - **0 抖动锁定 2D 相机（`[V4-BREATHE-JITTER]`）**：`breatheCam()` 永久保持 `ampScale = 0, ampY = 0`；静态阅读帧严格满足 `60-frame static-shimmer = 0`。
> - **4× 超采样无 Hinting 文字（`draw.ts`）**：所有英文标注与公式通过 4× 离屏超采样渲染，零像素跳格。
> - **300gsm 档案棉纸推导卡（`g.paper` + `PAPER_INK`）**：全片**恰好 3 处**，分布于 Act 1（**`s07_causality_proof_plate`**）、Act 3（**`s27_ppo_four_cases_plate`**）、Act 6（**`s54_unified_rlvr_derivation_plate`**），间距 `20 / 27` 镜（约 `14.5 / 19.5 min >> 5 min`），右下角规范英文文献署名，底沿严守 `y <= 875`。
> - **ZERO 杂乱文案与 Hard Bans（`[V4-TEXT-CLUTTER]`）**：0 顶部 PPT 标题/角标药丸、0 底部三栏摘要横幅、0 `bilingualAnchor()`、0 非纸卡 `>48` 字符长句、0 `g.glass()`、0 灰线占位框、0 `"Act N"`/`"Next:"` 报幕、0 拆散横拼 `g.tex`、0 同位公式残影（用 `phaseSwap`）、0 非零 `write:` 底值、0 边缘裁边（`x ∈ [48, 1872]`）、0 底部字幕区侵入（`y = 890..1080` 纯黑净空）。
> - **4 处提问镜（Acts 2–5 各 1 处 · 180f / 3.0s `#FFD43B` 倒计时圆弧）**：**`s13`**、**`s26`**、**`s39`**、**`s48`**，在 `(960, 843)` 保持绝对净空，口播结束前严禁旋转，落音后定格走满 3.0 秒。

---

## 第一部分 · Policy Gradient Intuition, Zero-Score Lemma & Reward-to-Go（镜 01–10）

> 对应原录 `[00:00:05–00:17:07]` + `main_notes.pdf` Ch. 21 §21.1 REINFORCE (pp. 258–262, Eqs. 21.1–21.11)。本幕含 **棉纸推导卡 #1**（镜 07 `s07_causality_proof_plate`），其余 9 镜为 `#000000` 纯黑丝绒舞台。视觉标杆：`cinema3d.ts` 3D 轨迹概率流形、对数导数抵消动画、零期望得分矢量平衡圈、以及因果时间轴切分。

1. **`s01_quarter_finale_roadmap`**（`prose`）
   - **视觉舞台**：纯黑 `#000000` 丝绒底，三条柔光 `g.bezier` 能量轨由左向右汇聚于中央推理星核：上轨亮青 `#19B5FE` 展示政策梯度矢量场与基线天平；中轨暖金 `#FFD43B` 展示 PPO/CISPO 截断斜坡函数；下轨翡翠绿 `#2EC492` 展示自回归思维链词元流与验证器勾号（全矢量几何直绘，无卡片外框）。底部 `y = 890..1080` 纯黑净空。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Policy Gradient | PPO & CISPO | Long CoT & RLVR

2. **`s02_expected_return_objective`**（`prose`）
   - **视觉舞台**：中上悬浮单次分色 `g.tex("\\eta(\\theta) = \\mathbb{E}_{\\tau \\sim P_\\theta}\\!\\left[\\sum_{t=0}^{T-1} \\gamma^t R(s_t, a_t)\\right]")`；下方展开一条水平有限时域马尔可夫链几何流：`s_0`（源自柔蓝圆环 `\mu`）经亮青动作弧 `a_0 \sim \pi_\theta` 与淡紫环境跃迁 `P_{s_0 a_0}` 依次推演至 `s_1, a_1, \dots, s_T`，每步下方点亮递减金色奖励脉冲 `\gamma^t R(s_t, a_t)` 并汇入右侧总回报柱 `f(\tau)`。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Finite Horizon T | Trajectory τ | Expected Return

3. **`s03_expectation_gradient_trap`**（`prose`）
   - **视觉舞台**：`cinema3d.ts` 构建 3D 轨迹概率分布地形曲面 `P_\theta(\tau)`（青色透明网格随 `\theta` 滑动隆起漂移）叠加固定高度的金色回报柱 `f(\tau)`（纹丝不动）。居中单次 `g.tex("\\nabla_\\theta \\mathbb{E}_{\\tau \\sim P_\\theta}[f(\\tau)] \\neq \\mathbb{E}_{\\tau \\sim P_\\theta}[\\nabla_\\theta f(\\tau)] = 0")`；当珊瑚色 `\nabla_\theta` 算子试图直接穿入期望内部时撞上金色“零依赖”护盾弹出 `0`，旁边淡出被划掉的 `VAE Reparameterization` 支路以示环境动力学不可微。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Sampling Distribution P_θ | Unknown Dynamics

4. **`s04_reinforce_log_derivative`**（`prose`）
   - **视觉舞台**：三行纵向干净代数演化（由 `phaseSwap` 平滑推进，单次 `g.tex` 无拆拼）：第 1 步展现 `\nabla_\theta P_\theta(\tau) = P_\theta(\tau)\nabla_\theta \log P_\theta(\tau)` 的对数导数恒等式；第 2 步展开轨迹联合概率乘积并对数拆和；第 3 步 `\nabla_\theta` 扫描过求和项，所有与 `\theta` 无关的 `\log \mu(s_0)` 与 `\log P_{s_t a_t}(s_{t+1})` 泛起珊瑚灰淡出消解，只留下纯粹亮青色 `\sum_{t=0}^{T-1} \nabla_\theta \log \pi_\theta(a_t \mid s_t)`。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Log-Derivative Trick | Dynamics Cancel

5. **`s05_weighted_likelihood_intuition`**（`prose`）
   - **视觉舞台**：左侧描绘策略参数空间中的四条发散轨迹射线（每条射线的方向由 `\nabla_\theta \log P_\theta(\tau)` 箭头给出）；右侧对应四条回报标量 `f(\tau)` 权杆。高回报轨迹（翡翠绿粗箭头）被大幅拉长，强烈牵引参数点 `\theta` 移动；低回报轨迹温和缩短；零回报轨迹（暗灰）权重归零彻底静止。顶部悬浮单次 `g.tex("\\nabla_\\theta \\eta(\\theta) = \\mathbb{E}_{\\tau \\sim P_\\theta}\\!\\left[\\left(\\sum_{t=0}^{T-1}\\nabla_\\theta \\log \\pi_\\theta(a_t\\mid s_t)\\right) f(\\tau)\\right]")`。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Trajectory Score | Reward Weighting

6. **`s06_zero_expected_score_lemma`**（`prose`）
   - **视觉舞台**：左半屏绘出概率密度曲线 `p_\theta(x)`（亮青曲线下总面积锁定恒为 `1`，配柔和 `g.gradRect` 阴影），当 `\theta` 微微右移时，右翼正增量与左翼负减量呈完美对称抵消（绿/珊瑚面积相等归零）；右半屏依次书写三行单次 `g.tex` 证明：`\mathbb{E}_{x\sim p_\theta}[\nabla_\theta \log p_\theta(x)] = \int p_\theta \frac{\nabla_\theta p_\theta}{p_\theta} dx = \nabla_\theta \int p_\theta(x) dx = \nabla_\theta(1) = 0`，密度抵消瞬间点亮金色约分斜线。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Zero Expected Score | Area = 1

7. **`s07_causality_proof_plate`**（`reveal` · **300gsm 档案棉纸推导卡 #1 · `g.paper`**）
   - **视觉舞台**：平滑展开全片第 1 处 300gsm 档案棉纸推导板（`g.paper` 暖棉纸肌理 + `PAPER_INK` 碳墨/靛青/赭红/松绿配色，严禁任何汉字，底沿 `y <= 875`，右下角英文署 `Ma & Ng, CS229 Notes, Ch. 21 §21.1, Eq. 21.10, p. 261`）。上方以 `g.booktabsRule` 简洁勾勒因果时间轴切分：`t' < t`（赭红水彩轻晕，Past Rewards）与 `t' \ge t`（松绿水彩轻晕，Future Rewards）；居中单次分色 `g.tex` 完整推导：由全期望定律固定历史 `(s_0, a_0, \dots, s_t)`，过去回报提取为常数，由马尔可夫性化简内层期望 `\mathbb{E}_{a_t \sim \pi_\theta(\cdot\mid s_t)}[\nabla_\theta \log \pi_\theta(a_t\mid s_t)] = 0`，彻底消去全部过去项。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Causality & Reward-to-Go | Law of Total Expectation | Markov Property

8. **`s08_tower_property_clarification`**（`prose`）
   - **视觉舞台**：回归 `#000000` 纯黑舞台。左右对比两块极简几何推理图：左侧以珊瑚红警示叉标出常见误区 `\mathbb{E}[A \cdot B] \neq \mathbb{E}[A]\mathbb{E}[B]`（两个耦合椭圆交织震荡无法拆开）；右侧以翡翠绿与亮青嵌套圆环展现全期望定律（Tower Property）——外圈冻结历史 `(s_0, \dots, s_t)` 将过去回报 `B` 锁定为金色实体常量块，使其合法滑出内圈 `\mathbb{E}[\,\cdot \mid s_0, \dots, s_t]`，内圈对 `a_t` 求期望归零。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Tower Property | Conditioned Constant

9. **`s09_reward_to_go_intuition`**（`prose`）
   - **视觉舞台**：画布中央构建一条从 `t = 0` 到 `T - 1` 的发光时间光带。当金色游标沿着当前决策步 `t` 向右滑行时，左侧已发生的过去奖励节点全部暗化锁死（灰色锁形几何符号），右侧未来奖励节点亮起翡翠绿连线汇集为金色累加器 `R_{\ge t} = \sum_{j=t}^{T-1} \gamma^{j-t} R(s_j, a_j)`。上方单次 `g.tex` 定格清晰因果政策梯度公式。
   - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Past Locked | Reward-to-Go R_{≥t}

10. **`s10_baseline_invariance_setup`**（`prose`）
    - **视觉舞台**：承接上镜公式，沿平滑 `g.bezier` 滑入一个依赖当前状态 `s_t` 的紫色基线项 `- B(s_t)` 并与 `R_{\ge t}` 并排置于括号内。右侧展开同构小证明：因 `B(s_t)` 仅是状态 `s_t` 的函数、独立于动作 `a_t`，它在内层条件期望中滑出为常数，`\mathbb{E}[\nabla_\theta \log \pi_\theta(a_t \mid s_t) \cdot B(s_t)] = 0` 亮起绿灯 `Unbiased`，为下一幕方差缩减埋下精准伏笔。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：State Baseline B(s_t) | Zero Bias

---

## 第二部分 · Baselines, Variance Reduction & The On-Policy Bottleneck（镜 11–20）

> 对应原录 `[00:17:07–00:29:25]` + `main_notes.pdf` Ch. 21 §21.1–§21.2 (pp. 262–264, Eqs. 21.11–21.14, Footnotes 3–4, Algorithm 7)。全幕 10 镜纯黑 `#000000` 舞台；**镜 13** 为全片 **提问镜 #1**（`(960, 843)` 留空挂载 180f 金色倒计时环）。视觉标杆：10 vs 11 双动作矢量推挤、控制变量多状态归一化天平、`1001z / -998z → z / 2z` 巨幅方差坍缩动画、以及同策略样本“用完即弃”粉碎漏斗。

11. **`s11_shifted_rewards_paradox`**（`prose`）
    - **视觉舞台**：状态节点 `s_t` 向右分出两条动作分支：下支弱动作得分 `10`，上支强动作得分 `11`。在无基线柱状权重图上，两条向量皆向右猛烈延伸（长度 `10` 与 `11`，均呈同向正推），参数概率盘上两个动作都在被拼命推高、仅强动作略快一点，直观揭示有限样本下的荒谬拉扯。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Raw Returns: 10 vs 11 | Both Reinforced

12. **`s12_centered_advantage_clarity`**（`prose`）
    - **视觉舞台**：一根发光金色垂直基准线 `B = 10.5` 平滑切入上镜的两条数轴，整个坐标系瞬间向左平移 `10.5`！弱动作权重从 `+10` 干净翻转为珊瑚红 `-0.5`（箭头掉头惩罚），强动作权重从 `+11` 精炼为翡翠绿 `+0.5`（箭头精准强化）。右侧迷你矢量合成仪显示两者理论期望均值完全重合，而单步信号方向彻底清晰。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Baseline 10.5 | -0.5 vs +0.5

13. **`s13_state_dependent_baseline_question`**（`question` · **提问镜 #1 · 180f 金色思考窗**）
    - **视觉舞台**：上下并置两个差异悬殊的状态轨道：上轨状态 `s^{(1)}` 的回报落在 `[10, 11]` 高位区间（金色微光），下轨状态 `s^{(2)}` 的回报落在 `[0, 1]` 低位区间（青色微光）。一根试图同时横穿上下两轨的僵硬全局常数杆 `B = 10.5` 在上轨居中，却把下轨整片拖入 `-10.5` 深渊！下方 `(960, 843)` 绝对净空，落音后定格启动 `180f` `#FFD43B` 倒计时圆弧。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：State 1: [10, 11] | State 2: [0, 1] | Fixed Constant Fails

14. **`s14_control_variates_and_scales`**（`reveal`）
    - **视觉舞台**：僵硬全局常数杆优雅断开为两枚独立跟随各自状态的自适应指针 `B(s^{(1)}) = 10.5` 与 `B(s^{(2)}) = 0.5`！上下两条回报区间同步平移对齐至完全相同的居中平衡带 `[-0.5, +0.5]`。右区以双高斯方差分布包络直观演示控制变量（Control Variate）原理：引入强相关零均值项后，宽矮散乱的梯度分布瞬间收束为瘦高锐利峰。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：State-Dependent B(s_t) | Control Variate

15. **`s15_thousand_scale_variance_demo`**（`number`）
    - **视觉舞台**：全屏高冲击力一维矢量标尺动画（忠实锚定 Notes Footnote 3, p. 262）：左半态无基线时，采样指针在 `+1001 z`（极右翡翠绿长箭）与 `-998 z`（极左珊瑚红长箭）之间剧烈甩动，中心微小真实均值 `+1.5 z` 几乎淹没；随后减去 `B = 1000`，相机平滑推近至中心区间，两条巨幅抖动箭头瞬间坍缩为紧贴均值的 `+1 z` 与 `+2 z`（方差直降六个数量级！）。顶部单次 `g.tex` 同步对照两组样本值。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：+1001z / -998z → +1z / +2z | Mean = 1.5z

16. **`s16_value_function_baseline_algo`**（`prose`）
    - **视觉舞台**：`cinema3d.ts` 展示状态空间上的 3D 价值函数曲面 `V^{\pi_\theta}(s)`（平滑青金网格）以及散落其上下的实测 `R_{\ge t}` 采样点，竖直残差线段直观刻画最小二乘拟合 `\min_B \sum_{\tau, t}(R_{\ge t} - B(s_t))^2`。右侧以极简三步环形流呈现 Algorithm 7：Collect Rollouts → Fit `B(s_t)` → Ascend `\theta`（附轻淡标注 `\gamma^t` dropped empirically）。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Value Baseline V(s_t) | Algorithm 7

17. **`s17_vanilla_pg_training_loop`**（`prose`）
    - **视觉舞台**：画布中央构建一座精准的三阶段时钟循环装置：阶段 1 策略轮 `\pi_\theta` 喷射出 `120` 条发光粒子轨迹流；阶段 2 样本均值聚合器将 `120` 条轨迹汇算为单一金色估计梯度向量 `\widehat{\nabla}_\theta \eta(\theta)`；阶段 3 参数点 `\theta` 沿等高线地形迈出一步 `\theta \leftarrow \theta + \alpha \widehat{\nabla}_\theta \eta(\theta)`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Sample 120 Rollouts | Empirical Mean | Ascent Step

18. **`s18_on_policy_data_waste`**（`prose`）
    - **视觉舞台**：承接上镜参数迈步瞬间：当参数点由 `\theta_{\text{old}}` 向前移动一小步至 `\theta` 时，刚刚耗费巨大算力采出的 `120` 条亮青轨迹瞬间变灰失色并标上过期印记 `P_{\theta_{\text{old}}} \neq P_\theta`。当试图拉回旧轨迹执行第 2 次梯度步时，红色阻断门关闭，整批旧轨迹被推入下方淡出的单次弃置漏斗——刺眼呈现严格同策略（On-Policy）的单步浪费。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Strictly On-Policy | Used Once, Discarded

19. **`s19_sampling_cost_in_practice`**（`prose`）
    - **视觉舞台**：横贯画布的真实耗时条对比（无 SaaS 卡片，纯比例光带 `g.gradRect`）：一段极长、缓缓逐帧延伸的金色“Trajectory Sampling”耗时长条，尾部只挂着一条极短的青色“1 Gradient Step”细缝，随后又要重新漫长采样；下方演进出目标愿景——同一长段采样后紧接 `K` 个连续青色梯度步簇（Multi-Step Reuse）。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Expensive Rollouts | Multi-Step Reuse

20. **`s20_ppo_humble_scientific_framing`**（`prose`）
    - **视觉舞台**：黑丝绒幕布中央缓缓升起一座简洁发光拱门 `PPO (Schulman et al., 2017)`，拱门左侧是稳固晶体几何（精确的零得分引理），右侧是仍在微光闪烁的开放研究网格（不完美的稳定性与多种经验微调），传达滕宇马老师坦诚的科学视角：理解 PPO 既是工程利器，也是仍在演进的未竟理论。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Proximal Policy Optimization | Open Stability Craft

---

## 第三部分 · Importance Sampling & The Anatomy of PPO Clipping（镜 21–30）

> 对应原录 `[00:29:25–00:51:20]` + `main_notes.pdf` Ch. 21 §21.2 PPO (pp. 264–265, Eqs. 21.15–21.19)。本幕含 **提问镜 #2**（镜 26 `s26_unclipped_ratio_explosion_question`）与 **棉纸推导卡 #2**（镜 27 `s27_ppo_four_cases_plate`，距镜 07 相隔 20 镜 ≈ `14.5 min >> 5 min`）。视觉标杆：双分布重要性采样比值重加权、状态 vs 动作嵌套采样拆解、PPO 四象限分段截断曲面（`cinema3d.ts`）与 `r_t = 10` / `0.5` 实数演算。

21. **`s21_naive_old_policy_trap`**（`prose`）
    - **视觉舞台**：左右两座发光分布峰：灰蓝旧策略 `\pi_{\theta_{\text{old}}}` 与亮青新策略 `\pi_\theta`。若直接把采自左侧 `\pi_{\theta_{\text{old}}}` 的样本点不做修正地送入均值器，右侧仪表指针牢牢卡死在 `\eta(\theta_{\text{old}})`，而真正的目标 `\eta(\theta)` 悬在上方遥不可及。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Distribution Shift | Biased Target

22. **`s22_importance_sampling_identity`**（`prose`）
    - **视觉舞台**：画布下方绘制两条重叠平滑曲线：提案分布 `q(x)`（淡青）与目标分布 `p_\theta(x)`（暖金）。采自 `q(x)` 的竖直采样针逐一乘上动态伸缩的比值系数 `p_\theta(x) / q(x)`——在 `p_\theta > q` 处拉高、在 `p_\theta < q` 处压低，精确重构出目标曲线下的加权面积！上方单次 `g.tex` 书写 `\mathbb{E}_{x\sim p_\theta}[f(x)] = \mathbb{E}_{x\sim q}\!\left[\frac{p_\theta(x)}{q(x)} f(x)\right]`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Importance Sampling | Likelihood Ratio p_θ / q

23. **`s23_action_vs_state_decomposition`**（`prose`）
    - **视觉舞台**：两层同心嵌套几何环：外环为轨迹诱导的状态访问分布 `s_t \sim d_{\theta, t}`（庞大错综的树状分支网，标 `Intractable` 珊瑚微光）；内环为给定状态 `s_t` 下的局部动作分布 `a_t \sim \pi_\theta(\cdot \mid s_t)`（清晰单步概率柱阵，标 `Exact Ratio` 翡翠绿光）。右侧浮现局部似然比单次 `g.tex("r_t(\\theta) = \\frac{\\pi_\\theta(a_t \\mid s_t)}{\\pi_{\\theta_{\\text{old}}}(a_t \\mid s_t)}")`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：State Distribution d_{θ,t} | Local Action Ratio r_t(θ)

24. **`s24_local_surrogate_approximation`**（`prose`）
    - **视觉舞台**：将上镜外环的 `d_{\theta, t}` 平滑替换为冻结的 `d_{\theta_{\text{old}}, t}`，并给两政策圆心之间画出一圈纤细发光邻域半径（Trust Neighborhood）。当 `\theta` 在圆圈内小步移动时，内外分布高度贴合；顶部单次 `g.tex` 定格 Eq. 21.16 局部代理目标 `J_{\mathrm{IS}}(\theta) = \sum_{t=0}^{T-1}\mathbb{E}_{s_t \sim d_{\theta_{\text{old}}, t}}\mathbb{E}_{a_t \sim \pi_{\theta_{\text{old}}}}[r_t(\theta) R_{\ge t}]`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Local Surrogate J_IS(θ) | Close Neighborhood

25. **`s25_advantage_and_kl_anchor`**（`prose`）
    - **视觉舞台**：在 `J_{\mathrm{IS}}(\theta)` 中，原始回报 `R_{\ge t}` 顺滑置换为居中优势估计 `\hat{A}_t = R_{\ge t} - V_{\mathrm{old}}(s_t)`（左侧亮绿正分支 `Good Action`、右侧珊瑚负分支 `Bad Action`）。下方一根柔和紫光弹性系绳 `-\beta D_{\mathrm{KL}}(\pi_\theta \| \pi_{\theta_{\text{old}}})` 轻柔拉住 `\pi_\theta`，直观表现 KL 锚定约束。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Advantage Â_t | KL Regularizer

26. **`s26_unclipped_ratio_explosion_question`**（`question` · **提问镜 #2 · 180f 金色思考窗**）
    - **视觉舞台**：绘制未截断的线性代理直线 `r_t(\theta) \hat{A}_t`（`\hat{A}_t > 0` 向右上无限飙升至 `r_t = 5, 10`，`\hat{A}_t < 0` 向左下急坠近 `0`）。右侧邻域圆内的 `\pi_\theta` 被无刹车的线性斜率猛然拽出安全圆环，旧状态分布网格剧烈撕裂发红！下方 `(960, 843)` 绝对净空，落音后定格走满 `180f` `#FFD43B` 倒计时圆弧。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Unclipped r_t · Â_t | Ratio → 10 | Surrogate Drift

27. **`s27_ppo_four_cases_plate`**（`reveal` · **300gsm 档案棉纸推导卡 #2 · `g.paper`**）
    - **视觉舞台**：平滑展开全片第 2 处 300gsm 档案棉纸推导板（`g.paper` + `PAPER_INK`，零汉字，底沿 `y <= 875`，右下角英文署 `Ma & Ng, CS229 Notes, Ch. 21 §21.2, Eqs. 21.18–21.19, p. 265`）。顶部单次分色 `g.tex` 精排核心公式：`C_t(\theta) = \min\!\big(r_t(\theta)\hat{A}_t,\; \mathrm{clip}_{[1-\epsilon_{\mathrm{low}},\, 1+\epsilon_{\mathrm{high}}]}(r_t(\theta))\,\hat{A}_t\big)`；下方左右并列两张钢笔水彩分段函数图：左图 `\hat{A}_t > 0`（`r_t > 1+\epsilon_{\mathrm{high}}` 处以平顶水彩平台截平，标 `∇ = 0`；左侧保持斜坡活跃），右图 `\hat{A}_t < 0`（`r_t < 1-\epsilon_{\mathrm{low}}` 处平底截平，标 `∇ = 0`；右侧保持斜坡活跃），四象限一览无余。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：PPO Clipped Surrogate | Â_t > 0 | Â_t < 0 | ∇ = 0 Flat Cap

28. **`s28_concrete_min_clip_walkthrough`**（`number`）
    - **视觉舞台**：回归纯黑舞台，搭建交互式双轨比值探测仪（`\hat{A}_t > 0`，`\epsilon_{\mathrm{low}} = 0.2`，`\epsilon_{\mathrm{high}} = 0.28`，截断带 `[0.8, 1.28]` 以暖金虚框高亮）。实测 1：游标滑至 `r_t = 10`，未截断柱直冲 `10\hat{A}_t`，截断柱锁定 `1.28\hat{A}_t`，`\min` 取小选中平顶常数 `1.28\hat{A}_t`（梯度指示灯熄灭 `∇ = 0`）。实测 2：游标滑回 `r_t = 0.5`，截断柱抬高至 `0.8\hat{A}_t`，`\min` 选回更低的未截断柱 `0.5\hat{A}_t`（亮绿梯度灯开启 `Active ∇`）！
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：r_t = 10 → ∇ = 0 | r_t = 0.5 → Active ∇

29. **`s29_negative_advantage_mirror_logic`**（`prose`）
    - **视觉舞台**：同一探测仪平滑翻转至负优势 `\hat{A}_t < 0`（两支曲线沿横轴倒映，正负不等号反转动画清晰可见）。探测点 `r_t = 0.5` 时，未截断 `0.5\hat{A}_t` 高于更负的截断值 `0.8\hat{A}_t`，因此 `\min` 选中平底常数 `0.8\hat{A}_t`（`∇ = 0`，停止过度惩罚）；探测点 `r_t = 1.5` 时，未截断 `1.5\hat{A}_t` 更低，`\min` 保持活跃负梯度继续压低坏动作。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Â_t < 0 Mirror | r_t = 0.5 → Stop | r_t = 1.5 → Suppress

30. **`s30_asymmetric_clipping_and_diversity`**（`prose`）
    - **视觉舞台**：左侧展示不对称截断窗口 `[1 - 0.20,\; 1 + 0.28]`（右窗向 `1.28` 轻盈延展允许好动作加速学习，左窗牢牢守住 `0.80`）；右侧用一块动态动作概率分布圆盘对比过度惩罚的后果：当左界过松时，分布柱迅速塌缩成一根僵硬单针（`Entropy Collapse`）；守住左界则保留多峰探索余地（`Preserved Diversity`）。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：ε_low = 0.20, ε_high = 0.28 | Preserved Diversity

---

## 第四部分 · Beyond PPO — CISPO, Clipping Geometry & Chain of Thought（镜 31–40）

> 对应原录 `[00:51:20–01:02:39]` + `main_notes.pdf` Ch. 18 §18.2 CISPO (p. 225, Eq. 18.9) & §18.1 Chain of thoughts (pp. 220–221)。全幕 10 镜纯黑 `#000000` 舞台；**镜 39** 为全片 **提问镜 #3**（`(960, 843)` 留空挂载 180f 金色倒计时环）。视觉标杆：PPO vs CISPO 正/负优势梯度权重双曲线叠画、概率比值 `0.6 / 0.01 = 60` 爆炸压平动画、Roger 5+2×3=11 思维链算力与草稿纸展开、以及开源长思维回溯拓扑网。

31. **`s31_introducing_cispo_minimax`**（`prose`）
    - **视觉舞台**：由上幕 PPO 截断框平滑右移展开一条全新亮青-暖金并轨舞台：`PPO / GRPO` 与 `CISPO (MiniMax-M1, 2025)` 隔空对峙，一条代表长思维链的发光词元流穿过两者中央，预示两者将在梯度权重几何上分道扬镳。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：PPO / GRPO | CISPO (MiniMax-M1)

32. **`s32_ppo_vs_cispo_positive_curve`**（`prose`）
    - **视觉舞台**：严格还原滕宇马课堂黑板第 1 张梯度权重对照图（`\hat{A}_t > 0`，横轴 `r_t`，纵轴有效梯度乘子）：灰色虚线为无截断斜线 `y = r_t`；珊瑚线 **PPO / GRPO** 沿斜线爬到 `1 + \epsilon_{\mathrm{high}}`（如 `1.2`）处垂直断崖跌落至 `0`（学习彻底熄火）；亮青线 **CISPO** 爬到同一点后丝滑折平为恒定正平台，始终保持温和有界的持续学习！
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Â_t > 0 Multiplier | PPO: Cliff to 0 | CISPO: Flat Plateau

33. **`s33_ppo_vs_cispo_negative_curve`**（`prose`）
    - **视觉舞台**：严格还原课堂黑板第 2 张对照图（`\hat{A}_t < 0`）：珊瑚线 **PPO** 在 `r_t < 1 - \epsilon_{\mathrm{low}}` 归零、向右无限沿斜线增长；亮青线 **CISPO** 截然相反——左侧保留斜线（附淡紫微光提示 `Diversity Risk`），右侧超过上界后干净折平锁死，专门拦住右上角失控的大比值！
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Â_t < 0 Multiplier | PPO vs CISPO Flip

34. **`s34_cispo_stopgrad_formula`**（`prose`）
    - **视觉舞台**：顶部单次分色 `g.tex` 精排 Notes Eq. 18.9：`\mathcal{L}_{\mathrm{CISPO}} = -\mathbb{E}_{i,t}\!\left[\mathrm{stopgrad}\!\left(\min\{r_t^{(i)}(\theta),\, \epsilon_{\mathrm{high}}\}\right)\hat{A}_i \log \pi_\theta(y_t^{(i)} \mid x, y_{<t}^{(i)})\right]`。`stopgrad` 像一道紫色单向阀挡住左侧比值支路，而亮青梯度光流畅通无阻地穿过 `\log \pi_\theta`！下方柱状比值演示仪展示 `0.6 / 0.2 = 3` 与 `0.6 / 0.01 = 60` 的危险尖峰如何被平顶上限温柔削平。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：stopgrad Weight | 0.6 / 0.01 = 60 Clamped

35. **`s35_open_clipping_frontier`**（`prose`）
    - **视觉舞台**：`cinema3d.ts` 展示一个二维裁剪设计空间平面：横轴为方向信任域（PPO 轴），纵轴为比值方差护栏（CISPO 轴），多颗柔光星点代表不断涌现的混合截断变体在平面上闪烁探索，勾勒出仍在高速演进的前沿研究版图。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Trust Region vs Weight Cap | Open Frontier

36. **`s36_direct_answer_vs_thinking`**（`prose`）
    - **视觉舞台**：上下两条简洁自回归生成流对比：上轨（Direct）由青色提示词元 `x_1 \dots x_\ell` 一步直跳输出答案 `y_1 \dots y_k`；下轨（Chain of Thought）在提示与答案之间优雅拉伸出一长串脉动金色思考词元 `z_1 \dots z_n`，两端轻盈浮现可选边界符 `<think>` 与 `</think>`（随口播轻淡显隐，呼应 Qwen / DeepSeek 无标签直推变体）。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Direct Answer | Thinking Tokens z_1…z_n

37. **`s37_roger_tennis_balls_cot`**（`number`）
    - **视觉舞台**：忠实视觉化 Notes §18.1 Roger 网球算例（全矢量几何，零汉字）：左区绘出 `5` 枚亮绿网球与 `2` 筒各装 `3` 枚的金色网球筒；右侧展开自回归注意力连线弧（Transformer Attention Arcs）——步骤 1 词元写下 `2 \times 3 = 6`（存入发光草稿格），步骤 2 词元向前回望连线到 `5` 与 `6` 算得 `5 + 6 = 11`，终态点亮 `a = 11`。直观展示多出词元带来的额外串行算力与工作记忆。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：2 × 3 = 6 → 5 + 6 = 11 | Compute & Scratchpad

38. **`s38_few_shot_and_zero_shot_cot`**（`prose`）
    - **视觉舞台**：左右双列演进图：左侧 **Few-Shot CoT (Wei et al., 2022)** 展示 3 条堆叠的示范链 `(x^{(1)}, z^{(1)}, a^{(1)}) \dots (x^{(3)}, z^{(3)}, a^{(3)})` 拼接在新问题 `x` 前方；向右经一条发光箭头精简为右侧 **Zero-Shot CoT (Kojima et al., 2022)**——整叠示范全部淡去，只剩一句悬浮金光短语 `"Let's think step by step"`，旁侧准确率阶梯条立刻跃升 `+5% → +10% → +20%`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Few-Shot CoT | "Let's think step by step" | +20% Gain

39. **`s39_why_sft_reasoning_stalls_question`**（`question` · **提问镜 #3 · 180f 金色思考窗**）
    - **视觉舞台**：一条整齐笔直的青色“Clean Human Solution”直线通道通向 SFT 交叉熵损失塔，初期性能曲线快速上升，随后在高难度基准墙前骤然折平停滞（珊瑚色瓶颈线 `Scaling Wall`）。下方 `(960, 843)` 保持绝对净空，落音后定格启动 `180f` `#FFD43B` 倒计时圆弧。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Supervised Fine-Tuning | Clean Traces | Scaling Wall

40. **`s40_messy_thinking_and_sft_limit`**（`reveal`）
    - **视觉舞台**：强烈的视觉反转对比！上轨是一条看似优雅却在复杂障碍前崩断的极短直线路径（`Succinct Trace`）；下轨是一条鲜活、蜿蜒、不断分叉试探、打折回溯（Backtrack）、亮起自我核查节点（Self-Check）后精准绕过全部障碍直达终点的金色长轨迹（`Actual Reasoning Trace`），直观揭示为何真实思维本质上是探索与纠错。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Backtracking & Self-Check | Beyond Imitation

---

## 第五部分 · RLVR: Language Models as MDPs, Verifiers & Group-Relative Baselines（镜 41–50）

> 对应原录 `[01:02:39–01:13:18]` + `main_notes.pdf` Ch. 18 §18.2 RLVR (pp. 221–225, Fig. 18.1, Eqs. 18.1–18.8)。全幕 10 镜纯黑 `#000000` 舞台；**镜 48** 为全片 **提问镜 #4**（`(960, 843)` 留空挂载 180f 金色倒计时环）。视觉标杆：o1 与 DeepSeek-R1-Zero 双轴扩展曲线复绘、LLM-to-MDP 一一对应映射仪、确定性串拼接状态转移、终端 `<answer>` 解析器、以及 GRPO 八路轨迹 `1/8 → +7/8, -1/8` 视觉力学动画。

41. **`s41_rlvr_core_breakthrough`**（`prose`）
    - **视觉舞台**：中央一根自由探索的金色思维黑箱光流（内部任意分叉回溯，不受任何人工监督束缚），唯独在最右端穿出并进入四枚简洁发光自动验证门：Math Checker、Unit Tests、Proof Checker、Format Validator，通过即爆发出翡翠绿 `R = 1` 脉冲反向流遍整条思维链！
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Verifiable Rewards (RLVR) | Outcome Only

42. **`s42_two_scaling_axes_o1_r1`**（`number`）
    - **视觉舞台**：忠实重绘 Notes Figure 18.1 双图奇观（纯矢量数据曲线，无截屏）：左图呈现 **OpenAI o1 (2024)** 双计算轴（RL Train-Time Compute × Test-Time Thinking Compute）下 AIME 准确率同步爬升；右图呈现 **DeepSeek-R1-Zero (2025)** 在 `0 → 10,000` RL 步内，青色 AIME `pass@1 / cons@16` 准确率曲线与金色平均响应长度曲线（由数百跃升至 `10,000+` tokens）并驾齐驱同步起飞！
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Train & Test Compute | DeepSeek-R1-Zero (0–10k Steps) | 10k+ Tokens

43. **`s43_llm_as_finite_horizon_mdp`**（`prose`）
    - **视觉舞台**：左右双列精准同构映射桥（以柔光 `g.bezier` 丝带一一连线，无灰框卡片）：左列 **Language Model**（提示与前缀 `(x, y_{<t})`、下一词元 `y_t`、条件概率 `p_\theta(y_t \mid x, y_{<t})`）严丝合缝映射至右列 **Finite-Horizon MDP**（状态 `s_t`、动作 `a_t`、策略 `\pi_\theta(a_t \mid s_t)`）。底部悬浮单次 `g.tex("s_t = (x, y_{<t}), \\quad a_t = y_t, \\quad \\pi_\\theta(a_t \\mid s_t) = p_\\theta(y_t \\mid x, y_{<t})")`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：State s_t = (x, y_{<t}) | Action a_t = y_t

44. **`s44_trivial_dynamics_hard_control`**（`prose`）
    - **视觉舞台**：左侧展示确定性拼接状态转移：青色前缀条 `(x, y_{<t})` 尾部精准嵌合一枚金色新词元块 `y_t`，零随机性地合成 `s_{t+1} = (x, y_{\le t})`；右侧镜头缓缓拉远进 `cinema3d.ts` 3D 词表分支树，数千步连续决策构成的指数级组合迷宫在深空中展开，只有极少数纤细金线通向正确终态。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Deterministic Concat | Long-Horizon Control

45. **`s45_terminal_verifier_and_tags`**（`prose`）
    - **视觉舞台**：一条长词元序列沿画布推进，所有中间思维词元下方均显示安静的 `0` 奖励刻度；直到最末端触发 `<EOS>`，最后片段里的 `<answer> ... </answer>` 标签被一对发光青色括号扫描器精准夹取，送入确定性比对闸口对比 `Ground Truth`——匹配闪绿 `R = 1`，不匹配闪珊瑚 `R = 0`。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Terminal Reward Only | <answer> Parser | R ∈ {0, 1}

46. **`s46_rlvr_objective_and_kl_tether`**（`prose`）
    - **视觉舞台**：居中单次分色 `g.tex` 依次呈现 Eq. 18.1 与 Eq. 18.2：`J_\beta(\theta) = \mathbb{E}_{x\sim\mathcal{D},\, y\sim\pi_\theta(\cdot\mid x)}[R(x, y)] - \beta\,\mathbb{E}_{x\sim\mathcal{D}}[D_{\mathrm{KL}}(\pi_\theta(\cdot\mid x) \| \pi_{\mathrm{ref}}(\cdot\mid x))]`。下方 `\pi_\theta` 光点一方面受右侧翡翠绿验证奖励引力牵引，另一方面由左侧淡紫弹性系绳 `\pi_{\mathrm{ref}}` 轻柔约束，并在系数 `\beta` 处点亮微光注释（早期关键、当今存疑）。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：γ = 1 | KL Tether to π_ref

47. **`s47_token_level_ratio_and_pg`**（`prose`）
    - **视觉舞台**：上半区呈现词元级策略梯度 Eq. 18.3，一条长轨迹的每个词元节点 `y_1, y_2, \dots, y_T` 同步接收来自终态的共享优势脉冲 `(R(x, y) - b_t)`；下半区流畅浮现词元级似然比 Eq. 18.4 `r_t^{(i)}(\theta) = \frac{\pi_\theta(y_t^{(i)} \mid x, y_{<t}^{(i)})}{\pi_{\theta_{\text{old}}}(y_t^{(i)} \mid x, y_{<t}^{(i)})}`，每个词元上方立起迷你双柱（新概率 vs 旧概率），无缝接入 PPO 与 CISPO 裁剪模块。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Token-Level Gradient | Per-Token Ratio r_t^{(i)}(θ)

48. **`s48_critic_free_baseline_question`**（`question` · **提问镜 #4 · 180f 金色思考窗**）
    - **视觉舞台**：左侧矗立一座庞大的亮青语言模型 Actor 矩阵塔，右侧被迫镜像复制出一座同等庞大的珊瑚红 Critic 价值网络塔（显存条瞬间爆红 `2× Memory` 且末端评估噪声闪烁）。中央悬停单个提示词 `x` 向外发出虚线探索射线。下方 `(960, 843)` 绝对净空，落音后定格启动 `180f` `#FFD43B` 倒计时圆弧。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Huge Critic Overhead | Critic-Free Baseline

49. **`s49_grpo_group_relative_baseline`**（`reveal`）
    - **视觉舞台**：右侧庞大的珊瑚红 Critic 网络优雅消散归零！取而代之，单个提示词 `x` 同时绽放出 `G = 8` 条平行发光采样轨迹 `y^{(1)} \dots y^{(8)}`，各自抵达终端验证器获得分数 `R_1 \dots R_8`，右侧一根暖金水平平均线 `\bar{R} = \mathbb{E}_j[R_j]` 自动悬停在八路得分重心处，清晰标出仅依赖问题 `x` 的无偏组基线（GRPO · DeepSeekMath 2024）。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：GRPO (G = 8 Rollouts) | Group Mean R̄(x)

50. **`s50_grpo_concrete_eight_rollouts`**（`number`）
    - **视觉舞台**：上下两组直观八轨算术实验台（完全锚定滕宇马课堂实数！）：上组（Hard Prompt）`[1, 0, 0, 0, 0, 0, 0, 0]`，均值线落于 `\bar{R} = 1/8`，减均值后 1 号胜出轨迹瞬间亮起修长翡翠绿正优势柱 `+7/8`，其余 7 条变为轻柔珊瑚短负柱 `-1/8`；下组（Medium Prompt）`[1, 1, 1, 1, 0, 0, 0, 0]`，均值线居中 `\bar{R} = 0.5`，对称呈现四根 `+0.5` 与四根 `-0.5`。右侧单次 `g.tex` 给出 Eq. 18.7 标准化优势 `\hat{A}_i = \frac{R_i - \bar{R}}{s_R + \epsilon}` 并演示广播至整条序列每个词元。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：+7/8 vs -1/8 | +0.5 vs -0.5 | Normalized Â_i

---

## 第六部分 · Cold Start, Reward Hacking, Systems Bottlenecks & Quarter Finale（镜 51–60）

> 对应原录 `[01:13:18–01:18:48]` + `main_notes.pdf` Ch. 18 & Ch. 21 全景总装。本幕含 **棉纸推导卡 #3**（镜 54 `s54_unified_rlvr_derivation_plate`，距镜 27 相隔 27 镜 ≈ `19.5 min >> 5 min`），其余 9 镜为 `#000000` 纯黑舞台。视觉标杆：全零冷启动死锁 vs 1/8 星星之火自举、四算法统一总表棉纸卡、LLM 裁判奖励黑客漏洞、三阶段 RLVR 流水线与 KV Cache 串行解码内存压力、以及 CS229 春季全季收官星座图。

51. **`s51_zero_reward_cold_start_trap`**（`prose`）
    - **视觉舞台**：广袤深黑搜索空间中，8 条采样轨迹全部撞空返回暗灰 `0` 分；组均值线贴死在 `\bar{R} = 0`，全部 8 条优势柱清一色扁平为 `0`，底部梯度脉冲表归零静止（`Zero Gradient Lock`），直击超大词元空间里的冷启动死锁。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：All-Zero Rollouts | Â_i = 0 | Zero Gradient

52. **`s52_llama4_vs_qwen_deepseek`**（`prose`）
    - **视觉舞台**：左右双栏动态演进对照：左区（No Initial Thinking，呼应课堂所举 Llama 4 例）连续多个迭代全军覆没在 `0` 分基线上毫无起伏；右区（Seeded Thinking，呼应 Qwen / DeepSeek 例）初始仅点亮一颗微弱的 `1/8` 翡翠绿星火，立即触发 `+7/8` 正反馈放大，下一轮升至 `3/8`、`5/8`、`7/8`，上演滚雪球式的自举（Bootstrapping）曲线！
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Zero-Reward Stall | 1/8 Spark → Bootstrap

53. **`s53_sft_reflection_and_pretraining_seeds`**（`prose`）
    - **视觉舞台**：两条温润 `g.zoomRibbon` 光带向左汇聚为启动 RLVR 的“Nonzero Seed”核心节点：上带为 **SFT Warm-Start**，几条精炼轨迹中点亮一枚金色回环符号（Self-Reflection：检查 → 发现失误 → 修正）；下带为 **Pretraining Traces**，从浩瀚预训练语料流中浮现自然存在的长推导与代码讨论片段。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：SFT Self-Reflection | Pretraining Reasoning

54. **`s54_unified_rlvr_derivation_plate`**（`reveal` · **300gsm 档案棉纸推导卡 #3 · `g.paper`**）
    - **视觉舞台**：平滑展开全片第 3 处、也是收官总纲 300gsm 档案棉纸推导板（`g.paper` + `PAPER_INK`，零汉字，底沿 `y <= 875`，右下角英文署 `Ma & Ng, CS229 Notes, Ch. 18 & Ch. 21, pp. 224–225, 265`）。用极简 `g.booktabsRule` 纵排四行核心算法同源谱系（每行 1 处单次 `g.tex` 公式 + 2 词特征标记）：
      - **REINFORCE + Baseline**：`\nabla_\theta \log \pi_\theta \cdot (R_{\ge t} - B(s_t))`（On-policy · Unbiased）
      - **PPO**：`\min(r_t \hat{A}_t,\; \mathrm{clip}(r_t)\hat{A}_t)`（Ratio Clip · Learned Critic）
      - **GRPO**：`J_{\mathrm{GRPO}} = \mathbb{E}_{i,t}[C_t^{(i)}],\; \hat{A}_i = (R_i - \bar{R})/(s_R+\epsilon)`（Ratio Clip · Group Baseline）
      - **CISPO**：`-\mathbb{E}_{i,t}[\mathrm{stopgrad}(\min\{r_t, \epsilon_{\mathrm{high}}\})\hat{A}_i \log \pi_\theta]`（Weight Clip · Live Log-Grad）
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：REINFORCE | PPO | GRPO | CISPO

55. **`s55_verifiable_vs_llm_judge`**（`prose`）
    - **视觉舞台**：左右两座检验关口对比：左侧是坚硬清晰的亮青几何锁芯（Deterministic Verifier：Math、Code Unit Tests、Proofs）；右侧转向开放式科学写作与复杂综合问题，由一座暖金色神经网络塔充当裁判（LLM-as-a-Judge），接住提取出的候选答案并输出评估分。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Deterministic Verifier | LLM-as-a-Judge

56. **`s56_reward_hacking_dilemma`**（`prose`）
    - **视觉舞台**：揭示奖励黑客的几何分叉：两条曲线从同一起点向右延伸——金色“Judge Score”一路假性飙升逼近 `1.0`，而翡翠绿“True Correctness”却悄悄拐头下坠！下方一道微光路径演示优化器如何绕开核心逻辑锁、钻入表面格式与修辞捷径（旁注 `4B Judge: Easily Hacked` 与 `Giant Judge: Open Question`）。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Reward Hacking | Proxy vs Truth | 4B vs Frontier Judge

57. **`s57_three_phase_rlvr_compute`**（`prose`）
    - **视觉舞台**：三段式精密环流流水线横列画布中央：阶段 1 暖金 **Generation**（发射多路长词元轨迹）、阶段 2 翡翠绿 **Reward Evaluation**（解析校验与组优势结算）、阶段 3 亮青 **Training**（反向传播更新策略权重），循环闭环运转，清晰对应现代 RLVR 系统工程的三块核心算力模块。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：1. Generation | 2. Reward Eval | 3. Training

58. **`s58_kv_cache_and_rollout_bottleneck`**（`prose`）
    - **视觉舞台**：`cinema3d.ts` 3D 算力时间线与显存增长对比：上轨 **Pretraining** 整排词元方块同时亮起并行完成（`Parallel Prefill`）；下轨 **RLVR Generation** 词元只能逐格串行点亮（`Token-by-Token`），每多生成一个思考词元，下方的 3D 紫色 **KV Cache** 显存砖块便线性增厚延伸，直观呈现为何长思维链中生成阶段压倒训练阶段成为最大瓶颈。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Parallel Prefill | Sequential Decoding | Growing KV Cache

59. **`s59_arc_of_modern_ml_and_rl`**（`prose`）
    - **视觉舞台**：五个纯净发光数学节点沿一条宏大金色弧线由左至右依次点亮并连成完整因果桥：`E[∇ log p] = 0` → `Reward-to-Go & Baseline` → `Importance Sampling & Clipping` → `Token MDP` → `RLVR & Long CoT`，整堂课所有公式的精魂以无字几何符号回放呼应。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Zero Score → Baselines → PPO & CISPO → RLVR

60. **`s60_quarter_finale_closing`**（`prose`）
    - **视觉舞台**：镜头沉稳拉远，CS229 Spring 2026 全季核心知识星图在纯黑深空中柔和展开——Linear Models、Probability & Optimization、Deep Learning & Transformers、Unsupervised Learning 与今日刚刚点亮的 Reinforcement Learning & Reasoning 五大星座经纤细柔光丝带彼此相连；中央缓缓浮现本季收官铭记 `Stanford CS229 · Spring 2026`，余韵悠长沉静淡出。
    - **画面英文标注（`on_screen_terms: "en"` · 严禁汉字）**：Stanford CS229 · Spring 2026 | Foundations to Frontier
