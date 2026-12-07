# 分镜 · CS229 L09（深度学习 II：反向传播、计算图与批量向量化）

> **体量与风格**：6 幕 × 10 镜 = **60 镜** · 60 fps · **CS229 Master Edition 英文教授原声 `gemini:Orus`**（`Vertex AI · global · gemini-3.8-flash-tts`，~155 词/分，全片 6,902 英文词，总片长约 44.5 分钟 `master`）+ **100% 纯英文零中文画布（`on_screen_terms: "en"`）** + 外挂双语字幕（`subtitle_mode: "external"`，`--no-subtitles` 无硬字幕母片 + Cloud STT 后置导出 `.en.srt`/`.zh.srt`/`.zh.vtt` 软封装）。100% 忠实于 Stanford CS229 Spring 2026 Lecture 8（Tengyu Ma，`01:02:07` · 1,842 行人工英文字稿）与官方课程笔记 `main_notes.pdf` Ch. 7 §7.4–§7.5（印刷 pp. 99–113 / PDF pp. 100–114）。
>
> **True 3B1B v4 视觉与排版硬纪律（Locked · Zero-Chinese-On-Screen）**：
> - **ZERO 画面中文（`on_screen_terms: "en"` / `[V4-NO-ON-SCREEN-CJK]`）**：1920×1080 视频画布与全部 3 处 300gsm 档案棉纸卡片上**严禁出现任何汉字**！画布仅保留大尺度几何/数学动画、单次 `g.tex` 公式与极稀疏 1–3 英文词物件标注；中文 100% 仅存于外挂 `.zh.srt`/`.zh.vtt`/`.zh.ass` 与 `zho mov_text` 软字幕轨。
> - **0 抖动锁定 2D 相机（`[V4-BREATHE-JITTER]`）**：`breatheCam()` 永久锁定 `ampScale = 0, ampY = 0`；静态阅读帧严格满足 `60-frame static-shimmer = 0`。
> - **4× 超采样无 Hinting 文字引擎（`draw.ts`）**：`TEXT_BAKE_SIZE = 128` 离屏缓存精灵渲染器，零锯齿、零慢速移动像素跳格。
> - **恰好 3 处 300gsm 档案棉纸推导卡（`g.paper` + `PAPER_INK` + `g.booktabsRule`）**：仅设于 **Act 1 #06**（`auto_diff_complexity_theorem`，`Theorem 7.4.1`）、**Act 3 #26**（`modular_backprop_equations`，`Eqs. (F), (B1), (B2) & Fig. 7.5`）、**Act 6 #54**（`column_vs_row_vectorization_plate`，`Eqs. (7.85)–(7.88)`），间隔 `20 / 28` 镜（约 `14.5 / 20` 分钟 `>> 5` 分钟），全英文数学排版，零汉字。
> - **4 处苏格拉底提问镜（`180f / 3.0s` `#FFD43B` 金色思考窗）**：仅设于 **#16**（Act 2）、**#27**（Act 3）、**#35**（Act 4）、**#49**（Act 5）；`(960, 843)` 留足净空，口播结束前严禁提前旋转。
> - **全部金标 Hard Bans**：0 左上角 PPT 标题/角标药丸、0 顶部闪烁横幅、0 底部三栏摘要横幅、0 `bilingualAnchor()`、0 >48 字符非纸卡长句、0 `g.glass()`、0 灰线占位框、0 报幕路标、0 拆散横拼 `g.tex`、0 同位交接重叠（用 `phaseSwap`）、0 非零 `write:` 底值、0 边缘裁边（`x ∈ [48, 1872]`）、0 底部字幕区侵入（`y <= 880`，`y = 890..1080` 纯黑净空）。

---

## Act 1 · Differentiable Circuits & The Complexity Miracle（镜 01–10）

> 对应原录 `[00:00:05–00:19:13]` + `main_notes.pdf` §7.4 pp. 99–101（Theorem 7.4.1、Footnote 5、二阶推论）。含 **300gsm 档案棉纸卡 #1（镜 06）**，其余 9 镜为纯黑 `#000000` 丝绒舞台。核心视觉标杆：`cinema3d.ts` 3D 损失曲面 SGD 轨迹、共享节点 DAG 可微电路对比展开公式树、$O(N)$ 前后向复杂度对等、二次反向传播元学习回路与 3D 海森曲率方向切片。

1. **`recap_loss_and_sgd`**（`prose`）
   - **视觉舞台**：`cinema3d.ts` 渲染低仰角 3D 非凸神经损失曲面 $J(\theta)$，上方悬浮单次分色 `g.tex` 写 $J(\theta) = \frac{1}{n}\sum_{i=1}^{n} J^{(i)}(\theta)$；一颗金色参数粒子沿随机样本 $i_k$ 对应的负梯度矢量箭头在曲面上步进，右侧同步浮现 $\theta \leftarrow \theta - \eta \nabla_\theta J^{(i_k)}(\theta)$（`write` 随词钟书写）。
   - **On-screen English labels (`on_screen_terms: "en"`)**：Loss Surface | SGD Update

2. **`why_backprop_matters`**（`prose`）
   - **视觉舞台**：一座 4 层发光多层感知机（MLP）横向展开于画布中央，青色前向光脉冲由左至右穿过层层权重连线直达标量损失 $J$，旋即在输出端化作一道蓄势待发的珊瑚色反向光弧直指全部参数 $\theta$；居中上方以单次 `g.tex` 高亮目标 $\nabla_\theta J^{(i)}(\theta)$，下方三条极简无框几何指标流带标示 `Memory`、`Parallelism`、`Architecture`。
   - **On-screen English labels (`on_screen_terms: "en"`)**：Deep MLP | Gradient Target

3. **`differentiable_circuits_intro`**（`prose`）
   - **视觉舞台**：将左半区的神经网络骨架平滑变形抽象为一座通用发光有向无环图（Differentiable Circuit），节点上以洁净几何圆徽标示基础算术门 `+`, `-`, `\times`, `\div` 与初等可微函数门 `\mathrm{ReLU}`, `\exp`, `\log`, `\sin`, `\cos`, `\sigma`，金色数据波从左端输入平滑穿过整张电路抵达右侧标量输出。
   - **On-screen English labels (`on_screen_terms: "en"`)**：Differentiable Circuit | Elementary Gates

