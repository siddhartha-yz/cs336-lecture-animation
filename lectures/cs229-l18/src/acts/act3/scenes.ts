import {Clock, Stage} from '../../stage';
import {
  s21_naive_old_policy_trap,
  s22_importance_sampling_identity,
  s23_action_vs_state_decomposition,
  s24_local_surrogate_approximation,
  s25_advantage_and_kl_anchor,
} from './partA';
import {
  s26_unclipped_ratio_explosion_question,
  s27_ppo_four_cases_plate,
  s28_concrete_min_clip_walkthrough,
  s29_negative_advantage_mirror_logic,
  s30_asymmetric_clipping_and_diversity,
} from './partB';

type Draw = (g: Stage, b: Clock) => void;

const scenes: Record<string, Draw> = {
  s21_naive_old_policy_trap,
  s22_importance_sampling_identity,
  s23_action_vs_state_decomposition,
  s24_local_surrogate_approximation,
  s25_advantage_and_kl_anchor,
  s26_unclipped_ratio_explosion_question,
  s27_ppo_four_cases_plate,
  s28_concrete_min_clip_walkthrough,
  s29_negative_advantage_mirror_logic,
  s30_asymmetric_clipping_and_diversity,
};

export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
