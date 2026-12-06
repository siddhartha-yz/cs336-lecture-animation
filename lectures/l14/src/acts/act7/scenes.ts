import {Clock, Stage, ease} from './ink';
import {assemble, teachers, sources} from './supply';
import {question, verdict, responseTree} from './distillation';
import {factory, dependencies, execution} from './repositories';
import {stages, rebench} from './trajectories';
import {closing} from './landscape';

const scenes: Record<string, (g: Stage, b: Clock) => void> = {
  a_task_to_do: assemble,
  who_answers: teachers,
  thoughts_sources: sources,
  teacher_question: question,
  student_decides: verdict,
  questions_not_answers: responseTree,
  repo_tasks: factory,
  old_dependencies: dependencies,
  without_execution: execution,
  two_stage_trajectories: stages,
  twelve_million: rebench,
  closing_end: closing,
};

export function paintAct7(g: Stage, b: Clock) {
  scenes[b.row.id](g,b);
  const enter=ease((b.frame+1)/35);
  const exit=b.row.kind==='question'?1:ease((b.remaining-1)/(b.row.id==='closing_end'?75:27));
  for(const mark of g.items) mark.a*=enter*exit;
}
