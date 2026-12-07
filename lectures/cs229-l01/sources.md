# 资料来源与事实核对 · CS229 L01（什么是机器学习？监督学习、无监督学习与强化学习全景）

## 一手课堂原录与官方课程笔记

- **一手视频原录**：Andrew Ng，[Stanford CS229: Machine Learning · Autumn 2018 · Lecture 1: Introduction & Course Overview](https://www.youtube.com/watch?v=jGwO_UgTS7I)，总时长 `01:15:20`（`4,520s`）。本地人工英文字稿 `local/transcripts/cs229-l01/cs229-l01-2018.en.txt`（1,464 行，`[00:00:03]`–`[01:15:13]`；人工字幕源 `manual_en`，VTT 存 `local/transcripts/cs229-l01/jGwO_UgTS7I.en.vtt`）。
- **一手官方课程笔记**：Tengyu Ma & Andrew Ng，[Stanford CS229 Lecture Notes (`main_notes.pdf`)](https://cs229.stanford.edu/main_notes.pdf)（本地存档 `local/sources/cs229/main_notes.pdf`，278 PDF 页；纯文本 `local/sources/cs229/main_notes.txt`，15,901 行；目录 `local/sources/cs229/main_notes_toc.md`）。页码换算：`PDF 页码 = 印刷页码 + 1`。本讲直接锚定：
  - **Part I 引言（Supervised learning）**：印刷 pp. 6–8 / PDF pp. 7–9（波特兰 47 套房屋表、符号约定 $x^{(i)}, y^{(i)}, h: \mathcal{X} \mapsto \mathcal{Y}$、回归与分类定义）；
  - **Ch. 1 Linear regression**：印刷 pp. 9–10 / PDF pp. 10–11（二维房屋特征、$h_\theta(x) = \theta^T x$、$J(\theta)$ 与梯度下降衔接）；
  - **Ch. 5 Kernel methods & Ch. 6 Support vector machines**：印刷 pp. 49–50, 60 / PDF pp. 50–51, 61（特征映射 $\phi(x)$ 与核技巧）；
  - **Ch. 7 Deep learning & Ch. 8 Generalization**：印刷 pp. 80, 115 / PDF pp. 81, 116（神经网络预览与 Eq. 8.1 期望测试误差 $L(\theta)$）；
  - **Ch. 10 Clustering and k-means**：印刷 p. 147 / PDF p. 148（无标签样本集与 K均值质心更新）；
  - **Ch. 13 Independent components analysis**：印刷 pp. 173–174 / PDF pp. 174–175（鸡尾酒会问题、$x = As$、$W = A^{-1}$、$s^{(i)} = Wx^{(i)}$）；
  - **Ch. 19 Reinforcement learning**：印刷 pp. 227–228 / PDF pp. 228–229（奖励函数直觉、应用场景清单与 MDP 五元组 $(S, A, \{P_{sa}\}, \gamma, R)$）。
- **逐镜定位对应**：全部 40 镜逐一映射至 [transcript.md](transcript.md) 与 [storyboard.md](storyboard.md)。

## 经典学术文献与实验出处

- **机器学习定义与跳棋里程碑**：
  - Arthur L. Samuel（1959），*Some Studies in Machine Learning Using the Game of Checkers*，IBM Journal of Research and Development 3(3): 210–229。课堂 `00:36:21–00:38:15` 所引经典定义与跳棋自我对弈击败作者史实。
  - Tom M. Mitchell（1997），*Machine Learning*，McGraw-Hill，Ch. 1.1（Well-posed Learning Problems：经验 $E$、任务 $T$、性能指标 $P$）。课堂 `00:38:15–00:39:16` 逐字援引。
- **监督学习与 ALVINN 自动驾驶**：
  - Dean A. Pomerleau（1989），*ALVINN: An Autonomous Land Vehicle in a Neural Network*，NeurIPS 1989（CMU）。课堂 `00:52:27–00:58:01` 吴恩达现场解说的 10Hz 低分辨率灰度图输入、人类转向白条标签、反向传播收敛与单/双车道仲裁器演示。
  - 乳腺癌医学特征实例（clump thickness、uniformity of cell size、uniformity of cell shape、adhesion）：课堂 `00:49:13–00:49:33` 原述特征名（与经典 Wisconsin Breast Cancer 诊断特征集对应）。
- **系统工程策略与草稿书**：
  - Andrew Ng（2018），*Machine Learning Yearning*（免费在线草稿书）。课堂 `01:03:07–01:03:49` 口述，原英文字幕 `01:03:07` 误转写为 *“machine learning journey”*，此处按一手实名勘误核定。
- **无监督学习、ICA 与文本类比**：
  - Anthony J. Bell & Terrence J. Sejnowski（1995），*An Information-Maximization Approach to Blind Separation and Blind Deconvolution*，Neural Computation 7(6): 1129–1159（CS229 Ch. 13 ICA 核心背景）。
  - 词向量语义类比 `man : woman :: king : queen`、`Tokyo : Japan :: Washington DC : United States`：课堂 `01:10:16–01:10:37` 原述（源自 Tomas Mikolov et al. 2013 Word2Vec 经典结果）。
- **强化学习、斯坦福自主直升机与四足机器人**：
  - Pieter Abbeel, Adam Coates, Morgan Quigley & Andrew Y. Ng（2007），*An Application of Reinforcement Learning to Aerobatic Helicopter Flight*，NeurIPS 2006 / 2007（斯坦福自主特技直升机，课堂 `01:11:19–01:13:26` 原片）。
  - J. Zico Kolter, Pieter Abbeel & Andrew Y. Ng（2008），*Hierarchical Apprenticeship Learning, with Application to Quadruped Locomotion*（斯坦福 LittleDog 四足机器狗越障，课堂 `01:13:31–01:14:09` 原片）。
  - David Silver et al.（2016），*Mastering the Game of Go with Deep Neural Networks and Tree Search*，Nature 529: 484–489；Volodymyr Mnih et al.（2015），*Human-level control through deep reinforcement learning*（Atari）。课堂 `01:14:10–01:14:18` 提及。

## 逐幕关键数值、符号与字幕勘误核对表

### Act 1 · 什么是机器学习（镜 01–08；原片 `00:00:03–00:39:36`）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的含义与精确数值 |
|---|---|---|
| `00:00:52–00:01:03` | 电力类比 | 约 **100 年前**（`about 100 years ago`）电力兴起改变所有主要行业；「AI is the new electricity」。 |
| `00:03:12–00:03:22` | 互联网窗口类比 | 约 **20 年前**（`20 years ago`）进入互联网窗口；`00:02:35–00:02:39` 的 **6 个月 / 12 个月** 增长趋势。 |
| `00:06:42`、`00:10:24–00:12:56` | 课程周期与先修 | 斯坦福 **10 周**（`10 weeks`）学期；先修含 Big O / queues / stacks / binary trees、随机变量/期望/方差、矩阵/向量/特征向量；编程由 MATLAB/Octave 迁至 **Python / NumPy**。 |
| `00:29:51–00:33:58` | 课程层次关系 | `AI ⊃ Machine Learning ⊃ Deep Learning`；CS229（最重数学推导）对照 CS229a（偏应用、翻转课堂）与 CS230（专注深度学习）。 |
| `00:36:21–00:38:15` | Arthur Samuel | **1959** 西洋跳棋程序；自我对弈学习棋盘胜负模式，水平超过编写者本人；与语音识别、围棋并列窄任务里程碑。 |
| `00:38:15–00:39:16` | Tom Mitchell | Well-posed Learning Problem（**1997**）：经验 $E$、任务 $T$、性能指标 $P$；跳棋映射为 $E=$ 自我对弈海量棋局、$T=$ 下跳棋、$P=$ 下一局胜率。 |

### Act 2 · 监督学习（镜 09–16；原片 `00:39:36–00:58:01` + `main_notes.pdf` pp. 6–9, 49–50, 60）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的含义与精确数值 |
|---|---|---|
| `main_notes.pdf` p. 7；`00:41:16–00:41:44` | 房价数据集与记号 | 官方笔记给出波特兰 **47 套**房屋表：`2104 ft² → $400k`、`1600 ft² → $330k`、`2400 ft² → $369k`、`1416 ft² → $232k`、`3000 ft² → $540k`；原课口述帕洛阿尔托 `500 / 1,000 / 1,500 ft²` 与查询点 **`1,250 ft²`**。记号 $(x^{(i)}, y^{(i)})$（上标为样本索引非幂次）、训练集大小 $n$、假设函数 $h: \mathcal{X} \mapsto \mathcal{Y}$。 |
| `00:42:32–00:43:04`、`00:44:55–00:45:17` | 回归定义 | 目标 $y \in \mathbb{R}$ 连续；候选函数对比直线与二次曲线；课堂幽默备注不会按 $\pi \times 10^6$ 定价。 |
| `00:43:18–00:46:42` | 分类与 1D 符号投影 | 乳腺肿瘤良性 `0`（圆圈 `O`）/ 恶性 `1`（叉号 `×`）；多分类例为 **5 种**癌症（$K$ 个离散输出）。 |
| `00:47:16–00:49:56` | 高维特征 | 二维为肿瘤尺寸 + 年龄；真实医学特征列举 `clump thickness`、`uniformity of cell size`、`uniformity of cell shape`、`adhesion`（约 **5–6** 个乃至更多特征，超出 3D/4D 绘图能力）。 |
| `00:50:11–00:51:49`；`main_notes.pdf` pp. 49–50, 60 | SVM 无限维特征与核技巧 | 提问镜 #1 锚定原话 `how can the computer even store an infinite-dimensional vector`；核技巧 $K(x, z) = \phi(x)^T \phi(z)$ 避开显式存储无限维向量。 |
| `00:52:27–00:58:01` | CMU ALVINN | 原字幕 `00:52:31` 作 `DA Pomerleau`、`00:56:30` 作 `Alvin` → 实名 **Dean A. Pomerleau** 与 **ALVINN**。采样频率 **10 Hz**（`10 times per second`）；白条标人类转向，网络输出由均匀灰雾收敛为锐利峰；**2 套模型**（1-lane / 2-lane road，讲者于 `00:56:30` 自行更正最初口误的 2-lane/4-lane）+ `arbitrator` 仲裁器。 |

### Act 3 · 学习理论、策略与深度学习（镜 17–24；原片 `00:58:01–01:04:42` + `main_notes.pdf` pp. 80, 115）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的含义与精确数值 |
|---|---|---|
| `00:59:18–00:59:39` | 团队效率差 | 顶尖科技公司团队在失效方向白白耗费 **6 个月**（`six months`）。 |
| `01:00:44–01:02:52` | 两则软件工程类比 | 删光全部 C++ 语法报错行；新手盲改 C++ 为汇编 vs 老手先用 **Profiler** 查瓶颈；由 `black magic / tribal knowledge` 升级为系统工程学科。 |
| `main_notes.pdf` p. 115 Eq. 8.1 | 泛化误差定义 | 经验训练损失 $J(\theta) = \frac{1}{n}\sum_{i=1}^n (y^{(i)} - h_\theta(x^{(i)}))^2$ vs 测试分布 $\mathcal{D}$ 期望测试误差 $L(\theta) = \mathbb{E}_{(x,y)\sim\mathcal{D}}[(y - h_\theta(x))^2]$。 |
| `01:03:07–01:03:49` | 字幕勘误 | 原字幕 `machine learning journey` → 实为 Andrew Ng 免费系统工程草稿书 ***Machine Learning Yearning***。 |
| `01:03:55–01:04:42` | 深度学习定位 | 课程五大主题之三；覆盖神经网络训练与反向传播根基，同时保留 CS229 宽工具箱定位。 |

### Act 4 · 无监督学习与 ICA（镜 25–32；原片 `01:04:42–01:11:07` + `main_notes.pdf` pp. 147, 173–174）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的含义与精确数值 |
|---|---|---|
| `01:05:23–01:05:52`；`main_notes.pdf` p. 147 | K-means 聚类 | 仅给无标签输入 $\{x^{(1)}, \dots, x^{(n)}\}$；交替执行簇分配 $c^{(i)} := \arg\min_j \|x^{(i)} - \mu_j\|^2$ 与质心重算 $\mu_j$。 |
| `01:05:56–01:08:12` | 六大聚类实景 | Google News（数万篇日更、**BP Macondo** 油井泄漏聚合 CNN 与 Guardian）、基因微阵列、计算集群编组、社交网络（LinkedIn / Facebook）、市场细分（例举 **4 类**人群）、**Andrew Moore** 天文星系聚类。 |
| `01:08:17–01:10:00`；`main_notes.pdf` pp. 173–174 | 鸡尾酒会与 ICA | 学生追问确认无监督学习 ≠ 聚类；作业规模为 **5 位**同时发言者（`five people talking`）；数学模型 $x = As$、解混矩阵 $W = A^{-1}$、声源恢复 $s^{(i)} = Wx^{(i)}$。 |
| `01:10:04–01:11:07` | 无标签文本与商业判断 | 原话类比 `man : woman :: king : queen`、`Tokyo : Japan :: Washington DC : United States`；当前主要商业经济价值来自监督学习，无监督兼具实用场景与研究前沿。 |

### Act 5 · 强化学习与课程全景（镜 33–40；原片 `01:11:07–01:15:13` + `main_notes.pdf` pp. 227–228, 9–10）

| 原片位置 / 笔记页码 | 核对对象 | 定稿采用的含义与精确数值 |
|---|---|---|
| `01:11:19–01:12:22` | 斯坦福自主直升机 | 摆在吴恩达办公室的直升机、本人掌镜录像；**2 根**操纵杆（`two control sticks`）无人工逐毫秒最优标签 → 提问镜 #2。 |
| `01:12:22–01:14:09`；`main_notes.pdf` pp. 227–228 | 奖励信号与 MDP | 训狗类比（`good dog / bad dog` → `good helicopter / bad helicopter`）；多关节四足机器狗越障；MDP 形式化五元组 $(S, A, \{P_{sa}\}, \gamma, R)$。 |
| `01:14:09–01:14:53`；`main_notes.pdf` p. 227 | RL 应用版图 | 课堂提及 **Atari**、**AlphaGo**、机器人、物流系统；官方笔记 p. 227 并列蜂窝网络路由、营销策略、工厂控制、网页索引。 |
| `01:11:09–01:11:16`、`01:15:09–01:15:13`；`main_notes.pdf` pp. 9–10 | 五大支柱与衔接 | 吴恩达完整点名五大板块（Supervised、ML Strategy / Learning Theory、Deep Learning、Unsupervised、RL）；结尾自然衔接第二讲波特兰房价二维模型 $h_\theta(x) = \theta^T x$ 与最小二乘代价函数 $J(\theta)$。 |

## 素材与许可声明

课堂视频、原英文字幕与官方 PDF 课程笔记版权归斯坦福大学及原作者（Andrew Ng、Tengyu Ma 等）所有。全片全部图形、三维数学曲面、波形分离演示与架构地图均以代码原生绘制（Remotion Canvas 2D / Cinema v3），不打包任何课堂录像片段、原声音轨或整页 PDF 截图。全片共设 **3 处** `#F2F1EC` 浅米白学术文献暖纸切面——镜 **07**（`Samuel 1959; Mitchell 1997`）、镜 **21**（`Ma & Ng, CS229 Notes, p. 115`）、镜 **36**（`Ma & Ng, CS229 Notes, pp. 227–228`）——间距 `14 / 15` 镜（约 `8–9` 分钟 `>> 5` 分钟），右下角规范署名出处。