4. **`circuit_reuse_vs_formula`**（`prose`）
   - **视觉舞台**：左右双区几何对比（无卡片框，55%+ 纯黑负空间）：左区绘制 Tengyu 白板原例计算图——输入 `x_1`, `x_2` 汇入青色 `+` 门生成共享节点 `x_1 + x_2`，其输出经两条发光 `g.bezier` 导线分别连入上方 `\times` 门（与 `x_3` 得 `(x_1+x_2)x_3`）与下方 `+` 门（与 `x_4` 得 `(x_1+x_2)+x_4`）；右区展示展开代数树不得不重复绘制两份红色冗余 `x_1 + x_2` 子树，突出电路节点复用的本质优势。
   - **On-screen English labels (`on_screen_terms: "en"`)**：Shared Node | Expanded Formula

5. **`size_scalar_output_setup`**（`prose`）
   - **视觉舞台**：一座含 $N$ 枚发光门节点的电路居中排布，每枚门点亮 `O(1)` 极简脉冲环并累计总计数 `Size N`；左端纵列高亮 $\ell$ 维输入向量 $x \in \mathbb{R}^\ell$，右端收束为单颗炽亮金色标量节点 $f(x) \in \mathbb{R}$；上方单次分色 `g.tex` 写出类型签名 $f : \mathbb{R}^\ell \to \mathbb{R} \quad \Longrightarrow \quad \nabla f(x) \in \mathbb{R}^\ell$。
   - **On-screen English labels (`on_screen_terms: "en"`)**：Circuit Size N | Scalar Output

6. **`auto_diff_complexity_theorem`**（`reveal` · **300gsm 档案棉纸卡 #1**）
   - **视觉舞台**：平滑淡入全片第 1 处 300gsm 档案棉纸板 `g.paper([130, 92, 1660, 756])`（搭配 `PAPER_INK` 深炭墨/靛蓝/赭红与 `g.booktabsRule` 精细学术横线，右下角署 `Ma & Ng, CS229 Notes, §7.4, Thm. 7.4.1, p. 100`，零汉字）。上半版以深靛蓝与深墨精排 Theorem 7.4.1 核心命题与两行单次 `g.tex`：$f : \mathbb{R}^\ell \to \mathbb{R}\; (\text{size } N)$ 与 $\nabla f \text{ in } O(N) \text{ time (circuit size } O(N)\text{)}$；下半版用钢笔矢量 `g.inkBezier` 绘出前向电路 $N$ 节点与对偶反向电路 $O(N)$ 节点一一镜像，右下留白注记 `Footnote 5: unused coords = 0`。
   - **On-screen English labels (`on_screen_terms: "en"`)**：Theorem 7.4.1 | Auto-Differentiation

7. **`forward_and_backward_parity`**（`prose`）
   - **视觉舞台**：回到纯黑 `#000000` 舞台。上方以两根横向 `g.gradRect` 复杂度柱直观对比：珊瑚色朴素逐维差分条暴涨至 $O(\ell N)$ 并延伸出画外感，下方青绿对偶双条 `Forward Pass` $O(N)$ 与 `Backward Pass` $O(N)$ 等长齐平；下方一条发光神经网络流带将矩阵乘法拆成基础乘加门脉冲，直观印证前后向时间同阶。
   - **On-screen English labels (`on_screen_terms: "en"`)**：Forward O(N) | Backward O(N)

