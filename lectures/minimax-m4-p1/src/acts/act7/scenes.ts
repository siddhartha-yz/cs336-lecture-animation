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
  "power_wall_and_dual_timescales":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A7S01","60 fps"),
  "power_externality_10pct_ablation":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A7S02","60 fps"),
  "power_throttling_paradox_question":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A7S03","Question ?"),
  "accept_throttling_and_energy_tuning_reveal":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A7S04","60 fps"),
  "fast_megaengine_persistent_chain":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A7S05","60 fps"),
  "in_kernel_16b_epoch_allreduce":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A7S06","60 fps"),
  "dedicated_rank0_indexer_fig13":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A7S07","60 fps"),
  "pretraining_68_layer_24k_wsd":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A7S08","60 fps"),
  "midtraining_trajectory_pipeline_six_verticals":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A7S09","60 fps"),
  "midtraining_three_stage_24k_192k_1m":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A7S10","60 fps"),
  "part1_co_design_synthesis":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A7S11","60 fps"),
  "bridge_to_part2_rl_scaling":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A7S12","60 fps"),
};
export const paintAct7 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
