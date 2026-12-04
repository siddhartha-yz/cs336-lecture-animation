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
  "which_data_to_buy":(g,b)=>placeholder(g,b,"L09 \u00b7 A3S01","60 fps"),
  "offset_of_a_mixture":(g,b)=>placeholder(g,b,"L09 \u00b7 A3S02","60 fps"),
  "news_and_wikipedia":(g,b)=>placeholder(g,b,"L09 \u00b7 A3S03","60 fps"),
  "scale_the_mixture_minimum":(g,b)=>placeholder(g,b,"L09 \u00b7 A3S04","60 fps"),
  "small_scale_ranking":(g,b)=>placeholder(g,b,"L09 \u00b7 A3S05","60 fps"),
  "unique_and_seen_tokens":(g,b)=>placeholder(g,b,"L09 \u00b7 A3S06","60 fps"),
  "four_passes_then_discount":(g,b)=>placeholder(g,b,"L09 \u00b7 A3S07","60 fps"),
  "unlimited_compute_fixed_text":(g,b)=>placeholder(g,b,"L09 \u00b7 A3S08","60 fps"),
  "ensemble_changes_the_offset":(g,b)=>placeholder(g,b,"L09 \u00b7 A3S09","60 fps"),
  "filter_moves_with_budget":(g,b)=>placeholder(g,b,"L09 \u00b7 A3S10","60 fps"),
  "linear_looking_axes":(g,b)=>placeholder(g,b,"L09 \u00b7 A3S11","Question ?"),
  "doubling_ticks_taylor_window":(g,b)=>placeholder(g,b,"L09 \u00b7 A3S12","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
