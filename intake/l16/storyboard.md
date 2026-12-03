# 分镜 · L16 完整原课 44 分钟正片版（只验答案，模型怎样学会推理？从 GRPO 到智能体）

> **一份作答贯穿全片**：先看它得到什么分，再看这个分怎样改变每个词元的概率，最后把同一条轨迹延伸成在真实仓库里执行的一串动作。英文 Orus 原声、纯中文字幕；短锚均为「中文 · English」，不做幕标题页。
>
> **同一坐标系，60 fps**：1920×1080，装置在 x=240–1680、y=112–828 内展开，稳定帧占安全区宽 48%–92%、高 38%–86%。底标不越 y=890，主字幕 y=930–1060。正文全黑 #000000，不铺渐变、网格或装饰线。沿用 v2 的 16+1 色板；A 无字几何 fillOpacity 0.86（0.78–0.92）、1px #FFFFFF 分隔；B 载字直角琉璃 fillOpacity 0.36（0.30–0.42）、2px 同色描边、#FFFFFF 白字、内距 20px。青 #19B5FE 是样本，绿 #2EC492 与珊瑚 #E84C5C 是相反结果，紫 #B87BFF 是估值，金 #FFD43B 是当前比较量。坐标细线 #666666，透叠区 0.34，非焦点压到 0.18。
>
> **运动与阅读**：每镜所列锚点随对应词出现，一次至多两组，非公式中文合计 ≤20 字。中文 Noto Serif CJK SC，英文/数学 Latin Modern，数据刻度 ≥20px，行距 1.5。无圆角卡片、3D 盒或汉字描边；汉字整词上浮淡入（0.45s、shift=0.15、lag=0.04）。用浮点 ease/mix 变换位置与 scale，异形变换前 15f 先退文字。箭头走独立上方或侧方通道，刻度离轴 12–16px。
>
> **接点与帧钟**：同物末帧姿态传到下镜首帧；更换物件用 24f 图元交叉叠化（旧字先退，dAlpha < 12），只在真正换场时净黑 24f。所有动作取自定轨后的 voice-manifest.json 和 word-timings.json；数值落点对齐发音 ±9f。七个静默窗从各自口播尾后的第一帧起算。文献切面只在指名的四镜内进出；间隔从上一纸面退净到下一纸面出现计，定轨后仍须 ≥18,000f。

---

## Act 1 · 胜负已定，为什么还需要 PPO · From a Win to a Policy Update

1. **`erdos_and_the_checker`**（Act 1.1 · `prose`）
   - **视觉装置**：黑底直接见 B 的 Erdős 问题名与空解答槽；槽右端是一枚固定的核验触点。提到 worked solution 时从触点向左展开空白路径，随 spend tokens 从左端逐段长回；不杜撰题号、解式或通过的证明。路径末端叠为下一镜的待评回答。
   - **双语锚点**：待解问题 · Open Problem | 核验 · Check

2. **`one_judge_many_updates`**（Act 1.2 · `prose`）
   - **视觉装置**：固定一对 B 人类选择样本与其右端点。A 评分轨从同一回答出发，更新指针前行时代理轨继续延伸，人工采样点仍止于旧位置；用无数字分岔表示可能偏离，不虚构测试曲线。保留评分端，换成有明确终局的棋局。
   - **双语锚点**：人类偏好 · Preference | 奖励模型 · Reward Model

3. **`a_game_has_an_endpoint`**（Act 1.3 · `prose`）
   - **视觉装置**：棋盘局部的无字 A 黑白子用白细边区分；保持两条行棋轨及终局节点，将评分器换为胜负分叉，继而把分叉的输入叠换成证明、程序。只让终点改变材质，固定 x 轴上「尝试→检查」的距离。
   - **双语锚点**：终局 · Outcome | 可验证奖励 · Verifiable Reward

4. **`reward_weights_the_logprob`**（Act 1.4 · `reveal`）
   - **视觉装置**：左侧固定同一回答 y 的 A 概率带，右侧从 ∇π(y) 移项成 π(y)∇logπ(y)，上下共用 y 色标。R 过零时只有切向箭头翻向；落在 sampled 时将对应词元的 log 项逐个并回求和号。
   - **双语锚点**：策略梯度 · Policy Gradient | 奖励权重 · Reward Weight

5. **`yesterday_sampled_today_scores`**（Act 1.5 · `prose`）
   - **视觉装置**：同一词元行的前缀和抽样所得词元均不动，πold 的 A 高度冻结，πθ 可升降。两柱作商在右侧比例尺上生成金点 ρ，并把初始 ρ=1 的刻度留给下一镜；不要将两次打分画成两次生成。
   - **双语锚点**：采样策略 · Old Policy | 概率比 · Ratio

6. **`clipping_depends_on_sign`**（Act 1.6 · `number`）
   - **视觉装置**：右侧重排 PPO 原文 Eq. 7；左侧 ρ 标尺过 0.8、1、1.2。固定边界，让 A 的符号变换，游标沿两条 min 分支平滑走到各自水平段；纸退后保留 ρ=1 的金点，不把整个策略画成被硬锁在区间里。 本镜单次切入浅米白纸卡 #F2F1EC（1px #C8C6BE 细框），右下角 20px 净署「Schulman et al., 2017」；镜内退净回黑。
   - **双语锚点**：裁剪 · Clipping | 优势 · Advantage

