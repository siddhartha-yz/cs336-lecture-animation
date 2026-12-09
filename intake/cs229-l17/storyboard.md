# 分镜 · CS229 L17（Reinforcement Learning I: MDPs, Bellman Optimality & Policy Gradient Foundations）

> **体量与风格**：6 幕 · 60 镜（`s01..s60`，每幕 10 镜）· 60 fps · **CS229 Master Edition 英文教授原声 `gemini:Orus`**（`Vertex AI gemini-3.8-flash-tts`，~155 词/分，全片 ~6,710 英文词，目标片长 `42–46 min` `master`）+ **100% 纯英文零中文画布（`on_screen_terms: "en"`）** + 外挂双语字幕（`subtitle_mode: "external"`，`--no-subtitles` 无硬字幕母片 + Cloud STT 后置导出 `.en.srt`/`.zh.srt`/`.zh.vtt` 软封装）。100% 锚定 Stanford CS229 Spring 2026 Lecture 18（Tengyu Ma，`01:16:18` · 2,449 行人工 CC）与官方 Spring 2026 讲义 `main_notes.pdf`（Ch. 19 pp. 227–243 & Ch. 21 §21.1–21.2 pp. 258–263）。
>
> **True 3B1B v4 视觉与排版硬纪律（Locked · Zero-Chinese-On-Screen）**：
> - **ZERO 画面中文（`on_screen_terms: "en"` / `[V4-NO-ON-SCREEN-CJK]`）**：1920×1080 视频画布与全部 300gsm 档案棉纸卡片内**严禁出现任何汉字**！画面仅保留纯几何动画、单次 `g.tex` 公式与极稀疏 1–3 英文词物件标注；中文 100% 仅存于外挂/软封装字幕。
> - **0 抖动锁定 2D 相机（`[V4-BREATHE-JITTER]`）**：`breatheCam()` 永久默认 `ampScale = 0`, `ampY = 0`，严禁在静态阅读帧引入任何正弦微晃（`60-frame static-shimmer = 0`）。
> - **4× 无 Hinting 文字引擎（`draw.ts`）**：所有英文短标与公式按 4× 超采样离屏精灵绘制，零锯齿、零像素跳格。
> - **ZERO 底部三栏横幅 / 顶部 PPT 标题栏 / `g.glass()` / 长解说句（`[V4-TEXT-CLUTTER]`）**：禁止 `header(...)`、`bilingualAnchor()`、角标药丸与超过 48 字符的非纸卡句子。
> - **底沿净空与四处提问镜**：全片图形、公式、标注严守 `x ∈ [48, 1872]`、`y <= 880`，`y = 890..1080` 纯黑留空；四处提问镜 **`s18`**、**`s26`**、**`s37`**、**`s44`** 在 `(960, 843)` 为 `180f / 3.0s` `#FFD43B` 金色倒计时圆弧留足净空（口播结束前严禁提前旋转）。
> - **三处 300gsm 档案棉纸推导卡（`g.paper` + `PAPER_INK` · 严守间距 `>= 5 min`）**：
>   1. **Plate #1 · Act 1 · `s07`**（~5 min）：`Markov Decision Process & Discounted Return`（`Ma & Ng, CS229 Notes, §19.1, pp. 228–229`）
>   2. **Plate #2 · Act 3 · `s22`**（~16 min，间距 15 镜 ≈ 11 min）：`Bellman Optimality: Value vs. Policy Iteration`（`Ma & Ng, CS229 Notes, §§19.1–19.2, pp. 230–232`）
>   3. **Plate #3 · Act 6 · `s52`**（~38 min，间距 30 镜 ≈ 22 min）：`REINFORCE & Baseline Policy Gradient Theorem`（`Ma & Ng, CS229 Notes, §21.1, pp. 259–263`）

---

## Act 1 · Sequential Decision Making & The Markov Decision Process（`s01`–`s10`）

> 对应原录 `[00:00:05–00:35:28]` + `main_notes.pdf` Ch. 19 intro & §19.1 pp. 227–229。含 **Plate #1**（`s07`）；其余 9 镜为纯黑 `#000000` 丝绒几何舞台。

1. **`s01`**（`prose`）
   - **视觉舞台**：纯黑丝绒底中央展开双轨发光数学流带：左轨亮青 `#19B5FE` 极简多关节机械臂与 1D 导航轨（`Robotics`），右轨柔和低亮暖金 `#FFD43B` 链式推理节点序列（`Chain of Thought`），中央一条青金交汇的 `g.bezier` 主干指向核心焦点 `Policy Gradient`；底部 `y = 890..1080` 纯黑净空。
   - **画面英文标注**：Reinforcement Learning | Robotics | Policy Gradient

2. **`s02`**（`prose`）
   - **视觉舞台**：左右对比几何舞台：左侧单步静态映射 `x -> y` 瞬间终止；右侧展开多步级联时间轴 `t = 0, 1, 2, 3`，每步动作箭头弯折环境状态流形。两条从同一起点出发的路径对比：珊瑚 `#E84C5C` 贪心短视路径首步爬升最高却坠入深谷，亮绿 `#2EC492` 长期路径先克制下潜再越上远方高峰。
   - **画面英文标注**：Sequential Decisions | Myopic vs. Long-Term

3. **`s03`**（`prose`）
   - **视觉舞台**：城市街区抽象几何网格（纯矢量发光节点，无框线占位）：金色熟悉节点发出稳定柔和光环（`Exploitation`），青色未知节点环绕虚线不确定性圆盘（`Exploration`）。每次探测后不确定性圆盘平滑收缩，揭示更高远期回报峰，随后镜头聚焦回右侧长期轨迹主轴。
   - **画面英文标注**：Exploration | Exploitation

