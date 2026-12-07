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
  "s21":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A3S01","60 fps"),
  "s22":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A3S02","60 fps"),
  "s23":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A3S03","60 fps"),
  "s24":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A3S04","60 fps"),
  "s25":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A3S05","Question ?"),
  "s26":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A3S06","60 fps"),
  "s27":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A3S07","60 fps"),
  "s28":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A3S08","60 fps"),
  "s29":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A3S09","60 fps"),
  "s30":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A3S10","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
