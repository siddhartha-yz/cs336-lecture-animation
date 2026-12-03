// Decimal GB throughout. Keep the byte counts exact until formatting the readout.
export const D = 5120, F = 13824, V = 32000, L = 40, K = 40, H = 128, S = 1024;
export const parameters = 2 * V * D + L * (3 * D * F + 4 * D * D);
export const W = 2 * parameters;
export const C = S * L * K * H * 2 * 2;
export const beta = 3.35e12, capacity = 80e9;
export const bytes = (batch: number) => W + batch * C;
export const ms = (batch: number) => 1000 * bytes(batch) / beta;
export const rate = (batch: number) => batch * beta / bytes(batch);
export const fit = (capacity - W) / C;

export function decimal(value: number, digits: number) {
  return value.toLocaleString('en-US', {minimumFractionDigits: digits, maximumFractionDigits: digits});
}

export const readings = (batch: number) => ({
  memory: decimal(bytes(batch) / 1e9, 3) + ' GB',
  time: decimal(ms(batch), 3) + ' ms/步',
  output: decimal(rate(batch), 2) + ' tokens/s',
});
