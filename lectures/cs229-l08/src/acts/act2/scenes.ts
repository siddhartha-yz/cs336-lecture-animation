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
  "full_gradient_descent_rule":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A2S01","60 fps"),
  "sgd_single_example_update":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A2S02","60 fps"),
  "unbiased_gradient_expectation":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A2S03","60 fps"),
  "trillion_tokens_scale_cost":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A2S04","60 fps"),
  "why_sgd_high_dim_question":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A2S05","Question ?"),
  "hessian_saddle_geometry":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A2S06","60 fps"),
  "minibatch_variance_gpu_tradeoff":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A2S07","60 fps"),
  "general_loss_optimizer_loop":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A2S08","60 fps"),
  "two_fundamental_questions":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A2S09","60 fps"),
  "architecture_bridge_to_neurons":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A2S10","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
