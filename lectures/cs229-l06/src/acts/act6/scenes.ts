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
  "l06_51_kkt_five_conditions_overview":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A6S01","60 fps"),
  "l06_52_3d_saddle_point_locking":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A6S02","60 fps"),
  "l06_53_complementary_slackness_spotlight":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A6S03","60 fps"),
  "l06_54_complementary_slackness_question":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A6S04","Question ?"),
  "l06_55_only_boundary_points_survive":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A6S05","60 fps"),
  "l06_56_support_vectors_revealed":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A6S06","60 fps"),
  "l06_57_preview_w_as_linear_combination":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A6S07","60 fps"),
  "l06_58_inner_product_gateway_to_kernels":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A6S08","60 fps"),
  "l06_59_lecture_six_grand_synthesis":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A6S09","60 fps"),
  "l06_60_bridge_to_kernels_and_soft_margin":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A6S10","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
