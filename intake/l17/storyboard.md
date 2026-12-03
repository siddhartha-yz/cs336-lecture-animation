# 分镜 · L17（看懂一张图，为什么还画不出它？从 CLIP 到 Chameleon）

> **同一张图，三种读法**：先用整图向量找配文，再把图块排进语言模型，最后反过来从码本生成图像。镜与镜之间传递实际图块、位置或得分，不设幕标题卡。英文 Orus 口播、纯中文字幕；结构锚点只在对象旁出现。
>
> **1080p60 舞台**：纯黑 #000000，无背景纹理、渐变或装饰网格。16+1 色板；数据网格只表示像素、真实分块或矩阵。A 类无字几何 fillOpacity 0.86（0.78–0.92）+ 1px #FFFFFF 锐边；B 类载字直角琉璃 fillOpacity 0.36（0.30–0.42）+ 2px 同色高饱和边 + #FFFFFF 白字，内距 20px。青 #19B5FE 表视觉、绿 #2EC492 表文字、紫 #B87BFF 表变换、金 #FFD43B 表当前选项；未选项 opacity 0.18，交叠区 0.34。轴线用 #666666。文献切面只在标出的四镜出现。
>
> **读得见变化**：主物固定在 x=220–1700、y=110–835 的区域内，稳定帧占安全区宽 48%–92%、高 38%–86%；刻度偏轴 14px，图底标不越 y=890。字幕独占 y=930–1060。中文 Noto Serif CJK SC，英文与数学 Latin Modern，刻度与副标签至少 20px，行距 1.5；双语锚点按词触发，同帧非公式说明不超过 20 个汉字。无圆角、无 3D 立方体、无汉字描边。中文整词上浮淡入 0.45s，shift=0.15，lag=0.04。
>
> **如何读镜表**：F(w) 是已签核配音中词 w 的整数帧，取自 `intake/l17/word-timings.json`；有效镜长取 `voice-manifest.json`。两者定轨后接入，不拿原课时间或估读秒数当片中帧号。相邻词锚间进度 u=clamp((f−F₀)/(F₁−F₀),0,1)，位置/遮罩/scale 一律浮点 mix(a,b,ease(u))；整数读数或离散选择才取整。下列“词锚”触发相应变量，关键读数落在词音 ±9f；一个物件带到下镜时坐标与末值不变。异形变换前 15f 先退内部文字；新旧图元 24f 交叉叠化，dAlpha < 12，不叠密字。真正换场可净黑 24f。箭头走侧方/上方净空，不穿值行。
>
> **提问与纸面**：提问的最后一句字幕一直留到思考窗结束；每个思考窗从口播尾后的第一帧开始，答案只在下一镜给出。纸面出入均在本镜内完成。按最快 170 词/分，只算两张纸之间完整的黑底镜、连静默窗也不计，三段各有 1,698 / 2,192 / 1,507 词；逐镜向下取整仍至少 35,950 / 46,408 / 31,903 帧，均超过 18,000f。

---

## Act 1 · Transformer 怎样读进一张图 · From Pixels to Pairs

参照物是配对索引 i，而非每次都换掉的照片。前四镜固定输入/输出端；后半幕固定矩阵左上交点 (I₁,T₁)。行、列遮罩分别由 uRow、uCol 驱动，二者不同时扫描。

1. **`one_lecture_left`**（Act 1.1 · `prose`）
   - **视觉装置**：B 内的诗句词元沿基线接入文字回答端；第二次保留问题和同一输出位置，把左端换成一张自绘图像的 RGB 采样面，输入轨在第一个像素处停住。用光标停顿交给下镜，不放片头页。
   - **词锚与动作**：one lecture left → 文字端已有一条答复轨；photograph → 在同一接口处停住像素。
   - **双语锚点**：文字 · Text | 图像 · Image

2. **`both_directions_of_omni`**（Act 1.2 · `prose`）
   - **视觉装置**：左侧一张图与取自同图的连续帧沿各自通道会合到问句；另一路将自造短波形的包络接向图像端。保留两个方向的端口，淡去输出图像一侧，亮起接收图像的入口。
   - **词锚与动作**：both ends → 开两个端口；sound → 波形沿输入轨就位。
   - **双语锚点**：理解 · Understanding | 生成 · Generation

3. **`a_pixel_alone`**（Act 1.3 · `prose`）
   - **视觉装置**：固定同一词元入口宽度；词片先换成一列 A 分量，旁边的色样放大到仅剩一个像素，再拉回邻域。只让邻域大小变化，颜色取样点的十字准星不动，留给下一镜。
   - **词锚与动作**：discrete choice → 高亮单个词片；continuous vector → 同一槽改读连续分量。
   - **双语锚点**：离散词元 · Discrete Token | 连续向量 · Continuous Vector

4. **`what_replaces_bpe`**（Act 1.4 · `prose`）
   - **视觉装置**：用本幕的英文词 image 拆开字节再合并相邻片段，作为可逆操作而非声称特定词表切分；对齐像素采样面与波形的时域采样。读入轨保持亮色，输出轨停在远侧。
   - **词锚与动作**：merge rule → 高亮相邻边界；first → 光标停在读入轨。
   - **双语锚点**：字节对合并 · Byte Pair Encoding | 读入 · Input

5. **`web_pairs_instead_of_labels`**（Act 1.5 · `prose`）
   - **视觉装置**：把同一幅犬的自绘轮廓分别贴合到类别词 dog 与一条图文配对行；固定犬的位置，右边的单个类别槽扩展成文本序列。类别留在外侧作参照，文字轨直接延续。
   - **词锚与动作**：label images → 固定类别；next to them → 将类别位置换成可变长配文。
   - **双语锚点**：人工类别 · Class Label | 网页配文 · Web Caption

6. **`a_batch_with_correspondence`**（Act 1.6 · `number`）
   - **视觉装置**：两条 B 轨保持同行编号 I₁/T₁…；抽出第一对形成行列轴，余项压至 0.18。括号沿轴指向整批 32,768 对，只展开前几项和末项，不虚造样本距离。
   - **词锚与动作**：two lists → 展开两路编码；came in together → 追踪同行索引。
   - **双语锚点**：配对索引 · Pair Index | 批大小 · Batch Size

