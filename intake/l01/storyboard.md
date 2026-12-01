# 分镜 · L01 完整原课版（课程全景与分词：把字拼成词元）

遵循 [视觉宪法 v2](../../production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v2.md) 与 `pipeline/check_palette.py`（唯一纯黑底色 `#000000` + 严格 16+1 合法 3B1B 色板 `PALETTE`；无字几何数据采用高不透明度实心填色，载字容器采用通透琉璃填色 `0.30–0.42` + `2px` 描边 + 纯白字 `#FFFFFF`；严禁 PPT 圆角卡片、3D 立方体、汉字 `Write` 与超字数屏幕说明）。所有画面双语锚点采用「中文 + English」极简结构标签；Part II 完整保留既有 `lectures/l01/` 的 23 个意群 ID 以便直接复用原 Remotion 场景。

---

## Act 1 · 工业化大模型时代，为何仍要从零造模型（意群 1–7）

1. **`course_cold_open`**（冷开场）
   - **视觉装置**：三层纵向抽象栈从下向上依次点亮：`自写训练 Train from Scratch (2016)`（青 `#19B5FE`）→ `下载微调 Fine-tune BERT (2018)`（蓝 `#29ABCA`）→ `提示词调用 Prompting / Coding Agents (2026)`（金 `#FFD43B`）。顶层提示框突然出现一道珊瑚红 `#E84C5C` 裂纹（标注 `抽象渗漏 Leaky Abstraction`），整座栈随即向下掀开露出底层矩阵与梯度通道。
   - **双语锚点**：`从零构建 From Scratch`、`抽象渗漏 Leaky Abstraction`。

2. **`industrialization_scale`**
   - **视觉装置**：对数刻度算力与成本阶梯柱（A 类高饱和实心填色 + `1px #FFFFFF` 边）：`GPT-4 · 1.8T / $100M`（青 `#19B5FE`）→ `Frontier 2026 · ~$1B`（金 `#FFD43B`），右侧阵列展开微缩 GPU 网格标出 `200,000 H100s`（翠绿 `#2EC492`）。右上角首次切入 Layer 2 浅米白 `#F2F1EC` 真实文献切面，截取 GPT-4 技术报告声明句（`no further details...`），右下角 `18px` 宋体标 `OpenAI, 2023`。
   - **双语锚点**：`工业化规模 Industrialization`、`闭源黑箱 Closed Frontier`。

3. **`more_is_different`**
   - **视觉装置**：双区并列对比装置。左侧为堆叠 FLOPs 比例柱（A 类实心）：小模型 `MLP 44%`（翠绿 `#2EC492`）vs `Attention`（亮青 `#58C4DD`），推镜过渡到 `175B` 时 `MLP` 骤升至 `80%`。右侧同步绘制规模-能力涌现曲线（轴线 `#666666`，曲线金 `#FFD43B`），低算力区贴近零线，跨过临界阈值后垂直抬头。
   - **双语锚点**：`小模型 Small (<1B)`、`175B`、`涌现阈值 Emergence`。

4. **`what_transfers_q`**（核心提问 + 1.5s 呼吸停顿 + 5s 全局 OP）
   - **视觉装置**：左侧微缩教学集群 `<1B`（亮青 `#58C4DD`）与右侧前沿集群 `100B+`（金 `#FFD43B`）之间拉出一条虚线跨桥，中央悬浮亮金色问号，桥面逐一闪烁未知刻度。问句尾音后静默 1.5s，平滑接 5 秒总片头 OP（OP 后直入下一镜头，不播冗余章卡）。
   - **双语锚点**：`可迁移知识 What Transfers?`。

5. **`mechanics_mindset_intuitions`**
   - **视觉装置**：跨桥展开为三条平行轨道：上轨 `机理 Mechanics`（翠绿 `#2EC492`，实线直通右侧，旁注 `Transformer / Parallelism`）、中轨 `思维 Mindset`（青 `#19B5FE`，实线直通右侧，旁注 `Profile / Scale`）、下轨 `直觉 Intuitions`（紫 `#B87BFF`，后半段转为虚线衰减）。底部短暂浮现 SwiGLU 原文引句 `...divine benevolence`（右下角 `Shazeer, 2020`）。
   - **双语锚点**：`机理 Mechanics`、`工程思维 Mindset`、`经验直觉 Intuitions`。

