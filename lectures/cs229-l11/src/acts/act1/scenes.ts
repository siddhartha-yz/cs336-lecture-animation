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
  "s01_unsupervised_roadmap":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A1S01","60 fps"),
  "s02_photon_plate_recap":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A1S02","60 fps"),
  "s03_soft_vs_hard_clustering":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A1S03","60 fps"),
  "s04_intractable_marginal_likelihood":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A1S04","60 fps"),
  "s05_concave_log_chord":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A1S05","60 fps"),
  "s06_jensen_inequality_proof":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A1S06","60 fps"),
  "s07_em_landscape_sketch":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A1S07","60 fps"),
  "s08_tight_lower_bound_surrogate":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A1S08","60 fps"),
  "s09_alternating_em_climb":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A1S09","60 fps"),
  "s10_why_not_direct_sgd":(g,b)=>placeholder(g,b,"CS229-L11 \u00b7 A1S10","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
