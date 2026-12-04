# L05（PR #100 · `feat/l05-40m-scaffold` @ `5d7855f`）字幕漏翻与超长冻结逐镜审计清单

> 审计基线：`origin/feat/l05-40m-scaffold` (`5d7855f`)，使用主干 `pipeline/check_guardrails.py --strict-sub-coverage` + `pipeline/check_palette.py` + 84 镜 `narration.json` / `word-timings.json` / `cut.json` 全量核对。
> 基础门禁现状：3B1B 配色 0 errors；硬切守卫 0 errors；原生渲染器限流守卫 0 errors；`tail_gap` 0 errors / 0 warnings；`src/data/cut.json` 与 `src/acts/act1..7/cut.json` 84/84 零差异；**`--strict-sub-coverage` 共 11 处硬报错（10 镜）**，另查出 **8 镜实锤漏翻/8s 长冻（P1，建议一并补齐）**。

---

## 执行硬约束（可直接喂给 Codex）

1. **严禁改动音轨与锁帧**：不得修改任何 WAV 音频、`narration.json` 的 `tts` 字段、`voice-manifest.json`、`word-timings.json`，也不得修改任意镜头的 `frames`、`hold`、`black_tail`。
2. **双文件同步一致**：修改 `intake/l05/narration.json` 中对应镜头的 `sub` 字段后，必须按 `intake/l05/word-timings.json` 的逐词帧点重切对应 `lectures/l05/src/acts/act<k>/cut.json` 的 `captions`（每镜所有 `cap[i][2]` 拼接必须与 `narration.json["sub"]` **逐字符 100% 一致**），最后将 `lectures/l05/src/acts/act1..7/cut.json` **100% 同步到 `lectures/l05/src/data/cut.json`**。
3. **切分目标**：每条 `cap[i]` 时长尽量 `<= 4.5s`、`cps >= 3.0`，起止帧贴合对应英文词段（无片头空窗 `<= 36f`、无尾空窗 `<= 36f`）。
4. **验收门禁**（注意 `feat/l05-40m-scaffold` 分支本身尚未包含 `pipeline/check_guardrails.py`，请调用主干脚本）：
   ```bash
   python3 /home/yang-zhi/cs336-lecture-animation/pipeline/check_guardrails.py --strict-sub-coverage local/worktrees/feat__l05-40m-scaffold/lectures/l05
   python3 /home/yang-zhi/cs336-lecture-animation/pipeline/check_palette.py local/worktrees/feat__l05-40m-scaffold/lectures/l05
   cd local/worktrees/feat__l05-40m-scaffold/lectures/l05 && npm run typecheck && npm run check:frames
   ```

---

## 一、P0 [Blocking · `--strict-sub-coverage` 11 处硬报错 / 10 镜，必修]

### 1. L05 Act 1 s03 · `dennard_scaling_breakdown`（`frames=1932`）
- **命中项**：`cap[2]` `[395, 784)`（`6.48s`, 13字, `2.01cps`, `en=17w`）
- **原 `tts` 漏翻/错位句**：
  - `Back then, making software run faster meant building a single CPU core that executed instructions serially and cranking up its clock frequency every generation.`（`and cranking up its clock frequency every generation` 被挪到了后面的 `cap[4]`）
  - `Under Dennard scaling, shrinking a transistor reduced its switching delay and operating voltage in tandem, keeping power density flat.`（漏译 `keeping power density flat`「同时让功耗密度保持恒定」）
- **`sub` 现状**：`...那时提升算力的路径极其单纯：靠一颗串行执行指令的 CPU，随着晶体管不断微缩，门延迟缩短、工作电压同步下降，芯片主频得以一代代狂飙，这条物理红利被称为登纳德缩放定律。...`
- **建议改法**：按英文句序重整 `sub` 中段并补齐漏译，例如：
  `那时提升算力的路径极其单纯：造一颗串行执行指令的单核 CPU，再一代代拉高它的时钟主频。在登纳德缩放定律下，晶体管微缩会同步降低开关延迟与工作电压，同时让功耗密度保持恒定。`
  并在 `act1/cut.json` 依 `word-timings.json` 重切 `cap[1..4]`，确保每条 `<= 4.5s`、`cps >= 3.0`。

