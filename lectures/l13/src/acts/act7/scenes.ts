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
  "stack_inventory":(g,b)=>placeholder(g,b,"L13 \u00b7 A7S01","60 fps"),
  "permissive_code":(g,b)=>placeholder(g,b,"L13 \u00b7 A7S02","60 fps"),
  "code_without_noise":(g,b)=>placeholder(g,b,"L13 \u00b7 A7S03","60 fps"),
  "shared_ir":(g,b)=>placeholder(g,b,"L13 \u00b7 A7S04","60 fps"),
  "how_much_context":(g,b)=>placeholder(g,b,"L13 \u00b7 A7S05","Question ?"),
  "linearize_review":(g,b)=>placeholder(g,b,"L13 \u00b7 A7S06","60 fps"),
  "common_pile_admission":(g,b)=>placeholder(g,b,"L13 \u00b7 A7S07","60 fps"),
  "eight_terabytes":(g,b)=>placeholder(g,b,"L13 \u00b7 A7S08","60 fps"),
  "license_laundering":(g,b)=>placeholder(g,b,"L13 \u00b7 A7S09","60 fps"),
  "synthetic_provenance":(g,b)=>placeholder(g,b,"L13 \u00b7 A7S10","60 fps"),
  "open_corpus_results":(g,b)=>placeholder(g,b,"L13 \u00b7 A7S11","60 fps"),
  "closing_end":(g,b)=>placeholder(g,b,"L13 \u00b7 A7S12","60 fps"),
};
export const paintAct7 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
