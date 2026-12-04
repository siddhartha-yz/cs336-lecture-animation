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
  "kill_a_python_process":(g,b)=>placeholder(g,b,"L15 \u00b7 A3S01","60 fps"),
  "two_error_rates":(g,b)=>placeholder(g,b,"L15 \u00b7 A3S02","60 fps"),
  "wildchat_from_use_to_supervision":(g,b)=>placeholder(g,b,"L15 \u00b7 A3S03","60 fps"),
  "tulu_safety_rows":(g,b)=>placeholder(g,b,"L15 \u00b7 A3S04","60 fps"),
  "five_hundred_changes_behavior":(g,b)=>placeholder(g,b,"L15 \u00b7 A3S05","60 fps"),
  "what_was_already_there":(g,b)=>placeholder(g,b,"L15 \u00b7 A3S06","60 fps"),
  "minicpm_changes_the_mix":(g,b)=>placeholder(g,b,"L15 \u00b7 A3S07","60 fps"),
  "mask_the_user_question":(g,b)=>placeholder(g,b,"L15 \u00b7 A3S08","Question ?"),
  "predict_both_sides":(g,b)=>placeholder(g,b,"L15 \u00b7 A3S09","60 fps"),
  "why_quality_arrives_late":(g,b)=>placeholder(g,b,"L15 \u00b7 A3S10","60 fps"),
  "ten_tails_one_prefix":(g,b)=>placeholder(g,b,"L15 \u00b7 A3S11","60 fps"),
  "ablations_inform_the_front":(g,b)=>placeholder(g,b,"L15 \u00b7 A3S12","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
