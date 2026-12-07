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
  "l05_31_plotting_posterior_setup":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A4S01","60 fps"),
  "l05_32_sweeping_left_mid_right":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A4S02","60 fps"),
  "l05_33_twin_bells_intersection_3d":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A4S03","60 fps"),
  "l05_34_posterior_shape_question":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A4S04","Question ?"),
  "l05_35_exact_sigmoid_proof_sketch":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A4S05","60 fps"),
  "l05_36_one_way_implication_logic":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A4S06","60 fps"),
  "l05_37_poisson_and_exp_family_funnel":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A4S07","60 fps"),
  "l05_38_efficiency_vs_robustness_tradeoff":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A4S08","60 fps"),
  "l05_39_small_data_vs_big_data_craft":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A4S09","60 fps"),
  "l05_40_computational_speed_bridge":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A4S10","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