6. **`bitter_lesson_efficiency`**
   - **视觉装置**：顶部锐利等式 `Accuracy = Efficiency × Resources`（`Efficiency` 金 `#FFD43B`，`Resources` 青 `#19B5FE`）。下方动态矩形面积装置：横轴 `硬件算力 Hardware` 与纵轴 `算法效率 Algorithms`（标注 `ImageNet 2012–2019: 44×`）相乘扩张总面积，右侧高亮一条 `5%` 切片换算为百万美元级别节省，珊瑚红叉划去误解标签 `Scale Only`。
   - **双语锚点**：`算法效率 44× Algorithmic Gain`、`固定预算 Fixed Budget`。

7. **`open_ecosystem_history`**
   - **视觉装置**：横向编年时间轴（轴线 `#666666`）：`1950 Shannon` → `2003 Bengio` → `2017 Transformer` → `2020 GPT-3 (175B)` → `2022 Chinchilla (70B)`，末端分叉为三条生态轨：`闭源 API Closed`（橙 `#F25C3B`）、`开源权重 Open Weights: Llama / DeepSeek / Qwen`（青 `#19B5FE`）、`全链路开放 Open Source: OLMo / Marin`（翠绿 `#2EC492`，展开 `Weights + Code + Data` 三个小块）。底部基座稳稳锚定 `GPUs · Gradients · Transformer`。
   - **双语锚点**：`开源权重 Open Weights`、`全开放 Open Source`。

---

## Act 2 · CS336 五大支柱与「效率」主线（意群 8–13）

*（4 秒 Act 2 章卡：`五大支柱与效率主线 · Five Pillars & Efficiency`）*

8. **`pillar_basics`**
   - **视觉装置**：五座并排锐利垂直立柱构成 CS336 总架构图（无圆角），首柱 `基础 Basics` 亮起 `100%` 饱和青 `#19B5FE`（其余四柱压暗至 `0.18`）。柱内自下而上展开四块扁平结构模块：`BPE` → `Transformer (SwiGLU / RoPE / RMSNorm / GQA / MoE / Mamba)` → `Optimizer (AdamW / Muon)` → 右侧三角形平衡仪标出 `表达力 Expressivity` / `稳定性 Stability` / `效率 Efficiency` 与中间金区 `Goldilocks`。
   - **双语锚点**：`基础 Basics`、`混合专家 MoE`、`训练稳定 Stability`。

9. **`pillar_systems`**
   - **视觉装置**：焦点移至第二柱 `系统 Systems`（翠绿 `#2EC492`）。上方标出 `FLOPs ≈ 6 × N × D`；中央构建 B200 内存-计算传输装置：左侧 `HBM 8 TB/s`（蓝 `#29ABCA`）与右侧 `Tensor Cores 2.25 PFLOPS`（金 `#FFD43B`）之间对比「两次读写」与「算子融合 Fusion 一次读写」脉冲。右下迷你分镜展示 `8× GPU NVLink` 切片并行与 `Prefill (Compute)` vs `Decode (Memory)` 对比条。
   - **双语锚点**：`算力账本 6ND`、`算子融合 Fusion`、`预填充 Prefill / 解码 Decode`。

10. **`pillar_scaling_laws`**
    - **视觉装置**：焦点移至第三柱 `缩放定律 Scaling Laws`（金 `#FFD43B`）。展开经典双对数 IsoFLOP 曲线图：左半区 `6e18 → 3e21 FLOPs` 实心数据点拟合出直线包络，向右虚线外推至 `1e22 (Marin)` 与 `1e25 FLOPs`；下方锁定公式 `D* ≈ 20 N*`（例 `70B → 1.4T tokens`），并亮出小模型为推理而过训的向右偏移箭头。
    - **双语锚点**：`缩放配方 Scaling Recipe`、`超参迁移 HP Transfer`、`20× 比例`。

11. **`pillar_data`**
    - **视觉装置**：焦点移至第四柱 `数据 Data`（紫 `#B87BFF`）。左侧铺开 5 行真实微缩数据管线样本（原始 Common Crawl HTML 杂讯行 → 提取正文 → 分类器打分过滤 → MinHash 去重剔除重复行 → 合成改写），仅高亮当前处理行，其余压暗至 `0.18`。上方标出评测双轨：`内部困惑度 Perplexity` vs `外部基准 Benchmarks`。
    - **双语锚点**：`数据管线 Data Pipeline`、`去重 MinHash`、`三阶段 Pre / Mid / Post`。

