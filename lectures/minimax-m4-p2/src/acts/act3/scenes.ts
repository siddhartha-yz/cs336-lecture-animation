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
  "scale_in_mopd_concept":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A3S01","60 fps"),
  "sampled_token_supervision_eq32_34":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A3S02","60 fps"),
  "expert_routing_four_signals":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A3S03","60 fps"),
  "muon_095_overshoot_question":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A3S04","Question ?"),
  "gradient_decomp_bias_amp_eq35_reveal":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A3S05","60 fps"),
  "async_overshoot_and_nesterov_eq36":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A3S06","60 fps"),
  "long_horizon_ood_context_bias":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A3S07","60 fps"),
  "staged_horizon_expansion_mechanism":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A3S08","60 fps"),
  "staged_vs_full_mopd_fig19":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A3S09","60 fps"),
  "adaptive_mopd_workflow":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A3S10","60 fps"),
  "continuous_rl_distill_flywheel":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A3S11","60 fps"),
  "algorithms_to_forge_infra_bridge":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A3S12","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
