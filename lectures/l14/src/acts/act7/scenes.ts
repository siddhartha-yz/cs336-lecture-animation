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
  "a_task_to_do":(g,b)=>placeholder(g,b,"L14 \u00b7 A7S01","60 fps"),
  "who_answers":(g,b)=>placeholder(g,b,"L14 \u00b7 A7S02","60 fps"),
  "thoughts_sources":(g,b)=>placeholder(g,b,"L14 \u00b7 A7S03","60 fps"),
  "teacher_question":(g,b)=>placeholder(g,b,"L14 \u00b7 A7S04","Question ?"),
  "student_decides":(g,b)=>placeholder(g,b,"L14 \u00b7 A7S05","60 fps"),
  "questions_not_answers":(g,b)=>placeholder(g,b,"L14 \u00b7 A7S06","60 fps"),
  "repo_tasks":(g,b)=>placeholder(g,b,"L14 \u00b7 A7S07","60 fps"),
  "old_dependencies":(g,b)=>placeholder(g,b,"L14 \u00b7 A7S08","60 fps"),
  "without_execution":(g,b)=>placeholder(g,b,"L14 \u00b7 A7S09","60 fps"),
  "two_stage_trajectories":(g,b)=>placeholder(g,b,"L14 \u00b7 A7S10","60 fps"),
  "twelve_million":(g,b)=>placeholder(g,b,"L14 \u00b7 A7S11","60 fps"),
  "closing_end":(g,b)=>placeholder(g,b,"L14 \u00b7 A7S12","60 fps"),
};
export const paintAct7 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
