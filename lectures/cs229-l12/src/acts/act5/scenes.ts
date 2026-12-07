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
  "s41":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A5S01","60 fps"),
  "s42":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A5S02","60 fps"),
  "s43":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A5S03","60 fps"),
  "s44":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A5S04","60 fps"),
  "s45":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A5S05","60 fps"),
  "s46":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A5S06","60 fps"),
  "s47":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A5S07","60 fps"),
  "s48":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A5S08","60 fps"),
  "s49":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A5S09","60 fps"),
  "s50":(g,b)=>placeholder(g,b,"CS229-L12 \u00b7 A5S10","Question ?"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
