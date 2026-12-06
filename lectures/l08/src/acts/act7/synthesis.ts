import {Clock, Stage, P, anchor, between, bracket, ease, ink, mix, on, packet, strip, wire, type Point} from './ink';
import cut from './cut.json';

const recipes = [
  ['OLMo 7B', 'Pure FSDP', '1', '—', 'olmo'],
  ['Gemma 2', 'FSDP', 'Wide TPU TP', '—', 'gemma'],
  ['Llama 3 405B', 'FSDP', '8', '—', 'llama'],
  ['Qwen 3 MoE', 'DP', '2', '32', 'qwen'],
  ['DeepSeek-V3', 'ZeRO-1', '1', '64 · DualPipe', 'v3'],
] as const;
export function convergence(g: Stage, b: Clock) {
  anchor(g,'并行配置','Frontier runs',208,116,46);
  const x=[628,1046,1450],c=[P.green,P.cyan,P.orange],rules=['data','tensor','expert'];
  const lit=rules.map(k=>on(b,k)), rowY=(i:number)=>316+82*i;
  ink(g,'Model',208,224,30,P.white,1,'left');
  for (const [j,head] of ['DP','TP','EP'].entries())
    ink(g,head,x[j],224,37,c[j],.56+.44*on(b,'laws'),'left');
  wire(g,208,265,1710,265,P.axis,.92);
  recipes.forEach(([model,dp,tp,ep,cue],i)=>{
    const appeared=on(b,cue),y=rowY(i),a=.30+.70*appeared;
    ink(g,model,208,y,34,P.white,a,'left');
    for (const [j,value] of [dp,tp,ep].entries()) {
      const relevant=j===0 || (j===1 ? i!==1 : i>=3);
      const focus=relevant?lit[j]:0;
      const nodeX=x[j]-45;
      g.dot(nodeX,y,7,c[j],appeared*(.35+.65*focus),true);
      ink(g,value,x[j],y,32,i===1&&j===1?P.lightCyan:P.white,a,'left');
    }
  });
  // Connect measured entries; the GPU TP cap explicitly skips the TPU row.
  const columns=[[0,1,2,3,4],[0,2,3,4],[3,4]];
  columns.forEach((rows,j)=>{
    const X=x[j]-45;
    for (let k=1;k<rows.length;k++) {
      const Y=rowY(rows[k-1]), end=rowY(rows[k]);
      if (j===1&&rows[k]===2) {
        g.path([[X,Y+10],[X-25,Y+29],[X-25,end-29],[X,end-10]],P.gold,2,lit[j],true);
      } else wire(g,X,Y+10,X,end-10,P.gold,lit[j]);
    }
    bracket(g,X-12,x[j]+230,705,-12,P.gold,lit[j]);
  });
  packet(g,[[x[0]-45,rowY(0)],[x[0]-45,rowY(4)]],between(b,'data','focus'),P.gold,lit[0]);
  ink(g,'Maximize DP',x[0]+68,761,32,P.gold,lit[0]);
  ink(g,'Critical batch size',x[0]+68,818,25,P.white,on(b,'batch'));
  ink(g,'GPU TP ≤ 8',x[1]+68,761,32,P.gold,lit[1]);
  ink(g,'NVLink',x[1]+68,818,25,P.white,on(b,'gpu'));
  ink(g,'Wide EP',x[2]+68,761,32,P.gold,lit[2]);
  ink(g,'Pipeline overlap',x[2]+68,818,25,P.white,on(b,'overlap'));
  g.rect([x[2]-59,rowY(4)-14,28,28],P.gold,2,on(b,'multi'),true);
}

