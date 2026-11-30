# 资料来源与事实核对 · L01 首幕试点

## 一手视频原录
1. **Andrej Karpathy ·《Let's build the GPT Tokenizer》**（2024-02-20）
   - 视频：https://www.youtube.com/watch?v=zduSFxRajkE
   - 覆盖段落：`00:00:08–00:05:49`（分词引发的大模型怪毛病、token 作为大模型原子）、`00:15:51–00:22:37`（Unicode 码点约 15 万与变动问题、UTF-8 1–4 字节变长编码、256 裸字节序列过长与有限上下文/注意力瓶颈）、`00:23:57–00:26:55`（BPE 迭代合并最常见相邻对与 Wikipedia 11→9→7→5 示例）。
2. **Stanford CS336 · Lecture 1: Overview and Tokenization**（Percy Liang）
   - 官方课程视频：https://www.youtube.com/watch?v=SQ3fZ1sAqXI
   - 官方讲义参考：https://github.com/stanford-cs336/lectures（用于交叉核对字节级、词级、BPE 压缩与密集注意力随序列长度二次增长的表述）。

## 数值与算例核对
1. **Unicode 字符规模**：Unicode 15.1（Karpathy 原录 `[00:16:17–00:16:30]` 口述约 150,000 个字符；精确值为 149,813 个字符，表述为“大约十五万个”忠实原录且无误）。
2. **UTF-8 字节宽度**：每个 Unicode 码点在 UTF-8 下编码为 1 到 4 个字节，单字节取值范围 `0–255`（共 256 种可能）。
3. **Wikipedia / Karpathy BPE 手算序列校验**：
   - 初始序列：`aaabdaaabac`（长度 = **11**，词表 = `{a, b, c, d}`，词表大小 = **4**）。
   - 第 1 轮：合并最高频相邻对 `aa` → 新词元 `Z`，序列变为 `ZabdZabac`（长度 = **9**，词表大小 = **5**）。
   - 第 2 轮：合并最高频相邻对 `ab` → 新词元 `Y`，序列变为 `ZYdZYac`（长度 = **7**，词表大小 = **6**）。
   - 第 3 轮：合并最高频相邻对 `ZY` → 新词元 `X`，序列变为 `XdXac`（长度 = **5**，词表大小 = **7**）。
   - 结论与 Karpathy 原录 `[00:24:48–00:26:21]` 逐数一致。