4. **`s04`**（`prose`）
   - **视觉舞台**：左侧监督学习成对映射 `(x, y)` 渐隐；右侧浮现 `cinema3d.ts` 3D 线框四足机器人在虚拟平地试错迈步：前移时沿轨迹释放亮绿 `+` 标量脉冲，倒地时闪过珊瑚 `-` 标量脉冲。上方形成平滑闭环交互流 `Agent -> Action -> World -> Reward -> Update`。
   - **画面英文标注**：Scalar Reward | Trial and Error

5. **`s05`**（`prose`）
   - **视觉舞台**：横贯画布中段的 1D 发光状态纸带 `1..20`，机器人几何光标坐落中段，第 `9` 格点亮金色目标光晕；下方平滑切换展示三类状态空间尺度标尺：1D 纸带 `S = {1, ..., 20}`、机械臂多关节角度向量、以及右侧极简 19×19 围棋网格旁悬浮单次 `g.tex("|\\mathcal{S}| \\approx 3^{361}")`。
   - **画面英文标注**：State Space S | Goal Cell 9

6. **`s06`**（`number`）
   - **视觉舞台**：聚焦纸带第 `6`、`7`、`8` 格：光标位于 `s = 7` 发出左移指令 `a = L`，从 `7` 绽放两条概率弧带——粗亮青弧指向 `6` 并标注 `0.9`，细淡金自环回落 `7` 并标注 `0.1`，其余格归零。顶部居中单次分色 `g.tex("P_{7,L}(6) = 0.9,\\quad P_{7,L}(7) = 0.1,\\quad \\sum_{s' \\in S} P_{sa}(s') = 1")`。
   - **画面英文标注**：Transition Dynamics | P(s' | s, a)

7. **`s07`**（`reveal` · **Cotton-Paper Plate #1**）
   - **视觉舞台**：平滑切入全片第 1 处 **300gsm 档案棉纸推导卡（`g.paper` + `PAPER_INK`）**，`x ∈ [140, 1780]`、`y ∈ [90, 840]`，右下角碳灰署 `Ma & Ng, CS229 Notes, §19.1, pp. 228-229`。上区钢笔细线绘制五元组单次 `g.tex("\\mathcal{M} = (S,\\; A,\\; \\{P_{sa}\\},\\; \\gamma,\\; R)")` 与水彩柔晕分层；中区绘制链式轨迹 `s_0 \xrightarrow{a_0} s_1 \xrightarrow{a_1} s_2 \xrightarrow{a_2} \cdots`；下区书写折扣总回报单次 `g.tex("R(s_0) + \\gamma R(s_1) + \\gamma^2 R(s_2) + \\cdots")`（100% 纯英文，零汉字）。
   - **画面英文标注**：Markov Decision Process | Discounted Return

8. **`s08`**（`prose`）
   - **视觉舞台**：回到纯黑舞台展示 1D 纸带奖励柱状条：`R(9) = +1` 亮绿高柱，其余格 `-0.1` 珊瑚浅槽；随后叠入一条金色平滑斜坡塑形奖励曲线，并在格 `2` 与格 `9` 间亮起青色虚线虫洞弧（`Tunnel 2 -> 9`），右侧二维几何场显示直奔目标被障碍墙阻断而绕行更优，直观揭示奖励塑形误导风险。
   - **画面英文标注**：Reward Shaping | Hidden Shortcut

9. **`s09`**（`number`）
   - **视觉舞台**：时间轴 `t = 0, 1, 2, ...` 上呈几何衰减的金色权重阶梯柱 `1, \gamma, \gamma^2, \gamma^3`（`\gamma = 0.99` 滑顺演示衰减包络），柱体面积向右无缝折叠汇入有限包络箱。上方单次分色 `g.tex("\\left|\\sum_{t=0}^{\\infty} \\gamma^t R(s_t)\\right| \\le M \\sum_{t=0}^{\\infty} \\gamma^t = \\frac{M}{1 - \\gamma}")`。
   - **画面英文标注**：Discount Factor | Bounded Return

10. **`s10`**（`prose`）
    - **视觉舞台**：多条不同颜色的历史轨迹从左侧汇聚到同一发光节点 `s_t`，经过 `s_t` 时历史路径优雅淡化为极暗灰影，向右分叉的未来概率扇完全一致（视觉呈现 Markov 无记忆性）。下方 1D 纸带所有左侧格子亮起向右青箭头、所有右侧格子亮起向左青箭头，居中单次 `g.tex("\\pi : S \\mapsto A")`。
    - **画面英文标注**：Markov Property | Policy π

---

## Act 2 · Value Functions & The Bellman Equation（`s11`–`s20`）

> 对应原录 `[00:39:38–00:55:27]` + `main_notes.pdf` §19.1 pp. 229–230。全幕纯黑丝绒舞台；**`s18`** 为全片第 1 处提问镜（`(960, 843)` 留空挂载 `180f` 金色圆弧）。

11. **`s11`**（`prose`）
    - **视觉舞台**：从起点状态节点 `s_0 = s` 向右绽放出数十条半透明青色随机展开轨迹，每条轨迹末尾结算折扣回报并向上汇聚取期望均值，在状态 `s` 上方升起一枚发光数值高度柱。居中上方单次分色 `g.tex("V^{\\pi}(s) = \\mathbb{E}\\!\\left[\\sum_{t=0}^{\\infty} \\gamma^t R(s_t) \\;\\middle|\\; s_0 = s,\\, \\pi\\right]")`。
    - **画面英文标注**：Value Function | Expected Return

12. **`s12`**（`prose`）
    - **视觉舞台**：`cinema3d.ts` 3D 价值曲线族：在同一状态轴 `S` 上悬浮多条半透明青蓝策略曲线 `V^{\pi_1}, V^{\pi_2}, V^{\pi_3}`，一道明亮暖金上包络线平滑贴合全部曲线最高点形成 `V^*(s)`。右上单次分色 `g.tex("V^*(s) = \\max_{\\pi} V^{\\pi}(s), \\qquad \\pi^* = \\arg\\max_{\\pi} V^{\\pi}")`。
    - **画面英文标注**：Optimal Value V* | Optimal Policy π*

13. **`s13`**（`reveal`）
    - **视觉舞台**：经典 3B1B 自相似几何递归魔术：一排无限递缩的金色方块序列 `1 + \gamma + \gamma^2 + \gamma^3 + \cdots` 居中排开；首块 `1` 向左平稳分离，余下无限尾段整体按比例 `1/\gamma` 缩放并与原序列完美重合！下方单次分色 `g.tex("V = 1 + \\gamma V \\;\\Longrightarrow\\; V = \\frac{1}{1 - \\gamma}")`。
    - **画面英文标注**：Self-Similar Recursion | Geometric Series

14. **`s14`**（`prose`）
    - **视觉舞台**：将展开的 MDP 期望时间线 `R(s_0) + \gamma R(s_1) + \gamma^2 R(s_2) + \cdots` 沿第 0 步与第 1 步之间切开：首项确定性常量 `R(s)` 亮绿抽离出期望括号，余项整体提取公因子暖金 `\gamma`，右侧时间线平移一格与未知随机后继 `s_1` 对齐。单次 `g.tex("V^{\\pi}(s) = R(s) + \\gamma\\,\\mathbb{E}\\!\\left[R(s_1) + \\gamma R(s_2) + \\cdots \\mid s_0 = s\\right]")`。
    - **画面英文标注**：Peel Step Zero | Immediate vs. Future

15. **`s15`**（`prose`）
    - **视觉舞台**：从状态 `s` 出发经动作 `a_0 = \pi(s)` 分叉出多条加权概率分支抵达全部可能后继 `s'`，每个 `s'` 节点亮起自身值柱 `V^\pi(s')`，沿边权 `P_{s\pi(s)}(s')` 加权回流汇入 `s`。居中单次分色 `g.tex("V^{\\pi}(s) = R(s) + \\gamma \\sum_{s' \\in S} P_{s\\pi(s)}(s')\\, V^{\\pi}(s')")`。
    - **画面英文标注**：Bellman Equation | One-Step Expectation

16. **`s16`**（`prose`）
    - **视觉舞台**：将 `n` 个状态（`0, 1, \dots, n-1`）的贝尔曼方程整齐排列并平滑变形为矩阵线性方程可视化——青色系数矩阵 `(I - \gamma P^\pi)` 乘以金色未知向量 `v^\pi` 等于绿色奖励向量 `r`，右端直接以高斯消元光束解出全部状态价值向量。单次 `g.tex("(I - \\gamma P^{\\pi}) V^{\\pi} = R")`。
    - **画面英文标注**：Linear System | n Equations, n Unknowns

17. **`s17`**（`prose`）
    - **视觉舞台**：从状态 `s` 向外展开多组按动作 `a \in A` 分色的过渡概率扇（青、金、紫），每组动作扇先汇总各自后继期望值，再由一道亮金 `max` 聚光弧锁定胜出动作分支并回传给 `s`。居中单次分色 `g.tex("V^*(s) = R(s) + \\max_{a \\in A}\\, \\gamma \\sum_{s' \\in S} P_{sa}(s')\\, V^*(s')")`。
    - **画面英文标注**：Bellman Optimality | Max Over Actions

18. **`s18`**（`question` · **提问镜 #1 · 180f 金色思考窗**）
    - **视觉舞台**：纸带上同时高亮两个遥远起点：左端青色起点 `s = 1` 与右端珊瑚起点 `s = 15`，各自向全状态空间伸出候选策略箭头云，两朵策略云在画布中上区交汇碰撞形成问号级张力（无文字问句，纯几何悬念）；下方 `(960, 843)` 绝对净空，口播落音后定格并匀速走完 `180f / 3.0s` `#FFD43B` 金色倒计时圆弧。
    - **画面英文标注**：Universal Policy π* | Any Initial State

19. **`s19`**（`reveal`）
    - **视觉舞台**：承接上镜两朵策略云骤然统一为同一套指向全局一致方向的亮金向量场 `\pi^*`！每格仅依当前状态贪心选取使期望 `V^*(s')` 最大的动作；右侧多曲线图确认 `V^{\pi^*}(s)` 逐点重合于 `V^*(s)` 上包络。单次分色 `g.tex("\\pi^*(s) = \\arg\\max_{a \\in A} \\sum_{s' \\in S} P_{sa}(s') V^*(s'), \\quad V^{\\pi^*}(s) = V^*(s) \\ge V^{\\pi}(s)")`。
    - **画面英文标注**：Greedy Extraction | Universal Optimality

20. **`s20`**（`prose`）
    - **视觉舞台**：左侧平滑平面代表线性贝尔曼方程可一步求逆，右侧 `cinema3d.ts` 3D 分段折面（多面体上包络）展示 `\max_{a \in A}` 引入的非线性折角，矩阵直逆光束被折角折射，随即亮起一条螺旋收敛的迭代动态规划轨迹指向不动点 `V^*`。
    - **画面英文标注**：Nonlinear Max | Fixed-Point Iteration

---

## Act 3 · Value Iteration, Policy Iteration, Model Learning & Continuous MDPs（`s21`–`s30`）

> 对应 `main_notes.pdf` §§19.2–19.5 pp. 230–243 + 原录 `[00:30:31–00:31:55]`, `[00:55:44–00:56:30]`。含 **Plate #2**（`s22`）与 **提问镜 #2**（`s26`）。

21. **`s21`**（`prose`）
    - **视觉舞台**：1D 纸带全格初始化为 `V(s) = 0`，随后以平滑波纹依次执行同步贝尔曼备份（全格同步抬升）与异步扫描对比（逐格波浪传播），每轮迭代柱高精准逼近金色虚线真值 `V^*`。上方单次分色 `g.tex("V(s) := R(s) + \\max_{a \\in A}\\, \\gamma \\sum_{s'} P_{sa}(s') V(s')")`。
    - **画面英文标注**：Value Iteration | Bellman Backup

22. **`s22`**（`reveal` · **Cotton-Paper Plate #2**）
    - **视觉舞台**：平滑切入全片第 2 处 **300gsm 档案棉纸推导卡（`g.paper` + `PAPER_INK`）**，`x ∈ [140, 1780]`、`y ∈ [90, 840]`，右下角碳灰署 `Ma & Ng, CS229 Notes, §§19.1-19.2, pp. 230-232`。左右对照排版：左列钢笔列出 Algorithm 4 Value Iteration（渐近收敛曲线逼近 `V^*`）；右列列出 Algorithm 5 Policy Iteration（线性求解 `V := V^\pi` 与贪心更新 `\pi` 交替，有限步精准锁定 `V^*, \pi^*`），中间以细书线 `booktabsRule` 分隔（100% 纯英文，零汉字）。
    - **画面英文标注**：Value Iteration | Policy Iteration

23. **`s23`**（`prose`）
    - **视觉舞台**：横轴呈现迭代深度标尺 `k = 1 \to 2 \to \dots \to \infty`（Algorithm 6 `VE(\pi, k)`）：左端 `k = 1` 亮青标注 `Value Iteration`，右端 `k = \infty` 亮金标注 `Policy Iteration`，下方小规模 vs 大规模状态空间计算代价双曲线交叉对比，直观展示何时线性求解占优、何时单步备份占优。
    - **画面英文标注**：k-Step Evaluation | Scale Trade-Off

24. **`s24`**（`prose`）
    - **视觉舞台**：倒立摆多轮试探轨迹流 `s_0 \to s_1 \to s_2 \cdots` 实时落入计数矩阵，格子内计数分子分母动态累加生成转移概率估计条，未访问格点以淡青均匀分布 `1/|S|` 填充；右侧绘出外循环闭环：`Rollout -> Count MLE -> Warm-Start VI -> Greedy \pi`。单次 `g.tex("\\hat{P}_{sa}(s') = \\frac{\\#(s, a \\to s')}{\\#(s, a)}")`。
    - **画面英文标注**：Model Learning | Empirical Counts

25. **`s25`**（`number`）
    - **视觉舞台**：`cinema3d.ts` 3D 物理控制陈列台：三个极简发光几何体依次展开自身连续状态维度向量——左侧倒立摆 `S = \mathbb{R}^4` `(x, \theta, \dot{x}, \dot{\theta})`、中景汽车 `S = \mathbb{R}^6` `(x, y, \theta, \dot{x}, \dot{y}, \dot{\theta})`、右侧 3D 直升机与无人机高度标尺 `S = \mathbb{R}^{12}`（位置 + 滚转/俯仰/偏航角与六维速度）。
    - **画面英文标注**：Continuous States | 4D · 6D · 12D

26. **`s26`**（`question` · **提问镜 #2 · 180f 金色思考窗**）
    - **视觉舞台**：左区展示连续光滑直线被离散网格强行截成锯齿状分段常数阶梯；右区 `cinema3d.ts` 网格维度从 1D（`100` 格）→ 2D（`10^4` 格）→ 3D（`10^6` 格）骤然爆裂为指数数字 `100^{10} = 10^{20}` 发光星海！单次 `g.tex("k^d = 100^{10} = 10^{20}")` 居中偏上，下方 `(960, 843)` 绝对净空留给 `180f` 金色倒计时圆弧。
    - **画面英文标注**：Discretization | Curse of Dimensionality

27. **`s27`**（`reveal`）
    - **视觉舞台**：锯齿离散网格柔和融解为一条连续发光物理模拟黑盒 `Simulator(s_t, a_t) -> s_{t+1}`：上方浮现牛顿物理引擎轨迹曲线，下方展示从 `n` 条轨迹经线性回归拟合的状态演化矩阵方程与高斯噪声云。单次分色 `g.tex("s_{t+1} = A s_t + B a_t + \\epsilon_t,\\quad \\epsilon_t \\sim \\mathcal{N}(0, \\Sigma)")`。
    - **画面英文标注**：Physics Simulator | Learned Dynamics

28. **`s28`**（`prose`）
    - **视觉舞台**：`cinema3d.ts` 3D 连续状态面散布 `n` 个随机采样锚点 `s^{(1)}, \dots, s^{(n)}`；每个锚点向各个离散动作射出 `k` 条次态采样虚线计算平均目标 `y^{(i)} = \max_a q(a)`，随后一张光滑参数曲面 `V(s) = \theta^T \phi(s)` 经最小二乘回归优雅贴合所有目标点。单次 `g.tex("\\theta := \\arg\\min_{\\theta} \\frac{1}{2} \\sum_{i=1}^{n} (\\theta^T \\phi(s^{(i)}) - y^{(i)})^2")`。
    - **画面英文标注**：Fitted Value Iteration | Linear Regression

29. **`s29`**（`prose`）
    - **视觉舞台**：展示部署推理流程：状态 `s` 向动作集 `A` 展开 `k|A|` 条采样分支；当噪声 `\epsilon_t \to 0` 时分支干净坍缩为单条确定性预测 `V(f(s, a))`；随后动作扇宽度急剧膨胀（象征高维动作/词表），采样计算条冲向红区凸显瓶颈。单次 `g.tex("\\mathbb{E}_{s'}[V(s')] \\approx V(f(s, a))")`。
    - **画面英文标注**：Action Extraction | Sampling Bottleneck

30. **`s30`**（`prose`）
    - **视觉舞台**：左侧价值表与显式动力学模块柔和淡出收纳；画布中央一道崭新的亮青神经网络直接从状态 `s` 映射到动作分布并直连回报反馈环，金色聚焦光束点亮全大写核心算法名 `REINFORCE`。
    - **画面英文标注**：Model-Free Pivot | REINFORCE

---

## Act 4 · Stochastic Policies & The Direct Policy Optimization Setup（`s31`–`s40`）

> 对应原录 `[00:35:28–00:39:38]`, `[00:56:22–01:04:27]` + `main_notes.pdf` §21.1 pp. 258–259。含 **提问镜 #3**（`s37`）。

31. **`s31`**（`number`）
    - **视觉舞台**：两条动作回报柱并立：左侧 `a_1` 高 `1.0`（青色），右侧 `a_2` 高 `2.0`（亮绿）。一根 `0.9 / 0.1` 混合概率滑杆在两柱间插值出加权均值 `1.1`（珊瑚虚线），无论概率如何调配，任何混合点都严格落于高柱 `2.0` 之下，直观证明必存在确定性最优策略。
    - **画面英文标注**：Deterministic Optimum | No Hedging Gain

32. **`s32`**（`prose`）
    - **视觉舞台**：左侧确定性策略 `s -> a` 为单根刚性箭头；随着过渡动画，箭头柔化展开为连续平滑的动作概率分布柱阵/密度曲线 `\pi(a | s)`，一颗采样发光粒子按概率密度从分布中跃出选定动作 `a`。单次 `g.tex("a \\sim \\pi(\\cdot \\mid s)")`。
    - **画面英文标注**：Stochastic Policy | Action Distribution

33. **`s33`**（`prose`）
    - **视觉舞台**：画布中央构建极简发光多层神经网络 `\pi_\theta`，左侧输入状态向量 `s`，右侧输出两个清晰接口光口：上口输入 `(s, a)` 直接返回标量密度 `\pi_\theta(a|s)`，下口直接随机采样输出动作 `a`（适配连续扭矩或超大词表）。单次 `g.tex("\\pi_{\\theta}(a \\mid s)")`。
    - **画面英文标注**：Neural Policy | Density & Sampling

34. **`s34`**（`prose`）
    - **视觉舞台**：极简黑盒环境交互图：环境内部 `P_{sa}` 与 `R` 以深雾微弱轮廓标示为 `Unknown Black-Box`，无需建立 `V` 表或 `Q` 表；神经网络 `\pi_\theta` 仅通过外部两条发光连线交互——发送动作 `a_t` 采样下一状态 `s_{t+1}`，并读取标量回报 `R(s_t, a_t)`。
    - **画面英文标注**：Model-Free RL | Black-Box Rollouts

35. **`s35`**（`prose`）
    - **视觉舞台**：一条长度 `T` 的有限时域发光轨迹带 `\tau = (s_0, a_0, \dots, s_{T-1}, a_{T-1}, s_T)` 横贯画面中段，左端起始分布 `\mu` 吐出 `s_0`，沿线每步标注折扣奖励 `\gamma^t R(s_t, a_t)` 并汇总成标量目标 `\eta(\theta)`。单次分色 `g.tex("\\eta(\\theta) = \\mathbb{E}\\!\\left[\\sum_{t=0}^{T-1} \\gamma^t R(s_t, a_t)\\right]")`。
    - **画面英文标注**：Finite Horizon τ | Objective η(θ)

36. **`s36`**（`prose`）
    - **视觉舞台**：`cinema3d.ts` 3D 参数优化地形曲面 `\eta(\theta)`：底部展示初始分布 `\mu(s_0)` 对 `V^{\pi_\theta}(s_0)` 加权平均汇聚为曲面高度，一枚亮金参数球 `\theta` 沿梯度箭头 `\nabla_\theta \eta(\theta)` 向局部山峰平稳攀升。单次 `g.tex("\\eta(\\theta) = \\mathbb{E}_{s_0 \\sim \\mu}\\!\\left[V^{\\pi_{\\theta}}(s_0)\\right]")`。
    - **画面英文标注**：Direct Optimization | Gradient Ascent

37. **`s37`**（`question` · **提问镜 #3 · 180f 金色思考窗**）
    - **视觉舞台**：左右对峙悬念画面：左半悬浮刚才证明的确定性最优高柱 `2.0`（`Deterministic Suffices`），右半悬浮强制要求随机分布的 `REINFORCE` 门户（`Stochastic Required`），两者之间一条脉冲张力弧闪动；下方 `(960, 843)` 保持绝对净空，落音后定格匀速走完 `180f / 3.0s` `#FFD43B` 金色倒计时圆弧。
    - **画面英文标注**：Deterministic vs. Stochastic | Why Randomize

38. **`s38`**（`reveal`）
    - **视觉舞台**：左侧绘制确定性策略随 `\theta` 变化的阶跃断崖函数（左段恒 `a_1`、斜率处处为 `0`，临界点垂直跳变至 `a_2`）；右侧同一 `\theta` 轴上随机策略平滑演进：`50/50 -> 40/60 -> 30/70 -> 10/90`，对应平滑可微的回报斜坡与清晰切线梯度箭头！
    - **画面英文标注**：Smooth Spectrum | 50/50 → 40/60 → 30/70

39. **`s39`**（`prose`）
    - **视觉舞台**：左右双方程对照结构：左侧固定高斯分布 `W \sim \mathcal{N}`，梯度符号 `\nabla_\theta` 轻盈穿透期望符号直达内部的 `f(\theta, W)`；右侧 RL 抽象式 `\eta(\theta) = \mathbb{E}_{\tau \sim P_\theta}[f(\tau)]`，`\theta` 被亮金高亮锁定在期望下标 `P_\theta` 上，而括号内 `f(\tau)` 纯灰无 `\theta`。
    - **画面英文标注**：Distribution Depends on θ | Fixed vs. Shifting

40. **`s40`**（`prose`）
    - **视觉舞台**：尝试把 `\nabla_\theta` 硬推进 `\mathbb{E}_{\tau \sim P_\theta}[f(\tau)]` 内部时直接闪烁归零 `0`；下方浮现 VAE 重参数化捷径路径，但在触碰未知非光滑黑盒 `f(\tau)` 与环境物理墙时发生阻断折射——明确为何必须另辟新路。
    - **画面英文标注**：No Gradient in f(τ) | Reparameterization Fails

---

## Act 5 · The Log-Derivative Trick & Deriving REINFORCE（`s41`–`s50`）

> 对应原录 `[01:04:27–01:14:25]` + `main_notes.pdf` §21.1 pp. 259–261。含 **提问镜 #4**（`s44`）。

41. **`s41`**（`prose`）
    - **视觉舞台**：纯黑中央方程变换动画：`\mathbb{E}_{\tau \sim P_\theta}[f(\tau)]` 优雅舒展为连续勒贝格积分 `\int P_\theta(\tau) f(\tau)\, d\tau`，外层积分符号 `\int \cdots d\tau` 以沉稳亮青高亮，标明积分测度本身完全不依赖参数 `\theta`。单次 `g.tex("\\eta(\\theta) = \\int P_{\\theta}(\\tau)\\, f(\\tau)\\, d\\tau")`。
    - **画面英文标注**：Explicit Integral | Fixed Measure dτ

42. **`s42`**（`prose`）
    - **视觉舞台**：暖金梯度算符 `\nabla_\theta` 丝滑滑入青色积分号内部，穿过不依赖 `\theta` 的 `f(\tau)`，精准停驻在概率密度 `P_\theta(\tau)` 之前。居中单次分色 `g.tex("\\nabla_{\\theta} \\eta(\\theta) = \\int (\\nabla_{\\theta} P_{\\theta}(\\tau))\\, f(\\tau)\\, d\\tau")`。
    - **画面英文标注**：Swap Gradient & Integral | Constant f(τ)

43. **`s43`**（`prose`）
    - **视觉舞台**：积分域下方展开浩瀚无垠的高维轨迹网格 `\tau`，展示直接求积完全不可计算；将积分内项 `\nabla_\theta P_\theta(\tau)` 以珊瑚虚线框出，对比右侧采样蒙特卡洛所需形式 `P_\theta(\tau) \cdot [\text{vector}]`，凸显缺少裸概率密度 `P_\theta(\tau)` 的核心卡点。
    - **画面英文标注**：Intractable Integral | Missing Density P_θ

44. **`s44`**（`question` · **提问镜 #4 · 180f 金色思考窗**）
    - **视觉舞台**：中央上方悬浮带空白插槽的关键等式单次 `g.tex("\\nabla_{\\theta} P_{\\theta}(\\tau) = P_{\\theta}(\\tau) \\cdot \\; ?")`（注：公式仅作几何占位方框 `\square` 避免多余问号符号冲突！更优雅：单次 `g.tex("\\nabla_{\\theta} P_{\\theta}(\\tau) = P_{\\theta}(\\tau) \\cdot \\square")`），左右箭头暗示从不可采样积分还原为期望采样；下方 `(960, 843)` 保持绝对净空，落音后定格匀速走完 `180f / 3.0s` `#FFD43B` 金色倒计时圆弧。
    - **画面英文标注**：Restore Sampling Form | Calculus Identity

45. **`s45`**（`reveal`）
    - **视觉舞台**：全片最惊艳的链式法则揭晓动画！上方链式法则 `\nabla_\theta \log P_\theta(\tau) = \frac{\nabla_\theta P_\theta(\tau)}{P_\theta(\tau)}` 展开，分母 `P_\theta(\tau)` 划弧飞向左侧与 `\nabla_\theta \log P_\theta(\tau)` 结合，直接填满积分中的占位方框，瞬间坍缩回紧凑的期望公式！单次分色 `g.tex("\\nabla_{\\theta} \\mathbb{E}_{\\tau \\sim P_{\\theta}}[f(\\tau)] = \\mathbb{E}_{\\tau \\sim P_{\\theta}}\\![(\\nabla_{\\theta} \\log P_{\\theta}(\\tau))\\, f(\\tau)]")`。
    - **画面英文标注**：Log-Derivative Trick | Score Function

46. **`s46`**（`prose`）
    - **视觉舞台**：策略 `\pi_\theta` 连续发射 `n` 条彩色轨迹束 `\tau^{(1)}, \dots, \tau^{(n)}`，每条轨迹算出一根方向向量 `\nabla_\theta \log P_\theta(\tau^{(i)})` 并按回报 `f(\tau^{(i)})` 伸缩长度，全部向量头尾合成取平均，指向真实梯度方向 `\nabla_\theta \eta(\theta)`。单次 `g.tex("\\nabla_{\\theta} \\eta(\\theta) \\approx \\frac{1}{n} \\sum_{i=1}^{n} (\\nabla_{\\theta} \\log P_{\\theta}(\\tau^{(i)}))\\, f(\\tau^{(i)})")`。
    - **画面英文标注**：Empirical Estimator | Unbiased Gradient

47. **`s47`**（`prose`）
    - **视觉舞台**：沿着轨迹链 `s_0 \to a_0 \to s_1 \to a_1 \cdots \to s_T`，逐节点交替释放概率因子并相乘：淡灰 `\mu(s_0)`、亮青 `\pi_\theta(a_0|s_0)`、珊瑚 `P_{s_0 a_0}(s_1)`、亮青 `\pi_\theta(a_1|s_1)`、珊瑚 `P_{s_1 a_1}(s_2)`……以颜色一目了然地区分策略项与未知环境项。单次 `g.tex("P_{\\theta}(\\tau) = \\mu(s_0) \\prod_{t=0}^{T-1} \\pi_{\\theta}(a_t \\mid s_t)\\, P_{s_t a_t}(s_{t+1})")`。
    - **画面英文标注**：Trajectory Likelihood | Alternating Chain

48. **`s48`**（`prose`）
    - **视觉舞台**：对数算符 `\log` 柔和扫过整条乘积链，所有乘号优雅舒展为加号，青色策略对数和与珊瑚色环境转移对数和自动分离为上下两行清晰求和项。单次分色 `g.tex("\\log P_{\\theta}(\\tau) = \\log \\mu(s_0) + \\sum_{t=0}^{T-1} \\log \\pi_{\\theta}(a_t \\mid s_t) + \\sum_{t=0}^{T-1} \\log P_{s_t a_t}(s_{t+1})")`。
    - **画面英文标注**：Log Turns Product to Sum | Clean Split

49. **`s49`**（`reveal`）
    - **视觉舞台**：梯度算符 `\nabla_\theta` 沿方程逐项滑过：触及淡灰 `\log \mu(s_0)` 与全部珊瑚色 `\log P_{s_t a_t}(s_{t+1})` 时，所有未知物理项优雅化作零并淡出消散！唯独亮青色策略对数梯度和清晰屹立于黑板正中。单次分色 `g.tex("\\nabla_{\\theta} \\log P_{\\theta}(\\tau) = \\sum_{t=0}^{T-1} \\nabla_{\\theta} \\log \\pi_{\\theta}(a_t \\mid s_t)")`。
    - **画面英文标注**：Physics Cancels Out | Autodiff Only

50. **`s50`**（`prose`）
    - **视觉舞台**：`cinema3d.ts` 参数空间向量场：策略采样出三条轨迹，高回报绿轨的分数向量乘以正大权重 `f(\tau)` 强劲拉动 `\theta` 向上，低回报珊瑚轨受弱权重或负权重反向推离，直观呈现「强化好轨迹、抑制差轨迹」的物理力学。上方单次分色 `g.tex("\\nabla_{\\theta} \\eta(\\theta) = \\mathbb{E}_{\\tau \\sim P_{\\theta}}\\![\\Big(\\sum_{t=0}^{T-1} \\nabla_{\\theta} \\log \\pi_{\\theta}(a_t \\mid s_t)\\Big) \\Big(\\sum_{t=0}^{T-1} \\gamma^t R(s_t, a_t)\\Big)]")`。
    - **画面英文标注**：Vanilla REINFORCE | Score × Return

---

## Act 6 · Causality, Variance-Reducing Baselines & Bridge to Modern LLM RL（`s51`–`s60`）

> 对应原录 `[01:14:29–01:16:18]` + `main_notes.pdf` §21.1–21.2 pp. 261–263。含 **Plate #3**（`s52`）。

51. **`s51`**（`prose`）
    - **视觉舞台**：左侧一座极暗庞大的指数分支树（`2^T` / `|V|^T` 象征 LLM 词表全枚举）被温和淡化收起；右侧仅点亮 `5` 到 `10` 条流畅的亮青采样轨迹束，直接汇聚计算经验梯度均值，右下角波动条展示可控方差与下一步方差缩减目标。
    - **画面英文标注**：Monte Carlo Rollouts | No Enumeration

52. **`s52`**（`reveal` · **Cotton-Paper Plate #3**）
    - **视觉舞台**：平滑切入全片第 3 处 **300gsm 档案棉纸推导卡（`g.paper` + `PAPER_INK`）**，`x ∈ [140, 1780]`、`y ∈ [90, 840]`，右下角碳灰署 `Ma & Ng, CS229 Notes, §21.1, pp. 259-263`。四级推导阶梯由上至下以钢笔细线衔接：(1) Log-Derivative (Eq. 21.3) → (2) Vanilla REINFORCE (Eq. 21.8) → (3) Reward-to-Go (Eq. 21.10) → (4) Baseline Policy Gradient (Eq. 21.11)，底部用暗金高光锁定最终定理（100% 纯英文，零汉字）。
    - **画面英文标注**：Policy Gradient Theorem | Unbiased Variance Reduction

53. **`s53`**（`prose`）
    - **视觉舞台**：演示归一化概率曲线 `\pi_\theta(a|s)` 随 `\theta` 微微右移：右侧概率上升（正梯度面积）、左侧概率等量下降（负梯度面积），正负面积完美抵消总和恒为 `0`！下方单次分色 `g.tex("\\mathbb{E}_{a_t \\sim \\pi_{\\theta}(\\cdot \\mid s_t)}\\![\\nabla_{\\theta} \\log \\pi_{\\theta}(a_t \\mid s_t)] = 0")`。
    - **画面英文标注**：Zero-Mean Score | Constant-Sum Probability

54. **`s54`**（`prose`）
    - **视觉舞台**：时间索引 `0, 1, \dots, t-1, t, \dots, T-1` 横排展开：动作分数节点 `a_t` 最初连向整条时间线，随着全期望定律证明推进，`j < t` 全部过去奖励连线平滑变为 `0` 并优雅熄灭，仅保留向右照亮未来的 `j \ge t` 亮金奖励流！单次分色 `g.tex("\\nabla_{\\theta} \\eta(\\theta) = \\sum_{t=0}^{T-1} \\mathbb{E}\\!\\left[\\nabla_{\\theta} \\log \\pi_{\\theta}(a_t \\mid s_t) \\sum_{j \\ge t} \\gamma^j R(s_j, a_j)\\right]")`。
    - **画面英文标注**：Causality | Reward-to-Go

55. **`s55`**（`prose`）
    - **视觉舞台**：承接上镜未来回报项，一条水平亮青基线标尺 `B(s_t)` 平稳切入回报柱群，证明模块展示条件于历史 `s_0, \dots, s_t` 时 `B(s_t)` 提至内层零均值分数期望之外、乘积恒零。单次分色 `g.tex("\\nabla_{\\theta} \\eta(\\theta) = \\sum_{t=0}^{T-1} \\mathbb{E}\\!\\left[\\nabla_{\\theta} \\log \\pi_{\\theta}(a_t \\mid s_t)\\, \\gamma^t (R_{\\ge t} - B(s_t))\\right]")`。
    - **画面英文标注**：State Baseline B(s) | Zero Bias

56. **`s56`**（`number`）
    - **视觉舞台**：精妙的向量尺度震撼对比（notes p. 262 fn. 3）：左半画布两条巨幅反向珊瑚箭头 `+1001 z` 与 `-998 z` 几乎撕裂画面（方差巨大，均值仅 `+1.5 z`）；扣去基线 `1000` 后，右半画布瞬间收敛为两根紧凑稳定的亮绿箭头 `+z` 与 `+2 z`，指向完全相同的均值 `+1.5 z` 而抖动暴跌百万倍！
    - **画面英文标注**：1001z / -998z → z / 2z | Variance Collapse

57. **`s57`**（`prose`）
    - **视觉舞台**：状态轴 `S` 上散布高高低低的未来回报样本点，一条平滑发光曲线 `B(s_t) \approx V^{\pi_\theta}(s_t)` 贯穿点云中心，上方高于曲线的残差泛亮绿（正向优势）、下方低于曲线的残差泛珊瑚（负向优势），纵然曲线微微偏移，平均梯度方向依然精确锁定真值。
    - **画面英文标注**：Baseline ≈ V(s) | Centered Advantage

58. **`s58`**（`prose`）
    - **视觉舞台**：纯几何四步循环环路展示 Algorithm 7（Vanilla Policy Gradient with Baseline）：(1) 采样轨迹集并汇总 `R_{\ge t}` → (2) 最小二乘拟合基线 `\min_B \sum (R_{\ge t} - B(s_t))^2` → (3) 中心化分数权重梯度上升 → (4) 更新 `\pi_\theta` 开启下轮滚动。单次 `g.tex("\\theta \\leftarrow \\theta + \\alpha \\sum_{\\tau} \\sum_{t} \\nabla_{\\theta} \\log \\pi_{\\theta}(a_t \\mid s_t)\\, (R_{\\ge t} - B(s_t))")`。
    - **画面英文标注**：Algorithm 7 | Policy Gradient + Baseline

59. **`s59`**（`prose`）
    - **视觉舞台**：展示同策略瓶颈：昂贵的采样工厂耗时生成一批亮青轨迹，刚喂给策略完成仅仅 `1` 次微小梯度步，整批轨迹立即变暗标灰丢弃（`Stale After 1 Step`）；右侧亮起一道虚线循环回收环预告下讲核心——多步复用旧轨迹数据的 `PPO`。
    - **画面英文标注**：On-Policy Bottleneck | Next: PPO

60. **`s60`**（`prose`）
    - **视觉舞台**：全片史诗级知识星图总览：左起 MDP 五元组与 1D 纸带 → 中左贝尔曼方程与 3D 价值曲面 → 中右随机策略与对数导数 REINFORCE 核心枢纽 → 右端平稳延展为长思维链推理（Long Chain-of-Thought）与 `PPO` 发光桥廊，全图沉静收束于纯黑丝绒。
    - **画面英文标注**：MDPs · Bellman · REINFORCE | Next: PPO & LLM RL