const tiers=[
  {name:'SRAM', rate:'20 TB/s', cue:'sram', c:P.gold},
  {name:'HBM', rate:'3.35 TB/s', cue:'hbm', c:P.lightCyan},
  {name:'NVLink', rate:'900 GB/s', cue:'nvlink', c:P.cyan},
  {name:'Fabric', rate:'50–100 GB/s', cue:'fabric', c:P.green},
];
const half=[16,115,215,321,430], top=185, pitch=132, center=650;
type Pyramid = {x:number; y:number; scale:number; signal:number; phase:number; levels:number[]; alpha:number};
function stack(g: Stage, p: Pyramid) {
  const point=(u:number,v:number):Point=>[p.x+u*p.scale,p.y+v*p.scale];
  tiers.forEach(({c},i)=>{
    const y=i*pitch, upper=half[i], lower=half[i+1]-9, a=p.alpha;
    const color=.27+.73*p.levels[i], mid=(upper+lower)/2;
    const path:Point[]=[point(-upper,y),point(upper,y),point(lower,y+pitch-17),
      point(-lower,y+pitch-17),point(-upper,y)];
    g.path(path,c,3*p.scale,a*color,true);
    // Parallel transfer lanes widen from the die to the fabric. When overlapped,
    // a packet simultaneously traverses each tier on its own closed route.
    for (let k=0;k<3;k++) {
      const t=(k+1)/4, Y=y+(pitch-17)*t, span=mix(upper,lower,t)-15;
      const [left,yy]=point(-span,Y), [right]=point(span,Y);
      wire(g,left,yy,right,yy,c,a*color*.40,2*p.scale);
      const len=Math.min(span*.7,98), u=(1+Math.sin(p.phase*.025+i*1.1+k*.94))/2;
      const [px,py]=point(mix(-span,span-len,u),Y-4);
      g.data([px,py,len*p.scale,8*p.scale],c,a*color*(.50+.45*p.signal));
    }
    packet(g,path,p.phase/(194+21*i)+i*.23,c,p.signal*a,6*p.scale);
    const [nx,ny]=point(mid,y+pitch*.43);
    g.dot(nx,ny,5*p.scale,c,color*a,true);
  });
}
// Reuse the fully revealed legend on the first frame of the next shot.
function legend(g:Stage,a:number,b?:Clock) {
  const light=(cue:string)=>b?on(b,cue):1;
  anchor(g,'带宽阶梯','L05–L08',208,114,46,a);
  ink(g,'Pillar II  /  Systems',1710,117,34,P.white,a*light('systems'),'right');
  tiers.forEach(({name,rate,cue,c},i)=>{
    const y=top+i*pitch+58, origin=center+(half[i]+half[i+1]-9)/2;
    const energy=a*(.24+.76*light(cue));
    wire(g,origin+10,y,1167,y,c,energy*.74,1.8);
    ink(g,name,1200,y,32,P.white,energy,'left');
    ink(g,rate,1710,y,39,c,energy,'right');
  });
  const methods=[
    [0,1200,'Tiling','tiling'],[0,1300,'· Triton','triton'],[0,1420,'· FlashAttention','flash'],
    [1,1200,'H100 SXM','hbm'],
    [2,1200,'TP + SP','node'],[3,1200,'PP · FSDP','pipe'],[3,1374,'· DualPipe','dual'],
  ] as const;
  for (const [i,x,value,cue] of methods) ink(g,value,x,top+i*pitch+112,26,P.white,light(cue)*a,'left');
  ink(g,'20 TB/s  ÷  50 GB/s  =  400×',center,802,41,P.gold,light('spread')*a);
  // All four shorter transfers fit underneath one continuous Tensor Core interval.
  const overlap=light('hide'), math=overlap*(.45+.55*light('math'));
  ink(g,'DMA',1132,755,25,P.white,overlap*a,'left');
  ink(g,'Tensor Core',1132,812,25,P.white,math*a,'left');
  for (const [i,t] of tiers.entries()) g.data([1345+87*i,745,74,22],t.c,overlap*a);
  g.glass([1335,798,360,30],P.green,math*a);
}
export function bandwidth(g: Stage,b: Clock) {
  const levels=tiers.map(t=>on(b,t.cue));
  stack(g,{x:center,y:top,scale:1,signal:on(b,'hide'),phase:b.frame-(b.row.frames-1),levels,alpha:.52+.48*on(b,'focus')});
  legend(g,1,b);
}

