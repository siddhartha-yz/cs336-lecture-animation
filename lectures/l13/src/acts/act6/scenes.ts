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
  "hold_training_fixed":(g,b)=>placeholder(g,b,"L13 \u00b7 A6S01","60 fps"),
  "pool_not_budget":(g,b)=>placeholder(g,b,"L13 \u00b7 A6S02","60 fps"),
  "before_the_score":(g,b)=>placeholder(g,b,"L13 \u00b7 A6S03","60 fps"),
  "choose_positive":(g,b)=>placeholder(g,b,"L13 \u00b7 A6S04","Question ?"),
  "positive_pair":(g,b)=>placeholder(g,b,"L13 \u00b7 A6S05","60 fps"),
  "negative_is_relative":(g,b)=>placeholder(g,b,"L13 \u00b7 A6S06","60 fps"),
  "what_survives":(g,b)=>placeholder(g,b,"L13 \u00b7 A6S07","60 fps"),
  "more_than_a_cutoff":(g,b)=>placeholder(g,b,"L13 \u00b7 A6S08","60 fps"),
  "two_classifiers":(g,b)=>placeholder(g,b,"L13 \u00b7 A6S09","60 fps"),
  "rewrite_not_drop":(g,b)=>placeholder(g,b,"L13 \u00b7 A6S10","60 fps"),
  "subset_not_sum":(g,b)=>placeholder(g,b,"L13 \u00b7 A6S11","60 fps"),
  "epochs_count_twice":(g,b)=>placeholder(g,b,"L13 \u00b7 A6S12","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
