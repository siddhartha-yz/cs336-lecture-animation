import {Stage, Clock, P, clamp, ease, mix, on, between, swapOut, swapIn, txt, anchor, line, mesh, bracket, flow, dimFrom, tail, type XY} from './ink';

export function alternatives(g:Stage,b:Clock){
  const mla=.78+.22*on(b,'deepseek',32), pack=between(b,'compress','latent'), ple=on(b,'gemma',39);
  const x=239, y=323, latentX=568;
  const titleFrame=b.frame-b.row.cues.deepseek, mlaIn=ease((titleFrame-15)/17);
  txt(g,'DeepSeek-V2',539,132,47,P.white,mlaIn);
  anchor(g,'潜在注意力','MLA',539,204,32,mlaIn,'center',P.gold);
  txt(g,'KV / token',539,158,47,P.lightCyan,1-ease(titleFrame/13));
  g.tex('h_t',x+60,y-46,33,'formula',{color:P.white,a:1,align:'center'});
  mesh(g,[x,y,120,272],2,9,P.lightCyan,.7+.3*mla);
  // Down-project the hidden state once; expand the cached joint latent into K and V separately.
  const zHeight=mix(160,40,pack);
  for(let i=0;i<9;i++){
    const py=y+272*(i+.5)/9,fy=459+zHeight*((i+.5)/9-.5);
    line(g,x+124,py,latentX-38,fy,P.lightCyan,1.5,.32+.55*mla);
  }
  mesh(g,[latentX-34,459-zHeight/2,68,zHeight],2,2,P.gold,.48+.52*mla);
  g.tex('c^{KV}',latentX,343,41,'formula',{color:P.gold,a:mla,align:'center'});
  g.tex('W^D',441,584,29,'formula',{color:P.white,a:mla,align:'center'});
  for(let j=0;j<2;j++){
    const by=293+j*200, col=j?P.lightCyan:P.blue;
    for(let i=0;i<4;i++)line(g,latentX+37,452+i*4,750,by+16+i*26,col,1.8,.22+.78*pack);
    mesh(g,[756,by,100,111],4,4,col,.35+.65*pack);
    txt(g,j?'V':'K',895,by+55,37,col,mla);
  }
  // The gold strip is what is retained per time position, not the wide reconstructed heads.
  line(g,latentX,459+zHeight/2+5,latentX,648,P.gold,2,pack,true);
  mesh(g,[393,663,343,34],10,1,P.gold,pack);
  txt(g,'Latent cache',555,742,31,P.gold,pack);
  txt(g,'Lecture 4',555,808,25,P.white,on(b,'preview')*(1-.82*ple));
  const x0=1046, y0=279;
  const base=.18+.82*ple, rows=on(b,'tables',35);
  txt(g,'Gemma 4',1380,132,47,P.white,ple);
  txt(g,'E2B / E4B',1380,201,26,P.purple,ple);
  txt(g,'token i',x0+63,226,28,P.purple,base,'center','formula');
  line(g,x0+63,y0-22,x0+63,y0+430,P.purple,2,base,false);
  for(let j=0;j<3;j++){
    const yy=y0+j*150, act=.17+.83*ease((b.frame-b.row.cues.tables-j*15)/32);
    g.dot(x0+63,yy+46,5,P.purple,base,true);
    line(g,x0+70,yy+46,x0+133,yy+46,P.purple,2,base,true);
    const lx=x0+144,rx=x0+395,hi=yy+22;
    g.rect([lx,yy,145,88],P.purple,1.7,base,true);
    for(let k=0;k<4;k++){
      const ink=k===1?P.purple:P.blue;
      mesh(g,[lx,yy+22*k,145,22],5,1,ink,base*(k===1?act:.18));
    }
    line(g,lx+150,hi+10,rx-12,hi+10,P.purple,2,base,true);
    const fetch=clamp((b.frame-b.row.cues.lookup-j*34)/48);
    if(fetch>0&&fetch<1)flow(g,[[x0+63,yy+46],[lx,yy+46],[lx,hi+10],[rx-12,hi+10]],fetch,P.white,base,5);
    g.glass([rx,yy-2,170,79],P.purple,base);
    txt(g,['Layer 1','Layer 2','Layer L'][j],rx+85,yy+36,31,P.white,base);
    if(j<2)g.line([rx+85,yy+82,rx+85,yy+140],P.white,2,base,true,true,j===1);
  }
  anchor(g,'逐层嵌入','Per-layer embeddings',1380,760,33,rows,'center',P.purple);
}

