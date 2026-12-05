import {type Painter} from './drawing';
import {changeTraining, freezeFirst, markup, querySlots} from './qwen';
import {paperProof, question, resolution, viewer} from './images';
import {filmstrip, flattening, rotary} from './video';
import {lineage} from './lineage';

const shots: Record<string, Painter> = {
  qwen_fixes_the_sequence_length: querySlots,
  tags_that_survived_the_html: markup,
  freeze_language_first: freezeFirst,
  change_data_and_trainable_parts: changeTraining,
  point_to_the_superhero: viewer,
  small_equation_large_picture: resolution,
  count_the_slots_at_the_boundary: question,
  sixty_four_plus_two: paperProof,
  two_frames_per_second: filmstrip,
  distance_is_not_just_order: flattening,
  three_coordinates_one_position: rotary,
  which_backbone_is_pretrained: lineage,
};

export const paintAct5: Painter = (stage, clock) => shots[clock.row.id](stage, clock);