7. **`two_policies_two_jobs`**（Act 1.7 · `prose`）
   - **视觉装置**：同一生成词元带下沿压入逐词 KL 小条，末格另外接任务奖。上沿 B「旧」随换批更替，下沿 B「参考」位置和色相不变；从末端沿词序向前轻扫，把已实现回报交到价值轨。
   - **双语锚点**：采样快照 · Snapshot | 固定参照 · Reference

8. **`the_critic_has_two_jobs`**（Act 1.8 · `prose`）
   - **视觉装置**：保留词序；一块 B 的 V 从同一前缀向右读入优势槽，下方由经验池里的回报沿侧边回流拟合 V。第二次点亮同一轮廓，避免画成两套权重；缓冲区里已完成的词元轨慢慢留在背景。
   - **双语锚点**：价值函数 · Value Function | 经验池 · Buffer

9. **`clamping_a_sampled_kl`**（Act 1.9 · `prose`）
   - **视觉装置**：固定 logπ−logπref 的零线及有符号 A 条，逐步施加 max(0,d)，只把负端收回原点；右边同步改变求和的阴影面积。保留零线，把横坐标从样本切回生成顺序。
   - **双语锚点**：对数概率差 · Log Ratio | 截零 · Clamp

10. **`undiscounted_returns`**（Act 1.10 · `number`）
   - **视觉装置**：固定 t…T 的 B 前缀行，左侧从末端逆向累计，右侧 δ 的加减同色 V 项成对退净，留下 Gt−Vt。γ、λ 同时到 1 才做消去；先撤逐词 KL 支路，再让终端绿色结果照到各前缀。
   - **双语锚点**：未折扣回报 · Return | 基线 · Baseline

11. **`could_dpo_replace_it`**（Act 1.11 · `question`）
   - **视觉装置**：保持 B 的题目、作答、答案键三栏与一个实际判定 ✓，右边只排两个并列的空端点，不标输赢。A 显存占用从价值网外侧退去，焦点落到两个空端点之间；答案连线在下一镜才出现。 口播期间不挂环；落音后保留末问字幕，#FFD43B 金色倒计时圆弧静默运行 180f / 3.0s，走完才揭晓。
   - **双语锚点**：单次判定 · Verdict | 偏好记录 · Preference

12. **`a_verdict_is_not_a_pair`**（Act 1.12 · `reveal`）
   - **视觉装置**：只在 DPO 两端都接到同一提示时闭合比较弧，RLVR 单个末端仍能独自点亮判定。退去弧，不复制标准答案充当偏好败者；保留题目与一份回答的横向间距，在下一幕沿纵向展开同题采样。
   - **双语锚点**：配对偏好 · Pairwise Preference | 单答评分 · Reward

---

## Act 2 · 用同一道题的回答替掉价值网络 · One Prompt, One Group

本幕全程纯黑 #000000 暗底琉璃，不切浅米白纸卡。

13. **`five_expected_six_observed`**（Act 2.1 · `number`）
   - **视觉装置**：锁定同题 B，左侧 A 预测刻度 5、观测刻度 6；金括尺只跨两者之差。V 退场时保留刻度原点，从题目分出同色细轨，对齐下一镜的比较样本。
   - **双语锚点**：预期得分 · Expected Score | 实际得分 · Observed Score

14. **`ten_other_attempts`**（Act 2.2 · `number`）
   - **视觉装置**：固定得分 5 的 A 横条，十条伴随采样沿同一题目纵列排开；只移动同伴均值横线，越过 5 时差值由正转负。不填写原课没有给出的十个具体成绩；并排端点变为分组括号。
   - **双语锚点**：同题尝试 · Peer Rollouts | 相对得分 · Relative Score

15. **`group_before_averaging`**（Act 2.3 · `prose`）
   - **视觉装置**：保留同题纵列；第二个 B 提示在侧边展开另一列。均值尺横跨各自列宽，浮动光标在等长的两条回答之间移动时不带走归组边；右侧公式的分组下标随列聚焦。
   - **双语锚点**：题目 · Prompt | 组均值 · Group Mean

16. **`measure_in_group_units`**（Act 2.4 · `prose`）
   - **视觉装置**：左侧 A 差值端固定、标准差括尺随组切换，右侧同步从 Ri−μ 变成 (Ri−μ)/σ。保留零线与同一条正优势的颜色；分数尺的游标映到下一镜的策略比率轴，轴名先退后换。
   - **双语锚点**：组内标准差 · Group Spread | 标准分 · Z Score

17. **`fresh_rollout_clip_question`**（Act 2.5 · `question`）
   - **视觉装置**：固定 B 的前缀与实际词元、左边旧策略概率柱，右边当前柱同高但遮去比值数字；上下界可见，金游标待揭，留出水平尺避免问句字幕遮住分母。 口播期间不挂环；落音后保留末问字幕，#FFD43B 金色倒计时圆弧静默运行 180f / 3.0s，走完才揭晓。
   - **双语锚点**：同策略 · On Policy | 首次更新 · First Update

