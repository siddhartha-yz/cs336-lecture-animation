// CS229-L18 Act 5 Dispatcher (Scenes 41-50): RLVR, Dual Scaling, LLM-as-MDP & GRPO (True 3B1B v4).
import {Clock, Stage} from '../../stage';
import {
  s41_rlvr_core_breakthrough,
  s42_two_scaling_axes_o1_r1,
  s43_llm_as_finite_horizon_mdp,
  s44_trivial_dynamics_hard_control,
  s45_terminal_verifier_and_tags,
} from './s41_s45';
import {
  s46_rlvr_objective_and_kl_tether,
  s47_token_level_ratio_and_pg,
  s48_critic_free_baseline_question,
  s49_grpo_group_relative_baseline,
  s50_grpo_concrete_eight_rollouts,
} from './s46_s50';

type Draw = (g: Stage, b: Clock) => void;

const scenes: Record<string, Draw> = {
  s41_rlvr_core_breakthrough,
  s42_two_scaling_axes_o1_r1,
  s43_llm_as_finite_horizon_mdp,
  s44_trivial_dynamics_hard_control,
  s45_terminal_verifier_and_tags,
  s46_rlvr_objective_and_kl_tether,
  s47_token_level_ratio_and_pg,
  s48_critic_free_baseline_question,
  s49_grpo_group_relative_baseline,
  s50_grpo_concrete_eight_rollouts,
};

export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
