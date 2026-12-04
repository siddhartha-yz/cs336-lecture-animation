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
  "three_of_five":(g,b)=>placeholder(g,b,"L14 \u00b7 A4S01","60 fps"),
  "wanted_collisions":(g,b)=>placeholder(g,b,"L14 \u00b7 A4S02","60 fps"),
  "first_row_question":(g,b)=>placeholder(g,b,"L14 \u00b7 A4S03","Question ?"),
  "uniform_minimum":(g,b)=>placeholder(g,b,"L14 \u00b7 A4S04","60 fps"),
  "hundred_seeds":(g,b)=>placeholder(g,b,"L14 \u00b7 A4S05","60 fps"),
  "three_bands":(g,b)=>placeholder(g,b,"L14 \u00b7 A4S06","60 fps"),
  "band_logic":(g,b)=>placeholder(g,b,"L14 \u00b7 A4S07","60 fps"),
  "one_band":(g,b)=>placeholder(g,b,"L14 \u00b7 A4S08","60 fps"),
  "at_least_one":(g,b)=>placeholder(g,b,"L14 \u00b7 A4S09","60 fps"),
  "move_the_curve":(g,b)=>placeholder(g,b,"L14 \u00b7 A4S10","60 fps"),
  "knee_location":(g,b)=>placeholder(g,b,"L14 \u00b7 A4S11","60 fps"),
  "across_corpora":(g,b)=>placeholder(g,b,"L14 \u00b7 A4S12","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
