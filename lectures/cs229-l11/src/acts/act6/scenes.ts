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
  "s51_compression_and_visualization":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A6S01","60 fps"),
  "s52_preprocessing_and_vc_dimension":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A6S02","60 fps"),
  "s53_denoising_signal_vs_noise":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A6S03","60 fps"),
  "s54_eigenfaces_setup":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A6S04","60 fps"),
  "s55_eigenfaces_retrieval":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A6S05","60 fps"),
  "s56_pca_assumptions_vs_em":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A6S06","60 fps"),
  "s57_unsupervised_duality_plate":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A6S07","60 fps"),
  "s58_missing_data_and_practical_checklist":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A6S08","60 fps"),
  "s59_from_em_to_modern_generative_ai":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A6S09","60 fps"),
  "s60_unsupervised_finale_bridge":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A6S10","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
