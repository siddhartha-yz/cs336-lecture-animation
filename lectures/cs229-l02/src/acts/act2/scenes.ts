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
  "l02_11_residual_squares":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A2S01","60 fps"),
  "l02_12_half_factor_cost_function":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A2S02","60 fps"),
  "l02_13_dual_space_bowl_link":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A2S03","60 fps"),
  "l02_14_gradient_descent_intuition":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A2S04","60 fps"),
  "l02_15_local_vs_global_minima":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A2S05","60 fps"),
  "l02_16_assignment_vs_equality":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A2S06","60 fps"),
  "l02_17_why_subtract_gradient_question":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A2S07","Question ?"),
  "l02_18_sign_check_parabola_reveal":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A2S08","60 fps"),
  "l02_19_learning_rate_alpha_role":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A2S09","60 fps"),
  "l02_20_simultaneous_update_rule":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A2S10","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
