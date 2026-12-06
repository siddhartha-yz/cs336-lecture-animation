import type {Clock,Stage,Bounds} from '../../stage';
import {P,ease,logits,max1,mix,smooth} from './ink';

// Leave a row, rather than two superimposed pages of type, at the cut. Each
// destination below is the actual geometry in the next painter's first pose.
type RowShape = (i:number)=>Bounds;
const scoreRow:RowShape=i=>[472+i*44.5,337.5,44.5,44.5];
const tiledRow:RowShape=i=>[591+Math.floor(i/2)*187+(i%2)*82,338,82,46];
const scanRow:RowShape=i=>{
  const h=99*logits[i]/max1;return [699+128*i,316-h,84,h];
};
const firstTile:RowShape=i=>{
  const h=325*logits[i]/max1;return [223+i*94-27.5,569-h,55,h];
};

export function handoff(g:Stage,b:Clock){
  const id=b.row.id;
  if(b.row.kind==='question'||id==='closing_handoff_to_lecture_6_triton')return;
  if(id==='milakov_gimelshein_exact_exponential_update'){
    // Keep the *same* factor. Let the bars and the identity clear before it
    // travels, so the moving formula never passes over a second copy of itself.
    const t=1-(b.remaining-1)/78;
    if(t<=0)return;
    const keep=1-smooth(t,0,.31),u=smooth(t,.56,.44);
    for(const m of g.items){
      if(m.kind==='tex'&&m.latex==='r = \\exp(m_0 - m_1)'){
        m.x=mix(1148,181,u);m.y=mix(430,797,u);m.a=mix(1,.65,u);
      }else m.a*=keep;
    }
    return;
  }
  const tail=id==='flashattention_sram_tile_walkthrough'?24:48;
  const t=1-(b.remaining-1)/tail;
  if(t<=0)return;
  const ink=1-smooth(t,0,.72),geometry=1-smooth(t,0,.98);
  for(const m of g.items)m.a*=(m.kind==='text'||m.kind==='tex')?ink:geometry;
  const carry=smooth(t,0,.34),u=smooth(t,.22,.78);
  let from:RowShape,to:RowShape,source:string,dest:string,n=8;
  switch(id){
    case 'standard_attention_quadratic_hbm_disaster':
      from=scoreRow;to=tiledRow;source=dest=P.coral;break;
    case 'why_global_softmax_blocks_naive_tiling':
      from=tiledRow;to=scanRow;source=P.coral;dest=P.lightCyan;break;
    case 'safe_softmax_three_pass_bottleneck':
      from=scanRow;to=firstTile;source=dest=P.lightCyan;n=4;break;
    default:return;
  }
  for(let i=0;i<n;i++){
    const a=from(i),z=to(i);
    const box:Bounds=[mix(a[0],z[0],u),mix(a[1],z[1],u),mix(a[2],z[2],u),mix(a[3],z[3],u)];
    g.data(box,source,carry);
    if(source!==dest)g.data(box,dest,carry*ease(u));
  }
}
