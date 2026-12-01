// Raw GPT-2 byte-BPE spans (spaces belong to the following token). See sources.md.
export type Piece = readonly [raw: string, id: number];
export const opening: Piece[] = [['Token', 30642], ['ization', 1634]];
export const fruit: Piece[] = [['st', 301], ['raw', 1831], ['berry', 8396]];
export const sum: Piece[] = [['127', 16799], [' +', 1343], [' 6', 718], ['77', 3324], [' =', 796], [' 8', 807], ['04', 3023]];
export const greeting = {enText: 'Thank you', zhText: '谢谢', en: [10449, 345], zh: [164, 108, 95, 164, 108, 95]};
export const phrase: Piece[] = [['ice', 501], [' cream', 8566], [' shop', 6128]];
export const separate: Piece[] = [...phrase.slice(0, 2), [' ', 220], ['shop', 24643]];
// Signed chart heights, rounded to whole percentages on ONE scale across all rows.
// GPT-2 small, W[token_id, :8]. These are plotted coordinates, not a model asset.
export const profiles = [
  [23, -36, -8, 66, 50, -8, -80, -41],
  [-25, 19, 10, -37, 26, -9, -100, -15],
  [-33, -2, 55, -4, 25, 76, -78, -40],
] as const;
export const raw = (pieces: Piece[]) => pieces.map(([s]) => s).join('');
export const visible = (s: string) => s.replaceAll(' ', '␣');
