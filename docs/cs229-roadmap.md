# Stanford CS229（Autumn 2018 · Andrew Ng）3Blue1Brown 金标动画生产路线图（True 3B1B v4 Gold）

> **Spring 2026 重制版**从 [E08-motion 视觉基准与可重放样片](../pipeline/examples/cs229-e08/README.md) 开始。以下为 Autumn 2018 旧版路线，不用旧讲号、旧预告或旧画面给重制版定调。

本路线图规划 **Stanford CS229: Machine Learning（Autumn 2018，Andrew Ng 主讲，全 20 讲 + 1 节 Learning Theory Discussion Section，共 21 集）** 的全链路 **True 3B1B v4** 动画制作方案，全面执行 [VISUAL_CONSTITUTION_v4.md](../production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v4.md)（纯英文极简几何画布 + 4× 无 Hinting 文字引擎 + 300gsm 档案棉纸 + 英文 `Orus` 学者原声 + Master Edition 深度时长 + 本地优先零 GCS 交付），目标做到 **Pilot 先行定调、后续各集一次过审（“只审一遍就够”）**。

---

## 1. 课程真源、命名与交付契约

| 维度 | 锁定规范 |
| :--- | :--- |
| **课程代号 / Slug 规范** | `cs229-l01` .. `cs229-l20`（20 讲正课）+ `cs229-d01`（Learning Theory Discussion Section） |
| **一手视频原录真源** | Stanford CS229 Autumn 2018 官方 21 集英文录像列表（`local/sources/cs229/playlist_raw.jsonl`），逐集用 `yt-dlp` 采集真实英文课堂原录至 `local/transcripts/<slug>/<slug>-2018.en.txt` |
| **一手书面教材真源** | 官方完整讲义 `local/sources/cs229/main_notes.pdf` / `main_notes.txt`（Tengyu Ma & Andrew Ng，278 页，Parts I–VI · Chapters 1–21 + Appendix A） |
| **文字真源红线** | **LLM 不参与文字创作**：100% 逐字忠实于 Andrew Ng 真实课堂英文口述逻辑、推导步骤、课堂问答与 `main_notes.pdf` 符号/定理；严禁编造课堂外比喻、注水过渡或未核验数据 |
| **视觉与引擎标准** | `VISUAL_CONSTITUTION_v4.md`（True 3B1B v4：纯英文极简画布 `on_screen_terms: "en"` 零画内中文、4× 超采样无 Hinting 文字精灵引擎 `draw.ts`、零抖动锁定 2D 相机 `kit.ts`、300gsm 档案棉纸与 `PAPER_INK` 水彩钢笔原语、`cinema3d.ts` 3D 数学舞台） |
| **Master Edition 时长标准（Option A）** | 对齐 CS336 `40–48 min` 深度：**`cs229-l02..l20` + `cs229-d01`（6 幕 × 10 镜 = 60 镜）锁定 `42–46 min`**（~105–118 英文词/镜，总计 ~6,300–7,000 词 @ ~155 wpm）；**`cs229-l01`（5 幕 × 8 镜 = 40 镜）锁定 `30–34 min`**（~115–125 英文词/镜，总计 ~4,600–5,000 词） |
| **渲染与字幕交付** | 零 Swap 低负载原生 Skia 1080p60 无硬字幕渲染（`--engine native --low-priority --native-workers 3 --no-subtitles`）+ Vertex 后置顺译外挂双语字幕（`.zh.srt`/`.en.srt`/`.zh.vtt`/`.zh.ass`）+ 1s `mov_text` 软封装 |
| **交付政策（Local-Only · NO GCS）** | **严禁上传至任何 GCS 存储桶**：终版母片与外挂字幕保留于本地 `local/renders/<slug>/`；仅当用户明确要求云端分享时才按需上传至 Google Drive `CS229-Renders` |

---

## 2. 锁定英文原声配置（Vertex AI `Orus`）与纯英文画布纪律

CS229 全系列（`cs229-l01..l20` + `cs229-d01`）与 MiniMax-M4 统一采用 **英文学者原声（`audio_language: "en"`）+ 纯英文极简画布（`on_screen_terms: "en"`）+ 外挂中英双语字幕（`subtitle_language: "zh"`, `subtitle_mode: "external"`）**：

