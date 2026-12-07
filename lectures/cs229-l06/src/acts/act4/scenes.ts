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
  "l06_31_normal_vector_orthogonality":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A4S01","60 fps"),
  "l06_32_drop_perpendicular_proof":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A4S02","60 fps"),
  "l06_33_signed_geometric_margin":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A4S03","60 fps"),
  "l06_34_dataset_geometric_margin":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A4S04","60 fps"),
  "l06_35_optimal_margin_classifier_goal":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A4S05","60 fps"),
  "l06_36_formulation_1_unit_norm_nonconvex":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A4S06","60 fps"),
  "l06_37_formulation_2_ratio_nonconvex":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A4S07","60 fps"),
  "l06_38_fix_functional_margin_one":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A4S08","60 fps"),
  "l06_39_convex_qp_formulation":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A4S09","60 fps"),
  "l06_40_why_we_still_need_duality":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A4S10","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
