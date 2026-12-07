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
  "bracket_vs_paren_notation":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A6S01","60 fps"),
  "column_stacking_math_form":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A6S02","60 fps"),
  "broadcasting_bias_matrix":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A6S03","60 fps"),
  "column_vs_row_vectorization_plate":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A6S04","60 fps"),
  "transpose_flip_conversion_rule":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A6S05","60 fps"),
  "batched_backward_gemms":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A6S06","60 fps"),
  "complete_autodiff_systems_view":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A6S07","60 fps"),
  "beyond_mlps_general_circuits":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A6S08","60 fps"),
  "four_pillars_of_backprop":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A6S09","60 fps"),
  "bridge_to_generalization":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A6S10","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