// A causal matrix is a set of row intervals. Move their LEFT endpoints to narrow
// the window; the inclusive right endpoint j=i never moves or peeks into the future.
type MaskKind='causal'|'band'|'chunk';
function miniMask(g:Stage,x:number,y:number,w:number,n:number,kind:MaskKind,color:string,a:number){
  const pitch=w/n, win=kind==='band'?2:n;
  for(let i=0;i<n;i++){
    const lo=kind==='chunk'?Math.floor(i/3)*3:Math.max(0,i-win+1);
    g.data([x+lo*pitch,y+i*pitch,(i-lo+1)*pitch-1,pitch-1],color,a);
  }
}
const layerY=(j:number)=>664-j*120;
interface TowerOptions {local:number; full:number; pos?:number; strip?:number; active?:number; delta?:number; gdnName?:number; a?:number}
function tower(g:Stage,x:number,w:number,opt:TowerOptions){
  const {local,full,pos=0,strip=0,active=1,delta=0,gdnName=0,a=1}=opt,n=10;
  const routeX=x+116, routeW=w-116, pitch=routeW/n;
  const fill=(j:number)=>j===3?full:clamp(3*local-j);
  for(let j=1;j<4;j++){
    const top=layerY(j)+35,base=layerY(j-1), c=j===3?P.gold:P.lightCyan;
    const origin=routeX+routeW-pitch*.5, len=j===3?n:3;
    for(let i=0;i<len;i++){
      // A recurrent sublayer reads the previous layer at this position, not a local attention fan.
      const fan=j===3?1:1-delta;
      line(g,origin,top,routeX+routeW-pitch*(i+.5),base,c,1.5,a*fill(j)*(.34+.4*active)*fan);
    }
    if(j!==3)line(g,origin,top,origin,base,P.green,2,a*delta);
  }
  for(let j=0;j<4;j++){
    const yy=layerY(j), isFull=j===3, op=a*(.16+.84*fill(j));
    const col=isFull?P.gold:P.lightCyan;
    const extent=isFull?n:3+j*2;
    txt(g,isFull?'Global':'Local',x,yy+15-(pos?10*pos:0),27,col,op*(isFull?1:1-delta),'left');
    if(!isFull)txt(g,'GDN',x,yy+15,27,P.green,op*gdnName,'left');
    for(let i=0;i<n;i++){
      const ink=op*(i>=n-extent?1:.18);
      const xx=routeX+i*pitch;
      if(!isFull&&delta>0){
        g.data([xx+1,yy+3,pitch-9,25],P.green,op*delta);
        if(i<n-1)line(g,xx+pitch-7,yy+15,xx+pitch,yy+15,P.green,1.6,op*delta,true);
      }
      g.data([xx,yy,pitch-3,34],col,ink*(isFull?1:1-delta));
    }
    // Labels and phase arrows have a dedicated column outside the fan of attention edges.
    const rotor=pos*(isFull?swapOut(strip):1);
    if(rotor>0){
      const cx=x+10,cy=yy+41,theta=.70+j*.42;
      g.items.push({kind:'arc',x:cx,y:cy,r:9,t:.88,color:P.cyan,st:1.8,a:rotor*a,timer:false});
      line(g,cx,cy,cx+9*Math.cos(theta),cy-9*Math.sin(theta),P.cyan,1.8,rotor*a);
      txt(g,'RoPE',x+28,yy+40,23,P.cyan,rotor*a,'left');
    }
    if(isFull)txt(g,'NoPE',x,yy+40,24,P.purple,swapIn(strip)*a,'left');
  }
}
export function windowMask(g:Stage,b:Clock){
  const x=302,y=209,s=466,n=16, pitch=s/n,w=3, narrow=between(b,'band','window');
  const co=on(b,'cohere',32), local=between(b,'local','full'), full=on(b,'full',26);
  const oldLabel=swapOut(narrow), newLabel=swapIn(narrow);
  anchor(g,'因果掩码','Attention mask',x,123,42,oldLabel,'left');
  anchor(g,'滑动窗口','Sliding window',x,123,42,newLabel,'left');
  const scan=5+10*between(b,'band','cycle');
  const queryY=y+(scan+.5)*pitch;
  for(let i=0;i<n;i++){
    const yy=y+i*pitch, min=Math.max(0,i-w+1), edge=min*narrow, right=i+1;
    if(min>edge+.015)g.data([x+pitch*edge,yy,pitch*(min-edge),pitch-1.6],P.coral,1-.72*narrow);
    g.data([x+pitch*min,yy,(right-min)*pitch-1.4,pitch-1.6],P.coral,1-narrow);
    g.data([x+pitch*min,yy,(right-min)*pitch-1.4,pitch-1.6],P.lightCyan,narrow);
    for(let j=Math.ceil(edge+.01);j<=i;j++)line(g,x+j*pitch,yy+1,x+j*pitch,yy+pitch-2,P.white,1.05,1);
  }
  g.rect([x,y,s,s],P.axis,1.5,1,true);
  line(g,x-17,queryY,x-3,queryY,P.gold,2,1,true);
  g.tex('q_t',x-61,queryY,32,'formula',{color:P.gold,a:1,align:'center'});
  const span=mix(s,w*pitch,narrow),right=x+s;
  bracket(g,right-span,y+s+32,span,P.white);
  txt(g,'N keys',right-span/2,y+s+66,31,P.white,oldLabel);
  txt(g,'w keys',right-span/2,y+s+66,31,P.lightCyan,newLabel);
  g.tex('N^2',x+s/2,814,45,'formula',{color:P.coral,a:oldLabel,align:'center'});
  g.tex('t - w < j \\le t',x+s/2,814,39,'formula',{color:P.lightCyan,a:newLabel,align:'center'});
  dimFrom(g,0,tail(b)); // The causal matrix falls away; the layer tower stays on screen.
  const tx=1095,tw=516;
  txt(g,'Cohere Command A',tx+tw/2,127,42,P.white,co);
  tower(g,tx,tw,{local:(.17+.83*local)*co,full,active:on(b,'reach')});
  anchor(g,'三局部一全局','3 : 1',tx+tw/2,785,36,co*(.45+.55*local));
}

