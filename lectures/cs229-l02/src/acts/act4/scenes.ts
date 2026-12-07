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
  "l02_31_hundred_million_bottleneck":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A4S01","60 fps"),
  "l02_32_sgd_single_example_loop":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A4S02","60 fps"),
  "l02_33_bgd_vs_sgd_contour_race":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A4S03","60 fps"),
  "l02_34_sgd_oscillation_question":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A4S04","Question ?"),
  "l02_35_individual_gradients_nonzero_reveal":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A4S05","60 fps"),
  "l02_36_near_minimum_good_enough":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A4S06","60 fps"),
  "l02_37_decaying_learning_rate":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A4S07","60 fps"),
  "l02_38_minibatch_and_switching_qa":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A4S08","60 fps"),
  "l02_39_monitoring_convergence":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A4S09","60 fps"),
  "l02_40_when_bgd_when_sgd":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A4S10","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
