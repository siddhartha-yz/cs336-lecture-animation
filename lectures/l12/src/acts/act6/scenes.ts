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
  "reasoning_without_facts":(g,b)=>placeholder(g,b,"L12 \u00b7 A6S01","60 fps"),
  "grid_prediction_question":(g,b)=>placeholder(g,b,"L12 \u00b7 A6S02","Question ?"),
  "yellow_rectangle":(g,b)=>placeholder(g,b,"L12 \u00b7 A6S03","60 fps"),
  "reasoning_models_arrive":(g,b)=>placeholder(g,b,"L12 \u00b7 A6S04","60 fps"),
  "interactive_puzzles":(g,b)=>placeholder(g,b,"L12 \u00b7 A6S05","60 fps"),
  "human_prior":(g,b)=>placeholder(g,b,"L12 \u00b7 A6S06","60 fps"),
  "crash_test_and_refusal":(g,b)=>placeholder(g,b,"L12 \u00b7 A6S07","60 fps"),
  "policy_taxonomy":(g,b)=>placeholder(g,b,"L12 \u00b7 A6S08","60 fps"),
  "refusal_robustness":(g,b)=>placeholder(g,b,"L12 \u00b7 A6S09","60 fps"),
  "situated_risk":(g,b)=>placeholder(g,b,"L12 \u00b7 A6S10","60 fps"),
  "risk_direction":(g,b)=>placeholder(g,b,"L12 \u00b7 A6S11","60 fps"),
  "two_uses":(g,b)=>placeholder(g,b,"L12 \u00b7 A6S12","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
