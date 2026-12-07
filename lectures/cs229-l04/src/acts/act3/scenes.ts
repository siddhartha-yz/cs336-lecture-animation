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
  "l04_21_gaussian_fixed_variance_setup":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A3S01","60 fps"),
  "l04_22_gaussian_square_expansion":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A3S02","60 fps"),
  "l04_23_gaussian_pattern_match":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A3S03","60 fps"),
  "l04_24_bernoulli_gaussian_comparison":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A3S04","60 fps"),
  "l04_25_exp_family_zoo_prism":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A3S05","60 fps"),
  "l04_26_mle_concavity_nll_convexity":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A3S06","60 fps"),
  "l04_27_log_partition_moments_question":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A3S07","Question ?"),
  "l04_28_derivatives_of_log_partition":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A3S08","60 fps"),
  "l04_29_hessian_and_convexity_proof":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A3S09","60 fps"),
  "l04_30_from_y_alone_to_inputs_x":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A3S10","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
