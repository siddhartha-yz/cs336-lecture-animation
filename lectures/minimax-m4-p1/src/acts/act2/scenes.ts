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
  "msa_two_branch_foundation":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A2S01","60 fps"),
  "msa2_four_evolutions_overview":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A2S02","60 fps"),
  "shared_kv_mqa_128_to_1":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A2S03","60 fps"),
  "vo_rope_rounding_trap_question":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A2S04","Question ?"),
  "rotary_free_value_192_reveal":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A2S05","60 fps"),
  "fine_grained_block_sparse_eq2":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A2S06","60 fps"),
  "why_16_beats_token_level_1":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A2S07","60 fps"),
  "compressed_multi_head_indexer_eq3":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A2S08","60 fps"),
  "four_x_key_compression_eq4":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A2S09","60 fps"),
  "exp_free_scoring_and_kl_align_eq5":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A2S10","60 fps"),
  "indexer_lookahead_m2_eq6":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A2S11","60 fps"),
  "msa2_to_multimodal_bridge":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A2S12","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
