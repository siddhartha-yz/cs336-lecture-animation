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
  "two_addresses":(g,b)=>placeholder(g,b,"L14 \u00b7 A3S01","60 fps"),
  "shared_passage":(g,b)=>placeholder(g,b,"L14 \u00b7 A3S02","60 fps"),
  "sixty_one_thousand":(g,b)=>placeholder(g,b,"L14 \u00b7 A3S03","60 fps"),
  "reuse_and_leakage":(g,b)=>placeholder(g,b,"L14 \u00b7 A3S04","60 fps"),
  "unit_match_action":(g,b)=>placeholder(g,b,"L14 \u00b7 A3S05","60 fps"),
  "small_fingerprint":(g,b)=>placeholder(g,b,"L14 \u00b7 A3S06","60 fps"),
  "hello_groups":(g,b)=>placeholder(g,b,"L14 \u00b7 A3S07","60 fps"),
  "seen_before":(g,b)=>placeholder(g,b,"L14 \u00b7 A3S08","Question ?"),
  "bloom_asymmetry":(g,b)=>placeholder(g,b,"L14 \u00b7 A3S09","60 fps"),
  "bloom_rate":(g,b)=>placeholder(g,b,"L14 \u00b7 A3S10","60 fps"),
  "bloom_optimum":(g,b)=>placeholder(g,b,"L14 \u00b7 A3S11","60 fps"),
  "missing_sentences":(g,b)=>placeholder(g,b,"L14 \u00b7 A3S12","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
