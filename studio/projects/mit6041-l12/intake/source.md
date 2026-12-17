# Primary Source · MIT 6.041 / RES.6-012 — Introduction to Probability (Bertsekas & Tsitsiklis, 2nd Ed., 2008)
# Lecture 12: Iterated Expectations; Sum of a Random Number of R.V.s (Prof. John Tsitsiklis, 47:54, Video ID: P7a4bjE6Crk)
# Textbook Alignment: Bertsekas & Tsitsiklis (2008), Chapter 4 §§4.3–4.5 (§4.3 "Conditional Expectation and Variance Revisited", §4.5 "Sum of a Random Number of Independent Random Variables")
# Raw Transcript: local/transcripts/mit6041-l12/l12_iterated_expectations.en.txt (official MIT OCW English captions from P7a4bjE6Crk.en.vtt)

## Act 1: Conditional Expectation as a Random Variable & Law of Iterated Expectations (L12 00:00–11:24, §4.3)
- **Opening Agenda (`00:00–01:37`)**: Today concludes the core general probability theory module of Chapter 4 (before moving on to special stochastic models and inference later in the semester). Three connected goals:
  1. Revisit the familiar concept of **conditional expectation** from a deeper, more sophisticated angle — elevating $\mathbb{E}[X \mid Y]$ from a number to a **random variable**;
  2. Introduce **conditional variance** $\operatorname{var}(X \mid Y)$ and its subtle two-term **Law of Total Variance**;
  3. Apply both abstract tools to analyze the **sum of a random number $N$ of independent random variables** $Y = X_1 + \dots + X_N$ (§4.5).
- **Familiar Conditional Expectation as a Number (`01:37–02:25`)**: Given a specific observed value $Y = y$, conditional expectation is computed identically to ordinary expectation, using the conditional distribution of the new universe where $Y = y$ is known:
  - Discrete: $\mathbb{E}[X \mid Y = y] = \sum_x x\,p_{X|Y}(x \mid y)$.
  - Continuous: $\mathbb{E}[X \mid Y = y] = \int_{-\infty}^{\infty} x\,f_{X|Y}(x \mid y)\,dx$.
- **Gentle Entry — Lecture 11's Broken-Stick Example (`02:25–03:49`)**:
  - Take a stick of length $l$. First break it at $Y \sim \operatorname{Uniform}[0, l]$. Then take the remaining piece $[0, Y]$ and break it once more uniformly at $X \mid (Y = y) \sim \operatorname{Uniform}[0, y]$.
  - Given a specific numerical value $Y = y$, $X$ is uniform on $[0, y]$, so $\mathbb{E}[X \mid Y = y] = y / 2$.
  - Concrete Tsitsiklis numerical illustration: if $Y = 3.5$, then $\mathbb{E}[X \mid Y = 3.5] = 1.75$. Crucially, this is an **equality between numbers**.
- **Conceptual Leap — Equality Between Numbers vs. Random Variables (`03:49–05:37`)**:
  - *Before* running the experiment, $Y$ is unknown — if asked "what is $\mathbb{E}[X \mid Y]$?", the only honest answer is "it depends on what capital $Y$ turns out to be!"
  - Therefore, leaving $Y$ unspecified transforms $\mathbb{E}[X \mid Y]$ into a **random variable** itself, turning the numerical statement $\mathbb{E}[X \mid Y = y] = y/2$ into an **equality between random variables**:
    $$\mathbb{E}[X \mid Y] = \frac{Y}{2}.$$
- **Formal Definition of the Random Variable $\mathbb{E}[X \mid Y]$ (`05:37–07:16`)**:
  - $\mathbb{E}[X \mid Y]$ is defined as the random variable (a function $g(Y)$ of the random variable $Y$) that takes the specific numerical value $\mathbb{E}[X \mid Y = y]$ whenever $Y$ takes the realization $y$.
  - After observing $Y = y$, it collapses to a realized number; before observing $Y$, it is a genuine random variable — a subtle but extraordinarily powerful abstraction.
