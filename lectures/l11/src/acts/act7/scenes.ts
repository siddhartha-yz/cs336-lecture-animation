import type {Shot} from '../../timeline';
import {Clock, Stage, ease} from './geometry';
import {outerProduct, expandActivation, updateQuestion, carriesTerm} from './outer-product';
import {matchUpdate, lossProgress, layerRate} from './spectral';
import {parameterizations} from './comparison';
import {baselineTransfer, trainableGains, signsAndDecay} from './transfer';
import {bothTools, closing} from './closing';

const painters: Record<string, (g: Stage, b: Clock) => void> = {
  one_example_one_outer_product: outerProduct,
  expand_the_new_activation: expandActivation,
  how_big_must_the_update_be: updateQuestion,
  match_the_update_norm: matchUpdate,
  ask_for_loss_progress: lossProgress,
  solve_for_the_layer_rate: layerRate,
  what_moves_under_the_base_rate: parameterizations,
  test_the_transfer: baselineTransfer,
  when_the_gain_is_trainable: trainableGains,
  signs_and_weight_decay: signsAndDecay,
  keep_both_tools: bothTools,
  closing_end: closing,
};

export function paintAct7(g: Stage, b: Clock, row: Shot) {
  painters[row.id](g,b);
  // Keep the question fully legible in its editorial hold. Closing has its own word-timed fade.
  if (row.holdFrames || b.remaining > 20) return;
  const a = ease((b.remaining-1)/19);
  for (const mark of g.items) {
    // Clear the graph before the opaque paper cutaway borrows its last pose.
    if (mark.kind !== 'text' && row.id !== 'test_the_transfer') continue;
    if (row.id === 'expand_the_new_activation' && mark.kind === 'text' && carriesTerm(mark.value)) continue;
    mark.a *= a;
  }
}
