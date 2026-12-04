# 分镜 · L17（看懂一张图，为什么还画不出它？从 CLIP 到 Chameleon）

> **体量与风格**：7 幕 · 84 镜 · 60 fps · 英文 `Orus` 原声 + 纯中文字幕 + 画面双语锚点，100% 忠实于 Stanford CS336 Spring 2026 Percy Liang 课堂原录（`01:17:32` · 1,612 行）、当季授课代码 `lecture_17.py`（提交 `401aef1`）与 `sources.md` 核定文献数据。
>
> **3B1B 视觉宪法**：
> - **暗底高对比舞台**：默认纯黑 `#000000` 暗底，**A 类纯几何数据图形**高饱和实心填色（`fillOpacity 0.78–0.92`，配 `1–1.5px #FFFFFF` 亮白边界），**B 类载字直角琉璃框**（`fillOpacity 0.30–0.42` + `2px` 同色实线边 + `#FFFFFF` 纯白字），杜绝圆角卡片、3D 立方体与汉字描边。
> - **统一语义色板**：青 `#19B5FE`（图像输入 / 视觉编码 / 连续向量）、绿 `#2EC492`（正例配对 / 冻结参考 / 跨模态迁移）、珊瑚 `#E84C5C`（负例 / 信息丢失 / 裁剪与离散误差）、紫 `#B87BFF`（文本端 / 语言底座 / 码本查表）、金 `#FFD43B`（相似度点积 / 思考窗倒计时 / 关键方程）。
> - **四处 `#F2F1EC` 浅米白文献暖纸切面**：仅限 `#08`（`Radford et al., 2021`）、`#29`（`Zhai et al., 2023`）、`#56`（`Wang et al., 2024`）、`#75`（`van den Oord et al., 2017`），间距 `21 / 27 / 19` 镜（均 `≥ 9.5 分钟 >> 5 分钟`），`1px #C8C6BE` 细框、右下 `≥ 18px` 署作者与年。
> - **版面安全区与字体**：核心装置占安全区宽 `62%–86%`、高 `52%–78%`，底沿严守 `y ≤ 890`，`y = 930–1060` 专留中文字幕。中文 Noto Serif CJK SC、英数 Latin Modern；刻度与标签 `≥ 20px`；每镜配 **3 组 `中文 · English` 双语锚点**，7 个提问镜落音后定格末问字幕并挂 `180f / 3.0s` 金色倒计时思考窗。

---

## Act 1 · Transformer 怎样读进一张图 · From Pixels to Pairs

> 原录 `[00:00:05–00:12:32]` · 第 1–12 镜。本幕仅在第 8 镜（Act 1.8 `symmetric_contrastive_loss`）切入全片第一处 `#F2F1EC` 浅米白文献暖纸切面（`Radford et al., 2021`），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 11 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

1. **`one_lecture_left`**（Act 1.1 · `prose`）
   - **视觉装置**：纯黑底课程总览时间轴收官切换（占宽 82%，高 58%，底止 y=860）：左半承接前十六讲亮青 `#19B5FE`「纯文本语言模型（多语 · 代码 · 诗歌 · DNA）」全能轨；第 17 讲终点站亮金 `#FFD43B` 扳道切开原定强化学习虚线，铺出崭新多模态全景走廊。
   - **双语锚点**：收官之课 · Final Lecture 17 | 文本通才 · Text-to-Text Scope | 多模态全景 · Multimodal Overview

2. **`both_directions_of_omni`**（Act 1.2 · `prose`）
   - **视觉装置**：全模态星形枢纽拓扑（占宽 80%，高 64%）：中央亮金「全模态北极星 Omni-Model」，左侧 4 枚输入入口（文字 · 图像 · 音频 · 视频）与右侧 4 枚输出出口以双向光束互联，示例连线演示「图 + 视频 → 问答」与「音频 → 图像」；随后左半输入端「图像 / 视频」高亮聚焦，右半输出端调暗留待终幕。
   - **双语锚点**：全模态愿景 · Omni-Model North Star | 任意输入输出 · Any-to-Any Modalities | 本讲重心 · Focus on Vision Input

3. **`a_pixel_alone`**（Act 1.3 · `prose`）
   - **视觉装置**：Transformer 词元语义对比显微镜（占宽 82%，高 60%）：上方紫 `#B87BFF` 文本子词块（如 `trans`、`form`）各自亮起丰富语义雷达纹，支持离散 ID 与连续向量双形态入口；下方从一张青 `#19B5FE` 图像中孤零零抽出一枚单像素点 `(R,G,B)`，语义表彻底空洞熄灭，鲜明凸显像素不可直接当语义词元。
   - **双语锚点**：引擎不变 · Transformers Scale Best | 连续词元 · Discrete & Continuous | 孤立像素 · Single Pixel Lacks Meaning

4. **`what_replaces_bpe`**（Act 1.4 · `prose`）
   - **视觉装置**：双轨分叉对照台（占宽 82%，高 60%）：上轨回顾第一讲已解决的「原始字符串 → BPE 分词器 → Transformer」亮绿通路；下轨列出非文本模态「图像 / 视频 / 音频 → 未知等价转换器（金色问号框）→ Transformer」，末端劈出两大分支「问题一：如何读入（主攻高亮）」与「问题二：如何生成（留待第七幕）」。
   - **双语锚点**：文本分词 · BPE Tokenizer | 非文转换 · Vision Equivalent | 两大命题 · Input vs. Generation

5. **`web_pairs_instead_of_labels`**（Act 1.5 · `prose`）
   - **视觉装置**：2021 年双领域时代切面（占宽 84%，高 62%）：左半「语言世界」展现 GPT-2/GPT-3 吞吐浩瀚无标网页文本进入基础模型纪元；右半「旧视觉世界」困在人工精标 `ImageNet + ResNet + 增强` 小围栏里；一道亮青 `#19B5FE` 闪电劈开围栏，互联网海量天然「网页图片 + 配文」涌入，引出 `CLIP`。
   - **双语锚点**：语言先行 · GPT-3 Web Text Era | 精标旧径 · ImageNet & ResNet | 网页配对 · Web Image-Text Pairs

6. **`a_batch_with_correspondence`**（Act 1.6 · `number`）
   - **视觉装置**：`N × N` 图文相似度矩阵大剧场（占宽 82%，高 64%）：顶部横向排开文本向量 `T₁…T_N`（紫 `#B87BFF`），左侧竖向排开图像向量 `I₁…I_N`（青 `#19B5FE`），角标精准注明 `N = 32,768 pairs`；中央点积网格中，主对角线亮绿 `#2EC492` 闪耀收集配对，非对角格子呈低饱和珊瑚 `#E84C5C` 错配海。
   - **双语锚点**：超大批量 · Batch N = 32,768 | 双塔编码 · Image & Text Vectors | 对角配对 · Diagonal True Pairs

7. **`read_rows_then_columns`**（Act 1.7 · `prose`）
   - **视觉装置**：承接上镜 `N × N` 网格，高亮聚焦左上交点 `(I₁, T₁)`：先扫出一条金色水平光带横穿第 1 行（以 `I₁` 在 `N` 句配文中选出 `T₁`），再扫出一条金色竖直光带纵贯第 1 列（以 `T₁` 在 `N` 张图片中选出 `I₁`），计数器同步汇总「`N` 行 + `N` 列 = `2N` 道 `N` 选 1 多分类竞赛」。
   - **双语锚点**：行向竞胜 · Image-to-Text Row | 列向竞胜 · Text-to-Image Column | 双向竞赛 · 2N Classification Tasks

