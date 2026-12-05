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
  "a_repository_before_an_agent":(g,b)=>placeholder(g,b,"L16 \u00b7 A7S01","60 fps"),
  "experience_before_the_reward":(g,b)=>placeholder(g,b,"L16 \u00b7 A7S02","60 fps"),
  "four_experts_one_destination":(g,b)=>placeholder(g,b,"L16 \u00b7 A7S03","60 fps"),
  "build_the_world_around_an_issue":(g,b)=>placeholder(g,b,"L16 \u00b7 A7S04","60 fps"),
  "when_the_score_jumps":(g,b)=>placeholder(g,b,"L16 \u00b7 A7S05","60 fps"),
  "what_seventy_point_six_measures":(g,b)=>placeholder(g,b,"L16 \u00b7 A7S06","60 fps"),
  "what_does_the_switch_select":(g,b)=>placeholder(g,b,"L16 \u00b7 A7S07","Question ?"),
  "control_lives_in_the_prompt":(g,b)=>placeholder(g,b,"L16 \u00b7 A7S08","60 fps"),
  "how_close_must_the_start_be":(g,b)=>placeholder(g,b,"L16 \u00b7 A7S09","60 fps"),
  "what_experts_distill_on":(g,b)=>placeholder(g,b,"L16 \u00b7 A7S10","60 fps"),
  "long_context_is_not_long_reasoning":(g,b)=>placeholder(g,b,"L16 \u00b7 A7S11","60 fps"),
  "closing_end":(g,b)=>placeholder(g,b,"L16 \u00b7 A7S12","60 fps"),
};
export const paintAct7 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
