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
  "pile_volunteers":(g,b)=>placeholder(g,b,"L13 \u00b7 A5S01","60 fps"),
  "what_is_available":(g,b)=>placeholder(g,b,"L13 \u00b7 A5S02","60 fps"),
  "books_split":(g,b)=>placeholder(g,b,"L13 \u00b7 A5S03","60 fps"),
  "questions_on_the_web":(g,b)=>placeholder(g,b,"L13 \u00b7 A5S04","60 fps"),
  "massiveweb_rules":(g,b)=>placeholder(g,b,"L13 \u00b7 A5S05","60 fps"),
  "text_on_disk":(g,b)=>placeholder(g,b,"L13 \u00b7 A5S06","60 fps"),
  "which_wikipedia":(g,b)=>placeholder(g,b,"L13 \u00b7 A5S07","Question ?"),
  "cited_pages":(g,b)=>placeholder(g,b,"L13 \u00b7 A5S08","60 fps"),
  "recipe_travels":(g,b)=>placeholder(g,b,"L13 \u00b7 A5S09","60 fps"),
  "web_alone":(g,b)=>placeholder(g,b,"L13 \u00b7 A5S10","60 fps"),
  "fineweb_passes":(g,b)=>placeholder(g,b,"L13 \u00b7 A5S11","60 fps"),
  "dolma_mixed_sources":(g,b)=>placeholder(g,b,"L13 \u00b7 A5S12","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
