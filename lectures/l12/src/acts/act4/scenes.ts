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
  "beet_salad":(g,b)=>placeholder(g,b,"L12 \u00b7 A4S01","60 fps"),
  "two_anonymous_answers":(g,b)=>placeholder(g,b,"L12 \u00b7 A4S02","60 fps"),
  "ratings_from_votes":(g,b)=>placeholder(g,b,"L12 \u00b7 A4S03","60 fps"),
  "visitors_are_a_sample":(g,b)=>placeholder(g,b,"L12 \u00b7 A4S04","60 fps"),
  "preference_question":(g,b)=>placeholder(g,b,"L12 \u00b7 A4S05","Question ?"),
  "pleasant_or_correct":(g,b)=>placeholder(g,b,"L12 \u00b7 A4S06","60 fps"),
  "sparse_match_graph":(g,b)=>placeholder(g,b,"L12 \u00b7 A4S07","60 fps"),
  "alpaca_reference":(g,b)=>placeholder(g,b,"L12 \u00b7 A4S08","60 fps"),
  "length_reward":(g,b)=>placeholder(g,b,"L12 \u00b7 A4S09","60 fps"),
  "metric_for_a_metric":(g,b)=>placeholder(g,b,"L12 \u00b7 A4S10","60 fps"),
  "wildbench_checklist":(g,b)=>placeholder(g,b,"L12 \u00b7 A4S11","60 fps"),
  "direction_not_absolute":(g,b)=>placeholder(g,b,"L12 \u00b7 A4S12","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
