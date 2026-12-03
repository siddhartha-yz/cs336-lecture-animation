# L11 分镜 · 小模型选的学习率，大模型还能用吗？从缩放定律到 Muon 与 μP

**成片主线**：一根垂线跟着观众走——最初用来问较宽模型的谷底在哪，接着用来读同算力的散点和同预算的损失，最后回到小模型选中的学习率。曲线的横坐标一变，先移除旧刻度，再切换单位。原录取材见同幕时间；正片目标 44 分钟，不用原录秒数充当正片时钟。

**舞台与材质**：1920×1080，正文纯黑 `#000000`，3B1B 16+1 色板。A 类无字点、条、矢量及面积为实心，`fillOpacity: 0.78~0.92`，1–1.5px 白色锐边；B 类载字的模型、矩阵与词元单元为直角琉璃，`fillOpacity: 0.32~0.40`，`2px` 饱和色边、`#FFFFFF` 白字。青色实点表示实测，紫色异线型表示另一配置，金色游标表示当前条件，虚线表示拟合，空心表示未测。灰色只画细轴；不聚焦的同组对象降到 0.18。零圆角卡片、零 3D 立方体、零汉字描边动画。

**画面读法**：稳定帧装置占安全区宽 48%–92%、高 38%–86%；公式与物件在 y≤890，底部 y=930–1060 只给中文逐句字幕。中文用 Noto Serif CJK SC，英数用 Computer Modern；坐标与标签至少 20px，出处至少 18px。下列双语锚点随对象出现，同屏非公式中文不超过 20 字。整字轻微上浮淡入，不把旁白再排一遍。推导始终让左边的几何量和右边的式子一起变。

**同一帧钟**：以签核配音的 `voice-manifest.json` 确定每镜整数帧数，以 `intake/l11/word-timings.json` 的词首驱动位移与换数，60fps 下误差不超过 ±9f。跨镜延续同一图元的姿态；异构图形才做图元感知叠化，密文先隐后现。连续轨迹用浮点 `mix/ease`，不把坐标取整，缩放只改 transform。提问口播时不出倒计时；最后一个问句字幕跨过整段思考窗。所有图表按下文指向的原数据重绘；定性几何只表达运算关系，不加伪造读数。

**纸面调度**：全片五次，镜 16、32、46、67、81。只截下文指定的论文原图、原表或原式，纸边 1px #C8C6BE，右下角仅署作者、年份，不上图号。先退纸回黑，再进入下一镜；以两次纸面之间的完整口播计算间隔，不把纸面所在镜的时间算进去。

## Act 1 · 怎样让谷底不动 · Holding the Minimum Still

原录 [00:00:05–00:10:05]。全幕为纯黑 #000000 暗色琉璃，不进暖纸。参照物是基础学习率的水平尺；第九镜换批量轴时明示单位。

1. **`carry_the_rate`**（Act 1.1 · `prose`）
   - **装置与动作**：同一横轴为基础学习率，两条不同宽度的损失曲线依次显影。固定小模型谷底的垂线，宽模型谷底沿横轴错开；先不标未经测量的位移量。
   - **双语锚点**：学习率 · Learning rate；宽度 · Width

2. **`after_chinchilla`**（Act 1.2 · `prose`）
   - **装置与动作**：把刚才的垂线留在右缘，沿左侧训练曲线的时间方向依次挂 Hestness、Kaplan、Chinchilla 的文献署名；到 2022 后分出 MiniCPM、DeepSeek 两支，仍指向同一个未选定的学习率。
   - **双语锚点**：缩放定律 · Scaling laws；开放模型 · Open models

3. **`small_is_not_free`**（Act 1.3 · `number`）
   - **装置与动作**：在同一参数尺上展开 9M 到 0.5B 的实测规格；目标区只保留一个空心端点。成排的复跑轨迹缩回便宜端，目标端不凭空填出几百个实验点。
   - **双语锚点**：代理模型 · Proxy；目标模型 · Target

4. **`fivefold_gap`**（Act 1.4 · `number`）
   - **装置与动作**：固定横向对数参数尺，9M、30M、70M、0.1B、0.17B、0.2B、0.5B 从原表显影；金色距离括号只跨最高代理与 2.4B 目标，标约 5×。
   - **双语锚点**：规模阶梯 · Scaling ladder；参数量 · Parameters

5. **`what_mup_changes`**（Act 1.5 · `prose`）
   - **装置与动作**：把梯子上一层展开为二维计算路径，依次照亮嵌入输出、残差加法结点、矩阵与输出头；固定残差主线，只改变支路幅度，显示增量乘以 1.4/√L。
   - **双语锚点**：嵌入 · Embedding；残差 · Residual

6. **`one_base_many_steps`**（Act 1.6 · `prose`）
   - **装置与动作**：固定基础刻度 η₀，沿同一宽度比 r 分两路显示：矩阵 η₀/r，输出头的 logits 除以 r；两路的箭头分别落到更新和读出位置，不让它们看成两次调同一旋钮。
   - **双语锚点**：基础学习率 · Base rate；层步长 · Layer rate

