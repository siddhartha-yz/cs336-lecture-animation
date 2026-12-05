# L13 Act 2 多模态审片报告（Round 1）

- **讲次 / 幕号**：`l13` · Act 2（`copy_in_hand` – `license_clock`）
- **审查分支 / 提交**：`feat/l13-40m-act2` @ `d90eeea`
- **审片母片**：`local/renders/l13/l13-40m-act2.mp4`（`24M`，1080p60，`24,186f`，`403.1000s` video / `403.1000s` AAC，`start_time=0.000000`，AV Δ `0.0ms`）
- **审查结论**：**REQUEST_CHANGES（1 Blocking / 0 Non-blocking）**

## 1. 静态门禁与时钟核验

- **Diff 边界**：`git show --stat d90eeea` 仅改动 `lectures/l13/src/acts/act2/` 下 7 个文件，零越界修改。
- **3B1B 配色宪法**：`python3 pipeline/check_palette.py lectures/l13` — **0 errors**。
- **防回归红线**：`python3 pipeline/check_guardrails.py --strict-sub-coverage lectures/l13` 与 `intake/l13` — **0 errors, 0 warnings**。
- **时钟锁帧**：12 镜与 `voice-manifest.json` 100% 精确对齐，`24,006 + 180 (index_or_substitute hold) = 24,186f`，AV Δ `0.0ms`。
- **连续浮点运动审计**：`Math.round/floor/ceil` 检出 0 处。

## 2. 多模态像素实审（15 关键帧）

其余 11 镜（含 `06` `17 U.S.C. § 107` 暖纸法条卡、`07` Google Books 提问窗 `PREHOLD`/`HOLD` 零抢跑、`11` Bartz v. Anthropic / Kadrey v. Meta、`12` Reddit 条款时间线）全部干净无瑕；唯独第 10 镜 `complaint_and_copy` 存在 1 处边框穿字重影：

## 3. 问题清单

### 必须修 [Blocking]
1. **第 10 镜 `complaint_and_copy` 过渡段边框穿字（`lectures/l13/src/acts/act2/cases.ts:90`）**：
   - **现象**：抽帧 `10_complaint_and_co.png`（`toBartz ≈ 0.5` 过渡中段）中，`输出 · Output` 面板底边青色横线水平穿过 `诉方主张 · Allegation` 与 `Pending at lecture` 文字正中。
   - **根因**：`yOutput = mix(472, 353, toBartz)` 按 `toBartz` 匀速上移，而第 90 行 `yStatus = mix(694, 506, 1 - leave(toBartz))` 提前在前半程就到达 `506`（此时 `yOutput + h ≈ 517.5`），导致上下两行短暂交叉压线。
   - **明确改法**：将 `cases.ts:90` 改为 `const yStatus = mix(694, 506, toBartz);`，使 `yStatus` 与 `yOutput` 同步移动（全程保持 `yStatus - (yOutput + h) >= 48px`，完全避开面板底边与珊瑚色括号）。无需动音频、时钟或字幕。

### 可选优化 [Non-blocking]
- 无。
