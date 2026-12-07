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
  "s51":(g,b)=>placeholder(g,b,"CS229-L10 \u00b7 A6S01","60 fps"),
  "s52":(g,b)=>placeholder(g,b,"CS229-L10 \u00b7 A6S02","60 fps"),
  "s53":(g,b)=>placeholder(g,b,"CS229-L10 \u00b7 A6S03","60 fps"),
  "s54":(g,b)=>placeholder(g,b,"CS229-L10 \u00b7 A6S04","60 fps"),
  "s55":(g,b)=>placeholder(g,b,"CS229-L10 \u00b7 A6S05","60 fps"),
  "s56":(g,b)=>placeholder(g,b,"CS229-L10 \u00b7 A6S06","60 fps"),
  "s57":(g,b)=>placeholder(g,b,"CS229-L10 \u00b7 A6S07","60 fps"),
  "s58":(g,b)=>placeholder(g,b,"CS229-L10 \u00b7 A6S08","60 fps"),
  "s59":(g,b)=>placeholder(g,b,"CS229-L10 \u00b7 A6S09","60 fps"),
  "s60":(g,b)=>placeholder(g,b,"CS229-L10 \u00b7 A6S10","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
