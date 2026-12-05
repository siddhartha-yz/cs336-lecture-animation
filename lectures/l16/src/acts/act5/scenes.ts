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
  "another_route_to_reasoning":(g,b)=>placeholder(g,b,"L16 \u00b7 A5S01","60 fps"),
  "eight_guesses_without_thinking":(g,b)=>placeholder(g,b,"L16 \u00b7 A5S02","60 fps"),
  "hard_enough_to_learn":(g,b)=>placeholder(g,b,"L16 \u00b7 A5S03","60 fps"),
  "square_the_optimality_gap":(g,b)=>placeholder(g,b,"L16 \u00b7 A5S04","60 fps"),
  "different_route_same_baseline":(g,b)=>placeholder(g,b,"L16 \u00b7 A5S05","60 fps"),
  "tokens_are_an_inference_bill":(g,b)=>placeholder(g,b,"L16 \u00b7 A5S06","60 fps"),
  "geometry_without_a_second_chance":(g,b)=>placeholder(g,b,"L16 \u00b7 A5S07","Question ?"),
  "no_prize_for_a_short_failure":(g,b)=>placeholder(g,b,"L16 \u00b7 A5S08","60 fps"),
  "retiring_mastered_problems":(g,b)=>placeholder(g,b,"L16 \u00b7 A5S09","60 fps"),
  "a_test_needs_an_oracle":(g,b)=>placeholder(g,b,"L16 \u00b7 A5S10","60 fps"),
  "equivalence_is_not_string_matching":(g,b)=>placeholder(g,b,"L16 \u00b7 A5S11","60 fps"),
  "a_model_inside_the_verifier":(g,b)=>placeholder(g,b,"L16 \u00b7 A5S12","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
