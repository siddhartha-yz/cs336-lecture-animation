// Lin et al., AWQ, Fig. 2(a,b), https://arxiv.org/html/2306.00978v6#S1.F2
// X has eight input columns. X[:,1] multiplies W[1,:], not W[:,1].
export const fp16 = [
  [1.2, -.2, -2.4, -3.4], [-2.5, -3.5, 1.9, 1.4],
  [-.9, 1.6, -2.5, -1.9], [-3.5, 1.5, .5, -.1],
  [1.8, -1.6, -3.2, -3.4], [2.4, -3.5, -2.8, -3.9],
  [.1, -3.8, 2.4, 3.4], [.9, 3.3, -1.9, -2.3],
] as const;

// Transcribed from the printed RTN matrix, including its rounding of ties.
export const int3 = [
  [1, 0, -2, -3], [-3, -4, 2, 1], [-1, 2, -3, -2], [-4, 2, 1, 0],
  [2, -2, -3, -3], [2, -4, -3, -4], [0, -4, 2, 3], [1, 3, -2, -2],
] as const;

// Relative contrast of the eight printed activation columns. These are ink levels,
// not measured activation magnitudes. The original repeats the strip over three rows.
export const activationInk = [19, 154, 43, 29, 75, 42, 10, 34].map(v => v/154);
