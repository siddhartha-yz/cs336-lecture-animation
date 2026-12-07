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
  "s01":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A1S01","60 fps"),
  "s02":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A1S02","60 fps"),
  "s03":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A1S03","60 fps"),
  "s04":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A1S04","60 fps"),
  "s05":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A1S05","60 fps"),
  "s06":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A1S06","60 fps"),
  "s07":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A1S07","60 fps"),
  "s08":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A1S08","60 fps"),
  "s09":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A1S09","60 fps"),
  "s10":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A1S10","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
