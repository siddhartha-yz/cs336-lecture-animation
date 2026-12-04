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
  "change_what_can_come_out":(g,b)=>placeholder(g,b,"L17 \u00b7 A7S01","60 fps"),
  "birds_between_the_words":(g,b)=>placeholder(g,b,"L17 \u00b7 A7S02","60 fps"),
  "nearest_entry_in_the_codebook":(g,b)=>placeholder(g,b,"L17 \u00b7 A7S03","60 fps"),
  "learn_by_reconstructing":(g,b)=>placeholder(g,b,"L17 \u00b7 A7S04","60 fps"),
  "how_many_codes_per_picture":(g,b)=>placeholder(g,b,"L17 \u00b7 A7S05","60 fps"),
  "ordinary_training_unusual_mixture":(g,b)=>placeholder(g,b,"L17 \u00b7 A7S06","60 fps"),
  "does_one_alphabet_mean_one_problem":(g,b)=>placeholder(g,b,"L17 \u00b7 A7S07","Question ?"),
  "when_the_norms_start_to_grow":(g,b)=>placeholder(g,b,"L17 \u00b7 A7S08","60 fps"),
  "two_places_to_control_scale":(g,b)=>placeholder(g,b,"L17 \u00b7 A7S09","60 fps"),
  "what_the_decoder_cannot_restore":(g,b)=>placeholder(g,b,"L17 \u00b7 A7S10","60 fps"),
  "different_jobs_need_different_details":(g,b)=>placeholder(g,b,"L17 \u00b7 A7S11","60 fps"),
  "closing_end":(g,b)=>placeholder(g,b,"L17 \u00b7 A7S12","60 fps"),
};
export const paintAct7 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
