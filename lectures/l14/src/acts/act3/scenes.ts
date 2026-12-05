import {Stage,Clock,ease} from './ink';
import {mirrors,passages,audit} from './copies';
import {shields,decisions,fingerprints} from './decisions';
import {groups,question,bloomDemo} from './membership';
import {rate,sweetSpot} from './probability';
import {seam} from './spans';

const shots: Record<string,(g:Stage,b:Clock)=>void>={
  two_addresses:mirrors, shared_passage:passages, sixty_one_thousand:audit,
  reuse_and_leakage:shields, unit_match_action:decisions, small_fingerprint:fingerprints,
  hello_groups:groups, seen_before:question, bloom_asymmetry:bloomDemo,
  bloom_rate:rate, bloom_optimum:sweetSpot, missing_sentences:seam,
};

export function paintAct3(g:Stage,b:Clock) {
  shots[b.row.id](g,b);
  const enter=ease(b.frame/36);
  const exit=b.row.kind==='question'?1:ease((b.remaining-1)/36);
  if(enter*exit<1) for(const mark of g.items) mark.a*=enter*exit;
}