7. **`read_rows_then_columns`**（Act 1.7 · `prose`）
   - **视觉装置**：原地转为矩阵，I₁/T₁ 交点金框不动；青色横扫 I₁ 一行，再由同点向下绿扫 T₁ 一列。亮度只表示选到了哪个区域，不用杜撰的小数充当相似度。
   - **词锚与动作**：first row → 行掩膜位移；down the column → 同一对角点切为列掩膜。
   - **双语锚点**：图找文 · Image to Text | 文找图 · Text to Image

8. **`symmetric_contrastive_loss`**（Act 1.8 · `number`）
   - **视觉装置**：本镜单次切入浅米白纸卡 #F2F1EC（1px #C8C6BE 细框），右下角 20px 净署「Radford et al., 2021」。依原文 Fig. 3 重排两个交叉熵取均值的式子；左边上一镜同一个交点联动右侧行、列求和，镜内退净回黑，保留对角索引。
   - **词锚与动作**：temperature → 缩放两组点积；averaging → 两路损失各以 ½ 汇合。
   - **双语锚点**：余弦相似度 · Cosine Similarity | 对称损失 · Symmetric Loss

9. **`where_did_the_pairs_come_from`**（Act 1.9 · `number`）
   - **视觉装置**：固定矩阵对角线做样本入口，向左追到查询与 400M；另辟 LAION-5B 数据流，旧 CLIP 留在筛选口，筛过的配对才进入 OpenCLIP。两数据源不连成包含关系。
   - **词锚与动作**：four hundred million → 钉住第一批数据规模；filter → 仅接公开数据支路。
   - **双语锚点**：未开放数据 · Unreleased Data | 配对筛选 · Pair Filtering

10. **`the_cost_of_a_square`**（Act 1.10 · `prose`）
   - **视觉装置**：固定正中犬形与 336px 方形取景框，先等比缩短长图的短边至标尺，再用遮罩露出中央正方形；原边缘虚线暂留。切换 224 时把两个方向等比收紧，别拉扁犬形。
   - **词锚与动作**：shorter side → 等比缩放；square crop → 左右边缘退净。
   - **双语锚点**：短边缩放 · Resize | 中心裁剪 · Center Crop

11. **`can_the_image_supervise_itself`**（Act 1.11 · `question`）
   - **视觉装置**：固定犬的原轮廓，副本只作旋转和裁剪，两视图连到同一参照点。右方留一张不同犬形但暂不写共同类别；两组几何距离不随静默窗漂移。 口播期间不挂环；落音后保留末问字幕，#FFD43B 金色倒计时圆弧静默运行 180f / 3.0s（holdFrames: 180），走完才揭晓。
   - **词锚与动作**：another view → 旋转同一照片；same photograph → 锁住两幅视图。
   - **双语锚点**：同图两视图 · Two Views | 跨图关系 · Across Images

12. **`two_different_dogs`**（Act 1.12 · `reveal`）
   - **视觉装置**：静默结束才亮起第二种不同的耳廓，保持原犬不变；同一 dog 词元通过两条上方通道分别接到两幅形状，图像像素不互相变成对方。近摄其中一块毛色引入分块。
   - **词锚与动作**：different breed → 换实例；word dog → 两条文字连线会合。
   - **双语锚点**：同一实例 · Same Instance | 共同语义 · Shared Meaning


---

## Act 2 · 一只狗，能配几句话 · What CLIP Learns to Keep

参照物从图块的左上角传到相似度表中的对角格。跟踪格心 (xₚ,yₚ)、读出权重和 softmax 分母；池化只是把许多位置读为一个全图向量，不改变下方原图。 本幕全程纯黑 #000000 暗底琉璃，不切浅米白纸卡。

13. **`open_the_image_encoder`**（Act 2.1 · `prose`）
   - **视觉装置**：放大上一镜的犬形采样面，从单像素扩出相邻的方形图块；相邻块逐排落在同一基线上，顶部保留还原位置的轮廓。模型块只在数据确实流经时显形。
   - **词锚与动作**：one pixel → 一个采样点；square patches → 扩展到它的邻域。
   - **双语锚点**：视觉 Transformer · Vision Transformer | 图块 · Patch

14. **`turn_a_patch_into_a_position`**（Act 2.2 · `number`）
   - **视觉装置**：钉住一个图块的左上角，14×14 的平面依次显出 R、G、B 三个取样面；下方等式 14×14×3=588 与展开的一条分量带同拍。位置项从侧通道加到投影后的同一格。
   - **词锚与动作**：fourteen → 边长；blue channels → 合拢三层取样；eighty eight → 588 定值。
   - **双语锚点**：三色通道 · RGB Channels | 位置嵌入 · Position Embedding

15. **`pooling_needs_a_reader`**（Act 2.3 · `prose`）
   - **视觉装置**：保留左侧同一组特征与右侧唯一输出槽。先沿 ResNet 支路让均值查询回读各点，再淡至 ViT 的分类词元读出；两条线分开，输出槽的位置和宽度不动。
   - **词锚与动作**：as a query → 均值回读；class token → 切换读出槽。
   - **双语锚点**：注意力汇聚 · Attention Pooling | 分类词元 · Class Token

16. **`where_does_a_patch_live`**（Act 2.4 · `number`）
   - **视觉装置**：固定 336 方框与左上原点，让同一块同时亮在 24×24 平面和一维序列上。只移动焦点到邻行，再收回到画面中央；边长、坐标和类别读出仍能分辨。
   - **词锚与动作**：twenty four → 格数；two coordinates → 展开行号和列号。
   - **双语锚点**：二维位置 · Spatial Position | 序列索引 · Sequence Index

17. **`let_the_last_word_read`**（Act 2.5 · `prose`）
   - **视觉装置**：按顺序写入起始、dog、结束三个 B 格；上层只从 EOS 位置拉出整句向量。把它接回对应图像向量的点积支点，最后一个格的边框始终对齐。
   - **词锚与动作**：start marker → 填起点；end marker → 点亮末位的顶层状态。
   - **双语锚点**：终止标记 · End Token | 顶层读出 · Final Readout

