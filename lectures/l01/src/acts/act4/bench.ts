// Act 4's common measuring rail. Its units change (bytes, code points, IDs);
// its left and right stops do not.
import {Clock, Stage, ease} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export const left = 248, right = 1672, width = right - left;
export const inks = [P.cyan, P.purple, P.green, P.gold] as const;
export const at = (b: Clock, key: string, frames = 24, delay = 0) =>
  ease((b.frame - b.row.cues[key] - delay) / frames);
export const age = (b: Clock, key: string) => b.frame - b.row.cues[key];
export const hex = (n: number, digits = 2) => n.toString(16).toUpperCase().padStart(digits, '0');
export const digits = (n: number) => n.toLocaleString('en-US');
export const visible = (s: string) => s.replaceAll(' ', '␣');
type Align = 'left' | 'center' | 'right';
export function term(g: Stage, s: string, x: number, y: number, size = 31,
  a = 1, ink: string = P.white, align: Align = 'left') {
  g.text(s, x, y, size, 'anchor', {font: 'math', align, color: ink, a});
}
export function mono(g: Stage, s: string | number, x: number, y: number, size = 32,
  a = 1, ink: string = P.white, align: Align = 'center') {
  // Request the monochrome TEXT presentation on canvas only. Feeding a
  // variation selector into the specimen above would add three UTF-8 bytes.
  const display = s === '🌍' ? '🌍\uFE0E' : String(s);
  g.text(display, x, y, size, 'sample', {font: 'mono', align, color: ink, a});
}
export function math(g: Stage, s: string, x: number, y: number, size = 44,
  a = 1, ink: string = P.white, align: Align = 'center') {
  g.text(s, x, y, size, 'formula', {font: 'math', align, color: ink, a});
}
export function under(g: Stage, x: number, end: number, y: number, ink: string, a = 1) {
  g.path([[x, y - 11], [x, y], [end, y], [end, y - 11]], ink, 2, a, true);
}

// The same thirteen code points and twenty bytes pass through three instruments.
export const specimen = 'Hello, 🌍! 你好!';
export const glyphs = Array.from(specimen);
const encoder = new TextEncoder();
export const utf8 = (s: string) => Array.from(encoder.encode(s));
export const octets = utf8(specimen);
export const charSizes = glyphs.map(s => utf8(s).length);
export function offsets(sizes: readonly number[]) {
  const edges = [0];
  for (const n of sizes) edges.push(edges[edges.length - 1] + n);
  return edges;
}
// tiktoken o200k_base: decode_single_token_bytes, not per-token UTF-8
// decoding. The fourth byte of the globe is a token by itself.
export const modernIds = [13225, 11, 130321, 235, 0, 220, 177519, 0] as const;
export const byteEdges = offsets([5, 1, 4, 1, 1, 1, 6, 1]);
export const wordParts = ['I', "'ll", ' say', ' supercalifragilisticexpialidocious', '!'] as const;
export const wordText = wordParts.join('');
export const wordEdges = offsets(wordParts.map(s => utf8(s).length));
