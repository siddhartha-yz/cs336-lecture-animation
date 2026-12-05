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
  "fewer_tokens_not_faster_myth":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A4S01","60 fps"),
  "q_kv_head_ratio_intensity_eq11_12":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A4S02","60 fps"),
  "sfu_exponential_wall_dh256_eq13":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A4S03","60 fps"),
  "backward_traversal_order_question":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A4S04","Question ?"),
  "q_outer_vs_kv_outer_ratio_eq14_16_reveal":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A4S05","60 fps"),
  "shared_kv_atomic_cut_eq17":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A4S06","60 fps"),
  "decoupled_logical_vs_compute_tiles":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A4S07","60 fps"),
  "ssd_4kib_page_alignment_magic":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A4S08","60 fps"),
  "topk_65536_32bit_packed_keys":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A4S09","60 fps"),
  "msa2_kernel_throughput_fig6_paper":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A4S10","60 fps"),
  "roofline_lessons_four_knobs":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A4S11","60 fps"),
  "kernel_to_cluster_training_bridge":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A4S12","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
