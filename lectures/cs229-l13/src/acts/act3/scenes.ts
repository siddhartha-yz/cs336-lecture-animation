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
  "s21_forward_sde_wiener":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A3S01","60 fps"),
  "s22_drift_and_diffusion_dictionary":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A3S02","60 fps"),
  "s23_defining_reverse_time_tau":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A3S03","60 fps"),
  "s24_reverse_drift_not_enough_question":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A3S04","Question ?"),
  "s25_anderson_theorem_score_reveal":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A3S05","60 fps"),
  "s26_original_time_sde_equivalent":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A3S06","60 fps"),
  "s27_oned_bayes_taylor_plate":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A3S07","60 fps"),
  "s28_completing_the_square_gaussian":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A3S08","60 fps"),
  "s29_why_reverse_kernels_are_gaussian":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A3S09","60 fps"),
  "s30_diffusion_complete_paradigm_shift":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A3S10","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
