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
  "s11_single_point_simplification":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A2S01","60 fps"),
  "s12_q_reweighting_trick":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A2S02","60 fps"),
  "s13_jensen_yields_elbo":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A2S03","60 fps"),
  "s14_tightness_condition_question":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A2S04","Question ?"),
  "s15_posterior_makes_bound_tight":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A2S05","60 fps"),
  "s16_summing_over_dataset":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A2S06","60 fps"),
  "s17_monotonic_convergence_proof":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A2S07","60 fps"),
  "s18_kl_divergence_gap_identity":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A2S08","60 fps"),
  "s19_elbo_reconstruction_vs_prior":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A2S09","60 fps"),
  "s20_latent_assumptions_and_diffusion":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A2S10","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
