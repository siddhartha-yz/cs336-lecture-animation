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
  "open_the_image_encoder":(g,b)=>placeholder(g,b,"L17 \u00b7 A2S01","60 fps"),
  "turn_a_patch_into_a_position":(g,b)=>placeholder(g,b,"L17 \u00b7 A2S02","60 fps"),
  "pooling_needs_a_reader":(g,b)=>placeholder(g,b,"L17 \u00b7 A2S03","60 fps"),
  "where_does_a_patch_live":(g,b)=>placeholder(g,b,"L17 \u00b7 A2S04","60 fps"),
  "let_the_last_word_read":(g,b)=>placeholder(g,b,"L17 \u00b7 A2S05","60 fps"),
  "build_a_classifier_with_words":(g,b)=>placeholder(g,b,"L17 \u00b7 A2S06","60 fps"),
  "when_a_negative_also_fits":(g,b)=>placeholder(g,b,"L17 \u00b7 A2S07","Question ?"),
  "noise_on_both_sides":(g,b)=>placeholder(g,b,"L17 \u00b7 A2S08","60 fps"),
  "why_not_predict_the_caption":(g,b)=>placeholder(g,b,"L17 \u00b7 A2S09","60 fps"),
  "one_pair_is_not_a_contest":(g,b)=>placeholder(g,b,"L17 \u00b7 A2S10","60 fps"),
  "a_denominator_across_devices":(g,b)=>placeholder(g,b,"L17 \u00b7 A2S11","60 fps"),
  "a_yes_or_no_in_each_cell":(g,b)=>placeholder(g,b,"L17 \u00b7 A2S12","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
