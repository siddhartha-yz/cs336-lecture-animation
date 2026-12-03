import {ease, type Painter} from './ink';
import {workloadAxes, promptRows, requestBatch} from './workloads';
import {threeProducts, byteLedger, reuseRows} from './feedforward';
import {dotProducts} from './attention';
import {tiledAttention} from './flash';
import {cancelLengths} from './intensity';
import {moreUsers, privateHistories, slowest} from './decode';

const scenes: Record<string, Painter> = {
  four_workloads_one_notation: workloadAxes,
  three_projections_same_rows: threeProducts,
  feedforward_byte_ledger: byteLedger,
  reuse_across_tokens_and_users: reuseRows,
  prefill_has_two_axes: promptRows,
  who_supplies_the_batch: requestBatch,
  queries_meet_their_histories: dotProducts,
  attention_without_score_spill: tiledAttention,
  cancel_to_two_lengths: cancelLengths,
  can_more_users_help_attention: moreUsers,
  weights_shared_histories_private: privateHistories,
  the_slowest_quadrant: slowest,
};

export const paintAct3: Painter = (g,b) => {
  scenes[b.row.id](g,b);
  // Let the shared compositor carry the geometry across the cut. Lettering clears its
  // baseline first. The question keeps its last pose throughout the full silent interval.
  const enter=ease((b.frame-12)/22);
  const leave=b.row.kind==='question' ? 1 : ease((b.remaining-1)/21);
  if(enter*leave===1) return;
  for(const m of g.items) if(m.kind==='text') {
    m.a*=enter*leave;
    if(m.role==='anchor') m.rise*=enter;
  }
};