8. **`symmetric_contrastive_loss`**（Act 1.8 · `number` · **暖纸切面 #1**）
   - **视觉装置**：平滑切入全片第 1 处 `#F2F1EC` 暖纸学术文献切面（`1px #C8C6BE` 细框，宽 82%、高 66%，右下角 `20px` 碳黑字标 `Radford et al., 2021`）。纸面整洁重排 `Fig. 3` 对称对比损失四步伪代码：`L2 归一化` → `S_ij = exp(t) · cos(I_i, T_j)`（标明 `t` 为可学对数尺度，作用在 logits 而非概率）→ 行/列交叉熵 `CE_row` 与 `CE_col` → 均值 `L = (CE_row + CE_col)/2`。
   - **双语锚点**：余弦缩放 · S_ij = exp(t) cos | 对称损失 · (CE_row + CE_col)/2 | 可学尺度 · Learnable Log-Scale t

9. **`where_did_the_pairs_come_from`**（Act 1.9 · `number`）
   - **视觉装置**：回到 `#000000` 纯黑底，上下并置闭源与开源数据溯源流（占宽 84%，高 62%）：上轨 `CLIP` 展示 `~500k 查询`（加注「每条上限 20k，不可相乘」）汇流得 `400M 图文对`（标示未公开锁标）；下轨 `OpenCLIP` 展示公开 `LAION-5B`（50 亿级）经由现成 CLIP 过滤器自举清洗后，开放代码与数据全透明。
   - **双语锚点**：四亿私库 · 500k Queries → 400M Pairs | 开源复现 · OpenCLIP & LAION-5B | 自举过滤 · CLIP-Filtered Data

10. **`the_cost_of_a_square`**（Act 1.10 · `prose`）
    - **视觉装置**：动态变形裁切演示台（占宽 82%，高 60%）：左侧分别送入一张宽屏全景图与一张细长竖版文档，经「短边双三次缩放到 `336` 或 `224` → 居中硬裁正方形」两道剪刀工序；动物主体居中的分类图勉强幸存，右侧文档边缘文字却被珊瑚 `#E84C5C` 剪痕生生削断，并注「评测预处理口径」。
    - **双语锚点**：短边缩放 · Resize Short Edge 336/224 | 居中硬裁 · Center Crop to Square | 边缘代价 · Lost Outer Context

11. **`can_the_image_supervise_itself`**（Act 1.11 · `question`）
    - **视觉装置**：单模态自监督 vs 图文双模态悬念天平（占宽 82%，高 62%）：左侧 `SimCLR` 环路将同一张犬照随机裁剪、扰动、旋转成两份视图并拉近向量，标「零文字依赖」；右侧 `CLIP` 将图片连向网页文字配文，上方高层语义仪表盘锁住金色问号「纯图像增强能否学到同等高层语义」。口播期间不挂环；落音后留末问字幕、`180f / 3.0s` 静默思考窗，金色倒计时圆弧走完揭晓。
    - **双语锚点**：纯图增强 · SimCLR View Augment | 摆脱配文 · Image-Only Learning | 高层语义 · Same Semantic Level

12. **`two_different_dogs`**（Act 1.12 · `reveal`）
    - **视觉装置**：嵌入空间双集群解剖（占宽 82%，高 62%）：左侧贵宾犬经过旋转/裁剪始终困在自身小圆圈内，右侧金毛猎犬同样孤立在远处另一小圈，两者之间划出珊瑚 `#E84C5C` 不可逾越的几何增强断层；上方紫 `#B87BFF` 语言桥梁「a photo of a dog」如引力拱桥瞬间把两只截然不同的狗拉进同一高层语义簇。
    - **双语锚点**：增强局限 · Same Dog Only | 语义拱桥 · Language Bridges Breeds | 高层概念 · Shared Semantic Space

## Act 2 · 一只狗，能配几句话 · What CLIP Learns to Keep

> 原录 `[00:12:36–00:24:00]` · 第 13–24 镜。全幕 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 19 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

13. **`open_the_image_encoder`**（Act 2.1 · `prose`）
    - **视觉装置**：图像编码器架构演进剖析（占宽 82%，高 60%）：左侧灰淡化的传统卷积 `ResNet` 退居二线，右侧亮青 `#19B5FE` `Vision Transformer (ViT)` 展开核心切块流程——整幅方图被利落网格切成一排小正方形图块，排成一维序列送进标准 Transformer 模块。
    - **双语锚点**：视觉骨干 · ResNet vs. ViT | 图块切分 · Image Into Patches | 统一序列 · Patches as Tokens

14. **`turn_a_patch_into_a_position`**（Act 2.2 · `number`）
    - **视觉装置**：单图块张量展开算术仪（占宽 82%，高 62%）：左上小注隔离原 ViT 标题 `16×16`，中央放大 `CLIP ViT-L/14` 的单个 `14×14` 像素块，剥开红绿蓝 `RGB` 三层平面，金色等式亮出 `14 × 14 × 3 = 588` 标量；经线性投影矩阵映射为隐藏宽度（明标 `588 ≠ hidden_dim`），加上位置嵌入送入 Transformer 层。
    - **双语锚点**：十四像素块 · 14×14 RGB Patch | 标量展平 · 14×14×3 = 588 | 投影加位 · Linear + Pos Embed

15. **`pooling_needs_a_reader`**（Act 2.3 · `prose`）
    - **视觉装置**：严格物理分轨的双分支读出图（占宽 84%，高 62%）：上轨明确标示 `CLIP ResNet 分支`，用全局平均特征作 Query 对各空间位置做 `AttentionPool2d` 加权汇聚；下轨明确标示 `CLIP ViT 分支`，从序列首位专设的亮金 `[CLS] class token` 读出整图单向量，严防两分支混为一谈。
    - **双语锚点**：卷积读出 · ResNet AttentionPool2d | 视觉分类符 · ViT Class Token | 分支隔离 · Distinct Readout Paths

16. **`where_does_a_patch_live`**（Act 2.4 · `number`）
    - **视觉装置**：`ViT-L/14@336px` 网格计数器与位置编码对话（占宽 82%，高 62%）：`336×336` 方图被切为 `24 × 24 = 576` 个青色图块（配 `24 层` 堆栈与 `+1 [CLS]` 徽标），底部时间条展示「低分辨率主力训练 → 末轮 1 epoch 升至 336」；右侧对比 `1D 顺序编号` 与 `2D 网格坐标`，注「分类差别小，时空大戏在后头」。
    - **双语锚点**：五百七十六块 · 24×24 = 576 Patches | 末轮提清 · Final 336px Epoch | 维度位置 · 1D vs. 2D Position

17. **`let_the_last_word_read`**（Act 2.5 · `prose`）
    - **视觉装置**：CLIP 文本编码器剖析（占宽 82%，高 58%）：左侧展示 `GPT-2 风格因果 Transformer`（基础配置 `63M · 12 层`，随规模加宽），词元序列首端戴青 `[BOS]`、尾端戴金 `[EOS]`；因果注意力三角掩码一路向右汇聚信息，顶层直接截取最末 `[EOS]` 激活向量输出，汇入 `2N` 对比矩阵。
    - **双语锚点**：因果文本塔 · GPT-2 Text Encoder | 句尾汇总 · Top-Layer EOS Vector | 双塔合流 · 2N Cross-Entropy

18. **`build_a_classifier_with_words`**（Act 2.6 · `reveal`）
    - **视觉装置**：零样本 ImageNet 分类实演与里程碑柱图（占宽 84%，高 64%）：左半展示 1 张测试图向量与一排候选类别提示词（「a photo of a dog / plane / car」）并行算点积，最高分自动亮绿胜出；右半双柱精准齐平展示 `Zero-Shot CLIP 76.2%` 追平 `Supervised ResNet-50 (1.2M ImageNet) 76.2%`。
    - **双语锚点**：零样本点积 · Zero-Shot Prompt Match | 追平监督 · Matches ResNet-50 76.2% | 摆脱死表 · Open Vocabulary

