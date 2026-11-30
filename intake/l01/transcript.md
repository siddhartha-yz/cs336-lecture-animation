# 真实课堂原录底稿 · L01 首幕试点（把字拼成词元）

> **主实录来源**：Andrej Karpathy，《Let's build the GPT Tokenizer》（YouTube 原视频：https://www.youtube.com/watch?v=zduSFxRajkE ），本地完整英文字幕：`local/transcripts/l01/karpathy-tokenizer.en.txt`。
> **课程主线对齐**：Stanford CS336 *Language Modeling from Scratch* Lecture 1（Percy Liang，https://www.youtube.com/watch?v=SQ3fZ1sAqXI ，本轮因 YouTube 自动字幕接口 429 限流，首幕实录以 Karpathy 原课完整字幕为主源，数字与框架与 CS336 Lecture 1 交叉核对）。

## 1. 冷开场：为什么大模型的怪毛病大多追到分词（`00:00:08–00:05:49`）

- `[00:00:08]` tokenization is my least favorite part of working with large language models, but unfortunately it is necessary to understand in some detail, because it is fairly hairy, gnarly, and there's a lot of hidden foot guns to be aware of, and a lot of oddness with large language models typically traces back to tokenization.
- `[00:04:32]` tokenization is at the heart of a lot of weirdness in large language models and I would advise that you do not brush it off. A lot of the issues that may look like just issues with the neural network architecture or the large language model itself are actually issues with the tokenization and fundamentally trace back to it.
- `[00:04:51]` large language models can't... not able to do spelling tasks very easily, that's usually due to tokenization... non-English languages can work much worse and to a large extent this is due to tokenization... sometimes LLMs are bad at simple arithmetic also can be traced to tokenization... maybe you've seen weird warnings about a trailing whitespace, this is a tokenization issue.

## 2. Token 是大模型的“原子”（`00:03:20–00:03:52`）

- `[00:03:27]` in the attention layer of the Transformer neural network every single token is attending to the previous tokens in the sequence and it's going to see up to 1,024 tokens, so tokens are this like fundamental unit — the atom of large language models, if you will — and everything is in units of tokens, everything is about tokens, and tokenization is the process for translating strings or text into sequences of tokens and vice versa.

## 3. 为什么不直接拿 Unicode 码点当 Token（`00:15:51–00:18:15`）

- `[00:16:07]` Unicode code points are defined by the Unicode Consortium... a definition of roughly 150,000 characters right now and roughly speaking what they look like and what integers represent those characters.
- `[00:17:42]` why can't we simply just use these integers and not have any tokenization at all? Why can't we just use the code point? Well one reason for that of course is that the vocabulary in that case would be quite long — for Unicode this is a vocabulary of 150,000 different code points. But more worryingly than that, the Unicode standard is very much alive and it keeps changing, and so it's not kind of a stable representation necessarily that we may want to use directly.

## 4. UTF-8 字节流与裸字节序列过长的矛盾（`00:18:23–00:22:37`）

- `[00:18:44]` UTF-8 takes every single code point and translates it to a byte stream, and this byte stream is between one to four bytes, so it's a variable-length encoding.
- `[00:21:20]` However, if we just use UTF-8 naively, these are byte streams, so that would imply a vocabulary length of only 256 possible tokens... all of our text would be stretched out over very, very long sequences of bytes... remember that we have pretty finite context length and the attention that we can support in a Transformer for computational reasons... this is just inefficient and it's not going to allow us to attend to sufficiently long text before us for the purposes of the next token prediction task.
- `[00:22:18]` So we don't want to use the raw bytes of the UTF-8 encoding. We want to be able to support a larger vocabulary size that we can tune as a hyperparameter, but we want to stick with the UTF-8 encoding of these strings. So what do we do? Well, the answer of course is we turn to the Byte Pair Encoding algorithm, which will allow us to compress these byte sequences to a variable amount.

## 5. BPE 核心机制与 11 格压成 5 格示例（`00:23:57–00:26:55`）

- `[00:24:01]` we have only four elements in our vocabulary: a, b, c, and d, and we have a sequence of them... the sequence is too long and we'd like to compress it. So what we do is that we iteratively find the pair of tokens that occur the most frequently, and then once we've identified that pair we replace that pair with just a single new token that we append to our vocabulary.
- `[00:24:33]` here the byte pair `aa` occurs most often, so we mint a new token, let's call it capital `Z`, and we replace every single occurrence of `aa` by `Z`... we took a sequence of 11 characters with vocabulary size four and we've converted it to a sequence of only 9 tokens, now with a vocabulary of 5.
- `[00:25:15]` let's say that is now `ab` — we replace `ab` with a new token called `Y`... now we only have 7 characters in our sequence, with a vocabulary of 6.
- `[00:25:47]` find that the pair `ZY` is most common and replace it one more time with `X`... instead of having a sequence of 11 tokens with a vocabulary length of 4, we now have a sequence of 5 tokens, and our vocabulary length is 7.
- `[00:26:30]` in the exact same way we start out with byte sequences, so we have 256 vocabulary size, and we're going to iteratively start minting new tokens, appending them to our vocabulary and replacing things, ending up with a compressed training dataset and also an algorithm for encoding any arbitrary sequence and decoding it back to strings.
