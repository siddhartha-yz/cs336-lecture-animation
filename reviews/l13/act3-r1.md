# L13 Act 3 多模态审片报告（Round 1）

- **讲次 / 幕号**：`l13` · Act 3（`shared_crawl` – `permissions_per_item`）
- **审查分支 / 提交**：`feat/l13-40m-act3` @ `32dcd3f`
- **审片母片**：`local/renders/l13/l13-40m-act3.mp4`（`23M`，1080p60，`25,231f`，`420.5167s` video / `420.5160s` AAC，`start_time=0.000000`，AV Δ `0.7ms`）
- **审查结论**：**REQUEST_CHANGES（1 Blocking / 0 Non-blocking）**

## 1. 静态门禁与时钟核验

- **Diff 边界**：`git show --stat 32dcd3f` 仅改动 `lectures/l13/src/acts/act3/` 下 8 个文件，零越界修改。
- **3B1B 配色宪法**：`python3 pipeline/check_palette.py lectures/l13` — **0 errors**。
- **防回归红线**：`python3 pipeline/check_guardrails.py --strict-sub-coverage lectures/l13` 与 `intake/l13` — **0 errors, 0 warnings**。
- **时钟锁帧**：12 镜与 `voice-manifest.json` 100% 精确对齐，`25,051 + 180 (which_archive hold) = 25,231f`，AV Δ `0.7ms`。
- **连续浮点运动审计**：`Math.round/floor/ceil` 检出 0 处。

## 2. 多模态像素实审（15 关键帧）

其余 11 镜（含 Common Crawl `≈2B pages`、Crawl frontier、`which_archive` 提问窗 `PREHOLD`/`HOLD` 零抢跑、WARC→Trafilatura/Resiliparse、Wikipedia 67M、GitHub/GH Archive/Software Heritage、arXiv `1810.04805` 逐项许可）全部干净无瑕；唯独第 8 镜 `snapshot_can_lag` 存在 1 处左侧标签越界压边框：

## 3. 问题清单

### 必须修 [Blocking]
1. **第 8 镜 `snapshot_can_lag` 左侧双语标签撞击时间轴盒左边框（`lectures/l13/src/acts/act3/encyclopedia.ts:63-66`）**：
   - **现象**：抽帧 `08_snapshot_can_lag.png` 中，`在线修订 · Live revision` 尾字母 `n` 贴压在上方青色矩形左竖边（`left = 568`）上，下方 `存档副本 · Archived copy` 尾字母 `y` 直接穿入下方青色矩形左竖边内部。
   - **根因**：`term(g,'在线修订','Live revision',231,liveY-33,31)` 与 `term(g,'存档副本','Archived copy',231,dumpY-33,30,...)` 左起点 `x=231` 且字号 `30–31px`，行宽约 `345–355px`，右端到达 `x ≈ 576–586 > left(568)`。
   - **明确改法**：将 `encyclopedia.ts:63-66` 四行左侧标签的 `x` 从 `231/232` 左移至 `170`（同时可微调字号至 `27–28px`，或把左边框 `left` 保持 `568`），确保文字右端距 `left=568` 留足 `>= 40px` 净空。无需动音频、时钟或字幕。

### 可选优化 [Non-blocking]
- 无。
