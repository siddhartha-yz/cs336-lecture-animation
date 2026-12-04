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
  "exam_sets_subject":(g,b)=>placeholder(g,b,"L12 \u00b7 A3S01","60 fps"),
  "mmlu_few_shot":(g,b)=>placeholder(g,b,"L12 \u00b7 A3S02","60 fps"),
  "mmlu_ceiling":(g,b)=>placeholder(g,b,"L12 \u00b7 A3S03","60 fps"),
  "pro_changes_test":(g,b)=>placeholder(g,b,"L12 \u00b7 A3S04","60 fps"),
  "moving_exam_target":(g,b)=>placeholder(g,b,"L12 \u00b7 A3S05","60 fps"),
  "google_proof_question":(g,b)=>placeholder(g,b,"L12 \u00b7 A3S06","Question ?"),
  "diamond_review":(g,b)=>placeholder(g,b,"L12 \u00b7 A3S07","60 fps"),
  "gpqa_baselines":(g,b)=>placeholder(g,b,"L12 \u00b7 A3S08","60 fps"),
  "question_in_training":(g,b)=>placeholder(g,b,"L12 \u00b7 A3S09","60 fps"),
  "last_exam_incentives":(g,b)=>placeholder(g,b,"L12 \u00b7 A3S10","60 fps"),
  "private_exam_snapshot":(g,b)=>placeholder(g,b,"L12 \u00b7 A3S11","60 fps"),
  "grade_a_letter":(g,b)=>placeholder(g,b,"L12 \u00b7 A3S12","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