### 2. L05 Act 1 s07 · `anatomy_of_streaming_multiprocessors`（`frames=2333`）
- **命中项**：`cap[6]` `[1208, 1729)`（`8.68s`, 18字, `2.07cps`, `en=18w`）；相邻 `cap[7]` `[1729, 2091)`（`6.03s`, 16字, `en=15w`）亦漏译前半句
- **原 `tts` 漏翻句**：
  - `Modern flagship dies pack enormous grids of them:`（在 `cap[6]` 后半段完全漏译）
  - `GA100 silicon fabricates one hundred twenty-eight SMs with one hundred eight active on an A100,`（`cap[7]` 漏译「GA100 晶圆制造 128 个 SM」）
- **`sub` 现状**：`...标量流处理器、张量核心以及片上高速缓存。一张 A100 拥有 108 个活跃 SM，而 H100 SXM5 则扩展到了 132 个 SM。`
- **建议改法**：补齐为：
  `...标量流处理器、张量核心以及片上高速缓存。现代旗舰芯片上密布着庞大的 SM 阵列：GA100 晶圆造出 128 个 SM，A100 启用其中 108 个，而 H100 SXM5 则激活了 132 个 SM。`
  并在 `act1/cut.json` 将原 `cap[6..7]` 拆成 3–4 条对准英文词段。

### 3. L05 Act 2 s04 · `zero_cost_latency_hiding`（`frames=2192`）
- **命中项**：`cap[2]` `[605, 1099)`（`8.23s`, 17字, `2.06cps`, `en=21w`）
- **原 `tts` 漏翻句**：`Unlike a CPU that spills and reloads registers through RAM when switching tasks,`（完全漏译，导致 `cap[2]` 强拉 8.23s）
- **`sub` 现状**：`...秘诀在于「超量驻留与零开销上下文切换」！每个 SM 内部都配有一座高达 256 KB、...`
- **建议改法**：在「秘诀在于「超量驻留与零开销上下文切换」！」后补齐：
  `与 CPU 切换任务时要把寄存器存回内存再重载不同，`
  并在 `act2/cut.json` 将 `cap[2]` 拆成 2 条对准 `Through massive warp...` 与 `Unlike a CPU...`。

### 4. L05 Act 2 s08 · `branchless_predication_relu`（`frames=1820`）
- **命中项**：`cap[8]` `[1444, 1820)`（`6.27s`, 10字, `1.60cps`, `en=14w`）
- **原 `tts` 压缩过短尾句**：`Every lane executes the exact same instruction in one pass with zero divergence penalty.`
- **`sub` 现状**：`...或者让全部 32 条通道齐步乘上一组 0 和 1 的布尔掩码，一拍之内全员满载通关。`
- **建议改法**：补足尾句信息，例如：
  `每条通道在一拍内执行完全相同的指令，零分支发散惩罚，全员满载通关。`
  并在 `act2/cut.json` 将原 `cap[8]` 拆为 2 条（或确保 `cps >= 3.0`、单条 `< 4.5s`）。

### 5. L05 Act 3 s07 · `mxfp8_block_microscaling_architecture`（`frames=2139`）
- **命中项**：`cap[2]` `[353, 771)`（`6.97s`, 15字, `2.15cps`, `en=17w`）
- **原 `tts` 漏翻从句**：`Microscaling FP8, known as MXFP8, assigns many fine-grained local scaling factors right inside the Tensor Core pipeline.`（漏译 `assigns many fine-grained local scaling factors right inside the Tensor Core pipeline`）
- **`sub` 现状**：`...新一代硬件干脆把缩放粒度切碎到极致——这就是「块级微缩放」格式 MXFP8！它把矩阵按每 32 个连续元素划成一个微型小组，...`
- **建议改法**：在「这就是「块级微缩放」格式 MXFP8！」后补齐：
  `它在张量核心流水线内部直接分配多组细粒度局部缩放因子。`
  并在 `act3/cut.json` 将 `cap[2]` 拆为 2 条。

### 6. L05 Act 4 s03 · `roofline_target_flat_compute_ceiling`（`frames=1701`）
- **命中项**：`cap[4]` `[598, 1056)`（`7.63s`, 13字, `1.70cps`, `en=17w`）
- **原 `tts` 语序倒置导致冻结**：`Along the left diagonal slope, workloads sit memory-bound: adding faster Tensor Cores changes nothing until data arrives faster. Once operational intensity, FLOPs executed per byte moved from global memory, crosses the ridge point onto the flat horizontal roof, your matrix engines saturate completely.`（中文把「操作强度定义」提前到 `cap[2]`，导致 `cap[4]` 覆盖 `until data arrives faster. Once operational intensity, FLOPs executed per byte moved from global memory, crosses` 却只剩 13 字）
- **`sub` 现状**：`...作战目标一目了然：横轴是每读取一字节显存所能支撑的计算次数，即操作强度；左半段倾斜爬坡区死死受制于显存带宽，无论再塞多少张量核心都白搭；唯有跨过脊点踏上右侧平坦的算力屋顶，...`
- **建议改法**：还原与英文同步的语序：
  `沿左侧斜坡属于显存受限区：在数据更快送达之前，再堆更快的张量核心也毫无用处。一旦操作强度——即每搬运一字节全局显存所执行的浮点运算数——跨过脊点踏上右侧水平屋顶，`
  并在 `act4/cut.json` 按 `word-timings.json` 重切 `cap[2..5]`。

