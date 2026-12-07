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
  "mm_module_forward_setup":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A4S01","60 fps"),
  "mm_backward_input_derivation":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A4S02","60 fps"),
  "mm_backward_transpose_reveal":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A4S03","60 fps"),
  "mm_backward_bias_identity":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A4S04","60 fps"),
  "mm_weight_tensor_question":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A4S05","Question ?"),
  "mm_weight_outer_product":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A4S06","60 fps"),
  "hebbian_synapse_and_rank_one":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A4S07","60 fps"),
  "activation_diagonal_jacobian":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A4S08","60 fps"),
  "complexity_check_and_modern_activations":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A4S09","60 fps"),
  "loss_module_backward_functions":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A4S10","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
