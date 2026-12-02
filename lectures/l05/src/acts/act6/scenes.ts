import {type ActPainter} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {captionStrip, paperExcerpt} from '../../scaffold';

export const paintAct6: ActPainter = (g, b, row) => {
  if (row.id === 'karpathy_nanogpt_50257_to_50304_win' && row.paper) {
    return paperExcerpt(g, row, [
      "− vocab_size = 50257",
      "+ vocab_size = 50304    # 128 × 393",
    ]);
  }
  return captionStrip(g, b, P.blue);
};
