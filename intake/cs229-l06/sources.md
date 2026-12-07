# 资料来源与事实核对 · Stanford CS229 L06（朴素贝叶斯多项事件模型与支持向量机：间隔、最优间隔分类器与拉格朗日对偶）

## 一手课堂原录与官方教材真源

- **课堂原片与逐字稿**：Stanford CS229 Autumn 2018 课程（Andrew Ng 主讲），[Stanford CS229: Machine Learning · Autumn 2018 · Lecture 6: Support Vector Machines](https://www.youtube.com/watch?v=lDwow4aOrtg)，全长 `01:20:57`（4,857 秒）。完整人工英文字幕逐字稿存于 `local/transcripts/cs229-l06/cs229-l06-2018.en.txt`（1,269 行，`[00:00:03]` 至 `[01:20:48]`）。
- **官方课程教材**：Tengyu Ma & Andrew Ng，[Stanford CS229 Main Lecture Notes](https://cs229.stanford.edu/main_notes.pdf)（本地备份 `local/sources/cs229/main_notes.pdf` 与 `local/sources/cs229/main_notes.txt`，共 278 PDF 页）。本讲精确覆盖：
  - **§4.2.1 Laplace smoothing**（pp. 45–47）
  - **§4.2.2 Event models for text classification**（pp. 47–48）
  - **Chapter 6 Support vector machines**：**§6.1 Margins: intuition**（pp. 60–61）、**§6.2 Notation**（p. 62）、**§6.3 Functional and geometric margins**（pp. 62–64）、**§6.4 The optimal margin classifier**（pp. 64–66）、**§6.5 Lagrange duality**（pp. 66–69，Eqs. 6.1–6.7），并精准收束于 §6.5 末段与 §6.6 导言对支持向量与对偶内积的预告。
- **参考文献溯源**：
  - 多元伯努利与多项事件模型命名源自 Andrew McCallum & Kamal Nigam（1998）文本分类研究（课堂 `[00:24:51]` 显式提及 Andrew McCallum）。
  - 凸分析与拉格朗日对偶延伸参考：`main_notes.pdf` p. 67 fn. 2 引用 R. T. Rockafellar (1970), *Convex Analysis*, Princeton University Press。

## 符号体系统一说明（2018 课堂原录 vs. 2026 修订教材）

| 数学量 | Autumn 2018 课堂板书（本片主记号） | Spring 2026 `main_notes.txt` | 说明 |
| :--- | :---: | :---: | :--- |
| 训练样本数 | $m$（$i = 1, \dots, m$） | $n$（$i = 1, \dots, n$） | 延续本系列 L02–L05 及 2018 课堂口述习惯，统一记训练样本数为 $m$ |
| 特征维数 / 邮件长度 | 特征维数 $n$；第 $i$ 封邮件词数 $n_i$ | 特征维数 $d$；第 $i$ 封邮件词数 $d_i$ | 本片统一以 $n$ 表特征维数、$n_i$ 表第 $i$ 封邮件长度 |
| 词典规模 | $10{,}000$（一般记 $|V|$） | $|V|$ | 课堂具体算例取 $|V| = 10{,}000$，通用公式统一记 $|V|$ 以避免与词索引 $k$ 撞车 |
| 未登录顶会词算例 | `NIPS`（词典第 $6{,}017$ 位） | `NeurIPS`（词典第 $35{,}000$ 位） | 口播与画面忠实采用课堂原录 `NIPS` / 第 $6{,}017$ 位，并注明新版笔记已同步更新为 `NeurIPS` |
| SVM 分类符号 | $y \in \{-1, +1\}$，$h_{w,b}(x) = g(w^T x + b)$ | $y \in \{-1, 1\}$，$h_{w,b}(x) = g(w^T x + b)$ | 课堂与教材完全一致，显式分离截距 $b = \theta_0$ 与权重向量 $w$ |
| 函数间隔与几何间隔 | $\hat{\gamma}^{(i)}, \hat{\gamma}$ 与 $\gamma^{(i)}, \gamma$ | $\hat{\gamma}^{(i)}, \hat{\gamma}$ 与 $\gamma^{(i)}, \gamma$ | 带帽号为函数间隔，不带帽号为几何间隔，满足 $\gamma^{(i)} = \hat{\gamma}^{(i)} / \|w\|$ |

## 逐幕数学公式、数据与原录核对表

### Act 1 · 零概率灾难与拉普拉斯平滑（镜 01–10；`[00:00:03–00:29:25]`；`main_notes.txt` §4.2.1–§4.2.2 pp. 45–48）

| 原片位置 / 教材页码 | 核对对象 | 定稿采用的精确事实与公式 |
| :--- | :--- | :--- |
| `[00:01:07–00:04:40]` / p. 45 | 多元伯努利朴素贝叶斯回顾 | 10,000 词词典二值指示特征 $x_j \in \{0,1\}$；条件独立分解 $p(x \mid y) = \prod_{j=1}^n p(x_j \mid y)$；参数 $\phi_y = p(y=1)$、$\phi_{j|y=0} = p(x_j=1 \mid y=0)$、$\phi_{j|y=1} = p(x_j=1 \mid y=1)$；贝叶斯后验 $p(y=1 \mid x) = \frac{p(x|y=1)p(y=1)}{p(x|y=1)p(y=1)+p(x|y=0)p(y=0)}$。 |
| `[00:04:42–00:09:28]` / pp. 45–46 | 未见词 NIPS 导致的 $0/0$ 崩溃 | 课堂算例：10,000 词词典中第 $6{,}017$ 位为 `NIPS`（笔记改称 `NeurIPS`、第 $35{,}000$ 位），训练集中从未出现该词，故 $\phi_{6017|y=1} = 0$ 且 $\phi_{6017|y=0} = 0$，测试时连乘含零因子导致 $p(y=1 \mid x) = \frac{0}{0 + 0}$。 |
| `[00:09:49–00:14:22]` | 斯坦福橄榄球算例与拉普拉斯日出问题 | 斯坦福橄榄球队客场四连败（对阵 Wake Forest、Oregon State、Arizona、Caltech，0 胜 4 负）：MLE 得 $0 / (0 + 4) = 0$；拉普拉斯平滑分子加 $1$、分母加 $2$ 得 $(0+1)/(4+2) = 1/6$。溯源拉普拉斯估算“看过 $10{,}000$ 次日出后明天太阳升起的概率”，在 $[0, 1]$ 均匀贝叶斯先验下构成贝叶斯最优估计。 |
| `[00:14:24–00:16:58]` / pp. 46–47 | 一般 $k$ 取值与朴素贝叶斯拉普拉斯平滑 | $k$ 取值变量 $\phi_j = \frac{1 + \sum_{i=1}^m \mathbf{1}\{z^{(i)}=j\}}{k + m}$（恒满足 $\sum_{j=1}^k \phi_j = 1$ 且 $\phi_j > 0$）；二值朴素贝叶斯平滑为 $\phi_{j|y=1} = \frac{1 + \sum_{i=1}^m \mathbf{1}\{x_j^{(i)}=1 \wedge y^{(i)}=1\}}{2 + \sum_{i=1}^m \mathbf{1}\{y^{(i)}=1\}}$，$\phi_{j|y=0}$ 同理；类别先验 $\phi_y$ 两类通常样本充足，实践中是否平滑影响不大。 |
| `[00:17:29–00:20:16]` / p. 45 | 连续特征离散化 | “房屋 30 天内能否售出”二分类问题中将面积划为 4 个分箱（$<400$、$400\text{–}800$、$800\text{–}1200$、$>1200$ 平方英尺，笔记例 890 平方英尺落入第 3 桶），将 $p(x_j \mid y)$ 换为多项分布；工程经验常先离散为 10 个分箱。 |
| `[00:20:17–00:29:25]` / pp. 47–48 | 多元伯努利 vs 多项事件模型 | 垃圾邮件 `"Drugs, buy drugs now"`（词典 `a`=1、`aardvark`=2、`buy`=800、`drugs`=1600、`now`=6200）：多元伯努利 10,000 维 0/1 向量丢失 `"drugs"` 出现两次的词频，把 5 词与 1,000 词邮件压成同长；多项事件模型将其编码为 4 维变长索引向量 $[1600, 800, 1600, 6200]$（长 $n_i$、每项 $x_j \in \{1,\dots,|V|\}$），外形同为 $p(y)\prod_{j=1}^{n_i} p(x_j \mid y)$，且 $\phi_{k|y=0} = p(x_j = k \mid y = 0)$ 与词位 $j$ 无关。 |

### Act 2 · 多项事件模型 MLE、工程方法论与迈向 SVM（镜 11–20；`[00:29:26–00:54:14]`；`main_notes.txt` §4.2.2 p. 48 & Ch. 6 p. 60）

| 原片位置 / 教材页码 | 核对对象 | 定稿采用的精确事实与公式 |
| :--- | :--- | :--- |
| `[00:29:26–00:32:05]` / p. 48 | 多项事件模型联合似然与 MLE | 联合似然 $\mathcal{L}(\phi_y, \phi_{k|y=0}, \phi_{k|y=1}) = \prod_{i=1}^m \big(\prod_{j=1}^{n_i} p(x_j^{(i)} \mid y^{(i)})\big) p(y^{(i)})$；$\phi_{k|y=0} = \frac{\sum_{i=1}^m \mathbf{1}\{y^{(i)}=0\}\sum_{j=1}^{n_i}\mathbf{1}\{x_j^{(i)}=k\}}{\sum_{i=1}^m \mathbf{1}\{y^{(i)}=0\} n_i}$。课堂算例：正常邮件总词数 $100{,}000$ 中 `"drugs"` 出现 $200$ 次，得 $200 / 100{,}000$。 |
| `[00:32:06–00:35:15]` / p. 48 | 词表规模 $|V|$ 平滑、`UNK` 与指示函数 | 多项事件模型拉普拉斯平滑分子加 $1$、分母加 $|V|$（课堂中 $|V| = 10{,}000$，特别澄清此处 $k$ 为词索引而非取值数）：$\phi_{k|y=0} = \frac{1 + \sum_{i=1}^m \sum_{j=1}^{n_i} \mathbf{1}\{x_j^{(i)}=k \wedge y^{(i)}=0\}}{|V| + \sum_{i=1}^m \mathbf{1}\{y^{(i)}=0\} n_i}$。未登录词策略：① 忽略丢弃；② 高频前 $10{,}000$ 词之外映射至 `UNK`。指示函数 $\mathbf{1}\{2=1+1\}=1$、$\mathbf{1}\{3=5\}=0$。 |
| `[00:35:26–00:43:25]` | 快速基线与误差分析工程原则 | 朴素贝叶斯与 GDA 非迭代、极易实现，虽精度常逊于逻辑回归、SVM、神经网络，却是极佳的快速起步基线；类比写 $10{,}000$ 行代码绝不最后才首次编译；反垃圾邮件实战中故意拼错 `M0RTGAGE`、伪造邮件头、抓取网页 URL 每一项都是 3–6 个月深坑，应先看基线错分样本再决定主攻方向。 |
| `[00:43:47–00:54:14]` / p. 60 | 词嵌入问答、高维映射与 SVM 路线图 | 朴素贝叶斯无法感知 `one`/`two`、`mother`/`father`、`London`/`Tokyo` 的语义相近性（神经网络词嵌入可解决，见 CS230/CS224N）。面对非线性边界，可将 $(x_1, x_2)$ 映射到 $\phi(x) = [x_1, x_2, x_1^2, x_2^2, x_1 x_2, \dots]^T$（如 $\mathbb{R}^2 \to \mathbb{R}^5$）拟合椭圆，但手工挑特征（如 $\sqrt{x_1}$ 或 $x_1 x_2^{2/3}$）难以穷举。SVM 开箱即用无需微调学习率 $\alpha$；三步路线：最优间隔分类器（今日）→ 核技巧映射到 $\mathbb{R}^{100000}$ 乃至 $\mathbb{R}^\infty$（下讲）→ 不可分软间隔（下讲）。 |

### Act 3 · 间隔直觉、SVM 符号与函数间隔的缩放陷阱（镜 21–30；`[00:54:14–01:11:24]`；`main_notes.txt` §6.1–§6.3 pp. 60–63）

| 原片位置 / 教材页码 | 核对对象 | 定稿采用的精确事实与公式 |
| :--- | :--- | :--- |
| `[00:54:14–01:00:02]` / pp. 60–61 | 预测置信度与物理间隔直觉 | 逻辑回归中 $y^{(i)}=1$ 希望 $\theta^T x^{(i)} \gg 0$、$y^{(i)}=0$ 希望 $\theta^T x^{(i)} \ll 0$；二维线性可分点集上绿线与红线均零训练误差，但绿线远离所有样本（笔记三点 A 远离边界最笃定、C 紧贴边界最脆弱、B 居中）。 |
| `[01:00:02–01:03:20]` / p. 62 | SVM 符号体系 | 类别标签改为 $y \in \{-1, +1\}$；$g(z) = 1$（$z \ge 0$），$-1$（$z < 0$）；去掉 $x_0 = 1$，分离截距 $b = \theta_0$ 与法向权重 $w = [\theta_1, \dots, \theta_n]^T \in \mathbb{R}^n$，假设写作 $h_{w,b}(x) = g(w^T x + b)$。 |
| `[01:03:36–01:09:01]` / pp. 62–63 | 函数间隔定义 | 单样本函数间隔 $\hat{\gamma}^{(i)} = y^{(i)}(w^T x^{(i)} + b)$（$\hat{\gamma}^{(i)} > 0 \iff$ 分类正确）；训练集函数间隔 $\hat{\gamma} = \min_{i=1,\dots,m} \hat{\gamma}^{(i)}$（最坏样本短板）。 |
| `[01:09:11–01:11:11]` / p. 63 | 函数间隔缩放作弊与归一化线索 | $(w, b) \mapsto (2w, 2b)$ 或 $(10w, 10b)$ 或 $(w/17, b/17)$ 均不改变 $h_{w,b}(x)$ 与分隔超平面，却令 $\hat{\gamma}^{(i)}$ 按同比例虚增；施加 $\|w\|_2 = 1$ 或除以 $\|w\|$ 即可封堵缩放作弊。 |

### Act 4 · 几何间隔推导与最优间隔分类器的凸化变形（镜 31–40；`[01:11:24–01:20:48]`；`main_notes.txt` §6.3–§6.4 pp. 63–66）

| 原片位置 / 教材页码 | 核对对象 | 定稿采用的精确事实与公式 |
| :--- | :--- | :--- |
| `[01:11:24–01:17:06]` / pp. 63–64 | 垂足证明与带符号几何间隔 | 法向量 $w$ 以 $90^\circ$ 垂直于超平面 $w^T x + b = 0$，单位法向量为 $w/\|w\|$。正类样本 $A = x^{(i)}$ 的垂足 $B = x^{(i)} - \gamma^{(i)} \frac{w}{\|w\|}$ 满足 $w^T B + b = 0 \implies \gamma^{(i)} = \frac{w^T x^{(i)} + b}{\|w\|}$。一般带符号几何间隔 $\gamma^{(i)} = y^{(i)}\big((w/\|w\|)^T x^{(i)} + b/\|w\|\big) = \frac{\hat{\gamma}^{(i)}}{\|w\|}$，训练集几何间隔 $\gamma = \min_{i=1,\dots,m} \gamma^{(i)}$；对参数缩放完全不变，且 $\|w\|=1$ 时 $\gamma^{(i)} = \hat{\gamma}^{(i)}$。 |
| `[01:17:06–01:20:48]` / pp. 64–66 | 最优间隔分类器三步等价变形 | ① 原始问题：$\max_{\gamma,w,b} \gamma$ s.t. $y^{(i)}(w^T x^{(i)}+b) \ge \gamma,\; \|w\|=1$（约束 $\|w\|=1$ 非凸）；② 消去单位球约束：$\max_{\hat{\gamma},w,b} \frac{\hat{\gamma}}{\|w\|}$ s.t. $y^{(i)}(w^T x^{(i)}+b) \ge \hat{\gamma}$（目标 $\hat{\gamma}/\|w\|$ 非凸）；③ 利用缩放自由度固定 $\hat{\gamma}=1$，最大化 $1/\|w\|$ 等价于最小化 $\frac{1}{2}\|w\|^2$，得标准凸二次规划（QP）：$\min_{w,b} \frac{1}{2}\|w\|^2$ s.t. $y^{(i)}(w^T x^{(i)}+b) \ge 1$（$i=1,\dots,m$），凸二次目标 + 线性约束，可用商用 QP 软件求解。 |

### Act 5–6 · 拉格朗日对偶、KKT 条件与支持向量黎明（镜 41–60；`main_notes.txt` §6.5 pp. 66–69 & §6.6 导言）

| 原片位置 / 教材页码 | 核对对象 | 定稿采用的精确事实与公式 |
| :--- | :--- | :--- |
| §6.5 pp. 66–67 | 等式拉格朗日与一般原问题 | 等式约束 $\min_w f(w)$ s.t. $h_i(w)=0$ 对应 $\mathcal{L}(w,\beta) = f(w) + \sum_{i=1}^l \beta_i h_i(w)$，令 $\frac{\partial \mathcal{L}}{\partial w_i}=0,\; \frac{\partial \mathcal{L}}{\partial \beta_i}=0$。推广到含不等式原问题：$\min_w f(w)$ s.t. $g_i(w) \le 0$（$i=1,\dots,k$），$h_i(w)=0$（$i=1,\dots,l$），构造广义拉格朗日 $\mathcal{L}(w,\alpha,\beta) = f(w) + \sum_{i=1}^k \alpha_i g_i(w) + \sum_{i=1}^l \beta_i h_i(w)$（Eq. 6.1）。 |
| §6.5 pp. 67–68 | 原函数 $\theta_P(w)$、对偶函数 $\theta_D(\alpha,\beta)$ 与弱对偶 | $\theta_P(w) = \max_{\alpha,\beta:\alpha_i \ge 0} \mathcal{L}(w,\alpha,\beta)$（Eq. 6.2）：满足原约束时等于 $f(w)$，违背任一约束时等于 $+\infty$，故 $p^* = \min_w \theta_P(w) = \min_w \max_{\alpha,\beta:\alpha_i\ge 0} \mathcal{L}$ 等价原问题。交换次序得对偶问题 $d^* = \max_{\alpha,\beta:\alpha_i \ge 0} \theta_D(\alpha,\beta) = \max_{\alpha,\beta:\alpha_i \ge 0} \min_w \mathcal{L}$，恒满足弱对偶 $d^* \le p^*$。 |
| §6.5 pp. 68–69 | Slater 强对偶与 KKT 五条条件 | 若 $f$ 与 $g_i$ 为凸函数（二阶可微时 Hessian 半正定）、$h_i(w)=a_i^T w + b_i$ 为仿射函数、且 $g_i$ 严格可行（$\exists w$ 使 $\forall i,\; g_i(w) < 0$），则存在 $(w^*,\alpha^*,\beta^*)$ 使强对偶 $p^* = d^* = \mathcal{L}(w^*,\alpha^*,\beta^*)$ 成立，且充要满足 KKT 五条条件（Eqs. 6.3–6.7）：$\frac{\partial \mathcal{L}}{\partial w_i}=0$、$\frac{\partial \mathcal{L}}{\partial \beta_i}=0$、$\alpha_i^* g_i(w^*)=0$、$g_i(w^*) \le 0$、$\alpha_i^* \ge 0$。 |
| §6.5 p. 69 & §6.6 衔接 | 互补松弛、支持向量与内积预告 | 方程 (6.5) $\alpha_i^* g_i(w^*) = 0$ 为 KKT 对偶互补松弛条件：$\alpha_i^* > 0 \implies g_i(w^*) = 0$（激活约束），对应 SVM 间隔边界上满足 $y^{(i)}(w^{*T} x^{(i)} + b^*) = 1$ 的少数支持向量；远离边界的样本（$g_i(w^*) < 0$）必有 $\alpha_i^* = 0$。对 SVM 拉格朗日函数 $\mathcal{L}(w,b,\alpha) = \frac{1}{2}\|w\|^2 - \sum_{i=1}^m \alpha_i [y^{(i)}(w^T x^{(i)}+b)-1]$ 令 $\nabla_w \mathcal{L} = 0$ 得 $w^* = \sum_{i=1}^m \alpha_i^* y^{(i)} x^{(i)}$，预测仅依赖内积 $\langle x^{(i)}, x \rangle$，为第 7 讲核技巧与 SMO 收敛检验铺平道路。 |

## 素材与许可

课堂原片与字幕版权归 Stanford University / Stanford Online 所有；官方教材版权归 Tengyu Ma & Andrew Ng 所有。全片 3 处 `#F2F1EC` 暖纸学术文献切面仅限镜 **05**（一般 $k$ 取值与二值朴素贝叶斯拉普拉斯平滑公式，`Ma & Ng, CS229 Notes §4.2.1`）、镜 **27**（SVM 符号与函数间隔正式定义，`Ma & Ng, CS229 Notes §6.2–§6.3`）与镜 **49**（广义拉格朗日、原对偶极小极大不等式与 Slater 强对偶定理，`Ma & Ng, CS229 Notes §6.5`），相邻间距分别为 22 镜（约 12 分钟）与 22 镜（约 12 分钟），均远超 5 分钟红线，右下角规范署名。本仓库不提交课堂录像、音轨或整页 PDF 截图。