function lookup(g:Stage,b:Clock,a:number){
  if(a<=0)return;
  const spin=on(b,'rotate',80), remove=between(b,'strip','nope');
  // Query and key have independent angles in local layers; global lookup drops the rotation.
  const x=1140,y=438,r=94;
  line(g,x-r-23,y,x+r+23,y,P.axis,1.5,a,true);
  line(g,x,y+r+23,x,y-r-23,P.axis,1.5,a,true);
  for(const [q,c,s] of [[.45+spin*.95,P.lightCyan,'q'],[2.28-spin*.42,P.gold,'k']] as const){
    const p=q*(1-remove*.46),xx=x+r*Math.cos(p),yy=y-r*Math.sin(p);
    line(g,x,y,xx,yy,c,3,a,true);
    txt(g,s,xx+(s==='k'?-14:16),yy-(s==='k'?14:9),30,c,a);
  }
  g.tex('q^\\top R(\\Delta) k',x+285,y,46,'formula',{color:P.white,a:a*swapOut(remove),align:'center'});
  g.tex('q^\\top k',x+285,y,48,'formula',{color:P.purple,a:a*swapIn(remove),align:'center'});
  anchor(g,'全局检索','Global lookup',x+120,663,32,a);
}
export function hybrids(g:Stage,b:Clock){
  const move=on(b,'move',108),x=mix(1095,212,move),w=mix(516,385,move);
  const pos=on(b,'rotate'),nope=between(b,'strip','nope');
  txt(g,'Cohere Command A',x+w/2,127,38,P.white);
  tower(g,x,w,{local:1,full:1,pos,strip:nope});
  anchor(g,'三局部一全局','3 : 1',x+w/2,785,36,swapOut(move));
  txt(g,'3 : 1',x+w/2,785,34,P.gold,swapIn(move));
  const change=on(b,'llama',26), families=swapIn(change), qwen=on(b,'qwen',29);
  const lookupIn=ease((b.frame-b.row.cues.move-92)/24);
  lookup(g,b,lookupIn*swapOut(change));
  // The central column compares layer types, not a fictitious universal 3:1 period.
  // Meta llama4/model.py: chunked RoPE / global NoPE. Gemma 4: global p-RoPE.
  const cx=943;
  txt(g,'2025–2026',cx,127,40,P.white,families);
  const roster=[
    ['Llama 4','iRoPE','chunk',families],
    ['Gemma 4','p-RoPE','band',on(b,'gemma')],
    ['OLMo 3','RoPE','band',on(b,'olmo')],
  ] as const;
  for(let i=0;i<roster.length;i++){
    const [model,positional,kind,a]=roster[i],yy=258+i*157;
    txt(g,model,cx-174,yy-22,35,P.white,a,'left');
    txt(g,positional,cx-174,yy+32,29,i===0?P.purple:P.cyan,a,'left');
    miniMask(g,cx+13,yy-42,84,8,kind,P.lightCyan,a);
    line(g,cx+107,yy,cx+136,yy,P.white,1.8,a,true);
    miniMask(g,cx+148,yy-42,84,8,'causal',P.gold,a);
  }
  anchor(g,'局部与全局','Local / Global',cx,785,28,families);
  const dx=1340,dw=339, delta=on(b,'replace',64);
  txt(g,'Qwen 3.5',dx+dw/2,127,40,P.white,qwen);
  const gdnName=on(b,'delta',18);
  tower(g,dx,dw,{local:1,full:1,delta,gdnName,a:qwen});
  txt(g,'3 : 1',dx+dw/2,785,34,P.green,qwen*swapOut(gdnName));
  txt(g,'3 × Gated DeltaNet : 1 × Attn',dx+dw/2,785,28,P.green,swapIn(gdnName)*qwen);
}
