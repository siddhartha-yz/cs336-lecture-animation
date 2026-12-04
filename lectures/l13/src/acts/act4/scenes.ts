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
  "bert_reads_books":(g,b)=>placeholder(g,b,"L13 \u00b7 A4S01","60 fps"),
  "book_sequence":(g,b)=>placeholder(g,b,"L13 \u00b7 A4S02","60 fps"),
  "reddit_points":(g,b)=>placeholder(g,b,"L13 \u00b7 A4S03","60 fps"),
  "openwebtext_trace":(g,b)=>placeholder(g,b,"L13 \u00b7 A4S04","60 fps"),
  "ccnet_languages":(g,b)=>placeholder(g,b,"L13 \u00b7 A4S05","60 fps"),
  "wiki_as_reference":(g,b)=>placeholder(g,b,"L13 \u00b7 A4S06","60 fps"),
  "rule_instead":(g,b)=>placeholder(g,b,"L13 \u00b7 A4S07","Question ?"),
  "line_and_page":(g,b)=>placeholder(g,b,"L13 \u00b7 A4S08","60 fps"),
  "brace_cost":(g,b)=>placeholder(g,b,"L13 \u00b7 A4S09","60 fps"),
  "c4_yield":(g,b)=>placeholder(g,b,"L13 \u00b7 A4S10","60 fps"),
  "missing_links":(g,b)=>placeholder(g,b,"L13 \u00b7 A4S11","60 fps"),
  "gpt_three_mixture":(g,b)=>placeholder(g,b,"L13 \u00b7 A4S12","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