19. **`when_a_negative_also_fits`**（Act 2.7 · `question`）
    - **视觉装置**：`32,768 × 32,768` 批次矩阵局部放大镜（占宽 82%，高 62%）：第 1 行对角格 `(狗图 A, 狗配文 A)` 亮绿标正例，同一行远处某非对角格 `(狗图 A, 狗配文 B)` 竟然也是一句贴切的狗描述，却被红框硬标成负例！右侧模型训练稳定仪表盘锁住金色问号「假负例会搞晕模型吗」。口播期间不挂环；落音后留末问字幕、`180f / 3.0s` 静默思考窗，金色倒计时圆弧走完揭晓。
    - **双语锚点**：批内双犬 · Two Dogs in One Batch | 假负例格 · False-Negative Cell | 是否混淆 · Confuse Training

20. **`noise_on_both_sides`**（Act 2.8 · `reveal`）
    - **视觉装置**：大批量均值稀释与双侧噪声解剖（占宽 84%，高 62%）：左半拉远镜头显示同批里海量苹果、猫、汽车、建筑等真正无关负例压倒性占优，瞬间稀释偶发双犬冲突；右半剖开网页配文真实样本，显示正对角线上配文同样常不直说画面物体，底部醒目标明「矩阵标抓取配对，数据过滤必不可少」。
    - **双语锚点**：多数无关 · Apples & Cats Dominate | 双侧噪声 · Noisy Positive Alt-Text | 过滤关键 · Heavy Data Filtering

21. **`why_not_predict_the_caption`**（Act 2.9 · `prose`）
    - **视觉装置**：复现 `CLIP Fig. 2` 样本效率三线对照图（占宽 82%，高 64%）：横轴已处理图像数，纵轴 ImageNet 零样本准确率。三条高对比曲线清晰分层——最底灰珊瑚线「Transformer LM 逐词预测配文」、居中青线「词袋预测」、顶端亮绿 `#2EC492` 领跑「词袋对比排序」，直观展现粗语义分类下对比排序的压倒性效率。
    - **双语锚点**：逐词低效 · Generative LM Slower | 对比领跑 · Contrastive Wins Efficiency | 粗语义够用 · Coarse Semantics

22. **`one_pair_is_not_a_contest`**（Act 2.10 · `number`）
    - **视觉装置**：批量缩水极限演示仪（占宽 82%，高 60%）：上方批量滑杆从 `N = 32,768` 一路向左推至 `N = 10` 再死停在 `N = 1`；当 `N = 1` 时，中央公式牌瞬间塌缩为 `softmax = e^s / e^s = 1 → -log(1) = 0`，右侧梯度能量条彻底熄火归零，直观证明 softmax 对比损失离开大批量寸步难行。
    - **双语锚点**：单对归零 · N=1 Gives Zero Loss | 依赖对手 · Needs Huge Negatives | 批量捆绑 · Coupled to Batch Size

23. **`a_denominator_across_devices`**（Act 2.11 · `prose`）
    - **视觉装置**：四卡分布式通信对比舞台（占宽 84%，高 62%）：上轨「普通 LLM 训练」4 张卡各自独立算出交叉熵，卡间干干净净只在末步聚合梯度；下轨「CLIP Softmax」4 张卡之间瞬间拉满密密麻麻的珊瑚 `#E84C5C` 跨卡同步连线，每一行分母都必须把全部远端得分拉齐才能求归一化。
    - **双语锚点**：独立并行 · Standard LLM Factors | 跨卡分母 · Global Softmax Denominator | 通信枷锁 · All-Device Sync

24. **`a_yes_or_no_in_each_cell`**（Act 2.12 · `reveal`）
    - **视觉装置**：从 `CLIP` 到 `SigLIP` 的矩阵松绑动画（占宽 84%，高 64%）：原 `N × N` 网格上整行整列的黄色捆绑框瞬间碎裂消散，每个单元格独立亮起一枚是非判断灯——对角线亮绿 `z_ij = +1`、非对角亮珊瑚 `z_ij = -1`；底部排印逐格独立损失 `-log σ(z_ij · s_ij)`（含可学缩放与偏置），宣告彻底摆脱跨行分母。
    - **双语锚点**：逐格二分类 · Pairwise Sigmoid Loss | 独立落账 · z_ij ∈ {+1, -1} | 摆脱分母 · No Row Softmax

## Act 3 · 把图文配对接到会说话的模型上 · From Pair Scores to Conversation

> 原录 `[00:24:03–00:35:21]` · 第 25–36 镜。本幕仅在第 29 镜（Act 3.5 `pass_the_text_block`）切入全片第二处 `#F2F1EC` 浅米白文献暖纸切面（`Zhai et al., 2023`，距第 8 镜相隔 21 镜 ≈ 10.5 分钟 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 28 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

25. **`do_we_need_hard_negatives`**（Act 3.1 · `prose`）
    - **视觉装置**：正负比例天平与偏置补偿仪（占宽 82%，高 60%）：左侧列出矩阵计数 `N` 个绿色正例 vs `N(N-1)` 个珊瑚负例，视觉反差悬殊；右侧划掉复杂的难负例挖掘漏斗，直接点亮 sigmoid 内部的金色「可学习负偏置项 `b`」，一键平衡海量非对角负例。
    - **双语锚点**：正负悬殊 · N Pos vs. N(N-1) Neg | 无需精采 · All Off-Diagonals Used | 偏置平衡 · Learnable Bias Term

26. **`words_inside_the_image`**（Act 3.2 · `number`）
    - **视觉装置**：Google `WebLI` 多语言与图内 OCR 双管道（占宽 84%，高 62%）：左端原始抓取槽标明 `~10B 图片 / ~12B 替代文本 / 109 种语言`，经「前 10% 精筛闸」流下 `~1B 高质量多语言图文对`；下方新增一条亮绿 `#2EC492` 支路，激光扫描路牌与海报照片里的像素文字，经 `OCR` 直接生成全新图文配对。
    - **双语锚点**：百语十亿 · WebLI 109 Langs / ~1B | 前十精筛 · Top 10% Filtering | 图内识字 · Pixel OCR Pairs

27. **`count_the_hardware_carefully`**（Act 3.3 · `number`）
    - **视觉装置**：严谨硬件账本双栏对比（占宽 82%，高 60%）：左栏 `SigLIP Table 1 · CLIP 基线` 亮出 `10 天 × 256 TPUv3 cores`；右栏 `SigLIP` 亮出 `5 天 × 32 TPUv4 chips`；中央设一道清晰的金色口径警示带标明「代际不同 · core 与 chip 单位不同 · 非 OpenAI 初代日志，勿粗暴换算纯算法倍数」。
    - **双语锚点**：受控基线 · 10d × 256 TPUv3 Cores | 显著省时 · 5d × 32 TPUv4 Chips | 口径严谨 · Different Chip Units

28. **`who_brings_the_missing_text`**（Act 3.4 · `question`）
    - **视觉装置**：四卡数据并行分块显存图（占宽 82%，高 62%）：4 张卡排成一列，Device 1 显存格里亮着本地 `I₁…I₄ × T₁…T₄` 绿色完成块，右侧 `T₅…T₈`、`T₉…T₁₂`、`T₁₃…T₁₆` 三个非对角虚线空块悬而未算；上方标注「严禁在单卡摊开整张 `N×N` 矩阵」，金色问号锁住跨卡协同策略。口播期间不挂环；落音后留末问字幕、`180f / 3.0s` 静默思考窗，金色倒计时圆弧走完揭晓。
    - **双语锚点**：本地先算 · Local Block I₁..I₄ × T₁..T₄ | 缺席文本 · Remote Blocks T₅..T₁₆ | 显存红线 · Never Materialize Full N×N

