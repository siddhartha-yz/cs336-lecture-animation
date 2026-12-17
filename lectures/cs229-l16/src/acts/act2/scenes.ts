import {Clock, Stage} from '../../stage';
import {
  s11_gqa_shared_kv_idea,
  s12_why_shrink_kv_not_q_question,
  s13_asymmetric_kv_memory_answer,
  s14_gqa_group_ratio_examples,
  s15_gqa_matrix_formalization,
} from './part1';
import {
  s16_mha_gqa_mqa_spectrum,
  s17_static_grouping_and_gpu_locality,
  s18_sqrt_dh_scaling_derivation,
  s19_scaling_as_empirical_heuristic,
  s20_contextual_qkv_and_compute_pivot,
} from './part2';

type Draw = (g: Stage, b: Clock) => void;

const scenes: Record<string, Draw> = {
  s11_gqa_shared_kv_idea,
  s12_why_shrink_kv_not_q_question,
  s13_asymmetric_kv_memory_answer,
  s14_gqa_group_ratio_examples,
  s15_gqa_matrix_formalization,
  s16_mha_gqa_mqa_spectrum,
  s17_static_grouping_and_gpu_locality,
  s18_sqrt_dh_scaling_derivation,
  s19_scaling_as_empirical_heuristic,
  s20_contextual_qkv_and_compute_pivot,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
