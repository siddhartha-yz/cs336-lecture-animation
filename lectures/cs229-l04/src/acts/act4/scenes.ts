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
  "l04_31_glm_store_visitors_motivation":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A4S01","60 fps"),
  "l04_32_three_glm_assumptions":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A4S02","60 fps"),
  "l04_33_three_parameter_spaces":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A4S03","60 fps"),
  "l04_34_response_and_link_functions":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A4S04","60 fps"),
  "l04_35_deriving_ols_from_glm":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A4S05","60 fps"),
  "l04_36_deriving_logistic_from_glm":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A4S06","60 fps"),
  "l04_37_glm_training_universal_rule":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A4S07","60 fps"),
  "l04_38_batch_gd_and_newton_qa":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A4S08","60 fps"),
  "l04_39_visualizing_glm_regression_3d":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A4S09","60 fps"),
  "l04_40_visualizing_glm_classification_3d":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A4S10","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
