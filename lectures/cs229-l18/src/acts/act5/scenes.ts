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
  "s41_rlvr_core_breakthrough":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A5S01","60 fps"),
  "s42_two_scaling_axes_o1_r1":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A5S02","60 fps"),
  "s43_llm_as_finite_horizon_mdp":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A5S03","60 fps"),
  "s44_trivial_dynamics_hard_control":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A5S04","60 fps"),
  "s45_terminal_verifier_and_tags":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A5S05","60 fps"),
  "s46_rlvr_objective_and_kl_tether":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A5S06","60 fps"),
  "s47_token_level_ratio_and_pg":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A5S07","60 fps"),
  "s48_critic_free_baseline_question":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A5S08","Question ?"),
  "s49_grpo_group_relative_baseline":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A5S09","60 fps"),
  "s50_grpo_concrete_eight_rollouts":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A5S10","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
