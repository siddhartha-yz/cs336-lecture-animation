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
  "shared_crawl":(g,b)=>placeholder(g,b,"L13 \u00b7 A3S01","60 fps"),
  "overlapping_months":(g,b)=>placeholder(g,b,"L13 \u00b7 A3S02","60 fps"),
  "frontier_queue":(g,b)=>placeholder(g,b,"L13 \u00b7 A3S03","60 fps"),
  "address_collisions":(g,b)=>placeholder(g,b,"L13 \u00b7 A3S04","60 fps"),
  "which_archive":(g,b)=>placeholder(g,b,"L13 \u00b7 A3S05","Question ?"),
  "warc_wet":(g,b)=>placeholder(g,b,"L13 \u00b7 A3S06","60 fps"),
  "encyclopedia_selection":(g,b)=>placeholder(g,b,"L13 \u00b7 A3S07","60 fps"),
  "snapshot_can_lag":(g,b)=>placeholder(g,b,"L13 \u00b7 A3S08","60 fps"),
  "repo_and_events":(g,b)=>placeholder(g,b,"L13 \u00b7 A3S09","60 fps"),
  "archive_of_events":(g,b)=>placeholder(g,b,"L13 \u00b7 A3S10","60 fps"),
  "paper_is_not_text":(g,b)=>placeholder(g,b,"L13 \u00b7 A3S11","60 fps"),
  "permissions_per_item":(g,b)=>placeholder(g,b,"L13 \u00b7 A3S12","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
