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
  "l06_21_logistic_confidence_intuition":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A3S01","60 fps"),
  "l06_22_green_vs_red_boundary":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A3S02","60 fps"),
  "l06_23_svm_3d_hyperplane_stage":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A3S03","60 fps"),
  "l06_24_svm_label_switch_minus_plus_one":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A3S04","60 fps"),
  "l06_25_separating_w_and_b":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A3S05","60 fps"),
  "l06_26_sign_multiplication_unifies":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A3S06","60 fps"),
  "l06_27_functional_margin_definition":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A3S07","60 fps"),
  "l06_28_worst_case_bottleneck_visual":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A3S08","60 fps"),
  "l06_29_functional_margin_cheat_question":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A3S09","Question ?"),
  "l06_30_scaling_invariance_and_norm_clue":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A3S10","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
