import {Clock, Stage, P, beat, ease, mix, phase, spot, label, math, wire, arrow, packet,
        type Point, type Ink} from './marks';

const lanes=[P.lightCyan,P.purple,P.gold,P.green] as const;
const splitKeys=['data','tensor','pipeline','sequence','expert'];
const detail=['样本 · Data','层内矩阵 · Tensor','连续层 · Pipeline','上下文 · Sequence','专家 · Expert'];
const sub=['₀','₁','₂','₃'];

export function parallelisms(g:Stage,b:Clock) {
  const scale=beat(b,'scale',52),states=beat(b,'states'),axes=beat(b,'axes');
  const L=242,top=234;
  label(g,'训练状态 · Training state',L,127,39,spot(states),P.white,'left');
  const pieces=[
    {s:'Parameters',c:P.cyan,w:273,key:'params'}, {s:'Gradients',c:P.lightCyan,w:266,key:'grads'},
    {s:'Optimizer states',c:P.gold,w:489,key:'moments'}, {s:'Activations',c:P.purple,w:343,key:'acts'}
  ];
  let x=L;
  for(const {s,c,w,key} of pieces){
    const k=beat(b,key);
    g.rect([x,top,w,67],c,2,spot(states),true);
    if(k>0)g.data([x,top,w*k,67],c,k);
    label(g,s,x+w/2,top-35,29,spot(states));
    x+=w+9;
  }
  let step=0;
  for(let j=1;j<splitKeys.length;j++)if(b.frame>=b.row.cues[splitKeys[j]])step=j;
  const current=beat(b,splitKeys[step],42), gap=19*current;
  const old=step>0?Math.max(0,1-current*2):0;
  const single=1-ease(axes/.46);
  if(single){
    label(g,'单卡 · Local memory',L,403,37,single,P.lightCyan,'left');
    g.rect([L+8,485,538,166],P.cyan,2,single,true);
    const range=[182,138,263,90], inks=[P.cyan,P.lightCyan,P.gold,P.purple];
    const progress=.67+.33*beat(b,'fit',54);
    let at=L+22;
    for(let j=0;j<range.length;j++){
      const dx=range[j]*progress;
      g.data([at,533,dx-4,64],inks[j],single);
      at+=dx;
    }
    g.line([L+546,473,L+546,672],P.coral,3,single,false,true,true);
    label(g,'HBM',L+277,710,31,single,P.cyan);
  }
  const modes=step===0?[[0,ease((axes-.54)/.46)]]:[[step-1,old],[step,ease((current-.38)/.62)]];
  const X=L,Y=495;
  function slab(mode:number,a:number){
    if(!a)return;
    label(g,detail[mode],X,403,38,a,P.white,'left');
    if(mode===0||mode===1){
      const nr=8,nc=12,dx=52,dy=26;
      for(let r=0;r<nr;r++)for(let c=0;c<nc;c++){
        const part=mode===0?Math.floor(r/2):Math.floor(c/3);
        const xx=X+dx*c+(mode===1?gap*part:0),yy=Y+dy*r+(mode===0?gap*part:0);
        g.data([xx,yy,dx-3,dy-3],lanes[part],a);
      }
      math(g,mode===0?'batch × tokens':'W',X+327,804,32,a);
    }else if(mode===2){
      for(let s=0;s<4;s++){
        const xx=X+s*164, yy=Y+36+s*30;
        for(let j=0;j<3;j++)g.glass([xx+j*9,yy-j*10,97,81],lanes[s],a);
        math(g,'L'+sub[s],xx+65,yy+16,31,a);
        if(s<3)arrow(g,xx+121,yy+33,xx+157,yy+52,lanes[s],a,3);
      }
      label(g,'Microbatches',X+332,804,30,a);
    }else if(mode===3){
      for(let s=0;s<4;s++)for(let j=0;j<3;j++){
        const xx=X+s*172+j*45;
        g.data([xx,Y+72,40,88],lanes[s],a);
        g.line([xx,Y+172,xx+40,Y+172],lanes[s],3,a,false,true);
      }
      g.tex('t_1 \\;\\dots\\; t_n',X+332,804,34,'formula',{color:P.white,a,align:'center'});
    }else{
      for(let j=0;j<8;j++){
        const col=j%4,xx=X+col*166,yy=Y+Math.floor(j/4)*112;
        g.glass([xx,yy,137,73],P.green,a);
        math(g,'E'+String(j+1),xx+68,yy+36,31,a);
      }
      label(g,'MoE',X+331,804,33,a,P.green);
    }
  }
  for(const [s,a] of modes)slab(s,a);

  const gx=1183,gy=488,rows=4,cols=8;
  label(g,scale?'1 → 10,000 GPUs':'1 GPU',gx+219,403,41,1,P.green);
  // The wire fan is placed in the gutter between the tensor and the cluster.
  if(axes)for(let r=0;r<4;r++)
    wire(g,[[985,623],[1010,623],[1115,gy+r*69+26],[gx-15,gy+r*69+26]],lanes[r],axes*.8,2.5);
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const xx=gx+c*58,yy=gy+r*69,a=(r+c===0?1:scale);
    const color=step===0?lanes[r]:step===1?lanes[Math.floor(c/2)]:step===2?lanes[(r+c)%4]:step===3?lanes[Math.floor(c/2)]:P.green;
    g.glass([xx,yy,46,48],color,a);
    g.data([xx+10,yy+12,25,22],color,a*spot(axes));
  }
  label(g,'五维并行 · 5D Parallelism',gx+215,804,30,axes,P.green);
}

