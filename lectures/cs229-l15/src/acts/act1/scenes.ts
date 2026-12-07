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
  "s01_autoregressive_llm_era":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A1S01","60 fps"),
  "s02_text_to_numbers_challenge":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A1S02","60 fps"),
  "s03_character_vs_word_tradeoff":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A1S03","60 fps"),
  "s04_compositional_generalization":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A1S04","60 fps"),
  "s05_llmification_and_glioblastoma":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A1S05","60 fps"),
  "s06_vocabulary_and_token_ids":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A1S06","60 fps"),
  "s07_vocabulary_scale_and_pricing":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A1S07","60 fps"),
  "s08_bpe_greedy_merges":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A1S08","60 fps"),
  "s09_tokenization_formal_plate":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A1S09","60 fps"),
  "s10_from_tokens_to_probability":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A1S10","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
