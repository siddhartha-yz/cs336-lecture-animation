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
  "s21_gmm_estep_bayes":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A3S01","60 fps"),
  "s22_multivariate_gaussian_mstep":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A3S02","60 fps"),
  "s23_mean_and_covariance_updates":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A3S03","60 fps"),
  "s24_gmm_mstep_plate":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A3S04","60 fps"),
  "s25_when_exact_posterior_breaks":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A3S05","60 fps"),
  "s26_variational_family_and_mean_field":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A3S06","60 fps"),
  "s27_vae_encoder_decoder":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A3S07","60 fps"),
  "s28_reparameterization_question":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A3S08","Question ?"),
  "s29_reparameterization_trick_reveal":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A3S09","60 fps"),
  "s30_bridge_probabilistic_to_pca":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A3S10","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
