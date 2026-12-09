// CS229-L11 Act 5 scene registry (True 3B1B v4 · 10 scenes, 26412f)
import {Clock, Stage} from '../../stage';
import {
  s41_variance_objective_to_covariance,
  s42_spectral_theorem_symmetric,
  s43_level_sets_and_ellipses,
  s44_quadratic_form_diagonalized,
  s45_principal_eigenvector_maximizer,
} from './scenesA';
import {
  s46_topk_basis_and_coordinates,
  s47_tied_eigenvalues_question,
  s48_eigengap_and_instability,
  s49_trace_explained_variance,
  s50_scree_tailoff_and_subspace,
} from './scenesB';

type Draw = (g: Stage, b: Clock) => void;

const scenes: Record<string, Draw> = {
  s41_variance_objective_to_covariance,
  s42_spectral_theorem_symmetric,
  s43_level_sets_and_ellipses,
  s44_quadratic_form_diagonalized,
  s45_principal_eigenvector_maximizer,
  s46_topk_basis_and_coordinates,
  s47_tied_eigenvalues_question,
  s48_eigengap_and_instability,
  s49_trace_explained_variance,
  s50_scree_tailoff_and_subspace,
};

export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
