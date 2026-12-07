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
  "l05_01_generative_opening":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A1S01","60 fps"),
  "l05_02_discriminative_boundary_search":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A1S02","60 fps"),
  "l05_03_generative_two_analogies":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A1S03","60 fps"),
  "l05_04_formalizing_pxy_and_prior":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A1S04","60 fps"),
  "l05_05_bayes_rule_framework":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A1S05","60 fps"),
  "l05_06_joint_vs_conditional_likelihood":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A1S06","60 fps"),
  "l05_07_argmin_argmax_notation":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A1S07","60 fps"),
  "l05_08_dropping_denominator_px":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A1S08","60 fps"),
  "l05_09_continuous_vs_discrete_roadmap":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A1S09","60 fps"),
  "l05_10_dropping_intercept_x0":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A1S10","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
