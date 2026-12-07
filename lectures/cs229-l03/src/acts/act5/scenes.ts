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
  "l03_41_single_example_log_lik_deriv":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A5S01","60 fps"),
  "l03_42_chain_rule_log_terms":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A5S02","60 fps"),
  "l03_43_sigmoid_cancellation_magic":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A5S03","60 fps"),
  "l03_44_algebraic_collapse_to_residual":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A5S04","60 fps"),
  "l03_45_stochastic_and_batch_ascent":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A5S05","60 fps"),
  "l03_46_compare_lms_and_logistic":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A5S06","60 fps"),
  "l03_47_same_rule_paradox_question":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A5S07","Question ?"),
  "l03_48_nonlinear_h_and_history":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A5S08","60 fps"),
  "l03_49_no_closed_form_normal_eq":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A5S09","60 fps"),
  "l03_50_baby_steps_to_newton_bridge":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A5S10","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