8. **`parameters_as_circuit_inputs`**（`number`）
   - **视觉舞台**：构建清晰符号映射桥（`g.zoomRibbon` 连线）：左侧抽象电路符号 `f`, `x`, `\ell` 分别平滑映射至右侧深度学习实体 $J^{(i)}(\theta)$, $\theta$, `# Params`；下半区绘制一座 $d \times d$ 亮青权重矩阵网格与 $d$ 维输入向量相乘，格子逐行点亮计数 $d^2$ 参数与 $d^2$ 算术操作，单次 `g.tex` 落定 $\text{Forward} \sim \text{Backward} = O(\#\text{Params})$。
   - **On-screen English labels (`on_screen_terms: "en"`)**：d × d Matrix | O(# Params)

9. **`second_order_meta_unrolling`**（`prose`）
   - **视觉舞台**：展示“对优化步骤求导”的嵌套电路奇观：外层计算图包含一条青色梯度子电路 $\nabla \ell(\theta)$、一个减法更新门 $\theta' = \theta - \eta \nabla \ell(\theta)$ 与二次损失评估门 $\ell(\theta')$（三段串联总规模仍为 $O(N)$）；随后一道金色二次反向光波逆向穿透整张展开图直达初始 $\theta$，顶部单次分色 `g.tex` 书写 $\nabla_\theta\,\ell\bigl(\theta - \eta \nabla \ell(\theta)\bigr)$。
   - **On-screen English labels (`on_screen_terms: "en"`)**：Meta-Learning | Double Backprop

10. **`hessian_vector_product_trick`**（`reveal` · **本幕 3D 数学奇观**）
    - **视觉舞台**：`cinema3d.ts` 渲染一座半透明 3D 局部二次曲率碗，一面发光金色垂直切片沿任意方向向量 $v \in \mathbb{R}^\ell$ 切过曲面呈现局部曲率变化；左区对比一块灰暗庞大、不可存储的 $N \times N$ 完整海森矩阵轮廓（标 `O(N^2) Impractical`），右区用两级青金串联小电路计算标量 $g(x) = \langle \nabla f(x), v \rangle$ 并取其梯度 $\nabla g(x) = \nabla^2 f(x) v$，标注 $O(N + \ell)$。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Hessian-Vector Product | O(N + l)

---

## Act 2 · Partial Derivatives, The Chain Rule & Local Backward Operators（镜 11–20）

> 对应原录 `[00:19:21–00:27:25]` + `main_notes.pdf` §7.4.1 pp. 101–103（Remark 7.4.2、Eqs. 7.56–7.63）。全部 10 镜为纯黑 `#000000` 丝绒舞台；**镜 16 为全片第 1 处提问镜**（`(960, 843)` 挂 `180f / 3.0s` 金色倒计时圆弧）。核心视觉标杆：同形张量导数映射、四阶张量维数灾难几何透视、转置雅可比矩阵线性扇形汇聚、马尔可夫截断幕墙与 PyTorch 局部前后向黑盒接口。

11. **`scalar_derivative_shape_convention`**（`prose`）
    - **视觉舞台**：左至右依次点亮三种同形对照：标量点 $z \in \mathbb{R}$、列向量 $z \in \mathbb{R}^m$、$m \times n$ 网格矩阵 $z \in \mathbb{R}^{m \times n}$，每个物件上方发出纤细金线连向顶部的单一标量 $J \in \mathbb{R}$；紧接着每个 $z$ 下方投影出完全同尺寸的青色梯度镜像 $\frac{\partial J}{\partial z}$，高亮其中第 $(i, j)$ 格并单次 `g.tex` 标注 $\left(\frac{\partial J}{\partial z}\right)_{ij} = \frac{\partial J}{\partial z_{ij}}$。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Shape Convention | Scalar J

12. **`why_avoid_tensor_jacobians`**（`prose`）
    - **视觉舞台**：`cinema3d.ts` 左右对比：左侧绿色简洁映射“矩阵 $z \in \mathbb{R}^{m\times n} \to$ 标量 $J \in \mathbb{R}$”仅产生同形二维梯度矩阵；右侧演示若强行令“矩阵 $\to$ 矩阵”求导，二维网格骤然膨胀为四维嵌套超立方体网格（以多层 3D 立方体阵列示意），内存与符号复杂度瞬间爆表，最终平滑淡暗并锁定标量 $J$ 范式。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Remark 7.4.2 | Avoid High-Order Tensors

13. **`two_stage_chain_setup`**（`prose`）
    - **视觉舞台**：极简三节点横贯舞台（严格对齐 Eq. 7.56）：左侧青色列向量 $z \in \mathbb{R}^m$ 经发光模块门 $g$ 流向中央绿色列向量 $u = g(z) \in \mathbb{R}^n$，再经深紫复杂波纹区块 $f$ 汇聚为右侧金色标量 $J = f(u) \in \mathbb{R}$；下方反向箭头从已知亮金向量 $\frac{\partial J}{\partial u}$ 指向待求虚光目标 $\frac{\partial J}{\partial z}$。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Forward u = g(z) | Upstream Signal

14. **`coordinate_chain_rule_sum`**（`prose`）
    - **视觉舞台**：将左列 $z \in \mathbb{R}^m$ 与中列 $u \in \mathbb{R}^n$ 展开为清晰发光节点阵：单选高亮节点 $z_i$，向所有 $n$ 个中间节点 $u_1, \dots, u_n$ 扇形射出 $n$ 条青色敏感度连线 $\frac{\partial g_j}{\partial z_i}$，每个 $u_j$ 再以金色连线汇聚至标量 $J$（权值 $\frac{\partial J}{\partial u_j}$）；底部居中以单次分色 `g.tex` 随词钟书写 Eq. 7.57：$\frac{\partial J}{\partial z_i} = \sum_{j=1}^{n} \frac{\partial J}{\partial u_j} \cdot \frac{\partial g_j}{\partial z_i}$。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Eq. 7.57 | Sum Over Channels

15. **`transpose_jacobian_linear_map`**（`reveal`）
    - **视觉舞台**：承接上镜扇形连线平滑重组为矩阵乘法视觉魔术！所有 $m \times n$ 条边权值丝滑飞入画布中央排列成一座完整的 $m \times n$ 发光转置雅可比矩阵（第 $(i, j)$ 格为 $\frac{\partial g_j}{\partial z_i}$），右侧紧贴列向量 $\frac{\partial J}{\partial u}$，左侧输出 $\frac{\partial J}{\partial z}$；上方单次分色 `g.tex` 写 Eq. 7.58 并用一道平滑线性网格变换展示：对固定 $z$，该映射关于 $\frac{\partial J}{\partial u}$ 严格线性。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Transpose Jacobian | Linear Map

16. **`markovian_forgetting_question`**（`question` · **提问镜 #1 · 180f 金色思考窗**）
    - **视觉舞台**：将中右区展开为一长串深邃延伸的复杂网络 $f_1 \to f_2 \to f_3 \to \cdots \to J$，而在节点 $u$ 右侧竖起一道柔和发光的垂直边界光幕；光幕左侧仅显示 $z \xrightarrow{g} u$ 与单次 `g.tex` 的 Eq. 7.58（公式中完全不见 $f$ 的踪影），光幕右侧整条 $f_1, f_2, f_3, \dots$ 闪烁悬念微光。`(960, 843)` 绝对净空；口播结束前不显示圆弧，落音后定格并匀速走完 `180f / 3.0s` `#FFD43B` 金色倒计时圆弧。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Deep Downstream f | Why No f Here

17. **`markovian_chain_answer`**（`reveal`）
    - **视觉舞台**：承接上镜，光幕右侧整条冗长网络 $f_1 \to f_2 \to f_3 \to \cdots \to J$ 沿一条璀璨金色 `g.zoomRibbon` 漏斗无损压缩进光幕边界上的唯一一枚发光向量 $\frac{\partial J}{\partial u}$，随后整个右侧 $f$ 历史优雅褪隐至暗；中央以单次分色 `g.tex` 书写 Eq. 7.60：$\frac{\partial J}{\partial u} \xrightarrow{\text{only } g,\, z} \frac{\partial J}{\partial z}$，诠释马尔可夫遗忘特性。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Markovian Property | Local g and z

18. **`matrix_index_chain_rule`**（`prose`）
    - **视觉舞台**：左端把一维向量 $z$ 平滑展开为二维矩阵网格 $z \in \mathbb{R}^{r \times s}$，高亮其中任意单元格 $z_{ik}$，向中间向量 $u_1, \dots, u_n$ 展开 $n$ 条清晰索引通道；右上方以单次 `g.tex` 书写 Eq. 7.59：$\frac{\partial J}{\partial z_{ik}} = \sum_{j=1}^{n} \frac{\partial J}{\partial u_j} \cdot \frac{\partial g_j}{\partial z_{ik}}$，对比旁侧被温柔划去的笨重向量化展平草图。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Matrix Input z | Eq. 7.59

19. **`backward_operator_definition`**（`prose`）
    - **视觉舞台**：将 Eq. 7.58 的转置雅可比与输入 $z$ 优雅封装为一枚青金双框极简几何算子盒 $B[g, z]$（无毛玻璃，纯锐利几何线框与微光内核）：右侧输入任意上游向量 $v \in \mathbb{R}^n$，经算子盒平滑线性映射后从左侧输出 $B[g, z](v) \in \mathbb{R}^m$；上方单次分色 `g.tex` 书写 Eq. 7.61：$\frac{\partial J}{\partial z} = B[g, z]\!\left(\frac{\partial J}{\partial u}\right)$。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Backward Operator | B[g, z](v)

20. **`pytorch_module_abstraction`**（`prose`）
    - **视觉舞台**：把单枚算子盒展开为现代深度学习模块的双轨对称结构：上轨亮青前向通道 $z \xrightarrow{g} u$（标 `forward(z)`），向下垂落一条虚线缓存线将实测值 $z$ 递送给下轨金色反向通道 $v \xrightarrow{B[g, z]} \frac{\partial J}{\partial z}$（标 `backward(z, v)`）；右侧三枚不同颜色的模块盒像乐高积木一样无缝首尾拼接，展示任意组合能力。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Module Interface | Forward & Backward

---

## Act 3 · General Modular Backpropagation, Memory & Systems Dependencies（镜 21–30）

> 对应原录 `[00:27:25–00:42:40]` + `main_notes.pdf` §7.4.2 pp. 103–106（Eq. 7.64、Footnote 6、Eqs. (F)/(B1)/(B2)、Figure 7.5、Remark 7.4.3）。含 **300gsm 档案棉纸卡 #2（镜 26，距镜 06 相隔 20 镜 ≈ 14.5 分钟 `>> 5` 分钟）** 与 **提问镜 #2（镜 27）**。核心视觉标杆：多层异构模块链、垂直前向缓存带 + 双向反向依赖网、`cinema3d.ts` GPU 激活显存生命周期立方体、以及原子门证明到宏模块的粒度缩放。

21. **`compositional_loss_pipeline`**（`prose`）
    - **视觉舞台**：一条横向延展的发光模块化流水线：`x` 依次穿过青色 `MM`、绿色 `\sigma`、蓝色 `Conv2D`、紫色 `LN` 与末端珊瑚色 `Loss`（标量标签 `y` 作为常量短枝注入末端模块），汇成右侧炽亮标量 $J$；上方单次分色 `g.tex` 写 Eq. 7.64：$J = M_k\bigl(M_{k-1}(\cdots M_1(x))\bigr)$。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Modular Composition | Loss as Module

22. **`parameterized_vs_fixed_modules`**（`prose`）
    - **视觉舞台**：将上镜抽象流水线实例化为二分类 MLP 链：`MM_{W^{[1]}, b^{[1]}}` $\to$ `\sigma` $\to$ `MM_{W^{[2]}, b^{[2]}}` $\to \cdots \to$ `MM_{W^{[r]}, b^{[r]}}` $\to$ `\ell_{\mathrm{logistic}}`；每个带参数模块下方亮起金色参数节点 `\theta^{[i]}`，而固定非线性激活 `\sigma` 下方平滑显示空集符号 `\theta^{[i]} = \varnothing`。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Parameters θ | Fixed Modules

23. **`forward_pass_activations`**（`prose`）
    - **视觉舞台**：改为竖直自底向上的清晰流向（为 Figure 7.5 预铺构图）：从底部 $u^{[0]} = x$ 逐级跃升，每穿过一枚模块 $M_i$ 就生成一颗明亮青色激活向量 $u^{[i]}$ 并将其同步存入左侧一条透明发光内存缓存条（Activation Cache），直至顶层产出标量 $J = u^{[k]}$；右侧单次 `g.tex` 随节奏显现 Eq. (F)。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Forward Pass | Cached Activations

24. **`backward_activation_chain`**（`prose`）
    - **视觉舞台**：紧邻前向柱右侧升起反向激活梯度列：顶层点亮金色种子 $\frac{\partial J}{\partial J} = 1$，先经 $M_k$ 局部求导得 $\frac{\partial J}{\partial u^{[k-1]}}$，随后一层层向下推进；每步用虚光套索把上方全部已算模块圈成黑盒 $f$、锁定当前 $M_i$ 为 $g$，通过 Eq. (B1) 单次 `g.tex`：$\frac{\partial J}{\partial u^{[i-1]}} = B[M_i, u^{[i-1]}]\!\left(\frac{\partial J}{\partial u^{[i]}}\right)$ 稳步回传至 $u^{[0]}$。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Activation Gradients | Eq. (B1)

25. **`parameters_as_second_inputs`**（`prose`）
    - **视觉舞台**：镜头聚焦单枚带参模块 $M_i$：它同时接收底部青色输入 $u^{[i-1]}$ 与侧翼金色输入 $\theta^{[i]}$（两者对称并列为张量输入！）。前向合并生成 $u^{[i]}$；反向时先高亮定住 $u^{[i-1]}$、将 $\theta^{[i]}$ 设为求导对象，金色上游信号 $\frac{\partial J}{\partial u^{[i]}}$ 经右侧分岔算子流出 $\frac{\partial J}{\partial \theta^{[i]}}$，上方单次分色 `g.tex` 写 Eq. (B2)：$\frac{\partial J}{\partial \theta^{[i]}} = B[M_i, \theta^{[i]}]\!\left(\frac{\partial J}{\partial u^{[i]}}\right)$。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Two Tensor Inputs | Eq. (B2)

26. **`modular_backprop_equations`**（`reveal` · **300gsm 档案棉纸卡 #2**）
    - **视觉舞台**：平滑切入全片第 2 处 300gsm 档案棉纸板 `g.paper([110, 88, 1700, 764])`（距镜 06 相隔 20 镜 ≈ 14.5 分钟；右下署 `Ma & Ng, CS229 Notes, §7.4.2, Fig. 7.5, pp. 104–106`，零汉字）。严格忠实复刻 Figure 7.5 的三栏结构（钢笔墨线 + 水彩高光区分三栏）：左栏靛蓝向上前向流 $u^{[0]} \to \cdots \to J$；中栏深赭红向下激活梯度链 $\frac{\partial J}{\partial u^{[k]}} \to \cdots \to \frac{\partial J}{\partial u^{[0]}}$；右栏墨绿横向分岔参数梯度 $\frac{\partial J}{\partial \theta^{[l]}}$，每层均用精细虚线标出对缓存激活 $u^{[l-1]}$ 的依赖，顶部 `g.booktabsRule` 下单次分色 `g.tex` 写齐 Eqs. (F), (B1), (B2)。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Figure 7.5 | Forward & Backward Blueprint

27. **`activation_memory_question`**（`question` · **提问镜 #2 · 180f 金色思考窗**）
    - **视觉舞台**：回到纯黑 `#000000` 舞台。`cinema3d.ts` 绘制一叠竖向堆砌的半透明青色激活显存块 $u^{[1]}, u^{[2]}, \dots, u^{[k-1]}$ 填满高带宽显存条；前向流过 $M_2$ 后，下方 $u^{[1]}$ 显存块发出虚线闪烁提示“前向已不再读取”，而右侧反向箭头尚未抵达时先亮起警示问号空位。`(960, 843)` 留足净空；落音后定格并匀速走完 `180f / 3.0s` `#FFD43B` 金色倒计时圆弧。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Activation Cache | GPU Memory

28. **`interleaving_and_memory_release`**（`reveal`）
    - **视觉舞台**：揭晓答案与系统调度动画！当反向光波抵达第 $i$ 层时，缓存块 $u^{[i-1]}$ 瞬间射出两条亮金光线分别注入中栏 $B[M_i, u^{[i-1]}]$ 与右栏 $B[M_i, \theta^{[i]}]$；右栏参数梯度在独立并行泳道（Parallel Branch）立刻算出并向旁侧 GPU 通信连线发出，同时中栏继续串行向下推进，而用完的 $u^{[i]}$ 显存块当即平滑消融释放内存（Memory Freed），完美可视化 Tengyu 强调的系统依赖调度。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Interleaved & Freed | Parallel Branch

29. **`module_granularity_theorem_proof`**（`prose`）
    - **视觉舞台**：相机由整座神经网络拉近放大至单枚模块内部：大模块平滑裂解为密布的原子级小门 `+`, `-`, `\times`, `\div`, `\mathrm{ReLU}`，每一枚原子门旁对称浮现一枚同尺寸金色小反向门（标 `O(1)`）；整张电路的 $N$ 枚前向门与 $N$ 枚反向门一一配对，单次 `g.tex` 印证 `Theorem 7.4.1`: $\text{Total Backward Cost} = N \cdot O(1) = O(N)$。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Atomic Granularity | Proof of O(N)

30. **`macro_module_engineering`**（`prose`）
    - **视觉舞台**：反向平滑拉远，成千上万枚微缩原子门优雅聚拢成 4 块轮廓利落、配色分明的宏模块：`MM`（青）、`\sigma`（绿）、`Conv2D`（蓝）、`LN`（紫），每块下挂紧凑的解析反向算子标签，直观展示工程实践中“高抽象、零调度开销、同阶复杂度”的平衡美学。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Macro Modules | Hardware Efficiency

---

## Act 4 · Backward Functions for Basic Modules: Matrix Multiplication, Hebbian Rank-1 & Activations（镜 31–40）

> 对应原录 `[00:42:47–01:02:07]` + `main_notes.pdf` §7.4.3 pp. 106–108（Eqs. 7.66–7.75）。全部 10 镜为纯黑 `#000000` 丝绒舞台；**镜 35 为全片第 3 处提问镜**。核心视觉标杆：线性层转置矩阵 $W^\top$ 实时翻转几何动画、二部突触图赫布法则（Hebbian Rule）、**`cinema3d.ts` 单样本秩-1 外积曲面 $v z^\top$**、严格对角雅可比坍缩为哈达玛积 $\sigma'(z) \odot v$，以及三种标量损失模块解析公式。

31. **`mm_module_forward_setup`**（`prose`）
    - **视觉舞台**：绘制标准的线性变换模块 $u = W z + b$ 几何架构：左侧青色列向量 $z \in \mathbb{R}^m$，中央亮青 $n \times m$ 矩阵格 $W \in \mathbb{R}^{n \times m}$，下方蓝绿偏置列向量 $b \in \mathbb{R}^n$，右侧合流为输出向量 $u \in \mathbb{R}^n$ 并通向 $J = f(u)$；反向端从 $v = \frac{\partial J}{\partial u}$ 分出三条待解金色问路虚线分别指向 $z$、$W$、$b$。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Linear Module | Three Inputs z, W, b

32. **`mm_backward_input_derivation`**（`prose`）
    - **视觉舞台**：左区展示 $(Wz + b)_j = b_j + \sum_{k=1}^{m} W_{jk} z_k$ 的逐项展开条带；对 $z_i$ 求偏导的瞬间，偏置 $b_j$ 与所有 $k \neq i$ 的项平滑灰暗归零，唯独亮青第 $k = i$ 项 $W_{ji} z_i$ 迸发金光并析出系数 $W_{ji}$；右区该系数精准落入 $m \times n$ 雅可比矩阵的第 $(i, j)$ 格。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Entry (i, j) | Coefficient W_ji

33. **`mm_backward_transpose_reveal`**（`reveal`）
    - **视觉舞台**：全片标志性线性代数动画！刚刚逐格填满的 $m \times n$ 矩阵先将每格标注 $W_{ji}$，随后整个 $n \times m$ 权重矩阵 $W$ 绕主对角线在画布中丝滑翻转 180 度严丝合缝地重合上去，正式化作 $W^\top$！居中上方以单次分色 `g.tex` 书写 Eq. 7.67：$B[\mathrm{MM}, z](v) = W^\top v \in \mathbb{R}^m$，下方对照双向维度弧 $W: \mathbb{R}^m \to \mathbb{R}^n$ 与 $W^\top: \mathbb{R}^n \to \mathbb{R}^m$。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Eq. 7.67 | Transpose W^T v

34. **`mm_backward_bias_identity`**（`prose`）
    - **视觉舞台**：聚焦偏置分支 $b \in \mathbb{R}^n$：构建 $n \times n$ 矩阵网格，对角线 $i = j$ 逐格亮起金色 `1`，所有非对角格暗淡显示 `0`，清晰化作单位矩阵 $I_n$；上游向量 $v$ 穿过单位矩阵原封不动输出，单次分色 `g.tex` 写 Eq. 7.70：$B[\mathrm{MM}, b](v) = I_n v = v$。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Identity Jacobian | Bias Gradient v

35. **`mm_weight_tensor_question`**（`question` · **提问镜 #3 · 180f 金色思考窗**）
    - **视觉舞台**：聚焦核心权重矩阵 $W \in \mathbb{R}^{n \times m}$：左侧以 `cinema3d.ts` 淡显若强套向量公式 Eq. 7.63 将诞生的笨重四阶张量轮廓并温和淡退；右侧转而高亮矩阵 $W$ 中的单个元素 $W_{ij}$ 与 Eq. 7.62 单次 `g.tex`：$\sum_{k=1}^{n} \frac{\partial (Wz+b)_k}{\partial W_{ij}} v_k$，双层求和格阵蓄势待坍缩。`(960, 843)` 绝对净空；落音后定格并匀速走完 `180f / 3.0s` `#FFD43B` 金色倒计时圆弧。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Weight Matrix W | Double Sum

36. **`mm_weight_outer_product`**（`reveal`）
    - **视觉舞台**：双层求和大坍缩！网格中所有 $k \neq i$ 的行与 $s \neq j$ 的列依次淡灭归零，仅剩唯一高亮交点 $(k=i, s=j)$ 留下 $z_j$ 与 $v_i$ 相乘得 $v_i z_j$；随即左侧竖列向量 $v \in \mathbb{R}^n$ 与顶部横行向量 $z^\top \in \mathbb{R}^{1 \times m}$ 同步扫描扫过整片 $n \times m$ 矩阵格，实时生成外积热力矩阵！上方单次分色 `g.tex` 书写 Eq. 7.69：$B[\mathrm{MM}, W](v) = v z^\top \in \mathbb{R}^{n \times m}$。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Eq. 7.69 | Outer Product v z^T

37. **`hebbian_synapse_and_rank_one`**（`prose` · **本幕 3D 数学奇观**）
    - **视觉舞台**：左右双舞台协同辉映（无卡片框）：左区绘制完整二部图（左侧节点 $z_1, \dots, z_m$、右侧节点 $u_1, \dots, u_n$），高亮单根突触边 $W_{ij}$ 两端分别亮起绿色输入值 $z_j$ 与珊瑚色误差值 $\frac{\partial J}{\partial u_i}$，两者脉冲向边中点汇聚完成乘积（标 `Hebbian Rule`）；右区用 `cinema3d.ts` 展示外积矩阵 $v z^\top$ 的 3D 高度曲面——每一行都是同一条轮廓线的纯缩放副本，几何上直观呈现严格 `Rank 1` 结构。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Hebbian Rule | Rank-1 Matrix

38. **`activation_diagonal_jacobian`**（`prose`）
    - **视觉舞台**：构建 $m \times m$ 矩阵网格展示 $u = \sigma(z)$ 的转置雅可比（Eq. 7.71）：所有非对角格全部置灰清零，唯独主对角线依次点亮亮绿斜率 $\sigma'(z_1), \dots, \sigma'(z_m)$（旁侧微型曲线同步切出各点切线斜率）；紧接着整个稀疏方阵沿着对角线优雅折叠压缩为一根细长列向量 $\sigma'(z)$，与列向量 $v$ 逐位配对相乘产出向量，单次分色 `g.tex` 写 Eq. 7.73：$B[\sigma, z](v) = \sigma'(z) \odot v$。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Diagonal Jacobian | Hadamard Product

39. **`complexity_check_and_modern_activations`**（`number`）
    - **视觉舞台**：三组洁净 `g.gradRect` 复杂度对账条横向排布（留足左右 48px 边距）：1) `MM Forward` $O(mn)$ 对 `W^T v` $O(mn)$ 与 `v z^T` $O(mn)$ 完全齐平；2) `\sigma` 朴素方阵 $O(m^2)$ 高柱被金色压缩箭压降为 `Hadamard` $O(m)$ 与前向齐平；下方极简几何图示现代门控激活：两条线性投影经逐元素 `\odot` 门控融合，标注 `O(m)`。
    - **On-screen English labels (`on_screen_terms: "en"`)**：O(mn) Parity | O(m) Gated Ops

