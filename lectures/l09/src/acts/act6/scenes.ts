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
  "the_budget_is_a_product":(g,b)=>placeholder(g,b,"L09 \u00b7 A6S01","60 fps"),
  "tiny_model_flat_line":(g,b)=>placeholder(g,b,"L09 \u00b7 A6S02","60 fps"),
  "two_limits_of_a_surface":(g,b)=>placeholder(g,b,"L09 \u00b7 A6S03","60 fps"),
  "predict_the_unseen_corner":(g,b)=>placeholder(g,b,"L09 \u00b7 A6S04","60 fps"),
  "minimize_along_one_budget":(g,b)=>placeholder(g,b,"L09 \u00b7 A6S05","60 fps"),
  "kaplan_flips_the_letters":(g,b)=>placeholder(g,b,"L09 \u00b7 A6S06","60 fps"),
  "same_compute_different_star":(g,b)=>placeholder(g,b,"L09 \u00b7 A6S07","Question ?"),
  "chinchilla_matched_budget":(g,b)=>placeholder(g,b,"L09 \u00b7 A6S08","60 fps"),
  "envelope_predicts_sixty_seven":(g,b)=>placeholder(g,b,"L09 \u00b7 A6S09","60 fps"),
  "equal_flop_sweeps":(g,b)=>placeholder(g,b,"L09 \u00b7 A6S10","60 fps"),
  "valleys_predict_sixty_three":(g,b)=>placeholder(g,b,"L09 \u00b7 A6S11","60 fps"),
  "fit_all_the_endpoints":(g,b)=>placeholder(g,b,"L09 \u00b7 A6S12","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