18. **`build_a_classifier_with_words`**（Act 2.6 · `reveal`）
   - **视觉装置**：固定一张犬形图的向量，依次换上 dog、cat 的文字向量作方向比较，金标跟随最大点积；与训练使用约 120 万张标注图的 ResNet-50 并置，呈相当水平，不画不存在的分差。
   - **词锚与动作**：encode it once → 锁住图像向量；winning label → 选点积最大者。
   - **双语锚点**：零样本分类 · Zero-Shot Classification | 标签文本 · Label Text

19. **`when_a_negative_also_fits`**（Act 2.7 · `question`）
   - **视觉装置**：第一行保持图像不换；另一种犬的配文进入非对角格，该格同时保留配对索引的负号和词元 dog。暂时不判语义正误，把指针停在同格的两种读法之间。 口播期间不挂环；落音后保留末问字幕，#FFD43B 金色倒计时圆弧静默运行 180f / 3.0s（holdFrames: 180），走完才揭晓。
   - **词锚与动作**：different picture → 放入第二张犬图；negative example → 非对角格停住。
   - **双语锚点**：批内负例 · In-Batch Negative | 另一条配文 · Alternative Caption

20. **`noise_on_both_sides`**（Act 2.8 · `reveal`）
   - **视觉装置**：犬的对角索引不动，非对角配图分别叠化为苹果和猫；再把焦点移回对角的非字面配文。区分「同页配对」与「文字点名物体」两个独立条件，不打虚构准确率。
   - **词锚与动作**：apple or a cat → 更换候选图；positive entries → 切回对角项。
   - **双语锚点**：假负例 · False Negative | 网页噪声 · Web Noise

21. **`why_not_predict_the_caption`**（Act 2.9 · `prose`）
   - **视觉装置**：以原文 Fig. 2 的横轴已处理图像数和纵轴零样本准确率为参照按原图身份重绘趋势；依次强调词序、词袋、对比词袋分支。横向读同一目标准确率所需进度，禁止重命名对比分支为同一解码器。
   - **词锚与动作**：bag of words → 激活词袋分支；ranking objective → 在同一纵坐标读效率。
   - **双语锚点**：词袋 · Bag of Words | 匹配排序 · Contrastive Ranking

22. **`one_pair_is_not_a_contest`**（Act 2.10 · `number`）
   - **视觉装置**：从前一张表连续收起候选格，只剩对角一格，旁边 eˢ/eˢ 与读数 1 对齐；重新拉开列，分母才长出其余项。下方文字预测词表外沿不随该动作改变。
   - **词锚与动作**：exactly one → 缩到单格；already one → 分数不动而概率读 1。
   - **双语锚点**：归一化分母 · Softmax Denominator | 单对样本 · Single Pair

23. **`a_denominator_across_devices`**（Act 2.11 · `prose`）
   - **视觉装置**：同一行的候选被设备边界切开；移动局部算出的和，直到远端项抵达才合上完整分母。稳定帧保留设备边界，把金框从整行收缩到单格。
   - **词锚与动作**：another device → 拉开设备间距；their scores too → 补上远端分母项。
   - **双语锚点**：跨设备分母 · Global Denominator | 本地损失 · Local Loss

24. **`a_yes_or_no_in_each_cell`**（Act 2.12 · `reveal`）
   - **视觉装置**：矩阵和归一化向量不动；对角贴 +1、其余贴 −1，右侧 −log σ(z·s) 随左侧焦点换格，保留 s 中缩放和偏置。整行分母撤净，仅让选中格独立发光。
   - **词锚与动作**：binary target → 单格激活；negative sign → 选择非对角。
   - **双语锚点**：二元配对 · Binary Pairing | 符号标签 · Signed Label


---

## Act 3 · 把图文配对接到会说话的模型上 · From Pair Scores to Conversation

设备内图像块固定，textBlockOffset 沿上方通道连续变动，收到整块后才累计对应的局部损失。后半幕以相同的视觉特征槽连接 W 与语言端，教师和学生的入口分开。

25. **`do_we_need_hard_negatives`**（Act 3.1 · `prose`）
   - **视觉装置**：保持上镜矩阵；先只亮对角，再展开 N(N−1) 个非对角位置的计数括号。高光停在两个形状相近却没配对的位置，随后回到整片非对角，不另造采样器。
   - **词锚与动作**：one positive → 对角高亮；ordinary off diagonal → 展开现有负项。
   - **双语锚点**：负例比例 · Negative Ratio | 困难负例 · Hard Negatives

26. **`words_inside_the_image`**（Act 3.2 · `number`）
   - **视觉装置**：锚定一幅带印字的窄图，分别从图外配文与图内字形引出两条文本轨；只有原图文评分轨经过从全宽收至 10% 的切口，OCR 支路不计入这道筛选的分母。
   - **词锚与动作**：inside images → 从字形引出 OCR；highest scoring tenth → 收窄原配文筛口。
   - **双语锚点**：图内文字 · OCR | 图外配文 · Alt Text

27. **`count_the_hardware_carefully`**（Act 3.3 · `number`）
   - **视觉装置**：两条横轴只量天数，停在 10d 与 5d；两侧各自标明 256 TPUv3 cores、32 TPUv4 chips，不合并成 FLOP/s 倍率。计时线退下，上一镜矩阵按计算设备分块。
   - **词锚与动作**：ten days → 第一横轴；five days → 第二横轴；different counting units → 保持计数单位分列。
   - **双语锚点**：核心 · Cores | 芯片 · Chips

28. **`who_brings_the_missing_text`**（Act 3.4 · `question`）
   - **视觉装置**：锁住设备一的 I₁…I₄，点亮已算的本地块；T₅…T₈ 与 T₉…T₁₂ 原地可见但不移动，空块不预填。让缺的块在原表上留下可数的空位。 口播期间不挂环；落音后保留末问字幕，#FFD43B 金色倒计时圆弧静默运行 180f / 3.0s（holdFrames: 180），走完才揭晓。
   - **词锚与动作**：local block → 点亮对角分块；missing pairs → 锁住空的远端块。
   - **双语锚点**：本地块 · Local Block | 待算配对 · Missing Pairs

