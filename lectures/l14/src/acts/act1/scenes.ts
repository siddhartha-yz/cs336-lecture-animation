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
  "page_before_words":(g,b)=>placeholder(g,b,"L14 \u00b7 A1S01","60 fps"),
  "keep_navigation":(g,b)=>placeholder(g,b,"L14 \u00b7 A1S02","60 fps"),
  "nested_table":(g,b)=>placeholder(g,b,"L14 \u00b7 A1S03","Question ?"),
  "lossy_order":(g,b)=>placeholder(g,b,"L14 \u00b7 A1S04","60 fps"),
  "parser_choice":(g,b)=>placeholder(g,b,"L14 \u00b7 A1S05","60 fps"),
  "truncated_pdf":(g,b)=>placeholder(g,b,"L14 \u00b7 A1S06","60 fps"),
  "pdf_layout":(g,b)=>placeholder(g,b,"L14 \u00b7 A1S07","60 fps"),
  "target_and_raw":(g,b)=>placeholder(g,b,"L14 \u00b7 A1S08","60 fps"),
  "kenlm_counts":(g,b)=>placeholder(g,b,"L14 \u00b7 A1S09","60 fps"),
  "classifier_projection":(g,b)=>placeholder(g,b,"L14 \u00b7 A1S10","60 fps"),
  "density_ratio":(g,b)=>placeholder(g,b,"L14 \u00b7 A1S11","60 fps"),
  "budget_at_filter":(g,b)=>placeholder(g,b,"L14 \u00b7 A1S12","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
