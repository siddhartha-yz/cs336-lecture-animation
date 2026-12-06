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
  "three_rl_infra_challenges":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A4S01","60 fps"),
  "forge_overall_architecture_fig20":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A4S02","60 fps"),
  "rl_and_opd_iteration_timeline_fig21":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A4S03","60 fps"),
  "open_vs_closed_world_scheduling_question":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A4S04","Question ?"),
  "predictive_rollout_scheduling_fig22_reveal":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A4S05","60 fps"),
  "inplace_pd_hot_switch_5_10s":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A4S06","60 fps"),
  "windowed_fifo_straggler_dilemma":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A4S07","60 fps"),
  "fast_lane_semi_async_megaengine":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A4S08","60 fps"),
  "checkpoint_service_unified_plane":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A4S09","60 fps"),
  "mopd_40_experts_time_multiplex_fig23":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A4S10","60 fps"),
  "delta_hot_switching_and_blocking_fig24_paper":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A4S11","60 fps"),
  "scheduling_to_bidirectional_coopt_bridge":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A4S12","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
