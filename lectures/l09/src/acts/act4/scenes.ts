import type { Shot } from '../../timeline';
import { ease, type Clock, type Painter, type Stage } from './graphics';
import { bet, design } from './arena';
import { matched, modifications, optimizers, taySweep } from './comparisons';
import { aspect, depth } from './depth';
import { embeddings, ledger } from './parameters';
import { experts, idle } from './experts';

const painters: Record<string, Painter> = {
  design_without_the_giant_run: design,
  lstm_bet_question: bet,
  compare_matched_compute: matched,
  tay_architecture_sweep: taySweep,
  gates_switch_and_softmax: modifications,
  adam_and_sgd_offsets: optimizers,
  one_layer_penalty: depth,
  width_per_layer: aspect,
  embedding_axis_switch: embeddings,
  predictability_is_engineered: ledger,
  two_sizes_of_an_expert_model: experts,
  inactive_for_this_token: idle,
};

export function paintAct4(g: Stage, b: Clock, row: Shot) {
  painters[row.id](g, b);
  // The question is held by story.ts for exactly the post-take frames.
  // Its last pose also supplies the outgoing half of the answer's dissolve.
  if (row.kind === 'question' || b.remaining > 24) return;
  const exit = ease((b.remaining - 1) / 23);
  for (const mark of g.items) {
    if (mark.kind !== 'text') continue;
    // Same T5 axes, units and green baseline on both sides of this cut.
    if (row.id === 'tay_architecture_sweep' &&
      (mark.role === 'number' || ['Negative Log Perplexity', 'Training FLOPs', 'T5 Transformer', 'Baseline', 'Yi Tay et al., 2022'].includes(mark.value))) continue;
    mark.a *= exit;
  }
}