| 参数 | 锁定值 |
| :--- | :--- |
| **Backend / Location** | Vertex AI（`backend: "vertex"`，`location: "global"`） |
| **TTS 模型** | `gemini-3.8-flash-tts` |
| **Voice** | **`Orus`**（`brief.json` 中写 `"voice": "gemini:Orus"`；不设置中文 `tts_style`，复用 CS336 成熟自然英文学者人设） |
| **目标语速与字数** | ~150–160 wpm；60 镜正课 ~105–118 词/镜（`42–46 min`），40 镜 `l01` ~115–125 词/镜（`30–34 min`） |
| **画面语言（`on_screen_terms`）** | **`"en"`（零画内中文 · `[V4-NO-ON-SCREEN-CJK]` 硬拦截）**：1920×1080 画布及 300gsm 档案棉纸卡内严禁出现任何汉字；仅呈现大尺度纯几何、`g.tex` 公式与极稀疏 1–3 词英文标签 |
| **外挂与软封装字幕** | 母片严格无硬字幕（`--no-subtitles`），后置由英文 Cloud STT 词钟顺译导出 `.zh.srt` / `.en.srt` / `.zh.vtt` / `.zh.ass` 并 1s 无损软封装 `mov_text` |

### 英文口播数学与门禁卫生

- 所有数学表达式写作自然流畅的英文口述（如 `theta transpose x`、`J of theta`、`h sub theta of x`、`x superscript i`、`R to the n`），严禁残留原始 LaTeX 反斜杠、裸下划线或分号。
- 严格遵守提问镜问号锁（`--strict-gold`）：仅 `kind: "question"` 提问镜允许且必须包含 `?`（口播后挂载 `holdFrames: 180` / `3.0s` 金色思考圆弧）；一切非提问镜必须 `0` 个 `?`。
- 合成后必须通过 `pipeline/act_audio.py verify-boundaries <slug> --verify-stt`，拦截一切 `>= 1.40s` 的 **`[TTS-GLITCH-SILENCE]`** 声码器崩坏、Prompt-Leak 与 `#449` 边界错切。

---

## 3. 全课程 20 讲 + Discussion Section 知识地图（含 `main_notes.pdf` 映射）

> 以下视频 ID 与原始时长均直接取自 `local/sources/cs229/playlist_raw.jsonl`；讲义章节号直接对应 `local/sources/cs229/main_notes.pdf`（Parts I–VI，Chapters 1–21 + Appendix A）。

