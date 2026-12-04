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
  "mixtures_to_measure":(g,b)=>placeholder(g,b,"L14 \u00b7 A6S01","60 fps"),
  "small_model_swarm":(g,b)=>placeholder(g,b,"L14 \u00b7 A6S02","60 fps"),
  "regression_search":(g,b)=>placeholder(g,b,"L14 \u00b7 A6S03","60 fps"),
  "choose_the_swarm":(g,b)=>placeholder(g,b,"L14 \u00b7 A6S04","60 fps"),
  "code_or_poetry":(g,b)=>placeholder(g,b,"L14 \u00b7 A6S05","60 fps"),
  "proxy_table":(g,b)=>placeholder(g,b,"L14 \u00b7 A6S06","60 fps"),
  "best_prediction_question":(g,b)=>placeholder(g,b,"L14 \u00b7 A6S07","Question ?"),
  "two_leaps":(g,b)=>placeholder(g,b,"L14 \u00b7 A6S08","60 fps"),
  "proxy_without_scarcity":(g,b)=>placeholder(g,b,"L14 \u00b7 A6S09","60 fps"),
  "simulate_epoching":(g,b)=>placeholder(g,b,"L14 \u00b7 A6S10","60 fps"),
  "rounding_away":(g,b)=>placeholder(g,b,"L14 \u00b7 A6S11","60 fps"),
  "domains_inside_web":(g,b)=>placeholder(g,b,"L14 \u00b7 A6S12","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
