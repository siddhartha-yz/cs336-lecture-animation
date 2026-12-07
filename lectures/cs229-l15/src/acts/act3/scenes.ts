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
  "s21_autoregressive_feedback_loop":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A3S01","60 fps"),
  "s22_prompt_conditioned_completion":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A3S02","60 fps"),
  "s23_temperature_scaling_formula":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A3S03","60 fps"),
  "s24_temperature_sharpness_question":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A3S04","Question ?"),
  "s25_temperature_worked_example":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A3S05","60 fps"),
  "s26_topk_and_topp_nucleus":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A3S06","60 fps"),
  "s27_mle_negative_log_likelihood":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A3S07","60 fps"),
  "s28_product_to_crossentropy_sum":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A3S08","60 fps"),
  "s29_pretraining_loss_plate":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A3S09","60 fps"),
  "s30_opening_the_black_box":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A3S10","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