| 序号 | Slug | 原课标题（Autumn 2018） | YouTube ID | 原课时长 | 目标成片时长 | `main_notes.pdf` 对应章节 | 标志性 True 3B1B v4 核心数学舞台 |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- | :--- |
| 01 | `cs229-l01` | Lecture 1 - Introduction & Course Overview | `jGwO_UgTS7I` | 1:15:20 | 30–34m (40 镜) | Part I 引言 (pp. 6–8) | 监督/无监督/强化学习三域纯几何空间地图与房价拟合初探 |
| 02 | `cs229-l02` | Lecture 2 - Linear Regression and Gradient Descent | `4b4MUYve_U8` | 1:18:17 | 42–46m (60 镜) | Ch. 1.1–1.2 (pp. 9–16) | `cinema3d.ts` 旋转二次损失碗 $J(\theta)$ + 梯度下降/SGD 轨迹 + 正规方程投影 |
| 03 | `cs229-l03` | Lecture 3 - Locally Weighted & Logistic Regression | `het9HFqo1TQ` | 1:19:34 | 42–46m (60 镜) | Ch. 1.3–1.4, Ch. 2.1, 2.4 (pp. 16–29) | 局部高斯窗带宽 $\tau$ 滑动扫频 + Sigmoid 概率曲面与牛顿法切线逼近 |
| 04 | `cs229-l04` | Lecture 4 - Perceptron & Generalized Linear Model | `iZTeva0WSTQ` | 1:22:02 | 42–46m (60 镜) | Ch. 2.2–2.3, Ch. 3 (pp. 24–34) | 指数族统一框架（自然参数 $\eta$ → 规范响应函数 $g(\eta)$）与 Softmax 概率单纯形 |
| 05 | `cs229-l05` | Lecture 5 - GDA & Naive Bayes | `nt63k3bfXS0` | 1:18:52 | 42–46m (60 镜) | Ch. 4 (pp. 35–48) | `cinema3d.ts` 双峰多元高斯等高面截出线性决策边界 + Laplace 平滑概率条 |
| 06 | `cs229-l06` | Lecture 6 - Support Vector Machines | `lDwow4aOrtg` | 1:20:57 | 42–46m (60 镜) | Ch. 6.1–6.6 (pp. 60–72) | 3D 几何间隔超平面与支持向量推挤 + 拉格朗日对偶鞍点博弈 |
| 07 | `cs229-l07` | Lecture 7 - Kernels | `8NYoQiRANpg` | 1:20:25 | 42–46m (60 镜) | Ch. 5, Ch. 6.7–6.8 (pp. 49–59, 73–78) | `cinema3d.ts` 不可分点集经核映射 $\phi(x)$ 抬升至高维线性可分 + RBF 核峰与 SMO 坐标上升 |
| 08 | `cs229-l08` | Lecture 8 - Data Splits, Models & Cross-Validation | `rjbkWSTjHzM` | 1:23:26 | 42–46m (60 镜) | Ch. 8.1, Ch. 9 (pp. 115–123, 137–145) | 偏差-方差靶心分解 + 交叉验证折叠滑窗 + L1/L2 正则化等高线相切 |
| 09 | `cs229-d01` | Discussion Section: Learning Theory | `iVOxMcumR4A` | 1:26:03 | 42–46m (60 镜) | Ch. 8.3 (pp. 128–136) | Hoeffding 尾部收缩 + 联合界与有限假设集样本复杂度 + VC 维打散几何 |
| 10 | `cs229-l09` | Lecture 9 - Decision Trees and Ensemble Methods | `wr9gUr-eWdA` | 1:20:41 | 42–46m (60 镜) | *原录精编（补充讲义）* | 特征空间递归轴对齐分割 + 信息增益/熵减树 + Bagging/Random Forest/Boosting |
| 11 | `cs229-l10` | Lecture 10 - Introduction to Neural Networks | `MfIjxPh6Pys` | 1:20:14 | 42–46m (60 镜) | Ch. 7.1–7.3 (pp. 80–98) | 多层非线性激活对特征空间的连续弯曲折叠 + 模块结构流带 |
| 12 | `cs229-l11` | Lecture 11 - Backprop & Improving Neural Networks | `zUazLXZZA2U` | 1:16:38 | 42–46m (60 镜) | Ch. 7.4–7.5 (pp. 99–113) | 前向/反向计算图双色梯度回传流带 + 向量化矩阵批处理与初始化方差守恒 |
| 13 | `cs229-l12` | Lecture 12 - Debugging ML Models and Error Analysis | `ORrStCArmP4` | 1:18:55 | 42–46m (60 镜) | *原录精编（Andrew Ng 工程诊断）* | 学习曲线诊断矩阵（High Bias vs High Variance）+ 消融分析与误差归因漏斗 |
| 14 | `cs229-l13` | Lecture 13 - Expectation-Maximization Algorithms | `rVfZHWTwXSA` | 1:20:31 | 42–46m (60 镜) | Ch. 10, Ch. 11.1–11.3 (pp. 147–161) | K-Means Voronoi 交替收敛 + Jensen 不等式 ELBO 紧致下界反复托举对数似然 |
| 15 | `cs229-l14` | Lecture 14 - EM Algorithm & Factor Analysis | `tw6cmL5STuY` | 1:19:48 | 42–46m (60 镜) | Ch. 11.4, Factor Analysis (pp. 160–162 + 原录) | 高维少量样本奇异协方差困境 → 低维潜变量线性流形生成与 EM 迭代 |
| 16 | `cs229-l15` | Lecture 15 - PCA and ICA | `dyb_cFywuik` | 1:18:35 | 42–46m (60 镜) | Ch. 12, Ch. 13.1 (pp. 167–174) | `cinema3d.ts` 点云协方差椭球旋转对准最大方差主轴 $u_1$ 与正交投影残差最小化 |
| 17 | `cs229-l16` | Lecture 16 - Independent Component Analysis & RL | `YQA9lLdLig8` | 1:18:10 | 42–46m (60 镜) | Ch. 13.2–13.3, Ch. 19.1 (pp. 175–178, 227–230) | 鸡尾酒会混合信号非高斯峭度解混 + 雅可比行列式体积缩放 + MDP 五元组开篇 |
| 18 | `cs229-l17` | Lecture 17 - MDPs & Value/Policy Iteration | `d5gaWTo6kDM` | 1:19:14 | 42–46m (60 镜) | Ch. 19.1–19.3, 19.5 (pp. 227–233, 241–243) | 网格世界贝尔曼最优方程压缩映射 + Value Iteration 波纹扩散 vs Policy Iteration |
| 19 | `cs229-l18` | Lecture 18 - Continuous State MDP & Model Simulation | `QFu5nuc-S0s` | 1:20:15 | 42–46m (60 镜) | Ch. 19.4 (pp. 234–241) | 倒立摆/直升机连续相空间离散化维数灾难 → Fitted Value Iteration (FVI) 平滑曲面逼近 |
| 20 | `cs229-l19` | Lecture 19 - Reward Model & Linear Dynamical System | `0rt2CsEQv6U` | 1:21:07 | 42–46m (60 镜) | Ch. 20 (pp. 244–257) | 有限时域 LQR Riccati 反向递推 + 非线性动力学切线线性化（DDP）与 Kalman LQG |
| 21 | `cs229-l20` | Lecture 20 - RL Debugging and Diagnostics | `pLhPQynL0tY` | 1:12:43 | 42–46m (60 镜) | *原录精编 + Ch. 21 衔接* | Simulator vs Reward vs Optimizer 三元归因诊断 + Policy Gradient 展望 |

