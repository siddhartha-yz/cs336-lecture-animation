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
  "erdos_and_the_checker":(g,b)=>placeholder(g,b,"L16 \u00b7 A1S01","60 fps"),
  "one_judge_many_updates":(g,b)=>placeholder(g,b,"L16 \u00b7 A1S02","60 fps"),
  "a_game_has_an_endpoint":(g,b)=>placeholder(g,b,"L16 \u00b7 A1S03","60 fps"),
  "reward_weights_the_logprob":(g,b)=>placeholder(g,b,"L16 \u00b7 A1S04","60 fps"),
  "yesterday_sampled_today_scores":(g,b)=>placeholder(g,b,"L16 \u00b7 A1S05","60 fps"),
  "clipping_depends_on_sign":(g,b)=>placeholder(g,b,"L16 \u00b7 A1S06","60 fps"),
  "two_policies_two_jobs":(g,b)=>placeholder(g,b,"L16 \u00b7 A1S07","60 fps"),
  "the_critic_has_two_jobs":(g,b)=>placeholder(g,b,"L16 \u00b7 A1S08","60 fps"),
  "clamping_a_sampled_kl":(g,b)=>placeholder(g,b,"L16 \u00b7 A1S09","60 fps"),
  "undiscounted_returns":(g,b)=>placeholder(g,b,"L16 \u00b7 A1S10","60 fps"),
  "could_dpo_replace_it":(g,b)=>placeholder(g,b,"L16 \u00b7 A1S11","Question ?"),
  "a_verdict_is_not_a_pair":(g,b)=>placeholder(g,b,"L16 \u00b7 A1S12","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
