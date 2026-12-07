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
  "s11_training_loop_five_steps":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A2S01","60 fps"),
  "s12_sampling_loop_reverse_time":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A2S02","60 fps"),
  "s13_why_add_noise_in_reverse":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A2S03","60 fps"),
  "s14_loss_architecture_optimizer_stack":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A2S04","60 fps"),
  "s15_why_thousand_steps_question":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A2S05","Question ?"),
  "s16_fixed_forward_halves_burden":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A2S06","60 fps"),
  "s17_local_easy_coarse_to_fine":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A2S07","60 fps"),
  "s18_representation_and_learnability":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A2S08","60 fps"),
  "s19_gaussian_reverse_assumption_puzzle":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A2S09","60 fps"),
  "s20_bridge_to_continuous_time":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A2S10","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
