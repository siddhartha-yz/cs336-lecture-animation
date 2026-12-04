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
  "believers_objective":(g,b)=>placeholder(g,b,"L12 \u00b7 A2S01","60 fps"),
  "entropy_floor":(g,b)=>placeholder(g,b,"L12 \u00b7 A2S02","60 fps"),
  "condition_on_problem":(g,b)=>placeholder(g,b,"L12 \u00b7 A2S03","60 fps"),
  "stanford_year":(g,b)=>placeholder(g,b,"L12 \u00b7 A2S04","60 fps"),
  "score_only_answer":(g,b)=>placeholder(g,b,"L12 \u00b7 A2S05","60 fps"),
  "lambada_missing_word":(g,b)=>placeholder(g,b,"L12 \u00b7 A2S06","60 fps"),
  "distant_context":(g,b)=>placeholder(g,b,"L12 \u00b7 A2S07","60 fps"),
  "hellaswag_continuation":(g,b)=>placeholder(g,b,"L12 \u00b7 A2S08","60 fps"),
  "blackbox_scores_question":(g,b)=>placeholder(g,b,"L12 \u00b7 A2S09","Question ?"),
  "always_one":(g,b)=>placeholder(g,b,"L12 \u00b7 A2S10","60 fps"),
  "outputs_vs_bounds":(g,b)=>placeholder(g,b,"L12 \u00b7 A2S11","60 fps"),
  "smooth_signal":(g,b)=>placeholder(g,b,"L12 \u00b7 A2S12","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