29. **`pass_the_text_block`**（Act 3.5 · `reveal`）
   - **视觉装置**：本镜单次切入浅米白纸卡 #F2F1EC（1px #C8C6BE 细框），右下角 20px 净署「Zhai et al., 2023」。据 Fig. 1 重排设备与矩阵，固定设备一的图像行，文字块沿上通道轮转 T₁–₄→T₅–₈→T₉–₁₂，扫过的块只留累计轮廓；退净回黑。
   - **词锚与动作**：five through eight → 第一段传递；nine through twelve → 第二段传递。
   - **双语锚点**：固定图像 · Stationary Images | 轮传文本 · Circulating Text

30. **`what_batch_size_still_changes`**（Act 3.6 · `number`）
   - **视觉装置**：固定一个二分类格的打分式；横轴按原文 Fig. 2 标 16k、32k 与最远 1M 的量级，小批量比较区与规模上界分别点亮。不得将一百万画成最佳点。
   - **词锚与动作**：sixteen thousand → 切小批量区；a million → 远端上限；enough → 指针回到 32k。
   - **双语锚点**：局部规则 · Pairwise Rule | 批量收益 · Batch-Size Gain

31. **`a_match_is_not_a_reply`**（Act 3.7 · `prose`）
   - **视觉装置**：定住一幅图，把候选文本列依次收回，只留下用户问句和空的回答词元槽；让视觉编码端与语言生成端出现在同一条连续轨上，先留接头间隙。
   - **词锚与动作**：possible replies → 候选列退场；say something → 保留可续写的答复槽。
   - **双语锚点**：图文匹配 · Matching | 看图作答 · Visual Dialogue

32. **`a_teacher_that_cannot_see`**（Act 3.8 · `prose`）
   - **视觉装置**：按 LLaVA Table 1 自绘黑车、行李与人，用归一化角点 person [0.681,0.242,0.774,0.694] 和 backpack [0.384,0.696,0.485,0.914] 定位；教师端只接文字描述和框坐标。学生图像留在下轨，不进教师端。
   - **词锚与动作**：people shared → 对话进入 Vicuna；black vehicle → 黑车与行李就位；coordinates → 框坐标进入文字教师。
   - **双语锚点**：教师输入 · Teacher Input | 人工标注 · Human Annotation

33. **`make_visual_instruction_data`**（Act 3.9 · `number`）
   - **视觉装置**：对同一个样本交替送出对话、描述与推理三种响应，末端分别挂到原图；图外分项 58K、23K、77K 逐项并到总括号 158K。每次只点亮当下类型。
   - **词锚与动作**：conversation → 问答；detailed description → 描述；reasoning problem → 推理；original picture → 配回原图。
   - **双语锚点**：合成指令 · Synthetic Instruction | 配回原图 · Image Pairing

34. **`project_the_grid`**（Act 3.10 · `prose`）
   - **视觉装置**：将 ViT-L/14 网格沿 W 分别投影到与词嵌入同宽的 B 槽，保留每个图块的身份；用户词元从侧轨接入。无整图池化，无最近词检索箭头。
   - **词锚与动作**：learned matrix → 逐块乘 W；same width → 两种向量共用输入轨宽。
   - **双语锚点**：线性投影 · Linear Projection | 视觉词元 · Visual Token

35. **`what_moves_during_alignment`**（Act 3.11 · `number`）
   - **视觉装置**：位置不换，冻结的 ViT 与 Vicuna 轮廓压暗，只让 W 梯度流动；第二遍保持 ViT 暗，把 W、Vicuna 同时点亮。末端损失只连到回答词元。
   - **词锚与动作**：only the projection → 开放 W；second stage → 另开放语言端。
   - **双语锚点**：对齐 · Alignment | 指令微调 · Instruction Tuning

36. **`ironing_on_a_minivan`**（Act 3.12 · `reveal`）
   - **视觉装置**：以自绘平面轮廓复现车尾、人的手、熨斗和衣物的相对位置；固定四者，把问题从 unusual 换成 describe。只有两件物体的关系线亮起时才出现短回答片段。
   - **词锚与动作**：ironing → 熨斗与衣物；a place → 车顶位置；neutral request → 只换提问。
   - **双语锚点**：活动 · Activity | 场所 · Setting


---

## Act 4 · 看清纸上的小字，跟住视频里的人 · One Image, Many Images, Video

同一页有两套坐标：纸上笔画坐标与编码器窗口坐标。移动视窗而不移动笔画；视频镜按同一事件时间轴转移到下一个采样点。页、截图均用暗底自绘微缩样本，不切亮底。 本幕全程纯黑 #000000 暗底琉璃，不切浅米白纸卡。

37. **`one_picture_is_not_a_video`**（Act 4.1 · `prose`）
   - **视觉装置**：定住同一取景框，先平移入第二幅近似构图，再把帧展成一条有先后次序的带；每幅图可追溯到自己的位置，轨末共用同一个文字答复端。
   - **词锚与动作**：two images → 两幅图独立就位；across frames → 时间索引展开。
   - **双语锚点**：多图 · Multiple Images | 视频帧 · Video Frames

38. **`upgrade_the_parts`**（Act 4.2 · `prose`）
   - **视觉装置**：保留三个实际模块的接口，把 CLIP、W、Vicuna 依次叠为 SigLIP、两层 MLP、Qwen2-72B；同一小块贯穿三者。随后沿它的入射轨向左推镜。
   - **词锚与动作**：seventy two billion → 骨干就位；two layer → 适配器替换。
   - **双语锚点**：视觉编码 · Vision Encoding | 两层投影 · Two-Layer Projector

39. **`what_happens_to_the_hook`**（Act 4.3 · `question`）
   - **视觉装置**：同一暗底文档上并排放 I、J 两个真实字形；镜头锁住 J 钩的像素，使整页缩小后的钩在采样格中消失。固定尺寸入口不动，暂不铺分块线。 口播期间不挂环；落音后保留末问字幕，#FFD43B 金色倒计时圆弧静默运行 180f / 3.0s（holdFrames: 180），走完才揭晓。
   - **词锚与动作**：little hook → 锁住钩端；same input → 并排看缩略字形。
   - **双语锚点**：字形细节 · Letter Detail | 固定视窗 · Fixed Window

