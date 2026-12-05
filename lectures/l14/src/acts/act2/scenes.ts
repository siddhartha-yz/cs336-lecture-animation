import {Clock,Stage,ease} from './ink';
import {languageGate,oneLabel} from './language';
import {mathGate,mathThresholds} from './math';
import {positiveExamples,educationalCode,talkPageLabels} from './corpus';
import {humanEvalSteps,oneCutoff} from './budgets';
import {epochTurn,broaderPool,confidenceAndCost} from './curves';

const scenes:Record<string,(g:Stage,b:Clock)=>void>={
  language_gate:languageGate,
  one_label:oneLabel,
  math_gate:mathGate,
  math_thresholds:mathThresholds,
  positive_examples:positiveExamples,
  educational_code:educationalCode,
  humaneval_steps:humanEvalSteps,
  talk_page_labels:talkPageLabels,
  one_cutoff:oneCutoff,
  epoch_turn:epochTurn,
  broader_pool:broaderPool,
  confidence_and_cost:confidenceAndCost,
};

export function paintAct2(g:Stage,b:Clock){
  scenes[b.row.id](g,b);
  // The two loss plots share a physical axis and a common DCLM trajectory.
  const enter=b.row.id==='broader_pool'?1:ease(b.frame/24);
  const exit=b.row.kind==='question'||b.row.id==='epoch_turn'?1:ease((b.remaining-1)/24);
  if(enter*exit<1)for(const mark of g.items)mark.a*=enter*exit;
}
