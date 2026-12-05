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
  "what_a_baseline_promises":(g,b)=>placeholder(g,b,"L16 \u00b7 A3S01","60 fps"),
  "why_the_score_sums_to_zero":(g,b)=>placeholder(g,b,"L16 \u00b7 A3S02","60 fps"),
  "whose_reward_is_in_the_mean":(g,b)=>placeholder(g,b,"L16 \u00b7 A3S03","60 fps"),
  "subtracting_is_not_dividing":(g,b)=>placeholder(g,b,"L16 \u00b7 A3S04","60 fps"),
  "one_length_per_response":(g,b)=>placeholder(g,b,"L16 \u00b7 A3S05","60 fps"),
  "two_divisors_removed":(g,b)=>placeholder(g,b,"L16 \u00b7 A3S06","60 fps"),
  "stretch_a_losing_answer":(g,b)=>placeholder(g,b,"L16 \u00b7 A3S07","Question ?"),
  "diluting_the_penalty":(g,b)=>placeholder(g,b,"L16 \u00b7 A3S08","60 fps"),
  "read_length_and_reward_together":(g,b)=>placeholder(g,b,"L16 \u00b7 A3S09","60 fps"),
  "binary_rewards_have_a_shape":(g,b)=>placeholder(g,b,"L16 \u00b7 A3S10","60 fps"),
  "a_rare_exception_not_a_tie":(g,b)=>placeholder(g,b,"L16 \u00b7 A3S11","60 fps"),
  "reachable_problems":(g,b)=>placeholder(g,b,"L16 \u00b7 A3S12","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