12. **`pillar_alignment`**
    - **视觉装置**：焦点移至第五柱 `对齐 Alignment`（品红 `#DF5296`）。左侧 `基座模型 Base Model`（全监督 Next-Token）经 `SFT` 过渡到右侧弱监督闭环：模型同时生成回复 `A / B` → 经 `Verifier / Judge` 评分 → 通过 `PPO / DPO / GRPO` 回传梯度；下方同步显示 `Inference Rollout` 与 `Training Server` 之间的异步吞吐队列。
    - **双语锚点**：`弱监督 Weak Supervision`、`验证器 Verifier`、`策略同步 On-Policy`。

13. **`efficiency_unifying_lens`**
    - **视觉装置**：镜头拉远，五根立柱全部以 `100%` 饱和度亮起，顶部由一道亮金色横梁 `效率 Efficiency` 串联；画面向右推镜聚焦回第一柱底部的金色入口——一条长长的原始字节流在通过 `Tokenizer` 门控后被自适应压短：高频段合为宽块，稀有段保留细颗粒，自然衔接 Part II。
    - **双语锚点**：`效率主线 Efficiency Lens`、`自适应计算 Adaptive Compute`。

---

## Act 3 · 分词问题：四种方案逐一拆解（意群 14–20）

*（4 秒 Act 3 章卡：`分词问题与四种方案 · The Tokenization Problem`）*

14. **`cold_open`** *（保留既有 ID，直接复用 `lectures/l01/` 冷开场工作台）*
    - **视觉装置**：顶部字符标尺 + 金色切刀依次滑过 `Tokenization`、`strawberry`、`127 + 677 = 804`、`Thank you / 谢谢`、`ice cream␣shop`，四色线索汇聚入 Tokenizer 门控。
    - **双语锚点**：`分词 Tokenization`、`怪象溯源 Root Cause`。

15. **`token_atom`** *（保留既有 ID，复用 `token-atom.ts`）*
    - **视觉装置**：原文 → `Tokenizer (encode / decode)` 双向往返校验 `decode(encode(s)) == s` → 整数序列 `[301, 1831, 8396]` → 真实 GPT-2 嵌入表 `W[ids, :8]` 行查表亮起。
    - **双语锚点**：`编解码往返 Round-Trip`、`词元原子 Token Atom`。

16. **`compression_ratio_metric`** *（新增 CS336 核心度量）*
    - **视觉装置**：中央锁定 CS336 标志样例 `"Hello, 🌍! 你好!"`：上方展开 `20 bytes` UTF-8 字节条（青 `#19B5FE`），下方压缩为 GPT-5 的 `8 tokens` 琉璃词元块（金 `#FFD43B`），右侧实时算出 `Compression Ratio = 20 / 8 = 2.5 bytes/token`。角落微缩示例并列展示 `"hello"` vs `" hello"` 两个毫无关联的 ID，以及数字被切成数位小段。
    - **双语锚点**：`压缩比 Compression Ratio`、`2.5 B/tok`、`词表 100K–200K`。

17. **`unicode_limit`** *（保留既有 ID，复用并增强 `character-desk.ts`）*
    - **视觉装置**：方案一 `字符级 CharacterTokenizer`：演示 `ord("a") = 97`、`ord("🌍") = 127757`；`"Hello, 🌍! 你好!"` 占 `13` 词元（压缩比仅 `1.54`）。下方拉出 `0 .. 150,000` Unicode 码点长标尺，右端虚线向外延展跳动，绝大部分刻度呈暗态长尾稀有字符。
    - **双语锚点**：`字符级 Character`、`~150K 码点`、`压缩比 1.54`。

