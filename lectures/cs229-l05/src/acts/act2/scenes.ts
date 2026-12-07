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
  "l05_11_multivariate_gaussian_def":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A2S01","60 fps"),
  "l05_12_mean_and_covariance_matrix":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A2S02","60 fps"),
  "l05_13_gaussian_pdf_anatomy":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A2S03","60 fps"),
  "l05_14_scaling_covariance_volume":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A2S04","60 fps"),
  "l05_15_positive_off_diagonals":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A2S05","60 fps"),
  "l05_16_negative_offdiag_question":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A2S06","Question ?"),
  "l05_17_negative_correlation_contours":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A2S07","60 fps"),
  "l05_18_symmetry_and_eigenvectors":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A2S08","60 fps"),
  "l05_19_shifting_mean_vector":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A2S09","60 fps"),
  "l05_20_gaussian_ready_for_gda":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A2S10","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
