// Act 3 · MOPD Multi-Teacher On-Policy Distillation (12 scenes, 26715f @ 60fps).
import {Clock, Stage} from '../../stage';
import {
  algorithmsToForgeBridge,
  adaptiveMopdWorkflow,
  continuousRlFlywheel,
  longHorizonOodBias,
  stagedHorizonExpansion,
  stagedVsFullFig19,
} from './horizon';
import {
  expertRoutingFourSignals,
  sampledTokenSupervision,
  scaleInMopdConcept,
} from './mopd';
import {
  asyncOvershootAndNesterov,
  gradientDecompBiasAmp,
  muonOvershootQuestion,
} from './muon';

type Draw = (g: Stage, b: Clock) => void;

const scenes: Record<string, Draw> = {
  scale_in_mopd_concept: scaleInMopdConcept,
  sampled_token_supervision_eq32_34: sampledTokenSupervision,
  expert_routing_four_signals: expertRoutingFourSignals,
  muon_095_overshoot_question: muonOvershootQuestion,
  gradient_decomp_bias_amp_eq35_reveal: gradientDecompBiasAmp,
  async_overshoot_and_nesterov_eq36: asyncOvershootAndNesterov,
  long_horizon_ood_context_bias: longHorizonOodBias,
  staged_horizon_expansion_mechanism: stagedHorizonExpansion,
  staged_vs_full_mopd_fig19: stagedVsFullFig19,
  adaptive_mopd_workflow: adaptiveMopdWorkflow,
  continuous_rl_distill_flywheel: continuousRlFlywheel,
  algorithms_to_forge_infra_bridge: algorithmsToForgeBridge,
};

export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
