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
  "resources_on_log_axes":(g,b)=>placeholder(g,b,"L09 \u00b7 A2S01","60 fps"),
  "one_distribution":(g,b)=>placeholder(g,b,"L09 \u00b7 A2S02","60 fps"),
  "between_guess_and_floor":(g,b)=>placeholder(g,b,"L09 \u00b7 A2S03","60 fps"),
  "subtract_the_floor":(g,b)=>placeholder(g,b,"L09 \u00b7 A2S04","60 fps"),
  "one_gaussian_mean":(g,b)=>placeholder(g,b,"L09 \u00b7 A2S05","60 fps"),
  "variance_divided_by_n":(g,b)=>placeholder(g,b,"L09 \u00b7 A2S06","60 fps"),
  "shallow_neural_slopes":(g,b)=>placeholder(g,b,"L09 \u00b7 A2S07","60 fps"),
  "cut_a_unit_square":(g,b)=>placeholder(g,b,"L09 \u00b7 A2S08","60 fps"),
  "samples_per_neighborhood":(g,b)=>placeholder(g,b,"L09 \u00b7 A2S09","60 fps"),
  "ten_dimensions_as_analogy":(g,b)=>placeholder(g,b,"L09 \u00b7 A2S10","60 fps"),
  "larger_than_data_question":(g,b)=>placeholder(g,b,"L09 \u00b7 A2S11","Question ?"),
  "recognize_the_regime":(g,b)=>placeholder(g,b,"L09 \u00b7 A2S12","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
