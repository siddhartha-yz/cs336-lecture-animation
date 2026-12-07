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
  "s11_gqa_shared_kv_idea":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A2S01","60 fps"),
  "s12_why_shrink_kv_not_q_question":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A2S02","Question ?"),
  "s13_asymmetric_kv_memory_answer":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A2S03","60 fps"),
  "s14_gqa_group_ratio_examples":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A2S04","60 fps"),
  "s15_gqa_matrix_formalization":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A2S05","60 fps"),
  "s16_mha_gqa_mqa_spectrum":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A2S06","60 fps"),
  "s17_static_grouping_and_gpu_locality":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A2S07","60 fps"),
  "s18_sqrt_dh_scaling_derivation":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A2S08","60 fps"),
  "s19_scaling_as_empirical_heuristic":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A2S09","60 fps"),
  "s20_contextual_qkv_and_compute_pivot":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A2S10","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
