import type {Shot} from '../../timeline';
import {Clock, Stage, ease} from './geometry';
import {inputs, grid, slice, sections} from './experiments';
import {batch, rates, signs} from './laws';
import {transfer, corpus} from './transfer';
import {joint, fork, regime} from './decisions';

const painters:Record<string,(g:Stage,b:Clock)=>void> = {
  choose_the_inputs:inputs,
  grid_is_made_of_runs:grid,
  slice_one_billion:slice,
  two_cross_sections:sections,
  batch_follows_the_tokens:batch,
  two_signs_for_the_rate:rates,
  do_not_promote_a_sign:signs,
  check_transfer_to_experts:transfer,
  change_the_corpus:corpus,
  walk_the_joint_path:joint,
  use_the_law_or_search:fork,
  check_your_regime:regime,
};

export function paintAct4(g:Stage,b:Clock,row:Shot) {
  painters[row.id](g,b);
  // The compositor borrows the final speaking pose at the next join. Typeset
  // annotations retire before that dissolve. The question holds every mark.
  if(row.kind==='question'||b.remaining>20)return;
  const ink=ease((b.remaining-1)/19);
  for(const mark of g.items)if(mark.kind==='text')mark.a*=ink;
}
