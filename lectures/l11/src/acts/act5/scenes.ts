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
  "the_speedrun_advantage":(g,b)=>placeholder(g,b,"L11 \u00b7 A5S01","60 fps"),
  "tune_the_baseline":(g,b)=>placeholder(g,b,"L11 \u00b7 A5S02","60 fps"),
  "decay_is_not_interchangeable":(g,b)=>placeholder(g,b,"L11 \u00b7 A5S03","60 fps"),
  "follow_compute_up":(g,b)=>placeholder(g,b,"L11 \u00b7 A5S04","60 fps"),
  "another_axis_of_scale":(g,b)=>placeholder(g,b,"L11 \u00b7 A5S05","60 fps"),
  "ratio_check_did_not_reverse":(g,b)=>placeholder(g,b,"L11 \u00b7 A5S06","60 fps"),
  "marin_publishes_the_miss":(g,b)=>placeholder(g,b,"L11 \u00b7 A5S07","60 fps"),
  "momentum_is_a_matrix":(g,b)=>placeholder(g,b,"L11 \u00b7 A5S08","60 fps"),
  "which_directions_to_normalize":(g,b)=>placeholder(g,b,"L11 \u00b7 A5S09","Question ?"),
  "flatten_the_spectrum":(g,b)=>placeholder(g,b,"L11 \u00b7 A5S10","60 fps"),
  "kimi_trains_with_muon":(g,b)=>placeholder(g,b,"L11 \u00b7 A5S11","60 fps"),
  "feasibility_is_not_a_race":(g,b)=>placeholder(g,b,"L11 \u00b7 A5S12","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