function chassis(g:Stage,x:number,y:number,a:number,link:number){
  g.rect([x,y,645,172],P.green,2,a,true);
  const cy=y+86;
  g.line([x+38,cy,x+608,cy],P.green,8,a*spot(link),false,true);
  for(let r=0;r<2;r++)for(let c=0;c<4;c++){
    const cx=x+88+c*156, yy=y+(r===0?22:109);
    wire(g,[[cx,cy],[cx,r===0?yy+40:yy]],P.green,a*spot(link),3.5);
    g.glass([cx-45,yy,90,40],P.green,a);
    math(g,String(r*4+c),cx,yy+20,25,a);
  }
}

type Shards = 'weights'|'local'|'sum';
const shardInk=[P.cyan,P.purple,P.green,P.gold];
// A column is always the same tensor slice; rows are ranks. No weight is ever summed.
function shard(g:Stage,col:number,row:number,kind:Shards,a:number,textAlpha=a,sourceRank=Math.round(row)){
  if(a<=0)return;
  const x=1132+col*122,y=301+row*91;
  const c=kind==='sum'?P.gold:shardInk[col];
  g.glass([x,y,105,62],c,a);
  const sym=kind==='weights'?`W_${col}`:kind==='local'?`g_${col}^{(${sourceRank})}`:`\\sum g_${col}`;
  g.tex(sym,x+52,y+31,28,'formula',{color:P.white,a:textAlpha,align:'center'});
}
export function collectives(g:Stage,b:Clock){
  const node=beat(b,'node'),eight=beat(b,'eight'),link=beat(b,'nvlink'),across=beat(b,'across'),
        inter=beat(b,'inter'),group=beat(b,'collectives'),gather=beat(b,'gather',68),
        scatter=beat(b,'scatter',30),sum=beat(b,'sum',65),all=beat(b,'allreduce',26);
  const x=234,y=225;
  label(g,'DGX B200',x,139,44,spot(node),P.white,'left');
  label(g,'8 × GPU · NVLink',x+645,139,30,spot(eight),P.green,'right');
  chassis(g,x,y,1,link);
  chassis(g,x,568,spot(across),link);
  wire(g,[[x+70,397],[x+70,568]],P.cyan,spot(inter),2.4);
  packet(g,[x+70,402],[x+70,561],phase(b.frame-b.row.cues.inter,115),P.lightCyan,inter,10);
  label(g,'InfiniBand / Ethernet',x+118,456,34,inter,P.cyan,'left');
  label(g,'Pipeline / Data',x+118,514,29,beat(b,'outside'),P.white,'left');
  label(g,'节点内 · Tensor Parallel',x,804,31,beat(b,'tensor'),P.green,'left');

  const stage=b.frame>=b.row.cues.allreduce?2:b.frame>=b.row.cues.scatter?1:0;
  const names=['权重聚合 · All-Gather','梯度归约 · Reduce-Scatter','全归约 · All-Reduce'];
  label(g,names[stage],1359,144,38,spot(group),stage===0?P.lightCyan:P.gold);
  const ts=spot(group);
  for(let r=0;r<4;r++)label(g,'GPU '+String(r),1096,333+r*91,26,ts,P.white,'right');
  if(stage===0){
    for(let c=0;c<4;c++){
      shard(g,c,c,'weights',ts);
      for(let r=0;r<4;r++)if(r!==c)shard(g,c,mix(c,r,gather),'weights',gather,ease((gather-.93)/.07));
    }
    g.tex('[\\, W_0 \\quad W_1 \\quad W_2 \\quad W_3 \\,]',1360,758,36,'formula',{color:P.lightCyan,a:gather,align:'center'});
  }else{
    // During All-Reduce we explicitly start again from the local gradients.
    const age=b.frame-b.row.cues.allreduce;
    const rs=stage===1?sum:ease((age-23)/60), ag=stage===1?0:ease((age-94)/62);
    const start=stage===1?scatter:all;
    for(let c=0;c<4;c++){
      for(let r=0;r<4;r++){
        const collapse=mix(r,c,rs);
        shard(g,c,collapse,'local',start*(1-rs),start*(1-ease(rs/.11)),r);
        if(r!==c)shard(g,c,mix(c,r,ag),'sum',ag,ease((ag-.93)/.07));
      }
      shard(g,c,c,'sum',rs);
    }
    if(stage===1)g.tex('\\sum_r g_r \\to \\text{shards}',1360,758,34,'formula',{color:P.gold,a:sum,align:'center'});
    else label(g,'Reduce-Scatter  →  All-Gather',1360,758,30,all,P.gold);
  }
}
