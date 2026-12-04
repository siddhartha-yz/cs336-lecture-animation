import {Clock, Stage, ease, mix} from './geometry';
import {liveArrivals, staticBatch, iterationScheduler} from './scheduling';
import {raggedAttention, packedProjection} from './tensors';
import {internalFragmentation, externalFragmentation} from './fragmentation';
import {pagedBlocks, sharedPrefix} from './paging';
import {twoWriters, copyOnWrite} from './copy-on-write';
import {closing} from './closing';

const scenes:Record<string,(g:Stage,b:Clock)=>void>={
  arrivals_do_not_make_rectangles:liveArrivals,
  who_waits_for_whom:staticBatch,
  iteration_is_the_boundary:iterationScheduler,
  ragged_sequences_keep_boundaries:raggedAttention,
  seventeen_rows_one_projection:packedProjection,
  reserve_the_maximum:internalFragmentation,
  between_reservations:externalFragmentation,
  four_words_per_block:pagedBlocks,
  share_the_system_prefix:sharedPrefix,
  two_writers_one_partial_block:twoWriters,
  split_only_on_write:copyOnWrite,
  closing_end:closing,
};

export function paintAct7(g:Stage,b:Clock) {
  scenes[b.row.id](g,b);
  // The compositor borrows each outgoing last pose for 26 frames. Clear independent
  // lettering first. The question, its physical blocks and the closing freeze stay legible.
  const keep=b.row.kind==='question' || b.row.id==='closing_end';
  const exit=keep?1:ease((b.remaining-1)/22);
  const enter=b.row.id==='split_only_on_write'?ease((b.frame-15)/24):ease(b.frame/22);
  for(const mark of g.items){
    if(mark.kind==='text')mark.a*=enter*exit;
    else mark.a*=mix(.24,1,exit);
  }
}
