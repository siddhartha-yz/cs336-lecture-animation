// Narang et al., Do Transformer Modifications Transfer Across Implementations
// and Applications?, Table 1 (main experiment; relative-attention baseline). https://arxiv.org/pdf/2102.11972#page=7
// The two losses are observed checkpoints, not a sampled training trajectory.
export const CHECKPOINTS = [65_536, 524_288] as const;
export const RUNS = [
  {name:'Vanilla Transformer',params:'223M',step:3.50,early:2.182,loss:1.838,sglue:71.66},
  {name:'RMS Norm',          params:'223M',step:3.68,early:2.167,loss:1.821,sglue:75.45},
  {name:'Rezero',            params:'223M',step:3.51,early:2.262,loss:1.939,sglue:61.69},
  {name:'Fixup',             params:'223M',step:2.95,early:2.382,loss:2.067,sglue:58.56},
] as const;
export const [LN,RMS]=RUNS;
// Ivanov et al., Table 1. "Other" includes the 0.03% elementwise work;
// statistical normalization is the operator class, not LayerNorm alone.
export const NORM_FLOPS=.0017, OTHER_FLOPS=1-NORM_FLOPS;
