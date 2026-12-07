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
  "l04_51_true_vs_predicted_distribution":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A6S01","60 fps"),
  "l04_52_cross_entropy_definition":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A6S02","60 fps"),
  "l04_53_one_hot_collapse_to_nll":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A6S03","60 fps"),
  "l04_54_dataset_nll_objective":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A6S04","60 fps"),
  "l04_55_clean_logit_gradient":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A6S05","60 fps"),
  "l04_56_chain_rule_theta_gradient":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A6S06","60 fps"),
  "l04_57_softmax_gd_in_action":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A6S07","60 fps"),
  "l04_58_universal_update_echo":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A6S08","60 fps"),
  "l04_59_unified_glm_atlas":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A6S09","60 fps"),
  "l04_60_discriminative_to_generative_bridge":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A6S10","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
