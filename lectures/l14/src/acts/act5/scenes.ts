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
  "many_sources":(g,b)=>placeholder(g,b,"L14 \u00b7 A5S01","60 fps"),
  "weight_not_size":(g,b)=>placeholder(g,b,"L14 \u00b7 A5S02","60 fps"),
  "equal_sources":(g,b)=>placeholder(g,b,"L14 \u00b7 A5S03","60 fps"),
  "by_inventory":(g,b)=>placeholder(g,b,"L14 \u00b7 A5S04","60 fps"),
  "incomparable_text":(g,b)=>placeholder(g,b,"L14 \u00b7 A5S05","60 fps"),
  "finite_shelves":(g,b)=>placeholder(g,b,"L14 \u00b7 A5S06","60 fps"),
  "half_each":(g,b)=>placeholder(g,b,"L14 \u00b7 A5S07","Question ?"),
  "fifty_passes":(g,b)=>placeholder(g,b,"L14 \u00b7 A5S08","60 fps"),
  "implicit_epochs":(g,b)=>placeholder(g,b,"L14 \u00b7 A5S09","60 fps"),
  "inside_the_batch":(g,b)=>placeholder(g,b,"L14 \u00b7 A5S10","60 fps"),
  "flattening_weights":(g,b)=>placeholder(g,b,"L14 \u00b7 A5S11","60 fps"),
  "cap_and_redistribute":(g,b)=>placeholder(g,b,"L14 \u00b7 A5S12","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
