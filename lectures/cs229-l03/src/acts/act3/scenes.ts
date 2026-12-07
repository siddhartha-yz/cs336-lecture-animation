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
  "l03_21_framework_to_classification":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A3S01","60 fps"),
  "l03_22_binary_classes_examples":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A3S02","60 fps"),
  "l03_23_tempting_linear_threshold":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A3S03","60 fps"),
  "l03_24_single_point_breaks_ols":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A3S04","60 fps"),
  "l03_25_unbounded_output_absurdity":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A3S05","60 fps"),
  "l03_26_sigmoid_definition":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A3S06","60 fps"),
  "l03_27_classification_linear_failure":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A3S07","60 fps"),
  "l03_28_sigmoid_3d_probability_ramp":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A3S08","60 fps"),
  "l03_29_sigmoid_derivative_proof":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A3S09","60 fps"),
  "l03_30_why_sigmoid_glm_preview":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A3S10","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