function systemsCore(g: Stage,a:number) {
  const x=245,y=293,w=521;
  bracket(g,x-24,x+w+24,y-18,16,P.green,a);
  bracket(g,x-24,x+w+24,698,-16,P.green,a);
  for (const side of [x,x+w]) {
    wire(g,side,y,side,674,P.green,a,3);
    wire(g,side+(side===x?11:-11),y+10,side+(side===x?11:-11),666,P.green,a*.50);
  }
  for (let i=0;i<8;i++) strip(g,[x+38+i*57,634,41,17],4,P.green,a,2);
  ink(g,'Pillar II',505,197,38,P.green,a);
  anchor(g,'系统','Systems',505,753,32,a,'center');
}
function balance(g: Stage,b: Clock,a:number) {
  const budget=on(b,'budget'), up=between(b,'large','fewer'), down=between(b,'small','more');
  const amount=1+.60*up-1.0*down, slope=(amount-1)*.29, x=1350,y=449,arm=235;
  ink(g,'Pillar III',x,197,38,P.gold,a*(.35+.65*on(b,'next')));
  g.tex('C \\approx 6ND',x,285,54,'formula',{color:P.gold,a:a*budget,write:on(b,'budget',44)});
  const loss=on(b,'loss',32);
  ink(g,'Fixed FLOPs',x,348,26,P.white,a*budget*(.35+.65*on(b,'focus'))*(1-ease(loss/.48)));
  ink(g,'min validation loss',x,348,26,P.white,a*ease((loss-.50)/.50));
  g.path([[x-66,619],[x,y+7],[x+66,619],[x-66,619]],P.gold,3,a,true);
  wire(g,x-103,635,x+103,635,P.gold,a,3);
  // Reciprocal bar widths keep N·D fixed at every point along the sweep.
  for (const side of [-1,1]) {
    const px=x+side*arm,py=y-side*arm*slope;
    wire(g,x,y,px,py,P.gold,a,5);
    g.dot(px,py,7,P.gold,a,true);
    const bottom=py+106, w=side<0?87*amount:87/amount;
    g.path([[px-88,bottom],[px,py+9],[px+88,bottom],[px-88,bottom]],P.lightCyan,2,a,true);
    g.data([px-w/2,bottom+18,w,20],side<0?P.cyan:P.green,a*budget);
  }
  g.dot(x,y,12,P.bg,a);
  g.dot(x,y,6,P.gold,a);
  ink(g,'N · Model size',x-arm,690,31,P.white,a*budget);
  ink(g,'D · Tokens',x+arm,690,31,P.white,a*budget);
  anchor(g,'缩放定律','L09 Scaling Laws',x,753,34,a*on(b,'loss'),'center',P.gold);
}
export function closing(g: Stage,b: Clock) {
  const embed=between(b,'wire','full'), map=on(b,'core',48), handoff=on(b,'question',46);
  const retract=between(b,'lecture','scaling');
  const card=on(b,'pillar',40)*ease((retract-.90)/.10);
  // The shared compositor freezes the last spoken pose for the signed 90f tail.
  // Complete the push and fade at the farewell so that that frozen pose is black.
  const end=1-ease((b.frame-b.row.cues.leave)/(b.row.frames-1-b.row.cues.leave));
  const background=(1-.78*retract)*end;
  const zoom=between(b,'scaling','leave');
  const scale=new Stage(g.bilingual), titlePlate=new Stage(g.bilingual);
  // The die recedes above the title and the pans settle below it. Keep the
  // entire two-line title window clear, even halfway through the transition.
  if (retract>0) {
    g.camera(mix(1,.44,retract),0,-240*retract,[505,475]);
    scale.camera(mix(1,.44,retract),0,238*retract,[1350,475]);
  }
  if (zoom>0) titlePlate.camera(1+.03*zoom,0,0,[960,450]);
  const levels=[1,1,1,1];
  stack(g,{x:mix(center,505,embed),y:mix(top,348,embed),scale:mix(1,.46,embed),
    signal:1,phase:Math.max(0,b.frame-26),levels,alpha:background});
  legend(g,(1-embed)*background);
  systemsCore(g,map*background);
  balance(scale,b,handoff*background);
  if (retract>0) {
    const labels=1-ease(retract/.55);
    for (const stage of [g,scale]) for (const mark of stage.items)
      if (mark.kind==='text') mark.a*=labels;
  }
  const title=card*end;
  if (title>0) {
    titlePlate.text(cut.title,960,416,51,'format',
      {color:P.gold,rise:card,a:title});
    ink(titlePlate,'CS336 · L08',960,520,40,P.white,title);
  }
  return [g.pose,scale.pose,titlePlate.pose];
}
