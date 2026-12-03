import {type Stage,type Clock,mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchor,ranks,travel} from '../apparatus';

type Op='ranks'|'broadcast'|'scatter'|'gather'|'sum'|'allGather'|'reduceScatter'|'question'|'allReduce'|'allToAll';
const operation:Record<string,Op>={
  why_1980s_collectives_beat_point_to_point:'ranks',world_size_and_rank_coordinates:'ranks',
  broadcast_one_to_all_checkpoint_init:'broadcast',scatter_slicing_across_ranks:'scatter',
  gather_inverse_concatenation:'gather',reduce_associative_aggregation:'sum',
  all_gather_every_rank_gets_full_tensor:'allGather',reduce_scatter_sum_and_shard_simultaneously:'reduceScatter',
  collective_decomposition_and_ring_cost_q:'question',all_reduce_equals_reduce_scatter_plus_all_gather:'allReduce',
  all_to_all_distributed_transpose_and_moe:'allToAll',three_rule_collective_vocabulary_summary:'gather',
};
const seq=[0,1,2,3],sums=[6,10,14,18];
function tensors(op:Op,r:number):[number[], number[]]{
  const source=r===0?seq:[],shard=[r],columns=seq.map(c=>r+c);
  switch(op){
    case 'broadcast':return [source,seq];
    case 'scatter':return [source,shard];
    case 'gather':return [shard,source];
    case 'sum':return [shard,r===0?[6]:[]];
    case 'allGather':return [[sums[r]],sums];
    case 'reduceScatter':return [columns,[sums[r]]];
    case 'allReduce':return [columns,sums];
    case 'allToAll':return [seq.map(c=>4*r+c),seq.map(c=>4*c+r)];
    case 'question':return [columns,[]];
    default:return [shard,shard];
  }
}
export function paintAct2(g:Stage,b:Clock){
  anchor(g,b); const op=operation[b.row.id],u=travel(b);
  g.text('输入 · Input',640,270,30,'gloss',{color:P.gloss});
  g.text('输出 · Output',1360,270,30,'gloss',{color:P.gloss});
  seq.forEach(r=>{
    const y=346+113*r,[input,output]=tensors(op,r);
    g.text('rank '+r,333,y+35,34,'anchor',{font:'mono',align:'right',color:ranks[r]});
    for(const [side,values] of [input,output].entries()){
      const x=444+720*side;
      g.rect([x,y,400,72],ranks[r],2,1,true);
      const mid=y+36;
      if(values.length){
        g.text('[',x+22,mid,34,'formula',{font:'mono',color:P.gloss});
        g.text(']',x+378,mid,34,'formula',{font:'mono',color:P.gloss});
        values.forEach((v,j)=>{
          const cx=values.length===1?x+200:x+68+j*88;
          const selected=op==='reduceScatter'&&(side===0?j===0:r===0);
          g.text(String(v),cx,mid,38,'number',{font:'mono',color:selected?P.gold:P.white});
        });
      }else g.text(op==='question'?'?':'—',x+200,mid,36,'anchor',{color:P.gloss});
    }
  });
  if(op==='ranks'||op==='question')return;
  // Trace one destination for many-to-many operations. With reduce-scatter,
  // each yellow input is one summand of rank 0's yellow result.
  const fromRoot=op==='broadcast'||op==='scatter';
  for(const r of seq){
    const y0=382+(fromRoot?0:r)*113,y1=382+(fromRoot?r:0)*113;
    g.line([862,y0,1142,y1],P.axis,2,.8,true);
    g.dot(mix(870,1134,u),mix(y0,y1,u),6,op==='reduceScatter'?P.gold:ranks[r]);
  }
  if(op==='reduceScatter')g.text('0 + 1 + 2 + 3 = 6',970,824,32,'formula',{color:P.gold,font:'math'});
}
