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
  "nine_sectors":(g,b)=>placeholder(g,b,"L12 \u00b7 A7S01","60 fps"),
  "clinical_tasks":(g,b)=>placeholder(g,b,"L12 \u00b7 A7S02","60 fps"),
  "privacy_and_patterns":(g,b)=>placeholder(g,b,"L12 \u00b7 A7S03","60 fps"),
  "where_split_went":(g,b)=>placeholder(g,b,"L12 \u00b7 A7S04","60 fps"),
  "order_question":(g,b)=>placeholder(g,b,"L12 \u00b7 A7S05","Question ?"),
  "original_order_and_disclosure":(g,b)=>placeholder(g,b,"L12 \u00b7 A7S06","60 fps"),
  "fresh_after_cutoff":(g,b)=>placeholder(g,b,"L12 \u00b7 A7S07","60 fps"),
  "private_writing":(g,b)=>placeholder(g,b,"L12 \u00b7 A7S08","60 fps"),
  "unanswerable_items":(g,b)=>placeholder(g,b,"L12 \u00b7 A7S09","60 fps"),
  "empty_agent_output":(g,b)=>placeholder(g,b,"L12 \u00b7 A7S10","60 fps"),
  "purpose_and_method":(g,b)=>placeholder(g,b,"L12 \u00b7 A7S11","60 fps"),
  "closing_end":(g,b)=>placeholder(g,b,"L12 \u00b7 A7S12","60 fps"),
};
export const paintAct7 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
