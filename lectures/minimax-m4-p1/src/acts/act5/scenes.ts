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
  "decoupled_vit_combined_1f1b_fig7a":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A5S01","60 fps"),
  "selective_recompute_over_offload":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A5S02","60 fps"),
  "ultraep_async_weight_and_dma_fig7b":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A5S03","60 fps"),
  "vit_three_tier_load_balance_fig8":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A5S04","60 fps"),
  "magisparse_cp_dual_branch_overlap_fig9":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A5S05","60 fps"),
  "moe_stall_kl_prefetch_question":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A5S06","Question ?"),
  "kl_backward_prefetch_fig10_reveal":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A5S07","60 fps"),
  "cluster_failure_tlost_eq18":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A5S08","60 fps"),
  "three_layer_telemetry_stack":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A5S09","60 fps"),
  "llm_agent_and_mgraph_whatif":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A5S10","60 fps"),
  "fast_recovery_devshm_async_ckpt":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A5S11","60 fps"),
  "training_to_inference_bridge":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A5S12","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
