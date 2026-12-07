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
  "s41_sacred_test_set_and_splits":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A5S01","60 fps"),
  "s42_data_allocation_tension":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A5S02","60 fps"),
  "s43_holdout_cross_validation_algo":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A5S03","60 fps"),
  "s44_kfold_cross_validation":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A5S04","60 fps"),
  "s45_leave_one_out_cv":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A5S05","60 fps"),
  "s46_why_not_pick_on_train_question":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A5S06","Question ?"),
  "s47_compute_bottleneck_and_hyperband":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A5S07","60 fps"),
  "s48_successive_halving_tournament":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A5S08","60 fps"),
  "s49_continuing_runs_and_compute_budget":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A5S09","60 fps"),
  "s50_data_vs_compute_efficiency_map":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A5S10","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
