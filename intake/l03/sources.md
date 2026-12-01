# 资料来源与事实核对 · L03 全片（归一化只挪了一步：现代大模型架构演进）

## 一手课堂实录与官方参考
1. **Stanford CS336 · Lecture 3: Architectures and Hyperparameters**（Spring 2026，主讲：Prof. Tatsunori Hashimoto）
   - 官方课程视频：https://www.youtube.com/watch?v=lVynu4bo1rY
   - 本地逐字英文字幕：`local/transcripts/l03/cs336-l03-2026.en.txt`（覆盖全片 `00:00:05–01:29:08`）。
   - 课程仓库与作业背景：Stanford CS336 Assignment 1（现代 LLaMA 风格 Transformer 实现：Pre-Norm RMSNorm + RoPE + SwiGLU）。

## 课堂引用的核心论文与模型报告
1. **Vaswani et al. (2017)** — *Attention Is All You Need*（原始 Transformer：Post-Norm LayerNorm、正余弦位置编码、ReLU、线性层偏置）。
2. **Nguyen & Salazar (2019)** — *Transformers without Tears: Improving the Normalization of Self-Attention*（课堂 `[00:12:22]` 提及，Pre-Norm 缓解无 Warmup 收敛问题与梯度尖峰）。
3. **Zhang & Sennrich (2019)** — *Root Mean Square Layer Normalization*（RMSNorm 去均值与偏置项）。
4. **Narang et al. (2020)** — *Do Transformer Modifications Transfer Across Implementations and Applications?*（Google T5 200M 对比实验，验证 RMSNorm 提速且提质、GLU 稳定占优）。
5. **Shazeer (2020)** — *GLU Variants Improve Transformer*（SwiGLU / GeGLU / ReGLU，参数对齐的 $2/3$ 维度缩放与多组重复误差棒实验）。
6. **Su et al. (2021 / RoFormer)** — *RoFormer: Enhanced Transformer with Rotary Position Embedding*（苏剑林博客与论文，经 GPT-J 推广成为 2024 后主流位置编码）。
7. **Kaplan et al. (2020)** — *Scaling Laws for Neural Language Models*（FFN 比例 $1\times\text{–}10\times$ 平坦盆地、纵横比 $d_{\text{model}}/n_{\text{layers}} \approx 100$ 扫参曲线）。
8. **Tay et al. (2021)** — *Scale Efficiently: Insights from Pre-training and Fine-tuning Transformers*（深度-宽度折中实验：总 FLOPs 主导性能，硬件利用率主导形状选择）。
9. **D'Angelo et al. / Andriushchenko et al. (2023–2024)** — 单轮遍历（single-pass SGD）下 Weight Decay 与学习率衰减（LR decay）协同优化效应。
10. **Devlin et al. (2014)** — *Fast and Robust Neural Network Joint Models for Statistical Machine Translation*（Z-Loss $\alpha(\log Z)^2$ 稳定输出 Softmax，被 PaLM、Baichuan、DCLM、OLMo 沿用）。
11. **Dehghani et al. (2023, ViT-22B) / IDEFICS / Chameleon** — QK-Norm 稳定注意力 Softmax。
12. **Gemma 2 / 3 / 4 Technical Reports (Google)** — 残差外双归一化（Sandwich/Double Norm）、Logit Soft-Capping（$c \cdot \tanh(\text{logits}/c)$）、Gemma 4 比例旋转（p-RoPE）与逐层嵌入。
13. **Shazeer (2019)** — *Fast Transformer Decoding: One Write-Head is All You Need*（KV Cache 算术强度推导与 Multi-Query Attention）。
14. **Ainslie et al. (2023)** — *GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints*（Grouped-Query Attention 质量-延迟权衡曲线）。
15. **现代开源/前沿架构对比表提及模型**：GPT-3、GPT-4、GPT-J、OPT-350M、T5 / T5 v1.1、Chinchilla、PaLM、LaMDA、LLaMA / LLaMA 2 / Llama 4、Grok、Gemma 2 / 3 / 4、OLMo 2 / OLMo 3、Qwen 2 / Qwen 3 / Qwen 3.5（Gated DeltaNet 混合层）、InternLM2、Nemotron-4 340B（Squared ReLU）、Cohere Command A（3:1 滑动窗口+全局注意力与 NoPE）、Baichuan、DCLM、DeepSeek-V2（MLA）、Marin 8B。

---

## 全片公式、数值与算例逐项核对清单

