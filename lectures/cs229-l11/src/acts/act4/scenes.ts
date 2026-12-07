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
  "s31_pca_workhorse_intro":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A4S01","60 fps"),
  "s32_cars_city_highway_mpg":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A4S02","60 fps"),
  "s33_redundant_features_and_pilots":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A4S03","60 fps"),
  "s34_principal_axes_u1_u2":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A4S04","60 fps"),
  "s35_centering_to_origin":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A4S05","60 fps"),
  "s36_uncentered_pca_question":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A4S06","Question ?"),
  "s37_centering_and_scaling_pitfalls":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A4S07","60 fps"),
  "s38_closest_point_on_line":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A4S08","60 fps"),
  "s39_subspace_projection_and_residuals":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A4S09","60 fps"),
  "s40_variance_equals_residual_duality":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A4S10","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
