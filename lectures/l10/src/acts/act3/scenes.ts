import type {Shot} from '../../timeline';
import {Clock, Stage, ease} from './geometry';
import {notation, slowest} from './quadrants';
import {byteLedger, projections, weightLimit} from './feedforward';
import {batchQuestion, batchSupply, prefillAxes} from './batch';
import {cancelFactors, contractions} from './attention';
import {flashAttention} from './flash';
import {privateHistories} from './histories';

const scenes: Record<string, (g: Stage, b: Clock) => void> = {
  four_workloads_one_notation: notation,
  three_projections_same_rows: projections,
  feedforward_byte_ledger: byteLedger,
  reuse_across_tokens_and_users: weightLimit,
  prefill_has_two_axes: prefillAxes,
  who_supplies_the_batch: batchSupply,
  queries_meet_their_histories: contractions,
  attention_without_score_spill: flashAttention,
  cancel_to_two_lengths: cancelFactors,
  can_more_users_help_attention: batchQuestion,
  weights_shared_histories_private: privateHistories,
  the_slowest_quadrant: slowest,
};

export function paintAct3(g: Stage, b: Clock, row: Shot) {
  scenes[row.id](g, b);
  // Retire type before the shared 26-frame geometry dissolve. The question
  // stays intact through its hold; wait for its ink to clear before the reveal.
  const enter = ease((b.frame - 19) / 18);
  const exit = row.kind === 'question' ? 1 : ease((b.remaining - 1) / 19);
  const answer = row.id === 'weights_shared_histories_private' ? enter : 1;
  if (enter * exit * answer < 1) {
    for (const m of g.items) m.a *= m.kind === 'text' ? enter * exit : answer;
  }
}
