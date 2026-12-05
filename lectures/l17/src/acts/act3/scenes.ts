import type {Clock, Stage} from '../../stage';
import {negatives, webli, hardware} from './pairing';
import {missing, ring, batches} from './distributed';
import {conversation, teacher, instructions} from './instruction';
import {projection, alignment} from './alignment';
import {minivan} from './minivan';

const painters: Record<string,(g:Stage,b:Clock)=>void> = {
  do_we_need_hard_negatives: negatives,
  words_inside_the_image: webli,
  count_the_hardware_carefully: hardware,
  who_brings_the_missing_text: missing,
  pass_the_text_block: ring,
  what_batch_size_still_changes: batches,
  a_match_is_not_a_reply: conversation,
  a_teacher_that_cannot_see: teacher,
  make_visual_instruction_data: instructions,
  project_the_grid: projection,
  what_moves_during_alignment: alignment,
  ironing_on_a_minivan: minivan,
};

export function paintAct3(g:Stage,b:Clock) {
  painters[b.row.id](g,b);
}

