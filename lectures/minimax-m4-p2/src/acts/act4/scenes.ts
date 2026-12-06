// Act 4 · Forge Post-Training Infra Part 1 (12 scenes, 26,772f including 180f question hold).
import {Clock, Stage} from '../../stage';
import {forgeArchitectureFig20, iterationTimelineFig21, threeChallenges} from './arch';
import {
  fastLaneSemiAsync,
  inplaceHotSwitch,
  openVsClosedQuestion,
  predictiveSchedulingFig22,
  windowedFifoDilemma,
} from './scheduling';
import {
  bidirectionalCooptBridge,
  checkpointServicePlane,
  deltaBlockingPaperFig24,
  mopd40ExpertsFig23,
} from './experts';
import type {Draw} from './kit';

const scenes: Record<string, Draw> = {
  three_rl_infra_challenges: threeChallenges,
  forge_overall_architecture_fig20: forgeArchitectureFig20,
  rl_and_opd_iteration_timeline_fig21: iterationTimelineFig21,
  open_vs_closed_world_scheduling_question: openVsClosedQuestion,
  predictive_rollout_scheduling_fig22_reveal: predictiveSchedulingFig22,
  inplace_pd_hot_switch_5_10s: inplaceHotSwitch,
  windowed_fifo_straggler_dilemma: windowedFifoDilemma,
  fast_lane_semi_async_megaengine: fastLaneSemiAsync,
  checkpoint_service_unified_plane: checkpointServicePlane,
  mopd_40_experts_time_multiplex_fig23: mopd40ExpertsFig23,
  delta_hot_switching_and_blocking_fig24_paper: deltaBlockingPaperFig24,
  scheduling_to_bidirectional_coopt_bridge: bidirectionalCooptBridge,
};

export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
