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
  "l03_01_lecture_roadmap":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A1S01","60 fps"),
  "l03_02_nonlinear_feature_dilemma":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A1S02","60 fps"),
  "l03_03_underfit_overfit_polynomials":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A1S03","60 fps"),
  "l03_04_parametric_vs_nonparametric":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A1S04","60 fps"),
  "l03_05_local_neighborhood_intuition":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A1S05","60 fps"),
  "l03_06_weighted_cost_and_kernel":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A1S06","60 fps"),
  "l03_07_weight_decay_mechanics":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A1S07","60 fps"),
  "l03_08_bell_not_gaussian_pdf":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A1S08","60 fps"),
  "l03_09_bandwidth_tau_tradeoff":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A1S09","60 fps"),
  "l03_10_lwr_scope_and_limits":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A1S10","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
