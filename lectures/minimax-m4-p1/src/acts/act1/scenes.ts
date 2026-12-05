// Act 1 · Scaling Intelligence Under Compute Constraints — 12 shots, one painter each.
import type {Shot} from '../../timeline';
import {Clock, Stage} from './kit';
import {hbmWall, opening} from './frontier';
import {puzzle, reveal, specs} from './silicon';
import {benchmarks} from './benchmarks';
import {pillarOne, pillarThree, pillarTwo} from './pillars';
import {ledger, roadmap, scaling} from './ledger';

type Draw = (g:Stage, b:Clock) => void;
const scenes:Record<string, Draw> = {
  m4_compute_constraints_opening:opening,
  long_horizon_agent_hbm_wall:hbmWall,
  ascend_950dt_vs_gb300_specs:specs,
  ascend_950dt_matches_gb300_question:puzzle,
  ascend_950dt_1589_tps_reveal:reveal,
  six_agentic_benchmarks_sota:benchmarks,
  pillar_one_msa2_mflashkv:pillarOne,
  pillar_two_power_wall_stack:pillarTwo,
  pillar_three_scale_out_scale_in:pillarThree,
  compute_budget_20_21_percent:ledger,
  non_saturating_rl_scaling_curve:scaling,
  part1_roadmap_five_layers:roadmap,
};
export const paintAct1 = (g:Stage, b:Clock, _row?:Shot) => scenes[b.row.id](g, b);
