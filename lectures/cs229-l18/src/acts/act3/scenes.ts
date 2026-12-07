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
  "s21_naive_old_policy_trap":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A3S01","60 fps"),
  "s22_importance_sampling_identity":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A3S02","60 fps"),
  "s23_action_vs_state_decomposition":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A3S03","60 fps"),
  "s24_local_surrogate_approximation":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A3S04","60 fps"),
  "s25_advantage_and_kl_anchor":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A3S05","60 fps"),
  "s26_unclipped_ratio_explosion_question":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A3S06","Question ?"),
  "s27_ppo_four_cases_plate":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A3S07","60 fps"),
  "s28_concrete_min_clip_walkthrough":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A3S08","60 fps"),
  "s29_negative_advantage_mirror_logic":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A3S09","60 fps"),
  "s30_asymmetric_clipping_and_diversity":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A3S10","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