18. **`ratio_one_gradient_alive`**（Act 2.6 · `reveal`）
   - **视觉装置**：接上镜同高两柱，显出 ρ=1；锁分母，在分子处作一条活动切线，右侧 ∂ρ=∂logπθ 在同一点亮起。错误的双活分支只显示水平切线，随即淡退，保留固定分母。
   - **双语锚点**：固定分母 · Frozen Denominator | 局部梯度 · Local Gradient

19. **`the_reference_still_matters`**（Act 2.7 · `prose`）
   - **视觉装置**：同一前缀上方保留旧快照，侧边另放固定 πref，B 两条路径分别进入 ratio 与 βDKL。只移动训练点，首步 ρ=1 仍可见非零参考距离；将扣项沿负向送入净更新槽。
   - **双语锚点**：参考策略 · Reference Policy | 惩罚系数 · Beta

20. **`one_return_many_tokens`**（Act 2.8 · `prose`）
   - **视觉装置**：B 回答按真实前缀顺序切成词元格，末端单个 Ai 由上方走廊分配到各 t；左下 A 梯度条逐项汇入右侧 Σ。对奖励与组统计画断开导数的端点，输入提示不吃生成词元权重。
   - **双语锚点**：末端判定 · Outcome | 停止求导 · Stop Gradient

21. **`all_tied_on_zero`**（Act 2.9 · `number`）
   - **视觉装置**：左侧 B 同题的奖励行全部为 0，右侧先停在 0/0，再只把分母改为 0+0.0001；原有 A 差值条均留在零位。保留同一批回答的 ✓/× 列，下一镜改筛选规则。
   - **双语锚点**：数值稳定 · Stability | 同分组 · Tied Group

22. **`keep_only_successes`**（Act 2.10 · `prose`）
   - **视觉装置**：固定混合结果的同题 B 轨，上路拒采筛让 × 退到 opacity 0.18，只 ✓ 进入模仿；下路保留两类并画出零线上下的 A 优势。共享相同的样本身份，随后只给下路打开过程打分触点。
   - **双语锚点**：拒采微调 · RFT | 相对更新 · GRPO

23. **`where_to_put_a_grade`**（Act 2.11 · `prose`）
   - **视觉装置**：固定两条同终点的解题轨，上路只有末格亮绿，下路沿步骤边界依次落入不同记号；右侧分开汇总末端分与步骤分，不伪造某道题的推导。将两条方法轨的颜色留给实测曲线。
   - **双语锚点**：结果监督 · Outcome | 过程监督 · Process

24. **`read_the_math_ablation`**（Act 2.12 · `reveal`）
   - **视觉装置**：按 DeepSeekMath Fig. 5 原轨重绘 GSM8K 与 MATH 的准确率随训练步变化，两轴共享步数，纵轴各按原图；先聚焦 RFT / Online RFT，再联动两条 GRPO 曲线。保留差异与交叉，不用单调箭头替代真实走势。
   - **双语锚点**：答对率 · Accuracy | 训练步 · Training Steps

---

## Act 3 · 两个分母怎样改变训练方向 · What the Two Denominators Change

25. **`what_a_baseline_promises`**（Act 3.1 · `prose`）
   - **视觉装置**：左侧 B 的题目 x 不动，下方各回答的 A 回报尺共用 b(x) 横线；右边 ∇logπ 的箭头按 R−b 调整长度。各批样本淡换但不改基线，准备升到全分布的求和视角。
   - **双语锚点**：状态 · State | 提示基线 · Prompt Baseline

26. **`why_the_score_sums_to_zero`**（Act 3.2 · `reveal`）
   - **视觉装置**：单位宽 A 概率带内部边界可以滑动，两外缘恒定；右侧逐步联动 Σπ∇logπ=∇Σπ=0。把 b(x) 从共同括号中拉出，换成依赖 y 的位置只留透明金虚线槽，保持整条概率带可见。
   - **双语锚点**：概率守恒 · Unit Mass | 零期望 · Zero Mean

27. **`whose_reward_is_in_the_mean`**（Act 3.3 · `prose`）
   - **视觉装置**：固定左边被留出的 i 及右边 G−1 个伴随位置，暂收 i 再接回均值尺；右侧以同一金括尺显示 Ri−μ=(G−1)(Ri−μ₋ᵢ)/G。只改变标尺倍率，不翻转差值符号。
   - **双语锚点**：留一基线 · Leave One Out | 固定倍率 · Fixed Scale

28. **`subtracting_is_not_dividing`**（Act 3.4 · `prose`）
   - **视觉装置**：左右同高的 A 差值条共用零线，下方单位括尺 σx 与 σx′ 长短不同；上方输出刻度随单位拉伸而分开。保留单位尺，顺着 Σt 进入另一处分母。
   - **双语锚点**：平移 · Centering | 缩放 · Rescaling

