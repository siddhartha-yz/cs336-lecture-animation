import {Stage,Clock,ease,type Draw} from './ink';
import {reproducible,outcome,rules} from './recipe';
import {voting,proof,reconsider} from './evidence';
import {demonstrations,checkpoint,distill} from './training';
import {failedSearch} from './search';
import {lengthQuestion,splitLengths} from './lengths';

const drawings:Record<string,Draw>={
  what_made_r_one_reproducible:reproducible,
  outcome_instead_of_step_labels:outcome,
  two_rules_on_v_three:rules,
  one_sample_or_a_vote:voting,
  the_wait_in_a_proof:proof,
  the_base_can_already_reconsider:reconsider,
  where_demonstrations_come_from:demonstrations,
  which_checkpoint_gets_the_data:checkpoint,
  teaching_a_smaller_model:distill,
  why_steps_and_trees_dropped_out:failedSearch,
  which_lengths_drive_the_mean:lengthQuestion,
  split_correct_from_incorrect:splitLengths,
};

export function paintAct4(g:Stage,b:Clock){
  drawings[b.row.id](g,b);
  const enter=ease(b.frame/36);
  const exit=b.row.kind==='question'?1:ease((b.remaining-1)/36);
  for(const m of g.items)m.a*=enter*exit;
}
