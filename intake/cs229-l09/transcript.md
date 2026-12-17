# 真实课堂原录底稿 · CS229 L09（深度学习 II：反向传播、计算图与批量向量化）

> **Stanford CS229 · Machine Learning · Spring 2026 · Lecture 8: Backpropagation**（在完整 20 讲课程序列中对应 `cs229-l09`）。主讲 **Tengyu Ma（马腾宇）**；[Stanford Online 官方课堂原片](https://www.youtube.com/watch?v=ne2ngVAoMG8)。原课总时长 **01:02:07**（`3,727s`）；人工精校英文字稿 `local/transcripts/cs229-spring2026/cs229-l08-spr26.en.txt`，共 **1,842 行**（`[00:00:05]` 至 `[01:02:07]`）。
>
> 本讲完整忠实呈现 Tengyu Ma 全堂 62 分钟关于可微电路、Theorem 7.4.1、二阶推论、链式法则马尔可夫结构、模块化反向算子、矩阵乘法与激活函数反向推导、赫布法则与秩-1 结构，以及系统内存依赖的全部教学内容，并严格按照 Spring 2026 官方笔记 `main_notes.pdf` Ch. 7 §7.4.3–§7.5（印刷 pp. 108–113）补齐损失模块反向函数、$r$ 层 MLP Algorithm 3 与批量向量化规范。全部公式与勘误核对见 [sources.md](sources.md)。

---

## Act 1 · Differentiable Circuits & The Complexity Miracle（镜 01–10）

- **`[00:00:05–00:01:36]`（镜 01 · `recap_loss_and_sgd`）**：回顾周一神经网络与计算机视觉架构，说明语言模型架构留待后续章节；切入本日核心反向传播。复习平均损失 $J(\theta)$、单样本损失 $J^{(i)}(\theta) = \ell(h_\theta(x^{(i)}), y^{(i)})$（如交叉熵）以及最简 SGD 更新 $\theta \leftarrow \theta - \eta \nabla J^{(i_k)}(\theta)$。原话（`00:00:26`）：*“And today, we're going to talk about backpropagation. As we said last time, this is the algorithm to compute the gradient of the loss function with respect to parameters.”*
- **`[00:01:38–00:03:30]`（镜 02 · `why_backprop_matters`）**：明确全堂核心问题——如何高效计算复杂多层神经网络对参数 $\theta$ 的梯度。指出学习率调参和数据构造常具主观性，而反向传播是深度学习中最客观严谨的技术问题，也是前沿研究实验室经典面试题；即便 PyTorch / TensorFlow 自动实现微分，理解其原理仍深刻影响工程决策。原话（`00:02:27`）：*“this kind of questions, is one of the most technical questions you can ask in deep learning these days”*。
- **`[00:03:38–00:05:29]` + `main_notes.pdf` §7.4 p. 99（镜 03 · `differentiable_circuits_intro`）**：跳出特定网络，从通用可微电路（differentiable circuit / computational graph）出发：由加减乘除等算术操作与 ReLU、exp、log、sin、cos、sigmoid 等初等可微函数组合而成。原话（`00:03:54`）：*“this kind of auto-differentiation is not specific to neural networks. You can use it for almost every nonlinear functions”*。
- **`[00:05:30–00:06:34]`（镜 04 · `circuit_reuse_vs_formula`）**：白板实演电路与展开公式的区别：输入 $x_1, x_2$ 经 `+` 门得 $x_1+x_2$，与 $x_3$ 经 `\times` 门得 $(x_1+x_2)x_3$，并复用同一共享节点与 $x_4$ 经 `+` 门得 $(x_1+x_2)+x_4$，无需重复计算。原话（`00:06:11`）：*“the difference between this and the formula is that when you have a circuit, you can reuse some parts.”*
- **`[00:06:35–00:09:10]`（镜 05 · `size_scalar_output_setup`）**：定义电路规模 $N$ 为基本操作总数，每个操作及其局部偏导耗时 $O(1)$；限定单标量实值输出 $f:\mathbb{R}^\ell \to \mathbb{R}$，确认梯度类型签名为 $\ell$ 维向量。原话（`00:08:12`）：*“You have a function that maps R inputs to one input. The gradient is l dimensional vector”*。
- **`[00:07:01–00:09:28]` + `main_notes.pdf` Thm. 7.4.1 & Fn. 5 p. 100（镜 06 · `auto_diff_complexity_theorem` · 300gsm 棉纸卡 #1）**：正式陈述非形式化定理 Theorem 7.4.1：规模 $N$ 的可微电路计算 $f:\mathbb{R}^\ell \to \mathbb{R}$，则 $\nabla f$ 可在 $O(N)$ 时间内由规模 $O(N)$ 的电路算出；补注 Footnote 5 未被依赖坐标默认梯度为 $0$。原话（`00:08:37`）：*“this can also be computed in time, say, O of N... by a circuit of size O of N.”*
- **`[00:09:28–00:10:27]`（镜 07 · `forward_and_backward_parity`）**：将定理映射为深度学习术语：计算 $f$ 为前向传播（forward pass），计算 $\nabla f$ 为反向传播（backward pass），二者同为 $O(N)$；矩阵乘法与激活函数皆可拆为基本门，故所有神经网络均为可微电路。原话（`00:09:51`）：*“the forward pass and backward pass have the same time.”*
- **`[00:10:32–00:12:41]`（镜 08 · `parameters_as_circuit_inputs`）**：建立符号对照：$f \leftrightarrow J^{(i)}(\theta)$、$x \leftrightarrow \theta$、$\ell \leftrightarrow$ 参数总数；以 $d \times d$ 矩阵向量乘为例（$d^2$ 参数与 $d^2$ 操作），指出前后向皆为 $O(\#\text{parameters})$。原话（`00:11:36`）：*“You have d squared parameters. And how many operations you need to do the matrix vector product? You also need d squared operations.”*
- **`[00:12:54–00:16:04]` + `main_notes.pdf` p. 100（镜 09 · `second_order_meta_unrolling`）**：第一个二阶推论：因梯度本身是 $O(N)$ 电路，可对一步或多步梯度下降后的损失 $\ell(\theta - \eta \nabla \ell(\theta))$ 再次求导，用于元学习、学习率调优、初始化优化与测试时训练（test-time training）。原话（`00:15:21`）：*“You can, for example, tune your learning rate by back propagation through the algorithm.”*
- **`[00:16:05–00:19:13]` + `main_notes.pdf` p. 100（镜 10 · `hessian_vector_product_trick`）**：第二个二阶推论：令 $g(x) = \langle \nabla f(x), v \rangle$，则 $\nabla g(x) = \nabla^2 f(x) v$ 可在 $O(N+\ell)$ 时间内算出，避开庞大的 $N \times N$ 海森矩阵；回答学生关于二阶优化器的提问，转入链式法则证明。原话（`00:16:59`）：*“the Hessian vector product is efficiently computable... in O of N time. But you cannot actually compute this matrix itself”*。

---

## Act 2 · Partial Derivatives, The Chain Rule & Local Backward Operators（镜 11–20）

- **`main_notes.pdf` §7.4.1 p. 101（镜 11 · `scalar_derivative_shape_convention`）**：建立标量对张量偏导同形约定：若 $J \in \mathbb{R}$ 依赖 $z \in \mathbb{R}^{m\times n}$，则 $\partial J/\partial z \in \mathbb{R}^{m\times n}$ 且第 $(i,j)$ 项为 $\partial J/\partial z_{ij}$。
- **`main_notes.pdf` §7.4.1 Remark 7.4.2 p. 101（镜 12 · `why_avoid_tensor_jacobians`）**：阐明 Remark 7.4.2：当分子分母均为非标量时，导数变为高阶张量，不仅符号复杂且计算与存储代价高昂，因此全课程始终以标量 $J$ 为分子。
- **`[00:19:21–00:21:48]` + `main_notes.pdf` Eq. 7.56 p. 101（镜 13 · `two_stage_chain_setup`）**：构建最简两段抽象：$z \in \mathbb{R}^m \xrightarrow{g} u \in \mathbb{R}^n \xrightarrow{f} J \in \mathbb{R}$，核心视角为“已知上游 $\partial J/\partial u$，求 $\partial J/\partial z$”。原话（`00:20:28`）：*“if you're given the gradient with respect to u... chain rule is this formula that give you the gradient with respect to z.”*
- **`[00:21:49–00:23:05]` + `main_notes.pdf` Eq. 7.57 p. 101（镜 14 · `coordinate_chain_rule_sum`）**：按坐标写出经典多元链式法则 $\partial J/\partial z_i = \sum_{j=1}^n (\partial J/\partial u_j)(\partial g_j/\partial z_i)$，逐一累和所有 $n$ 条中间通路。原话（`00:22:04`）：*“I'm going to expand, take a sum over all possible intermediate variables, u1 up to un.”*
- **`[00:23:06–00:24:38]` + `main_notes.pdf` Eq. 7.58 p. 102（镜 15 · `transpose_jacobian_linear_map`）**：指出 $\partial J/\partial z$ 是 $\partial J/\partial u$ 的线性组合，向量化写为转置雅可比矩阵左乘 $\partial J/\partial u$。原话（`00:23:35`）：*“the matrix is actually transpose of Jacobian, and this is the input you are given, which is the dj over du.”*
- **`[00:24:40–00:25:49]` + `main_notes.pdf` Eq. 7.60 p. 102（镜 16 · `markovian_forgetting_question` · 提问镜 #1）**：指出方程中完全不出现复杂的下游网络 $f = f_1, f_2, f_3, \dots$，抛出苏格拉底核心追问：为何链式法则可以彻底忘却下游 $f$ 而不损失任何精确梯度信息。原话（`00:25:08`）：*“this computation chain rule only need information about the function g... You have to know the variable z... but not f.”*
- **`[00:25:49–00:26:48]` + `main_notes.pdf` Eq. 7.60 p. 102（镜 17 · `markovian_chain_answer`）**：揭晓马尔可夫性质——全部下游复杂性已由向量 $\partial J/\partial u$ 完整压缩，忘却下游历史仅凭局部 $g$ 与 $z$ 递推正是反向传播高效之源。原话（`00:25:52`）：*“in some sense, it's Markovian... You can forget about history, in some sense. And that's why it's efficient.”*
- **`main_notes.pdf` §7.4.1 Eq. 7.59 p. 102（镜 18 · `matrix_index_chain_rule`）**：当 $z \in \mathbb{R}^{r\times s}$ 为矩阵或张量时，避免展平或张量乘积，直接沿用索引求和形式 $\partial J/\partial z_{ik} = \sum_{j=1}^n (\partial J/\partial u_j)(\partial g_j/\partial z_{ik})$。
- **`[00:29:49–00:30:22]` + `main_notes.pdf` Eqs. 7.61–7.63 pp. 102–103（镜 19 · `backward_operator_definition`）**：正式抽象出局部反向算子 $B[g, z]$，满足 $\partial J/\partial z = B[g, z](\partial J/\partial u)$，对固定 $z$ 是 $\mathbb{R}^n \to \mathbb{R}^m$ 的线性映射。
- **`[00:26:48–00:27:25]` + `main_notes.pdf` p. 103（镜 20 · `pytorch_module_abstraction`）**：将 $g$ 与 $B[g, z](v)$ 直接对接 PyTorch 模块的 `forward` 与 `backward` 接口：模块定义 $g$ 固定、输入 $z$ 每次变化，仅需局部信息即可任意组合。原话（`00:26:56`）：*“If you look at the PyTorch... for every module, you have to implement the backward function... you only have to know the local information to implement the module.”*

---

## Act 3 · General Modular Backpropagation, Memory & Systems Dependencies（镜 21–30）

- **`[00:27:35–00:28:46]` + `main_notes.pdf` Eq. 7.64 & Fn. 6 p. 103（镜 21 · `compositional_loss_pipeline`）**：把整张网络连同损失函数写为模块组合 $J = M_k(M_{k-1}(\cdots M_1(x)))$，Footnote 6 说明常量标签 $y$ 折入 $M_k$。原话（`00:28:23`）：*“sometimes, I call it modules, because in PyTorch, it's called modules, but it's really just a function.”*
- **`main_notes.pdf` §7.4.2 p. 103–104（镜 22 · `parameterized_vs_fixed_modules`）**：以二分类 MLP（Eqs. 7.39–7.40）为例展开 $M_1 = \mathrm{MM}_{W^{[1]}, b^{[1]}}, M_2 = \sigma, \dots, M_k = \ell_{\mathrm{logistic}}$，统一记每层参数为 $\theta^{[i]}$（激活层为空集）。
- **`[00:28:00–00:28:47]` + `main_notes.pdf` Eq. (F) p. 104（镜 23 · `forward_pass_activations`）**：详述前向传播 Eq. (F)：$u^{[0]}=x$ 依次算至 $J = u^{[k]}$，并将全部中间激活 $u^{[i]}$ 存入内存。
- **`[00:28:47–00:32:50]` + `main_notes.pdf` Eq. (B1) / 7.65 p. 104（镜 24 · `backward_activation_chain`）**：从 $\partial J/\partial J = 1$ 出发，每步把上方整串模块当作黑盒 $f$、当前模块 $M_i$ 当作 $g$，通过 $B[M_i, u^{[i-1]}]$ 依次递推至 $u^{[0]}$，且各模块可异构（MM、$\sigma$、LayerNorm）。原话（`00:30:31`）：*“now, you pretend that this whole part is my f... And this part is my g. And I apply my chain rule.”*
- **`[00:33:34–00:36:35]` + `main_notes.pdf` Eq. (B2) p. 105（镜 25 · `parameters_as_second_inputs`）**：点破关键转折——训练真正关心的是参数梯度 $\partial J/\partial \theta^{[i]}$ 而非数据梯度 $\partial J/\partial x$；将 $M_i$ 视为接收激活 $u^{[i-1]}$ 与参数 $\theta^{[i]}$ 双输入的函数，固定激活对 $\theta^{[i]}$ 套用同一链式法则得 Eq. (B2)。原话（`00:35:49`）：*“the raw data versus the parameters, they are just the different kind of matrices in some sense, different kind of tensors.”*
- **`[00:37:13–00:40:47]` + `main_notes.pdf` Fig. 7.5 pp. 104–106（镜 26 · `modular_backprop_equations` · 300gsm 棉纸卡 #2）**：完整呈现 Figure 7.5 三栏图：左栏前向向上算 $u^{[i]}$、中栏向下串行算激活梯度、右栏横向分岔算参数梯度。
- **`main_notes.pdf` Fig. 7.5 p. 104 & 106（镜 27 · `activation_memory_question` · 提问镜 #2）**：聚焦前向缓存显存开销，提出第二处苏格拉底追问：为何前向算完 $u^{[2]}$ 后不能立刻覆盖释放 $u^{[1]}$。
- **`[00:40:47–00:42:28]` + `main_notes.pdf` p. 104（镜 28 · `interleaving_and_memory_release`）**：揭示 $B[M_i, u^{[i-1]}]$ 与 $B[M_i, \theta^{[i]}]$ 均依赖缓存激活 $u^{[i-1]}$；同时阐明 Tengyu 强调的系统工程视角——激活梯度串行、参数梯度可并行交错、算完即释放内存并安排多 GPU 通信。原话（`00:41:26`）：*“this is inherently sequential, but some of this can be done on the side, in some sense, in a parallel fashion... you can clear up your memory... when you communicate with other GPUs”*。
- **`main_notes.pdf` Remark 7.4.3 p. 105（镜 29 · `module_granularity_theorem_proof`）**：原子门粒度（加、乘、ReLU）每个门的反向成本均为 $O(1)$，由此严格导出 Theorem 7.4.1 的 $O(N)$ 复杂度证明。
- **`[00:31:50–00:33:25]` + `main_notes.pdf` Remark 7.4.3 p. 105（镜 30 · `macro_module_engineering`）**：工程上采用 `MM`、$\sigma$、`Conv2D`、`LN` 等粗粒度宏模块，反向函数与前向同阶且更利硬件执行。

---

## Act 4 · Backward Functions for Basic Modules（镜 31–40）

- **`[00:42:47–00:44:45]` + `main_notes.pdf` §7.4.3 p. 106（镜 31 · `mm_module_forward_setup`）**：切入具体模块推导：设 $u = Wz + b$（$z \in \mathbb{R}^m, W \in \mathbb{R}^{n\times m}, b \in \mathbb{R}^n$），需分别导出对 $z$、$W$、$b$ 三个反向算子。
- **`[00:44:47–00:47:40]` + `main_notes.pdf` Eq. 7.66 p. 107（镜 32 · `mm_backward_input_derivation`）**：展开第 $j$ 输出 $(Wz+b)_j = b_j + \sum_{k=1}^m W_{jk} z_k$ 并对 $z_i$ 求导，仅 $k=i$ 项留存得 $W_{ji}$。原话（`00:47:26`）：*“this is a linear function of zi, so the derivative is just the constant in front of the linear terms, which is just wji.”*
- **`[00:47:40–00:48:26]` + `main_notes.pdf` Eq. 7.67 p. 107（镜 33 · `mm_backward_transpose_reveal`）**：汇集第 $(i,j)$ 项 $W_{ji}$ 恰好组成 $W^\top$，得 $B[\mathrm{MM}, z](v) = W^\top v \in \mathbb{R}^m$。原话（`00:48:14`）：*“So the backward function is just only a transpose. You just transpose your forward matrix and you multiply that, and that's it.”*
- **`main_notes.pdf` Eq. 7.70 p. 107（镜 34 · `mm_backward_bias_identity`）**：对偏置 $b$ 求导得单位雅可比矩阵 $I_n$，故 $B[\mathrm{MM}, b](v) = v$。
- **`[00:48:34–00:50:30]` + `main_notes.pdf` p. 107（镜 35 · `mm_weight_tensor_question` · 提问镜 #3）**：对权重矩阵 $W$ 求导若套矩阵形式将引入四阶张量，转回坐标链式法则 Eq. 7.62 展开双层求和，抛出第三处苏格拉底追问。原话（`00:50:22`）：*“It's a two-dimensional, so you need more of tensor notations to write it in a more compact way. So that's why I'm just doing the more brute force way.”*
- **`[00:50:31–00:52:35]` + `main_notes.pdf` Eqs. 7.68–7.69 p. 107（镜 36 · `mm_weight_outer_product`）**：双层求和中唯独 $k=i, s=j$ 项非零，坍缩为 $(B[\mathrm{MM}, W](v))_{ij} = v_i z_j$，矩阵形式即外积 $B[\mathrm{MM}, W](v) = v z^\top$。原话（`00:51:09`）：*“the only term that is not 0 is the case when k and s is equals to i and j.”*
- **`[00:52:36–00:55:35]`（镜 37 · `hebbian_synapse_and_rank_one`）**：Tengyu 分享博士期间的两条深刻洞察——二部图突触边 $W_{ij}$ 的梯度即“输出端误差乘输入端值”（生物学 Hebbian rule），且单样本权重梯度外积 $v z^\top$ 恒为秩 1，多样本平均后才升秩。原话（`00:52:36`）：*“Actually, this is called Hebbian rule in biology.”*；原话（`00:55:00`）：*“this is rank 1. So the gradient for one example and for one weight matrix is always rank 1.”*
- **`[00:55:49–00:59:12]` + `main_notes.pdf` Eqs. 7.71–7.73 pp. 107–108（镜 38 · `activation_diagonal_jacobian`）**：逐元素激活 $u = \sigma(z)$ 跨维度无依赖，转置雅可比严格对角 $\mathrm{diag}(\sigma'(z_1), \dots, \sigma'(z_m))$，简写为哈达玛逐元素乘积 $\sigma'(z) \odot v$（强调不同于标量内积）。原话（`00:57:37`）：*“everything here is 0, except the diagonal... you take the entrywise product of this with this.”*
- **`[00:59:13–01:02:07]` + `main_notes.pdf` pp. 107–108（镜 39 · `complexity_check_and_modern_activations`）**：全面复核复杂度——`MM` 前向与两个反向均为 $O(mn)$，$\sigma$ 对角化将 $O(m^2)$ 降至 $O(m)$；结合堂末 Q&A 提及现代快速可微一维激活函数及双线性投影逐元素门控乘积。原话（`01:01:32`）：*“these days, people use this gating. Sometimes, you take two matrix application, and you take the... product of them.”*
- **`main_notes.pdf` §7.4.3 Eqs. 7.74–7.75 p. 108（镜 40 · `loss_module_backward_functions`）**：补齐三大标量损失模块反向函数：MSE $(z-y)\cdot v$、Logistic（Eq. 7.74 引用 Eq. 2.6）$(1/(1+\exp(-t))-y)\cdot v$、多类交叉熵（Eq. 7.75 引用 Eq. 2.17）$(\phi - e_y)\cdot v$。

---

## Act 5 · Full Backpropagation for MLPs — Algorithm 3（镜 41–50）

- **`main_notes.pdf` §7.4.4 Eq. 7.76 p. 109（镜 41 · `mlp_architecture_forward_eqs`）**：写出 $r$ 层二分类 MLP 完整前向序列 $z^{[1]} \to a^{[1]} \to \cdots \to z^{[r]} \to J = \ell_{\mathrm{logistic}}(z^{[r]}, y)$。
- **`main_notes.pdf` §7.4.4 p. 109（镜 42 · `mlp_forward_cache_tape`）**：明确前向缓存磁带同时保留 $z^{[k]}$（供 $\sigma'(z^{[k]})$）与 $a^{[k]}$（供外积权重梯度）。
- **`main_notes.pdf` §7.4.4 Eqs. 7.77 & 7.80 pp. 109, 111（镜 43 · `mlp_backward_seed_logistic`）**：以标量 `1` 启动顶层逻辑损失反向，得预测概率减标签残差 $\partial J/\partial z^{[r]} = 1/(1+\exp(-z^{[r]})) - y$。
- **`main_notes.pdf` §7.4.4 Eqs. 7.78, 7.83–7.84 pp. 109, 111（镜 44 · `mlp_activation_recursion_step`）**：递推跨层回传激活梯度：先乘 $W^{[k+1]\top}$ 得 $\partial J/\partial a^{[k]}$，再逐元素乘 $\sigma'(z^{[k]})$ 得 $\partial J/\partial z^{[k]}$。
- **`main_notes.pdf` §7.4.4 Eqs. 7.79, 7.81–7.82 pp. 110–111（镜 45 · `mlp_parameter_gradients_step`）**：同步提取各层权重外积梯度 $(\partial J/\partial z^{[k+1]}) a^{[k]\top}$ 与偏置梯度 $\partial J/\partial z^{[k+1]}$。
- **`main_notes.pdf` §7.4.4 Algorithm 3 p. 111（镜 46 · `algorithm_3_interleaved_loop`）**：总装 Algorithm 3 完整伪代码：单重倒序循环 `k = r-1..0` 无缝交错参数梯度与激活回传。
- **`main_notes.pdf` §7.4.4 p. 111（镜 47 · `tracing_concrete_three_layer_mlp`）**：以 $r=3$（维度 $4 \to 5 \to 3 \to 1$）逐步演算 Algorithm 3 全程形状匹配。
- **`[00:03:19–00:03:30]` + `main_notes.pdf` §7.4.4（镜 48 · `gradient_flow_and_vanishing_intuition`）**：回扣开篇主旨——递归连乘 $W^{[k+1]\top}$ 与 $\sigma'(z^{[k]})$ 的数学结构直接揭示梯度衰减与激活/残差/归一化设计原理。
- **`[00:55:20–00:55:35]` + `main_notes.pdf` §7.5 p. 111（镜 49 · `batch_rank_and_vectorization_question` · 提问镜 #4）**：从单样本秩-1 串行循环切入批量并行痛点，提出第四处苏格拉底追问。
- **`[00:55:25–00:55:35]` + `main_notes.pdf` §7.5 pp. 111–112（镜 50 · `from_single_example_to_batch_parallelism`）**：揭示批量矩阵化同时实现 GPU 高算术密度 GEMM 并行与多样本外积求和升秩（$\mathrm{rank} \le \min(B, n, m)$）。

---

## Act 6 · Vectorization Over Training Examples, Conventions & Unified Synthesis（镜 51–60）

- **`main_notes.pdf` §7.5 p. 112（镜 51 · `bracket_vs_paren_notation`）**：厘清方括号层号 `[1]` 与圆括号样本号 `(1), (2), (3)` 记号体系。
- **`main_notes.pdf` §7.5 Eqs. 7.85–7.86 p. 112（镜 52 · `column_stacking_math_form`）**：三样本列拼 $X \in \mathbb{R}^{d\times 3}$，统一前向式 $Z^{[1]} = W^{[1]} X + b^{[1]} \in \mathbb{R}^{4\times 3}$。
- **`main_notes.pdf` §7.5 Eq. 7.87 p. 112（镜 53 · `broadcasting_bias_matrix`）**：阐释 $4\times 1$ 偏置向 $4\times 3$ 矩阵的广播机制 $\tilde{b}^{[1]} = [b^{[1]}\; b^{[1]}\; b^{[1]}]$，零显式拷贝分配。
- **`main_notes.pdf` §7.5 Eqs. 7.85–7.88 pp. 112–113（镜 54 · `column_vs_row_vectorization_plate` · 300gsm 棉纸卡 #3）**：左右对照论文列主序 $Z^{[1]} = W^{[1]}X + \tilde{b}^{[1]}$ 与框架行主序 $Z^{[1]} = X W^{[1]} + b^{[1]}$。
- **`main_notes.pdf` §7.5 p. 113 & Fn. 7（镜 55 · `transpose_flip_conversion_rule`）**：总结行列互换、矩阵转置、乘序翻转四步机械转换法则与 Footnote 7 的历史成因。
- **`main_notes.pdf` §7.4.4 & §7.5（镜 56 · `batched_backward_gemms`）**：将 Algorithm 3 反向步全面升级为批量 GEMM（$W^\top G$、$G A^\top$ 及行主序对偶式 $G W^\top$、$A^\top G$）。
- **`[00:41:22–00:42:28]`（镜 57 · `complete_autodiff_systems_view`）**：整合计算图视角下的 GPU 显存缓存、串行激活回传、并行参数分支、内存及时释放与多卡同步。
- **`[00:10:01–00:10:27]` + `main_notes.pdf` Eqs. 7.41, 7.43（镜 58 · `beyond_mlps_general_circuits`）**：回归一般可微电路全景——ResNet 跳连、LayerNorm、Conv2D、门控激活与二阶海森向量积统归 $B[M]$ 与 $O(N)$ 契约。
- **`[00:00:05–01:02:07]` + `main_notes.pdf` §§7.4–7.5（镜 59 · `four_pillars_of_backprop`）**：四大数学支柱总合龙。
- **`main_notes.pdf` Ch. 8 p. 115（镜 60 · `bridge_to_generalization`）**：优化闭环完成，自然过渡至第 8 章泛化理论——训练损失 $J(\theta)$ 低并不自动保证测试误差 $L(\theta)$ 低。
