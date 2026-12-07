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
  "l02_41_one_step_jump_preview":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A5S01","60 fps"),
  "l02_42_gradient_vector_definition":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A5S02","60 fps"),
  "l02_43_matrix_derivative_definition":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A5S03","60 fps"),
  "l02_44_matrix_derivative_worked_examples":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A5S04","60 fps"),
  "l02_45_trace_operator_definition":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A5S05","60 fps"),
  "l02_46_trace_transpose_invariance":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A5S06","60 fps"),
  "l02_47_trace_cyclic_permutation":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A5S07","60 fps"),
  "l02_48_grad_trace_ab":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A5S08","60 fps"),
  "l02_49_grad_transpose_rule":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A5S09","60 fps"),
  "l02_50_grad_trace_quadratic":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A5S10","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
