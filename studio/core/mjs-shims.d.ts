declare module './fonts.mjs' {
  export const fontFaces: [string, string][];
  export const fonts: {serif: string; sans: string; mono: string};
}
declare module './edits.mjs' {
  export function pictureFrames(row: {frames: number; holdFrames?: number}): number;
}