29. **`pass_the_text_block`**（Act 3.5 · `reveal` · **暖纸切面 #2 · 距 #08 间隔 21 镜 / >10.5 min**）
    - **视觉装置**：平滑切入全片第 2 处 `#F2F1EC` 暖纸学术文献切面（`1px #C8C6BE` 细框，宽 84%、高 66%，右下角 `20px` 碳黑字标 `Zhai et al., 2023`）。纸面清晰重绘 `Fig. 1` 四设备环形分块轮传：4 张卡的本地图像块稳稳固定，文本块沿深绿箭头逐拍右移——Device 1 依次收到 `T₅…T₈`、`T₉…T₁₂`、`T₁₃…T₁₆`，每到一拍即时累加损失后释放，全程覆盖全部非对角块而零显存爆炸。
    - **双语锚点**：环形轮传 · Ring-Pass Text Chunks | 图像驻留 · Pin Local Images | 分块累加 · Accumulate Without N×N

30. **`what_batch_size_still_changes`**（Act 3.6 · `number`）
    - **视觉装置**：复现 `SigLIP Fig. 2` 批量缩放双曲线图（占宽 82%，高 64%）：横轴对数批量刻度（从 `<16K` 经 `32K` 延至 `~1M`），纵轴零样本准确率。在 `<16K` 左侧区间，青线 SigLIP 遥遥甩开迅速下坠的珊瑚线 CLIP；在 `32K` 处竖起金色临界批量标线（收益饱和拐点），右侧冲向 `1M` 曲线趋于水平。
    - **双语锚点**：小批稳胜 · Wins Below 16K Batch | 临界饱和 · 32K Critical Batch Size | 百万验证 · Tested Up to ~1M

31. **`a_match_is_not_a_reply`**（Act 3.7 · `prose`）
    - **视觉装置**：范式跃迁桥梁（占宽 82%，高 58%）：左侧 `CLIP / SigLIP` 仅能输出单个相似度标量，遇到开放问题卡壳；右侧拉开 `LLaVA` 与 `Qwen` 共享的现代 VLM 黄金缝合模板——现成强视觉编码器（青）+ 轻巧连接器（金）+ 现成强语言模型（紫）拼装合体，无需从零重训。
    - **双语锚点**：从配到答 · Matching to Conversation | 两大谱系 · LLaVA & Qwen Families | 模块缝合 · Stitch Pretrained Parts

32. **`a_teacher_that_cannot_see`**（Act 3.8 · `prose`）
    - **视觉装置**：LLaVA 盲教师出题流水线（占宽 84%，高 62%）：左侧展示 `MS COCO` 真实标注样本——一道半透明遮挡幕布挡住原图像素，只把人类配文与归一化目标框坐标 `person (0.681, 0.242, 0.774, 0.694)`、`backpack (0.384, 0.696, 0.485, 0.914)` 作为纯文本送进右侧蒙眼 `GPT-4` 教师，下方配注 `CLIP + Vicuna` 架构底座。
    - **双语锚点**：蒙眼教师 · Text-Only GPT-4 Teacher | 框与配文 · COCO Captions & Boxes | 开源底座 · CLIP + Vicuna

33. **`make_visual_instruction_data`**（Act 3.9 · `number`）
    - **视觉装置**：三桶合成指令数据回挂图（占宽 84%，高 62%）：纯文本 `GPT-4` 吐出三根明晰柱条汇总成 `158K` 合成指令集——`58K 多轮对话` + `23K 详细描述` + `77K 复杂推理`；随后金色回环连线把这些文字问答重新挂回原始 COCO 图像像素上送入学生端，双标「教师读标注 · 学生看像素」。
    - **双语锚点**：三类合成 · 58K + 23K + 77K = 158K | 回挂原图 · Re-Attach Real Pixels | 师生分流 · Teacher Text vs. Student Image

34. **`project_the_grid`**（Act 3.10 · `prose`）
    - **视觉装置**：极简连接器 `H = W Z` 与复杂对照框（占宽 84%，高 62%）：底部灰框简列 `Flamingo` 与 `BLIP-2 Q-Former` 繁复交叉注意力作对照；中央亮金主角却是唯一一块共享线性矩阵 `W`，将 `ViT-L/14` 输出的整片网格特征 `Z`（非单一整图向量）一次性投影到词嵌入宽度，与问题词向量并排拼接送进标准 Transformer。
    - **双语锚点**：网格特征 · ViT Patch Grid Z | 极简投影 · Single Linear Matrix W | 并排拼接 · Visual & Text Sequence

35. **`what_moves_during_alignment`**（Act 3.11 · `number`）
    - **视觉装置**：LLaVA 两阶段解冻状态面板（占宽 82%，高 60%）：三座模块并排立于舞台——`CLIP 视觉塔`、`投影矩阵 W`、`Vicuna 语言塔`。Stage 1「特征对齐」仅中央 `W` 亮起火焰燃烧图标，左右两塔覆冰冻结；Stage 2「指令微调」视觉塔继续覆冰，中央 `W` 与右侧 `Vicuna` 双双点亮联合训练。
    - **双语锚点**：阶段一对齐 · Stage 1: Train W Only | 阶段二精调 · Stage 2: Train W + LLM | 视觉锁定 · Vision Frozen Both Stages

36. **`ironing_on_a_minivan`**（Act 3.12 · `reveal`）
    - **视觉装置**：LLaVA 经典车尾熨衣场景矢量示意图与常识推演（占宽 82%，高 62%）：左半以简洁平面矢量绘出车辆后尾门与熨衣板违和组合；右半展开对话流——无论用户问「画面哪里奇怪」还是给中性描述提示，学生模型均精准点出「通常不会在车后部熨衣服」，亮绿连线标明「动作 × 场所常识冲突推理」。
    - **双语锚点**：违和推理 · Ironing on a Minivan | 无需诱导 · Spotted on Neutral Prompt | 关系理解 · Action-Location Commonsense

## Act 4 · 看清纸上的小字，跟住视频里的人 · One Image, Many Images, Video

> 原录 `[00:35:25–00:45:58]` · 第 37–48 镜。全幕 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 39 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

37. **`one_picture_is_not_a_video`**（Act 4.1 · `prose`）
    - **视觉装置**：从单图迈向三态统一的演进舞台（占宽 82%，高 60%）：左侧 2023 `LLaVA` 仅接单幅静态方框；向右跨过 1.5 / NeXT 虚线跃入 2024 `LLaVA-OneVision`，同一套骨架左端同时展开三大视觉输入轨——「高清单图」「多图组合」「多帧视频序列」。
    - **双语锚点**：能力跃迁 · LLaVA → OneVision | 三态统一 · Single, Multi-Image & Video | 帧序成片 · Video as Frame Sequence

38. **`upgrade_the_parts`**（Act 4.2 · `prose`）
    - **视觉装置**：模块化热插拔升级台（占宽 84%，高 60%）：保持完全一致的三段底盘，三枚旧部件向上滑出、三枚强力新部件亮绿滑入卡位——`CLIP → SigLIP 网格特征`、`线性矩阵 W → 两层 MLP`、`Vicuna → Qwen2 (最高 72B)`，结构极简而战力倍增。
    - **双语锚点**：视觉升级 · CLIP → SigLIP Grid | 连接升级 · Linear → 2-Layer MLP | 语言升级 · Vicuna → Qwen2-72B

39. **`what_happens_to_the_hook`**（Act 4.3 · `question`）
    - **视觉装置**：文档 OCR 分辨率悬念放大镜（占宽 82%，高 62%）：左半展开一页密密麻麻的学术论文，高倍放大框里清晰对比印刷体字母 `J` 与字母 `I` 底部那道细微弯钩；右半将其硬塞进 `336×336` 粗网格压扁裁切，网格出口处字母形状被金色问号遮罩封住。口播期间不挂环；落音后留末问字幕、`180f / 3.0s` 静默思考窗，金色倒计时圆弧走完揭晓。
    - **双语锚点**：文档识字 · Fine-Grained OCR | 笔画之差 · Letter J vs. Letter I | 粗框裁压 · Squashed to 336×336

