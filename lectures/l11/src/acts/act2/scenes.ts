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
  "cosine_has_an_endpoint":(g,b)=>placeholder(g,b,"L11 \u00b7 A2S01","60 fps"),
  "restarts_add_up":(g,b)=>placeholder(g,b,"L11 \u00b7 A2S02","60 fps"),
  "trapezoid_three_phases":(g,b)=>placeholder(g,b,"L11 \u00b7 A2S03","60 fps"),
  "restart_from_the_plateau":(g,b)=>placeholder(g,b,"L11 \u00b7 A2S04","60 fps"),
  "the_late_drop":(g,b)=>placeholder(g,b,"L11 \u00b7 A2S05","60 fps"),
  "envelope_and_joint_fit":(g,b)=>placeholder(g,b,"L11 \u00b7 A2S06","60 fps"),
  "deepseek_lets_rates_move":(g,b)=>placeholder(g,b,"L11 \u00b7 A2S07","60 fps"),
  "fit_near_optima":(g,b)=>placeholder(g,b,"L11 \u00b7 A2S08","60 fps"),
  "a_column_of_rates":(g,b)=>placeholder(g,b,"L11 \u00b7 A2S09","Question ?"),
  "budgets_hide_model_size":(g,b)=>placeholder(g,b,"L11 \u00b7 A2S10","60 fps"),
  "two_decays_one_isoflop":(g,b)=>placeholder(g,b,"L11 \u00b7 A2S11","60 fps"),
  "stars_outside_the_fit":(g,b)=>placeholder(g,b,"L11 \u00b7 A2S12","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
