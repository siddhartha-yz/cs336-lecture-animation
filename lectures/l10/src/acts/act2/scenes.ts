import {ease, type Clock, type Scene, type Stage} from './ink';
import {multiplyAddAndWrite, oneWeightMatrix, thinBatchLimit, threeRectanglesOneRatio} from './projection';
import {hardwareBalance, oneRowAgainstHBM} from './balance';
import {headsPerGroup} from './heads';
import {causalPrefixIsImmutable, rerunningThePrefix, whichPrefixEntriesChange} from './prefix';
import {prefillThenAppend, whatOneCacheSlotHolds} from './cache';
import {tokens} from './tokens';

const scenes: Record<string, Scene> = {
  one_weight_matrix: oneWeightMatrix,
  multiply_add_and_write: multiplyAddAndWrite,
  three_rectangles_one_ratio: threeRectanglesOneRatio,
  thin_batch_limit: thinBatchLimit,
  hardware_balance: hardwareBalance,
  one_row_against_hbm: oneRowAgainstHBM,
  heads_per_group: headsPerGroup,
  rerunning_the_prefix: rerunningThePrefix,
  which_prefix_entries_change: whichPrefixEntriesChange,
  causal_prefix_is_immutable: causalPrefixIsImmutable,
  prefill_then_append: prefillThenAppend,
  what_one_cache_slot_holds: whatOneCacheSlotHolds,
};

// These inscriptions belong to objects which physically survive a cut. Retire
// other lettering before its old geometry dissolves through the new drawing.
const memoryLabels = ['K', 'V', 'HBM'];
const retained: Record<string, readonly string[]> = {
  multiply_add_and_write: ['B', 'D', 'F', 'X[i, :]', 'W[:, j]', 'Y[i, j]', 'HBM'],
  one_row_against_hbm: ['0', '295.22', 'FLOP/byte'],
  which_prefix_entries_change: tokens,
  causal_prefix_is_immutable: tokens,
  prefill_then_append: [...tokens, ...memoryLabels],
  what_one_cache_slot_holds: memoryLabels,
};
const order = Object.keys(scenes);
export function paintAct2(g: Stage, b: Clock) {
  const {id} = b.row;
  scenes[id](g, b);
  if (b.frame >= 45 && b.remaining > 24) return;
  const i = order.indexOf(id), next = order[i + 1];
  const enter = i === 0 ? 1 : ease((b.frame - 21) / 23);
  const exit = next && b.row.kind !== 'question' ? ease((b.remaining - 1) / 23) : 1;
  for (const mark of g.items) {
    if (mark.kind !== 'text') continue;
    if (enter < 1 && !retained[id]?.includes(mark.value)) mark.a *= enter;
    if (exit < 1 && !retained[next]?.includes(mark.value)) mark.a *= exit;
  }
}