40. **`read_the_page_in_pieces`**（Act 4.4 · `reveal`）
    - **视觉装置**：承接上镜揭晓糊成一团的字母 `J/I`，随即亮出 `AnyRes` 网格分片解码器（占宽 84%，高 64%）：高清整页被无损切为 `a × b` 块局部切片，每块贴合 `OneVision` 实际 `384×384` SigLIP 窗口（每视窗产出 `729` 个特征），编码后像变长句子一样横向拼接进 Transformer，字母 `J` 底部弯钩瞬间锐利重现。
    - **双语锚点**：切片编码 · AnyRes a×b Tiling | 实际视窗 · 384×384 (729 Tokens) | 变长借力 · Variable-Length Transformer

41. **`whole_page_and_local_detail`**（Act 4.5 · `prose`）
    - **视觉装置**：双路并行视觉流（占宽 84%，高 62%）：同一篇论文左侧分出上下两路——上路整页缩略图送入编码器获取「全局排版布局」，下路 `a × b` 局部高清块逐个编码抓取「细微笔画字迹」，两路向量汇合拼接；超预算时右侧亮起青色「特征网格双线性插值压缩阀」。
    - **双语锚点**：全局缩略 · Downsampled Whole Page | 局部精读 · High-Res Local Tiles | 特征插值 · Bilinear Grid Downsample

42. **`different_budgets_for_images`**（Act 4.6 · `number`）
    - **视觉装置**：单图 vs 多图词元预算刻度对比（占宽 82%，高 62%）：上轨「单图 `AnyResMax-9`」并排展开 1 份全局视图 + 最多 9 份等价满分辨率局部格，进度条直抵 `729 × (1 + 9) = 7,290 tokens`；下轨「多图输入」将 4 张图各自收敛为 1 份 `729` 基础视图，清晰呈现「单图细看 · 多图远观」的配额平衡。
    - **双语锚点**：单图精读 · AnyResMax-9: 7,290 | 多图降档 · Base View per Image | 配额平衡 · Budget Across Modalities

43. **`thirty_two_sampled_frames`**（Act 4.7 · `number`）
    - **视觉装置**：视频帧采样与激进压缩流水线（占宽 84%，高 62%）：一条漫长视频胶片带中重复静止帧淡灰剔除，均匀抽取上限 `32 帧`（明标「帧数上限，非 32 秒」）；每帧经插值从 `729` 压至 `196 tokens`，总计 `32 × 196 = 6,272 tokens` 与单张精读大图并齐，右侧弹出「长上下文挑战」预告标。
    - **双语锚点**：三十二帧 · Up to 32 Video Frames | 每帧压缩 · 196 Tokens per Frame | 总量对齐 · 32×196 = 6,272

44. **`teach_the_tasks_you_want`**（Act 4.8 · `prose`）
    - **视觉装置**：定向多任务后训练拼盘图（占宽 82%，高 60%）：四座鲜明任务模块围成数据池——「视觉问答 VQA」「表格解析」「两图找茬」「多图视频」，上方一条紫 `#B87BFF` 蒸馏管注明「预算有限时坦然蒸馏 GPT-4」；右上浮起一枚温和质疑标「这只是针对性应试监督吗」，留待第 46–48 镜逆转。
    - **双语锚点**：任务定向 · Task-Targeted Curation | 教师蒸馏 · GPT-4 Distillation | 迁移悬念 · Narrow Fit or Transfer

45. **`knowledge_before_instructions`**（Act 4.9 · `number`）
    - **视觉装置**：`OneVision Table 1` 三阶段解冻进度阶梯（占宽 84%，高 62%）：阶梯 1 `Stage 1` 仅点亮 MLP 投影层（对齐）；阶梯 2 `Stage 1.5` 全模型亮绿解锁注入高质量知识数据；阶梯 3 `Stage 2` 全模型继续精调下游指令数据，并细分左子步「单图指令」与右子步「单图/多图/视频全混合」。
    - **双语锚点**：对齐起步 · Stage 1: Projector Only | 知识注入 · Stage 1.5: Full Knowledge | 指令混合 · Stage 2: Single → OneVision

46. **`one_chart_becomes_two_images`**（Act 4.10 · `reveal`）
    - **视觉装置**：迁移实证 `S1` 破冰图（占宽 84%，高 62%）：左侧「训练期」清晰亮出单图数据表与单图柱状图彼此独立；右侧「测试期」同时送入 1 张独立表格图与 1 张独立折线图，金色交叉校验光束自动在两图对应数据行之间连线核对并输出准确答复。
    - **双语锚点**：训练未见 · Single-Image Charts Only | 跨图联读 · Table + Chart Transfer | 组合涌现 · Zero-Shot Composition

47. **`screenshots_as_a_sequence`**（Act 4.11 · `prose`）
    - **视觉装置**：迁移实证 `S2` GUI 智能体技能合体（占宽 84%，高 62%）：左端两枚分离齿轮「单图 OCR 识字」与「多图关系比较」向中央咬合旋转；右端排开一串连续手机 App 界面截图序列，模型高亮按钮文字并串联生成清晰的多步操作说明（注：识读指引而非演示执行）。
    - **双语锚点**：技能咬合 · Single OCR + Multi Relation | 界面序列 · App Screenshot Chain | 赋能代理 · Powering GUI Agents

48. **`follow_the_circled_player`**（Act 4.12 · `reveal`）
    - **视觉装置**：迁移实证 `S8` 静图圈选跨入视频追踪（占宽 84%，高 62%）：左侧静态图里的一枚醒目红圈视觉提示跃入右侧 5 帧连续球赛动态序列，红圈稳稳锁住同一名奔跑球员并输出连贯解说；底部亮起两枚全开放绿标「Open Weights + Open Data」，告别 LLaVA 篇并迎向 Qwen 三代演进。
    - **双语锚点**：视觉提示 · Red-Circle Prompting | 静图入片 · Single Image → Video Track | 权数双开 · Open Weights & Data

## Act 5 · 一张图该占几个位置 · From Fixed Slots to Dynamic Resolution

> 原录 `[00:46:01–00:52:47]` · 第 49–60 镜。本幕仅在第 56 镜（Act 5.8 `sixty_four_plus_two`）切入全片第三处 `#F2F1EC` 浅米白文献暖纸切面（`Wang et al., 2024`，距第 29 镜相隔 27 镜 ≈ 13.5 分钟 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 55 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

49. **`qwen_fixes_the_sequence_length`**（Act 5.1 · `prose`）
    - **视觉装置**：初代 `Qwen-VL` 固定槽位架构剖析（占宽 82%，高 60%）：左侧标明 `OpenCLIP ViT-bigG/14`（修正笔记笔误），中央一层带 2D 位置嵌入的金色交叉注意力漏斗，无论输入大图小图均压进右侧固定的 `256 个查询输出位置`（明标「槽位数，非 256 维」）。
    - **双语锚点**：开源视觉塔 · OpenCLIP ViT-bigG/14 | 交叉注意 · 1-Layer Cross-Attention | 定长压缩 · Fixed 256 Query Slots

50. **`tags_that_survived_the_html`**（Act 5.2 · `prose`）
    - **视觉装置**：三枚结构边界标签显影台（占宽 82%，高 58%）：一条被 HTML 吞掉尖括号的空白行在探照灯下逐一还原出三枚高亮边界标签——青 `<img>`（视觉内容段）、绿 `<box>`（边界框坐标）、紫 `<ref>`（被指代物体文本），直接嵌入标准单条文本流实现精准区域指向。
    - **双语锚点**：图像边界 · img Visual Span | 坐标边界 · box Coordinates | 指代边界 · ref Target Text

51. **`freeze_language_first`**（Act 5.3 · `number`）
    - **视觉装置**：`Qwen-VL Stage 1` 解冻格局与 `LLaVA` 鲜明对照（占宽 84%，高 62%）：顶栏注入 `~1.4B` 清洗网页图文对；左侧 `Qwen-VL Stage 1` 冻结右侧语言模型、同时点亮「视觉编码器 + 适配器」联合开训；右侧小窗对照 LLaVA 视觉塔全程锁死，直观凸显两大家族首步策略差异。
    - **双语锚点**：十四亿对 · ~1.4B Cleaned Pairs | 语言先锁 · Freeze Language First | 视觉热身 · Train Vision + Adapter