### 7. L05 Act 4 s10 · `shared_memory_32_interleaved_banks`（`frames=2033`）
- **命中项**：`cap[9]` `[1623, 2033)`（`6.83s`, 15字, `2.20cps`, `en=10w`）
- **原 `tts` 压缩过短尾句**：`every lane receives its operand concurrently at full thirty-two-word-per-cycle SRAM bandwidth.`
- **`sub` 现状**：`...整批访存就能在单周期内瞬间完成！`
- **建议改法**：补齐尾句信息，例如：
  `每条通道就能以每周期 32 字的满格 SRAM 带宽并发拿到操作数！`
  并在 `act4/cut.json` 拆为 2 条对准 `every lane receives...` 与 `at full thirty-two-word-per-cycle...`。

### 8. L05 Act 5 s08 · `recomputation_as_bandwidth_trick_q`（`frames=2107`）
- **命中项**：`cap[1]` `[122, 620)`（`8.30s`, 16字, `1.93cps`, `en=20w`）
- **原 `tts` 漏翻对比从句**：`viewing activation recomputation not merely as an HBM capacity saver, as in Lecture Two, but as a wall-clock speed optimization!`（漏译 `not merely as an HBM capacity saver, as in Lecture Two`）
- **`sub` 现状**：`讲完融合，桥本教授紧接着亮出第三件法宝——从「省带宽提速」的视角重看激活重计算！`
- **建议改法**：补齐为：
  `讲完融合，桥本教授亮出第三件法宝——不再只像第二讲那样把激活重计算当作省 HBM 容量的手段，而是把它当作实打实的提速优化！`
  并在 `act5/cut.json` 将 `cap[1]` 拆为 2 条。

### 9. L05 Act 6 s01 · `naive_matmul_re_reads_n_times`（`frames=2233`，同镜双命中！）
- **命中项 A**：`cap[4]` `[1112, 1519)`（`6.78s`, 10字, `1.47cps`, `en=17w`, `zh/en=0.59`）
- **命中项 B**：`cap[6]` `[1725, 2233)`（`8.47s`, 16字, `1.89cps`, `en=15w`）
- **原 `tts` 漏翻/压缩句**：
  - `cap[4]`：`Across all N squared output threads, every single number in M and every single number in N`（漏译「遍及全部 N² 个输出线程」及「M 与 N 中的每个数字」）
  - `cap[6]`：`Instead of high arithmetic intensity, naive uncached reads collapse right back down to constant intensity.`（16 字拉 8.47s，漏译「朴素无缓存读取」）
  - 顺带核对 `cap[1]` `[282, 608)`（`5.43s`, 13字, `en=17w`）：`Start by tracing what goes wrong in a naive N-by-N matrix multiply, C equals M times N,` 建议一并补全。
- **`sub` 现状**：`...输入矩阵里的每个数字，都会被不同线程反反复复从慢速 HBM 重读整整 N 遍，原本傲人的算术强度瞬间跌回常数级！`
- **建议改法**：
  - `cap[1]` 补为「先追踪最朴素的 N × N 方阵乘法 C = M × N 究竟错在哪里，」
  - `cap[4]` 补为「遍及全部 N² 个输出线程，矩阵 M 与矩阵 N 里的每一个数字，」并按需拆细
  - `cap[6]` 补为「原本应有的高算术强度无从谈起，朴素无缓存读取让它直接跌回常数级！」并拆为 2 条。

