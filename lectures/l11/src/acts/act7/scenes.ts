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
  "one_example_one_outer_product":(g,b)=>placeholder(g,b,"L11 \u00b7 A7S01","60 fps"),
  "expand_the_new_activation":(g,b)=>placeholder(g,b,"L11 \u00b7 A7S02","60 fps"),
  "how_big_must_the_update_be":(g,b)=>placeholder(g,b,"L11 \u00b7 A7S03","Question ?"),
  "match_the_update_norm":(g,b)=>placeholder(g,b,"L11 \u00b7 A7S04","60 fps"),
  "ask_for_loss_progress":(g,b)=>placeholder(g,b,"L11 \u00b7 A7S05","60 fps"),
  "solve_for_the_layer_rate":(g,b)=>placeholder(g,b,"L11 \u00b7 A7S06","60 fps"),
  "what_moves_under_the_base_rate":(g,b)=>placeholder(g,b,"L11 \u00b7 A7S07","60 fps"),
  "test_the_transfer":(g,b)=>placeholder(g,b,"L11 \u00b7 A7S08","60 fps"),
  "when_the_gain_is_trainable":(g,b)=>placeholder(g,b,"L11 \u00b7 A7S09","60 fps"),
  "signs_and_weight_decay":(g,b)=>placeholder(g,b,"L11 \u00b7 A7S10","60 fps"),
  "keep_both_tools":(g,b)=>placeholder(g,b,"L11 \u00b7 A7S11","60 fps"),
  "closing_end":(g,b)=>placeholder(g,b,"L11 \u00b7 A7S12","60 fps"),
};
export const paintAct7 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
