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
  "one_prompt_one_action":(g,b)=>placeholder(g,b,"L15 \u00b7 A6S01","60 fps"),
  "a_score_difference_predicts_choice":(g,b)=>placeholder(g,b,"L15 \u00b7 A6S02","60 fps"),
  "the_fixed_reference":(g,b)=>placeholder(g,b,"L15 \u00b7 A6S03","60 fps"),
  "log_probability_trick":(g,b)=>placeholder(g,b,"L15 \u00b7 A6S04","60 fps"),
  "why_reuse_rollouts":(g,b)=>placeholder(g,b,"L15 \u00b7 A6S05","60 fps"),
  "correct_for_the_sampling_policy":(g,b)=>placeholder(g,b,"L15 \u00b7 A6S06","60 fps"),
  "local_trust_region":(g,b)=>placeholder(g,b,"L15 \u00b7 A6S07","60 fps"),
  "clip_the_incentive":(g,b)=>placeholder(g,b,"L15 \u00b7 A6S08","60 fps"),
  "can_a_good_tag_replace_ppo":(g,b)=>placeholder(g,b,"L15 \u00b7 A6S09","Question ?"),
  "both_sides_of_a_pair":(g,b)=>placeholder(g,b,"L15 \u00b7 A6S10","60 fps"),
  "tilt_the_reference":(g,b)=>placeholder(g,b,"L15 \u00b7 A6S11","60 fps"),
  "invert_for_implied_reward":(g,b)=>placeholder(g,b,"L15 \u00b7 A6S12","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
