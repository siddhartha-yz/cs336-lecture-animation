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
  "p2_opening_from_cold_start":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A1S01","60 fps"),
  "three_coupled_rl_pillars":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A1S02","60 fps"),
  "harbor_triplet_standard":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A1S03","60 fps"),
  "standard_pipeline_four_stages":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A1S04","60 fps"),
  "targeted_pipeline_weak_category":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A1S05","60 fps"),
  "targeted_pipeline_online_failure_mining":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A1S06","60 fps"),
  "targeted_pipeline_workspace_replay":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A1S07","60 fps"),
  "task_verifier_gap_question":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A1S08","Question ?"),
  "mill_four_stage_loop_reveal":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A1S09","60 fps"),
  "mill_author_and_mechanical_gate":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A1S10","60 fps"),
  "mill_blind_review_and_controller":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A1S11","60 fps"),
  "msynth_to_28_experts_bridge":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A1S12","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
