// Act 6 · Standard Benchmarks & Effort Scaling (12 scenes, 27,728 frames @ 60fps).
import {Clock, Stage} from '../../stage';
import type {Draw} from './kit';
import {evalSetup, table2Paper} from './scoreboard';
import {agenticCoding, chipEngineering, financeSweep, generalAgent, researchSystems} from './domains';
import {effortQuestion, fig28Reveal} from './effort';
import {appendixBTransparency, candidAudit, realWorldBridge} from './audit';

const scenes: Record<string, Draw> = {
  eval_setup_30_benchmarks: evalSetup,
  table2_27_of_30_panorama_paper: table2Paper,
  agentic_coding_10_of_11: agenticCoding,
  research_systems_eng_5_of_6: researchSystems,
  general_agent_and_osworld_80: generalAgent,
  chip_engineering_2_of_2: chipEngineering,
  finance_business_7_of_7_sweep: financeSweep,
  reasoning_effort_elasticity_question: effortQuestion,
  five_effort_curves_fig28_reveal: fig28Reveal,
  open_vs_proprietary_gap_honest_audit: candidAudit,
  eval_protocols_transparency_app_b: appendixBTransparency,
  benchmarks_to_real_world_bridge: realWorldBridge,
};

export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
