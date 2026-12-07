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
  "l05_21_gda_model_equations":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A3S01","60 fps"),
  "l05_22_joint_log_likelihood":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A3S02","60 fps"),
  "l05_23_indicator_function_phi":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A3S03","60 fps"),
  "l05_24_mle_means_mu0_mu1":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A3S04","60 fps"),
  "l05_25_mle_shared_covariance":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A3S05","60 fps"),
  "l05_26_intuition_vs_rigorous_mle":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A3S06","60 fps"),
  "l05_27_gda_mle_formulas_card":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A3S07","60 fps"),
  "l05_28_gda_vs_logreg_visual_race":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A3S08","60 fps"),
  "l05_29_why_shared_sigma_linear":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A3S09","60 fps"),
  "l05_30_separate_sigmas_quadratic":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A3S10","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
