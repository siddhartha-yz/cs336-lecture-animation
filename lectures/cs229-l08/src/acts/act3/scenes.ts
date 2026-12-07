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
  "housing_kink_motivation":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A3S01","60 fps"),
  "relu_and_bio_inspiration":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A3S02","60 fps"),
  "high_dim_single_neuron":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A3S03","60 fps"),
  "stacking_housing_hidden_units":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A3S04","60 fps"),
  "fully_connected_two_layer":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A3S05","60 fps"),
  "vectorization_and_blas":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A3S06","60 fps"),
  "why_not_identity_question":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A3S07","Question ?"),
  "identity_collapse_proof":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A3S08","60 fps"),
  "modern_activation_zoo":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A3S09","60 fps"),
  "gated_activations_and_dims":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A3S10","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
