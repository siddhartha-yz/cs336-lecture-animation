import type {Shot} from '../../timeline';
import {Clock, Stage, ease, type Painter} from './marks';
import {switchboard, offsets, newsroom} from './mixture';
import {terraces, rankings} from './scales';
import {tokens, discount} from './repetition';
import {lockedCorpus, ensembles} from './compute';
import {filtering} from './filter';
import {inspectAxes, revealAxis} from './coordinates';

const painters: Record<string,Painter> = {
  which_data_to_buy: switchboard,
  offset_of_a_mixture: offsets,
  news_and_wikipedia: newsroom,
  scale_the_mixture_minimum: terraces,
  small_scale_ranking: rankings,
  unique_and_seen_tokens: tokens,
  four_passes_then_discount: discount,
  unlimited_compute_fixed_text: lockedCorpus,
  ensemble_changes_the_offset: ensembles,
  filter_moves_with_budget: filtering,
  linear_looking_axes: inspectAxes,
  doubling_ticks_taylor_window: revealAxis,
};
export function paintAct3(g: Stage,b: Clock,row: Shot) {
  painters[row.id](g,b);
  if(row.kind==='question' || b.remaining>22)return;
  const fade=ease((b.remaining-1)/21);
  for(const m of g.items){
    if(m.kind==='text')m.a*=fade;
  }
}
