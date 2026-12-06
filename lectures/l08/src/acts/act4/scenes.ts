import {heads, fabric} from './attention';
import {exactBytes, floorQuestion, recompute} from './bytes';
import {frontier} from './frontier';
import {ease, type Scene} from './ink';
import {dual, naive, paired} from './mlp';
import {profile} from './profile';
import {conjugateSP, sequence} from './sequence';

const scenes: Record<string, Scene> = {
  naive_width_sharding_sync_trap: naive,
  megatron_mlp_column_row_pairing: paired,
  conjugate_f_and_g_autograd_duality: dual,
  multi_head_attention_tp_sharding: heads,
  tp_nvlink_8gpu_cliff_vs_tpu_torus: fabric,
  dynamic_activation_hump_profile: profile,
  exact_34sbh_activation_byte_formula: exactBytes,
  tp_10sbh_unsharded_floor_question: floorQuestion,
  sequence_parallelism_zero_cost_reveal: sequence,
  sp_f_and_g_bar_conjugate_flip: conjugateSP,
  selective_recompute_34sbh_over_t_bound: recompute,
  act4_bridge_to_million_tokens_and_moe: frontier,
};

export const paintAct4: Scene = (g, b) => {
  const scene = scenes[b.row.id];
  scene(g, b);
  // Let the outgoing type clear before another term takes its place in a join.
  // Keep the entire question tableau still under the shared post-voice timer.
  const exit = scene === floorQuestion ? 1 : ease((b.remaining - 1) / 20);
  const enter = scene === naive ? 1 : ease((b.frame - 10) / 25);
  const reset = scene === fabric ? ease((b.remaining - 1) / 14) :
    scene === profile ? ease(b.frame / 24) :
    scene === sequence ? ease((b.frame - 14) / 15) : 1;
  for (const m of g.items) {
    if (m.kind === 'text') {
      m.a *= enter * exit;
      if (m.role === 'anchor') m.rise *= enter;
    } else {
      m.a *= reset;
    }
  }
};