29. **`one_length_per_response`**（Act 3.5 · `prose`）
   - **视觉装置**：固定同一个 Ai，把左侧一个词元条扩展为较长和较短两串；右侧分别高亮 Σt 与 1/L，A 单词元的单位高度随 L 增加而减小。只比较同一优势下的乘数，不画整串梯度必成反比。
   - **双语锚点**：回答长度 · Response Length | 逐词权重 · Token Weight

30. **`two_divisors_removed`**（Act 3.6 · `reveal`）
   - **视觉装置**：重排 Liu 等原式的上下两行，共用 Ri−μ 和 token 求和；按语音将 σ、1/L 从下行抽出，位置用透明空槽和金色虚边，左边的 A 词元权重同步恢复等尺。上行原式不移动，供逐项比较。 本镜单次切入浅米白纸卡 #F2F1EC（1px #C8C6BE 细框），右下角 20px 净署「Liu et al., 2025」；镜内退净回黑。
   - **双语锚点**：组相对优化 · GRPO | 去偏变体 · Dr. GRPO

31. **`stretch_a_losing_answer`**（Act 3.7 · `question`）
   - **视觉装置**：锁着首个 A 词元的宽度、Ai=−1 和梯度方向，把 B 末端向右延展，右侧 1/L 读数暂留空；不给出惩罚箭头的末位置。长串溢出只平移视窗，不压扁字。 口播期间不挂环；落音后保留末问字幕，#FFD43B 金色倒计时圆弧静默运行 180f / 3.0s，走完才揭晓。
   - **双语锚点**：负优势 · Negative Advantage | 单词元 · Single Token

32. **`diluting_the_penalty`**（Act 3.8 · `reveal`）
   - **视觉装置**：延续上镜 −1/L；固定纵轴零线，金点沿负半轴上的曲线趋零，左侧其余 token 贡献保持可见。错误端点仍是 ×；下方累计推理长度清晰增长，与正确性分轨。
   - **双语锚点**：惩罚幅度 · Penalty Magnitude | 推理开销 · Inference Cost

33. **`read_length_and_reward_together`**（Act 3.9 · `prose`）
   - **视觉装置**：从 Liu 等 Fig. 6 对应训练曲线按原轴重绘 reward / output length，共用横向迭代读头；固定两幅纵轴，不作双轴重叠。奖励接近时把光切往长度分离处，保留结果标识供后面问答。
   - **双语锚点**：训练回报 · Training Reward | 平均长度 · Mean Length

34. **`binary_rewards_have_a_shape`**（Act 3.10 · `number`）
   - **视觉装置**：左侧 A 单位宽区域的正确份额随 p 连续改变，右侧 p(1−p) 的金点同步沿抛物线走，两端在 0，中点在 1/4。将 σ=√方差作为独立尺接回，不把方差写作分母。
   - **双语锚点**：答对概率 · Success Rate | 奖励方差 · Reward Variance

35. **`a_rare_exception_not_a_tie`**（Act 3.11 · `prose`）
   - **视觉装置**：保留端点旁的实测 0/1 轨，将少见的 ✓ 和 × 分次聚焦，右边显示偏离 μ 的方向；换成同分组时所有差值条归零。零线直接叠作下一镜的难度筛选边。
   - **双语锚点**：少数结果 · Rare Outcome | 无差异 · No Contrast

36. **`reachable_problems`**（Act 3.12 · `prose`）
   - **视觉装置**：把 B 题列保持在原位；横向读头先停在「选哪题」的输入端，再移至「给多重」的样本端，两个操作依次只影响对应的 A 几何。保留一个可核验的数学答案槽，接到 R1 的同一终点。
   - **双语锚点**：选题 · Sampling | 加权 · Weighting

---

## Act 4 · DeepSeek-R1：会回头检查，是谁教的 · What R1-Zero Can Tell Us

本幕全程纯黑 #000000 暗底琉璃，不切浅米白纸卡。

37. **`what_made_r_one_reproducible`**（Act 4.1 · `prose`）
   - **视觉装置**：由同一 B 基座拉出 R1-Zero 与 R1 两条实线，固定起点；前者到达一个核验端，后者的下游阶段保留净空不抢先点亮。沿上路推近，露出它实际使用的奖励输入。
   - **双语锚点**：简配实验 · R1-Zero | 完整模型 · R1

38. **`outcome_instead_of_step_labels`**（Act 4.2 · `prose`）
   - **视觉装置**：固定同一终点答案，展开多条推导线；中间可选分支不同，末端核验口只需一个。撤下逐步评分触点时，依据仍有的终端打分驱动 A 优势，不把过程本身擦掉。
   - **双语锚点**：逐步评分 · Step Grading | 答案键 · Answer Key

39. **`two_rules_on_v_three`**（Act 4.3 · `prose`）
   - **视觉装置**：B 中真实展示 <think>…</think> 与其后答案区，尖括号和正文分轨；固定答案内容，先闭合标签只点亮格式，再走独立的正确性检查。两个输出槽分别连到 GRPO。
   - **双语锚点**：格式奖励 · Format Reward | 准确性 · Accuracy

