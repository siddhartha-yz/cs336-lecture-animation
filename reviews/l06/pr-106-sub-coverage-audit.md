# L06（PR #106 · `feat/l06-40m-scaffold` @ `03bd590`）字幕漏翻与超长冻结逐镜审计清单

> 审计基线：`origin/feat/l06-40m-scaffold` (`03bd590`)，使用主干 `pipeline/check_guardrails.py --strict-sub-coverage` + `pipeline/check_palette.py` + 84 镜 `narration.json` / `word-timings.json` / `cut.json` 全量核对。
> 基础门禁现状：3B1B 配色 0 errors；硬切守卫 0 errors；原生渲染器限流守卫 0 errors；`tail_gap` 0 errors / 0 warnings；`src/data/cut.json` 与 `src/acts/act1..7/cut.json` 84/84 零差异；**`--strict-sub-coverage` 共 17 处硬报错（16 镜）**，另查出 **7 镜实锤漏翻/片头空窗/8–9.5s 长冻（P1，建议一并补齐）**。

---

## 执行硬约束（可直接喂给 Codex）

1. **严禁改动音轨与锁帧**：不得修改任何 WAV 音频、`narration.json` 的 `tts` 字段、`voice-manifest.json`、`word-timings.json`，也不得修改任意镜头的 `frames`、`hold`、`black_tail`。
2. **双文件同步一致**：修改 `intake/l06/narration.json` 中对应镜头的 `sub` 字段后，必须按 `intake/l06/word-timings.json` 的逐词帧点重切对应 `lectures/l06/src/acts/act<k>/cut.json` 的 `captions`（每镜所有 `cap[i][2]` 拼接必须与 `narration.json["sub"]` **逐字符 100% 一致**），最后将 `lectures/l06/src/acts/act1..7/cut.json` **100% 同步到 `lectures/l06/src/data/cut.json`**。
3. **切分目标**：每条 `cap[i]` 时长尽量 `<= 4.5s`、`cps >= 3.0`，起止帧贴合对应英文词段（无片头空窗 `<= 36f`、无尾空窗 `<= 36f`）。
4. **验收门禁**（注意 `feat/l06-40m-scaffold` 分支本身尚未包含 `pipeline/check_guardrails.py`，请调用主干脚本）：
   ```bash
   python3 /home/yang-zhi/cs336-lecture-animation/pipeline/check_guardrails.py --strict-sub-coverage local/worktrees/feat__l06-40m-scaffold/lectures/l06
   python3 /home/yang-zhi/cs336-lecture-animation/pipeline/check_palette.py local/worktrees/feat__l06-40m-scaffold/lectures/l06
   cd local/worktrees/feat__l06-40m-scaffold/lectures/l06 && npm run typecheck && npm run check:frames
   ```

---

## 一、P0 [Blocking · `--strict-sub-coverage` 17 处硬报错 / 16 镜，必修]

### 1. L06 Act 1 s03 · `sm_sram_registers_l1_l2_hierarchy`（`frames=1939`）
- **命中项**：`cap[7]` `[1295, 1681)`（`6.43s`, 14字, `2.18cps`, `en=12w`）
- **原 `tts` 漏翻量值**：`programmer-controlled shared memory, around one hundred sixty-four to two hundred fifty-six kilobytes.`（漏译「容量约 164 到 256 KB」）
- **`sub` 现状**：`...一面划给程序员操控的共享内存；...`
- **建议改法**：补齐为「一面划给程序员操控的共享内存，容量约 164 到 256 KB；」，并在 `act1/cut.json` 将 `cap[7]` 拆为 2 条。

