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
  "s11_shifted_rewards_paradox":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A2S01","60 fps"),
  "s12_centered_advantage_clarity":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A2S02","60 fps"),
  "s13_state_dependent_baseline_question":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A2S03","Question ?"),
  "s14_control_variates_and_scales":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A2S04","60 fps"),
  "s15_thousand_scale_variance_demo":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A2S05","60 fps"),
  "s16_value_function_baseline_algo":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A2S06","60 fps"),
  "s17_vanilla_pg_training_loop":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A2S07","60 fps"),
  "s18_on_policy_data_waste":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A2S08","60 fps"),
  "s19_sampling_cost_in_practice":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A2S09","60 fps"),
  "s20_ppo_humble_scientific_framing":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A2S10","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
