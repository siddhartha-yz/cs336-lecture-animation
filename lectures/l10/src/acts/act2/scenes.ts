import {Clock, Stage, ease, mix} from './geometry';
import {oneWeightMatrix, multiplyAddAndWrite, operands} from './matrices';
import {threeRectangles, thinBatch} from './intensity';
import {hardwareBalance, oneRow} from './hardware';
import {headsPerGroup} from './heads';
import {rerunPrefix, prefixQuestion} from './prefix';
import {immutablePrefix, prefillAndAppend, cacheSlot} from './cache';

const scenes: Record<string, (g: Stage, b: Clock) => void> = {
  one_weight_matrix: oneWeightMatrix,
  multiply_add_and_write: multiplyAddAndWrite,
  three_rectangles_one_ratio: threeRectangles,
  thin_batch_limit: thinBatch,
  hardware_balance: hardwareBalance,
  one_row_against_hbm: oneRow,
  heads_per_group: headsPerGroup,
  rerunning_the_prefix: rerunPrefix,
  which_prefix_entries_change: prefixQuestion,
  causal_prefix_is_immutable: immutablePrefix,
  prefill_then_append: prefillAndAppend,
  what_one_cache_slot_holds: cacheSlot,
};

const benchLabels = new Set([...operands.map(m => m.symbol), '×', '=']);
export function paintAct2(g: Stage, b: Clock) {
  const {id, kind} = b.row;
  scenes[id](g, b);
  // Give unrelated lettering separate exposure at the 26-frame compositor
  // joins. The operand bench and the two aligned prefix rows stay registered.
  const enter = ease((b.frame - 13) / 18);
  const exit = kind === 'question' ? 1 : ease((b.remaining - 1) / 11);
  if (enter === 1 && exit === 1) return;
  for (const m of g.items) {
    if (m.kind === 'text') {
      if (benchLabels.has(m.value) && m.x < 1266) {
        if (id === 'one_weight_matrix') continue;
        if (id === 'multiply_add_and_write') {
          m.a *= exit;
          continue;
        }
      }
      if (id === 'causal_prefix_is_immutable' && (m.role === 'sample' || ['t','t + 1'].includes(m.value))) {
        m.a *= exit;
      } else m.a *= enter * exit;
    } else if (!['one_weight_matrix', 'multiply_add_and_write', 'hardware_balance'].includes(id)) {
      m.a *= mix(.24, 1, exit);
    }
  }
}
