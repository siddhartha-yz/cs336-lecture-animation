import type {Painter} from './drawing';
import {encoder, projection, readers, position} from './vision';
import {textTower, classifier, falseNegative, noise} from './alignment';
import {efficiency, batchLimit, devices, sigmoid} from './objectives';

const paintings:Record<string, Painter>={
  open_the_image_encoder: encoder,
  turn_a_patch_into_a_position: projection,
  pooling_needs_a_reader: readers,
  where_does_a_patch_live: position,
  let_the_last_word_read: textTower,
  build_a_classifier_with_words: classifier,
  when_a_negative_also_fits: falseNegative,
  noise_on_both_sides: noise,
  why_not_predict_the_caption: efficiency,
  one_pair_is_not_a_contest: batchLimit,
  a_denominator_across_devices: devices,
  a_yes_or_no_in_each_cell: sigmoid,
};

export const paintAct2:Painter=(g,b)=>paintings[b.row.id](g,b);
