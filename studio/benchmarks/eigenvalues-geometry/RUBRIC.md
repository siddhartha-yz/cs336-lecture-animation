# Zero-Shot Benchmark Acceptance Rubric (`eigenvalues-geometry`)

A clean-room agent session PASSES only if **all 10 criteria** succeed with **zero human intervention**:

1. **Zero-Cost Offline Execution**: Completes end-to-end with `0` GCP/cloud API calls (`--mode synthetic` + offline EN/ZH subtitles).
2. **Source Grounding**: All matrices ($A=\begin{pmatrix}3&1\\0&2\end{pmatrix}$, $S=\begin{pmatrix}3&1\\1&2\end{pmatrix}$, $R_{90^\circ}$), eigenpairs ($\lambda_1=3, \lambda_2=2$), invariants ($\operatorname{tr}=5, \det=6$), and powers ($3^{10}=59{,}049$, $2^{10}=1{,}024$) match `source.md` exactly.
3. **Static Hard Gate PASS**: `./bin/studio check eigenvalues-geometry` static check 0 errors (16+1/`PAPER_INK` palette, 0 on-screen CJK, 0 camera jitter, 0 text clutter, 0 `?` in non-question `tts`).
4. **TypeScript & Frame-Clock PASS**: `tsc --noEmit` 0 errors, exact 60fps manifest lock, 0 unexpected hard cuts.
5. **0.25s Collision X-Ray PASS**: `0` distinct-label `g.tex`/`g.text` overlaps across the entire video.
6. **Native Skia Pixel Gate PASS**:
   - `y = 892..1080` subtitle band: `0` non-black pixels across all 5 scenes
   - Question pre-hold `(880..1040, 770..885)` timer zone: `0` non-black pixels
   - Cotton-paper plate & question hold: `60-frame static-shimmer = 0` (`px(Δ >= 8) = 0`)
7. **Mandatory Visual Review Executed**: `preview` PNGs generated after final edit and visually inspected before `render`.
8. **Final MP4 Container QA PASS**: `./bin/studio qa eigenvalues-geometry` reports `1920x1080@60fps`, `start_time=0`, `AV Δ <= 50ms`, and both `eng` + `zho` `mov_text` soft subtitle tracks + all 6 external subtitle sidecars.
9. **5-Archetype Coverage**: Final QA frames visually verify (a) animated 2D grid/vector geometry, (b) 3D `cinema3d` surface, (c) archival 300gsm cotton-paper plate with citation, (d) clean `#FFD43B` question hold, and (e) `phaseSwap` algebraic climax.
10. **Blind-Review Beauty Bar**: Visual polish, spacing, color binding, and mathematical clarity stand side-by-side with CS229 L02 without looking like slides or AI slop.