52. **`change_data_and_trainable_parts`**（Act 5.4 · `number`）
    - **视觉装置**：`Qwen-VL` 第二、三阶段演进看板（占宽 84%，高 62%）：左板 `Stage 2` 分辨率方框由 `224×224` 瞬间四倍放大至 `448×448`，切入高质量 VQA/图表/OCR 并全参点亮；右板 `Stage 3` 指令微调将视觉塔重新覆冰锁起，专注精调「适配器 + 语言模型」。
    - **双语锚点**：提清翻倍 · 224×224 → 448×448 | 全参多任务 · Stage 2 Full Params | 对话收官 · Stage 3 Freeze Vision

53. **`point_to_the_superhero`**（Act 5.5 · `prose`）
    - **视觉装置**：视觉定位输出真相解剖（占宽 84%，高 62%）：左半模型仅吐出一段清爽纯文本 `<ref>Spider-Man</ref><box>(x1,y1),(x2,y2)</box>`（醒目标红叉注明「绝非直接生成图像」）；右半外置显示查看器读取文字坐标，在漫画矢量平面图上将两道亮绿方框精准画回对应位置。
    - **双语锚点**：坐标文本 · Emit Text Coordinates | 非生像素 · Does Not Output Image | 查看器绘框 · Viewer Draws Boxes

54. **`small_equation_large_picture`**（Act 5.6 · `prose`）
    - **视觉装置**：`Qwen2-VL` 原生动态分辨率剧烈反差（占宽 84%，高 62%）：左半一张精细宽幅风景照片自然铺开密集词元海（示例约 `~11,000 tokens`），右半一张小巧数学公式裁剪条仅占寥寥 `~8 tokens`（明标课堂示例读数非定额）；左下小注视觉塔规格 `675M ViT`（与初代 1.9B 严格区分）。
    - **双语锚点**：原生动态 · Native Dynamic Resolution | 丰俭由图 · ~11,000 vs. ~8 Tokens | 精炼视觉 · 675M ViT Backbone

55. **`count_the_slots_at_the_boundary`**（Act 5.7 · `question`）
    - **视觉装置**：`224×224` 图块合并算术工坊（占宽 82%，高 62%）：左侧 `224×224` 方图经 `14×14` 切出 `16×16 = 256` 格；中央金色 `2×2` 合并漏斗每四格压成一格，左右两端再各挂 1 枚边界标记槽，右侧总计计数器锁死问号。口播期间不挂环；落音后留末问字幕、`180f / 3.0s` 静默思考窗，金色倒计时圆弧走完揭晓。
    - **双语锚点**：切块计数 · 16×16 = 256 Patches | 四合为一 · 2×2 Spatial Merge | 边界加成 · Start & End Markers

56. **`sixty_four_plus_two`**（Act 5.8 · `reveal` · **暖纸切面 #3 · 距 #29 间隔 27 镜 / >13.5 min**）
    - **视觉装置**：平滑切入全片第 3 处 `#F2F1EC` 暖纸学术文献切面（`1px #C8C6BE` 细框，宽 82%、高 66%，右下角 `20px` 碳黑字标 `Wang et al., 2024`）。纸面按 `§2.1` 逐行清晰排印三步精算：`224 / 14 = 16 → 16² = 256`、`2×2 合并 → 8² = 64 个内容词元`、`+ 2 枚首尾图像边界标记 = 66 个总位置`，配 8×8 网格直观可视核验。
    - **双语锚点**：内容六十四 · 8² = 64 Content Slots | 首尾两标 · +2 Boundary Tokens | 总计六十六 · Total 66 Visual Slots

57. **`two_frames_per_second`**（Act 5.9 · `number`）
    - **视觉装置**：视频时间抽帧与 `16,384` 上限标尺（占宽 82%，高 60%）：视频时间轨上每 0.5 秒落下一道青色采样刀标示 `2 fps`（注「模型抽帧率 ≠ 60fps 动画」），帧内同步执行 `2×2` 压缩；右侧竖起亮金上限护栏 `Max 16,384 tokens / video` 防止长片爆窗。
    - **双语锚点**：每秒两帧 · Sample at 2 fps | 空间同压 · 2×2 Frame Merge | 训练封顶 · 16,384 Token Cap

58. **`distance_is_not_just_order`**（Act 5.10 · `prose`）
    - **视觉装置**：视频三维立方被拉平撕裂演示（占宽 82%，高 62%）：左侧呈现由「时间 `t` × 高度 `h` × 宽度 `w`」构成的三维体素块，相邻像素间亮绿紧密相连；向右强行压扁成一维 `1D RoPE` 直线序列后，上下相邻像素与跨帧同位像素之间被拉出刺眼珊瑚 `#E84C5C` 远距裂痕。
    - **双语锚点**：三维物理 · Time, Height & Width | 拉平失邻 · 1D Flattening Breaks Adjacency | 呼应前问 · Position Question Returns

59. **`three_coordinates_one_position`**（Act 5.11 · `reveal`）
    - **视觉装置**：`Qwen2-VL M-RoPE` 三轴旋转编码器（占宽 84%，高 64%）：每个词元头顶亮出三元组 `(t, h, w)`——纯文本三数同步递增、静图 `t` 锁定而 `(h,w)` 扫网格、视频三轴齐进；底部将通道切为三段独立旋转后拼接，末角埋下一枚小金警示灯预告下幕频谱失衡漏洞。
    - **双语锚点**：三元坐标 · 3D Triple (t, h, w) | 分轴旋转 · Multimodal RoPE | 分块拼接 · Block Concatenation

60. **`which_backbone_is_pretrained`**（Act 5.12 · `prose`）
    - **视觉装置**：`Qwen2-VL` 出身谱系与多能成果展台（占宽 82%，高 60%）：底座左侧明确锚定 `DFN ViT（Fang et al., 2023）`（划清与初代 OpenCLIP 界线），右侧锚定 `Qwen2 语言塔`，经三阶段训练后点亮四枚综合能力星标——「视频问答 · 数学推理 · 代码编写 · 函数调用」。
    - **双语锚点**：过滤视觉 · DFN ViT Backbone | 语言底座 · Qwen2 Decoder | 全能拓展 · Video, Math, Code & Tools

## Act 6 · 把时间写给模型看 · Time, Depth and Training in Qwen3-VL

> 原录 `[00:52:50–01:07:16]` · 第 61–72 镜。全幕 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 68 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

61. **`a_longer_reader`**（Act 6.1 · `prose`）
    - **视觉装置**：`Qwen3-VL` 旗舰规格全景台（占宽 84%，高 62%）：底座亮出稠密与 MoE 双阵营及旗舰徽章 `235B-A22B（235B 总参 / 22B 激活）`；顶部拉出一道横跨全屏的超长亮青进度标尺 `256K = 262,144 Context`；左翼接入向后兼容并经动态分辨率续训的 `SigLIP 2`。
    - **双语锚点**：稀疏旗舰 · Qwen3 235B-A22B | 超长视窗 · 256K (262,144) Context | 兼容升级 · Dynamic SigLIP 2

62. **`share_rotary_frequencies`**（Act 6.2 · `reveal`）
    - **视觉装置**：频谱通道重排动画对比（占宽 84%，高 62%）：上轨旧版分块 M-RoPE 中，时间轴全占左侧低频慢波、宽度轴全占右侧高频快波，各轴频谱严重偏科；下轨 `Qwen3-VL 交错 M-RoPE` 将 `(t, h, w)` 三色通道像梳齿般均匀交替穿插，三轴同步覆盖高频细粒度与低频长程。
    - **双语锚点**：旧版偏科 · Contiguous Frequency Blocks | 通道交错 · Interleaved (t, h, w) | 全谱共享 · Both Low & High Freq

