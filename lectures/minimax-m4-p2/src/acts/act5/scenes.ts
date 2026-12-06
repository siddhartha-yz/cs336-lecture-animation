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
  "tree_msa_prefix_sharing_fig25a":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A5S01","60 fps"),
  "main_path_first_packing_fig25b":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A5S02","60 fps"),
  "rollout_driven_eplb_three_stages_fig26":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A5S03","60 fps"),
  "dspark_draft_drift_question":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A5S04","Question ?"),
  "rollout_anchor_replay_rar_fig27_reveal":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A5S05","60 fps"),
  "shared_vision_encoder_epd":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A5S06","60 fps"),
  "rl_fault_tolerance_async_snapshots":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A5S07","60 fps"),
  "hbm_resident_7s_recovery_and_standby":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A5S08","60 fps"),
  "aflow_zero_intrusion_gateway":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A5S09","60 fps"),
  "aflow_three_tier_architecture":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A5S10","60 fps"),
  "forge_full_stack_recap":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A5S11","60 fps"),
  "infra_to_benchmarks_bridge":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A5S12","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
