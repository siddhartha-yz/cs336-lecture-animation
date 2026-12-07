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
  "s31_introducing_cispo_minimax":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A4S01","60 fps"),
  "s32_ppo_vs_cispo_positive_curve":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A4S02","60 fps"),
  "s33_ppo_vs_cispo_negative_curve":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A4S03","60 fps"),
  "s34_cispo_stopgrad_formula":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A4S04","60 fps"),
  "s35_open_clipping_frontier":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A4S05","60 fps"),
  "s36_direct_answer_vs_thinking":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A4S06","60 fps"),
  "s37_roger_tennis_balls_cot":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A4S07","60 fps"),
  "s38_few_shot_and_zero_shot_cot":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A4S08","60 fps"),
  "s39_why_sft_reasoning_stalls_question":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A4S09","Question ?"),
  "s40_messy_thinking_and_sft_limit":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A4S10","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
