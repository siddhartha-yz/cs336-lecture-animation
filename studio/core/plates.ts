export type PlateSpec = {file: string; kind: 'raster' | 'vector'; pixels: [number, number]};
export const plates: Record<string, PlateSpec> = {};
