import type {Shot} from '../../timeline';
import {Clock, Stage, ease, type Painter} from './ink';
import {qwen, expertBank, sparsityCurves} from './experts';
import {quotient, hunyuan, llamaBridge} from './allocation';
import {answerLoss, arcAccuracy} from './forecast';
import {attentionSweep, comparable} from './attention';
import {posttraining, coverage} from './frontier';

const painters: Record<string, Painter> = {
  qwen_reuses_a_search: qwen,
  count_the_active_experts: expertBank,
  read_sparsity_at_fixed_compute: sparsityCurves,
  forty_eight_is_a_ratio: quotient,
  hunyuan_holds_sparsity: hunyuan,
  llama_changes_the_target: llamaBridge,
  compute_to_answer_loss: answerLoss,
  loss_to_accuracy: arcAccuracy,
  minimax_compares_attention: attentionSweep,
  comparable_is_enough: comparable,
  what_about_posttraining: posttraining,
  coverage_is_an_open_question: coverage,
};

export function paintAct3(g: Stage, b: Clock, shot: Shot) {
  painters[shot.id](g, b);
  // Retire type before the join compositor borrows its outgoing geometry.
  // The question is a held editorial frame, including its final inscription.
  if (shot.kind === 'question' || b.remaining > 21) return;
  const a = ease((b.remaining - 1) / 20);
  for (const mark of g.items) if (mark.kind === 'text') mark.a *= a;
}