| # | 概念 / 算例 | 核对数值 / 精确公式 | 原录时间戳 |
|---|---|---|---|
| 1 | 模型爆发规模 | 2024–2025 约 19 个新稠密模型；2025–2026 转向 MoE 与长上下文混合架构（Qwen 3、Gemma 4、OLMo 3、Marin 8B） | `00:03:24–00:04:14` |
| 2 | Post-Norm 唯一现代反例 | OPT-350M 将 LayerNorm 留在残差主干内 | `00:09:06–00:09:28` |
| 3 | LayerNorm vs RMSNorm | $\text{RMSNorm}(x) = \frac{x}{\sqrt{\frac{1}{d}\sum x_i^2 + \varepsilon}} \odot \gamma$（去掉减均值 $\mu$ 与加偏置 $\beta$） | `00:14:00–00:14:46` |
| 4 | 归一化 FLOPs vs 运行时占比 | 统计归一化仅占 **0.17% FLOPs**，在小模型/低算术强度负载下却可占高达 **25% 运行时间** | `00:15:36–00:16:45` |
| 5 | Narang et al. (2020) 实测 | 200M 参数 Transformer 换用 RMSNorm 后 steps/sec 提升且效果持平略升 | `00:17:31–00:17:59` |
| 6 | 门控 FFN 公式 | $\text{GLU}(x) = (\sigma(xW_1) \odot (xV))W_2$；$\text{Swish}(z) = z \cdot \text{sigmoid}(z)$ | `00:21:58–00:23:41` |
| 7 | GLU 参数对齐缩放 | 矩阵数由 2 变为 3 $\Rightarrow d_{\text{ff}}$ 乘以 **$2/3$**（$4 \times \frac{2}{3} \approx \mathbf{2.67}$）；LLaMA 2 再乘 **$1.33 \approx 3.5$** | `00:24:15–00:24:58`, `00:45:26–00:46:37` |
| 8 | 罕见非 GLU 模型 | Nemotron-4 340B 使用 Squared ReLU（$\text{ReLU}(x)^2$） | `00:26:49–00:26:56` |
| 9 | 并行块效率报告 | PaLM 报告并行 Attention+MLP 带来约 **15%** 系统利用率提升，但等效深度减半，后期 Google 模型弃用 | `00:28:16–00:29:28`, `00:40:54–00:41:14` |
| 10 | RoPE 相对性条件 | $\langle f(x,i), f(y,j)\rangle = g(x, y, i-j)$；二维旋转矩阵 $R(\theta)$ 分块作用于 $d/2$ 对坐标 | `00:33:28–00:37:13` |
| 11 | RoPE 课堂手算例 | `"we know that"`（`we` 位置 0、`know` 位置 1，夹角 $1\theta$）vs `"of course we know"`（`we` 位置 2、`know` 位置 3，夹角 $3\theta - 2\theta = 1\theta$） | `00:35:01–00:36:05` |
| 12 | T5 FFN 倍数逸事 | 原始 T5 取 **$64\times$** 追求大矩阵效率，T5 v1.1 悄然回调至 **$2.5\times$**；Kaplan 平坦盆地约 **$1\times\text{–}10\times$** | `00:47:02–00:49:44` |
| 13 | 注意力头维与纵横比 | $n_{\text{heads}} \cdot d_{\text{head}} / d_{\text{model}} \approx \mathbf{1}$（T5 / LaMDA 为例外）；纵横比 $d_{\text{model}} / n_{\text{layers}} \approx \mathbf{100}$ | `00:49:55–00:54:52` |
| 14 | 词表规模分水岭 | 早期纯英文模型约 **30,000**；现代多语言与大模型（GPT-4、LLaMA 系、Google 系）约 **100,000–200,000** | `00:55:14–00:56:35` |
| 15 | 权重衰减反转机制 | 单轮 SGD 训练与验证损失紧贴 $x=y$ 无过拟合；强 Weight Decay 配合 LR Decay 前期偏慢但后期收敛到更低训练损失 | `00:59:44–01:03:20` |
| 16 | Z-Loss 公式 | $\log p(x) = u_x - \log Z$，加正则项 $\alpha(\log Z)^2$ 将 $\log Z$ 锚定在 0（$Z \approx 1$） | `01:07:21–01:09:22` |
| 17 | QK-Norm 与 Soft-Capping | QK-Norm 对 $Q, K$ 在点积前做 RMSNorm；Gemma 2/3/4 对 logits 做 $c \tanh(\text{logits}/c)$ 软截断（NVIDIA 对比显示纯 Soft-Capping 略损质量，QK-Norm 允许更高学习率且略优） | `01:09:34–01:13:50` |
| 18 | 预填充 vs 解码算术强度 | 预填充计算 $O(B N d^2)$、访存 $O(B N d + B N^2 + d^2)$；增量解码访存膨胀至 $O(B N^2 d + N d^2)$，访存/计算比升至 $\frac{N}{d} + \frac{1}{B}$；MQA 共享单组 KV 将首项缩为 $\frac{N}{d \cdot H}$ | `01:15:53–01:20:35` |
| 19 | 长上下文混合层比例 | Cohere Command A：每 **4** 层含 **3** 层滑动窗口 + **1** 层全局注意力（并探索全局层 NoPE）；Llama 4 / Gemma 4 / OLMo 3 混合滑动窗口；Qwen 3.5 采用 **3** 层 Gated DeltaNet + **1** 层全局注意力 | `01:25:56–01:28:15` |