40. **`loss_module_backward_functions`**（`prose`）
    - **视觉舞台**：三条优雅无框公式行自上而下依次随词钟以单次分色 `g.tex` 书写，每条右侧配微型几何图示（残差线段、S 形概率差、Softmax 柱与 One-Hot 柱之差）：
      - MSE：$B[\ell_{\mathrm{MSE}}, z](v) = (z - y)\cdot v$；
      - Logistic（Eq. 7.74）：$B[\ell_{\mathrm{logistic}}, t](v) = \bigl(\frac{1}{1+e^{-t}} - y\bigr)\cdot v$；
      - Cross-Entropy（Eq. 7.75）：$B[\ell_{\mathrm{ce}}, t](v) = (\phi - e_y)\cdot v$。
    - **On-screen English labels (`on_screen_terms: "en"`)**：MSE & Logistic | Cross-Entropy

---

## Act 5 · Full Backpropagation for Multi-Layer Perceptrons — Algorithm 3（镜 41–50）

> 对应 `main_notes.pdf` §7.4.4 pp. 109–111（Eqs. 7.76–7.84、Algorithm 3）与原录 `[00:37:13–00:42:28]`。全部 10 镜为纯黑 `#000000` 丝绒舞台；**镜 49 为全片第 4 处也是最后一处提问镜**。核心视觉标杆：多层感知机完整前向激活磁带、Algorithm 3 交错倒序循环实时追踪器、3 层具象维度验证动画、梯度流缩放衰减几何示意，以及单样本秩-1 到批量矩阵乘法的 3D 升秩跃迁。

