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
  "one_weight_matrix":(g,b)=>placeholder(g,b,"L10 \u00b7 A2S01","60 fps"),
  "multiply_add_and_write":(g,b)=>placeholder(g,b,"L10 \u00b7 A2S02","60 fps"),
  "three_rectangles_one_ratio":(g,b)=>placeholder(g,b,"L10 \u00b7 A2S03","60 fps"),
  "thin_batch_limit":(g,b)=>placeholder(g,b,"L10 \u00b7 A2S04","60 fps"),
  "hardware_balance":(g,b)=>placeholder(g,b,"L10 \u00b7 A2S05","60 fps"),
  "one_row_against_hbm":(g,b)=>placeholder(g,b,"L10 \u00b7 A2S06","60 fps"),
  "heads_per_group":(g,b)=>placeholder(g,b,"L10 \u00b7 A2S07","60 fps"),
  "rerunning_the_prefix":(g,b)=>placeholder(g,b,"L10 \u00b7 A2S08","60 fps"),
  "which_prefix_entries_change":(g,b)=>placeholder(g,b,"L10 \u00b7 A2S09","Question ?"),
  "causal_prefix_is_immutable":(g,b)=>placeholder(g,b,"L10 \u00b7 A2S10","60 fps"),
  "prefill_then_append":(g,b)=>placeholder(g,b,"L10 \u00b7 A2S11","60 fps"),
  "what_one_cache_slot_holds":(g,b)=>placeholder(g,b,"L10 \u00b7 A2S12","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
