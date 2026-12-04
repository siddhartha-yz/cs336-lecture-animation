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
  "copy_in_hand":(g,b)=>placeholder(g,b,"L13 \u00b7 A2S01","60 fps"),
  "facts_and_quicksort":(g,b)=>placeholder(g,b,"L13 \u00b7 A2S02","60 fps"),
  "fixed_not_filed":(g,b)=>placeholder(g,b,"L13 \u00b7 A2S03","60 fps"),
  "public_domain":(g,b)=>placeholder(g,b,"L13 \u00b7 A2S04","60 fps"),
  "permission_has_terms":(g,b)=>placeholder(g,b,"L13 \u00b7 A2S05","60 fps"),
  "four_factors":(g,b)=>placeholder(g,b,"L13 \u00b7 A2S06","60 fps"),
  "index_or_substitute":(g,b)=>placeholder(g,b,"L13 \u00b7 A2S07","Question ?"),
  "books_search":(g,b)=>placeholder(g,b,"L13 \u00b7 A2S08","60 fps"),
  "beyond_matching_strings":(g,b)=>placeholder(g,b,"L13 \u00b7 A2S09","60 fps"),
  "complaint_and_copy":(g,b)=>placeholder(g,b,"L13 \u00b7 A2S10","60 fps"),
  "training_and_library":(g,b)=>placeholder(g,b,"L13 \u00b7 A2S11","60 fps"),
  "license_clock":(g,b)=>placeholder(g,b,"L13 \u00b7 A2S12","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