7. **`where_is_the_minimum`**（Act 1.7 · `question`）
   - **装置与动作**：锁住比较尺与各条曲线的纵向偏移；遮去最低点附近的一小段，只露两侧坡面，横轴上保留可移动的空心定位线，落音前不揭晓谷底。
   - **双语锚点**：谷底位置 · Minimum location；基础学习率 · Base rate
   - **静默窗**：保留横向寻谷尺与末句字幕。口播期间不显示圆弧；落音后从 `row.frames` 起才挂载 `#FFD43B` 金色倒计时圆弧，`holdFrames: 180`（180f，3.0s），走完才揭晓。

8. **`minicpm_aligned_minima`**（Act 1.8 · `reveal`）
   - **装置与动作**：沿刚才的遮口逐条补全原报告学习率曲线，用一条 x=10⁻² 垂线穿过各谷底附近；小模型偏移保留，纵轴不做逐线归一化。
   - **双语锚点**：共用步长 · Shared base rate；损失 · Loss

9. **`batch_is_a_new_axis`**（Act 1.9 · `prose`）
   - **装置与动作**：保留选中的基础学习率作为固定条件，把旧横轴退场再标批量 B，纵轴标已读词元 D；点的颜色表示损失，不让颜色兼任第三个轴的单位。
   - **双语锚点**：批量 · Batch size；已读词元 · Tokens seen

10. **`read_the_columns`**（Act 1.10 · `prose`）
   - **装置与动作**：先沿单列扫光，固定 B；游标在一个 D 刻度处停下，再沿横向切片把各列同高度的真实损失送入旁侧剖面；最低处下接同一 B 轴。
   - **双语锚点**：同一次训练 · One run；等数据切片 · Fixed data

11. **`batch_by_loss`**（Act 1.11 · `number`）
   - **装置与动作**：三种尺寸的切片最低点先各自留痕，再按其目标损失映射到同一双对数轴；固定左小右大的损失刻度，向左上扫，不倒置纵向批量。
   - **双语锚点**：目标损失 · Target loss；临界批量 · Critical batch

12. **`two_knobs_one_budget`**（Act 1.12 · `prose`）
   - **装置与动作**：一束投影从目标损失读回 B，另一条从共用垂线读回 η₀；二者沿原坐标淡出，保留未分配的训练预算 C，把它送到下一镜的序列轴起点。
   - **双语锚点**：参数 · Parameters；词元 · Tokens

## Act 2 · 一条训练轨迹，多个终点 · One Run, Many Endpoints

原录 [00:10:05–00:22:34]。前半幕锁住同一条训练进度轴，后半幕换成非嵌入训练算力。星号在设置图表示实际配置，在验证图表示实测损失。

13. **`cosine_has_an_endpoint`**（Act 2.1 · `prose`）
   - **装置与动作**：同一起点画两条余弦，序列刻度固定在 4M 和 8M；游标停在 4M，量两条曲线不同的高度。端点可同列，不能把短跑的低学习率粘到长跑中途。
   - **双语锚点**：训练时限 · Horizon；余弦 · Cosine

14. **`restarts_add_up`**（Act 2.2 · `prose`）
   - **装置与动作**：把上镜两条横向序列带的长度竖直对齐，再扩成长度等差的带阵；固定单位长度，沿各带逐段累加 1+…+k，不把这条成本关系画成关于模型参数量的平方律。
   - **双语锚点**：重复前缀 · Repeated prefix；累计开销 · Cumulative cost

15. **`trapezoid_three_phases`**（Act 2.3 · `number`）
   - **装置与动作**：固定原点、预热终点和峰值 η，沿平台向右延伸；末端用独立的水平括号量衰减所占的训练比例，用竖线量终值占峰值的比例，二者不共用百分比标尺。
   - **双语锚点**：预热 · Warmup；恒定 · Stable；衰减 · Decay

16. **`restart_from_the_plateau`**（Act 2.4 · `reveal`）
   - **装置与动作**：在同一平台焊住检查点，先出短尾，再从原位的稳定检查点伸长平台、分出长尾；共享段只保留一根，禁止从已衰减的终点续接。两尾末端各存一个实心测量点。
   - **双语锚点**：稳定检查点 · Stable checkpoint；分支 · Branch
   - **文献切面**：`#F2F1EC` 暖纸只在本镜切入一次；MiniCPM，WSD 不同终点共用稳定段的原图（论文图 15）。截窗沿上镜的参照尺就位，回黑后保留同一读数。角署：Hu et al., 2024。

17. **`the_late_drop`**（Act 2.5 · `prose`）
   - **装置与动作**：把学习率曲线压成上方小轨，下方画对应的真实损失曲线；两层共用训练进度游标，越过衰减起点才出现陡降，保留余弦基线到终点。
   - **双语锚点**：退火 · Annealing；终点损失 · Final loss