40. **`read_the_page_in_pieces`**（Act 4.4 · `reveal`）
   - **视觉装置**：静默后把同一固定视窗移到 J 所在的局部，钩的轮廓恢复；按页内顺序让各窗口的特征接入一条可延伸的轨。窗口移动与原页内容用同一坐标。
   - **词锚与动作**：separately → 逐块送入；concatenate → 将各块特征首尾对齐。
   - **双语锚点**：分块编码 · Tiled Encoding | 序列拼接 · Concatenation

41. **`whole_page_and_local_detail`**（Act 4.5 · `prose`）
   - **视觉装置**：暗底原页与局部钩固定；全局缩略图和局部网格从不同通道会合，预算括号到顶后，只在格心间连续插值得到较疏网格。保留整页的全局槽。
   - **词锚与动作**：entire image → 全局路就位；interpolation → 保持覆盖范围，改变采样格距。
   - **双语锚点**：全局视图 · Global View | 双线性插值 · Bilinear Interpolation

42. **`different_budgets_for_images`**（Act 4.6 · `number`）
   - **视觉装置**：固定总预算标尺，一张图的布局先展示 base+9 个等价格的上限，随后撤去局部格，让不同图片各占一个基础视图；局部窗口和独立图像使用不同外形边界。
   - **词锚与动作**：up to nine → 局部预算封顶；separate images → 各用基础视图。
   - **双语锚点**：单图细读 · Single-Image Detail | 多图预算 · Multi-Image Budget

43. **`thirty_two_sampled_frames`**（Act 4.7 · `number`）
   - **视觉装置**：固定视频起止时间，均匀显示至多 32 个采样位置；同一帧的特征格从密到疏，依次并入横向序列。用预算括号读序列长度，不把 32 帧标成 32 秒。
   - **词锚与动作**：thirty two frames → 采样点出现；per frame → 每点内部特征变稀。
   - **双语锚点**：抽帧 · Frame Sampling | 上下文长度 · Context Length

44. **`teach_the_tasks_you_want`**（Act 4.8 · `prose`）
   - **视觉装置**：在同一输入轨依次展开图问答、表格问答、两图找异的真实任务形式；后一种让差异区域出现时两幅图仍在同一尺度。上方保留数据来源支路，不假造模型回答。
   - **词锚与动作**：tables → 读表结构；spot the difference → 两图同尺度配准。
   - **双语锚点**：找不同 · Spot the Difference | 任务数据 · Task Data

45. **`knowledge_before_instructions`**（Act 4.9 · `number`）
   - **视觉装置**：沿同一模块轮廓依次切换可训练范围：仅投影层→全模型→全模型；后两遍权重外框不变，经过其中的数据从知识样本变成任务指令。按原表标 1、1.5、2，只作数据列标。
   - **词锚与动作**：just the projector → 只亮接头；full model → 全亮；instructions → 只换数据。
   - **双语锚点**：特征对齐 · Feature Alignment | 视觉知识 · Visual Knowledge

46. **`one_chart_becomes_two_images`**（Act 4.10 · `reveal`）
   - **视觉装置**：据 OneVision 的单图到多图样例 §7 S1、Table 6 重画图表结构，测试时一张表与一张图各保留独立边界；沿同一个项目连接表项与图中的对应位置，不伪造坐标读数。
   - **词锚与动作**：one picture → 表格定位；in another → 图表同一项接上。
   - **双语锚点**：单图训练 · Single-Image Training | 跨图迁移 · Cross-Image Transfer

47. **`screenshots_as_a_sequence`**（Act 4.11 · `prose`）
   - **视觉装置**：按原例 S2 自绘两张相继出现的界面局部，从两处可读字形取出词元，再将关系箭头沿屏外通道连接；终端只产生描述，不演成已经点击或执行任务。
   - **词锚与动作**：individual images → 读取一屏；the next → 在两屏间建立指代。
   - **双语锚点**：截图序列 · Screenshot Sequence | 界面描述 · Interface Description

48. **`follow_the_circled_player`**（Act 4.12 · `reveal`）
   - **视觉装置**：原例 S8 的圈首先是静态图里的像素标记；保持帧边界，令球员轮廓跨帧移动，圈随目标走，不把它误画成倒计时。最后冻结一帧，圆圈叠为待定位的区域。
   - **词锚与动作**：a circle → 加入图内圈；across frames → 追踪被圈出的同一球员。
   - **双语锚点**：视觉提示 · Visual Prompt | 跨帧指代 · Across Frames


---

## Act 5 · 一张图该占几个位置 · From Fixed Slots to Dynamic Resolution

保留图像在序列中的起止边界。nPatch 是视觉网格计数，nContent 是合并后的内容数，nSpan 单独包含边界词元；改变输入面积不改变单个向量宽度。

49. **`qwen_fixes_the_sequence_length`**（Act 5.1 · `prose`）
   - **视觉装置**：保留上幕最后一帧的定位区域，展开实际二维格；从 256 个查询槽中只亮当前一个，沿上通道回读整个格面。换输入范围，输出括号仍锁在 256，不将长度误作向量维度。
   - **词锚与动作**：learned queries → 查询通道连入；fixed sequence → 锁住 256 个输出位置。
   - **双语锚点**：交叉注意力 · Cross-Attention | 固定长度 · Fixed Length

50. **`tags_that_survived_the_html`**（Act 5.2 · `prose`）
   - **视觉装置**：在同一词元轨上按可见字面排出 `<img>`、`<ref>`、`<box>`；当 `<ref>` 指到物体，其坐标轨只连原图上的框角。标记作为可见代码字形绘制，不交给 HTML 当标签解析。
   - **词锚与动作**：image tag → 显图像边界；box tag → 显坐标段；reference tag → 显被指对象。
   - **双语锚点**：对象指代 · Reference | 坐标框 · Bounding Box

51. **`freeze_language_first`**（Act 5.3 · `number`）
   - **视觉装置**：沿前镜的图文对轨进入训练，保留两个模型的既有权重标记；只在视觉端与适配器上显示梯度。切到对照时同样的位置只点亮 LLaVA 的 W，随即返回 Qwen。
   - **词锚与动作**：after cleaning → 读清理后规模；language model stays fixed → 定住语言端。
   - **双语锚点**：已训练权重 · Pretrained Weights | 冻结语言端 · Frozen LM

