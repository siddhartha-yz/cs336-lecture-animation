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
  "s21_million_token_quadratic_wall":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A3S01","60 fps"),
  "s22_sliding_window_local_mask":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A3S02","60 fps"),
  "s23_window_receptive_field_question":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A3S03","Question ?"),
  "s24_multilayer_receptive_cone":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A3S04","60 fps"),
  "s25_linear_compute_and_kv_eviction":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A3S05","60 fps"),
  "s26_long_context_forgetting_limit":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A3S06","60 fps"),
  "s27_logit_drift_and_softmax_saturation":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A3S07","60 fps"),
  "s28_qknorm_rmsnorm_stability":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A3S08","60 fps"),
  "s29_attention_variants_plate":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A3S09","60 fps"),
  "s30_from_attention_to_mlp_blocks":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A3S10","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
