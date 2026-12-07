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
  "s31":(g,b)=>placeholder(g,b,"CS229-L17 \u00b7 A4S01","60 fps"),
  "s32":(g,b)=>placeholder(g,b,"CS229-L17 \u00b7 A4S02","60 fps"),
  "s33":(g,b)=>placeholder(g,b,"CS229-L17 \u00b7 A4S03","60 fps"),
  "s34":(g,b)=>placeholder(g,b,"CS229-L17 \u00b7 A4S04","60 fps"),
  "s35":(g,b)=>placeholder(g,b,"CS229-L17 \u00b7 A4S05","60 fps"),
  "s36":(g,b)=>placeholder(g,b,"CS229-L17 \u00b7 A4S06","60 fps"),
  "s37":(g,b)=>placeholder(g,b,"CS229-L17 \u00b7 A4S07","Question ?"),
  "s38":(g,b)=>placeholder(g,b,"CS229-L17 \u00b7 A4S08","60 fps"),
  "s39":(g,b)=>placeholder(g,b,"CS229-L17 \u00b7 A4S09","60 fps"),
  "s40":(g,b)=>placeholder(g,b,"CS229-L17 \u00b7 A4S10","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
