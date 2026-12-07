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
  "mlp_architecture_forward_eqs":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A5S01","60 fps"),
  "mlp_forward_cache_tape":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A5S02","60 fps"),
  "mlp_backward_seed_logistic":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A5S03","60 fps"),
  "mlp_activation_recursion_step":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A5S04","60 fps"),
  "mlp_parameter_gradients_step":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A5S05","60 fps"),
  "algorithm_3_interleaved_loop":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A5S06","60 fps"),
  "tracing_concrete_three_layer_mlp":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A5S07","60 fps"),
  "gradient_flow_and_vanishing_intuition":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A5S08","60 fps"),
  "batch_rank_and_vectorization_question":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A5S09","Question ?"),
  "from_single_example_to_batch_parallelism":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A5S10","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
