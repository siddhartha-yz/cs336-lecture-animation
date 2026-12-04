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
  "parallelism_wants_a_big_batch":(g,b)=>placeholder(g,b,"L09 \u00b7 A5S01","60 fps"),
  "noise_then_local_direction":(g,b)=>placeholder(g,b,"L09 \u00b7 A5S02","60 fps"),
  "batch_knee_question":(g,b)=>placeholder(g,b,"L09 \u00b7 A5S03","Question ?"),
  "measure_first_hitting_time":(g,b)=>placeholder(g,b,"L09 \u00b7 A5S04","60 fps"),
  "balance_the_hyperbola":(g,b)=>placeholder(g,b,"L09 \u00b7 A5S05","60 fps"),
  "lower_loss_larger_batch":(g,b)=>placeholder(g,b,"L09 \u00b7 A5S06","60 fps"),
  "track_the_learning_rate":(g,b)=>placeholder(g,b,"L09 \u00b7 A5S07","60 fps"),
  "align_the_minima":(g,b)=>placeholder(g,b,"L09 \u00b7 A5S08","60 fps"),
  "ranking_reverses_downstream":(g,b)=>placeholder(g,b,"L09 \u00b7 A5S09","60 fps"),
  "whose_problem_is_transfer":(g,b)=>placeholder(g,b,"L09 \u00b7 A5S10","60 fps"),
  "variance_and_the_proxy":(g,b)=>placeholder(g,b,"L09 \u00b7 A5S11","60 fps"),
  "train_or_test_loss":(g,b)=>placeholder(g,b,"L09 \u00b7 A5S12","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
