# 资料来源与事实核对 · CS229 L08（深度学习 I：神经网络架构与现代核心模块）

## 一手课堂原录与官方课程笔记

- **一手视频原录**：Tengyu Ma，[Stanford CS229: Machine Learning · Spring 2026 · Lecture 7: Deep Learning I](https://www.youtube.com/watch?v=fRM41w9jzQo)，总时长 `01:20:23`（`4,823s`）。本地人工英文字稿 `local/transcripts/cs229-spring2026/cs229-l07-spr26.en.txt`（2,733 行，`[00:00:05]`–`[01:20:21]`；配套原始 VTT 位于 `local/transcripts/cs229-spring2026/fRM41w9jzQo.en-j3PyPqV-e1s.vtt`，末句止于 `01:20:23.080`）。
- **一手官方课程笔记**：Tengyu Ma & Andrew Ng，Stanford CS229 Spring 2026 Lecture Notes（`local/sources/cs229/main_notes.pdf`，278 PDF 页；纯文本 `local/sources/cs229/main_notes.txt`，15,901 行）。页码换算：`PDF 页码 = 印刷页码 + 1`。本讲直接锚定 **Part II · Chapter 7 Deep learning**：
  - **§7.1 Supervised learning with non-linear models**：印刷 pp. 80–83 / PDF pp. 81–84（参数非线性辨析与脚注 1、Eqs. 7.1–7.7 回归最小二乘/二元逻辑斯蒂/多分类 Softmax 交叉熵损失、Eqs. 7.8–7.10 与 Algorithms 1–2 全梯度/SGD/Mini-batch SGD）；
  - **§7.2 Neural networks**：印刷 pp. 84–93 / PDF pp. 85–94（Fig. 7.1 房价折线与 Eq. 7.11–7.12 单神经元 ReLU、Fig. 7.2 房屋隐层堆叠与 Eq. 7.13、Eqs. 7.14–7.16 全连接两层网络、Eqs. 7.17–7.23 矩阵向量化/BLAS/参数计数、Eqs. 7.24–7.31 & Fig. 7.3 激活函数谱系与 GLU/SwiGLU、Eqs. 7.32–7.36 恒等激活塌缩证明、Eq. 7.37 与核方法特征映射联系）；
  - **§7.3 Modules in Modern Neural Networks**：印刷 pp. 93–99 / PDF pp. 94–100（Eqs. 7.38–7.40 & Fig. 7.4 左图 `MM` 与 `MLP` 复合、Eqs. 7.41–7.42 & Fig. 7.4 右图残差块与 `ResNet-S`、Eqs. 7.43–7.51 `LN-S`/`LN`/尺度不变性证明/`RMSNorm`、Eqs. 7.52–7.55 `Conv1D-S` 托普利茨矩阵 $Q$、多通道 `Conv1D` 与 `Conv2D`）；
  - **§7.4 Backpropagation 开篇衔接**：印刷 p. 99 / PDF p. 100（可微计算图规模 $S$ 与反向传播同阶复杂度预告）。
- **逐镜定位对应**：全部 60 镜逐一映射至 [transcript.md](transcript.md) 与 [storyboard.md](storyboard.md)。

## 讲义引证的经典学术文献

- **激活函数与门控单元（§7.2, pp. 90–91）**：
  - Hendrycks & Gimpel（2016），GELU（Gaussian Error Linear Units）；Devlin et al.（2019），BERT；Li et al.（2024），Hunyuan-DiT。
  - Ramachandran et al.（2017），Swish / SiLU；Tan & Le（2019），EfficientNet。
  - So et al.（2021），Primer（$\mathrm{ReLU}^2$）；Zhang et al.（2024），稀疏大语言模型中的 $\mathrm{ReLU}^2$。
  - Dauphin et al.（2016），Gated Linear Units（GLU）；Shazeer（2020），SwiGLU；Touvron et al.（2023），LLaMA；Yang et al.（2025），Qwen；OpenAI（2025）；Nguyen et al.（2025）MoE 路由与 Qiu et al.（2025）门控注意力中的 Sigmoid 门控。
- **残差网络与归一化层（§7.3, pp. 94–97）**：
  - Kaiming He, Xiangyu Zhang, Shaoqing Ren & Jian Sun（2015 / 2016），*Deep Residual Learning for Image Recognition*（ResNet）。
  - Sergey Ioffe & Christian Szegedy（2015），*Batch Normalization*。
  - Yuxin Wu & Kaiming He（2018），*Group Normalization*。
  - Biao Zhang & Rico Sennrich（2019），*Root Mean Square Layer Normalization*（RMSNorm）。
- **卷积层与延伸阅读（§7.3, pp. 97–99）**：
  - Mazet（2026），卷积基础性质、卷积定理及图像处理中相关与卷积的联系。

## 逐幕关键数值、符号与字幕勘误核对表

### Act 1 · 非线性监督学习与统一损失目标（镜 01–10；原片 `00:00:05–00:21:28` + `main_notes.pdf` pp. 80–82）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的含义与精确数值 |
|---|---|---|
| `00:01:10–00:01:49` | 六块白板教学法 | Tengyu Ma 说明放弃单页幻灯改用 **6 块白板**（`six boards`），兼顾跨屏视觉记忆与放慢推导节奏。 |
| `00:03:01–00:07:59`；p. 80 fn.1 | 参数非线性辨析 | $\theta_1 x_1^2 + \dots + \theta_d x_d^2$ 令 $z_j = x_j^2$ 后仍为线性模型；$\theta_1^2 x_1^2 + \dots + \theta_d^2 x_d^2$ 才对参数 $\theta$ 真正非线性。 |
| `00:05:25–00:05:50`；p. 80 | 上下标记号 | 上标 `(i)` 索引训练样本 $x^{(i)} \in \mathbb{R}^d$，下标 $j$ 索引坐标维度；单样本分析时可省略上标。 |
| `00:08:06–00:10:21`、`00:18:22–00:20:14`；p. 81 Eqs. 7.1–7.2 | 回归 MSE 与高斯 NLL | $J^{(i)}(\theta) = \frac{1}{2}(h_\theta(x^{(i)}) - y^{(i)})^2$；课堂学生追问导出 $y = h_\theta(x) + \epsilon, \epsilon \sim \mathcal{N}(0, \sigma^2)$ 负对数似然等价性。 |
| `00:11:03–00:18:22`；pp. 81–82 Eqs. 7.3–7.7 | Logits、Softmax 与交叉熵 | 二分类逻辑斯蒂与多分类 $k$ 维 logits $\bar{h}_\theta(x) \in \mathbb{R}^k$；字幕 `00:14:29` 的 `y-th cardinal` 勘误为 **`y-th coordinate`**；涵盖真实分布 $P^*$ 期望交叉熵与离散索引 vs one-hot 课堂问答。 |

### Act 2 · 随机优化与高维非凸几何地形（镜 11–20；原片 `00:21:28–00:36:46` + `main_notes.pdf` pp. 82–83）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的含义与精确数值 |
|---|---|---|
| `00:21:28–00:25:56`；pp. 82–83 Eqs. 7.8–7.9 | GD 与 SGD 无偏性 | 赋值号 `:=` 区别于等号 `=`；均匀抽样 $j \in \{1,\dots,n\}$ 满足 $\mathbb{E}_j[\nabla_\theta J^{(j)}(\theta)] = \nabla_\theta J(\theta)$。 |
| `00:26:19–00:27:21` | 数据规模与字幕勘误 | 字幕 `00:26:24` 的 `one-minute examples` 按语境勘误为 **`1 million examples`**（2015 年）对照 2026 年 **`1 trillion tokens`**。 |
| `00:28:13–00:32:48` | 高维局部极小与鞍点 | 提问镜 #1；字幕 `00:28:52` / `00:29:08` 的 `green` 勘误为 **`gradient`**；字幕 `00:32:29` 的 `categorize formula` 勘误为微分几何经典 **`Kac-Rice formula`**；条件为 $\nabla J(\theta)=0$ 且 $H(\theta) \succeq 0$。 |
| `00:32:51–00:34:46`；p. 83 Alg. 2 Eq. 7.10 | Mini-Batch 与 GPU 并行 | 无放回抽样 $B$ 条样本兼顾方差与并行利用率；课堂提及 **`10,000 GPUs`** 在 $B=1$ 时几乎全部空闲。 |
| `00:35:17–00:36:46`；p. 83 | 深度学习两大核心问题 | Question 1：如何定义架构 $\bar{h}_\theta(x)$；Question 2：如何用反向传播高效计算 $\nabla_\theta J^{(i)}(\theta)$。 |

### Act 3 · 从单神经元到深度 MLP、激活函数与表征学习（镜 21–30；原片 `00:36:46–01:04:45` + `main_notes.pdf` pp. 84–93）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的含义与精确数值 |
|---|---|---|
| `00:36:46–00:42:03`；pp. 84–87 Fig. 7.1 Eq. 7.11 | ReLU 与生物类比 | $\mathrm{ReLU}(t) = \max\{t, 0\}$；字幕 `00:41:18` 的 `bad idea` 按上下文勘误为 **`better idea`**，字幕 `00:41:39`/`00:41:43` 的 `artwork` 勘误为 **`network`**；讲义指出人工网络可达 `1,000` 层且大脑是否执行反传尚未定论。 |
| `00:42:03–00:54:25`；pp. 85–90 Figs. 7.2, Eqs. 7.12–7.23 | 堆叠、全连接与向量化 | 四项房屋特征（size, bedrooms, zip code, wealth）→ 隐层（family size, walkable, school quality）→ 无 ReLU 线性输出；列向量约定与 BLAS 加速；$r$ 层总参数量 $(d+1)m_1 + \dots + (m_{r-1}+1)m_r$。 |
| pp. 91–93 Eqs. 7.32–7.37 | 恒等塌缩与核方法联系 | 提问镜 #2 + 棉纸切面 #2：$\sigma(z)=z$ 令 $W^{[2]}W^{[1]}x = \tilde{W}x$ 退化为线性回归；倒数第二层 $a^{[r-1]} = \phi_\beta(x)$ 即自动习得特征映射。 |
| `00:55:44–00:58:20`、`01:03:53–01:04:45`；pp. 90–91 Eqs. 7.24–7.31 Fig. 7.3 | 激活函数谱系与维度漏斗 | 覆盖 Sigmoid、Tanh、Leaky ReLU、Swish/SiLU、GELU、$\mathrm{ReLU}^2$、Softplus 及 GLU/SwiGLU；课堂问答提及语言词表 `250k` 或视觉 `256×256×3` RGB 压缩至约 `2k` 隐藏宽度。 |

### Act 4 · 模块化抽象与残差连接 ResNet（镜 31–40；原片 `00:54:45–00:55:35`, `01:02:58–01:11:40` + `main_notes.pdf` pp. 93–95）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的含义与精确数值 |
|---|---|---|
| `00:54:45–00:55:35`、`01:02:58–01:03:53`；pp. 93–94 Eqs. 7.38–7.40 Fig. 7.4 | `MM` 与 `MLP` 模块化 | 字幕 `01:03:12` 的 `matrix modification` 勘误为 **`matrix multiplication`**，字幕 `01:03:33` 的 `multilayer perception` 勘误为 **`multilayer perceptron`**。 |
| `01:05:30–01:11:38`；pp. 94–95 Eqs. 7.41–7.42 Fig. 7.4 | `Res` 与 `ResNet-S` | 提问镜 #3：$\mathrm{Res}(z) = z + \sigma(\mathrm{MM}(\sigma(\mathrm{MM}(z))))$；残差差值直觉 $y - z$、实证 `2–3` 层最优、优化良态性解释，以及向视觉 ResNet 与 Transformer 的衔接。 |

### Act 5 · 归一化层（LayerNorm / RMSNorm）与卷积结构（镜 41–50；原片 `01:11:42–01:20:21` + `main_notes.pdf` pp. 95–99）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的含义与精确数值 |
|---|---|---|
| `01:11:45–01:16:39`；pp. 95–97 Eqs. 7.43–7.44, 7.51 fn.4 | `LN-S`、`LN` 与 `RMSNorm` | 经验方差除以 $m$ 而非 $m-1$（平方和等于 $m$）；可学习标量 $\beta, \gamma$；`RMSNorm` 省去均值平移仅留 $\gamma$（LLaMA、Qwen）；对比视觉 `BatchNorm` / `GroupNorm`。 |
| `01:16:43–01:18:56`；p. 96 Eqs. 7.45–7.50 | 尺度不变性与梯度细微处 | 防止激活飙升至 `10^{20}`；$\mathrm{LN}(\mathrm{MM}_{\alpha W, \alpha b}(z)) = \mathrm{LN}(\mathrm{MM}_{W, b}(z))$（末层 $W_{\mathrm{last}}$ 除外）；前向尺度不变而梯度并非尺度不变。 |
| `01:19:01–01:20:21`；pp. 97–99 Eqs. 7.52–7.55 | 1D/2D 卷积与托普利茨矩阵 | 提问镜 #4：字幕 `01:19:12` 的 `topless matrix` 勘误为 **`Toeplitz matrix`**；$k = 2\ell + 1$ 共享权重，参数由 $m^2$ 降至 $k$、算力由 $O(m^2)$ 降至 $O(km)$；多通道 `Conv1D` 为 $kCC'$，图像 `Conv2D` 为 $CC'k^2$（4D 张量 $C \times C' \times k \times k$）。 |

### Act 6 · 现代架构总装、尺度规律与反向传播衔接（镜 51–60；`main_notes.pdf` pp. 80–99）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的含义与精确数值 |
|---|---|---|
| pp. 80–99 | 全讲架构总装与棉纸切面 #3 | 镜 55 集中呈现 Eqs. 7.47–7.50 四步尺度不变性证明与 Dense/Conv1D/Conv2D 参数账本；镜 59–60 回归两大问题并以 Chapter 7.4 可微电路规模 $S$ 与反向传播 $O(S)$ 复杂度收束。 |

## 素材与许可声明

课堂视频、人工英文字幕与官方课程笔记版权归斯坦福大学及原作者 Tengyu Ma 与 Andrew Ng 所有。全片全部图形、三维数学曲面、矩阵变形与模块流图均以代码原生绘制（Remotion Canvas 2D / True 3B1B v4），不打包任何课堂录像片段、原声音轨或整页 PDF 截图。全片共设 **3 处** 300gsm 档案棉纸推导切面——**镜 08**（`Ma & Ng, CS229 Notes, §7.1, pp. 81–82`）、**镜 28**（`Ma & Ng, CS229 Notes, §7.2, pp. 91–93`）、**镜 55**（`Ma & Ng, CS229 Notes, §7.3, pp. 95–98`）——间距 `20 / 27` 镜（约 `14.5 / 19.5` 分钟 `>> 5` 分钟），全英文零汉字且右下角规范署名出处。
