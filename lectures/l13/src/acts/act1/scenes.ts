import type {Shot} from '../../timeline';
import {Clock, Stage} from './drawing';
import {diets, labor, report} from './recipes';
import {context, prompts, provenance} from './adaptation';
import {question, snapshot} from './snapshot';
import {gates, walls} from './access';
import {restrictions, rights} from './rights';

type Table=Record<string,Shot>;
const painters:Record<string,(g:Stage,b:Clock,table:Table)=>void>={
  recipe_missing: report,
  curation_labor: labor,
  three_diets: diets,
  long_document: context,
  tasks_become_requests: prompts,
  who_wrote_the_turn: provenance,
  train_on_internet: question,
  snapshot_between: (g,b,table)=>snapshot(g,b,table.train_on_internet),
  beyond_a_link: walls,
  polite_requests: gates,
  shrinking_access: restrictions,
  free_to_find: rights,
};

export function paintAct1(g:Stage,b:Clock,row:Shot,table:Table) {
  painters[row.id](g,b,table);
}
