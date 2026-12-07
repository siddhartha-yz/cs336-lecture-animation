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
  "scalar_derivative_shape_convention":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A2S01","60 fps"),
  "why_avoid_tensor_jacobians":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A2S02","60 fps"),
  "two_stage_chain_setup":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A2S03","60 fps"),
  "coordinate_chain_rule_sum":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A2S04","60 fps"),
  "transpose_jacobian_linear_map":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A2S05","60 fps"),
  "markovian_forgetting_question":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A2S06","Question ?"),
  "markovian_chain_answer":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A2S07","60 fps"),
  "matrix_index_chain_rule":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A2S08","60 fps"),
  "backward_operator_definition":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A2S09","60 fps"),
  "pytorch_module_abstraction":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A2S10","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
