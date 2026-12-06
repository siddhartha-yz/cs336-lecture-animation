// Act 1 · Post-Training Overview & MSynth Automated Task Factory — 12 Cinema v3 scenes.
import type {Shot} from '../../timeline';
import {Clock, Stage} from './kit';
import {harborTripletStandard, openingFromColdStart, threeCoupledRlPillars} from './pillars';
import {
  standardPipelineFourStages,
  targetedOnlineFailureMining,
  targetedWeakCategory,
  targetedWorkspaceReplay,
} from './pipelines';
import {
  millAuthorAndMechanicalGate,
  millBlindReviewAndController,
  millFourStageLoopReveal,
  msynthTo28ExpertsBridge,
  taskVerifierGapQuestion,
} from './mill';

type Draw = (g: Stage, b: Clock) => void;

const scenes: Record<string, Draw> = {
  p2_opening_from_cold_start: openingFromColdStart,
  three_coupled_rl_pillars: threeCoupledRlPillars,
  harbor_triplet_standard: harborTripletStandard,
  standard_pipeline_four_stages: standardPipelineFourStages,
  targeted_pipeline_weak_category: targetedWeakCategory,
  targeted_pipeline_online_failure_mining: targetedOnlineFailureMining,
  targeted_pipeline_workspace_replay: targetedWorkspaceReplay,
  task_verifier_gap_question: taskVerifierGapQuestion,
  mill_four_stage_loop_reveal: millFourStageLoopReveal,
  mill_author_and_mechanical_gate: millAuthorAndMechanicalGate,
  mill_blind_review_and_controller: millBlindReviewAndController,
  msynth_to_28_experts_bridge: msynthTo28ExpertsBridge,
};

export const paintAct1 = (g: Stage, b: Clock, _row?: Shot) => scenes[b.row.id](g, b);
