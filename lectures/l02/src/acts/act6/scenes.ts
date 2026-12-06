import {ease, type Clock, type Pose, type Stage} from '../../stage';
import type {Shot} from '../../timeline';
import type {Painter} from './marks';
import {testbed, tape, doubleQuestion} from './network';
import {chainRule, proof, context} from './calculus';
import {parameterTree, blowup, scaling} from './parameters';
import {mappedFile, seeds, checkpoint} from './infrastructure';

const shots: Record<string, Painter> = {
  deep_mlp_testbed_setup: testbed,
  dynamic_autograd_tape_walkthrough: tape,
  why_backward_costs_double_q: doubleQuestion,
  chain_rule_via_einsum_two_gradients: chainRule,
  exact_6nd_accounting_proof: proof,
  long_context_attention_s2_correction: context,
  nn_parameter_and_cruncher_module: parameterTree,
  variance_explosion_128x_at_16384: blowup,
  xavier_scaling_and_trunc_normal: scaling,
  np_memmap_streaming_2_8tb_corpora: mappedFile,
  three_rng_seeds_for_determinism: seeds,
  crash_proof_checkpointing_state_dicts: checkpoint,
};

export function paintAct6(g: Stage, b: Clock, row: Shot, _table: Record<string, Shot>): Pose[] | null {
  shots[row.id](g, b);
  // Let the outgoing instrument read on its own for the first half of the
  // director's 26-frame dissolve. Letter the new one after its geometry arrives.
  // The two variance shots inherit the same axes and endpoint instead.
  if (row.id !== 'deep_mlp_testbed_setup' && row.id !== 'xavier_scaling_and_trunc_normal' && b.frame < 36) {
    for (const m of g.items) {
      m.a *= (m.kind === 'text' || m.kind === 'tex') ? ease((b.frame-17)/18) : ease((b.frame-10)/17);
    }
  }
  // The director reuses the outgoing last pose. Clear it before either change of paper polarity.
  if (row.id === 'long_context_attention_s2_correction' || row.id === 'nn_parameter_and_cruncher_module') {
    const exit = ease((row.frames - 1 - b.frame) / 18);
    if (exit < 1) for (const m of g.items) m.a *= exit;
  }
  return [g.pose];
}
