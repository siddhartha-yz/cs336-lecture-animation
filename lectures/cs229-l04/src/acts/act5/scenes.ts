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
  "l04_41_multiclass_problem_setup":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A5S01","60 fps"),
  "l04_42_one_hot_and_multinomial":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A5S02","60 fps"),
  "l04_43_per_class_parameters_matrix":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A5S03","60 fps"),
  "l04_44_class_halfplanes_voronoi":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A5S04","60 fps"),
  "l04_45_two_issues_with_raw_logits":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A5S05","60 fps"),
  "l04_46_exp_and_normalize_softmax":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A5S06","60 fps"),
  "l04_47_multinomial_as_exp_family":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A5S07","60 fps"),
  "l04_48_softmax_overparam_question":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A5S08","Question ?"),
  "l04_49_shift_invariance_and_theta_k_zero":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A5S09","60 fps"),
  "l04_50_dual_views_converge":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A5S10","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
