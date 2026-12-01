# 切口与行号从哪来

[锁稿来源](../../intake/l01/sources.md)中的 [Karpathy 原课](https://www.youtube.com/watch?v=zduSFxRajkE)在 03:27–03:52 以 token 为模型的计量单位，04:49–05:29 提出四类怪现象，06:16 起演示 GPT-2 分词，07:24–07:57 演示 `127 + 677 = 804`。尾随空格的警告出自 1:58:49 起的 **completion 界面**，不是 tokenizer 拒绝合法字符串。中文旁白、镜头次序见[首幕分镜](../../intake/l01/storyboard.md)。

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
