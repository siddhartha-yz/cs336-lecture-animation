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
  "s01_central_question":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A1S01","60 fps"),
  "s02_true_quadratic_forward_model":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A1S02","60 fps"),
  "s03_random_training_sets":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A1S03","60 fps"),
  "s04_linear_underfitting_high_bias":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A1S04","60 fps"),
  "s05_high_degree_overfitting_variance":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A1S05","60 fps"),
  "s06_fitting_noise_not_signal":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A1S06","60 fps"),
  "s07_just_right_inductive_bias":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A1S07","60 fps"),
  "s08_classical_u_curve_and_interpolation":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A1S08","60 fps"),
  "s09_training_vs_test_risk_plate":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A1S09","60 fps"),
  "s10_classification_wiggly_islands":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A1S10","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
