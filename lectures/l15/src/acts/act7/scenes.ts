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
  "same_prompt_cancels_offset":(g,b)=>placeholder(g,b,"L15 \u00b7 A7S01","60 fps"),
  "the_dpo_loss":(g,b)=>placeholder(g,b,"L15 \u00b7 A7S02","60 fps"),
  "the_error_weights_the_pair":(g,b)=>placeholder(g,b,"L15 \u00b7 A7S03","60 fps"),
  "llama_outer_loop":(g,b)=>placeholder(g,b,"L15 \u00b7 A7S04","60 fps"),
  "variants_treat_length_differently":(g,b)=>placeholder(g,b,"L15 \u00b7 A7S05","60 fps"),
  "no_universal_optimizer_ranking":(g,b)=>placeholder(g,b,"L15 \u00b7 A7S06","60 fps"),
  "when_the_proxy_keeps_rising":(g,b)=>placeholder(g,b,"L15 \u00b7 A7S07","60 fps"),
  "distance_acts_as_a_brake":(g,b)=>placeholder(g,b,"L15 \u00b7 A7S08","60 fps"),
  "diversity_can_disappear":(g,b)=>placeholder(g,b,"L15 \u00b7 A7S09","60 fps"),
  "does_confidence_mean_correctness":(g,b)=>placeholder(g,b,"L15 \u00b7 A7S10","Question ?"),
  "calibration_after_rlhf":(g,b)=>placeholder(g,b,"L15 \u00b7 A7S11","60 fps"),
  "closing_end":(g,b)=>placeholder(g,b,"L15 \u00b7 A7S12","60 fps"),
};
export const paintAct7 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
