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
  "five_expected_six_observed":(g,b)=>placeholder(g,b,"L16 \u00b7 A2S01","60 fps"),
  "ten_other_attempts":(g,b)=>placeholder(g,b,"L16 \u00b7 A2S02","60 fps"),
  "group_before_averaging":(g,b)=>placeholder(g,b,"L16 \u00b7 A2S03","60 fps"),
  "measure_in_group_units":(g,b)=>placeholder(g,b,"L16 \u00b7 A2S04","60 fps"),
  "fresh_rollout_clip_question":(g,b)=>placeholder(g,b,"L16 \u00b7 A2S05","Question ?"),
  "ratio_one_gradient_alive":(g,b)=>placeholder(g,b,"L16 \u00b7 A2S06","60 fps"),
  "the_reference_still_matters":(g,b)=>placeholder(g,b,"L16 \u00b7 A2S07","60 fps"),
  "one_return_many_tokens":(g,b)=>placeholder(g,b,"L16 \u00b7 A2S08","60 fps"),
  "all_tied_on_zero":(g,b)=>placeholder(g,b,"L16 \u00b7 A2S09","60 fps"),
  "keep_only_successes":(g,b)=>placeholder(g,b,"L16 \u00b7 A2S10","60 fps"),
  "where_to_put_a_grade":(g,b)=>placeholder(g,b,"L16 \u00b7 A2S11","60 fps"),
  "read_the_math_ablation":(g,b)=>placeholder(g,b,"L16 \u00b7 A2S12","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
