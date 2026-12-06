// Act 2 · Domain-Specialized RL (12 scenes): 28 Experts, CISPO, Low-Precision Stability & Joint Efficiency Control.
import type {Clock, Stage, Draw} from './kit';
import {
  scaleOut28Experts,
  cispoObjective,
  lmHeadDriftQuestion,
  adamwEpsilonReveal,
} from './experts';
import {
  effortConditionedSampling,
  lengthOnlyFragmentationTrap,
  jointTurnPenalty,
  heavyTailQuantile,
  orderingPreservation,
} from './effort';
import {
  jointPenaltyParetoPaper,
  multiHarnessRewardsPartialSegments,
  fourDomainRlScalingFig17,
} from './scaling';

const scenes: Record<string, Draw> = {
  scale_out_28_experts_table1: scaleOut28Experts,
  cispo_fp4_objective_eq21_22: cispoObjective,
  lm_head_softmax_drift_question: lmHeadDriftQuestion,
  adamw_epsilon_damping_eq24_reveal: adamwEpsilonReveal,
  effort_conditioned_sampling_eq25_26: effortConditionedSampling,
  length_only_fragmentation_trap: lengthOnlyFragmentationTrap,
  joint_turn_penalty_eq27: jointTurnPenalty,
  heavy_tail_quantile_eq28_29: heavyTailQuantile,
  ordering_preservation_eq30_31: orderingPreservation,
  joint_penalty_pareto_fig16_paper: jointPenaltyParetoPaper,
  multi_harness_rewards_partial_segments: multiHarnessRewardsPartialSegments,
  four_domain_rl_scaling_fig17: fourDomainRlScalingFig17,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
