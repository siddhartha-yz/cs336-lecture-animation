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
  "must_the_gpu_factorize":(g,b)=>placeholder(g,b,"L11 \u00b7 A6S01","Question ?"),
  "multiply_instead":(g,b)=>placeholder(g,b,"L11 \u00b7 A6S02","60 fps"),
  "different_optimizers_different_knobs":(g,b)=>placeholder(g,b,"L11 \u00b7 A6S03","60 fps"),
  "the_grid_grows":(g,b)=>placeholder(g,b,"L11 \u00b7 A6S04","60 fps"),
  "width_is_the_experiment":(g,b)=>placeholder(g,b,"L11 \u00b7 A6S05","60 fps"),
  "cerebras_tests_the_prediction":(g,b)=>placeholder(g,b,"L11 \u00b7 A6S06","60 fps"),
  "two_width_invariants":(g,b)=>placeholder(g,b,"L11 \u00b7 A6S07","60 fps"),
  "learn_features_after_one_step":(g,b)=>placeholder(g,b,"L11 \u00b7 A6S08","60 fps"),
  "from_coordinates_to_length":(g,b)=>placeholder(g,b,"L11 \u00b7 A6S09","60 fps"),
  "gaussian_operator_scale":(g,b)=>placeholder(g,b,"L11 \u00b7 A6S10","60 fps"),
  "choose_the_gain":(g,b)=>placeholder(g,b,"L11 \u00b7 A6S11","60 fps"),
  "width_in_the_initialization":(g,b)=>placeholder(g,b,"L11 \u00b7 A6S12","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
