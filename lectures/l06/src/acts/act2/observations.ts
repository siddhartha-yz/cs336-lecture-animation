// Recorded results, not an ideal N³ curve. The two traces used different clocks.
// A100: https://github.com/stanford-cs336/spring2025-lectures/blob/main/var/traces/lecture_06.json
// B200: https://github.com/stanford-cs336/lectures/blob/main/var/traces/lecture_06.json
export const dims = [1024, 2048, 4096, 8192, 16384];
export const a100Wall = [.870546, .839710, 3.146410, 21.685600, 162.935495];
// The public B200 sweep stops at 8192. Never extrapolate a fifth observed point.
export const b200Event = [.707808, .756427, 2.628907, 17.650891];

// Independent 2×, 3×, 4×, 5× sweeps, millisecond means from the A100 trace.
// The two shape sweeps are nearly flat on this run. Use the labeled zoom
// rather than inventing a monotone staircase or attributing a dispatch to a point.
export const mlpSweeps = [
  {key:'steps',name:'num_steps',ms:[11.32663,16.76170,22.02892,27.31093]},
  {key:'layers',name:'num_layers',ms:[9.70268,13.27395,16.85659,20.43430]},
  {key:'batch',name:'batch_size',ms:[6.08762,5.93662,6.07578,5.95824]},
  {key:'dim',name:'dim',ms:[6.06553,6.04924,6.00990,6.09144]},
] as const;

// Five non-overlapping device rows of the B200 naive_gelu profile (trace step 246).
export const kernelRanks = [
  ['BinaryFunctor',1.377729], ['AUnaryFunctor',.926785], ['CUDAFunctor_add',.460800],
  ['tanh_kernel_cuda',.309632], ['CUDAFunctorOnSelf_add',.309280],
] as const;

// A100 cdist (trace step 6773): self times only; parent CUDA totals overlap their children.
export const distanceTime = {total:440.121, mm:343.740, pow:22.304, sum:14.976, cat:29.888};