41. **`mlp_architecture_forward_eqs`**（`prose`）
    - **视觉舞台**：一座清晰的 $r$ 层多层感知机自左向右展开：`x = a^{[0]}` $\xrightarrow{\mathrm{MM}}$ `z^{[1]}` $\xrightarrow{\sigma}$ `a^{[1]}` $\xrightarrow{\mathrm{MM}}$ `z^{[2]}` $\xrightarrow{\sigma}$ `a^{[2]}` $\cdots$ $\xrightarrow{\mathrm{MM}}$ `z^{[r]}` $\xrightarrow{\ell_{\mathrm{logistic}}}$ `J`；青色前向光束平稳穿越每层，上方随进度以单次分色 `g.tex` 呈现 Eq. 7.76 的交替律。
    - **On-screen English labels (`on_screen_terms: "en"`)**：r-Layer MLP | Forward Eq. 7.76

42. **`mlp_forward_cache_tape`**（`prose`）
    - **视觉舞台**：承接上镜 MLP，下方展开一条双轨高亮“激活缓存磁带”（Activation Tape）：上轨顺序落入每一层预激活 $z^{[1]}, \dots, z^{[r]}$（配绿色小标记指向即将读取它的 `\sigma'`），下轨顺序落入输入与后激活 $a^{[0]}, a^{[1]}, \dots, a^{[r-1]}$（配金色小标记指向即将读取它的外积算子），直观澄清为何两者缺一不可。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Cached z^[k] | Cached a^[k]

