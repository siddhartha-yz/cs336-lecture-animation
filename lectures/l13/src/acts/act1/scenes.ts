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
  "recipe_missing":(g,b)=>placeholder(g,b,"L13 \u00b7 A1S01","60 fps"),
  "curation_labor":(g,b)=>placeholder(g,b,"L13 \u00b7 A1S02","60 fps"),
  "three_diets":(g,b)=>placeholder(g,b,"L13 \u00b7 A1S03","60 fps"),
  "long_document":(g,b)=>placeholder(g,b,"L13 \u00b7 A1S04","60 fps"),
  "tasks_become_requests":(g,b)=>placeholder(g,b,"L13 \u00b7 A1S05","60 fps"),
  "who_wrote_the_turn":(g,b)=>placeholder(g,b,"L13 \u00b7 A1S06","60 fps"),
  "train_on_internet":(g,b)=>placeholder(g,b,"L13 \u00b7 A1S07","Question ?"),
  "snapshot_between":(g,b)=>placeholder(g,b,"L13 \u00b7 A1S08","60 fps"),
  "beyond_a_link":(g,b)=>placeholder(g,b,"L13 \u00b7 A1S09","60 fps"),
  "polite_requests":(g,b)=>placeholder(g,b,"L13 \u00b7 A1S10","60 fps"),
  "shrinking_access":(g,b)=>placeholder(g,b,"L13 \u00b7 A1S11","60 fps"),
  "free_to_find":(g,b)=>placeholder(g,b,"L13 \u00b7 A1S12","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