40. **`one_sample_or_a_vote`**（Act 4.4 · `number`）
   - **视觉装置**：全黑并排两行 R1-Zero / o1-0912，固定 0–100% 刻度；在 pass@1 亮出 71.0 / 74.4，再向 cons@64 展开投票束及 86.7 / 83.3。横向连同一模型，独立对齐列，不把投票当作加训。
   - **双语锚点**：单答 · Pass@1 | 多数票 · Cons@64

41. **`the_wait_in_a_proof`**（Act 4.5 · `prose`）
   - **视觉装置**：黑底 B 中只露 R1 表 3 的根式 √(a−√(a+x))=x 和短词 Wait，金读头随平方运算前行再回到原式；旁边只重绘 Fig. 3 平均长度走势。固定同一根式，叠入未做 RL 的对照。
   - **双语锚点**：重新检查 · Recheck | 回答长度 · Response Length

42. **`the_base_can_already_reconsider`**（Act 4.6 · `reveal`）
   - **视觉装置**：固定采样提示，在 Base 与 Zero 两轨依次呈现论文实际短词 wait / verify；不把两篇论文不同轨迹画成同一段续写。两端都能亮的词形退为背景，转焦到是否产生可学的解法。
   - **双语锚点**：训练前 · Base | 行为频率 · Elicitation

43. **`where_demonstrations_come_from`**（Act 4.7 · `prose`）
   - **视觉装置**：将可读长轨迹送入 B 冷启动槽，另一侧单独显 s1K 的 1,000 计数，不并入 R1 数据。让同一条筛过的路径从「发现」端移到「模仿」端，路径本身不变。
   - **双语锚点**：冷启动 · Cold Start | 解法示范 · Demonstration

44. **`which_checkpoint_gets_the_data`**（Act 4.8 · `number`）
   - **视觉装置**：上路发出目标语言比例与 600k 推理样本，下路接 200k 非推理样本，以等宽单位并为 800k；画数据箭头回到单独的 V3-Base 起点，走 2 epochs 后才进入混合奖励。模型继承线与数据搬运线分走上下通道。
   - **双语锚点**：轨迹采集 · Curation | 混合奖励 · Mixed Rewards

45. **`teaching_a_smaller_model`**（Act 4.9 · `number`）
   - **视觉装置**：固定同一 800k 混合样本出发点，数据轨分送 Qwen-32B 与 Llama-70B。各自接 AIME24 单答轴上的 72.6 与 70.0；不可把 800k 整批画作八十万条纯数学推理。保留教师一侧的生成支路。
   - **双语锚点**：蒸馏 · Distillation | 学生模型 · Student

46. **`why_steps_and_trees_dropped_out`**（Act 4.10 · `prose`）
   - **视觉装置**：固定结果检查口；步骤边界用可分可合的小括尺，树分支扩展但评估端保持单尺；先退过程打分、再退树，只留有实测终端结果的主轨。两处退场不写为算法普遍失效。
   - **双语锚点**：过程奖励 · Process Reward | 树搜索 · Tree Search

47. **`which_lengths_drive_the_mean`**（Act 4.11 · `question`）
   - **视觉装置**：只显示 R1 Fig. 3 的聚合轨；固定横轴迭代，在其下留两个等高空绘图区，左缘保留 ✓ 和 × 样本标记，线形不预显。切换数据来源时坐标和模型名一起退换。 口播期间不挂环；落音后保留末问字幕，#FFD43B 金色倒计时圆弧静默运行 180f / 3.0s，走完才揭晓。
   - **双语锚点**：聚合长度 · Pooled Length | 分组测量 · Conditional Mean

48. **`split_correct_from_incorrect`**（Act 4.12 · `reveal`）
   - **视觉装置**：按 Liu 等 Fig. 6 下排两幅原图重新描线，正确/错误长度分轴，不强用相同纵向缩放；同一迭代停针，两组内部各比较 GRPO 与 Dr. GRPO。保持较长错误轨末端，交给 Kimi 的成本问题。
   - **双语锚点**：正确解长度 · Correct Length | 错解长度 · Incorrect Length

---

## Act 5 · Kimi k1.5：让算力花在还学得会的题上 · Choosing What Is Worth a Rollout

49. **`another_route_to_reasoning`**（Act 5.1 · `prose`）
   - **视觉装置**：固定 B 中同一问题，将一条已写好的解题轨铺在 SFT 支路；RL 支路则需从空白陆续生成，等判定才上色。让问题列纵向展开不同难度，把评分端保持在相同位置。
   - **双语锚点**：监督示范 · Demonstration | 自行探索 · Exploration

50. **`eight_guesses_without_thinking`**（Act 5.2 · `number`）
   - **视觉装置**：同一提示下并排八个无草稿的 B 答案位，读头逐次核对；任一成功则整道题移出。另一路保留完整推理尝试，不接该筛子的控制线；真/假两个可猜选项只在前半镜出现。
   - **双语锚点**：无推理猜测 · Guessing | 八次尝试 · Eight Attempts

51. **`hard_enough_to_learn`**（Act 5.3 · `prose`）
   - **视觉装置**：沿难度轴排列题目本身，左侧可猜项已退，右侧全错项无绿色触点；把已有长轨迹沿中段接到冷启动策略而非答案键。将采样策略圆点定在中心作为下一镜的参照。
   - **双语锚点**：难度覆盖 · Difficulty | 监督预热 · Warmup