43. **`mlp_backward_seed_logistic`**（`prose`）
    - **视觉舞台**：镜头推近 MLP 最右端输出模块：标量种子 `1` 注入珊瑚色 `\ell_{\mathrm{logistic}}` 反向口，旁侧动态展示 Sigmoid 概率读数 $\frac{1}{1+e^{-z^{[r]}}}$ 与真实标签 $y \in \{0, 1\}$ 之间的发光残差线段；上方居中单次分色 `g.tex` 写 Eq. 7.80：$\frac{\partial J}{\partial z^{[r]}} = \frac{1}{1+\exp(-z^{[r]})} - y$。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Backward Seed | Prediction Error

44. **`mlp_activation_recursion_step`**（`prose`）
    - **视觉舞台**：展示相邻两层 $k$ 与 $k+1$ 之间的双步反向跨跃动画：第一步上游向量 $\frac{\partial J}{\partial z^{[k+1]}}$ 穿过翻转发光的 $W^{[k+1]\top}$ 矩阵抵达 $\frac{\partial J}{\partial a^{[k]}}$（Eq. 7.83）；第二步从缓存磁带吸取 $z^{[k]}$ 计算 $\sigma'(z^{[k]})$ 并与 $\frac{\partial J}{\partial a^{[k]}}$ 逐位 `\odot` 门控融合，输出 $\frac{\partial J}{\partial z^{[k]}}$（Eq. 7.84）。
    - **On-screen English labels (`on_screen_terms: "en"`)**：W^[k+1]^T Step | σ'(z^[k]) Gate