18. **`envelope_and_joint_fit`**（Act 2.6 · `prose`）
   - **装置与动作**：从两条末端扩出多个模型的真实损失轨迹，先沿最低边显出包络，再以同一批终点定位联合拟合；让两条拟合各自延至观测边界，向外只用虚线。
   - **双语锚点**：下包络 · Lower envelope；联合拟合 · Joint fit

19. **`deepseek_lets_rates_move`**（Act 2.7 · `prose`）
   - **装置与动作**：留住算力预算标尺，模型标签换为 DeepSeek LLM；横向学习率、纵向批量铺为二维实测格，逐格填入同一预算下的终点损失。尺度切换用切片，不把不同预算颜色拼一格。
   - **双语锚点**：联合搜索 · Joint sweep；算力预算 · Compute budget

20. **`fit_near_optima`**（Act 2.8 · `number`）
   - **装置与动作**：在格网最优值外圈出相对误差 0.25% 区域，圈内点保持实心，外推线为虚线；将同一组点分别投给 B 与 η 两块共用 C 轴的图，7B、67B 的实际配置再落星号。
   - **双语锚点**：近优区 · Near optimum；实跑配置 · Actual setting

21. **`a_column_of_rates`**（Act 2.9 · `question`）
   - **装置与动作**：暂停在同一 C 窄带，把多行实测点同时照亮；在图旁展开原网格纵向离散档位，保持点的原高，按下拟合线亮度而不移动它。
   - **双语锚点**：同一预算 · Same compute；散布 · Spread
   - **静默窗**：保留同算力竖切片与末句字幕。口播期间不显示圆弧；落音后从 `row.frames` 起才挂载 `#FFD43B` 金色倒计时圆弧，`holdFrames: 180`（180f，3.0s），走完才揭晓。

22. **`budgets_hide_model_size`**（Act 2.10 · `reveal`）
   - **装置与动作**：从切片中分出不同 M 与 D 的矩形，其面积 C 不变；再恢复近优带的宽度与离散的候选刻度。模型大小是桥本的解释，带宽和网格则分别用图例识别。
   - **双语锚点**：单词元算量 · FLOPs per token；词元数 · Tokens

23. **`two_decays_one_isoflop`**（Act 2.11 · `number`）
   - **装置与动作**：沿词元进度依次落下两级台阶（η/η峰：1→0.316→0.1），到固定预算末端取样；保留 C，在下方以非嵌入算量/词元为横轴画出该预算的损失谷。
   - **双语锚点**：分段降速 · Multistep decay；等算力 · IsoFLOP

24. **`stars_outside_the_fit`**（Act 2.12 · `prose`）
   - **装置与动作**：换成验证集比特/字节纵轴，从小跑空心点拟合出外推轨迹，再落两颗独立实跑星；只在星与预测之间画短差距，勿沿用上一图学习率的纵轴。
   - **双语锚点**：外推 · Extrapolation；验证损失 · Validation loss

## Act 3 · 开放模型究竟在选什么 · What the Reports Actually Choose

原录 [00:22:34–00:30:29]。专家池、损失预测和架构比较依次出现。每次先固定决定的条件，再画报告用于做选择的那条读线。

25. **`qwen_reuses_a_search`**（Act 3.1 · `prose`）
   - **装置与动作**：复用上幕的两条投影线，先落在 Qwen2.5 的稠密与稀疏设置，再将同一搜索操作接到 Qwen3；固定每次搜索的输出 η、B，不给千问补画没有公开的测量点。
   - **双语锚点**：千问 · Qwen；混合专家 · Mixture of experts

26. **`count_the_active_experts`**（Act 3.2 · `prose`）
   - **装置与动作**：把稠密带拆成扁平专家列；固定一个词元及其激活支路，只从边缘添未选中的格。镜头保留已激活数和可选总数两把尺，后者增长时前者不动。
   - **双语锚点**：候选专家 · Expert pool；激活专家 · Active experts

27. **`read_sparsity_at_fixed_compute`**（Act 3.3 · `prose`）
   - **装置与动作**：原报告稀疏度曲线共用对数算力轴，固定金色竖尺先量 ΔL；转场不用旋转文字，把竖尺淡出，在 L=1.5 另起一把水平算力尺做反向读数。
   - **双语锚点**：等算力 · Fixed compute；等损失 · Fixed loss

28. **`forty_eight_is_a_ratio`**（Act 3.4 · `number`）
   - **装置与动作**：从同一组曲线引出 8、16、32、48 的稀疏比，再回映到 384 个可路由格、8 个亮格；共享专家另列，屏上只在同一分数上显示 384/8=48。
   - **双语锚点**：路由专家 · Routed experts；共享专家 · Shared expert

29. **`hunyuan_holds_sparsity`**（Act 3.5 · `number`）
   - **装置与动作**：固定上一镜专家格中亮暗比例，整体拉大；按混元等算力曲线在横轴 N_active 找谷，再将 D/N_active≈96 投回亮格，暗格不进入分母。
   - **双语锚点**：激活参数 · Active parameters；词元配比 · Token ratio