- **Deriving the Law of Iterated Expectations (`07:16–10:22`)**:
  - Because $\mathbb{E}[X \mid Y] = g(Y)$ is a random variable, it possesses an expectation of its own! Applying the Expected Value Rule (LOTUS) for a function of $Y$:
    $$\mathbb{E}\!\left[\mathbb{E}[X \mid Y]\right] = \mathbb{E}[g(Y)] = \sum_y g(y)\,p_Y(y) = \sum_y \mathbb{E}[X \mid Y = y]\,p_Y(y) = \mathbb{E}[X]$$
    (with $\sum_y (\cdot) p_Y(y)$ replaced by $\int_{-\infty}^\infty (\cdot) f_Y(y)\,dy$ in the continuous case).
  - Punchline: this is our familiar **Total Expectation Theorem** (partitioning the world by $Y$, computing expectations per scenario, taking a weighted average), rewritten in crisp abstract notation:
    $$\mathbb{E}\!\left[\mathbb{E}[X \mid Y]\right] = \mathbb{E}[X].$$
- **Two-Line Payoff on the Broken Stick (`10:22–11:24`)**:
  - Finding the expected final stick length $\mathbb{E}[X]$ via the Law of Iterated Expectations:
    $$\mathbb{E}[X] = \mathbb{E}\!\left[\mathbb{E}[X \mid Y]\right] = \mathbb{E}\!\left[\frac{Y}{2}\right] = \frac{1}{2}\,\mathbb{E}[Y] = \frac{1}{2}\cdot\frac{l}{2} = \frac{l}{4}.$$
  - Recovers in two lines the exact answer that required a long joint-density derivation in Lecture 11!

## Act 2: Conditional Variance & The 4.5-Line Proof of the Law of Total Variance (L12 11:24–19:38, §4.3)
- **Conditional Variance as a Number (`11:24–12:55`)**:
  - Inside the conditional universe where $Y = y$ is fixed, the conditional distribution of $X$ has both a mean $\mathbb{E}[X \mid Y = y]$ and a variance — the expected squared distance from that conditional mean, computed using conditional probabilities:
    $$\operatorname{var}(X \mid Y = y) = \mathbb{E}\!\left[(X - \mathbb{E}[X \mid Y = y])^2 \;\middle|\; Y = y\right].$$
  - For fixed $y$, this is a specific nonnegative number.
- **Conditional Variance as a Random Variable (`12:55–14:09`)**:
  - Repeating the same abstraction: before observing $Y$, the conditional variance depends on $Y$. Thus $\operatorname{var}(X \mid Y)$ (with capital $Y$) is formally the **random variable** (a function of $Y$) that takes the numerical value $\operatorname{var}(X \mid Y = y)$ whenever $Y$ takes value $y$.
- **Question Hold #1 — The Naive One-Term Variance Trap (`14:09–14:40`)**:
  - By analogy with $\mathbb{E}[\mathbb{E}[X \mid Y]] = \mathbb{E}[X]$, one is tempted to guess $\operatorname{var}(X) = \mathbb{E}[\operatorname{var}(X \mid Y)]$. **FALSE!**
  - Counter-intuition: if every conditional distribution is tightly concentrated around its own mean ($\operatorname{var}(X \mid Y)$ small or zero), yet those conditional means are wildly spread apart, $\operatorname{var}(X)$ is still huge!
- **Statement of the Law of Total Variance (`14:30–15:11`)**:
  $$\operatorname{var}(X) = \mathbb{E}\!\left[\operatorname{var}(X \mid Y)\right] + \operatorname{var}\!\left(\mathbb{E}[X \mid Y]\right).$$
- **The 4.5-Line Algebraic Proof (`15:11–18:24`)**:
  - Line (a) Unconditional variance shortcut: $\operatorname{var}(X) = \mathbb{E}[X^2] - (\mathbb{E}[X])^2$.
  - Line (b) Conditional universe analog (equality of RVs): $\operatorname{var}(X \mid Y) = \mathbb{E}[X^2 \mid Y] - (\mathbb{E}[X \mid Y])^2$.
  - Line (c) Take expectations of both sides of (b), applying LIE to $\mathbb{E}[\mathbb{E}[X^2 \mid Y]] = \mathbb{E}[X^2]$:
    $$\mathbb{E}[\operatorname{var}(X \mid Y)] = \mathbb{E}[X^2] - \mathbb{E}\!\left[(\mathbb{E}[X \mid Y])^2\right].$$
  - Line (d) Apply the variance shortcut $\operatorname{var}(Z) = \mathbb{E}[Z^2] - (\mathbb{E}[Z])^2$ to the RV $Z = \mathbb{E}[X \mid Y]$, noting via LIE that $\mathbb{E}[Z] = \mathbb{E}[\mathbb{E}[X \mid Y]] = \mathbb{E}[X]$:
    $$\operatorname{var}(\mathbb{E}[X \mid Y]) = \mathbb{E}\!\left[(\mathbb{E}[X \mid Y])^2\right] - (\mathbb{E}[X])^2.$$
  - Line (e) Add equations (c) and (d): the middle term $\mathbb{E}[(\mathbb{E}[X \mid Y])^2]$ cancels identically (`-` and `+`), leaving $\mathbb{E}[X^2] - (\mathbb{E}[X])^2 = \operatorname{var}(X)$.