45. **`mlp_parameter_gradients_step`**（`prose`）
    - **视觉舞台**：在同一局部层视图上点亮垂直分岔参数输出口：当 $\frac{\partial J}{\partial z^{[k+1]}}$ 就绪的刹那，它一方面直接复制输出为偏置梯度 $\frac{\partial J}{\partial b^{[k+1]}}$（Eq. 7.82），另一方面与缓存磁带升起的横向量 $a^{[k]\top}$ 扫出外积矩阵 $\frac{\partial J}{\partial W^{[k+1]}} = \frac{\partial J}{\partial z^{[k+1]}} a^{[k]\top}$（Eq. 7.81）。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Weight Outer Product | Bias Gradient

46. **`algorithm_3_interleaved_loop`**（`reveal`）
    - **视觉舞台**：纯黑舞台打造电影级算法执行仪（绝非 PPT 卡片，而是简洁等宽微结构与实时联动网络图双屏）：左区 5 行精简 Algorithm 3 伪代码随金色扫描指针循环执行 `k = r-1, ..., 0`，右区 4 层 MLP 网络随指针同步点亮“先算 `dW, db` 支路、若 `k >= 1` 再传 `da, dz` 下行”的交错脉冲，整套算法一气呵成。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Algorithm 3 | Interleaved Loop

47. **`tracing_concrete_three_layer_mlp`**（`number`）
    - **视觉舞台**：以精确矩阵尺寸几何盒实演 $r = 3$ 具象网络：`x (4×1)` $\to$ `W^[1] (5×4)` $\to$ `z^[1], a^[1] (5×1)` $\to$ `W^[2] (3×5)` $\to$ `z^[2], a^[2] (3×1)` $\to$ `W^[3] (1×3)` $\to$ `z^[3] (1×1)`；倒序扫描 `k = 2 → 1 → 0`，每步实时核对内维度严格消去（如 `(1×1)(1×3) = (1×3)`、`(3×1)(1×1) = (3×1)`、`(3×1)(1×5) = (3×5)`、`(5×1)(1×4) = (5×4)`），全绿形状校验脉冲闪亮通过。
    - **On-screen English labels (`on_screen_terms: "en"`)**：r = 3 Trace | Exact Tensor Shapes

48. **`gradient_flow_and_vanishing_intuition`**（`prose`）
    - **视觉舞台**：上下双通道对比深层反向信号传播动态：上轨使用饱和区 Sigmoid（每层 `\sigma'(z) \approx 0.08`），原本明亮的珊瑚梯度脉冲每跨一层迅速衰减，传到第 1 层几乎熄灭（`Vanishing Signal`）；下轨展示健康斜率与残差直连旁路，梯度光束稳健穿透全部深度抵达浅层，直观呼应架构设计的数学动因。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Gradient Flow | Depth Sensitivity

49. **`batch_rank_and_vectorization_question`**（`question` · **提问镜 #4 · 180f 金色思考窗**）
    - **视觉舞台**：左区展示一个微型单样本矩阵-向量乘孤零零地在宽阔 GPU 核心阵列的 1 个格子里串行排队循环（其余 95% 核心灰暗闲置）；右区并排漂浮着 $B$ 个彼此孤立的 `Rank-1` 外积小曲面 $v^{(1)} z^{(1)\top}, \dots, v^{(B)} z^{(B)\top}$。`(960, 843)` 保持绝对净空；落音后定格并匀速走完 `180f / 3.0s` `#FFD43B` 金色倒计时圆弧。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Serial Loop | Rank-1 Updates

50. **`from_single_example_to_batch_parallelism`**（`reveal` · **本幕 3D 数学奇观**）
    - **视觉舞台**：`cinema3d.ts` 双重视觉高潮！左区 $B$ 个独立列向量瞬间滑入拼接成一块致密青色矩阵 $X$，整个 GPU 核心阵列齐刷刷亮起青金光芒并行执行单次密集 GEMM；右区 $B$ 座单调平直的 3D `Rank-1` 曲面相互叠加融合成一座起伏丰富的高秩 3D 梯度曲面（标 `\mathrm{rank} \le \min(B, n, m)`），同时实现硬件满载与梯度升秩。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Dense GEMM | Higher-Rank Update

---

## Act 6 · Vectorization Over Training Examples, Conventions & Unified Synthesis（镜 51–60）

> 对应 `main_notes.pdf` §7.5 pp. 111–113（Eqs. 7.85–7.88、Footnote 7）与全讲收束总结。含 **300gsm 档案棉纸卡 #3（镜 54，距镜 26 相隔 28 镜 ≈ 20 分钟 `>> 5` 分钟）**，其余 9 镜为纯黑 `#000000` 丝绒舞台。核心视觉标杆：方括号 vs 圆括号双色解耦、列拼矩阵与无拷贝偏置广播、3D 行列主序转置翻转动画、批量反向 GEMM 数据流、一般可微电路（ResNet / LN / 门控）全家福，以及向第 8 章泛化理论的静谧过渡。

