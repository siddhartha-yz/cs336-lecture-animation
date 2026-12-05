import type {Clock, Stage} from '../../stage';
import {closing} from './closing';
import {finePrint, granularity} from './detail';
import type {Painter} from './drawing';
import {birds, fork} from './generation';
import {reconstruction, voronoi} from './quantization';
import {mixture, vocabulary} from './scale';
import {controls, drift, entropy} from './stability';

const paintings: Record<string, Painter> = {
  change_what_can_come_out: fork,
  birds_between_the_words: birds,
  nearest_entry_in_the_codebook: voronoi,
  learn_by_reconstructing: reconstruction,
  how_many_codes_per_picture: vocabulary,
  ordinary_training_unusual_mixture: mixture,
  does_one_alphabet_mean_one_problem: entropy,
  when_the_norms_start_to_grow: drift,
  two_places_to_control_scale: controls,
  what_the_decoder_cannot_restore: finePrint,
  different_jobs_need_different_details: granularity,
  closing_end: closing,
};

export function paintAct7(g: Stage, b: Clock) {
  paintings[b.row.id](g,b);
}
