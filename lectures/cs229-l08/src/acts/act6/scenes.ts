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
  "end_to_end_pipeline_assembly":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A6S01","60 fps"),
  "feature_learning_vs_handcrafted":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A6S02","60 fps"),
  "anatomy_of_modern_block":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A6S03","60 fps"),
  "inductive_bias_matrix_spectrum":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A6S04","60 fps"),
  "layernorm_scale_invariance_proof":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A6S05","60 fps"),
  "gradient_scale_subtlety_recap":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A6S06","60 fps"),
  "high_dim_landscape_recap":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A6S07","60 fps"),
  "depth_width_and_compute_budget":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A6S08","60 fps"),
  "remaining_question_gradients":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A6S09","60 fps"),
  "bridge_to_backpropagation":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A6S10","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
