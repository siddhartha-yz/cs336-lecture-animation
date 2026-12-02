import {type ActPainter} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {captionStrip, paperExcerpt} from '../../scaffold';

export const paintAct1: ActPainter = (g, b, row) => {
  if (row.id === 'convergent_evolution_amd_and_tpu' && row.paper) {
    return paperExcerpt(g, row, [
      "GPU SM          ↔  TPU TensorCore",
      "GPU Tensor Core ↔  TPU MXU",
      "Shared memory   ↔  VMEM",
    ]);
  }
  return captionStrip(g, b, P.cyan);
};
