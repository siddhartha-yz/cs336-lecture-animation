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
  "l06_41_equality_lagrange_multipliers":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A5S01","60 fps"),
  "l06_42_general_primal_problem":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A5S02","60 fps"),
  "l06_43_generalized_lagrangian":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A5S03","60 fps"),
  "l06_44_primal_barrier_theta_p":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A5S04","60 fps"),
  "l06_45_feasible_collapse_to_fw":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A5S05","60 fps"),
  "l06_46_primal_min_max_equivalence":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A5S06","60 fps"),
  "l06_47_flip_to_dual_problem":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A5S07","60 fps"),
  "l06_48_3d_saddle_weak_duality":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A5S08","60 fps"),
  "l06_49_primal_dual_minimax_inequality":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A5S09","60 fps"),
  "l06_50_svm_satisfies_slater":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A5S10","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
