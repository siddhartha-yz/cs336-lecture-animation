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
  "l02_01_course_milestone":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A1S01","60 fps"),
  "l02_02_alvinn_to_regression":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A1S02","60 fps"),
  "l02_03_portland_dataset":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A1S03","60 fps"),
  "l02_04_supervised_workflow":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A1S04","60 fps"),
  "l02_05_affine_linear_line":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A1S05","60 fps"),
  "l02_06_multi_feature_plane":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A1S06","60 fps"),
  "l02_07_dummy_feature_inner_product":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A1S07","60 fps"),
  "l02_08_notation_atlas":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A1S08","60 fps"),
  "l02_09_parameter_vector_space":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A1S09","60 fps"),
  "l02_10_fit_closeness_setup":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A1S10","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
