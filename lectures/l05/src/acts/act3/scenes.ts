import {type ActPainter} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {captionStrip, paperExcerpt} from '../../scaffold';

export const paintAct3: ActPainter = (g, b, row) => {
  if (row.id === 'mxfp8_block_microscaling_architecture' && row.paper) {
    return paperExcerpt(g, row, [
      "32 × FP8    E4M3 / E5M2",
      " 1 × scale  E8M0",
    ]);
  }
  return captionStrip(g, b, P.purple);
};
