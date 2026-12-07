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
  "s11":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A2S01","60 fps"),
  "s12":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A2S02","60 fps"),
  "s13":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A2S03","60 fps"),
  "s14":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A2S04","Question ?"),
  "s15":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A2S05","60 fps"),
  "s16":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A2S06","60 fps"),
  "s17":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A2S07","60 fps"),
  "s18":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A2S08","60 fps"),
  "s19":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A2S09","60 fps"),
  "s20":(g,b)=>placeholder(g,b,"CS229-L14 \u00b7 A2S10","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