52. **`change_data_and_trainable_parts`**（Act 5.4 · `number`）
   - **视觉装置**：固定输入长宽比，图像刻度由 224×224 提到 448×448；三模块全亮后只冻结视觉端，第二次变更只发生在权重层，不再二次改变图像尺寸。
   - **词锚与动作**：resolution increases → 修改网格；third stage → 用梯度状态标出冻结视觉端。
   - **双语锚点**：分辨率 · Resolution | 指令阶段 · Instruction Tuning

53. **`point_to_the_superhero`**（Act 5.5 · `prose`）
   - **视觉装置**：据原课示例的实体位置重画两个区域，不临摹角色形象；先在序列读出对象与框坐标，再由显示层沿坐标画外框。底图不重新采样，无图像生成端。
   - **词锚与动作**：where → 找对象；coordinates → 从文字坐标回绘矩形。
   - **双语锚点**：视觉定位 · Grounding | 文本输出 · Text Output

54. **`small_equation_large_picture`**（Act 5.6 · `prose`）
   - **视觉装置**：固定同一视觉编码器的端口；细小公式和大图各通过一次，序列括号依次显示 ≈8 与 ≈11,000（原片口述的两例）。行宽用断轴表示长序列，不能误作精确线性比例。
   - **词锚与动作**：eight tokens → 小图；eleven thousand → 大图；same → 编码器参数不换。
   - **双语锚点**：动态分辨率 · Dynamic Resolution | 视觉长度 · Visual Length

55. **`count_the_slots_at_the_boundary`**（Act 5.7 · `question`）
   - **视觉装置**：固定 224px 外框、14px 格距和成组的 2×2 轮廓，词元带首尾两个标记分开留白。口播和停顿里不写出 64 或 66，避免把计数题答案提前贴上去。 口播期间不挂环；落音后保留末问字幕，#FFD43B 金色倒计时圆弧静默运行 180f / 3.0s（holdFrames: 180），走完才揭晓。
   - **词锚与动作**：fourteen pixels → 图块格距；two by two → 给邻块分组；another at the end → 放好边界。
   - **双语锚点**：内容位置 · Content Positions | 区段边界 · Span Boundary

56. **`sixty_four_plus_two`**（Act 5.8 · `reveal`）
   - **视觉装置**：本镜单次切入浅米白纸卡 #F2F1EC（1px #C8C6BE 细框），右下角 20px 净署「Wang et al., 2024」。重排 §2.1 的 224×224 实例：左边 16×16 格两两合并为 8×8，右边同步 256→64→66；首尾两格单列，纸面在镜内退净回黑，仅带走 64 格内容轨。
   - **词锚与动作**：sixteen patches → 展开格；sixty four → 内容位；sixty six → 首尾标记接入。
   - **双语锚点**：内容词元 · Content Tokens | 边界词元 · Boundary Tokens

57. **`two_frames_per_second`**（Act 5.9 · `number`）
   - **视觉装置**：时间尺保持每秒 2 个取样点；每一点下的空间网格逐渐变疏，总预算括号止于 16,384。随后单独隐藏一个时间采样点作对比，不把两个变化画在同一次操作里。
   - **词锚与动作**：two frames per second → 开时间尺；eighty four tokens → 封顶视频总数。
   - **双语锚点**：时间采样 · Temporal Sampling | 空间预算 · Spatial Budget

58. **`distance_is_not_just_order`**（Act 5.10 · `prose`）
   - **视觉装置**：在两个并排的二维帧上锁定同一参考块，依次只移动列、行、帧号；下方一维序列的距离和上方真正的位移同拍。查询与键用两根平面向量转动，不用立体盒。
   - **词锚与动作**：relative displacement → 旋转查询与键；three different changes → 顺次切轴。
   - **双语锚点**：相对位移 · Relative Displacement | 旋转位置 · Rotary Position

59. **`three_coordinates_one_position`**（Act 5.11 · `reveal`）
   - **视觉装置**：固定平面块，旁列 (t,h,w) 三个 B 数槽；右移、下移、换帧依次只动一个数槽和对应的旋转频带。转到文字时三槽同增，三段汇入一条特征带。
   - **词锚与动作**：time coordinate stays fixed → 照片；time coordinate advances → 视频；together → 文字。
   - **双语锚点**：时高宽 · Time Height Width | 多模态旋转 · M-RoPE

60. **`which_backbone_is_pretrained`**（Act 5.12 · `prose`）
   - **视觉装置**：在同一轨标出 DFN 与 Qwen2 的既有参数，三次变更可训练范围。末端依次保留数学、代码、函数调用的输出形态，再沿时间轴扩展可见范围交棒下幕。
   - **词锚与动作**：Data Filtering Networks → 视觉初值；full model → 两边全亮；instruction tuning → 聚焦语言端。
   - **双语锚点**：视觉初始化 · Vision Initialization | 语言骨干 · Language Backbone


---

## Act 6 · 把时间写给模型看 · Time, Depth and Training in Qwen3-VL

横轴为序列位置，纵向为网络深度，两者从不互换。rotFreq 固定、axisOwner 随频带重排；加时间戳时只改变序列，跨层注入时只改变深度。训练预算与窗口长度各用自己的标尺。 本幕全程纯黑 #000000 暗底琉璃，不切浅米白纸卡。

61. **`a_longer_reader`**（Act 6.1 · `prose`）
   - **视觉装置**：保留上幕展开的时间轨；在 Qwen3-235B-A22B 外框内只亮 22B 激活部分。语言端横向可读长度括为 256K，尺度大致而非假画 256,000 个格。
   - **词锚与动作**：twenty two billion → 点亮激活子集；context → 展开长视频窗口。
   - **双语锚点**：激活参数 · Active Parameters | 长上下文 · Long Context