18. **`utf8_tradeoff`** *（保留既有 ID，复用并增强 `utf-gate.ts` / `character-desk.ts`）*
    - **视觉装置**：方案二 `字节级 ByteTokenizer`：上方展示 UTF-8 1–4 字节变长展开（`a` 1B、`你好` 3B×2、`🌍` 4B 共 `20` 字节），下方 `0–255` 固定 `256` 槽词表极小且零遗漏，但压缩比死锁在 `1.0`；右侧 `N × N` 二次注意力网格随序列拉长剧烈膨胀成珊瑚红 `#E84C5C`。
    - **双语锚点**：`字节级 Byte (UTF-8)`、`词表 256`、`压缩比 1.0`。

19. **`word_tokenizer_oov`** *（新增 CS336 词级对比）*
    - **视觉装置**：方案三 `词级 WordTokenizer`：样例 `"I'll say supercalifragilisticexpialidocious!"`（`44` 字节）经正则切成 `5` 段，压缩比飙至 `8.8`（翠绿 `#2EC492`）。但右侧词表柱向上无限冲出画面顶端标注 `词表无界 Unbounded`；测试期新词撞上词表墙后被强制压成珊瑚红 `<UNK>` 块，旁侧困惑度仪表直接跳警。
    - **双语锚点**：`词级 Word`、`压缩比 8.8`、`未见词 <UNK>`。

20. **`core_question`** *（保留既有 ID，复用 `balance.ts`，核心提问 + 1.5s 呼吸停顿）*
    - **视觉装置**：三方案计分矩阵收缩为中央天平：左盘 `词表大小 Vocab V (256 → V)`，右盘 `序列长度 Length L`（与压缩比反比），下方亮出金色核心问号（尾音留 1.5s 呼吸停顿）。
    - **双语锚点**：`固定底座 256 Bytes`、`可控词表 Vocab V`、`零 <UNK>`。

---

## Act 4 · BPE 算法、手算追踪与编解码细节（意群 21–28）

*（4 秒 Act 4 章卡：`字节对编码 BPE · Byte Pair Encoding`）*

21. **`bpe_idea`** *（保留既有 ID，复用 `merge-bench.ts`）*
    - **视觉装置**：顶部轻量时间徽标 `Gage 1994 → Sennrich 2016 → GPT-2`（白/灰字无框）；中央扫描框沿离散单元序列滑动，下方实时计次柱状条，最高频相邻对亮起金色 `#FFD43B`，铸造新词元写入右侧词表并回填序列。
    - **双语锚点**：`字节对编码 BPE`、`最高频合并 Most Frequent Pair`。

22. **`bpe_trace`** *（保留既有 ID，复用 `merge-bench.ts`）*
    - **视觉装置**：顶部不动参照尺固定原始 `11` 格 `a a a b d a a a b a c`（词表 `4`），中间三轮实时压缩：`Z = aa`（`11→9`，词表 `4→5`）、`Y = ab`（`9→7`，词表 `5→6`）、`X = ZY`（`7→5`，词表 `6→7`）。
    - **双语锚点**：`长度 11 → 5`、`词表 4 → 7`。

23. **`bpe_to_bytes`** *（保留既有 ID，复用 `byte-dictionary.ts` 并融入 CS336 原课算例）*
    - **视觉装置**：右侧词表从 `0–255` 字节底座向上生长出 `256`、`257`、`258`。左侧运行 Percy 原课算例 `"the cat in the hat"`（`18` 字节）：`(116,104) → 256 (th)`（`18→16`）→ `(256,101) → 257 (the)`（`16→14`）→ `(257,32) → 258 (the␣)`（`14→12`，压缩比 `1.5`）；底部顺滑演示新句 `"the quick brown fox"`（`19→16`）无损往返。
    - **双语锚点**：`256: th`、`257: the`、`258: the␣`、`压缩比 1.5`。

24. **`encode_order_q`** *（保留既有 ID，复用 `encoding.ts`，核心提问 + 1.5s 呼吸停顿）*
    - **视觉装置**：左侧待编码序列同时亮出两处合法相邻对，右侧展开自上而下排好的合并表 `Merge Table`，中央亮出金色悬念问号（尾音留 1.5s 思考停顿）。
    - **双语锚点**：`合并顺序 Merge Order?`、`合并表 Merge Table`。

25. **`encode_min_rank`** *（保留既有 ID，复用 `encoding.ts`）*
    - **视觉装置**：右侧合并表从顶向下扫描，优先点亮编号最小的条目（如 `256`），拉出上方净空依赖弧线指向后续依赖 `256` 的 `257`，演示按最小秩逐轮归约直至无可合并对。
    - **双语锚点**：`最小秩优先 Lowest Rank First`、`层级依赖 Dependency`。