### 2. L06 Act 2 s04 · `matmul_scaling_cubic_vs_small_shape_floor`（`frames=2266`）
- **命中项**：`cap[1]` `[294, 916)`（**`10.37s`**, 17字, `1.64cps`, `en=22w`）
- **原 `tts` 漏翻枚举数字**：`dimensions one thousand twenty-four, two thousand forty-eight, four thousand ninety-six, eight thousand one hundred ninety-two, and sixteen thousand three hundred eighty-four.`（英文逐个念完五档尺寸耗时 10.37s，中文压成 17 字冻结超 10 秒！）
- **`sub` 现状**：`...边长从 1024 一路翻倍到 16384。...`
- **建议改法**：补齐五档枚举「边长依次扫过 1024、2048、4096、8192，直到 16384。」，并在 `act2/cut.json` 将 `cap[1]` 拆为 2–3 条紧贴读数节拍。

### 3. L06 Act 3 s01 · `warehouse_dram_vs_factory_sram_analogy`（`frames=2087`）
- **命中项**：`cap[6]` `[1143, 1564)`（`7.02s`, 14字, `2.00cps`, `en=15w`）
- **原 `tts` 切分失衡**：`Unfused eager operators haul an entire tensor from warehouse to factory for one tiny operation, then ship it right back to the warehouse before the next operator starts.`（`cap[6]` 只放了 14 字「不融合算子，就等于每拧一颗螺丝」却拉了 7.02s）
- **`sub` 现状**：`...不融合算子，就等于每拧一颗螺丝都把整车货在郊区仓库和工厂间拉个来回！...`
- **建议改法**：忠实补顺为「不融合的即时算子每做一小步运算，就得把整块张量从仓库拉到工厂操作台，再运回仓库才启动下一步！」，并在 `act3/cut.json` 将 `cap[6..7]` 重切为 3 条（每条 `<= 4.2s`）。

### 4. L06 Act 3 s04 · `profiling_manual_vs_fused_gelu_reveal`（`frames=2182`）
- **命中项**：`cap[0]` `[42, 371)`（`5.48s`, 9字, `1.64cps`, `en=12w`）
- **原 `tts` 压缩过短**：`Pull up the PyTorch profiler on manual gelu, and the mystery vanishes immediately.`
- **`sub` 现状**：`拉出剖析表真相大白！`
- **建议改法**：补齐为「对手动版 manual gelu 拉出 PyTorch 剖析表，谜底瞬间大白！」，并在 `act3/cut.json` 将 `cap[0]` 起帧提前至 `0..15` 并按需拆为 2 条。

### 5. L06 Act 3 s06 · `global_thread_index_and_bounds_guard`（`frames=1944`）
- **命中项**：`cap[3]` `[604, 1134)`（**`8.83s`**, 11字, `1.25cps`, `en=19w`, `zh/en=0.58`）
- **原 `tts` 语序错位/漏翻**：`When any thread wakes up inside the grid, it computes its unique flat index through CUDA's foundational coordinate equation:`（中文把「算出全局平坦下标 i」拖到 `cap[5]`，导致 `cap[3]` 仅 11 字冻结 8.83 秒！）
- **`sub` 现状**：`...线程醒来第一行黄金公式，就是用块号 blockIdx.x 乘块宽 blockDim.x 再加块内线程号 threadIdx.x，算出全局平坦下标 i！...`
- **建议改法**：改回与英文同步语序：「网格里任意线程醒来后，先用 CUDA 的基础坐标公式算出自己唯一的平坦下标：i 等于 blockIdx.x 乘 blockDim.x 再加 threadIdx.x！」，并按 `word-timings.json` 重切 `cap[3..5]`（同时将 `cap[0]` 起帧 `45` 顺手拉近至 `0..15`）。

### 6. L06 Act 3 s07 · `register_fusion_inside_gelu_cu`（`frames=2059`）
- **命中项**：`cap[2]` `[966, 1304)`（`5.63s`, 11字, `1.95cps`, `en=16w`, `zh/en=0.69`）；相邻 `cap[1]` `[431, 966)`（`8.92s`, `en=23w`）亦漏译过渡句
- **原 `tts` 漏翻句**：
  - `cap[1]` 漏译 `Without ever touching HBM again, the SM`
  - `cap[2]` 漏译精确常数 `0.044715`（压成「乘系数」3 字导致 5.63s 仅 11 字）