30. **`llama_changes_the_target`**（Act 3.6 · `prose`）
   - **装置与动作**：由验证损失谷转到 ARC-Challenge 的正确选项概率条和正确率刻度；让正确答案概率上升但暂不越过原领先选项，选择指针保持不动，不捏造一道新题。
   - **双语锚点**：正确选项 · Correct answer；正确率 · Accuracy

31. **`compute_to_answer_loss`**（Act 3.7 · `prose`）
   - **装置与动作**：固定算力横轴，纵轴改成正确答案 NLL/字符；沿真实缩放点追踪斜线，末值用细线送到右区同名刻度，防止把验证语料损失直接当作评测答案损失。
   - **双语锚点**：答案损失 · Answer loss；按字符 · Per character

32. **`loss_to_accuracy`**（Act 3.8 · `reveal`）
   - **装置与动作**：截取《The Llama 3 Herd of Models》真实 ARC-Challenge 双联图。沿左区读出同一答案损失，再沿右区 S 线读正确率，最后点亮同侧偏离拟合线的一组实测点；两幅图的轴向按原图保留。
   - **双语锚点**：答案损失 · Answer loss；准确率预测 · Accuracy forecast
   - **文献切面**：`#F2F1EC` 暖纸只在本镜切入一次；Llama 3，ARC-Challenge 的预测原图（论文图 4）。截窗沿上镜的参照尺就位，回黑后保留同一读数。角署：Dubey et al., 2024。

33. **`minimax_compares_attention`**（Act 3.9 · `prose`）
   - **装置与动作**：共用一条算力横轴，按 MiniMax-01 原图轮换展示三族损失包络和对应的最优参数量；外侧以三种线型标识 softmax、lightning、hybrid，不用三张无关成绩卡。
   - **双语锚点**：闪电注意力 · Lightning；混合注意力 · Hybrid

34. **`comparable_is_enough`**（Act 3.10 · `prose`）
   - **装置与动作**：把同一预算游标从左推到实测范围右缘；三条不同线型的轨迹仍各自可见，不叠成同一条。保留 hybrid 那条连到部署中的注意力层，另外两条淡退。
   - **双语锚点**：架构选择 · Architecture choice；计算范围 · Compute range

35. **`what_about_posttraining`**（Act 3.11 · `question`）
   - **装置与动作**：保留各预训练终点，在它们右边接上同一后训练括号，最终质量轴暂时空着；问句时锁住已有点，不能把预训练名次动画搬运成最终名次。
   - **双语锚点**：预训练 · Pretraining；后训练 · Posttraining
   - **静默窗**：保留未测的后训练终点与末句字幕。口播期间不显示圆弧；落音后从 `row.frames` 起才挂载 `#FFD43B` 金色倒计时圆弧，`holdFrames: 180`（180f，3.0s），走完才揭晓。

36. **`coverage_is_an_open_question`**（Act 3.12 · `prose`）
   - **装置与动作**：让覆盖范围与多样性两根虚线从预训练数据通向最终质量轴，二者均无拟合点；已有的实测点只留在预训练一侧。通过该侧的 η 和 B 转入下幕。
   - **双语锚点**：数据覆盖 · Coverage；多样性 · Diversity

## Act 4 · 把学习率和批量放在同一张图上 · Mapping the Loss Basin

原录 [00:30:29–00:41:39]。保存每个训练点的三件事：模型参数量、已读词元总数、训练终点。切片时固定前两者；汇总时每个点仍能追溯回一次训练。

37. **`choose_the_inputs`**（Act 4.1 · `prose`）
   - **装置与动作**：让同一批量轴接收三种横轴：L、C 或 D；各次保留纵轴的物理含义，换轴时先撤旧曲线。学习率那支单独接 C 或 (N,D)，不给 Kaplan 补上相同的输入。
   - **双语锚点**：目标损失 · Loss；算力 · Compute；数据量 · Data

38. **`grid_is_made_of_runs`**（Act 4.2 · `prose`）
   - **装置与动作**：固定页角的 N、D，点亮一格代表一次完整训练；实测离散点全部在位后才允许出现插值等高线。抽走一层换新 N、D，禁止把插值补点冒充实测。
   - **双语锚点**：实测点 · Measured run；等高线 · Contour

39. **`slice_one_billion`**（Act 4.3 · `number`）
   - **装置与动作**：固定 N=1B、D=100B；用平面等高线表示终点损失，左侧实时剖面代替三维曲面，批量单位为词元/步。十字游标沿横纵两轴分别移动。
   - **双语锚点**：训练配置 · Configuration；终点损失 · End loss

40. **`two_cross_sections`**（Act 4.4 · `prose`）
   - **装置与动作**：沿上镜十字线从等高面提取两条正交剖面，固定被切取的 N、D；逐点连线而非先画标准抛物线。用半透明区域标出谷底宽度，并保留周边实点。
   - **双语锚点**：固定批量 · Fixed batch；固定步长 · Fixed rate