51. **`bracket_vs_paren_notation`**（`prose`）
    - **视觉舞台**：画布中央超大清晰单次分色 `g.tex` 展示符号 $z^{\textcolor{#19B5FE}{[1]}\textcolor{#FFD43B}{(2)}}$，两条优雅指针分别向左右展开：左侧亮青标注方括号 `[1], [2], [r]` 绑定竖向网络层号，右侧亮金标注圆括号 `(1), (2), (3)` 绑定横向样本编号；下方依次排列 3 条并列层-1 公式 $z^{[1](1)}, z^{[1](2)}, z^{[1](3)}$。
    - **On-screen English labels (`on_screen_terms: "en"`)**：[l] Layer Index | (i) Example Index

52. **`column_stacking_math_form`**（`number`）
    - **视觉舞台**：三根不同色相（青、绿、金）的 $d \times 1$ 样本列向量 $x^{(1)}, x^{(2)}, x^{(3)}$ 从画布右侧丝滑靠拢拼合成 $d \times 3$ 矩阵 $X$（Eq. 7.85）；左侧 $4 \times d$ 权重矩阵 $W^{[1]}$ 优雅扫过全部三列，一次性产出 $4 \times 3$ 输出矩阵 $Z^{[1]} = [z^{[1](1)}\; z^{[1](2)}\; z^{[1](3)}]$，顶部单次分色 `g.tex` 书写 Eq. 7.86：$Z^{[1]} = W^{[1]} X + b^{[1]} \in \mathbb{R}^{4 \times 3}$。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Column-Major X | Unified Z^[1]

53. **`broadcasting_bias_matrix`**（`prose`）
    - **视觉舞台**：高亮展示 $4 \times 3$ 矩阵 $W^{[1]} X$ 与 $4 \times 1$ 细条偏置 $b^{[1]}$ 之间的维度警示脉冲（`4×3` vs `4×1`）；随着广播启动，$b^{[1]}$ 向右投影出两列半透明虚线幽灵副本形成虚拟矩阵 $\tilde{b}^{[1]} = [b^{[1]}\; b^{[1]}\; b^{[1]}]$（Eq. 7.87，明确标 `Virtual Broadcast · 0 Extra RAM`），平滑叠加进 $W^{[1]} X$ 完成对齐加法。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Broadcasting | Virtual Columns

54. **`column_vs_row_vectorization_plate`**（`reveal` · **300gsm 档案棉纸卡 #3**）
    - **视觉舞台**：平滑切入全片第 3 处也是最后一处 300gsm 档案棉纸板 `g.paper([110, 88, 1700, 764])`（距镜 26 相隔 28 镜 ≈ 20 分钟；右下署 `Ma & Ng, CS229 Notes, §7.5, Eqs. (7.85)–(7.88), pp. 112–113`，零汉字）。以 `g.booktabsRule` 中轴清晰左右分栏对比：左栏深靛蓝排版 **Column-Major (Papers / Notes)** —— $X \in \mathbb{R}^{d \times 3}$、$W^{[1]} \in \mathbb{R}^{4 \times d}$、$Z^{[1]} = W^{[1]} X + \tilde{b}^{[1]}$（附 3 列钢笔矩阵图）；右栏深赭红排版 **Row-Major (PyTorch / NumPy)** —— $X \in \mathbb{R}^{3 \times d}$、$W^{[1]} \in \mathbb{R}^{d \times m}$、$b^{[1]} \in \mathbb{R}^{1 \times m}$、$Z^{[1]} = X W^{[1]} + b^{[1]} \in \mathbb{R}^{3 \times m}$（附 3 行钢笔矩阵图）。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Column-Major vs Row-Major | Eq. 7.88

55. **`transpose_flip_conversion_rule`**（`prose` · **本幕 3D 数学奇观**）
    - **视觉舞台**：`cinema3d.ts` 立体矩阵翻转表演！列主序乘式 $W^{[1]} X$ 的两块立体矩阵先各自绕主对角线原地转置（`Columns ↔ Rows`、`W → W^T`），随后两块矩阵在空中沿优雅弧线左右互换位置落定为行主序 $X W^{[1]}$；顶部单次分色 `g.tex` 书写恒等式 $(WX)^\top = X^\top W^\top$，底部极简标注 `Axis 0 = Batch Index`。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Transpose & Flip | Axis 0 Batching

56. **`batched_backward_gemms`**（`prose`）
    - **视觉舞台**：将 Algorithm 3 的核心反向步全面矩阵化展示：上游梯度矩阵 $G = \frac{\partial J}{\partial Z^{[k+1]}}$（列主序堆叠 $B$ 列）分出三条清晰亮光算路——1) 左行激活反向 $W^{[k+1]\top} G$（密集 GEMM）；2) 上行权重反向 $G A^{[k]\top}$（将 $B$ 个秩-1 外积一步融合为单次 GEMM）；3) 下行偏置求和 $\sum_{\text{cols}} G$；右角淡雅并列行主序对偶式 $G W^\top$ 与 $A^\top G$。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Batched Backward | Fused GEMMs

57. **`complete_autodiff_systems_view`**（`prose`）
    - **视觉舞台**：多 GPU 训练计算图系统全景流图：底部向上流淌青色批量前向 GEMM 并填充高带宽显存池；顶部反向开启后，中路珊瑚色激活梯度逐层串行下传，右路亮绿参数梯度并行分支算毕即沿金色水平通信光束汇入 `All-Reduce` 节点，同时左侧已用毕的显存格逐块平滑熄灭归还内存。
    - **On-screen English labels (`on_screen_terms: "en"`)**：GPU Execution Graph | Memory & Comm

58. **`beyond_mlps_general_circuits`**（`prose`）
    - **视觉舞台**：四个现代核心架构模块在深黑画布呈四象限星群展开，全部挂载统一的青/金本地前后向接口：左上 `ResNet` 跳连分岔与梯度相加（Eq. 7.41）；右上 `LayerNorm` 归一化流（Eq. 7.43）；左下 `Conv2D` 与门控激活乘积；右下二次反向 `Hessian-Vector` 回路，共同汇聚回核心圆环 $B[M, \cdot]$ 与 $O(N)$ 契约。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Beyond MLPs | Universal B[M]

59. **`four_pillars_of_backprop`**（`reveal`）
    - **视觉舞台**：四枚极简发光几何支柱节点呈平衡菱形星阵次第点亮并由金色光环闭环互联：1) 青 `Theorem 7.4.1 · O(N)`；2) 金 `Markovian B[g, z]`；3) 绿 `W^T v · v z^T · σ'⊙v`；4) 紫 `Algorithm 3 & Batch GEMM`。无卡片框，55%+ 纯黑呼吸负空间，全讲逻辑骨架一目了然。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Four Pillars | Backpropagation

60. **`bridge_to_generalization`**（`prose`）
    - **视觉舞台**：电影级沉静收尾（严禁 `"Next Lecture"` 路标）：左区 3D 训练损失曲面 $J(\theta)$ 上一颗青金粒子顺着反向传播梯度优雅滑落至谷底（$J(\theta) \to 0$）；镜头平滑右移，在旁边缓缓升起第二座未知测试分布曲面 $L(\theta)$，两条轨迹在谷底处拉开一道柔和醒目的珊瑚垂直缝隙，静静引出下一章核心追问——泛化（Generalization），乐声渐弱收束。
    - **On-screen English labels (`on_screen_terms: "en"`)**：Training Loss J(θ) | Generalization L(θ)