> 注：`main_notes.pdf`（Spring 2026 修订版）额外包含的 Part V（Diffusion / Foundation Models / LLMs / Reasoning）与 Ch. 8.2（Double Descent）、Ch. 21（REINFORCE / PPO）可按需在后续扩展为 CS229 Modern Supplement 番外篇，正课 21 集严格忠实于 Autumn 2018 原录主线。

---

## 4. Pilot 先行 + 一次过审 QA 工作流（Pilot-First One-Pass QA）

### 阶段 0：Pilot 先行定调（`cs229-l01` + `cs229-l02`）
在铺开全部 21 集之前，先跑通 Pilot 验证全套 True 3B1B v4 指标：
1. **英文原录采集与零编造定稿**：`yt-dlp` 拉取真实英文原录至 `local/transcripts/<slug>/<slug>-2018.en.txt`，对照 `main_notes.txt` 锁定 `intake/<slug>/`（`audio_language: "en"`, `voice: "gemini:Orus"`, `on_screen_terms: "en"`, `subtitle_mode: "external"`, Master Edition 词数配额）。
2. **声音母带与 `[TTS-GLITCH-SILENCE]` 门禁**：Vertex AI (`global`) `gemini-3.8-flash-tts` + `Orus` 整幕合成 → `act_audio.py verify-boundaries --verify-stt` 全绿 → `cloud_align.py --mode stt --backend vertex` 0.05s 词钟锁定 → Lyria 3 L08 克制配乐。
3. **True 3B1B v4 样板幕 + Swarm 并行实现**：独立 worktree `feat/<slug>-40m-scaffold` 脚手架化（`scaffold_40m.py` 自动装配 `pipeline/templates/true3b1b/` 4× 无 Hinting 文字引擎 + 300gsm 棉纸 + 锁定 2D 相机 + `__skiaCreateCanvas`）→ 高审美模型精雕 1 幕样板 → Swarm 原生多 Agent 并行实现其余各幕。
4. **零 Swap 低负载本地无字幕出片 + 后置外挂字幕（Local-Only · NO GCS）**：
   - `render_host.py <slug> --script render:full --worktree ... --engine native --low-priority --native-workers 3 --no-subtitles`
   - `subtitles.py build <slug> --worktree ... --backend vertex --workers 3 --soft-mux ... --soft-mux-out ...`（验证 0 覆盖断档 + 跨词敏感词清零）。
5. **一次过审五步签核（呈报用户前全部跑完）**：
   - 独立只读代码与确定性门禁全绿（含 `[V4-BREATHE-JITTER]`、`[V4-TEXT-CLUTTER]`、`[V4-NO-ON-SCREEN-CJK]` 与 `check_palette.py` `PAPER_INK`）；
   - `ffprobe` 校验 `1920x1080@60fps`、`start_time = 0`、`AV Δ <= 1ms`、`mov_text` 完整；
   - 抽取每幕 1080p PNG 至 `local/tmp/` 亲眼核验 0 画内汉字、0 底栏/长句、0 抖动（`60-frame static-shimmer = 0`）与 3D/300gsm 棉纸饱满质感；
   - 实耳抽听终版 MP4 开场、重录镜、跨幕接缝、3s 思考窗与结尾；
   - 本地留存 `local/renders/<slug>/`（**严禁上传 GCS**），PR 标 `stage:approved` 并保持 **OPEN**，一次性呈交用户确认。

### 阶段 1–4：Pilot 过审后的分波次规模化推进
Pilot 获得用户一次过审确认后，按 4 个教学模块分波次推进（每集严格独立 worktree、独立 OPEN PR，绝不跨集冲突）：
- **Wave 1 · 监督学习核心（`cs229-l01` .. `cs229-l07`）**：线性/局部加权/逻辑回归、GLM、GDA/朴素贝叶斯、SVM 与核方法。
- **Wave 2 · 泛化、学习理论与深度学习（`cs229-l08`, `cs229-d01`, `cs229-l09` .. `cs229-l12`）**：模型选择、VC 维、树与集成、神经网络、反向传播与工程诊断。
- **Wave 3 · 无监督学习与潜变量（`cs229-l13` .. `cs229-l16`）**：K-Means、EM/ELBO、因子分析、PCA 与 ICA。
- **Wave 4 · 强化学习与最优控制（`cs229-l17` .. `cs229-l20`）**：MDP 值/策略迭代、连续状态 FVI、LQR/DDP/LQG 与 RL 调试诊断。