52. **`square_the_optimality_gap`**（Act 5.4 · `number`）
   - **视觉装置**：右侧重排 Kimi §2.3.2 的 r−τlogZ=τlog(π*/πi) 及平方残差，左侧锁同一题，两条 A 标尺间的差作为正方形边长，差归零时面积也归零。再松开星号，仅移动 πθ 端；不宣称任意参数处等式成立。 本镜单次切入浅米白纸卡 #F2F1EC（1px #C8C6BE 细框），右下角 20px 净署「Kimi Team, 2025」；镜内退净回黑。
   - **双语锚点**：最优条件 · Optimum | 平方残差 · Squared Residual

53. **`different_route_same_baseline`**（Act 5.5 · `reveal`）
   - **视觉装置**：纸退净仍保留同坐标的残差两端；右侧拆出 (r−r̄)∇logπ 与对数比平方的导数，左侧金括号从不同题之间收回到同题。把各轨实际长度传给下镜，不额外除以长度。
   - **双语锚点**：均值近似 · Mean Baseline | 对数比惩罚 · Log Ratio Cost

54. **`tokens_are_an_inference_bill`**（Act 5.6 · `prose`）
   - **视觉装置**：从同一生成读头拉出两条 A 耗时带，训练与服务分别标轴但按词元增量同向移动；先把有新增正确结局的长轨聚焦，再聚焦仅延长而仍错的轨。给长轨留出回头改写的净空。
   - **双语锚点**：生成成本 · Decode Cost | 恢复空间 · Recovery

55. **`geometry_without_a_second_chance`**（Act 5.7 · `question`）
   - **视觉装置**：固定几何题标签和 × 终点，失败轨逐步变短，尚未经过的分支仍清晰但不点亮；将金读头停在本组长度范围中线左侧，奖励纵轴暂不绘线。 口播期间不挂环；落音后保留末问字幕，#FFD43B 金色倒计时圆弧静默运行 180f / 3.0s，走完才揭晓。
   - **双语锚点**：错误作答 · Incorrect | 长度奖励 · Length Reward

56. **`no_prize_for_a_short_failure`**（Act 5.8 · `reveal`）
   - **视觉装置**：左边锁 Lmin、Lmax 和区间中点，右边两条函数共用轴；正确项从 +0.5 线性至 −0.5，错误项先贴零、过中点才向下。两端重合时两线都退至 0，不让读数除零。
   - **双语锚点**：正确分支 · Correct | 截去正奖 · No Bonus

57. **`retiring_mastered_problems`**（Act 5.9 · `prose`）
   - **视觉装置**：B 题库的每行保留身份，成功率 si 的 A 份额增长时，下侧采样宽度按 1−si 缩短。成功率到 1 的那行仍在资料中，采样宽度才归零；筛池边框保持，不把难度标签等同实测率。
   - **双语锚点**：成功率 · Success Rate | 采样权重 · Sampling Weight

58. **`a_test_needs_an_oracle`**（Act 5.10 · `prose`）
   - **视觉装置**：固定测试输入，若干参考提交 B 分别产生输出，等值输出叠到同一格，不一致的输入退到侧方。通过核验的输入/期望输出成对移动，接在候选程序右端，避免用终端图标代替实际字段。
   - **双语锚点**：参考解 · Reference Solution | 期望输出 · Expected Output

59. **`equivalence_is_not_string_matching`**（Act 5.11 · `prose`）
   - **视觉装置**：实际并列 a²−4 与 (a+2)(a−2)，逐字符指针不匹配，随后展开乘积，同类项对齐消去。B 答案边界与 A 等价标记分开：框可消失，恒等式保持。只用这一个经报告核过的表达式。
   - **双语锚点**：答案抽取 · Extraction | 等价判定 · Equivalence

60. **`a_model_inside_the_verifier`**（Act 5.12 · `reveal`）
   - **视觉装置**：把相同多项式对保留在 B 输入，第三个字段加入题目，裁判回传正确/错误；800k 样本束只流入裁判，不与 R1 的 800k 或后面的智能体任务相连。沿奖励回传线退回到等待判分的采样批。
   - **双语锚点**：等价裁判 · Answer Judge | 反馈 · Feedback

---

## Act 6 · 谁在等最长的回答，谁能叫停推理 · Waiting for Reasoning, Budgeting It

61. **`the_last_rollout_sets_the_clock`**（Act 6.1 · `prose`）
   - **视觉装置**：固定 rollout 同时起跑的竖线，A 横条依次终止，Riemann 一条仍连续伸长；整批放行线停在最长条末端，右侧亮出 max Tᵢ。其余条缩短而放行时刻不变，留下真实空闲区。
   - **双语锚点**：最长轨迹 · Straggler | 批次屏障 · Batch Barrier

62. **`moving_work_or_cutting_it`**（Act 6.2 · `prose`）
   - **视觉装置**：保持上一镜的长轨，分两次操作：截断使尾部与判定一起消失，迁移则把同一未完轨接到下一行并带回原批。固定硬件行，训练/生成的占用区沿时间轴交替，显示切换处的间隙。
   - **双语锚点**：截断 · Truncation | 迁移 · Rescheduling

