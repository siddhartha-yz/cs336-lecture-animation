import {setPlateImage} from '../../draw';
import {PALETTE as P} from '../../theme/palette';
import {facsimileRuns} from './arc-facsimile';

const width = 1015, height = 442;
export const arcPlate = 'act3-arc-challenge-original';
let cached: CanvasImageSource | null | undefined;

// The act owns the plate, so both renderers can seek straight to its first
// frame without a network request, an image-load race or a global asset edit.
function sheet(): HTMLCanvasElement | null {
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  // The worker bundle lives in TMPDIR. Resolve the installed renderer from
  // either its project working directory or the script that launched it.
  const loader = process.getBuiltinModule('node:module') as typeof import('node:module');
  const requireFromLecture = loader.createRequire(process.cwd() + '/package.json');
  let binding: string;
  try {
    binding = requireFromLecture.resolve('@napi-rs/canvas', {paths: [process.cwd(), process.argv[1] || '.']});
  } catch (error) {
    // Geometry-only consumers can inspect the same plate mark without Skia.
    if ((error as NodeJS.ErrnoException).code === 'MODULE_NOT_FOUND') return null;
    throw error;
  }
  return requireFromLecture(binding).createCanvas(width, height);
}

export function mountArcPlate() {
  if (cached === null) return;
  if (!cached) {
    const canvas = sheet();
    if (!canvas) { cached = null; return; }
    const ctx = canvas.getContext('2d')!;
    const pixels = ctx.createImageData(width, height);
    const channels = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    const base = channels(P.paper);
    const palette = [P.bg, P.magenta, P.orange, P.blue, P.cyan].flatMap(ink => {
      const rgb = channels(ink);
      return Array.from({length: 16}, (_, k) => [...base.map((v, j) => v + k / 15 * (rgb[j] - v)), 255]);
    });
    const bytes = atob(facsimileRuns);
    let i = 0, dst = 0;
    while (i < bytes.length) {
      const color = palette[bytes.charCodeAt(i++)];
      let count = 0, shift = 0, byte: number;
      do {
        byte = bytes.charCodeAt(i++);
        count += (byte & 127) << shift;
        shift += 7;
      } while (byte & 128);
      for (let n = 0; n < count; n++, dst += 4) pixels.data.set(color, dst);
    }
    ctx.putImageData(pixels, 0, 0);
    cached = canvas;
  }
  setPlateImage(arcPlate, cached);
}