- **Tsitsiklis's Candid Meta-Remark (`18:24–19:38`)**:
  - *"This is one of those proofs that do not convey any intuition"* — it serves as a vital symbol-fluency check.
  - Deep inference preview: later in the course, $\mathbb{E}[X \mid Y]$ will be interpreted as an optimal estimator of $X$ given measurement $Y$, linking these variances to estimation error. Immediately now, we gain concrete intuition from a "baby example".
- **Cotton-Paper Plate #1 (`§4.3`)**: *From Numbers to Random Variables: Law of Iterated Expectations & Law of Total Variance Codex*.

## Act 3: Quiz Scores Across Sections — Within-Group vs. Between-Group Variability (L12 19:38–31:18, §4.3)
- **Setup & Direct Class Average (`19:38–20:43`)**:
  - A class of $30$ students is divided into two sections:
    - Section 1 ($Y = 1$): $10$ students ($P(Y = 1) = 10/30 = 1/3$), quiz mean $= 90$.
    - Section 2 ($Y = 2$): $20$ students ($P(Y = 2) = 20/30 = 2/3$), quiz mean $= 60$.
  - Experiment: pick a student uniformly at random from the $30$ students; let $X$ = quiz score, $Y$ = section number.
  - Direct unconditional mean: $\mathbb{E}[X] = \frac{10 \times 90 + 20 \times 60}{30} = \frac{900 + 1200}{30} = 70$.
- **Conditional Expectation — Elementary Numbers vs. Abstract RV (`20:43–22:27`)**:
  - Elementary numbers: $\mathbb{E}[X \mid Y = 1] = 90$, $\mathbb{E}[X \mid Y = 2] = 60$.
  - Abstract RV $\mathbb{E}[X \mid Y]$: equals $90$ with probability $1/3$, and $60$ with probability $2/3$.
- **LIE Verification (`22:27–23:36`)**:
  - $\mathbb{E}[\mathbb{E}[X \mid Y]] = \frac{1}{3}(90) + \frac{2}{3}(60) = 30 + 40 = 70$ — exact match!
  - Intuition: the overall class average equals the student-count weighted average of section averages.
- **Question Hold #2 — Variance of the Conditional Expectation (`23:36–24:36`)**:
  - Mean of $\mathbb{E}[X \mid Y]$ is $70$. Deviations: $90 - 70 = +20$ (prob $1/3$) and $60 - 70 = -10$ (prob $2/3$).
  - What is $\operatorname{var}(\mathbb{E}[X \mid Y])$: $100$, $200$, or $225$?
  - Resolution: $\frac{1}{3}(20)^2 + \frac{2}{3}(-10)^2 = \frac{400}{3} + \frac{200}{3} = \frac{600}{3} = 200$.
- **Conditional Variance RV & Tsitsiklis's "Call It $Z$" Rule (`24:36–27:27`)**:
  - Given within-section variances: $\operatorname{var}(X \mid Y = 1) = 10$ (Section 1) and $\operatorname{var}(X \mid Y = 2) = 20$ (Section 2).
  - As a random variable, $\operatorname{var}(X \mid Y)$ takes value $10$ with prob $1/3$ ($Y = 1$) and $20$ with prob $2/3$ ($Y = 2$).
  - Tsitsiklis's notation-taming advice (`26:57–27:27`): *"Don't get intimidated by the fact that this random variable is described by a string of seven or eight symbols instead of a single letter — just call it $Z$!"*