26. **`decode_bytes`** *（保留既有 ID，复用 `utf-gate.ts`）*
    - **视觉装置**：整数序列 `[...]` 逐个反查词表字节切片，首尾拼接成连续十六进制字节流，最后通过 `UTF-8 Decode` 门控平滑还原为原字符串。
    - **双语锚点**：`查表拼接 Lookup & Concat`、`UTF-8 解码`。

27. **`invalid_utf8`** *（保留既有 ID，复用 `utf-gate.ts`）*
    - **视觉装置**：上下两条并行测试通道：上路 `97 (0x61)` 二进制 `01100001` 绿灯通过输出 `a`；下路孤立 `128 (0x80)` 二进制 `10000000` 撞上 UTF-8 首字节模板（`0xxxxxxx / 110xxxxx / 1110xxxx`），珊瑚红 `#E84C5C` 触发 `UnicodeDecodeError`。
    - **双语锚点**：`0x61 → a`、`0x80 = 10000000`、`续字节 Continuation Byte`。

28. **`errors_replace`** *（保留既有 ID，复用 `utf-gate.ts`）*
    - **视觉装置**：下路切换 `errors="replace"` 开关，非法字节 `0x80` 安全转化为亮金色 `U+FFFD` 菱形问号 ``，整条推理输出流恢复翠绿 `#2EC492` 通行。
    - **双语锚点**：`替换模式 errors="replace"`、`U+FFFD ()`。

---

## Act 5 · 工业级分词器：正则预切分、速度优化、特殊词元与词表权衡（意群 29–34）

*（4 秒 Act 5 章卡：`工业级分词器工程 · Production Tokenizers`）*

29. **`regex_why`** *（保留既有 ID，复用 `precut.ts`）*
    - **视觉装置**：展示无预切分时 `dog.`、`dog!`、`dog?` 被错误焊成三个独立词元槽，亮橙 `#F25C3B` 警示词表空间白白浪费。
    - **双语锚点**：`标点粘连 Punctuation Fusion`、`词表冗余`。

30. **`regex_split`** *（保留既有 ID，复用 `precut.ts`）*
    - **视觉装置**：`GPT2_TOKENIZER_REGEX` 金色切刀将句子切入 `[letters | numbers | punct | space]` 独立隔间，虚线墙标明合并不得跨界；放大高亮 `␣world` / `␣you` 的前导空格附着机制。
    - **双语锚点**：`正则预切分 Pre-Tokenization`、`前导空格 Leading Space`。

31. **`bpe_engineering_speed`** *（新增 CS336 Assignment 1 工程性能要点）*
    - **视觉装置**：上下双轨耗时条（A 类实心）：上轨 `朴素循环 O(N × |Merges|)` 逐条扫过 `50,000` 条合并表（珊瑚红长条缓缓推进）；下轨 `活跃对索引 + 块并行 + Rust / C (tiktoken)` 瞬间完成（翠绿极短条），呈现 CS336 作业一的性能工程跃迁。
    - **双语锚点**：`50K 合并扫描`、`活跃对索引 Pair Index`、`并行与 Rust/C`。

32. **`special_tokens`** *（保留既有 ID，复用 `special.ts`）*
    - **视觉装置**：GPT-2 词表堆叠条精确拆解：`256`（Raw Bytes）+ `50,000`（BPE Merges）+ `1`（`50256: <|endoftext|>`）= `50,257`；演示 `<|endoftext|>` 绕过 BPE 主轨直接命中 `50256` 分隔两篇文档。
    - **双语锚点**：`GPT-2 词表 50,257`、`特殊词元 Special Token`。

33. **`vocab_tradeoff`** *（保留既有 ID，复用 `vocabulary.ts`）*
    - **视觉装置**：三联联动仪表：拖动词表滑块 `V`（`32K → 50K → 100K → 200K`），左侧序列长度条缩短（注意力视野扩展），中间嵌入矩阵 `V × D` 与输出投影层同步增高，右侧长尾词元频次柱变浅显示训练样本稀疏。
    - **双语锚点**：`词表权衡 Vocab Size V`、`嵌入开销 V × D`、`长尾稀疏 Sparsity`。

