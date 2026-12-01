# 资料来源与事实核对 · L01 全片

## 一手视频原录
1. **Andrej Karpathy ·《Let's build the GPT Tokenizer》**（2024-02-20）
   - 视频：https://www.youtube.com/watch?v=zduSFxRajkE
   - 全片覆盖时间戳：`00:00:08–00:05:49`（开场与 token 原子）、`00:15:51–00:26:55`（Unicode / UTF-8 / BPE 与 11→5 手算）、`00:44:28–00:52:35`（最小编号优先编码、UTF-8 字节解码与 `128 / 0x80` 非法起始字节）、`01:03:03–01:22:10`（GPT-2 正则预切分、`50,257` 与 `<|endoftext|>` 特殊词元）、`01:45:48–01:48:10`（词表规模权衡与微创扩容）、`01:58:49–02:10:11`（尾随空格分布外、`SolidGoldMagikarp` 幽灵词元、JSON 116 vs YAML 99 token 密度）。
2. **Stanford CS336 · Lecture 1: Overview and Tokenization**（Percy Liang）
   - 官方课程视频：https://www.youtube.com/watch?v=SQ3fZ1sAqXI
   - 官方讲义与代码参考：https://github.com/stanford-cs336/lectures（交叉核对字节级/词级/BPE、密集注意力二次复杂度）。

## 关键数字与算例逐项核对
1. **Unicode 字符规模**：Unicode 15.1 约 150,000 字符（精确 149,813），UTF-8 每字符占 1–4 字节，单字节 `0–255`（256 种取值）。
2. **BPE 11→5 序列**：`aaabdaaabac`（11，词表 4）→ `Z=aa` 得 `ZabdZabac`（9，词表 5）→ `Y=ab` 得 `ZYdZYac`（7，词表 6）→ `X=ZY` 得 `XdXac`（5，词表 7）。
3. **非法 UTF-8 起始字节**：`bytes([97]).decode("utf-8") == "a"`；`bytes([128])` 即 `0x80`（二进制 `10000000`）在 UTF-8 中属于续字节（continuation byte），不能作首字节，Python 严格解码抛出 `UnicodeDecodeError`，`errors="replace"` 返回 `U+FFFD`（``）。
4. **GPT-2 词表构成**：`256`（单字节） + `50,000`（BPE 合并） + `1`（`<|endoftext|>`，编号 `50256`） = `50,257`。
5. **GPT-2 真实切分实测**（已由 PR #3 `lectures/l01/sources.md` 核验）：
   - `Tokenization` → `[30642, 1634]`
   - `strawberry` → `[301, 1831, 8396]`
   - `127 + 677 = 804` → `[16799, 1343, 718, 3324, 796, 807, 3023]`
   - `Thank you` → `[10449, 345]`（2 tokens）；`谢谢` → `[164, 108, 95, 164, 108, 95]`（6 tokens）
   - `ice cream shop` → `[501, 8566, 6128]`；分开编码 `ice cream ` + `shop` → `[501, 8566, 220]` + `[24643]`
6. **结构化格式 token 密度**：Karpathy 原录 `[02:09:41]` 实测同一段配置 JSON 占 `116` tokens、YAML 占 `99` tokens。
