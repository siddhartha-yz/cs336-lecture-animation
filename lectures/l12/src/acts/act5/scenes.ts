import {Clock, Stage, ease, type Painter} from './drawing';
import {textToAction} from './interaction';
import {repository, testGates, verified} from './patches';
import {shell, sameModel, scaffoldPair} from './terminal';
import {flagEvidence, saturation} from './flags';
import {kaggle} from './competition';
import {planAndDelegate, persistentMemory} from './scaffold';

const scenes: Record<string, Painter> = {
  from_text_to_action: textToAction,
  repository_and_issue: repository,
  repair_without_regression: testGates,
  verified_time_series: verified,
  terminal_environment: shell,
  same_model_question: sameModel,
  scaffold_changes_result: scaffoldPair,
  cybench_evidence: flagEvidence,
  solved_benchmark: saturation,
  kaggle_submission: kaggle,
  plan_and_delegate: planAndDelegate,
  memory_and_system: persistentMemory,
};

export function paintAct5(g: Stage, b: Clock) {
  scenes[b.row.id](g,b);
  // The two leaderboard shots share their engraved layout. All other switches
  // retire type before the compositor borrows the preceding frame.
  const enter = b.row.id==='from_text_to_action' || b.row.id==='scaffold_changes_result'
    ? 1 : ease((b.frame-21)/18);
  const exit = b.row.kind==='question' ? 1 : ease((b.remaining-1)/24);
  if (enter*exit<1) for (const mark of g.items) {
    if (mark.kind==='text' || mark.kind==='tex') mark.a *= enter*exit;
    else if (b.row.kind!=='question') mark.a *= .25+.75*exit;
  }
}
