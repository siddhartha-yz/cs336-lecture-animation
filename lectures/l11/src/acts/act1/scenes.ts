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
  "carry_the_rate":(g,b)=>placeholder(g,b,"L11 \u00b7 A1S01","60 fps"),
  "after_chinchilla":(g,b)=>placeholder(g,b,"L11 \u00b7 A1S02","60 fps"),
  "small_is_not_free":(g,b)=>placeholder(g,b,"L11 \u00b7 A1S03","60 fps"),
  "fivefold_gap":(g,b)=>placeholder(g,b,"L11 \u00b7 A1S04","60 fps"),
  "what_mup_changes":(g,b)=>placeholder(g,b,"L11 \u00b7 A1S05","60 fps"),
  "one_base_many_steps":(g,b)=>placeholder(g,b,"L11 \u00b7 A1S06","60 fps"),
  "where_is_the_minimum":(g,b)=>placeholder(g,b,"L11 \u00b7 A1S07","Question ?"),
  "minicpm_aligned_minima":(g,b)=>placeholder(g,b,"L11 \u00b7 A1S08","60 fps"),
  "batch_is_a_new_axis":(g,b)=>placeholder(g,b,"L11 \u00b7 A1S09","60 fps"),
  "read_the_columns":(g,b)=>placeholder(g,b,"L11 \u00b7 A1S10","60 fps"),
  "batch_by_loss":(g,b)=>placeholder(g,b,"L11 \u00b7 A1S11","60 fps"),
  "two_knobs_one_budget":(g,b)=>placeholder(g,b,"L11 \u00b7 A1S12","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
