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
  "s31_classical_warning_broken":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A4S01","60 fps"),
  "s32_interpolation_paradox_question":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A4S02","Question ?"),
  "s33_model_wise_double_descent":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A4S03","60 fps"),
  "s34_sample_wise_double_descent":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A4S04","60 fps"),
  "s35_norm_vs_parameter_count":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A4S05","60 fps"),
  "s36_implicit_regularization_optimizers":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A4S06","60 fps"),
  "s37_flat_minima_and_sgd_knobs":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A4S07","60 fps"),
  "s38_adaptive_overfitting_and_fda_trials":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A4S08","60 fps"),
  "s39_imagenet_v2_linear_ranking":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A4S09","60 fps"),
  "s40_open_frontier_generalization":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A4S10","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
