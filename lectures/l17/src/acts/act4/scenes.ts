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
  "one_picture_is_not_a_video":(g,b)=>placeholder(g,b,"L17 \u00b7 A4S01","60 fps"),
  "upgrade_the_parts":(g,b)=>placeholder(g,b,"L17 \u00b7 A4S02","60 fps"),
  "what_happens_to_the_hook":(g,b)=>placeholder(g,b,"L17 \u00b7 A4S03","Question ?"),
  "read_the_page_in_pieces":(g,b)=>placeholder(g,b,"L17 \u00b7 A4S04","60 fps"),
  "whole_page_and_local_detail":(g,b)=>placeholder(g,b,"L17 \u00b7 A4S05","60 fps"),
  "different_budgets_for_images":(g,b)=>placeholder(g,b,"L17 \u00b7 A4S06","60 fps"),
  "thirty_two_sampled_frames":(g,b)=>placeholder(g,b,"L17 \u00b7 A4S07","60 fps"),
  "teach_the_tasks_you_want":(g,b)=>placeholder(g,b,"L17 \u00b7 A4S08","60 fps"),
  "knowledge_before_instructions":(g,b)=>placeholder(g,b,"L17 \u00b7 A4S09","60 fps"),
  "one_chart_becomes_two_images":(g,b)=>placeholder(g,b,"L17 \u00b7 A4S10","60 fps"),
  "screenshots_as_a_sequence":(g,b)=>placeholder(g,b,"L17 \u00b7 A4S11","60 fps"),
  "follow_the_circled_player":(g,b)=>placeholder(g,b,"L17 \u00b7 A4S12","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
