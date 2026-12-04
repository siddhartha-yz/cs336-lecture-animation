import {Clock, Stage, ease, type Painter} from './ink';
import {denseRecipes, gemmaTorus, megatronSweep} from './evidence';
import {llamaAnatomy, llamaContext, llamaReliability} from './llama';
import {deepseekQuestion, dualPipe, bridgeRecipes} from './experts';
import {convergence, bandwidth, closing} from './synthesis';

const shots: Record<string, Painter> = {
  narayanan_megatron_1b_to_1t_sweep: megatronSweep,
  olmo_7b_pure_fsdp_and_yi_classic_3d: denseRecipes,
  google_gemma2_tpu_zero_pipeline_proof: gemmaTorus,
  llama3_405b_16384_h100_4d_anatomy: llamaAnatomy,
  llama3_405b_128k_context_phase_pivot: llamaContext,
  llama3_148_gpu_failures_fault_tolerance: llamaReliability,
  deepseek_v3_throttled_h800_question: deepseekQuestion,
  deepseek_v3_dualpipe_ep64_reveal: dualPipe,
  megatron_bridge_moe_wild_recipes: bridgeRecipes,
  universal_frontier_convergence_laws: convergence,
  unit2_systems_bandwidth_continuum: bandwidth,
  closing_handoff_to_l09_scaling_laws: closing,
};

// Preserve the two physical handoffs. For unrelated instruments, retire the outgoing
// ink first so the shared 26-frame join never superimposes two sets of text.
const carriesIn = new Set(['narayanan_megatron_1b_to_1t_sweep',
  'llama3_405b_128k_context_phase_pivot', 'closing_handoff_to_l09_scaling_laws']);
const carriesOut = new Set(['llama3_405b_16384_h100_4d_anatomy',
  'unit2_systems_bandwidth_continuum', 'closing_handoff_to_l09_scaling_laws']);

export function paintAct7(g: Stage, b: Clock) {
  const poses = shots[b.row.id](g,b) ?? [g.pose];
  const entryFrame = b.row.id === 'deepseek_v3_dualpipe_ep64_reveal' ? 22 : 9;
  const enter = carriesIn.has(b.row.id) ? 1 : ease((b.frame-entryFrame)/23);
  const exit = carriesOut.has(b.row.id) || b.row.kind === 'question' ? 1 : ease((b.remaining-1)/25);
  if (enter*exit < 1) {
    for (const pose of poses) for (const m of pose.marks)
      m.a *= enter * (m.kind === 'text' ? exit : .18+.82*exit);
  }
  return poses;
}