41. **`batch_follows_the_tokens`**（Act 4.5 · `reveal`）
   - **装置与动作**：将各切片的 B 最低点按 D 对齐，同 N 同色兼用点形；保持横纵双对数尺，标出原拟合 B=0.58 D^{0.571}，不画成严格的平方根。
   - **双语锚点**：词元预算 · Token budget；最优批量 · Optimal batch

42. **`two_signs_for_the_rate`**（Act 4.6 · `number`）
   - **装置与动作**：置入 η=1.79 N^{−0.713} D^{0.307} 的排版式；先固定 D 仅放大 N，再固定 N 仅增加 D。真实点随模型大小分色，正负号各在对应口播处聚焦。
   - **双语锚点**：规模效应 · Size effect；数据效应 · Data effect

43. **`do_not_promote_a_sign`**（Act 4.7 · `prose`）
   - **装置与动作**：固定原始拟合，仅在曲线端点外拓出无点的空区；以两枚候选刻度 10⁻³、10⁻⁴ 放在独立的起始搜索尺上。换调度只撤去外推，不凭空画斜率。
   - **双语锚点**：起始范围 · Starting range；调度 · Schedule

44. **`check_transfer_to_experts`**（Act 4.8 · `prose`）
   - **装置与动作**：沿同一张 η–B 等高图在不同稀疏度间切换，空心星从拟合式来，叉号从实测最优点来，两者之间画短差距；边角显示 N_active 而非总参数。
   - **双语锚点**：预测 · Prediction；实测最优 · Measured optimum

45. **`change_the_corpus`**（Act 4.9 · `prose`）
   - **装置与动作**：保持原预测星和相同坐标范围；轮换双语语料、掺入代码、以代码为主三种原图实测轮廓，十字随低谷移动。文字标签每次只出现当前语料。
   - **双语锚点**：语料分布 · Data mix；预测偏差 · Offset

46. **`walk_the_joint_path`**（Act 4.10 · `number`）
   - **装置与动作**：在固定比例的 N–D 平面先走横、纵分步，再走同样终点的联合路径。把 Δlogη 两个带符号的贡献投到一把尺，金标最终在负侧；比较方向，不叠合两个团队的系数。
   - **双语锚点**：联合增长 · Joint scaling；净变化 · Net change
   - **文献切面**：`#F2F1EC` 暖纸只在本镜切入一次；Step Law，报告中并列的 η(N,D)、B(D) 两行原式。截窗沿上镜的参照尺就位，回黑后保留同一读数。角署：Li et al., 2025。

47. **`use_the_law_or_search`**（Act 4.11 · `question`）
   - **装置与动作**：锁住实测网格包围范围，放一枚未开始训练的目标在边缘；已有预测到目标为一条虚线，另留可测试小点位但不点亮。落音前不替学生选。
   - **双语锚点**：直接沿用 · Transfer；本地搜索 · Sweep
   - **静默窗**：保留未决的两条搜索路径与末句字幕。口播期间不显示圆弧；落音后从 `row.frames` 起才挂载 `#FFD43B` 金色倒计时圆弧，`holdFrames: 180`（180f，3.0s），走完才揭晓。

48. **`check_your_regime`**（Act 4.12 · `prose`）
   - **装置与动作**：把目标移入原网格附近时显出预测点；单独改强权重衰减时，让相同模型位置保留、设置切片换层，重新点亮少数本配方测量。交给下一幕独立调参的优化器比较。
   - **双语锚点**：适用范围 · Regime；权重衰减 · Weight decay

## Act 5 · Muon 的胜负要在哪个尺度判 · An Optimizer Changes Scale

原录 [00:41:39–00:54:45]。全幕为纯黑 #000000 暗色琉璃，不进暖纸。先换比较尺（时间、步数、样本效率），再从同一动量矩阵进入谱空间。

49. **`the_speedrun_advantage`**（Act 5.1 · `prose`）
   - **装置与动作**：将真实 nanoGPT 计时曲线放在黑底固定目标损失读线上；两种方法先后穿线，沿实耗时间轴回读用时。不臆填讲者记不清的小数目标。
   - **双语锚点**：目标损失 · Target loss；实耗时间 · Wall time

50. **`tune_the_baseline`**（Act 5.2 · `number`）
   - **装置与动作**：固定 130M 模型、C4/EN 损失横线与步数轴，把两条 AdamW 曲线叠在同一坐标：6×10⁻⁴ 与 8×10⁻³；两交点之间用水平括号量步数差，勿读成两倍墙钟时间。
   - **双语锚点**：对照方法 · Baseline；训练步数 · Steps

51. **`decay_is_not_interchangeable`**（Act 5.3 · `prose`）
   - **装置与动作**：同一衰减轴下放置 Lion 和 AdamW 两条终点损失曲线；固定小衰减竖线作第一遍对比，再各从自己的谷底读数。Lion 的星在约 0.6，不能把两星强行对齐。
   - **双语锚点**：衰减强度 · Weight decay；各自最优 · Own optimum

