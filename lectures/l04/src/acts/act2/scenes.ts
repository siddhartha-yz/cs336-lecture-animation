import type {Pose} from '../../stage';
import type {Shot} from '../../timeline';
import {type Scene, Stage, Clock, ease, beat} from './ink';
import {crosstalk, mamba, duality} from './accumulator';
import {dilemma, projector, descent} from './surgery';
import {nemotron, qwen, sweep} from './hybrids';
import {retrieval, bound, converge} from './recall';

const scenes:Record<string,Scene>={
  unweighted_memory_crosstalk:crosstalk,
  mamba2_recurrent_mechanics:mamba,
  ssd_input_only_golden_rule:duality,
  nemotron3_production_mamba2:nemotron,
  scalar_decay_dilemma_question:dilemma,
  gated_deltanet_rank1_projector:projector,
  delta_rule_fast_weights_ttt:descent,
  qwen3_next_3_to_1_hybrid:qwen,
  bytedance_ucsc_hybrid_sweep:sweep,
  single_needle_vs_document_qa:retrieval,
  compression_vs_recall_pareto_wall:bound,
  convergent_lstm_reflection:converge,
};

export function paintAct2(g:Stage,b:Clock,row:Shot,_table:Record<string,Shot>):Pose[]{
  const enter = row.handoff?.kind==='reset' ? beat(b,'resume',24) : 1;
  const exit = row.cues.clear!==undefined ? 1-beat(b,'clear',21) : 1;
  if(enter*exit>0){
    scenes[row.id](g,b);
    const lettering=ease((b.frame-(row.handoff?.kind==='reset'?row.cues.resume:3))/27);
    for(const m of g.items){
      m.a*=enter*exit;
      if(m.kind==='text'&&/[\u3400-\u9FFF]/.test(m.value))
        m.rise=Math.min(lettering,m.rise);
      // New text settles after the old shot's letterforms leave the shared dissolve.
      if((m.kind==='text'||m.kind==='tex')&&row.handoff?.kind==='carry')m.a*=ease((b.frame-11)/21);
    }
  }
  return [g.pose];
}
