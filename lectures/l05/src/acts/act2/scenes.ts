import {type ActPainter} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {captionStrip, paperExcerpt} from '../../scaffold';

export const paintAct2: ActPainter = (g, b, row) => {
  if (row.id === 'from_pixel_shaders_to_volta_v100' && row.paper) {
    return paperExcerpt(g, row, [
      "2001    Matrix multiply via pixel shaders",
      "2017    Matrix multiply on Volta Tensor Cores",
    ]);
  }
  return captionStrip(g, b, P.green);
};