52. **`follow_compute_up`**（Act 5.4 · `number`）
   - **装置与动作**：在 8× Chinchilla 数据预算这一切片，钉住 AdamW=1 基准线；横轴 130M→300M→520M→1.2B，追踪 Muon 约 1.4→1.1 的端点，保留中间起伏而非强画单调直线。
   - **双语锚点**：相对加速 · Relative speedup；固定配比 · Fixed ratio

53. **`another_axis_of_scale`**（Act 5.5 · `prose`）
   - **装置与动作**：把上一图固定的 D/N 刻度单独展开；先给同一参数带分少量词元，再放入更多，参数尺保持不变。隐式正则化与容量解释只作待检验分支，不画成测量结果。
   - **双语锚点**：词元参数比 · Tokens per parameter；容量 · Capacity

54. **`ratio_check_did_not_reverse`**（Act 5.6 · `prose`）
   - **装置与动作**：把 520M 竖切片固定，沿 1、2、4、8 倍 Chinchilla 比例扫 C4/EN 损失；一侧短暂留同图各线间距。坐标已从加速比换为损失，不串读数。
   - **双语锚点**：固定模型 · Fixed model；相对位置 · Relative order

55. **`marin_publishes_the_miss`**（Act 5.7 · `reveal`）
   - **装置与动作**：按 Held 原图先画拟合范围，锁住竖向界线再依次亮起界外两次偏差和发散的叉；发散处不插值回线。更换配方用独立线型，不把修复归给某一个改动。
   - **双语锚点**：界外实测 · Held out；发散 · Diverged

56. **`momentum_is_a_matrix`**（Act 5.8 · `prose`）
   - **装置与动作**：把一张二维梯度表与上一刻动量表逐项相加，留下 Bₜ=μBₜ₋₁+Gₜ；旁边一维增益用单列格另走 AdamW 支路。矩阵边界不拆散成扁平参数串。
   - **双语锚点**：动量 · Momentum；矩阵参数 · Matrix parameter

57. **`which_directions_to_normalize`**（Act 5.9 · `question`）
   - **装置与动作**：固定输入圆与矩阵选定的右奇异方向，输出为长短不一的主轴；U、V 的朝向锚住，轴长处留空心刻度。此时不把椭圆拉回圆。
   - **双语锚点**：奇异方向 · Singular direction；增益 · Gain
   - **静默窗**：保留未归一化的奇异轴与末句字幕。口播期间不显示圆弧；落音后从 `row.frames` 起才挂载 `#FFD43B` 金色倒计时圆弧，`holdFrames: 180`（180f，3.0s），走完才揭晓。

58. **`flatten_the_spectrum`**（Act 5.10 · `reveal`）
   - **装置与动作**：沿固定方向把 Σ 中非零柱拉到单位刻度，右侧联动 B=UΣVᵀ→UVᵀ；保留“理想”标签，再用近似号接有限次多项式迭代，不让有限步结果冒充精确分解。
   - **双语锚点**：单位奇异值 · Unit singular values；近似 · Approximation

59. **`kimi_trains_with_muon`**（Act 5.11 · `prose`）
   - **装置与动作**：保持矩阵、向量两条支路，矩阵支路标出 Kimi K2 的 MuonClip，再接原报告实际训练曲线；控制不稳定的改动连至注意力 logits，旁边的 AdamW 支路不随之变形。
   - **双语锚点**：稳定化 · Stabilization；实跑 · Training run

60. **`feasibility_is_not_a_race`**（Act 5.12 · `prose`）
   - **装置与动作**：终点只保留 Kimi 的实测符号；平行的 AdamW 对照栏是空心未测位，不补损失柱或胜负百分比。把上镜 Bₜ 的矩阵留在中央，接下一幕学生问计算代价。
   - **双语锚点**：可行性 · Feasibility；配对对照 · Matched run

## Act 6 · 把宽度拿掉，哪些量应当不变 · What Width Should Leave Alone

原录 [00:54:45–01:05:18]。从上一幕矩阵的计算成本接住三轮学生追问，再把同一层从窄变宽。范数尺与逐坐标尺度分开放，不用面积假装长度。

61. **`must_the_gpu_factorize`**（Act 6.1 · `question`）
   - **装置与动作**：固定上一幕的 Bₜ 与设备计时线，右侧展开完整 U、Σ、Vᵀ 的输出槽，但不让硬件执行轨提前选路；问句保留分解所需对象的体积感。
   - **双语锚点**：显式分解 · Explicit SVD；计算代价 · Cost
   - **静默窗**：保留显式分解的计算疑问与末句字幕。口播期间不显示圆弧；落音后从 `row.frames` 起才挂载 `#FFD43B` 金色倒计时圆弧，`holdFrames: 180`（180f，3.0s），走完才揭晓。

62. **`multiply_instead`**（Act 6.2 · `reveal`）
   - **装置与动作**：将分解槽淡成仅解释目标的轮廓；沿实际执行轨让同一矩阵通过有限次乘法，直接送入更新。右侧比较理想谱与近似谱，保留残差而不编精度数。
   - **双语锚点**：矩阵乘法 · Matmul；有限步迭代 · Finite iteration

