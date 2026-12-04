// lecture_10.py, compute_transformer_stats / llama2_13b_config.
// GB and TB/s are decimal. The MiB readout is the only binary unit on the bench.
export const S = 1024, D = 5120, F = 13824, L = 40, N = 40, K = 40, H = 128, V = 32000;
export const embedding = 2 * V * D;
export const mlp = 3 * D * F * L;
export const attention = (2 * D * N * H + 2 * D * K * H) * L;
export const parameters = embedding + mlp + attention;
export const W = 2 * parameters;
export const C = S * K * H * L * 2 * 2;
export const beta = 3.35e12, GB = 1e9, capacity = 80 * GB;
export const bytes = (batch:number) => W + batch * C;
export const millis = (batch:number) => 1000 * bytes(batch) / beta;
export const rate = (batch:number) => batch * beta / bytes(batch);
export const ceiling = beta / C;
export const lastBatch = Math.floor((capacity - W) / C);