63. **`write_seconds_into_the_sequence`**（Act 6.3 · `prose`）
    - **视觉装置**：上下双技并展台（占宽 84%，高 62%）：上轨视频帧组前嵌入清晰亮金文本时间戳串 `"0s"`、`"2s"`，直接与用户问句「两秒后发生了什么」拉起对表绿线；下轨呈现长度重加权天平——长视频 `n` 词元总和套上 `/ √n` 平方根平衡器（注「讲者直觉解读」），避免长视频碾压短单图。
    - **双语锚点**：显式时间 · Explicit Text Timestamps | 问答对表 · Query "After 2 Seconds" | 根号平衡 · Square-Root Loss Reweight

64. **`how_much_should_a_video_count`**（Act 6.4 · `prose`）
    - **视觉装置**：长度与损失权重解耦对照仪（占宽 82%，高 60%）：一条 `10,000 tokens` 长视频与一条 `100 tokens` 单图问答并排输入——左侧朴素逐词等权让视频权重以 `100:1` 碾压单图；右侧经平方根缩放后比例柔化至 `10:1`，既尊重视频信息增量又守住短样本梯度话语权。
    - **双语锚点**：等权失衡 · Naive 100:1 Dominance | 根号柔化 · Sqrt Scaling 10:1 | 平衡贡献 · Fair Gradient Share

65. **`enter_the_residual_stream`**（Act 6.5 · `reveal`）
    - **视觉装置**：`DeepStack` 跨层残差注入剖析图（占宽 84%，高 64%）：顶部明标灵感出处 `Meng et al., 2024（非 DeepSeek）`。左侧 `ViT` 塔不再只从顶层吐出口，而是从三处中间深度同时伸出三道亮青桥接管，经各自合并器直接注入右侧 `Qwen3` 语言模型**前三层**的残差流中，序列总长度纹丝不动保持原长。
    - **双语锚点**：跨层取征 · 3 Intermediate ViT Layers | 残差直注 · First 3 LM Residual Streams | 零增长度 · Zero Extra Sequence Length

66. **`grow_the_window_in_stages`**（Act 6.6 · `number`）
    - **视觉装置**：`Qwen3-VL S0 → S3` 四阶预训练爬坡柱图（占宽 84%，高 64%）：4 座阶梯横轴标上下文窗口、柱高标词元预算——`S0: 8K / 67B（仅训 merger）`、`S1: 8K / ~1T（全参）`、`S2: 32K / ~1T（全参）`、`S3: 256K / 100B（全参）`，亮金括尺突出中间 S1/S2 两段吃下绝大多数算力预算。
    - **双语锚点**：四阶预训 · S0→S3 Curriculum | 重兵中段 · ~1T Each in S1 & S2 | 末段拉长 · 256K Window in S3

67. **`after_the_long_context_run`**（Act 6.7 · `prose`）
    - **视觉装置**：三段后训练流接 `Table 2 · HallusionBench` 推理档排名柱图（占宽 84%，高 64%）：顶条流过「长链 SFT → 蒸馏 → RL」；下方四柱严格锁定同一推理配置行——绿柱加粗领跑 `Qwen3-VL-235B-A22B 66.7`，紧随 `GPT-5 High 65.7`、`Gemini 2.5 Pro 63.7*`、`Opus 4.1 Thinking 60.4`（小注加粗与下划线档位区别）。
    - **双语锚点**：三阶后训 · Long-CoT SFT, Distill & RL | 同行领跑 · HallusionBench 66.7 | 旗舰对标 · vs. GPT-5, Gemini, Opus 4.1

68. **`who_selects_the_output_medium`**（Act 6.8 · `question`）
    - **视觉装置**：答疑第 1 题输出媒介悬念岔路（占宽 82%，高 62%）：`Qwen3-VL` 解码器右端分出两条岔路——上路「输出文字」vs 下路「输出视频」，岔路口悬起一座亮金裁判席问号「是谁决定选文字还是选视频」。口播期间不挂环；落音后留末问字幕、`180f / 3.0s` 静默思考窗，金色倒计时圆弧走完揭晓。
    - **双语锚点**：输出猜想 · Text or Video Output | 谁当裁判 · Medium Selector | 架构边界 · What Can VLMs Emit

69. **`what_the_target_actually_is`**（Act 6.9 · `reveal`）
    - **视觉装置**：承接上镜岔路，下路「输出视频」整道熄灭划叉，上路「纯文本解码」璀璨通明（占宽 82%，高 60%）：所有图像与视频符号清晰收束在左侧「输入多模态区」，右侧监督目标栏逐字点亮数据集里的文本回答词元，标明「常规训练全由数据文本监督，无媒介裁判」。
    - **双语锚点**：输入多模 · Multimodal Input Only | 纯文解码 · Always Generates Text | 逐词监督 · Supervised Target Tokens

70. **`loading_video_is_work`**（Act 6.10 · `prose`）
    - **视觉装置**：答疑第 2 题系统 I/O 与语料大盘双视图（占宽 84%，高 62%）：左板演示「异步数据加载流水线」将沉重的磁盘视频解码与 GPU 矩阵计算上下错位重叠消除气泡；右板呈现数十万亿总语料盘子，展示平方根重加权与显式混合权重如何防止长视频盖过庞大文本底座。
    - **双语锚点**：异步重载 · Async Video I/O Pipeline | 权重调衡 · Mixture & Sqrt Weights | 文本浩瀚 · Tens of Trillions Base

71. **`align_to_a_reader_that_exists`**（Act 6.11 · `number`）
    - **视觉装置**：答疑第 3 题特征对齐锚点与固定预算闸（占宽 82%，高 60%）：右侧一座巍峨冻结的预训练 LLM 散发稳定语义磁场，左侧适配器齿轮飞转把视觉向量翻译进该磁场；底部进度条直走至固定刻度 `67B Tokens` 自动切换下一阶段，红叉划掉「自适应完美阈值」幻想。
    - **双语锚点**：现成读者 · Pretrained Frozen Reader | 固定预算 · Fixed 67B Token Budget | 无自停闸 · No Adaptive Threshold

72. **`million_is_not_billion`**（Act 6.12 · `prose`）
    - **视觉装置**：答疑第 4 题参数体量悬殊实拍（明标 `LLaVA-OneVision Table 1`，非 Qwen3；占宽 84%，高 62%）：三座按真实数量级反差排列的柱塔——`72.7B 语言底座（知识与推理中枢）`高耸入云，旁侧 `<1B ViT` 与极矮的 `72.0M 投影器`（千分之一量级）形成震撼对比；底角标注两份全开源数据参考 `LLaVA` 与 `AI2 Molmo`。
    - **双语锚点**：千倍反差 · 72.7B LM vs. 72.0M MLP | 视觉局感 · Sub-Billion Patch ViT | 数据参考 · LLaVA & AI2 Molmo

## Act 7 · 看懂和画出，需要留下什么 · A Vocabulary That Can Draw

> 原录 `[01:07:19–01:17:32]` · 第 73–84 镜。本幕仅在第 75 镜（Act 7.3 `nearest_entry_in_the_codebook`）切入全片第四处也是最后一处 `#F2F1EC` 浅米白文献暖纸切面（`van den Oord et al., 2017`，距第 56 镜相隔 19 镜 ≈ 9.5 分钟 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 79 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

73. **`change_what_can_come_out`**（Act 7.1 · `prose`）
    - **视觉装置**：图像生成双分岔路线图（占宽 82%，高 60%）：左侧列出一条务实分支「VLM + 外挂扩散头」；右侧璀璨展开 `Meta Chameleon (2024)` 早期融合统一方案——把图像直接编码为离散符号词元，让唯一一座 Transformer 既能输入读图、也能输出作画。
    - **双语锚点**：外挂扩散 · VLM + Diffusion Head | 早期融合 · Chameleon Early Fusion | 离散统一 · Discrete Image Tokens

