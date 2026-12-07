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
  "l04_01_lecture_roadmap":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A1S01","60 fps"),
  "l04_02_sigmoid_to_step":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A1S02","60 fps"),
  "l04_03_perceptron_update_rule":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A1S03","60 fps"),
  "l04_04_three_error_cases":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A1S04","60 fps"),
  "l04_05_hyperplane_and_normal":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A1S05","60 fps"),
  "l04_06_vector_addition_rotation":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A1S06","60 fps"),
  "l04_07_perceptron_nonseparable_question":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A1S07","Question ?"),
  "l04_08_minsky_xor_and_annealing":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A1S08","60 fps"),
  "l04_09_why_not_in_practice":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A1S09","60 fps"),
  "l04_10_mystery_of_shared_updates":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A1S10","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
