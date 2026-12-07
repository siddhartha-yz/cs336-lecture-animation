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
  "ai_new_electricity":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A1S01","60 fps"),
  "why_now_and_math_scope":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A1S02","60 fps"),
  "three_math_pillars":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A1S03","60 fps"),
  "meaningful_superpowers":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A1S04","60 fps"),
  "arthur_samuel_checkers":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A1S05","60 fps"),
  "narrow_tasks_to_go":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A1S06","60 fps"),
  "tom_mitchell_etp":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A1S07","60 fps"),
  "checkers_through_etp":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A1S08","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
