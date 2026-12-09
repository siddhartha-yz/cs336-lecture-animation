# Visual Constitution · True 3B1B v4

## 1. Core Aesthetic Philosophy
Every frame must feel like **living mathematical cinema**, never a narrated slide deck:
- **Velvet-Black Stage (`#000000`)**: Pure black canvas where luminous cyan (`#19B5FE`), gold (`#FFD43B`), emerald (`#2EC492`), coral (`#E84C5C`), and violet (`#B87BFF`) mathematical objects command full visual attention.
- **Geometry First, Words Whisper**: Show the mathematical object transforming in space (grids warping, vectors stretching, 3D surfaces slicing into contours, probability mass shifting). Keep on-screen text to crisp single-line `g.tex` equations and sparse 1–3 word English anchors.
- **Archival 300gsm Cotton-Paper Plates (`g.paper` + `PAPER_INK`)**: Reserved for key formal theorems/derivations (~1 plate per 5–10 minutes). Uses tactile cream cotton paper, Prussian/vermilion/emerald fountain-pen inks, soft watercolor washes, booktabs rules, and a concise English textbook citation in the bottom-right corner (`y <= 875`).

## 2. Hard Bans (Enforced by `studio check`)
1. **ZERO On-Screen CJK**: No Chinese characters on canvas or inside paper plates; Chinese lives strictly in external `.zh.srt` and soft-muxed `zho mov_text`.
2. **ZERO Camera Shimmer**: Never apply idle sinusoidal camera breathing; settled reading frames must achieve `60-frame static-shimmer = 0`.
3. **ZERO Text Clutter**: No top PPT bars, no bottom summary strips, no `bilingualAnchor()`, no `g.glass()`, no `"Act N"`/`"Next:"` bumpers, no non-citation prose `> 48` characters.
4. **ZERO Label/Formula Overlaps**: Every distinct visible `g.tex`/`g.text` pair must remain cleanly separated across all frames (`0.25s` collision X-ray = 0). Always use `phaseSwap(t)` for same-spot formula transitions.
5. **ZERO Half-Written Stalls**: Every `g.tex(..., {write})` starts at `0` (no non-zero floor) and finishes cleanly within `<= 2.5s`.
6. **ZERO Subtitle & Timer Intrusion**: `y = 890..1080` must remain spotless `#000000` on every frame; on `kind: "question"`, `(880..1040, 770..885)` must remain spotless `#000000` for the automatically mounted `180f` `#FFD43B` countdown arc.

## 3. Compositional Craft Guidelines (What Makes Viewers Feel "The Beauty of Mathematics")
- **Anchor every formula to live geometry**: Never leave an equation floating alone on an empty black screen — pair it with a transforming 2D coordinate grid, animated vector field, or 3D `cinema3d.ts` manifold whose live motion illustrates each colored symbol.
- **Color-bind math symbols consistently**: If matrix $A$ is `P.cyan`, eigenvector $v$ is `P.green`, and eigenvalue $\lambda$ is `P.gold`, keep that exact color binding across both the geometric arrows and the `g.tex` symbols (`\textcolor{...}{}`).
- **Generous breathing space**: Fill ~60–80% of the safe canvas (`x ∈ [80, 1840], y ∈ [70, 840]`) with clean figure-ground contrast and crisp visual hierarchy (1 hero object + 1 focal equation per moment).
