import {type ActPainter} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {captionStrip, paperExcerpt} from '../../scaffold';

export const paintAct7: ActPainter = (g, b, row) => {
  if (row.id === 'flashattention_sram_tile_walkthrough' && row.paper) {
    return paperExcerpt(g, row, [
      "SRAM         Qᵢ, Oᵢ, mᵢ, ℓᵢ",
      "HBM → SRAM   (Kⱼ, Vⱼ)",
    ]);
  }
  return captionStrip(g, b, P.cyan);
};