- **`sub` 现状**：`...in[i] 从 HBM 抓入一个浮点数放进私有寄存器，随后三次方、乘系数、加本身、...`
- **建议改法**：补齐为「in[i] 从 HBM 抓入一个浮点数放进私有寄存器，全程不再碰一次 HBM，SM 直接求三次方、乘 0.044715、加 x、」，并重切 `cap[1..2]` 为 3–4 条。

### 7. L06 Act 3 s10 · `load_inline_jit_compilation_pipeline`（`frames=2028`）
- **命中项**：`cap[3]` `[859, 1255)`（`6.60s`, 14字, `2.12cps`, `en=18w`）；相邻 `cap[4]` `[1255, 1803)` 达 `9.13s`
- **原 `tts` 漏翻参数**：`and build folder var slash cuda gelu.`（完全漏译）
- **`sub` 现状**：`...一句 C++ 函数声明与 -O2 优化标志，后台便自动唤起 nvcc 编译出动态库并绑定为 Python 函数。...`
- **建议改法**：补齐「一句 C++ 前向声明、-O2 编译标志以及构建目录 var/cuda_gelu，」，并在 `act3/cut.json` 分别将 `cap[3]` 与 `cap[4]` 拆成 2 条（同时将 `cap[0]` 起帧 `47` 提前至 `0..15`）。

### 8. L06 Act 4 s05 · `masked_block_load_and_exponential_tanh`（`frames=2035`）
- **命中项**：`cap[3]` `[837, 1167)`（`5.50s`, 10字, `1.82cps`, `en=14w`, `zh/en=0.71`）
- **原 `tts` 漏翻从句**：`Pointer arithmetic x ptr plus offsets builds an entire block of global addresses, and`（压成 10 字「随后执行指针向量加法」）
- **`sub` 现状**：`...随后执行指针向量加法 tl.load(x ptr + offsets, mask=mask) 整块拉进片上；...`
- **建议改法**：补齐为「随后用指针算术 x ptr + offsets 构造一整块全局地址，再由 tl.load 按掩码把整块拉进片上；」，并重切 `cap[3..4]`。

### 9. L06 Act 4 s07 · `python_on_gpu_illusion_q`（`frames=1852`）
- **命中项**：`cap[0]` `[30, 421)`（`6.52s`, 14字, `2.15cps`, `en=17w`）
- **原 `tts` 漏翻定语从句**：`Right at that moment in class, a student asked the exact question that unlocks how Triton really works.`（漏译 `that unlocks how Triton really works`）
- **`sub` 现状**：`看到这里，台下同学立刻举手发问：`
- **建议改法**：补齐为「讲到这里，台下同学立刻问出了直击 Triton 底层原理的关键问题：」，并在 `act4/cut.json` 将 `cap[0]` 拆为 2 条。

### 10. L06 Act 4 s08 · `ptx_virtual_isa_and_register_anatomy`（`frames=2016`）
- **命中项**：`cap[2]` `[596, 947)`（`5.85s`, 8字, `1.37cps`, `en=15w`, `zh/en=0.53`）
- **原 `tts` 漏翻核心句**：`Looking at the PTX reveals that our Python code was a specification for the compiler:`（压成 8 字「打开文件真相大白：」冻结 5.85s）
- **`sub` 现状**：`...打开文件真相大白：「线程块」抽象已被编译器彻底拆解还原为单线程指令流！...`
- **建议改法**：补齐为「打开 PTX 才看清，我们的 Python 代码其实只是给编译器的规格说明：」，并在 `act4/cut.json` 拆为 2 条（同时将 `cap[0]` 起帧 `53` 前移至 `0..15`）。

