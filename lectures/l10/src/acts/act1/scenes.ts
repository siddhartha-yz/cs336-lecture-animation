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
  "prompt_waits_for_an_answer":(g,b)=>placeholder(g,b,"L10 \u00b7 A1S01","60 fps"),
  "generation_inside_training":(g,b)=>placeholder(g,b,"L10 \u00b7 A1S02","60 fps"),
  "four_days_of_tokens":(g,b)=>placeholder(g,b,"L10 \u00b7 A1S03","60 fps"),
  "reader_and_agent":(g,b)=>placeholder(g,b,"L10 \u00b7 A1S04","60 fps"),
  "where_inference_runs":(g,b)=>placeholder(g,b,"L10 \u00b7 A1S05","60 fps"),
  "first_visible_token":(g,b)=>placeholder(g,b,"L10 \u00b7 A1S06","60 fps"),
  "two_rates_one_stream":(g,b)=>placeholder(g,b,"L10 \u00b7 A1S07","60 fps"),
  "missing_sequence_axis":(g,b)=>placeholder(g,b,"L10 \u00b7 A1S08","Question ?"),
  "known_text_unknown_text":(g,b)=>placeholder(g,b,"L10 \u00b7 A1S09","60 fps"),
  "red_dimension_disappears":(g,b)=>placeholder(g,b,"L10 \u00b7 A1S10","60 fps"),
  "blue_dimension_survives":(g,b)=>placeholder(g,b,"L10 \u00b7 A1S11","60 fps"),
  "block_shapes_set_the_stage":(g,b)=>placeholder(g,b,"L10 \u00b7 A1S12","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
