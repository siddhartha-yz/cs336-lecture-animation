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
  "domestic_supernode_landscape":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A6S01","60 fps"),
  "speculative_online_softmax_10pct":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A6S02","60 fps"),
  "standalone_indexer_and_fused_tp_gemm":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A6S03","60 fps"),
  "mflashkv_ssd_hierarchy_fig11":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A6S04","60 fps"),
  "mflashkv_early_fetch_dedup_4kib":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A6S05","60 fps"),
  "mflashkv_gpu_driven_async_io":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A6S06","60 fps"),
  "afd_colocation_asymmetry_eq19":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A6S07","60 fps"),
  "afd_aggregation_math_eq20":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A6S08","60 fps"),
  "why_not_ep32_question":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A6S09","Question ?"),
  "ep16_combine_crossover_fig12_paper":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A6S10","60 fps"),
  "afd_shared_expert_fusion_int8":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A6S11","60 fps"),
  "eliminated_stalls_hit_power_wall_bridge":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A6S12","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
