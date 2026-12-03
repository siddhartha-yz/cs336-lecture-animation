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
  "from_text_to_action":(g,b)=>placeholder(g,b,"L12 \u00b7 A5S01","60 fps"),
  "repository_and_issue":(g,b)=>placeholder(g,b,"L12 \u00b7 A5S02","60 fps"),
  "repair_without_regression":(g,b)=>placeholder(g,b,"L12 \u00b7 A5S03","60 fps"),
  "verified_time_series":(g,b)=>placeholder(g,b,"L12 \u00b7 A5S04","60 fps"),
  "terminal_environment":(g,b)=>placeholder(g,b,"L12 \u00b7 A5S05","60 fps"),
  "same_model_question":(g,b)=>placeholder(g,b,"L12 \u00b7 A5S06","Question ?"),
  "scaffold_changes_result":(g,b)=>placeholder(g,b,"L12 \u00b7 A5S07","60 fps"),
  "cybench_evidence":(g,b)=>placeholder(g,b,"L12 \u00b7 A5S08","60 fps"),
  "solved_benchmark":(g,b)=>placeholder(g,b,"L12 \u00b7 A5S09","60 fps"),
  "kaggle_submission":(g,b)=>placeholder(g,b,"L12 \u00b7 A5S10","60 fps"),
  "plan_and_delegate":(g,b)=>placeholder(g,b,"L12 \u00b7 A5S11","60 fps"),
  "memory_and_system":(g,b)=>placeholder(g,b,"L12 \u00b7 A5S12","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