62. **`share_rotary_frequencies`**（Act 6.2 · `reveal`）
   - **视觉装置**：固定从低到高的频率横轴及每处的平面转针，只把 t/h/w 归属从成段重排为交错。抽亮同一轴，观察其标点跨过低、高两个频区；轴序例图不暗示精确通道数。
   - **词锚与动作**：contiguous block → 成段着色；interleaves → 沿固定频率轴重分颜色。
   - **双语锚点**：轴向交错 · Axis Interleaving | 旋转频带 · Rotary Bands

63. **`write_seconds_into_the_sequence`**（Act 6.3 · `prose`）
   - **视觉装置**：同一事件、同一采样时刻不动；先仅显示旋转针，再于对应帧组前插入 0 seconds 等文本时间戳。问题中的 two seconds 用上弧连到时间轴，不标成一个专用词表 ID。
   - **词锚与动作**：implicit → 只见位置；as text → 帧组前插时间字符串。
   - **双语锚点**：显式时间戳 · Explicit Timestamp | 帧组 · Frame Group

64. **`how_much_should_a_video_count`**（Act 6.4 · `prose`）
   - **视觉装置**：左侧两条长短不等的监督词元带固定，右侧相同单位贡献的总面积从 n 连续收向 √n；只作梁对加权的解释，不把不预测的视觉输入标成损失项。上下文外框不变。
   - **词锚与动作**：equal weight → 积分面积随项数增长；square root → 只改权重。
   - **双语锚点**：样本权重 · Example Weight | 平方根归一化 · Square-Root Weighting

65. **`enter_the_residual_stream`**（Act 6.5 · `reveal`）
   - **视觉装置**：左右排开扁平视觉层与语言层的残差轨；输入端已有主序列，另外三路选层特征各过自己的合并器，由侧通道加进前三层同位置。只动深度，不向横向序列多塞三组词元。
   - **词锚与动作**：three of those levels → 取出特征；first three → 加入对应早期语言层。
   - **双语锚点**：跨层注入 · DeepStack | 残差流 · Residual Stream

66. **`grow_the_window_in_stages`**（Act 6.6 · `number`）
   - **视觉装置**：固定 S0 至 S3 四行；右侧点亮每行独立的两把尺：窗口 8K/8K/32K/256K，预算 67B/约1T/约1T/100B。S0 只点合并器，后面三行各点全模型。
   - **词锚与动作**：only the merger → S0；whole model → S1–S3；middle two stages → 转读预算列。
   - **双语锚点**：窗口长度 · Sequence Length | 训练预算 · Token Budget

67. **`after_the_long_context_run`**（Act 6.7 · `prose`）
   - **视觉装置**：顺着原轨放过长推理、蒸馏和 RL 数据，停在原报告 Table 2 的 HallusionBench 行。固定同一标尺：Qwen3-VL-235B-A22B Thinking 66.7、Gemini 2.5 Pro Thinking 63.7*、GPT-5 High 65.7、Claude Opus 4.1 Thinking 60.4；* 保留原表转引标记。比较高亮停在本行，不补总榜。
   - **词锚与动作**：long reasoning traces → 有监督作答；A bold entry → 锁住当前行、只比较同行。
   - **双语锚点**：知识蒸馏 · Distillation | 分项比较 · Per-Task Comparison

68. **`who_selects_the_output_medium`**（Act 6.8 · `question`）
   - **视觉装置**：保留帧组、时间戳和三条残差注入线，把焦点只移到最终输出槽；视频轨和问句轨仍止于输入侧。停顿前不填输出介质，让观众顺箭头读。 口播期间不挂环；落音后保留末问字幕，#FFD43B 金色倒计时圆弧静默运行 180f / 3.0s（holdFrames: 180），走完才揭晓。
   - **词锚与动作**：long video go in → 输入可见；far end → 光标停在输出边界而不填答案。
   - **双语锚点**：视频输入 · Video Input | 输出端 · Output Channel

69. **`what_the_target_actually_is`**（Act 6.9 · `reveal`）
   - **视觉装置**：等金弧退尽，取模型输出的文字槽与有监督回答目标逐位对齐；视频在左侧保持静止作为条件。切到 RL 时撤去逐词目标层，不另接图像头。
   - **词锚与动作**：Text is the answer → 填入文字槽；target answer tokens → 逐词与监督轨配准。
   - **双语锚点**：目标词元 · Target Tokens | 视频条件 · Video Condition

70. **`loading_video_is_work`**（Act 6.10 · `prose`）
   - **视觉装置**：固定计算时间轴，上方视频加载条从串行等待移动到与前一批计算重叠；下方另设词元混合比例尺。加载更快不自动改变样本权重，两把尺轮流聚焦。
   - **词锚与动作**：run ahead → 加载轨与计算轨重叠；mixture weights → 切到另一个权重变量。
   - **双语锚点**：异步加载 · Async Loading | 混合权重 · Mixture Weight

71. **`align_to_a_reader_that_exists`**（Act 6.11 · `number`）
   - **视觉装置**：返回第 66 镜 S0 行，语言端与视觉端坐标保持不动，只让合并器内的方向改变；预算进度走至 67B 后停，画面不用准确率阈值代替停止条件。
   - **词锚与动作**：already a pretrained → 固定已学的语言端；sixty seven billion → 预算走完。
   - **双语锚点**：固定读者 · Frozen Reader | 对齐预算 · Alignment Budget

72. **`million_is_not_billion`**（Act 6.12 · `prose`）
   - **视觉装置**：保留同一大模型行，放大原表的两处单位 72.7B LLM、72.0M projector，读数分列不叠；恢复原尺度后，只留下视觉编码→语言模型→文本的既有路径，接下幕新分岔。
   - **词锚与动作**：billion parameters → 语言骨干；seventy two million → 投影层；data → 权重轨撤下。
   - **双语锚点**：语言骨干 · Language Backbone | 小投影层 · Small Projector


---

## Act 7 · 看懂和画出，需要留下什么 · A Vocabulary That Can Draw

看同一个条件下能生成哪些符号。以固定码点 eₖ 与移动输入 z 贯穿量化、查表和重建；后半幕固定概率参照线，分开画注意力尺度和输出得分尺度。

