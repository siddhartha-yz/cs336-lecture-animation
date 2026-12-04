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
  "language_gate":(g,b)=>placeholder(g,b,"L14 \u00b7 A2S01","60 fps"),
  "one_label":(g,b)=>placeholder(g,b,"L14 \u00b7 A2S02","60 fps"),
  "math_gate":(g,b)=>placeholder(g,b,"L14 \u00b7 A2S03","60 fps"),
  "math_thresholds":(g,b)=>placeholder(g,b,"L14 \u00b7 A2S04","60 fps"),
  "positive_examples":(g,b)=>placeholder(g,b,"L14 \u00b7 A2S05","60 fps"),
  "educational_code":(g,b)=>placeholder(g,b,"L14 \u00b7 A2S06","60 fps"),
  "humaneval_steps":(g,b)=>placeholder(g,b,"L14 \u00b7 A2S07","60 fps"),
  "talk_page_labels":(g,b)=>placeholder(g,b,"L14 \u00b7 A2S08","60 fps"),
  "one_cutoff":(g,b)=>placeholder(g,b,"L14 \u00b7 A2S09","Question ?"),
  "epoch_turn":(g,b)=>placeholder(g,b,"L14 \u00b7 A2S10","60 fps"),
  "broader_pool":(g,b)=>placeholder(g,b,"L14 \u00b7 A2S11","60 fps"),
  "confidence_and_cost":(g,b)=>placeholder(g,b,"L14 \u00b7 A2S12","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
