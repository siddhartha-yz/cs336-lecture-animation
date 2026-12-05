# L08 Act 4（Issue #123 · `feat/l08-40m-act4` @ `7c4db15`）R1 多模态审片报告

- **审查对象**：`feat/l08-40m-act4` @ `7c4db15`（目标合并分支 `feat/l08-40m-scaffold`）
- **审片母片**：`local/renders/l08/l08-40m-act4.mp4`（`25M` · `1920×1080` 60fps · `24,804f` = `24,624f` 口播 + `180f` 思考窗 · `413.4000s` · `start_time=0.000000` · AV 差 `0.0ms`）
- **审查结论**：**REQUEST_CHANGES（2 处极轻微单字折行孤字 Blocking，仅需切分 `act4/cut.json` 两条字幕并重渲，12 镜画面美术与动画零缺陷！）**

---

## 1. 代码边界、锁帧与全套门禁核验

1. **目录与变更边界**：`git diff --stat origin/feat/l08-40m-scaffold..7c4db15` 仅改动 `lectures/l08/src/acts/act4/` 下 9 个文件，零越界改动。
2. **音画锁帧与防回归门禁**：
   - 12 镜口播帧数与 `intake/l08/voice-manifest.json` 100% 一致（`24,624f`），`s08` 提问镜完整保留 `holdFrames: 180`（3.0s 静默思考窗，实渲金色倒计时圆弧无抢跑）。
   - `check_palette.py` **0 errors**；主干 `check_guardrails.py --strict-sub-coverage` **0 errors, 0 warnings**；`act4/*.ts` 零 `Math.round`/`Math.floor`；`check-40m-act.mjs 4` **0 unexpected hard cuts**。
3. **12/12 全镜视觉实审**：全部 12 镜（GeLU 非线性屏障、Megatron 列切行切、共轭 `f/g` 自动微分、多头按头切分含画面补出的 `逐卡复制 · LayerNorm / MoE router`、NVLink 8 卡悬崖、PyTorch 显存驼峰、`34 sbh + 5 as²b`、TP `10 sbh` 铁底、SP 序列并行、SP `g/ḡ` 共轭翻转、选择性重算四阶段柱状图、1M 上下文与 256 专家衔接）视觉构图、配色、留白与呼吸感均达到极高水准，**动画代码无需任何改动**。

---

## 2. 必须修 [Blocking]（2 处单字折行孤字，仅改 `act4/cut.json`）

1. **[Blocking · 画面/字幕排版] `s08 tp_10sbh_unsharded_floor_question` · `04:36.6–04:44.0`（`cap[8]` `[1759, 2023)` 及随后 3.0s 静默思考窗）**
   - **实渲现象**：字幕 `怎样才能不增加一字节额外通信量，把这最后 10 s b h 也干净利落地除以 T 呢？` 宽度比单行安全宽度多出 1 字符，导致**单个问号 `？` 孤立掉到第二行居中**，且在 3.0 秒静默思考窗内全程定格显示，视觉违和明显。
   - **修改建议**：仅在 `lectures/l08/src/acts/act4/cut.json` 中（**不动 `intake/l08/narration.json`、不动音轨与总帧数**）按 `word-timings.json` 将 `cap[8]` 从逗号处拆为两条单行字幕：
     - `怎样才能不增加一字节额外通信量，`
     - `把这最后 10 s b h 也干净利落地除以 T 呢？`（22 字单行居中，思考窗配合上方金色 `10 sbh / T ?  ΔComm = 0?` 观感完美）

2. **[Blocking · 画面/字幕排版] `s11 selective_recompute_34sbh_over_t_bound` · `06:02.0–06:07.4`（`cap[3]` `[609, 933)`）**
   - **实渲现象**：字幕 `紧接着只针对圆括号里第二项那团二次方膨胀但重算极便宜的 Softmax 注意力图` 同理宽出 1 字符，导致**单个「图」字孤立掉到第二行居中**。
   - **修改建议**：仅在 `lectures/l08/src/acts/act4/cut.json` 中按 `word-timings.json` 将 `cap[3]` 拆为两条单行字幕：
     - `紧接着只针对圆括号里第二项`
     - `那团二次方膨胀但重算极便宜的 Softmax 注意力图`

---

## 3. 可选留档 [Non-blocking]

- **关于第 40 镜（`s04`）备注**：严守不擅动 `intake/` 定稿，同时在画面下方清晰补出 `逐卡复制 · LayerNorm / MoE router` 同步词帧，处理非常得体，**无需改动**。
- **其余长条字幕核查**：已抽检全幕其余最宽字幕（`s01 cap[3]`、`s03 cap[8]`、`s08 cap[1]`、`s09 cap[5]`），均稳稳单行居中无折行孤字。修完上述 2 处切分并重渲 `l08-40m-act4.mp4` 后，即可秒过 R2 复审！
