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
  "qwen_fixes_the_sequence_length":(g,b)=>placeholder(g,b,"L17 \u00b7 A5S01","60 fps"),
  "tags_that_survived_the_html":(g,b)=>placeholder(g,b,"L17 \u00b7 A5S02","60 fps"),
  "freeze_language_first":(g,b)=>placeholder(g,b,"L17 \u00b7 A5S03","60 fps"),
  "change_data_and_trainable_parts":(g,b)=>placeholder(g,b,"L17 \u00b7 A5S04","60 fps"),
  "point_to_the_superhero":(g,b)=>placeholder(g,b,"L17 \u00b7 A5S05","60 fps"),
  "small_equation_large_picture":(g,b)=>placeholder(g,b,"L17 \u00b7 A5S06","60 fps"),
  "count_the_slots_at_the_boundary":(g,b)=>placeholder(g,b,"L17 \u00b7 A5S07","Question ?"),
  "sixty_four_plus_two":(g,b)=>placeholder(g,b,"L17 \u00b7 A5S08","60 fps"),
  "two_frames_per_second":(g,b)=>placeholder(g,b,"L17 \u00b7 A5S09","60 fps"),
  "distance_is_not_just_order":(g,b)=>placeholder(g,b,"L17 \u00b7 A5S10","60 fps"),
  "three_coordinates_one_position":(g,b)=>placeholder(g,b,"L17 \u00b7 A5S11","60 fps"),
  "which_backbone_is_pretrained":(g,b)=>placeholder(g,b,"L17 \u00b7 A5S12","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
