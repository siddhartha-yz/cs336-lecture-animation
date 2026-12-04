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
  "arrivals_do_not_make_rectangles":(g,b)=>placeholder(g,b,"L10 \u00b7 A7S01","60 fps"),
  "who_waits_for_whom":(g,b)=>placeholder(g,b,"L10 \u00b7 A7S02","60 fps"),
  "iteration_is_the_boundary":(g,b)=>placeholder(g,b,"L10 \u00b7 A7S03","60 fps"),
  "ragged_sequences_keep_boundaries":(g,b)=>placeholder(g,b,"L10 \u00b7 A7S04","60 fps"),
  "seventeen_rows_one_projection":(g,b)=>placeholder(g,b,"L10 \u00b7 A7S05","60 fps"),
  "reserve_the_maximum":(g,b)=>placeholder(g,b,"L10 \u00b7 A7S06","60 fps"),
  "between_reservations":(g,b)=>placeholder(g,b,"L10 \u00b7 A7S07","60 fps"),
  "four_words_per_block":(g,b)=>placeholder(g,b,"L10 \u00b7 A7S08","60 fps"),
  "share_the_system_prefix":(g,b)=>placeholder(g,b,"L10 \u00b7 A7S09","60 fps"),
  "two_writers_one_partial_block":(g,b)=>placeholder(g,b,"L10 \u00b7 A7S10","Question ?"),
  "split_only_on_write":(g,b)=>placeholder(g,b,"L10 \u00b7 A7S11","60 fps"),
  "closing_end":(g,b)=>placeholder(g,b,"L10 \u00b7 A7S12","60 fps"),
};
export const paintAct7 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
