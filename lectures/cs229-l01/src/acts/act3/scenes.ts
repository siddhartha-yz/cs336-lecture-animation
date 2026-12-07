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
  "same_algo_different_fate":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A3S01","60 fps"),
  "practitioner_decision_tree":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A3S02","60 fps"),
  "delete_syntax_errors_analogy":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A3S03","60 fps"),
  "profiler_not_assembly":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A3S04","60 fps"),
  "train_loss_vs_test_error":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A3S05","60 fps"),
  "ml_yearning_systematic_craft":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A3S06","60 fps"),
  "deep_learning_in_toolkit":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A3S07","60 fps"),
  "beyond_labels_transition":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A3S08","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
