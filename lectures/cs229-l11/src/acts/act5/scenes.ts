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
  "s41_variance_objective_to_covariance":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A5S01","60 fps"),
  "s42_spectral_theorem_symmetric":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A5S02","60 fps"),
  "s43_level_sets_and_ellipses":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A5S03","60 fps"),
  "s44_quadratic_form_diagonalized":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A5S04","60 fps"),
  "s45_principal_eigenvector_maximizer":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A5S05","60 fps"),
  "s46_topk_basis_and_coordinates":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A5S06","60 fps"),
  "s47_tied_eigenvalues_question":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A5S07","Question ?"),
  "s48_eigengap_and_instability":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A5S08","60 fps"),
  "s49_trace_explained_variance":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A5S09","60 fps"),
  "s50_scree_tailoff_and_subspace":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A5S10","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
