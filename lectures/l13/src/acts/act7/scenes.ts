import type {Scene} from './drawing';
import {inventory, permissive, engineering, compiler} from './stack';
import {context, linearize} from './review';
import {admission, collection, laundering} from './pile';
import {synthetic, results, closing} from './outlook';

const scenes: Record<string, Scene> = {
  stack_inventory: inventory,
  permissive_code: permissive,
  code_without_noise: engineering,
  shared_ir: compiler,
  how_much_context: context,
  linearize_review: linearize,
  common_pile_admission: admission,
  eight_terabytes: collection,
  license_laundering: laundering,
  synthetic_provenance: synthetic,
  open_corpus_results: results,
  closing_end: closing,
};

export const paintAct7: Scene = (g,b) => scenes[b.row.id](g,b);
