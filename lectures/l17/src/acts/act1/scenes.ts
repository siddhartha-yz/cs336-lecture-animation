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
  "one_lecture_left":(g,b)=>placeholder(g,b,"L17 \u00b7 A1S01","60 fps"),
  "both_directions_of_omni":(g,b)=>placeholder(g,b,"L17 \u00b7 A1S02","60 fps"),
  "a_pixel_alone":(g,b)=>placeholder(g,b,"L17 \u00b7 A1S03","60 fps"),
  "what_replaces_bpe":(g,b)=>placeholder(g,b,"L17 \u00b7 A1S04","60 fps"),
  "web_pairs_instead_of_labels":(g,b)=>placeholder(g,b,"L17 \u00b7 A1S05","60 fps"),
  "a_batch_with_correspondence":(g,b)=>placeholder(g,b,"L17 \u00b7 A1S06","60 fps"),
  "read_rows_then_columns":(g,b)=>placeholder(g,b,"L17 \u00b7 A1S07","60 fps"),
  "symmetric_contrastive_loss":(g,b)=>placeholder(g,b,"L17 \u00b7 A1S08","60 fps"),
  "where_did_the_pairs_come_from":(g,b)=>placeholder(g,b,"L17 \u00b7 A1S09","60 fps"),
  "the_cost_of_a_square":(g,b)=>placeholder(g,b,"L17 \u00b7 A1S10","60 fps"),
  "can_the_image_supervise_itself":(g,b)=>placeholder(g,b,"L17 \u00b7 A1S11","Question ?"),
  "two_different_dogs":(g,b)=>placeholder(g,b,"L17 \u00b7 A1S12","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
