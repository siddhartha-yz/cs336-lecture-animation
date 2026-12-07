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
  "s01_diffusion_to_foundation_arc":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A1S01","60 fps"),
  "s02_forward_reverse_chain_recap":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A1S02","60 fps"),
  "s03_elbo_three_parts_decomposition":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A1S03","60 fps"),
  "s04_prior_kl_vanishes":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A1S04","60 fps"),
  "s05_joint_gaussian_posterior":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A1S05","60 fps"),
  "s06_equal_variance_kl_means":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A1S06","60 fps"),
  "s07_reparameterize_to_noise":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A1S07","60 fps"),
  "s08_boundary_l0_unification_plate":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A1S08","60 fps"),
  "s09_dropping_weights_marginal_noise":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A1S09","60 fps"),
  "s10_denoising_is_generation_bridge":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A1S10","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
