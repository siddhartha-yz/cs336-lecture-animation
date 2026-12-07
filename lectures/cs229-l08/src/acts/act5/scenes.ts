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
  "exploding_activations_problem":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A5S01","60 fps"),
  "layernorm_standardize_step":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A5S02","60 fps"),
  "layernorm_learnable_affine":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A5S03","60 fps"),
  "rmsnorm_modern_llms":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A5S04","60 fps"),
  "batchnorm_groupnorm_contrast":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A5S05","60 fps"),
  "scale_invariance_forward_and_grad":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A5S06","60 fps"),
  "conv1d_sliding_filter":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A5S07","60 fps"),
  "conv_vs_dense_params_question":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A5S08","Question ?"),
  "toeplitz_matrix_sharing":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A5S09","60 fps"),
  "multichannel_conv1d_and_conv2d":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A5S10","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
