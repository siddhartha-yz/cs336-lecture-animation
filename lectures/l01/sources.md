# 切口与行号从哪来

[锁稿来源](../../intake/l01/sources.md)中的 [Karpathy 原课](https://www.youtube.com/watch?v=zduSFxRajkE)在 03:27–03:52 以 token 为模型的计量单位，04:49–05:29 提出四类怪现象，06:16 起演示 GPT-2 分词，07:24–07:57 演示 `127 + 677 = 804`。尾随空格的警告出自 1:58:49 起的 **completion 界面**，不是 tokenizer 拒绝合法字符串。英文送读和中文字幕见[锁定台词](../../intake/l01/narration.json)，镜头次序见[全片分镜](../../intake/l01/storyboard.md)。

## 复算屏上的切口

样片固定用区分大小写的 **GPT-2 byte-level BPE**（[原始编码器](https://github.com/openai/gpt-2/blob/master/src/encoder.py)，[OpenAI tiktoken 的 GPT-2 定义](https://github.com/openai/tiktoken/blob/main/tiktoken_ext/openai_public.py)）。表内 `␣` 仅让一个普通 ASCII 空格可见。ID 是实际词表行号；词元宽度按字符跨度画，只有中英文对照改用**每个 token 一格**。

| 原始输入 | 词块或字节（按序） | ID（按序） |
| --- | --- | --- |
| `Tokenization` | `Token · ization` | 30642, 1634 |
| `strawberry` | `st · raw · berry` | 301, 1831, 8396 |
| `127 + 677 = 804` | `127 · ␣+ · ␣6 · 77 · ␣= · ␣8 · 04` | 16799, 1343, 718, 3324, 796, 807, 3023 |
| `Thank you` | `Thank · ␣you` | 10449, 345 |
| `谢谢` | `e8 · b0 · a2 · e8 · b0 · a2`（十六进制字节） | 164, 108, 95, 164, 108, 95 |
| `ice cream shop` | `ice · ␣cream · ␣shop` | 501, 8566, 6128 |
| `ice cream␣` 与 `shop` 分开编码 | `ice · ␣cream · ␣` 与 `shop` | 501, 8566, 220 与 24643 |

用同一句道谢 `Thank you / 谢谢` 作中英对照。每个“谢”恰好重复同一组三个 ID。单个中文 token 未必是完整的 UTF-8 字符，所以画面给出整数，不把局部字节错误解码成替换符。空格镜中，整串编码的 `␣shop` 与固定提示末尾的独立空格走两条不同的路径。

```python
import tiktoken
enc = tiktoken.get_encoding("gpt2")
for s in ["Tokenization", "strawberry", "127 + 677 = 804", "Thank you", "谢谢",
          "ice cream shop", "ice cream ", "shop"]:
    ids = enc.encode(s)
    print(repr(s), ids, [enc.decode_single_token_bytes(i) for i in ids])
    assert enc.decode(ids) == s
```

## 为什么查表前后两条向量轮廓相同

上下文括号数的是本次输入占用的 **3 个位置**。查表使用同一整数序列 `[301, 1831, 8396]`。每行的八根短柱对应 [GPT-2 small 固定修订的公开张量](https://huggingface.co/openai-community/gpt2/tree/607a30d783dfa663caf39e06633721c8d4cfcd7e) 中 `wte.weight[id, :8]`，即 768 个分量中的前八个。横向是维度位置，零线上、下是正、负，三行共用一把高度尺。

实际取数只读 safetensors 的公开头部与三个 32-byte 区间：以数据区起点加 `wte.weight.data_offsets[0] + 4 × 768 × id` 为行首，从那里读 8 个小端 float32。图形高度为 `round(100 × 值 / 这 24 个值中的最大绝对值)`；源中只保留量化的绘图坐标，不随工程分发模型。输出向量直接复用被选中行的轮廓。

## 从码点到注意力面积

[定稿核对第 1 项](../../intake/l01/sources.md)给出 Unicode **15.1** 收录 149,813 个字符、UTF-8 单字符 1–4 字节、单字节 256 种取值。上尺的 0 到 150,000 是本镜展示的**码点坐标区间**，右侧还有码点；下尺单独呈现**已收字符数**，不把两者画成同一个上限。

同一组字符从上一镜直接进入下一镜。以下数字均由字符本身计算：

| 字符 | 码点 | UTF-8（十六进制） |
| --- | --- | --- |
| a | U+0061 | 61 |
| é | U+00E9 | C3 A9 |
| 谢 | U+8C22 | E8 B0 A2 |
| 😀 | U+1F600 | F0 9F 98 80 |

因此 4 个字符占 1 + 2 + 3 + 4 = 10 个字节。画面比较同一段文字按字符和按字节计位时的**完整注意力矩阵格数**：16 和 100，不把格数当作实测耗时。运行 `[(hex(ord(c)), c.encode('utf-8').hex(' ')) for c in 'aé谢😀']` 可以复算四行。😀 使用 DejaVu Sans 单字形的单色子集（见 `license/DejaVu-Mono.txt`）。

## 为什么四次命中只铸出两个 Z

[原录 00:24:01–00:26:30](../../intake/l01/transcript.md) 与[锁稿核对第 2 项](../../intake/l01/sources.md)给出 `aaabdaaabac` 的三轮选择，依次为 `aa → Z`、`ab → Y`、`ZY → X`。滑窗**允许重叠计次**：两段 `aaa` 各观察到两个 `aa`。写回从左到右且**不重用已消耗的格子**，每段只合并一次。后续有并列最高频对；沿用原录选择，不把它画成唯一解。

右侧字节词表将同一算例的四个字母换回它们的 ASCII 字节，保留 256 个原始字节，然后把同样三条规则依次登记为 `(97,97) → 256`、`(97,98) → 257`、`(256,257) → 258`。这些是**本算例学到的 ID**，不是 GPT-2 的合并编号。训练串得到 `[258, 100, 258, 97, 99]`；新串 `aaabc` 的 UTF-8 字节是十进制的 `97 97 97 98 99`。顺序合并得到 `[258, 99]`；解码时 `258` 展开成前四个字节，`99` 原样保留为最后的 `c`。[同一份合并实现](src/data/bpe.ts)驱动可视化与帧检中的回环核对。


## 两对都能合时，为什么是 256

[原录 00:49:26–00:50:50](../../intake/l01/transcript.md) 给出的优先级是已学合并表的顺序。沿用第一幕的三条规则，取训练串里出现的子串 `aab`：`aa` 和 `ab` 共享一个字节，先合后者会得到 `[97,257]`，按编号选则得到 `[256,98]`。在 `aaabc` 上重复同一操作，才依次得到 256、257、258；直到当前序列没有命中表内相邻对才停。[镜头驱动代码](src/data/encoding.ts) 每轮在当前序列里选规则。

[解码原录 00:44:37–00:47:06](../../intake/l01/transcript.md) 先拼字节再解 UTF-8。`[258,99]` 展开为 `0x61 0x61 0x61 0x62 | 0x63`。单独的 `0x80` 以 `10` 开头，是续字节；它不能替代 `110xxxxx`、`1110xxxx` 或 `11110xxx` 的多字节起始字节。坏字节前后各放一个原录中的 `97`，即可复算开关前后的区别：

```python
b = bytes([97, 128, 97])
assert b.decode("utf-8", errors="replace") == "a\uFFFDa"
# b.decode("utf-8") 抛出 UnicodeDecodeError，出错位置为 1。
```

## 空格在哪边，最后一个编号属于谁

在[原 GPT-2 编码器](https://github.com/openai/gpt-2/blob/master/src/encoder.py)中，正则先切片，BPE 才在片内运行。镜头取已核对的 `Thank you` 和 `127`，组成带尾空格的 `"Thank you 127! "`；实际匹配是 `["Thank", " you", " 127", "!", " "]`。屏上的 `[ ]?\p{L}+` 单列字母分支，`␣` 表示 ASCII 空格。因此 ` you` 可以成为 ID 345，而 `you` 结尾的字母不能和下一个片段里的数字合并。

[原录 01:18:28–01:21:15](../../intake/l01/transcript.md) 区分普通合并与已注册的特殊字面串。词表条按数量线性分段：256 + 50,000 + 1 = 50,257；最右金色刻线指向最后一项，它的编号为 50256。文档边界使用 GPT-2 的 `<|endoftext|>`；另起一行的对话角色标记属于后续微调，并未给它们分配 GPT-2 编号。

## 同一串文字上的词表权衡

[原录 01:45:48–01:48:10](../../intake/l01/transcript.md) 比较序列长度、矩阵规模和训练频次。滑块每前进一步，就开放第一幕的下一条合并规则。在固定训练串 `aaabdaaabac` 上，序列长度依次为 11、9、7、5；同样取**最后四个词元**，所含原字符数分别是 4、4、6、7。柱高来自当前序列逐 ID 计数；“本串频次”是这 11 个字符的统计，不是 GPT-2 的训练语料统计。

矩阵图省略中段，留下首尾几行看地址如何增加。按权重存储方向，嵌入表和输出权重均为 `[V,D]`；即使两者共享权重，新增角色与工具词元也要能在输入和输出两侧寻址。末镜取两个标记，行号为 `V`、`V+1`，列数不变；锁住旧行，只显示新增行从初始化到微调的变化。

## 尾随空格掉出的是哪条路径

同一个 GPT-2 编码器：整串 `ice cream shop` 给出 `[501, 8566, 6128]`，固定提示 `ice cream ` 再单独接 `shop` 则是 `[501, 8566, 220]` 接 `[24643]`。[原课的 completion 演示](https://www.youtube.com/watch?v=zduSFxRajkE&t=7129s)讲的是常见的“前导空格 + 词”切法被打断。上下轨的 ID 可以逐个复算；曲线用于区分常见与偏离的路径，没有把语料频率或回答成功率标成实测值。

## 幽灵词元：能测到的坐标，与演示的成因

[散点数据](src/data/gptj-projection.ts)取自 [EleutherAI 的 GPT-J 6B 固定修订](https://huggingface.co/EleutherAI/gpt-j-6b/tree/47e169305d2e8376be1d31e765533382721b2cc1)。每个点是一行输入嵌入 `e`：横轴为整行 4,096 维的 `‖e‖₂`，纵轴为第一维 `e[0]`。146 个样本来自词表不同区间及异常词元邻域，并非对整张词表的频率抽样。带前导空格的 ` SolidGoldMagikarp` 在第 **43453** 行，坐标约 **(1.7407, 0.00181)**。镜头把五个靠得很近的点在两轴上同时放大 30 倍，位置仍来自同一份测量。复算时，从该修订 `pytorch_model.bin` 的输入嵌入区起点 17,202,640,192 加 `16384 × id` 字节，按 4,096 个小端 float32 读取一行即可。

右侧的复述来自 [Rumbelow 与 Watkins 的原始对话记录](https://www.lesswrong.com/posts/aPeJE8bSo6rAFoLqg/solidgoldmagikarp-plus-prompt-generation)：早期 ChatGPT 曾将它答为 `distribute`。左图测的是 GPT-J，不是这次聊天所用模型。下一镜按[原课](https://www.youtube.com/watch?v=zduSFxRajkE&t=7640s)演示一个条件：**如果模型训练从未遇到这个 ID**，那么作为输入的嵌入行不会从这种使用中得到更新。漏斗的 `0` 表示这个条件，并非对 ChatGPT 私有语料的计数。[研究者的后续实测](https://www.lesswrong.com/posts/Ya9LzwEbfaAMY8ABo/solidgoldmagikarp-ii-technical-details-and-more-recent)讨论了不同模型的异常嵌入，也区分了输入与输出侧的权重。

## 116 和 99 数的是哪份配置

[原课 2:09:42 附近的屏幕](https://www.youtube.com/watch?v=zduSFxRajkE&t=7782s)在两种格式间切换同一件 T 恤的商品记录，含价格、三个尺码和两条带时间戳的评论。[画面数据](src/data/serialization.json)保存两份完整文本的 `cl100k_base` 切片；画面只展开开头几行，两把尺计的是**整条记录**。YAML 的 99 包含原演示开头那个换行（ID 198）；删掉它就是 98。差额是此例的 17 个词元，不是两种格式的固定比例。

```python
# lectures/l01/；需 tiktoken
import json, tiktoken
enc = tiktoken.get_encoding("cl100k_base")
for name, parts in json.load(open("src/data/serialization.json")).items():
    ids = enc.encode("".join(parts))
    assert [enc.decode([i]) for i in ids] == parts
    print(name, len(ids))  # JSON 116，YAML 99
```
