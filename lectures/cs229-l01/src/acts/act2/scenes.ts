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
  "housing_price_mapping":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A2S01","60 fps"),
  "line_curve_and_regression":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A2S02","60 fps"),
  "breast_cancer_classification":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A2S03","60 fps"),
  "collapse_to_1d_symbols":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A2S04","60 fps"),
  "multi_features_boundary":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A2S05","60 fps"),
  "infinite_features_question":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A2S06","Question ?"),
  "kernel_trick_reveal":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A2S07","60 fps"),
  "alvinn_autonomous_driving":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A2S08","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
