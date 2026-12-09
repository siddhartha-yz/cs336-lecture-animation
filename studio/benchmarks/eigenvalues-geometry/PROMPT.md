# Clean-Room Zero-Shot Benchmark Prompt

Open a brand-new, zero-history coding agent session (e.g. Neon) with workspace root set directly to `studio/`, and paste this single prompt verbatim:

```text
Follow `AGENTS.md` and `VISUAL_CONSTITUTION.md` strictly to create a 5-scene (~3.5 min) True 3B1B v4 mathematical animation project with slug `eigenvalues-geometry` grounded 100% in `benchmarks/eigenvalues-geometry/source.md`. Use `--mode synthetic` for the 60fps clock so zero cloud APIs are called. Ensure the 5 scenes cover: (1) 2D grid warp & invariant eigen-lines, (2) 3D symmetric quadratic form surface & principal axes via `cinema3d`, (3) 300gsm archival cotton-paper plate for the characteristic polynomial derivation (`g.paper` + `PAPER_INK`), (4) a `kind: "question"` pause on 90-degree rotation with spotless timer clearance, and (5) `phaseSwap` eigendecomposition & matrix powers finale. Run `./bin/studio check`, `./bin/studio preview` (visually inspect and polish every PNG), `./bin/studio render --workers 1`, and `./bin/studio qa` (visually inspect the final QA frames) until 100% green.
```
