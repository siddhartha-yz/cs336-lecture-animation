# Visual Constitution · True 3B1B v4

Apply the [approved reading edition](READING.md) to course projects. The canvas and subtitle-band bans below govern the clean master, before post-compositing the separate bilingual viewing copy.

## 1. Core Aesthetic Philosophy
Every frame must feel like **living mathematical cinema**, never a narrated slide deck:
- **Velvet-Black Stage (`#000000`)**: Pure black canvas where luminous cyan (`#19B5FE`), gold (`#FFD43B`), emerald (`#2EC492`), coral (`#E84C5C`), and violet (`#B87BFF`) mathematical objects command full visual attention.
- **Geometry First, Words Whisper**: Show the mathematical object transforming in space (grids warping, vectors stretching, 3D surfaces slicing into contours, probability mass shifting). Keep on-screen text to crisp, individually written `g.tex` lines and sparse 1–3 word English anchors.
- **Archival 300gsm Cotton-Paper Plates (`g.paper` + `PAPER_INK`)**: Reserved for key formal theorems/derivations (~1 plate per 5–10 minutes). Uses tactile cream cotton paper, Prussian/vermilion/emerald fountain-pen inks, soft watercolor washes, booktabs rules, and a concise English textbook citation in the bottom-right corner (`y <= 875`).

## 2. Hard Bans (Enforced by `studio check` & GitHub CI)
1. **ZERO On-Screen CJK**: No Chinese characters on canvas or inside paper plates. In the clean master, Chinese lives strictly in external `.zh.srt` and soft-muxed `zho mov_text`.
2. **ZERO Camera Shimmer**: Never apply idle sinusoidal camera breathing; settled reading frames must achieve `60-frame static-shimmer = 0`.
3. **ZERO Text Clutter**: No top PPT bars, no bottom summary strips, no `bilingualAnchor()`, no `g.glass()`, no `"Act N"`/`"Next:"` bumpers, no non-citation prose `> 48` characters.
4. **ZERO Label/Formula Overlaps**: Every distinct visible `g.tex`/`g.text` pair must remain cleanly separated across all frames (`0.25s` collision X-ray = 0). Always use `phaseSwap(t)` for same-spot formula transitions.
5. **ZERO Half-Written Stalls**: Every `g.tex(..., {write})` starts at `0` (no non-zero floor) and finishes cleanly within `<= 2.5s`.
6. **ZERO Subtitle & Timer Intrusion**: `y = 890..1080` must remain spotless `#000000` on every frame; only on legacy timed `kind: "question"` cuts (never ordinary classroom questions), `(880..1040, 770..885)` must remain spotless `#000000` for the automatically mounted `180f` `#FFD43B` countdown arc.
7. **ZERO Flowchart Box Slop (`[V4-NO-BOX-SLOP]`)**: NEVER wrap equations, operators, channels, or abstract concepts in monotonous rectangular boxes (`g.rect()`). Represent abstract ideas with living 3Blue1Brown visual metaphors (`core/visuals.ts`): 3D polyhedra/hypercubes, probability area-slicing squares, live binary pixel mosaics, rotating 2.5D physical mechanisms, probability histograms, harmonic constellations, curly braces (`drawBrace`), and curved Bezier callout arcs (`drawCalloutArc`).
8. **ZERO Grainy Downscale Fonts & Low-Bitrate Compression**: Never bake small serif text (`16–24px`) onto a fixed `128px` sprite (`6×–8×` downscale breaks hairlines); `core/draw.ts` enforces adaptive `2×` supersampling (`sc = 0.50` for all even sizes) paired with constant-quality NVENC `-preset p6 -rc vbr -cq 16 -spatial-aq 1`.
9. **ZERO Premature Animations (`[V4-NO-BT-TIMING]`)**: Never trigger concept reveals via normalized `b.t` or pre-Whisper proportional estimates. Anchor every `onAt(b, frame, dur)` to `intake/word-timings.json` so animations land ON or right AFTER spoken words, and preserve natural breathing gaps (`+0.65s` mid-act / `+1.60s` act / `+1.50s` finale).
10. **ZERO Heuristic Subtitle Drift (`[SUB-SEGMENTS-MISSING]` / `[SUB-WAV-DRIFT]`)**: Every scene MUST author explicit 1:1 `segments: [{en, zh}]` with 100% EN token parity and pass 50ms WAV-RMS sentence-boundary verification + Whisper collapse healing.
11. **ZERO Unreviewed Delivery (`[REVIEW-MISSING]` / `[REVIEW-STALE]`)**: Every production episode MUST pass an independent read-only adversarial reviewer subagent audit and record cryptographic SHA-256 sign-off (`intake/review-signoff.json`) BEFORE `studio render` or PR merge.

## 3. Compositional Craft Guidelines (What Makes Viewers Feel "The Beauty of Mathematics")
- **Anchor every formula to live geometry**: Never leave an equation floating alone on an empty black screen — pair it with a transforming 2D coordinate grid, animated vector field, or 3D `cinema3d.ts` manifold whose live motion illustrates each colored symbol.
- **Color-bind math symbols consistently**: If matrix $A$ is `P.cyan`, eigenvector $v$ is `P.green`, and eigenvalue $\lambda$ is `P.gold`, keep that exact color binding across both the geometric arrows and the `g.tex` symbols (`\textcolor{...}{}`).
- **Generous breathing space**: Fill ~60–80% of the safe canvas (`x ∈ [80, 1840], y ∈ [70, 840]`) with clean figure-ground contrast and crisp visual hierarchy (1 hero object + 1 focal equation per moment).
