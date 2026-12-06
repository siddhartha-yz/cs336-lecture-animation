import type {Shot} from '../../timeline';
import {Clock, Stage, ease} from './engraving';
import {boundaries, colonnade, domain, fixation} from './property';
import {fourFactors, passages} from './permissions';
import {indexQuestion, searchVerdict} from './books';
import {pressure, strings, twoCases} from './disputes';
import {licenseClock} from './stream';

const paintings:Record<string,(g:Stage,b:Clock)=>void>={
  copy_in_hand:colonnade,
  facts_and_quicksort:boundaries,
  fixed_not_filed:fixation,
  public_domain:domain,
  permission_has_terms:passages,
  four_factors:fourFactors,
  index_or_substitute:indexQuestion,
  books_search:searchVerdict,
  beyond_matching_strings:strings,
  complaint_and_copy:pressure,
  training_and_library:twoCases,
  license_clock:licenseClock,
};

export function paintAct2(g:Stage,b:Clock,row:Shot) {
  paintings[row.id](g,b);
  // The shared edit carries the outlines across its 26-frame dissolve.
  // Clear retiring letters first, except for the entire held question pose.
  if(row.kind==='question'||b.remaining>22)return;
  const last=ease((b.remaining-1)/21);
  for(const mark of g.items)if(mark.kind==='text'||mark.kind==='tex')mark.a*=last;
}
