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
  "s11_astronomical_sequence_space":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A2S01","60 fps"),
  "s12_chain_rule_question":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A2S02","Question ?"),
  "s13_chain_rule_decomposition":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A2S03","60 fps"),
  "s14_token_embeddings_row_vectors":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A2S04","60 fps"),
  "s15_embedding_lookup_and_bos":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A2S05","60 fps"),
  "s16_transformer_black_box_interface":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A2S06","60 fps"),
  "s17_causal_indexing_convention":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A2S07","60 fps"),
  "s18_logits_to_softmax_simplex":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A2S08","60 fps"),
  "s19_reading_entry_probabilities":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A2S09","60 fps"),
  "s20_two_faces_likelihood_vs_generation":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A2S10","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
