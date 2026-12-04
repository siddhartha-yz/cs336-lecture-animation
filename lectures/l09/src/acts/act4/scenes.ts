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
  "design_without_the_giant_run":(g,b)=>placeholder(g,b,"L09 \u00b7 A4S01","60 fps"),
  "lstm_bet_question":(g,b)=>placeholder(g,b,"L09 \u00b7 A4S02","Question ?"),
  "compare_matched_compute":(g,b)=>placeholder(g,b,"L09 \u00b7 A4S03","60 fps"),
  "tay_architecture_sweep":(g,b)=>placeholder(g,b,"L09 \u00b7 A4S04","60 fps"),
  "gates_switch_and_softmax":(g,b)=>placeholder(g,b,"L09 \u00b7 A4S05","60 fps"),
  "adam_and_sgd_offsets":(g,b)=>placeholder(g,b,"L09 \u00b7 A4S06","60 fps"),
  "one_layer_penalty":(g,b)=>placeholder(g,b,"L09 \u00b7 A4S07","60 fps"),
  "width_per_layer":(g,b)=>placeholder(g,b,"L09 \u00b7 A4S08","60 fps"),
  "embedding_axis_switch":(g,b)=>placeholder(g,b,"L09 \u00b7 A4S09","60 fps"),
  "predictability_is_engineered":(g,b)=>placeholder(g,b,"L09 \u00b7 A4S10","60 fps"),
  "two_sizes_of_an_expert_model":(g,b)=>placeholder(g,b,"L09 \u00b7 A4S11","60 fps"),
  "inactive_for_this_token":(g,b)=>placeholder(g,b,"L09 \u00b7 A4S12","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