### 11. L06 Act 6 s02 · `numerical_stability_subtracting_row_max`（`frames=1802`）
- **命中项**：`cap[2]` `[457, 827)`（`6.17s`, 11字, `1.78cps`, `en=19w`, `zh/en=0.58`）
- **原 `tts` 漏翻独立问句**：`Why not compute exp of X over sum of exp of X directly?`（整句漏译！）
- **`sub` 现状**：`...拿第二行 [0, 0, 100] 试算，若直接求 e 的 100 次方，...`
- **建议改法**：补齐为「为什么不能直接算 exp(x) 除以 sum(exp(x))？因为直接求 e 的 100 次方，」，并在 `act6/cut.json` 将 `cap[2]` 拆为 2 条。

### 12. L06 Act 6 s05 · `row_stride_pointer_arithmetic_2d`（`frames=1951`）
- **命中项**：`cap[0]` `[49, 547)`（`8.30s`, 17字, `2.05cps`, `en=12w`）
- **原 `tts` 漏翻+起帧晚**：`Trace the two-dimensional pointer arithmetic inside triton softmax kernel, following Triton's fused-softmax tutorial.`（漏译 `inside triton softmax kernel, following Triton's fused-softmax tutorial` 且起帧 `49` 偏晚）
- **`sub` 现状**：`再看二维矩阵在平坦显存里的指针寻址。`
- **建议改法**：补齐为「对照 Triton 官方融合 Softmax 教程，追踪核函数里二维矩阵的指针寻址。」，将 `cap[0]` 起帧拉回 `0..15` 并拆成 2 条。

### 13. L06 Act 7 s01 · `baby_tiling_iterative_row_sum_kernel`（`frames=1829`）
- **命中项**：`cap[7]` `[1023, 1410)`（`6.45s`, 13字, `2.02cps`, `en=16w`）
- **原 `tts` 漏翻从句**：`Picture four threads initializing an on-chip accumulator to zero: tile zero loads three, one, four, one,`（漏译 `initializing an on-chip accumulator to zero`）
- **`sub` 现状**：`...比如 4 条线程先读入 [3,1,4,1]，...`
- **建议改法**：补齐为「想象 4 条线程先把片上累加器初始化为零：第 0 块先读入 [3,1,4,1]，」，并在 `act7/cut.json` 将 `cap[7]` 拆为 2 条。

### 14. L06 Act 7 s07 · `ninety_vs_fifty_four_blocks_l2_swizzling_reveal`（`frames=2432`）
- **命中项**：`cap[0]` `[0, 321)`（`5.35s`, 10字, `1.87cps`, `en=13w`）
- **原 `tts` 压缩过短**：`Tally up the unique strips entering L2 cache, and the difference is dramatic!`
- **`sub` 现状**：`算清共享边长高下立判！`
- **建议改法**：补齐为「数清真正进 L2 缓存的独立分条数量，差距瞬间高下立判！」，拆为 2 条或保证 `cps >= 3.0`。

### 15. L06 Act 7 s08 · `assembling_flashattention2_for_assignment2`（`frames=2703`，同镜双命中！）
- **命中项 A**：`cap[0]` `[0, 337)`（`5.62s`, 12字, `2.14cps`, `en=10w`）
- **命中项 B**：`cap[10]` `[1870, 2187)`（`5.28s`, 10字, `1.89cps`, `en=7w`）
- **原 `tts` 偏简略**：
  - `cap[0]`：`Step back now, and notice that our entire progression today,` → 补齐为「现在退后一步看，今天一路递进攒齐的三块拼图：」（可拆 2 条或保证 `cps >= 3.2`）
  - `cap[10]`：`rescales running row maxima and denominators online,` → 补齐为「在线动态重标定行最大值与分母累加和、」（`cps >= 3.0`）。

