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
  "l02_21_single_example_derivative_start":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A3S01","60 fps"),
  "l02_22_chain_rule_isolate_xj":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A3S02","60 fps"),
  "l02_23_lms_widrow_hoff_rule":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A3S03","60 fps"),
  "l02_24_sum_over_m_examples":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A3S04","60 fps"),
  "l02_25_convex_bowl_to_contours":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A3S05","60 fps"),
  "l02_26_orthogonal_steepest_descent":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A3S06","60 fps"),
  "l02_27_portland_49_iterations":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A3S07","60 fps"),
  "l02_28_two_feature_fitted_plane":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A3S08","60 fps"),
  "l02_29_alpha_overshoot_divergence":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A3S09","60 fps"),
  "l02_30_why_batch_name":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A3S10","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
