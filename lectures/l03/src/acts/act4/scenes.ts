import type {Shot} from '../../timeline';
import type {Pose} from '../../stage';
import {Clock, Stage, ease, type Painter} from './ink';
import {absolute, biases, permutation} from './attention';
import {handTrace, rotation, target} from './rotation';
import {blocks, partial, spectrum} from './spectrum';
import {blueprint, ports} from './layer';
import {roformer} from './paper';

const painters:Record<string,Painter>={
  attention_permutation_blindness: permutation,
  sinusoidal_and_learned_absolute_flaws: absolute,
  t5_relative_biases_and_alibi: biases,
  rope_inner_product_desideratum_q: target,
  additive_cross_terms_vs_orthogonal_rotation: rotation,
  we_know_classroom_hand_trace: handTrace,
  block_diagonal_2d_slices_in_d_dim: blocks,
  multi_scale_frequency_spectrum: spectrum,
  sparse_sin_cos_implementation_qk_only: ports,
  su_blog_to_gptj_to_universal_standard: roformer,
  gemma4_proportional_rope_prope: partial,
  preview_nope_and_context_flux: blueprint,
};
export function paintAct4(g:Stage,b:Clock,row:Shot,_table:Record<string,Shot>):Pose[]|null{
  const paint=painters[row.id];
  if(!paint)return null;
  const poses=paint(g,b)??[g.pose];
  // Let the instrument survive the cut, but clear its lettering before the
  // shared mark-aware dissolve introduces the next instrument's labels.
  // The question retains its entire final pose across the editorial hold.
  if(row.kind!=='question'){
    const retire=ease((b.frame-row.frames+24)/23);
    if(retire>0)for(const pose of poses)for(const m of pose.marks){
      const fade=row.paper?1:m.kind==='text'?.96:.38;
      m.a*=1-fade*retire;
    }
  }
  return poses;
}
