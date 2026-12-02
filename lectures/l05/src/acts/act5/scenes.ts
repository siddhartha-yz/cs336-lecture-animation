import {type ActPainter} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {captionStrip, paperExcerpt} from '../../scaffold';

export const paintAct5: ActPainter = (g, b, row) => {
  if (row.id === 'torch_compile_inductor_and_triton' && row.paper) {
    return paperExcerpt(g, row, [
      "@torch.compile",
      "def f(x):",
      "    return x.sin()**2 + x.cos()**2",
    ]);
  }
  return captionStrip(g, b, P.orange);
};