63. **`different_optimizers_different_knobs`**（Act 6.3 · `prose`）
   - **装置与动作**：保持同一网络的矩阵和增益位置，将 Muon 与 AdamW 的调节刻度分开；到“每一层”时只展开分配的可能性，未跑的规则用虚线挂在对应层。
   - **双语锚点**：独立设置 · Separate settings；逐层优化 · Per layer

64. **`the_grid_grows`**（Act 6.4 · `prose`）
   - **装置与动作**：平面 η×B 网格保持固定，把每个衰减选项表示为另一张候选切片的边缘；先照亮搜索过的整面，再仅沿被选交点画衰减方向的一列。未搜索的格不填色。
   - **双语锚点**：联合网格 · Joint grid；单项扫描 · One variable

65. **`width_is_the_experiment`**（Act 6.5 · `prose`）
   - **装置与动作**：固定层数和输出端位置，横向铺开隐藏单元；基础学习率尺不移动，矩阵、偏置所在层的乘数分别变化。残差只列为实现可调项，不混进单纯宽度推导。
   - **双语锚点**：网络宽度 · Width；基础步长 · Base rate

66. **`cerebras_tests_the_prediction`**（Act 6.6 · `number`）
   - **装置与动作**：使用 Cerebras-GPT 原始两组图，区分标准系列 111M–13B 和 μP 系列至 2.7B；固定各自趋势，右区量相对偏差，不把 13B 画成 μP 实跑。
   - **双语锚点**：实测偏差 · Deviation；代理调参 · Proxy tuning

67. **`two_width_invariants`**（Act 6.7 · `prose`）
   - **装置与动作**：真实文献切面取 Yang、Simon、Bernstein 的谱条件，突出初始化权重那一项；切回同一排激活坐标，增加坐标数但不改每格取值尺。下缘只保留一个坐标与整层的区分。
   - **双语锚点**：初始化 · Initialization；激活尺度 · Activation scale
   - **文献切面**：`#F2F1EC` 暖纸只在本镜切入一次；谱条件论文的 Spectral scaling 条件，截 W 与 ΔW 的原式。截窗沿上镜的参照尺就位，回黑后保留同一读数。角署：Yang, Simon & Bernstein, 2023。

68. **`learn_features_after_one_step`**（Act 6.8 · `prose`）
   - **装置与动作**：同一格激活保留更新前后两根短棒，随宽度拉长比较 Δh；把趋零的 NTK 情形用第二线型标在同一单位尺，初始幅度不变。
   - **双语锚点**：特征学习 · Feature learning；改变量 · Feature change

69. **`from_coordinates_to_length`**（Act 6.9 · `number`）
   - **装置与动作**：每个坐标棒沿自身变成面积 hᵢ² 并排求和；右侧保留 ∥h∥₂=√Σhᵢ²，切换成 Δh 时沿用同一把范数尺，不把向量长度画成常数。
   - **双语锚点**：单元幅度 · Per coordinate；向量长度 · Vector norm

70. **`gaussian_operator_scale`**（Act 6.10 · `prose`）
   - **装置与动作**：固定输入单位圆与 W 的尺寸，最大半轴联动 σ(√n入+√n出)；一支非主方向输入箭头的实际输出留在上界内。公式用 ≥ 与实长对应，不画恒等。
   - **双语锚点**：扇入 · Fan in；扇出 · Fan out；谱范数 · Spectral norm

71. **`choose_the_gain`**（Act 6.11 · `prose`）
   - **装置与动作**：将两把向量长度尺首端对齐，从 √n入 与 √n出 拉出相除的括号；右侧以 ≍ 连接 ∥W∥op 与 √(n出/n入)。实际输入方向不被动画强扭成最大奇异方向。
   - **双语锚点**：所需增益 · Required gain；尺度估计 · Scale estimate

72. **`width_in_the_initialization`**（Act 6.12 · `prose`）
   - **装置与动作**：用上一镜的增益除以 (√n入+√n出)，代回随机矩阵尺度式；先消该和，再约掉输入长度的 √n入，输出停在 √n出。保留两层结构供下一镜写入 ΔW。
   - **双语锚点**：初始化标准差 · Initial standard deviation；层输出 · Layer output

## Act 7 · 一步更新究竟走多远 · The Size of One Update

原录 [01:05:18–01:17:04]。固定同一对输入、输出宽度；比较更新前后的同一层。回到消融表时换成基础学习率的列尺，连接首镜。

73. **`one_example_one_outer_product`**（Act 7.1 · `prose`）
   - **装置与动作**：取上一幕同一层，固定前向输入 h 与反传列 g，以一列一行往外铺满 g hᵀ 的二维格；再乘 −η 显 ΔW，明确是单样本的秩至多一更新。
   - **双语锚点**：外积 · Outer product；单样本 · One example

