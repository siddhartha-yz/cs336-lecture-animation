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
  "compositional_loss_pipeline":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A3S01","60 fps"),
  "parameterized_vs_fixed_modules":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A3S02","60 fps"),
  "forward_pass_activations":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A3S03","60 fps"),
  "backward_activation_chain":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A3S04","60 fps"),
  "parameters_as_second_inputs":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A3S05","60 fps"),
  "modular_backprop_equations":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A3S06","60 fps"),
  "activation_memory_question":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A3S07","Question ?"),
  "interleaving_and_memory_release":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A3S08","60 fps"),
  "module_granularity_theorem_proof":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A3S09","60 fps"),
  "macro_module_engineering":(g,b)=>placeholder(g,b,"CS229-L09 \u00b7 A3S10","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
