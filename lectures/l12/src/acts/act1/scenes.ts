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
  "behavior_before_data":(g,b)=>placeholder(g,b,"L12 \u00b7 A1S01","60 fps"),
  "score_shapes_training":(g,b)=>placeholder(g,b,"L12 \u00b7 A1S02","60 fps"),
  "what_would_count":(g,b)=>placeholder(g,b,"L12 \u00b7 A1S03","Question ?"),
  "index_aggregates":(g,b)=>placeholder(g,b,"L12 \u00b7 A1S04","60 fps"),
  "price_second_axis":(g,b)=>placeholder(g,b,"L12 \u00b7 A1S05","60 fps"),
  "choice_and_usage":(g,b)=>placeholder(g,b,"L12 \u00b7 A1S06","60 fps"),
  "router_sample":(g,b)=>placeholder(g,b,"L12 \u00b7 A1S07","60 fps"),
  "probability_of_corpus":(g,b)=>placeholder(g,b,"L12 \u00b7 A1S08","60 fps"),
  "normalize_per_token":(g,b)=>placeholder(g,b,"L12 \u00b7 A1S09","60 fps"),
  "one_billion_words":(g,b)=>placeholder(g,b,"L12 \u00b7 A1S10","60 fps"),
  "webtext_changes_split":(g,b)=>placeholder(g,b,"L12 \u00b7 A1S11","60 fps"),
  "small_corpus_reversal":(g,b)=>placeholder(g,b,"L12 \u00b7 A1S12","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