34. **`vocab_surgery`** *（保留既有 ID，复用 `vocabulary.ts`）*
    - **视觉装置**：既有嵌入矩阵与输出线性层底部虚线新增数行新槽位（如 `<|im_start|>`、工具标记），旧权重加锁压暗，新增行亮起微调梯度脉冲，呈现「微创模型扩容」。
    - **双语锚点**：`模型微创扩容 Model Surgery`、`新增角色词元`。

---

## Act 6 · 分词怪象破案、无分词地平线与收束（意群 35–40）

*（4 秒 Act 6 章卡：`怪象破案与无分词地平线 · Pathologies & Byte-Level Horizons`）*

35. **`revisit_loop`** *（保留既有 ID，复用 `return-bench.ts`）*
    - **视觉装置**：呼应开场四件套微缩工作台：左侧人类字符标尺与右侧模型词块视窗并列——`strawberry` 仅见 3 块、`127 + 677 = 804` 数位错切、`Thank you`（`2` 块）vs `谢谢`（`6` 块），一目了然。
    - **双语锚点**：`词块视窗 Chunk View`、`多语言膨胀 Fertility`。

36. **`trailing_space_bug`** *（保留既有 ID，复用 `return-bench.ts`）*
    - **视觉装置**：拆解 `ice cream␣shop`：上路训练分布 `501 | 8566 | 6128` 落入高频绿区；下路尾随孤立空格 `501 | 8566 | 220 | 24643` 跌出分布曲线亮起珊瑚红警告。
    - **双语锚点**：`6128: ␣shop`、`220: ␣`、`分布外偏移 Out-of-Distribution`。

37. **`glitch_token_mystery`** *（保留既有 ID，复用 `glitch.ts`）*
    - **视觉装置**：高维嵌入投影散点图，外围高亮一簇孤立异常点（标出 `SolidGoldMagikarp`），输入复述提示后右侧模型输出激起珊瑚红乱码涟漪。
    - **双语锚点**：`幽灵词元 Glitch Tokens`、`嵌入离群点 Outlier`。

38. **`glitch_token_cause`** *（保留既有 ID，复用 `glitch.ts`）*
    - **视觉装置**：双语料漏斗对比：上方「分词器语料 Tokenizer Corpus」高频流过 `SolidGoldMagikarp` 铸出专属行号；下方「大模型预训练语料 Pretraining Corpus」流量为 `0` → 嵌入表对应行停留在随机噪点初值（标注 `从未更新 Never Updated`），推理点名即向网络注入未初始化噪点。
    - **双语锚点**：`语料错配 Corpus Mismatch`、`未初始化内存 Uninitialized Row`。

39. **`tokenizer_free_horizon`** *（新增 CS336 原课前沿收束）*
    - **视觉装置**：三条原始信号轨并行进入画面：`文本 Text`、`视频帧 Video`、`DNA 序列`；左侧标出前沿无分词探索 `ByT5 · MegaByte · BLT · H-Net`（亮青 `#58C4DD`）。信号穿过一道半透明自适应汇聚透镜，自动在低熵区拉宽、高熵区收窄，揭示任何未来方案都必须满足的两条铁律：`序列抽象 Abstraction` + `自适应计算 Adaptive Compute`。
    - **双语锚点**：`无分词探索 Tokenizer-Free`、`序列抽象 Abstraction`、`自适应计算 Adaptive Compute`。

40. **`closing_end`** *（保留既有 ID，复用并升级 `closing.ts`；尾音后 1.5s 沉静定格接 END）*
    - **视觉装置**：左半区同段配置 `JSON (116 tokens)` vs `YAML (99 tokens)` 并列标尺收束，随后透镜拉远，金色 Tokenizer 门控嵌入 CS336 `Efficiency = Hardware × Algorithms × Data` 架构底座首格，右侧隐约亮起下一讲入口 `Next: Resource Accounting & FLOPs`。全片最后一句旁白落音后保持画面沉静微推 `1.5s`（配乐留足自然余韵）再优雅收黑接 END。
    - **双语锚点**：`JSON 116 vs YAML 99`、`效率 = 硬件 × 算法 × 数据`、`下节：算力账本 Resource Accounting`。
