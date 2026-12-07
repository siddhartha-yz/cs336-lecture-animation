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
  "s21_regularization_framework":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A3S01","60 fps"),
  "s22_ridge_regression_objective":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A3S02","60 fps"),
  "s23_underdetermined_nullspace_question":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A3S03","Question ?"),
  "s24_orthogonality_minimum_norm":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A3S04","60 fps"),
  "s25_ridge_spectral_shrinkage_plate":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A3S05","60 fps"),
  "s26_weak_eigenvalues_and_conditioning":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A3S06","60 fps"),
  "s27_numerical_precision_and_fp8":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A3S07","60 fps"),
  "s28_l1_lasso_and_sparsity":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A3S08","60 fps"),
  "s29_modern_regularizers_toolkit":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A3S09","60 fps"),
  "s30_bayesian_map_equivalence":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A3S10","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