73. **`change_what_can_come_out`**（Act 7.1 · `prose`）
   - **视觉装置**：保持上一幕的输出轨；短暂呈现可选扩散支路后退去，在词元候选集中加进视觉码。画面左侧仍是同一语言模型接口，变化严格发生在能输出的符号种类上。
   - **词锚与动作**：diffusion head → 短暂显示另一路；discrete tokens → 视觉码进入同一词表。
   - **双语锚点**：离散图像码 · Image Codes | 混合输出 · Mixed Output

74. **`birds_between_the_words`**（Act 7.2 · `prose`）
   - **视觉装置**：固定回复中的阅读游标，自绘鸟形只在对应图像码段写完后解出；沿原序保留「文→图→文→图」，再把一段图像码移到提问前，表示方向可交换。
   - **词锚与动作**：show a bird → 解码第一段；another picture → 解码第二段；before a question → 交换读写位置。
   - **双语锚点**：交错回复 · Interleaved Reply | 图像词元 · Image Token

75. **`nearest_entry_in_the_codebook`**（Act 7.3 · `reveal`）
   - **视觉装置**：本镜单次切入浅米白纸卡 #F2F1EC（1px #C8C6BE 细框），右下角 20px 净署「van den Oord et al., 2017」。重排原文 Eq. 1 的最近码判定；左侧固定码向量，移动输入点，右侧 argmin 与最近连线同步换项。退净回黑，留下获选编号。
   - **词锚与动作**：prototype vectors → 固定码点；index → 高亮最近者，保留其编号。
   - **双语锚点**：码本 · Codebook | 最近邻 · Nearest Neighbor

76. **`learn_by_reconstructing`**（Act 7.4 · `prose`）
   - **视觉装置**：保持获选编号不变，从表中查回向量并解码；原图和重建图锁在同一坐标，用差值区域驱动重建误差。反向路径在 argmin 处断开，避免画成直接可微。
   - **词锚与动作**：look its vector up → 查码本；reconstruct → 对齐还原图；not differentiable → 标出离散决策处。
   - **双语锚点**：重建误差 · Reconstruction Error | 量化边界 · Quantization Boundary

77. **`how_many_codes_per_picture`**（Act 7.5 · `number`）
   - **视觉装置**：固定原图尺寸 512×512；内容位置排成 32×32 再展为 1,024 格，只抽亮一格指到 8,192 项码本中的一项。两把尺保持垂直，词表不缩成序列长度。
   - **词锚与动作**：one thousand and twenty four → 位置数；eight thousand one hundred and ninety two → 每位置可选项。
   - **双语锚点**：每图位置数 · Tokens per Image | 码本容量 · Codebook Size

78. **`ordinary_training_unusual_mixture`**（Act 7.6 · `number`）
   - **视觉装置**：同一预测游标穿过纯文、配对、交错三种序列；上沿训练进度在 80% 处转段，只把末段样本混合带等分两色。两条不同分母的比例尺始终分行。
   - **词锚与动作**：eighty percent → 划训练时间；half of the mixture → 只在末段划样本来源。
   - **双语锚点**：预训练阶段 · Training Phase | 混合比例 · Mixture Share

79. **`does_one_alphabet_mean_one_problem`**（Act 7.7 · `question`）
   - **视觉装置**：保持相同的下一个词元槽宽，左侧词尾与右侧相邻蓝色色样分别送来不同条件；模型与预测损失不变。不预画概率分布，等观众先判断两种不确定性。 口播期间不挂环；落音后保留末问字幕，#FFD43B 金色倒计时圆弧静默运行 180f / 3.0s（holdFrames: 180），走完才揭晓。
   - **词锚与动作**：familiar word → 上下文固定；shade of blue → 锁住图像条件，不揭晓哪种更难。
   - **双语锚点**：相同词表 · Shared Vocabulary | 预测难度 · Predictability

80. **`when_the_norms_start_to_grow`**（Act 7.8 · `reveal`）
   - **视觉装置**：两列概率分别展现集中与分散而不填伪造的小数；固定右侧 softmax 概率条，对左侧 logit 组同步加 c，原始分数整体抬升。使范数增长和概率不变可同时读到。
   - **词锚与动作**：lower entropy → 点亮较集中一端；common offset → 所有得分同移，概率不移。
   - **双语锚点**：预测熵 · Predictive Entropy | 得分漂移 · Logit Drift

81. **`two_places_to_control_scale`**（Act 7.9 · `prose`）
   - **视觉装置**：保持残差主轨，Q、K 两向量的长度先在注意力入口受控；到词表出口另画 log∑exp 的高度，z-loss 针对后者，不回接为同一个归一化操作。
   - **词锚与动作**：into attention → Q/K 向量；at the output → 切到输出对数归一化因子。
   - **双语锚点**：查询键归一化 · QK Norm | 输出正则 · Z-Loss

82. **`what_the_decoder_cannot_restore`**（Act 7.10 · `prose`）
   - **视觉装置**：固定小字样本的区别笔画，两片不同字形进入相同离散编号时只允许一份重建结果；放大消失的笔画。另一路连续生成端浮现，不展示课程未给的逐步去噪算法。
   - **词锚与动作**：same code → 两输入同码；cannot tell → 解码只剩一解；Diffusion → 新支路出现。
   - **双语锚点**：细字重建 · Fine Print | 生成路径 · Generation Path

83. **`different_jobs_need_different_details`**（Act 7.11 · `prose`）
   - **视觉装置**：同一幅图，识别端在确定物体后结束，描绘端在同一轮廓内还需决定纹理与色调。连续编码器、Transformer、扩散仅画为一条带问号的候选连接，不给闭源厂商挂结构图。
   - **词锚与动作**：public demonstrations → 保留黑箱；guess → 候选结构；drawing → 点亮细节端。
   - **双语锚点**：语义识别 · Recognition | 细节生成 · Generation

84. **`closing_end`**（Act 7.12 · `prose`）
   - **视觉装置**：固定同一事件与文字描述，拉开相邻重复视频帧，序列变长而事件不变；微推回「识别物体」与「读清一笔」两种分辨程度。尾音后定格 120f，scale 1.00→1.03 再收黑，不加总结页。
   - **词锚与动作**：repeat the same information → 加帧不加新事件；for yourself → 锁定最终对照。
   - **双语锚点**：信息密度 · Information Density | 表示取舍 · Representation
