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
  "unlabeled_data_kmeans":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A4S01","60 fps"),
  "google_news_clustering":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A4S02","60 fps"),
  "genes_and_clusters":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A4S03","60 fps"),
  "social_market_galaxies":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A4S04","60 fps"),
  "not_just_clustering":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A4S05","60 fps"),
  "cocktail_party_setup":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A4S06","60 fps"),
  "ica_unmixing_matrix":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A4S07","60 fps"),
  "unlabeled_text_and_value":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A4S08","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
