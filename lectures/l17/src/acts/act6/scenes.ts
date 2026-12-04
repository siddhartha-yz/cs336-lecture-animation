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
  "a_longer_reader":(g,b)=>placeholder(g,b,"L17 \u00b7 A6S01","60 fps"),
  "share_rotary_frequencies":(g,b)=>placeholder(g,b,"L17 \u00b7 A6S02","60 fps"),
  "write_seconds_into_the_sequence":(g,b)=>placeholder(g,b,"L17 \u00b7 A6S03","60 fps"),
  "how_much_should_a_video_count":(g,b)=>placeholder(g,b,"L17 \u00b7 A6S04","60 fps"),
  "enter_the_residual_stream":(g,b)=>placeholder(g,b,"L17 \u00b7 A6S05","60 fps"),
  "grow_the_window_in_stages":(g,b)=>placeholder(g,b,"L17 \u00b7 A6S06","60 fps"),
  "after_the_long_context_run":(g,b)=>placeholder(g,b,"L17 \u00b7 A6S07","60 fps"),
  "who_selects_the_output_medium":(g,b)=>placeholder(g,b,"L17 \u00b7 A6S08","Question ?"),
  "what_the_target_actually_is":(g,b)=>placeholder(g,b,"L17 \u00b7 A6S09","60 fps"),
  "loading_video_is_work":(g,b)=>placeholder(g,b,"L17 \u00b7 A6S10","60 fps"),
  "align_to_a_reader_that_exists":(g,b)=>placeholder(g,b,"L17 \u00b7 A6S11","60 fps"),
  "million_is_not_billion":(g,b)=>placeholder(g,b,"L17 \u00b7 A6S12","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
