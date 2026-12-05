import {Clock, Stage} from '../../stage';
import {label, lanes} from '../../instruments';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;
function placeholder(g: Stage, b: Clock, anchor: string, qty: string) {
  label(g, anchor, qty);
  lanes(g, b, [
    ['Input', ['A', 'B', 'C'], P.cyan],
    ['State', ['X', 'Y', 'Z'], P.gold],
    ['Output', ['P', 'Q', 'R'], P.green],
  ], 1);
}
const scenes: Record<string, Draw> = {
  "m4_compute_constraints_opening":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A1S01","60 fps"),
  "long_horizon_agent_hbm_wall":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A1S02","60 fps"),
  "ascend_950dt_vs_gb300_specs":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A1S03","60 fps"),
  "ascend_950dt_matches_gb300_question":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A1S04","Question ?"),
  "ascend_950dt_1589_tps_reveal":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A1S05","60 fps"),
  "six_agentic_benchmarks_sota":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A1S06","60 fps"),
  "pillar_one_msa2_mflashkv":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A1S07","60 fps"),
  "pillar_two_power_wall_stack":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A1S08","60 fps"),
  "pillar_three_scale_out_scale_in":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A1S09","60 fps"),
  "compute_budget_20_21_percent":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A1S10","60 fps"),
  "non_saturating_rl_scaling_curve":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A1S11","60 fps"),
  "part1_roadmap_five_layers":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A1S12","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