- **Computing $\mathbb{E}[\operatorname{var}(X \mid Y)]$ & Total Quiz Variance (`27:27–28:15`)**:
  - $\mathbb{E}[\operatorname{var}(X \mid Y)] = \mathbb{E}[Z] = \frac{1}{3}(10) + \frac{2}{3}(20) = \frac{50}{3} \approx 16.67$.
  - Law of Total Variance combines both terms:
    $$\operatorname{var}(X) = \mathbb{E}[\operatorname{var}(X \mid Y)] + \operatorname{var}(\mathbb{E}[X \mid Y]) = \frac{50}{3} + 200 = \frac{650}{3} \approx 216.67.$$
- **Physical Anatomy — Three-Section Sketch (Undergrads vs. Post-Docs, `28:15–31:18`)**:
  - Picturing three distinct sections (e.g., undergraduates, middle group, post-doctoral students):
    - $\mathbb{E}[\operatorname{var}(X \mid Y)]$: weighted average of **within-section variability** (how spread out scores are inside each individual section).
    - $\operatorname{var}(\mathbb{E}[X \mid Y])$: **between-section variability** (how widely separated the section means themselves are).
  - Overall variability of quiz scores cleanly decomposes into **Within-Section Spread + Between-Section Spread**!

## Act 4: Divide-and-Conquer Continuous Variance Without Integrals (L12 31:18–36:04, §4.3)
- **Two-Step Piecewise-Uniform Continuous PDF (`31:18–31:57`)**:
  - Given a continuous RV $X$ on $[0, 2]$ with piecewise-constant PDF: $f_X(x) = \frac{1}{3}$ on $[0, 1]$ and $f_X(x) = \frac{2}{3}$ on $(1, 2]$ ($0$ elsewhere).
  - Goal: find $\operatorname{var}(X)$ cleanly without computing tedious piecewise quadratic integrals!
- **Inventing an Auxiliary Indicator RV $Y$ (`31:57–32:18`)**:
  - Define discrete $Y = 1$ if $X \in [0, 1]$, and $Y = 2$ if $X \in (1, 2]$.
  - Subtle point noted by Tsitsiklis: here $Y$ is a deterministic function of $X$, with $P(Y = 1) = 1/3$ and $P(Y = 2) = 2/3$.
- **Conditional Uniform Universes (`32:18–33:07`)**:
  - Given $Y = 1$: $X \sim \operatorname{Uniform}[0, 1] \implies \mathbb{E}[X \mid Y = 1] = \frac{1}{2}$, $\operatorname{var}(X \mid Y = 1) = \frac{(1-0)^2}{12} = \frac{1}{12}$.
  - Given $Y = 2$: $X \sim \operatorname{Uniform}[1, 2] \implies \mathbb{E}[X \mid Y = 2] = \frac{3}{2}$, $\operatorname{var}(X \mid Y = 2) = \frac{(2-1)^2}{12} = \frac{1}{12}$.
- **Overall Mean via LIE (`33:07–33:45`)**:
  - $\mathbb{E}[X] = \frac{1}{3}\cdot\frac{1}{2} + \frac{2}{3}\cdot\frac{3}{2} = \frac{1}{6} + \frac{6}{6} = \frac{7}{6}$.
- **Between-Piece Variance $\operatorname{var}(\mathbb{E}[X \mid Y])$ (`33:45–34:54`)**:
  - Deviations of conditional means from $\frac{7}{6}$: $\frac{1}{2} - \frac{7}{6} = -\frac{2}{3}$ (prob $1/3$) and $\frac{3}{2} - \frac{7}{6} = +\frac{1}{3}$ (prob $2/3$).
  - $\operatorname{var}(\mathbb{E}[X \mid Y]) = \frac{1}{3}\!\left(-\frac{2}{3}\right)^2 + \frac{2}{3}\!\left(\frac{1}{3}\right)^2 = \frac{4}{27} + \frac{2}{27} = \frac{6}{27} = \frac{2}{9}$.
- **Question Hold #3 — Constant Conditional Variance Check (`34:54–35:29`)**:
  - Verbatim Tsitsiklis classroom question (*"Any guesses what this number is?"*): since $\operatorname{var}(X \mid Y = 1) = \frac{1}{12}$ and $\operatorname{var}(X \mid Y = 2) = \frac{1}{12}$, what is $\mathbb{E}[\operatorname{var}(X \mid Y)]$ — $1/12$, $1/6$, or $5/36$?
