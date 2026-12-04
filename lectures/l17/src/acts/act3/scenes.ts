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
  "do_we_need_hard_negatives":(g,b)=>placeholder(g,b,"L17 \u00b7 A3S01","60 fps"),
  "words_inside_the_image":(g,b)=>placeholder(g,b,"L17 \u00b7 A3S02","60 fps"),
  "count_the_hardware_carefully":(g,b)=>placeholder(g,b,"L17 \u00b7 A3S03","60 fps"),
  "who_brings_the_missing_text":(g,b)=>placeholder(g,b,"L17 \u00b7 A3S04","Question ?"),
  "pass_the_text_block":(g,b)=>placeholder(g,b,"L17 \u00b7 A3S05","60 fps"),
  "what_batch_size_still_changes":(g,b)=>placeholder(g,b,"L17 \u00b7 A3S06","60 fps"),
  "a_match_is_not_a_reply":(g,b)=>placeholder(g,b,"L17 \u00b7 A3S07","60 fps"),
  "a_teacher_that_cannot_see":(g,b)=>placeholder(g,b,"L17 \u00b7 A3S08","60 fps"),
  "make_visual_instruction_data":(g,b)=>placeholder(g,b,"L17 \u00b7 A3S09","60 fps"),
  "project_the_grid":(g,b)=>placeholder(g,b,"L17 \u00b7 A3S10","60 fps"),
  "what_moves_during_alignment":(g,b)=>placeholder(g,b,"L17 \u00b7 A3S11","60 fps"),
  "ironing_on_a_minivan":(g,b)=>placeholder(g,b,"L17 \u00b7 A3S12","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
