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
  "deep_learning_roadmap":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A1S01","60 fps"),
  "linear_vs_nonlinear_params":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A1S02","60 fps"),
  "feature_substitution_trap":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A1S03","60 fps"),
  "dataset_index_conventions":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A1S04","60 fps"),
  "nonlinear_mse_and_gaussian":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A1S05","60 fps"),
  "binary_logits_to_probs":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A1S06","60 fps"),
  "multiclass_logits_softmax":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A1S07","60 fps"),
  "cross_entropy_nll_plate":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A1S08","60 fps"),
  "why_called_cross_entropy":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A1S09","60 fps"),
  "average_loss_nonconvex_bridge":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A1S10","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
