# 资料来源与事实核对 · L01 完整原课版（课程全景与分词）

## 一手主来源
1. **Stanford CS336 *Language Models from Scratch* (Spring 2026, 3rd Edition) · Lecture 1: Overview and Tokenization**（Percy Liang）
   - 官方课程视频：https://www.youtube.com/watch?v=JuoVZkPBiKk
   - 本地逐字实录：`local/transcripts/l01/cs336-l01-2026.en.txt`
   - 课程主页：https://cs336.stanford.edu/
2. **CS336 官方可执行讲义代码**
   - 本地源码：`local/transcripts/l01/lecture_01.py`（与 `lecture_01_2025.py` 同源核对）
   - 官方仓库：https://github.com/stanford-cs336/spring2025-lectures
   - Spring 2025 同期视频参考：https://www.youtube.com/watch?v=SQ3fZ1sAqXI
3. **Andrej Karpathy ·《Let's build the GPT Tokenizer》**（Percy Liang 于原课 `[01:05:15]` 显式推荐）
   - 视频：https://www.youtube.com/watch?v=zduSFxRajkE
   - 本地实录：`local/transcripts/l01/karpathy-tokenizer.en.txt`

## 课堂引用核心论文与工程参考
- Shannon (1950), *Prediction and Entropy of Printed English*
- Bengio et al. (2003), *A Neural Probabilistic Language Model*
- Sutskever et al. (2014), *Sequence to Sequence Learning with Neural Networks*; Bahdanau et al. (2015), *Attention*; Vaswani et al. (2017), *Attention Is All You Need*
- Shazeer (2020), *GLU Variants Improve Transformer*（SwiGLU，"divine benevolence" 原句）
- Hernandez & Brown (2020), *Measuring the Algorithmic Efficiency of Neural Networks*（arXiv:2005.04305，ImageNet 2012–2019 算法效率 `44x`）
- Kaplan et al. (2020), *Scaling Laws for Neural Language Models*; Hoffmann et al. (2022), *Training Compute-Optimal Large Language Models*（Chinchilla）
- Wei et al. (2022), *Emergent Abilities of Large Language Models*（arXiv:2206.07682）
- OpenAI (2023), *GPT-4 Technical Report*（明确不公开架构、硬件、算力与数据细节）
- Gage (1994), *A New Algorithm for Data Compression*（原始 BPE）; Sennrich et al. (2016), *Neural Machine Translation of Rare Words with Subword Units*; Radford et al. (2019), *GPT-2*
- Tokenizer-free 前沿研究：ByT5 (Xue et al., 2022)、MegaByte (Yu et al., 2023)、BLT (Pagnoni et al., 2024)、H-Net (Hwang et al., 2025)
- 开放生态：Llama 1/2/3 (Meta)、DeepSeek V2/V3/R1、Qwen 2.5、Kimi K2 (Muon 优化器)、OLMo / OLMo 2 (AI2)、Marin (Stanford CRFM)

---

## 全片公式、基准数字与算例逐项核对

### Part I · 课程全景与效率定律
1. **前沿训练规模与工业化**：
   - GPT-4 公开报道约 `1.8T` 参数、训练成本约 `100M` 美元（`lecture_01.py` L71–72、`cs336-l01-2026.en.txt` `[00:05:04]`）；今日前沿训练推算可达十亿美元量级（`[00:05:09]`）；xAI Colossus 集群扩展至 `200,000` 张 H100（`lecture_01.py` L73）。
2. **规模改变算力分布（More is different）**：
   - Roller (2022) FLOPs 占比：小规模模型 MLP 占总 FLOPs 约 `44%`，扩展至 `175B` 参数时 MLP 占比跃升至约 `80%`（`[00:06:06–00:06:20]`）。
3. **效率与苦涩的教训**：
   - 核心关系：`accuracy = efficiency × resources`（`[00:09:41]`、`lecture_01.py` L106）。
   - ImageNet（2012–2019）算法效率提升 `44x`（OpenAI 2020，`[00:10:35]`）。
   - 大规模下哪怕 `5%` 的效率提升即意味数百万美元级别的节省（`[00:10:17]`）。
4. **系统与硬件基准**：
   - 训练算力近似公式：`6 × N × D` FLOPs（`N` 为参数量，`D` 为训练词元数，如 `7B` 模型训 `1T` tokens，`[00:36:44]`）。
   - NVIDIA B200 单卡规格：`2.25` petaFLOPS（BF16）、`8 TB/s` HBM 显存带宽（`[00:37:25–00:37:33]`）。
   - DGX B200 节点：`8` 张 GPU 通过 NVLink 互联，跨节点通过 InfiniBand 或 Ethernet（`[00:38:11–00:38:26]`）。