63. **`utilization_buys_staleness`**（Act 6.3 · `prose`）
   - **视觉装置**：双泳道以共用更新边界起步，训练轨右移与下批生成重叠。固定样本附带的 πold 标签，只有当前指针前行；ρ 从 1 偏移时，侧边裁剪带与空闲面积同步可读，不虚构吞吐率。
   - **双语锚点**：机器利用率 · Utilization | 策略滞后 · Policy Lag

64. **`weights_must_reach_the_sampler`**（Act 6.4 · `prose`）
   - **视觉装置**：固定 Training / Inference 两个 B 端口；青色权重带沿上通道发出，绿色样本带沿下通道返回。换批时采样侧在权重抵达前仍持旧版，下一次正确挂新标；将返回轨映到实测迭代轴。
   - **双语锚点**：权重分发 · Weight Sync | 轨迹回流 · Rollouts

65. **`performance_without_token_growth`**（Act 6.5 · `prose`）
   - **视觉装置**：按 Kimi 的 OMNI-MATH-500 原始面板重绘，保留迭代数和两条不同量纲的纵向刻度；固定后段游标，分别投影 token length 与 performance。不给趋势另造端点值，读头叠至算法比较的相同训练步。
   - **双语锚点**：推理长度 · Token Length | 答对率 · Accuracy

66. **`why_not_expert_iteration`**（Act 6.6 · `prose`）
   - **视觉装置**：原位保留迭代轴，Kimi 对照图中的 ReST / Ours 曲线逐步显现；旁边两份相同的 ✓/× 样本分别流经只留正例或带权更新。显实测的起伏和相对位置，不宣称差值来自单项消融。
   - **双语锚点**：专家迭代 · Expert Iteration | 策略更新 · Policy Update

67. **`four_stages_one_teacher`**（Act 6.7 · `prose`）
   - **视觉装置**：同一条提示固定在纵轴，横向展开实际四次参数状态；每过一关只改变回答轨迹并留下旧态，层级从冷启到推理、融合、通用。蒸馏数据另由末端分流，不能把学生当作第五次教师更新。
   - **双语锚点**：推理强化 · Reasoning RL | 模式融合 · Mode Fusion

68. **`almost_four_thousand_queries`**（Act 6.8 · `number`）
   - **视觉装置**：依次筛「直答即中」「近验证样本」「猜中轨迹」，过筛时保留行的身份；更换阶段后独立读数 3,995 对 query/verifier，从一行展开多份 rollout。不得把冷启动筛后样本数直接冒充 RL 总生成数。
   - **双语锚点**：问题核验对 · Query–Verifier Pair | 采样轨迹 · Rollout

69. **`one_model_two_response_forms`**（Act 6.9 · `prose`）
   - **视觉装置**：一块固定 B 权重接两行真实提示标记 /think、/no_think；同一答案位置上方，思考区在长段与 <think></think> 之间转换。变形前先退内部字，只变轨迹长度，不复制模型框。
   - **双语锚点**：思考 · Thinking | 直接作答 · Non-thinking

70. **`can_a_partial_trace_help`**（Act 6.10 · `question`）
   - **视觉装置**：固定 B 中已完成的推理前缀，金预算线在词元之间截住读头；插入结束标记后，答案槽仍空。另一轨从头直答，两条轨不合并，不预显实验的性能点。 口播期间不挂环；落音后保留末问字幕，#FFD43B 金色倒计时圆弧静默运行 180f / 3.0s，走完才揭晓。
   - **双语锚点**：思考预算 · Thinking Budget | 提前结束 · Early Exit

71. **`the_budget_curve`**（Act 6.11 · `reveal`）
   - **视觉装置**：呈现 Qwen3 Fig. 2 的 AIME’24、LiveCodeBench v5 面板，原轴为预算 1/2/4/8/16/32 K tokens；只在原测点停针，红色直答基线不动。逐项缩短前缀并联动准确率标记，纸面退出时保留两条任务轨。 本镜单次切入浅米白纸卡 #F2F1EC（1px #C8C6BE 细框），右下角 20px 净署「Yang et al., 2025」；镜内退净回黑。
   - **双语锚点**：词元预算 · Token Budget | 单答成绩 · Pass@1

72. **`the_cost_of_fusion`**（Act 6.12 · `number`）
   - **视觉装置**：黑底以 Qwen3-32B 两行 A 轨共用阶段位，Arena-Hard 86.8→89.4→93.8，AIME’24 83.8→81.9→81.4；同一金读头带两行走，拒绝将两指标相加。保留通用端点转入专门面向代码的训练。
   - **双语锚点**：通用评测 · Arena-Hard | 数学评测 · AIME

---

## Act 7 · 当做题变成改代码，谁来核验奖励 · When the Verifier Is an Environment

本幕全程纯黑 #000000 暗底琉璃，不切浅米白纸卡。

