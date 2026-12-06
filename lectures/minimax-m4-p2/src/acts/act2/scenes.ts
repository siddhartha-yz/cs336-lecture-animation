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
  "scale_out_28_experts_table1":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A2S01","60 fps"),
  "cispo_fp4_objective_eq21_22":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A2S02","60 fps"),
  "lm_head_softmax_drift_question":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A2S03","Question ?"),
  "adamw_epsilon_damping_eq24_reveal":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A2S04","60 fps"),
  "effort_conditioned_sampling_eq25_26":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A2S05","60 fps"),
  "length_only_fragmentation_trap":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A2S06","60 fps"),
  "joint_turn_penalty_eq27":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A2S07","60 fps"),
  "heavy_tail_quantile_eq28_29":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A2S08","60 fps"),
  "ordering_preservation_eq30_31":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A2S09","60 fps"),
  "joint_penalty_pareto_fig16_paper":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A2S10","60 fps"),
  "multi_harness_rewards_partial_segments":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A2S11","60 fps"),
  "four_domain_rl_scaling_fig17":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A2S12","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
