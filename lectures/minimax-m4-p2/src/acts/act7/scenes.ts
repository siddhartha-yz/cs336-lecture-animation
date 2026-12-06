// Act 7 · Real-World Feats, Self-Designed Silicon & Grand Two-Part Finale (12 scenes).
import {Clock, Stage} from '../../stage';
import {codeAsUnifiedPhysicalInterface, groundedArtifactsFig2931} from './artifacts';
import {
  actuarialAndAssetMgmtScale,
  automatedCryptanalysisBreakthroughs,
  financeLastExamLboAndDd,
  repoAuditingRiskConvergence,
} from './security_finance';
import {
  edaAnalogAndDigital7nm,
  limitationsCuaDesignScienceMopd,
  limitationsScalingAndGaps,
  modelDesignsOwnHardwareQuestion,
  msaFpgaRunsMinimaxH3Reveal,
  twoPartGrandSynthesis,
} from './silicon_finale';

type Draw = (g: Stage, b: Clock) => void;

const scenes: Record<string, Draw> = {
  code_as_unified_physical_interface: codeAsUnifiedPhysicalInterface,
  '3d_game_code2video_grounded_fig29_31': groundedArtifactsFig2931,
  automated_cryptanalysis_breakthroughs: automatedCryptanalysisBreakthroughs,
  repo_auditing_risk_convergence: repoAuditingRiskConvergence,
  finance_last_exam_lbo_and_dd: financeLastExamLboAndDd,
  actuarial_and_asset_mgmt_scale: actuarialAndAssetMgmtScale,
  eda_analog_and_digital_7nm: edaAnalogAndDigital7nm,
  model_designs_own_hardware_question: modelDesignsOwnHardwareQuestion,
  msa_fpga_runs_minimax_h3_reveal: msaFpgaRunsMinimaxH3Reveal,
  limitations_scaling_and_gaps: limitationsScalingAndGaps,
  limitations_cua_design_science_mopd: limitationsCuaDesignScienceMopd,
  two_part_grand_synthesis: twoPartGrandSynthesis,
};

export const paintAct7 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