73. **`a_repository_before_an_agent`**（Act 7.1 · `prose`）
   - **视觉装置**：以真实数据字段 repository、file path、content 串起同库文件，组边界不动；累计尺仅在仓库级一支标 ≈600B tokens。PR 片段沿侧边取回关联上下文，二者在同一可读窗口相邻。
   - **双语锚点**：仓库上下文 · Repository Context | 拉取请求 · Pull Request

74. **`experience_before_the_reward`**（Act 7.2 · `prose`）
   - **视觉装置**：B 中按原报告字段交替取 Markdown 文字与代码、question/answer、action/observation，再将补全槽置于 prefix 与 suffix 之间；读头贯穿同一词元带。没有执行的记录不画实时奖励。
   - **双语锚点**：交互轨迹 · Trajectory | 中间补全 · Fill in the Middle

75. **`four_experts_one_destination`**（Act 7.3 · `number`）
   - **视觉装置**：从同一 SFT 状态分出 WebDev / UX / Single-turn / SWE 四轨，B 内各显截图检查、调用格式、问答、issue 等实际输入字段；汇流处只有数据轨进入统一模型。聚焦 SWE 时把其他三轨压至 0.18。
   - **双语锚点**：专项教师 · Experts | 单一部署 · Unified Model

76. **`build_the_world_around_an_issue`**（Act 7.4 · `number`）
   - **视觉装置**：固定仓库的起始版本、issue 描述和可执行检查三项；一个候选补丁进入时对应测试状态由未运行转为通过/失败。≈800k 标在 task instance 计数端，不在成功端；真实修复与判分保持双轨。
   - **双语锚点**：初始仓库 · Repository State | 可执行检查 · Executable Check

77. **`when_the_score_jumps`**（Act 7.5 · `prose`）
   - **视觉装置**：重绘 Coder-Next Fig. 7 两个实验的实测轨，各自保持原横轴；无阻断一侧突升时只点亮「未来修复」早于作答出现的时间矛盾，增强阻断一侧保留自己的走势。屏上只给证据时序，不呈现访问操作。
   - **双语锚点**：答案泄漏 · Leakage | 奖励突升 · Reward Jump

78. **`what_seventy_point_six_measures`**（Act 7.6 · `number`）
   - **视觉装置**：Lean 的「接受」与目标证明分置两个端点，只保留讲者观察的分歧；叠入独立的 SWE-bench Verified 结果行，固定 SWE-Agent 列落下 70.6%，模型刻度 80B / 3B active。别与上镜异常峰值混作同一读数。
   - **双语锚点**：激活参数 · Active Parameters | 解决率 · Resolved

79. **`what_does_the_switch_select`**（Act 7.7 · `question`）
   - **视觉装置**：沿上镜模型尺度退到用户端；固定同一请求 B，输出端保留短答和长答两种已观察到的形态，遮住权重身份与提示标记。两条返回线均可见但不把长短误作两个后端。 口播期间不挂环；落音后保留末问字幕，#FFD43B 金色倒计时圆弧静默运行 180f / 3.0s，走完才揭晓。
   - **双语锚点**：用户开关 · Mode Switch | 模型身份 · Model Identity

80. **`control_lives_in_the_prompt`**（Act 7.8 · `reveal`）
   - **视觉装置**：揭出一套固定权重，先后点亮两个提示标记与各自输出；另设外部路由岔线，显示若在服务端分派才需不同权重。未采用的分派线路退净，让上游数据成为新焦点。
   - **双语锚点**：提示控制 · Prompt Control | 服务路由 · Routing

81. **`how_close_must_the_start_be`**（Act 7.9 · `prose`）
   - **视觉装置**：同一终端核验不动，切换 B 预训练覆盖「无代码 / 有代码」，SFT 示范支路随后才接入；首次可能得奖的路径以颜色显出而不标成功率。保留上游覆盖差异，不画「无 mid-training 必败」的开关。
   - **双语锚点**：数据覆盖 · Coverage | 可采到的解 · Reachable Solution

82. **`what_experts_distill_on`**（Act 7.10 · `prose`）
   - **视觉装置**：四个专家固定，先画下游空的提示分布，再让各自适合的提示和回答成对流入学生。单一联合目标仅以另一条虚线显示，不填效果数。将提示长度的横尺保留到下镜。
   - **双语锚点**：蒸馏提示 · Distillation Prompts | 任务配比 · Data Mix

83. **`long_context_is_not_long_reasoning`**（Act 7.11 · `prose`）
   - **视觉装置**：固定一根上下文容量尺，依次放入书籍、代码、合成长序列；另一路在同长轨迹上只给监督目标位置着色。扩的是可读范围，变的是作答目标；让两尺分离，再叠成末镜训练时间线。
   - **双语锚点**：上下文扩展 · Context Extension | 推理示范 · Reasoning SFT

84. **`closing_end`**（Act 7.12 · `prose`）
   - **视觉装置**：让数学、化学的 B 轨在第二阶段会合，聊天偏好在第四阶段接入，始终保留原来的任务核验点；最后一次把一条作答沿途读到得分端。尾音后定格 120f，浮点轻推 1.00→1.03 再收黑，不加结束标题。
   - **双语锚点**：推理任务 · Reasoning Tasks | 通用行为 · General Behavior