74. **`expand_the_new_activation`**（Act 7.2 · `prose`）
   - **装置与动作**：左侧两条前向轨保留 h 和 h+Δh，右侧把 (W+ΔW)(h+Δh) 展成四格；原 Wh 两端相消，剩余三格始终各有连线，最后一格 ΔWΔh 不抢先消失。
   - **双语锚点**：传入变化 · Inherited change；交叉项 · Cross term

75. **`how_big_must_the_update_be`**（Act 7.3 · `question`）
   - **装置与动作**：三格中只聚焦 ΔWh，给固定输入长度 √n入 和目标长度 √n出，各保留端点；中间增益留通透金色虚线空框，不提前写入比值。
   - **双语锚点**：权重增量 · Weight increment；输出改变量 · Output change
   - **静默窗**：保留两端已知的长度与末句字幕。口播期间不显示圆弧；落音后从 `row.frames` 起才挂载 `#FFD43B` 金色倒计时圆弧，`holdFrames: 180`（180f，3.0s），走完才揭晓。

76. **`match_the_update_norm`**（Act 7.4 · `reveal`）
   - **装置与动作**：补全 ∥ΔW∥op≍√(n出/n入)，将右奇异方向与旧输入对齐，只对此项写等号。第三项以 ≤ 收在同一长度上界；三支输出的和保留方向，不把上界当作必达值。
   - **双语锚点**：谱尺度 · Spectral scale；主项 · Leading terms

77. **`ask_for_loss_progress`**（Act 7.5 · `prose`）
   - **装置与动作**：左区唯一非零奇异值同时是两把范数尺的读数；右区从 Δℓ≈〈G,ΔW〉过渡到量级 ∥G∥op∥ΔW∥op。在负号处保留下降方向，再转为只量绝对值。
   - **双语锚点**：损失进展 · Loss progress；一阶项 · First order

78. **`solve_for_the_layer_rate`**（Act 7.6 · `number`）
   - **装置与动作**：沿两条范数尺显示 √(n出/n入) 和其倒数，做除法得 η_SGD∝n出/n入。独立点亮 η_Adam∝1/n入 的平行支路，禁止把上一条公式变形为后一条。
   - **双语锚点**：随机梯度下降 · SGD；自适应更新 · Adam

79. **`what_moves_under_the_base_rate`**（Act 7.7 · `prose`）
   - **装置与动作**：对齐两张扁平权重矩阵的输入边，缩短输出边；std≍n入⁻¹ᐟ² min(1,√(n出/n入)) 的最小值支路翻转。固定 η₀，在嵌入、注意力投影、前馈矩阵、输出头间依次移动焦点，各自的学习率乘数在对应层显示。
   - **双语锚点**：收窄层 · Narrowing layer；基础学习率 · Base rate

80. **`test_the_transfer`**（Act 7.8 · `number`）
   - **装置与动作**：沿三行 128、512、2048 的原表定位每行最小值：基线、投影偏置均在 2⁻⁶ 列；固定列头，仅纵向换行，保留三行各自测到的不同损失。
   - **双语锚点**：基础步长 · Base rate；投影偏置 · Projection bias

81. **`when_the_gain_is_trainable`**（Act 7.9 · `prose`）
   - **装置与动作**：取 Lingle 原表中 baseline、RMSNorm gain 各行；固定列头，让观察窗口从无额外增益转到可学习向量/标量增益，逐行读粗体最小值，不给所有使用 RMSNorm 的模型打叉。
   - **双语锚点**：可学习增益 · Trainable gain；均方根归一化 · RMSNorm
   - **文献切面**：`#F2F1EC` 暖纸只在本镜切入一次；宽度迁移实验原表，裁出相同列头下的基线与 RMSNorm 增益行。截窗沿上镜的参照尺就位，回黑后保留同一读数。角署：Lingle, 2024。

82. **`signs_and_weight_decay`**（Act 7.10 · `number`）
   - **装置与动作**：先在同一列尺上复现 Lion 的最小格，再单独换成解耦衰减 λ=0.1：128 行落 2⁻⁸，512 与 2048 行落 2⁻⁶。不要把两种消融叠加为一个配置。
   - **双语锚点**：符号更新 · Sign update；解耦衰减 · Decoupled decay

83. **`keep_both_tools`**（Act 7.11 · `prose`）
   - **装置与动作**：回到首幕固定的基础学习率尺，按宽度逐行显示标准参数化和 μP 的最小格；旁边接出可拟合的漂移轨迹，两条路线都截止于各自的观测范围。
   - **双语锚点**：稳定最优点 · Stabilize；拟合漂移 · Fit drift

84. **`closing_end`**（Act 7.12 · `prose`）
   - **装置与动作**：回到首镜那根对准小模型谷底的垂线。沿算力尺把实测点连至最后一个有数据的位置，未跑的下一点只留空心；口播说完课后答问，保留末句字幕与最后一个点 120f，再淡入黑场，不挂计时环。
   - **双语锚点**：已测范围 · Measured range；外推 · Extrapolation