### 16. L06 Act 7 s11 · `percy_grand_synthesis_single_gpu_mastery`（`frames=2284`）
- **命中项**：`cap[5]` `[1283, 1696)`（`6.88s`, 12字, `1.74cps`, `en=13w`）；相邻 `cap[4]` `[878, 1283)`（`6.75s`）亦漏译 `thirty-two-thread warps`
- **原 `tts` 漏翻并列分句**：`Benchmarking charts scaling, profiling exposes kernel launches, and PTX reveals exact register execution.`（完全漏译「PTX 揭示精确寄存器执行」且把 3 分句压成 12 字停 6.88s！）
- **`sub` 现状**：`...32 路存储体、缓存行与陡峭的存储层级。我们用测速与剖析照亮黑盒，...`
- **建议改法**：补齐为「32 线程束、共享内存存储体，以及片上 SRAM 与远端 HBM 间的带宽断崖。测速绘出缩放规律，剖析照出核函数发射，PTX 揭示精确寄存器执行；」，并按 `word-timings.json` 将 `cap[4..5]` 重切为 3–4 条。

---

## 二、P1 [Blocking · 全片实锤整句/从句漏翻与片头空窗（7 镜），建议本轮一并补齐]

| 幕/镜 | `scene.id` | 原 `cap[i]` 帧段与现状 | 漏翻/问题详情 | 建议补译与切分 |
| :--- | :--- | :--- | :--- | :--- |
| Act 1 s04 | `execution_hierarchy_threads_blocks_grids` | `cap[8]` `[1435,1954)` `8.65s` 29字 `en=22w` | 漏翻主句 `those three core levels anchor every kernel.` | 补「但这三层核心抽象仍是每个核函数的基石。」并拆成 2 条 |
| Act 1 s05 | `why_thread_blocks_exist` | `cap[9]` `[1617,2094)` `7.95s` 22字 `en=18w` | 漏翻尾段 `and intra-block synchronization.` 并拉长 7.95s | 补「正是把协作线程锁进同一个 SM，借本地共享内存与块内同步高速交换数据！」并拆成 2 条 |
| Act 2 s08 | `cutlass_kernel_names_decode_the_algorithm` | `cap[0]` 起帧 `62`（首词 `0`），**片头空窗 `62f` (`1.03s`)** | 片头字幕延迟超 1 秒 | 将 `cap[0]` 起帧拉回 `0..12` 并顺校前段切分 |
| Act 4 s06 | `triton_interpret_debugging_vs_speed_trap` | `cap[5]` `[1253,1825)` **`9.53s`** 30字 `en=28w` | **整句转折漏翻**：`whereas JIT mode compiles native GPU code that runs nearly as fast as built-in PyTorch.` | 补「而 JIT 模式会编译原生 GPU 代码，速度几乎追平内置 PyTorch。」并拆成 2 条 |
| Act 5 s07 | `why_subtle_gaps_remain_among_fused_four` | `cap[7]` `[1518,2051)` `8.88s` 27字 `en=20w` | **独立尾句漏翻**：`Yet all four captured the overwhelming majority of the fusion speedup.` | 补「但四者都吃下了算子融合的绝大部分加速红利。」并拆成 2 条 |
| Act 6 s06 | `softmax_mask_padding_trap_q` | `cap[0]` `[39,510)` `7.85s` 20字 `en=24w` | 漏翻 `that catches almost everyone the first time they write a reduction kernel.` | 补「加载整行数据时，藏着一个几乎所有初写归约核函数的人都会踩的精妙数值陷阱！」并拆成 2 条 |
| Act 7 s05 | `triton_matmul_2d_pointers_and_epilogue_fusion` | `cap[6]` `[1268,1780)` `8.53s` 24字 `en=17w` | 漏翻 `and advance both stride pointers!` 并停 8.53s | 补「一句 tl.dot(a, b) 唤醒硬件张量核累加进 acc，再同步推进两套步长指针！」并拆成 2 条 |

> 顺带微调（可选，起帧略偏晚 `47–54f`）：Act 2 s09 (`47f`)、Act 3 s02 (`48f`)、Act 3 s05 (`53f`)、Act 4 s09 (`54f`)、Act 6 s11 (`52f`)，有余力可一并将 `cap[0]` 起帧前移至 `0..15`。