- **Zero-Integral Final Variance (`35:15–36:04`)**:
  - Resolution: $\operatorname{var}(X \mid Y)$ is a deterministic constant equal to $\frac{1}{12}$ no matter what $Y$ turns out to be, so $\mathbb{E}[\operatorname{var}(X \mid Y)] = \frac{1}{12}$!
  - Adding both components:
    $$\operatorname{var}(X) = \frac{1}{12} + \frac{2}{9} = \frac{3 + 8}{36} = \frac{11}{36}.$$
  - (Cross-check via direct integration: $\mathbb{E}[X^2] = \frac{1}{3}\cdot\frac{1}{3} + \frac{2}{3}\cdot\frac{7}{3} = \frac{5}{3} = \frac{60}{36}$, $\operatorname{var}(X) = \frac{60}{36} - \frac{49}{36} = \frac{11}{36}$.)
- **Cotton-Paper Plate #2 (`§4.3`)**: *Two-Face Variance Decomposition & Divide-and-Conquer Codex*.

## Act 5: Sum of a Random Number of Independent RVs — Weekend Bookstore Mean (L12 36:04–44:14, §4.5)
- **The Weekend Bookstore Shopping Spree (`36:04–37:19`)**:
  - *"By now you're all in love with probability"* — over the weekend you visit a random nonnegative integer number $N$ of bookstores to buy probability books, spending a random amount $X_i$ at the $i$-th store.
  - Total amount spent:
    $$Y = X_1 + X_2 + \dots + X_N = \sum_{i=1}^{N} X_i$$
    (with $Y = 0$ if $N = 0$).
- **Three Crucial Probabilistic Assumptions (`37:19–37:53`)**:
  - *"Each time you enter as a brand-new person, mind clear"*:
    1. **Identically distributed**: $X_1, X_2, \dots$ share the same distribution (common mean $\mathbb{E}[X]$, common variance $\operatorname{var}(X)$).
    2. **Mutually independent**: spending at store $i$ is independent of spending at every other store.
    3. **Independent of $N$**: all $X_i$'s are independent of the random store count $N$.
- **Why Fixed-Sum Linearity Cannot Be Invoked Directly (`37:53–39:32`)**:
  - Ordinary linearity of expectation ($\mathbb{E}[X_1 + \dots + X_n] = \sum_{i=1}^n \mathbb{E}[X_i]$) was established only for a *fixed* deterministic number $n$ of summands.
  - Divide-and-conquer strategy: transport into the conditional universe where $N = n$ is fixed, compute the conditional expectation there, and apply LIE!
- **Conditioning on $N = n$ & Dropping Independent Conditioning (`39:32–40:45`)**:
  - Fix $N = n$ (e.g. $n = 10$ stores):
    $$\mathbb{E}[Y \mid N = n] = \mathbb{E}[X_1 + \dots + X_n \mid N = n].$$
  - Step 1: inside the universe $\{N = n\}$, replace random upper limit $N$ by fixed integer $n$.
  - Step 2: because $N$ is independent of $(X_1, \dots, X_n)$, the event $\{N = n\}$ carries zero information about the $X_i$'s — **drop the conditioning** cleanly!
  - Step 3: ordinary linearity + identical distributions yield $\mathbb{E}[X_1 + \dots + X_n] = n\,\mathbb{E}[X]$.
- **Promoting to a Random Variable Equality & Applying LIE (`40:45–43:06`)**:
  - Number equality $\mathbb{E}[Y \mid N = n] = n\,\mathbb{E}[X]$ holds for every realization $n$, hence as random variables:
    $$\mathbb{E}[Y \mid N] = N\,\mathbb{E}[X].$$
  - Taking expectations via LIE, recognizing that $\mathbb{E}[X]$ is a deterministic constant number that pulls cleanly outside $\mathbb{E}[\cdot]$:
    $$\mathbb{E}[Y] = \mathbb{E}\!\left[\mathbb{E}[Y \mid N]\right] = \mathbb{E}\!\left[N\,\mathbb{E}[X]\right] = \mathbb{E}[N]\,\mathbb{E}[X].$$
