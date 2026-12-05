import type {Shot} from '../../timeline';
import {Clock,Stage,ease,type Painter} from './ink';
import {pipeline,navigation,nested,lossy} from './web-pages';
import {parsers,repair,layouts} from './extraction';
import {targetPool,kenlm,budget} from './filters';
import {projection,density} from './scoring';

const shots:Record<string,Painter>={
  page_before_words:pipeline,
  keep_navigation:navigation,
  nested_table:nested,
  lossy_order:lossy,
  parser_choice:parsers,
  truncated_pdf:repair,
  pdf_layout:layouts,
  target_and_raw:targetPool,
  kenlm_counts:kenlm,
  classifier_projection:projection,
  density_ratio:density,
  budget_at_filter:budget,
};

export function paintAct1(g:Stage,b:Clock,row:Shot,_table:Record<string,Shot>){
  const question=row.kind==='question';
  const frozen=question && b.frame>=row.frames ? new Clock(row,row.frames-1) : b;
  shots[row.id](g,frozen);
  const enter=ease((b.frame-b.head)/34);
  const exit=question?1:ease((b.remaining-1)/32);
  for(const mark of g.items)mark.a*=enter*exit;
  if(question && b.frame>=row.frames)g.countdown(b.frame,row.hold);
}
