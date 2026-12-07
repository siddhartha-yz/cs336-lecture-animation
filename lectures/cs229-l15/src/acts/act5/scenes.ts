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
  "s41_stacking_qkv_matrices":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A5S01","60 fps"),
  "s42_matrix_attention_gpu_parallelism":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A5S02","60 fps"),
  "s43_future_leakage_question":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A5S03","Question ?"),
  "s44_causal_mask_minus_infinity":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A5S04","60 fps"),
  "s45_parallel_train_causal_valid":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A5S05","60 fps"),
  "s46_multi_head_parallel_copies":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A5S06","60 fps"),
  "s47_head_concat_and_wo_projection":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A5S07","60 fps"),
  "s48_multi_head_specialization":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A5S08","60 fps"),
  "s49_shared_prefixes_in_decoding":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A5S09","60 fps"),
  "s50_kv_cache_mechanism":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A5S10","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