74. **`birds_between_the_words`**（Act 7.2 · `prose`）
    - **视觉装置**：图文无缝交错生成流演示（占宽 84%，高 62%）：左侧用户输入「I'm bored, can you show me some birds」，右侧单一自回归输出轨如织布机般顺序吐出「文字介绍 → 原生生成矢量鸟图 1 → 续写解说 → 原生生成矢量鸟图 2」（醒目标明「模型直接生成 · 非外部检索」）。
    - **双语锚点**：交错生成 · Interleaved Text & Birds | 同场预测 · Same Next-Token Game | 非检直生 · Generated, Not Retrieved

75. **`nearest_entry_in_the_codebook`**（Act 7.3 · `reveal` · **暖纸切面 #4 · 距 #56 间隔 19 镜 / >9.5 min**）
    - **视觉装置**：平滑切入全片第 4 处也是最后一处 `#F2F1EC` 暖纸学术文献切面（`1px #C8C6BE` 细框，宽 82%、高 66%，右下角 `20px` 碳黑字标 `van den Oord et al., 2017`）。纸面以优雅二维 Voronoi 网格重绘 `VQ-VAE Eq. 1`：图像局部经编码器落为连续隐点 `z`，虚线量取与周围原型码本点 `e_j` 的欧氏距离，吸附锁定最近条目 `k = argmin_j norm(z - e_j)` 并吐出离散整数索引 `k`。
    - **双语锚点**：连续落点 · Latent Vector z | 最近码本 · Nearest Entry argmin | 离散索引 · Discrete Code Index k

76. **`learn_by_reconstructing`**（Act 7.4 · `prose`）
    - **视觉装置**：回到 `#000000` 纯黑底，展开 `VQ-VAE` 双向编解码重建环（占宽 84%，高 60%）：右半由离散编号 `k` 查表取回向量 `e_k`、经解码器还原出像素画面，与左侧原图比对亮起像素重建误差标尺；底部在最近邻吸附节点处加注金色小牌「不可微环节需配套辅助项与直通梯度」。
    - **双语锚点**：查表还原 · Lookup e_k & Decode | 重建监督 · Pixel Reconstruction Loss | 不可微注 · Non-Differentiable Step

77. **`how_many_codes_per_picture`**（Act 7.5 · `number`）
    - **视觉装置**：`Chameleon §2.1` 三重精确规模阶梯牌（严禁混为一谈；占宽 84%，高 62%）：左牌「单图长度：`512×512 → 32×32 = 1,024 tokens`」、中牌「视觉码本：`8,192` 选 1」、右牌「联合 BPE 总词表：`65,536`（明示已内含该 8,192 视觉码）」，三牌以清晰的从属包含虚线串联。
    - **双语锚点**：单图千词 · 32×32 = 1,024 Tokens | 视觉码本 · 8,192 Visual Codes | 联合词表 · 65,536 Joint BPE Vocab

78. **`ordinary_training_unusual_mixture`**（Act 7.6 · `number`）
    - **视觉装置**：零适配器极简主干与 `80% / 20%` 双段配比条（占宽 84%，高 62%）：上方适配器与独立视觉塔双双撤空，只留唯一一座标准语言模型；下方横条清晰切分「前 80% 无监督原盘（`2.9T 纯文` + `1.5T 图文配对` + `400B 图文交错`）」与「后 20% 收官混配（`50% 原盘 + 50% 高质量精选`）」。
    - **双语锚点**：纯语言架 · Just One Language Model | 八成原盘 · 2.9T + 1.5T + 400B | 两成提质 · 50% Stage-1 + 50% HQ

79. **`does_one_alphabet_mean_one_problem`**（Act 7.7 · `question`）
    - **视觉装置**：双模态条件熵悬殊对比仪（占宽 82%，高 62%）：左侧文本预测「The sky is ___」概率分布尖锐集中、低熵绿灯平稳；右侧蓝天图像预测下一小块精确色调，数十种相近蓝色概率平摊分散、高熵红灯狂闪；中央混合训练稳定表指针锁住金色问号「常规训练能稳住吗」。口播期间不挂环；落音后留末问字幕、`180f / 3.0s` 静默思考窗，金色倒计时圆弧走完揭晓。
    - **双语锚点**：文本低熵 · Predictable Next Word | 像素高熵 · Exact Shade of Blue | 共训悬念 · Stays Stable or Explodes

80. **`when_the_norms_start_to_grow`**（Act 7.8 · `reveal`）
    - **视觉装置**：范数爆炸与 Softmax 平移漂移剖析（占宽 84%，高 62%）：左半混合训练曲线上，参数与激活范数一路失控陡升，损失突然垂直爆红发散；右半亮出等式 `softmax(z + c) = softmax(z)`，整排 logits 柱子被公共偏移 `c` 整体顶向高空而输出概率毫无察觉，揭穿跨模态漂移元凶。
    - **双语锚点**：范数失控 · Diverging Norm Growth | 平移不变 · softmax(z+c) = softmax(z) | 对数漂移 · Cross-Modal Logit Drift

81. **`two_places_to_control_scale`**（Act 7.9 · `prose`）
    - **视觉装置**：Transformer 内部双道稳压锁（占宽 84%，高 62%）：剖开一块标准解码器层——中部注意力点积入口亮起青色稳压闸 `QK-Norm`（先归一化 `Q` 与 `K` 再算内积），顶部 softmax 输出头亮起金色锚链 `z-loss`（正则化 `(log Σ exp z)²`），原本飙升的范数红线瞬间被压平归稳（注「非像素归一化」）。
    - **双语锚点**：内层稳压 · QK-Norm on Attention | 顶层防漂 · Output Head z-Loss | 重回稳态 · Stabilized Early Fusion

82. **`what_the_decoder_cannot_restore`**（Act 7.10 · `prose`）
    - **视觉装置**：离散量化损细字与扩散崛起对比（占宽 84%，高 62%）：左半清晰细字经过离散码本四舍五入后，重建出来的小字边缘崩裂彻底不可读，印证离散化的不可逆信息损失；右半展示一条平滑去噪的亮绿 `#2EC492`「扩散模型生成轨」，说明为何强行离散化图像的势头已退潮。
    - **双语锚点**：量化失细 · Quantization Ruins Fine Print | 不可逆损 · Decoder Cannot Restore | 扩散接棒 · Diffusion Takes Generation

83. **`different_jobs_need_different_details`**（Act 7.11 · `prose`）
    - **视觉装置**：闭源全模态猜想架构与任务颗粒度标尺（占宽 84%，高 62%）：顶栏醒目标明「闭源无披露 · 讲者个人推测」——「连续视觉编码器（留细节）→ 核心 Transformer → 扩散生成端（雕高频）」；下方回扣第二幕 CLIP 消融，拉出颗粒度滑尺左端「粗语义分类（识狗）」vs 右端「微米级高频保真（OCR 与作画）」。
    - **双语锚点**：闭源推测 · Speculated Hybrid Stack | 连续留细 · Continuous Input Encoder | 颗粒差异 · Coarse Class vs. Fine Detail

84. **`closing_end`**（Act 7.12 · `prose`）
    - **视觉装置**：全课收官三柱全景图（占宽 84%，高 62%）：左柱「模态密度配重（视频稀疏 vs 文本凝练）」、中柱「今日主流蓝图（连续编码器 + Transformer + 扩散生成）」、右柱「动手探索邀请（无多模态作业，鼓励课后亲手开训）」依次柔和点亮，伴随沉稳收尾告别缓缓淡出至纯黑。
    - **双语锚点**：密度配重 · Weight Information Density | 主流蓝图 · Continuous + Transformer + Diffusion | 课终寄语 · Experiment & Train Yourself
