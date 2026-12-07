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
  "l03_51_root_finding_reformulation":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A6S01","60 fps"),
  "l03_52_1d_tangent_step_derivation":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A6S02","60 fps"),
  "l03_53_newton_tangent_geometry":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A6S03","60 fps"),
  "l03_54_applying_to_log_likelihood":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A6S04","60 fps"),
  "l03_55_quadratic_convergence_digits":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A6S05","60 fps"),
  "l03_56_multidim_newton_hessian":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A6S06","60 fps"),
  "l03_57_newton_cost_tradeoff_question":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A6S07","Question ?"),
  "l03_58_hessian_cubic_wall":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A6S08","60 fps"),
  "l03_59_lecture_unified_synthesis":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A6S09","60 fps"),
  "l03_60_glm_bridge_outro":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A6S10","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
