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
  "s31_alternating_attention_and_mlp":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A4S01","60 fps"),
  "s32_why_not_giant_mlp_question":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A4S02","Question ?"),
  "s33_inductive_bias_and_fixed_params":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A4S03","60 fps"),
  "s34_single_head_type_signature":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A4S04","60 fps"),
  "s35_qkv_linear_projections":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A4S05","60 fps"),
  "s36_qkv_information_retrieval_intuition":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A4S06","60 fps"),
  "s37_dot_product_similarity_scores":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A4S07","60 fps"),
  "s38_sqrt_dh_scaling_variance":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A4S08","60 fps"),
  "s39_softmax_weights_and_value_mixing":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A4S09","60 fps"),
  "s40_end_to_end_learned_routing":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A4S10","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
