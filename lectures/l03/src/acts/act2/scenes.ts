import type {Mark,Pose} from '../../stage';
import type {Shot} from '../../timeline';
import {Stage,Clock,ease,type Scene} from './ink';
import {operators,geometry} from './normalization';
import {profile,roofline,reductions} from './memory';
import {benchmark,projections,empiricism} from './evidence';
import {wiring,fusion,depth,backbone} from './blocks';

const scenes:Record<string,Scene>={
  layernorm_vs_rmsnorm_math:operators, expressiveness_vs_codesign:geometry,
  rmsnorm_memory_wall_q:profile, roofline_two_pass_hbm_shock:roofline,
  rmsnorm_single_reduction_speedup:reductions, narang_200m_benchmark_proof:benchmark,
  dropping_all_linear_biases:projections, chalkboard_vs_collective_empiricism:empiricism,
  serial_vs_parallel_blocks_idea:wiring, parallel_fusion_15pct_gain:fusion,
  parallel_half_depth_retreat:depth, dense_backbone_resilience:backbone,
};
// Two narrated moves are literal push-ins: carry the previous instrument
// into the new shot, then exchange it for its enlarged internal mechanism.
const closeups:Record<string,'bus'|'fork'>={
  rmsnorm_single_reduction_speedup:'bus',parallel_fusion_15pct_gain:'fork',
};
const xOf=(m:Mark)=>m.kind==='line'?m.dots[0]:m.kind==='path'?m.points[0][0]:
  m.kind==='rect'||m.kind==='plate'?m.box[0]:m.x;
export function paintAct2(g:Stage,b:Clock,row:Shot,table:Record<string,Shot>):Pose[] {
  const move=closeups[row.id];
  // The paper plate builds from empty space. For two dense instruments,
  // let story.ts finish dissolving the old pose (frames 0..25) first.
  const denseCarry=row.handoff?.kind==='carry'&&!move&&row.cues.paper===undefined;
  const enter=move?ease((b.frame-150)/26):
    row.cues.resumePicture!==undefined?ease((b.frame-row.cues.resumePicture+1)/21):
    row.handoff?ease((b.frame-(denseCarry?25:7))/22):1;
  let carried:Pose|undefined;
  if(move && b.frame<143 && row.handoff){
    const prev=table[row.handoff.from],old=new Stage(g.bilingual);
    scenes[prev.id](old,new Clock(prev,prev.frames-1));
    // Hold the identical, untransformed pose through story.ts's 26-frame
    // join. Dim one half *before* the camera travels: otherwise its automatic
    // label-change dissolve superimposes two camera positions.
    // Grouped labels crossing half opacity can trigger an 18-frame smoothing
    // tail in story.ts. Leave it room to finish before the new ink at f151.
    const dim=ease((b.frame-25)/32),u=ease((b.frame-79)/49),out=1-ease((b.frame-119)/24);
    const cx=move==='bus'?566:1362;
    if(u>0)old.camera(1+.11*u,(move==='bus'?40:-65)*u,-8*u,[cx,454]);
    for(const m of old.items){
      const focus=move==='bus'?xOf(m)<935:xOf(m)>876;
      m.a*=out*(focus?1:1-.82*dim);
      if(m.kind==='text'||m.kind==='tex')m.a*=1-ease((b.frame-129)/25);
    }
    carried=old.pose;
  }
  const leave=row.cues.clearPicture===undefined?1:ease((row.cues.clearPicture-b.frame)/23);
  if(enter*leave>0){
    scenes[row.id](g,b);
    for(const m of g.items){
      m.a*=enter*leave;
      if(m.kind==='text'||m.kind==='tex'){
        // Lettering enters after the old apparatus; a dim legend remains
        // fully typeset. Opacity must not double as character reveal progress.
        const textIn=move?ease((b.frame-156)/24):denseCarry?ease((b.frame-29)/22):
          row.handoff?ease((b.frame-17)/24):ease((b.frame+1)/27);
        if(m.kind==='text'&&/[\u3400-\u9fff]/u.test(m.value))m.rise=Math.min(m.rise,textIn);
        else if(row.handoff)m.a*=textIn;
      }
    }
  }
  return carried?[carried,g.pose]:[g.pose];
}
