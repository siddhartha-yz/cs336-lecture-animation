# 真实课堂原录底稿 · L01 全片（把字拼成词元）

> **主实录来源**：Andrej Karpathy，《Let's build the GPT Tokenizer》（YouTube 原视频：https://www.youtube.com/watch?v=zduSFxRajkE ），本地完整英文字幕：`local/transcripts/l01/karpathy-tokenizer.en.txt`。
> **课程框架核对**：Stanford CS336 *Language Modeling from Scratch* Lecture 1（Percy Liang，https://www.youtube.com/watch?v=SQ3fZ1sAqXI ）。

## Block 1 · 冷开场与 BPE 核心机制（`00:00:08–00:26:55`）

- `[00:00:08]` tokenization is my least favorite part of working with large language models, but unfortunately it is necessary to understand in some detail... a lot of oddness with large language models typically traces back to tokenization.
- `[00:03:27]` tokens are this like fundamental unit — the atom of large language models, if you will — and everything is in units of tokens... tokenization is the process for translating strings or text into sequences of tokens and vice versa.
- `[00:04:51]` large language models not able to do spelling tasks very easily... non-English languages can work much worse... simple arithmetic also can be traced to tokenization... weird warnings about a trailing whitespace, this is a tokenization issue.
- `[00:16:07]` Unicode code points... roughly 150,000 characters right now... `[00:17:42]` why can't we just use the code point? The vocabulary would be quite long (150,000), and the Unicode standard is very much alive and keeps changing.
- `[00:18:44]` UTF-8 takes every single code point and translates it to a byte stream between 1 to 4 bytes... `[00:21:20]` a vocabulary length of only 256 possible tokens... all of our text would be stretched out over very, very long sequences of bytes... finite context length and attention in a Transformer.
- `[00:24:01]` we have only four elements in our vocabulary: a, b, c, and d... iteratively find the pair of tokens that occur the most frequently and replace that pair with a single new token appended to our vocabulary: `aa` -> `Z` (11 -> 9, vocab 4 -> 5), `ab` -> `Y` (7, vocab 6), `ZY` -> `X` (5, vocab 7). `[00:26:30]` start out with 256 raw byte tokens and iteratively mint new tokens.

## Block 2 · 第二幕：编码顺序与解码陷阱（`00:44:28–00:52:35`）

- `[00:49:26]` merges was built from top to bottom... we prefer to do all these merges in the beginning before we do these merges later because a later merge relies on 256 which got merged earlier... `[00:50:50]` we want to find the pair inside stats that has the lowest index in the merges dictionary.
- `[00:44:37]` iterating over all the IDs, using vocab to look up their bytes, concatenate all these bytes together, and call decode using UTF-8 back into strings.
- `[00:45:35]` when I try to decode 97 I get letter `a`, but when I try to decode `128` as a single element: `UnicodeDecodeError: 'utf-8' codec can't decode byte 0x80 in position 0: invalid start byte`... `[00:46:31]` 128 in binary is `10000000`, which doesn't conform to the UTF-8 multi-byte envelope rules.
- `[00:47:06]` the way to fix this is `errors='replace'` in Python's `bytes.decode`, which replaces invalid bytes with the replacement character ``... not every byte sequence is valid UTF-8.

## Block 3 · 第三幕：正则预切分、特殊词元与词表权衡（`01:03:03–01:48:10`）

- `[01:03:17]` first splits your text into a list of texts, all elements are processed independently by the tokenizer, and the results are concatenated... `[01:04:35]` using this regex pattern to chunk up the text enforces that merges do not happen across letters, numbers, punctuation, and whitespace.
- `[01:08:40]` whitespace is included at the beginning of the word (` space you`, ` space are`)... negative lookahead keeps the final space attached to the following word while separating extra leading/trailing spaces.
- `[01:18:28]` special tokens... `[01:19:15]` GPT-2 vocab length is `50,257`: `256` raw byte tokens + `50,000` BPE merges + `1` special token `<|endoftext|>` (ID `50256`) used to delimit documents in the training set... `[01:21:15]` special tokens do not go through BPE merges; they are handled by special-case matching outside BPE, and later fine-tuning adds chat role delimiters.
- `[01:45:48]` as vocab size grows, embedding and output linear layers grow, rarer tokens see fewer examples and become undertrained, and too large chunks squish too much into one token for a single forward pass — modern models typically choose high tens of thousands to ~100,000.
- `[01:47:24]` adding new special tokens to a pretrained model is mild model surgery: resize the embedding table and final linear head by adding rows, initialize small random weights, and train them.

## Block 4 · 第四幕：闭环破案与幽灵词元（`01:58:49–02:10:11`）

- `[01:58:49]` trailing whitespace issue on completion API (`here's a tagline for an ice cream shop `): `[02:00:05]` space is always a prefix to tokens in GPT (` space o` = 8840); adding a trailing space encodes it alone as token `220`, splitting what should have been the next token and pushing the model out of distribution.
- `[02:04:56]` SolidGoldMagikarp glitch tokens: clustering the token embedding table revealed strange tokens (`SolidGoldMagikarp`, `StreamerBot`, etc.) that cause evasion, hallucination, or erratic behavior when prompted.
- `[02:07:20]` the tokenization dataset had heavy Reddit data where user `SolidGoldMagikarp` appeared often enough to be merged into a dedicated token in GPT-2's 50k vocab, whereas the actual LLM pretraining dataset omitted that data — so that embedding row was initialized at random and never updated during training, acting like unallocated memory in C and causing undefined behavior at test time.
- `[02:09:21]` tokenization density matters across formats and languages: the same structured data took `116` tokens in JSON vs `99` tokens in YAML — we pay per token in context length and compute cost.
