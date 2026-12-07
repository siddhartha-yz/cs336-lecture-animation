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
  "recap_loss_and_sgd":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A1S01","60 fps"),
  "why_backprop_matters":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A1S02","60 fps"),
  "differentiable_circuits_intro":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A1S03","60 fps"),
  "circuit_reuse_vs_formula":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A1S04","60 fps"),
  "size_scalar_output_setup":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A1S05","60 fps"),
  "auto_diff_complexity_theorem":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A1S06","60 fps"),
  "forward_and_backward_parity":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A1S07","60 fps"),
  "parameters_as_circuit_inputs":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A1S08","60 fps"),
  "second_order_meta_unrolling":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A1S09","60 fps"),
  "hessian_vector_product_trick":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A1S10","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
