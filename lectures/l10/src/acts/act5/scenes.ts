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
  "many_queries_fewer_memories":(g,b)=>placeholder(g,b,"L10 \u00b7 A5S01","60 fps"),
  "endpoints_of_grouping":(g,b)=>placeholder(g,b,"L10 \u00b7 A5S02","60 fps"),
  "forty_heads_eight_groups":(g,b)=>placeholder(g,b,"L10 \u00b7 A5S03","60 fps"),
  "spend_the_recovered_bytes":(g,b)=>placeholder(g,b,"L10 \u00b7 A5S04","60 fps"),
  "a_latent_instead_of_full_heads":(g,b)=>placeholder(g,b,"L10 \u00b7 A5S05","60 fps"),
  "where_to_squeeze":(g,b)=>placeholder(g,b,"L10 \u00b7 A5S06","60 fps"),
  "borrow_a_previous_layer":(g,b)=>placeholder(g,b,"L10 \u00b7 A5S07","60 fps"),
  "a_window_moves_with_the_token":(g,b)=>placeholder(g,b,"L10 \u00b7 A5S08","60 fps"),
  "holes_windows_and_global_layers":(g,b)=>placeholder(g,b,"L10 \u00b7 A5S09","60 fps"),
  "window_or_summary":(g,b)=>placeholder(g,b,"L10 \u00b7 A5S10","Question ?"),
  "the_needle_and_the_state":(g,b)=>placeholder(g,b,"L10 \u00b7 A5S11","60 fps"),
  "compress_then_select":(g,b)=>placeholder(g,b,"L10 \u00b7 A5S12","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