5. **缩放定律基准**：
   - 目标前沿算力预算量级：`10^25` FLOPs（数千万美元级，`[00:45:32]`）。
   - 经典小规模拟合区间：`6e18` 至 `3e21` FLOPs（`[00:49:49–00:49:55]`）。
   - Chinchilla 算力最优经验法则：`D* ≈ 20 N*`（如 `70B` 参数模型对应约 `1.4T` tokens，`[00:50:40–00:50:48]`）。
   - Marin 项目预注册缩放定律预测外推至 `1e22` FLOPs（`[00:51:26]`）。

### Part II · 分词四方案对比与 BPE 实测核验
6. **压缩比定义与 GPT-5 实测**：
   - `compression_ratio = num_bytes / num_tokens`（`lecture_01.py` L565–569）。
   - 样例字符串 `"Hello, 🌍! 你好!"` 占 `20` 个 UTF-8 字节（`13` 个 Unicode 字符）；原课 `[01:07:32]` 实测 GPT-5 分词器输出 `8` 个 tokens，压缩比 `20 / 8 = 2.5` 字节/词元；现代多语言词表规模通常为 `100K–200K`（`[01:08:15]`）。
7. **字符级（CharacterTokenizer）**：
   - `ord("a") == 97`，`ord("🌍") == 127757`（`lecture_01.py` L615–616）。
   - Unicode 15.1 约 `150,000` 个字符（精确 `149,813`）；对 `"Hello, 🌍! 你好!"` 为 `13` tokens，压缩比 `20 / 13 ≈ 1.54`。
8. **字节级（ByteTokenizer）**：
   - UTF-8 每字符占 `1–4` 字节：`"a"` 占 `1` 字节，`"你好"` 每字占 `3` 字节，`"🌍"` 占 `4` 字节（`\xf0\x9f\x8c\x8d`）。
   - 固定词表大小 `256`（`0–255`），压缩比恒为 `1.0`（`20 / 20`）。
9. **词级（WordTokenizer）**：
   - 样例 `"I'll say supercalifragilisticexpialidocious!"` 占 `44` 字节；使用 `GPT2_TOKENIZER_REGEX` 切得 `5` 段（`["I", "'ll", " say", " supercalifragilisticexpialidocious", "!"]`），压缩比 `44 / 5 = 8.8`，但词表无界且测试期未见词坍缩为 `<UNK>` 破坏困惑度。
10. **BPE 手算双算例**：
    - 字母表算例（Karpathy `[00:24:01]`）：`aaabdaaabac`（11，词表 4）→ `Z=aa`（9，词表 5）→ `Y=ab`（7，词表 6）→ `X=ZY`（5，词表 7）。
    - CS336 字节算例（`lecture_01.py` L704–744 & `[01:13:20–01:15:58]`）：`"the cat in the hat"`（`18` 字节，词表 `0–255`）→ `(116, 104)` 合并为 `256` (`th`，长 `16`) → `(256, 101)` 合并为 `257` (`the`，长 `14`) → `(257, 32)` 合并为 `258` (`the `，长 `12`)，压缩比 `18 / 12 = 1.5`。新句子 `"the quick brown fox"`（`19` 字节）编码为 `16` 个 tokens（首词 `"the "` 合并为 `258`）并可无损解码。
11. **UTF-8 非法字节与替换解码**：
    - `bytes([97]).decode("utf-8") == "a"`；单字节 `128`（`0x80`，二进制 `10000000`）属于 UTF-8 续字节，严格解码抛 `UnicodeDecodeError`；`errors="replace"` 输出 `U+FFFD`（``）。
12. **GPT-2 词表与真实切分实测**：
    - `50,257 = 256`（原始字节）`+ 50,000`（BPE 合并）`+ 1`（`<|endoftext|>`，编号 `50256`）。
    - `Tokenization` → `[30642, 1634]`；`strawberry` → `[301, 1831, 8396]`；`127 + 677 = 804` → `[16799, 1343, 718, 3324, 796, 807, 3023]`；`Thank you`（`2` tokens）vs `谢谢`（`6` tokens）。
    - `ice cream shop` → `[501, 8566, 6128]`；末尾孤立空格拆成 `[501, 8566, 220]` + `[24643]`。
    - 同段结构化数据：JSON `116` tokens vs YAML `99` tokens（Karpathy `[02:09:41]`）。