### 10. L05 Act 6 s07 · `karpathy_nanogpt_50257_to_50304_win`（`frames=2067`）
- **命中项**：`cap[4]` `[920, 1385)`（`7.75s`, 12字, `1.55cps`, `en=16w`）
- **原 `tts` 漏翻/重排句**：`an exact multiple of sixty-four and one hundred twenty-eight, and immediately clocked a twenty-five percent speedup!`（后半句 `and immediately clocked a twenty-five percent speedup!` 被省略，导致 12 字停 7.75s）
- **`sub` 现状**：`...把 GPT-2 原本零碎的词表维度从 50,257 人为往上填大到 50,304（恰好能被 64 与 128 整除），明明让显卡多算了 47 个毫无用处的幽灵词元，整网训练速度却立竿见影暴涨了 25%！...`
- **建议改法**：在「（恰好能被 64 与 128 整除），」后补译「当场就测出了 25% 的直接提速！」，并在 `act6/cut.json` 将 `cap[4]` 拆为 2 条对准 `an exact multiple...` 与 `and immediately clocked...`。

---

## 二、P1 [Blocking · 全片实锤整句/独立从句漏翻（8 镜），建议本轮一并补齐]

以下 8 镜虽未被 `--strict-sub-coverage` 阈值拦下，但均经 `narration.json` + `word-timings.json` 核实存在**整句或关键从句漏翻**并造成 `6.5s–8.5s` 长冻，建议同批补齐并重切：

| 幕/镜 | `scene.id` | 原 `cap[i]` 帧段与现状 | 漏翻的英文 `tts` 原句 | 建议补译与切分 |
| :--- | :--- | :--- | :--- | :--- |
| Act 1 s01 | `entering_unit_two_systems` | `cap[5]` `[886,1374)` `8.13s` 20字 `en=24w` | `making accelerators feel half like magic and half like an alien machine.` | 补「让加速卡感觉一半像魔法、一半像外星机器。」并拆成 2 条 |
| Act 2 s09 | `from_pixel_shaders_to_volta_v100` | `cap[4]` `[992,1473)` `8.02s` 23字 `en=18w` | `Thankfully, nobody has to disguise matrices as triangles anymore.` | 补「好在如今没人再需要把矩阵伪装成三角形了。」并拆成 2 条 |
| Act 3 s03 | `mixed_precision_tensor_core_pipeline` | `cap[7]` `[1552,2039)` `8.12s` 19字 `en=20w` | `Preserving full-precision accumulation stops thousands of tiny rounding errors from drifting out of control.` | 补独立尾句「保留全精度累加，才能防止成千上万次微小舍入误差失控漂移。」并拆成 2 条 |
| Act 4 s12 | `act4_memory_rules_synthesis` | `cap[6]` `[1568,2042)` `7.90s` 18字 `en=16w` | `through operator fusion, torch dot compile, and bandwidth-saving recomputation.` | 补全三法宝「第五幕，我们借算子融合、torch.compile 与省带宽重计算正面击破这些无效往返！」并拆成 2 条 |
| Act 5 s04 | `rmsnorm_and_swiglu_death_by_a_thousand_cuts` | `cap[5]` `[975,1367)` `6.53s` 15字 `en=16w` | `squaring activations, averaging across channels, taking reciprocal square roots, and scaling by weights.` | 补「以及均方根归一化 RMSNorm——求平方、跨通道求均值、取倒数平方根再乘权重：」并拆成 2 条 |
| Act 6 s04 | `exact_t_times_hbm_traffic_reduction` | `cap[5]` `[1185,1576)` `6.52s` 21字 `en=20w` | `Verify the extreme limit: if T equaled N on a hypothetical all-SRAM Groq chip, you would read HBM just once.` | 补「验证极端极限：若在全 SRAM 的 Groq 芯片上令 T = N，就只需读一次 HBM。」并拆成 2 条 |
| Act 7 s05 | `milakov_gimelshein_exact_exponential_update` | `cap[5]` `[780,1288)` `8.47s` 20字 `en=27w` | `Whenever a larger maximum m new appears,` | 补「每当遇到更大的新最大值 m1 时，只需把旧累加和 l0 整体乘上精确重标定因子 exp(m0 - m1)」并拆成 2 条 |
| Act 7 s08 | `flashattention_1_vs_2_loop_order_and_warps` | `cap[8]` `[1563,1849)` `4.77s` 13字 `en=15w` | `and splits warps cleanly across Q rows!` | 补「大幅砍掉第二幕提到的慢速非矩阵乘开销，并把线程束干净地切分到各 Q 行上！」并拆成 2 条 |

> 顺带微调（可选，起帧略偏晚）：Act 6 s09 `wave_quantization_1792_to_1793_q`（`cap[0]` 起帧 `51` → 建议前移至 `0..12`）、Act 6 s10 `a100_108_sm_tail_wave_cliff`（`cap[0]` 起帧 `47` → 建议前移至 `0..12`）。
