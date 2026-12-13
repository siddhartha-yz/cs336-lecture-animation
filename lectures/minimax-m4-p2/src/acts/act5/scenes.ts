// Act 5 · Forge Post-Training Infra (Part 2): Bidirectional Co-Opt, Tiered Online Recovery & AFlow.
import {Clock, Stage} from '../../stage';
import {treeMsaPrefixSharing, mainPathFirstPacking, rolloutDrivenEplb} from './tree_eplb';
import {dsparkDraftDriftQuestion, rolloutAnchorReplayReveal, sharedVisionEncoderEpd} from './rar_vit';
import {rlFaultToleranceAsyncSnapshots, hbmResident7sRecovery} from './faults';
import {
  aflowZeroIntrusionGateway,
  aflowThreeTierArchitecture,
  forgeFullStackRecap,
  infraToBenchmarksBridge,
} from './aflow_recap';

type Draw = (g: Stage, b: Clock) => void;

const scenes: Record<string, Draw> = {
  tree_msa_prefix_sharing_fig25a: treeMsaPrefixSharing,
  main_path_first_packing_fig25b: mainPathFirstPacking,
  rollout_driven_eplb_three_stages_fig26: rolloutDrivenEplb,
  dspark_draft_drift_question: dsparkDraftDriftQuestion,
  rollout_anchor_replay_rar_fig27_reveal: rolloutAnchorReplayReveal,
  shared_vision_encoder_epd: sharedVisionEncoderEpd,
  rl_fault_tolerance_async_snapshots: rlFaultToleranceAsyncSnapshots,
  hbm_resident_7s_recovery_and_standby: hbmResident7sRecovery,
  aflow_zero_intrusion_gateway: aflowZeroIntrusionGateway,
  aflow_three_tier_architecture: aflowThreeTierArchitecture,
  forge_full_stack_recap: forgeFullStackRecap,
  infra_to_benchmarks_bridge: infraToBenchmarksBridge,
};

export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