- **Concrete Check & Tsitsiklis's "Harvard Friends" Teaser (`43:06–44:14`)**:
  - If you expect $10$ stores and $\$100$ per store, you expect $10 \times \$100 = \$1,000$.
  - *"You're not going to impress your Harvard friends if you tell them that story"* — reasoning "on the average" happens to guess the right mean. *"But you will be able to impress your Harvard friends if you tell them you can actually calculate the variance of how much you spend!"*

## Act 6: Variance of a Random Sum & Lecture 12 Grand Synthesis (L12 44:14–47:48, §4.5)
- **Setting Up Law of Total Variance for $Y = \sum_{i=1}^N X_i$ (`44:00–44:46`)**:
  - $\operatorname{var}(Y) = \mathbb{E}[\operatorname{var}(Y \mid N)] + \operatorname{var}(\mathbb{E}[Y \mid N])$.
  - Total uncertainty in weekend spending comes from two orthogonal mechanisms: randomness in *how many stores* you visit ($N$) plus randomness in *how much you spend inside each store* ($X_i$).
- **Question Hold #4 — Pulling Constant $\mathbb{E}[X]$ Out of Variance (`44:14–45:21`)**:
  - Since $\mathbb{E}[Y \mid N] = N\,\mathbb{E}[X]$ and $\mathbb{E}[X]$ is a constant number, what is $\operatorname{var}(N\,\mathbb{E}[X])$: $\mathbb{E}[X]\,\operatorname{var}(N)$, $(\mathbb{E}[X])^2\,\operatorname{var}(N)$, or $\operatorname{var}(X)\,\operatorname{var}(N)$?
- **Between-Store-Count Term (`44:46–45:35`)**:
  - Multiplying a random variable by a constant scales its variance by the **square** of that constant:
    $$\operatorname{var}\!\left(\mathbb{E}[Y \mid N]\right) = \operatorname{var}\!\left(N\,\mathbb{E}[X]\right) = (\mathbb{E}[X])^2\,\operatorname{var}(N).$$
  - This captures the variance of spending purely attributable to fluctuations in the random number of stores $N$.
- **Within-Store Conditional Variance (`45:35–46:26`)**:
  - Fix $N = n$ stores: dropping independent conditioning yields the variance of a fixed sum of $n$ independent identically distributed RVs:
    $$\operatorname{var}(Y \mid N = n) = \operatorname{var}(X_1 + \dots + X_n \mid N = n) = \operatorname{var}(X_1 + \dots + X_n) = n\,\operatorname{var}(X).$$
  - Since both $\operatorname{var}(Y \mid N)$ and $N\,\operatorname{var}(X)$ equal $n\,\operatorname{var}(X)$ for every realization $N = n$, they are identical as random variables:
    $$\operatorname{var}(Y \mid N) = N\,\operatorname{var}(X).$$
- **Expected Conditional Variance (`46:26–47:15`)**:
  - Taking expectations: remember $\operatorname{var}(X)$ is a fixed numerical constant, not a random variable! Pulling it outside $\mathbb{E}[\cdot]$ yields:
    $$\mathbb{E}\!\left[\operatorname{var}(Y \mid N)\right] = \mathbb{E}\!\left[N\,\operatorname{var}(X)\right] = \mathbb{E}[N]\,\operatorname{var}(X).$$
- **Master Random-Sum Variance Law & Sanity Limits (`47:15–47:48`)**:
  - Adding both pieces completes the formula:
    $$\operatorname{var}(Y) = \mathbb{E}[N]\,\operatorname{var}(X) + (\mathbb{E}[X])^2\,\operatorname{var}(N).$$
  - Dual boundary sanity checks:
    - Fixed $N = n$ ($\operatorname{var}(N) = 0$) $\implies \operatorname{var}(Y) = n\,\operatorname{var}(X)$.
    - Fixed spend $X = c$ ($\operatorname{var}(X) = 0$) $\implies Y = cN$ and $\operatorname{var}(Y) = c^2\,\operatorname{var}(N)$.
- **Cotton-Paper Plate #3 (`§4.5`)**: *Sum of a Random Number of Independent RVs Master Codex* (mean, variance, 3 independence pillars, and deterministic limit checks).
- **Lecture 12 Grand Constellation (`47:28–47:48`)**: Uniting the random-variable elevation of conditional expectation & variance, Law of Iterated Expectations, Law of Total Variance, and Random Sums — closing Chapter 4's core probability foundations and launching into the semester's next radical shift toward stochastic processes and inference!
