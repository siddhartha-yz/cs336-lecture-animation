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
  "l03_31_bernoulli_prob_assumptions":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A4S01","60 fps"),
  "l03_32_compact_exponent_trick":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A4S02","60 fps"),
  "l03_33_logistic_likelihood_product":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A4S03","60 fps"),
  "l03_34_logistic_log_likelihood":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A4S04","60 fps"),
  "l03_35_log_loss_penalty_geometry":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A4S05","60 fps"),
  "l03_36_predicting_new_patient":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A4S06","60 fps"),
  "l03_37_ascent_vs_descent_sign":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A4S07","60 fps"),
  "l03_38_3d_concave_likelihood_hill":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A4S08","60 fps"),
  "l03_39_no_local_maxima_concavity":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A4S09","60 fps"),
  "l03_40_negative_log_loss_logit_view":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A4S10","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
