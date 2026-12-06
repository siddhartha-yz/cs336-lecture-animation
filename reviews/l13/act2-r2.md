# L13 Act 2 多模态复审报告（Round 2）

- **讲次 / 幕号**：`l13` · Act 2（`copy_in_hand` – `license_clock`）
- **审查分支 / 提交**：`feat/l13-40m-act2` @ `b854523`（对比 R1 `d90eeea`）
- **审片母片**：`local/renders/l13/l13-40m-act2.mp4`（`24M`，1080p60，`24,186f`，`403.1000s` video / `403.1000s` AAC，`start_time=0.000000`，AV Δ `0.0ms`）
- **审查结论**：**REQUEST_CHANGES（1 Blocking / 0 Non-blocking）**

## 1. R1 阻塞项与过渡段复核（`s10` 40% / 55% / 70% / 85%）

- **已解决**：`s10` 40% / 70% / 85% 中 `Output` 面板底边青线不再穿过 `诉方主张 · Allegation` 与 `Pending at lecture`。
- **新发现的过渡交叉（`act2_s10_55.png`）**：因 `yStatus` 改为按 `toBartz` 全程慢滑，在 `toBartz ≈ 0.55` 时 `yStatus ≈ 590` 尚未滑离 `y = 603`，而 `Bartz v. Anthropic PBC` 已通过 `enter(toBartz) = ease((t - 0.51) / 0.49)` 在 `y = 603` 淡入，导致 `诉方主张 · Allegation` 与下方 `Bartz v. Anthropic PBC` 出现约 15 帧短暂叠字。

## 2. 精确根因与一步根治方案

- **根因**：`art.ts:18-19` 中 `leave(t)` 在 `[0, 0.49]` 完成退场/腾挪，`enter(t)` 在 `[0.51, 1.0]` 进场；原版只把 `yStatus` 绑在 `1 - leave(toBartz)` 而漏绑了 `yOutput`，R2 把 `yStatus` 降回 `toBartz` 反而使它滞留到了 `0.51` 之后。
- **一步根治（`lectures/l13/src/acts/act2/cases.ts:89-90`）**：让 **`yOutput` 与 `yStatus` 同步使用 `shift = 1 - leave(toBartz)`**：
  ```ts
  const shift = 1 - leave(toBartz);
  const first = mix(1,.24,toBartz), yOutput = mix(472,353,shift);
  const yStatus = mix(694,506,shift);
  ```
  数学保证：
  - `toBartz ∈ [0, 0.49]`：`Bartz` 透明度严格为 `0`；`yOutput` 与 `yStatus` 同步上移，始终保持 `yStatus - (yOutput + 105) >= 48px`（零压边框）；
  - `toBartz ∈ [0.51, 1.0]`：`yOutput=353` 与 `yStatus=506`（底线 `552`）已完全停稳，再由 `Bartz v. Anthropic PBC` 在 `y=603` 干净淡入（间隔 `51px`，零叠字）。

## 3. 问题清单

- **Blocking**：仅上述 `cases.ts:89-90` 同步 `shift = 1 - leave(toBartz)`（无需改音频/时钟/字幕，单镜增量重渲即可送 R3）。
- **Non-blocking**：无。
