import type {Pose} from '../../stage';
import {P, Stage, type Clock, between, clamp, ease, focus, math, mix, on, term, throat, trace, type Draw} from './ink';
import {M, center, chosen, scores, selected, tape} from './cache';

const layers=[
  {x:244,y:646,w:1432,ink:P.blue,zh:'缓存',name:'FlashAttention + MLA'},
  {x:309,y:491,w:1302,ink:P.green,zh:'混合层',name:'Gated DeltaNet / Mamba-2'},
  {x:380,y:336,w:1160,ink:P.cyan,zh:'稀疏索引',name:'DSA Lightning Indexer'},
  {x:453,y:181,w:1014,ink:P.gold,zh:'主动管理',name:'RL Context Management'},
];
const H=116,gateX=1324,gateY=372,gateW=128;
type StackState={lit:number[];latent:number;ratio:number;compact:number;retrieve:number};
const complete:StackState={lit:[1,1,1,1],latent:1,ratio:1,compact:1,retrieve:1};

function stack(g:Stage,s:StackState,alpha:number,withGate=true){
  if(!alpha)return;
  layers.forEach(({x,y,w,ink,zh,name},i)=>{
    const progress=s.lit[i],a=alpha*focus(progress);
    const yy=y+18*(1-progress),X=x+w;
    // The dim outlines are the future stack; only an attached layer carries text.
    if(i>0){
      for(const dx of [x+91,X-91])g.line([dx,yy+H+1,dx,y+153],ink,1.6,a*.72,false,true);
    }
    g.glass([x,yy,w,H],ink,a);
    term(g,zh,name,x+32,yy+H/2,33,alpha*progress);
    if(i===0){
      // Tiled attention reads small blocks, while the cache stores a latent row.
      const tx=1047,ty=yy+21,cell=14;
      for(let j=0;j<5;j++)for(let k=0;k<8;k++){
        const lit=j>=2&&j<=3&&k>=4&&k<=6;
        g.data([tx+k*cell,ty+j*cell,cell-2,cell-2],P.lightCyan,a*(lit?1:.20));
      }
      g.line([1194,yy+56,1256,yy+56],P.lightCyan,2,a,true);
      const xx=1273,cw=mix(27,15,s.latent);
      for(let k=0;k<8;k++)g.glass([xx+k*cw,yy+34,cw-2,47],P.lightCyan,a);
      g.tex('c_t',1545,yy+58,38,'formula',{color:P.white,a});
    }else if(i===1){
      for(let r=0;r<2;r++){
        const n=r?8:4,by=yy+20+45*r,xx=1099;
        const u=a*(r?focus(s.ratio):1);
        math(g,r?'7:1':'3:1',xx-24,by+15,26,P.white,u,'right');
        for(let k=0;k<n;k++)g.data([xx+k*43,by,38,29],k===n-1?P.cyan:P.green,u);
      }
    }else if(i===2){
      const sx=997,base=yy+78,vals=[.14,.83,.22,.13,.39,.95,.11,.55,.21,.32];
      vals.forEach((v,j)=>g.data([sx+j*21,base-66*v,15,66*v],v>.6?P.gold:P.cyan,a*focus(v>.6?1:.36)));
      if(withGate)throat(g,gateX,yy+(gateY-y),gateW,a,'Top-K',23);
    }else{
      const xx=1109,cy=yy+57;
      for(let j=0;j<6;j++){
        const X=mix(xx+j*43,xx+85+j*9,s.compact);
        const retrieve=j===2?s.retrieve:0;
        const h=mix(43,27,s.compact);
        g.glass([X,cy-h/2,Math.max(7,mix(33,8,s.compact)),h],P.gold,a);
        if(retrieve){
          trace(g,[[X,cy+19],[X,cy+32],[1377,cy+32],[1377,cy+17]],retrieve,P.gold,2,a);
          g.glass([1359,cy-17,36,34],P.gold,retrieve*a);
        }
      }
    }
  });
}

export const synthesis:Draw=(g,b)=>{
  const base=on(b,'flash',55),delta=on(b,'hybrid',49),index=on(b,'dsa',54),rl=on(b,'rl',52);
  const gather=between(b,'stack','flash'),compare=1-ease((gather-.10)/.67);
  term(g,'架构展望','Long-context stack',245,104,36);
  if(compare){
    // Start with the two mechanisms just seen: one compresses past writes;
    // the other reads selected positions out of a complete history.
    const a=compare,x=327,w=1259,by=mix(267,352,gather),cy=mix(664,592,gather);
    term(g,'全局注意力','Global attention',x,by-58,36,a);
    tape(g,x,by,w,45,a,between(b,'open','forecast'));
    selected.forEach((i,j)=>{
      const X=center(x,w,i);
      trace(g,[[X,by+47],[X,by+73],[958+(j-2)*29,by+134]],
        .28+.72*between(b,'open','forecast'),P.gold,2.3,a);
    });
    throat(g,958,by+140,218,a,'Top-K',29);
    term(g,'循环状态','Recurrent state',x,cy-52,36,a);
    const input=between(b,'open','stack');
    for(let t=0;t<4;t++){
      const xx=x+t*332;
      for(let r=0;r<3;r++)for(let c=0;c<4;c++){
        const k=(3*r+7*c+t)%10;
        g.glass([xx+c*24,cy+r*20,22,18],P.green,a*(.28+.72*clamp(4*input-t+.6*k/10)));
      }
      if(t<3)trace(g,[[xx+106,cy+28],[xx+312,cy+28]],.22+.78*clamp(input*4-t),P.green,2.6,a,4);
    }
  }
  stack(g,{lit:[.52+.48*base,delta,index,rl],latent:between(b,'latent','hybrid'),
    ratio:on(b,'mamba',38),compact:between(b,'compact','retrieve'),retrieve:on(b,'retrieve',70)},ease((gather-.24)/.76));
};
function expert(g:Stage,x:number,y:number,w:number,h:number,i:number,a:number,u:number){
  g.glass([x,y,w,h],P.green,a);
  const cy=y+h*.68;
  math(g,'FFN '+(i+1),x+w/2,y+31,32,P.white,a*u);
  // Explicit expansion and contraction of a feed-forward network.
  for(const [j,n] of [3,6,3].entries()){
    const X=x+w*(.21+j*.29),hh=7+(n-3)*3;
    for(let r=0;r<n;r++){
      const yy=cy+(r-(n-1)/2)*7.4;
      g.line([X-hh/2,yy,X+hh/2,yy],P.green,2.3,a*u);
    }
    if(j<2){
      const next=x+w*(.21+(j+1)*.29),nNext=j===0?6:3;
      for(const sign of [-1,1])g.line([X+11,cy+sign*(n-1)*3.7,next-13,cy+sign*(nNext-1)*3.7],P.green,1.25,a*u);
    }
  }
}
export function bridge(g:Stage,b:Clock):Pose[]{
  const zoom=between(b,'zoom','topk'),u=between(b,'pivot','ffn'),e=between(b,'ffn','experts');
  const away=clamp((b.frame-b.row.cues.zoom)/100);
  stack(g,complete,1-ease(away),false);
  const cx=mix(gateX,960,zoom),gy=mix(gateY,384,zoom),w=mix(gateW,346,zoom);
  // Scale the entire brass device uniformly; do not interpolate its font size.
  const mouth=new Stage(g.bilingual);
  throat(mouth,gateX,gateY,gateW,1,'Top-K',23);
  mouth.camera(w/gateW,cx-gateX,gy-gateY,[gateX,gateY]);
  const a=zoom;
  const x=mix(224,809,u),tw=mix(1472,302,u),y=182;
  // Exchange the last admitted key with a challenger as their index scores
  // cross. The integer address changes; the other four winners stay put.
  const last=selected[0],rival=last+4,cutoff=scores[last];
  const discrete=between(b,'discrete','network');
  const contender=mix(scores[rival],cutoff+.7,discrete);
  const won=clamp(.5+(contender-cutoff)*13);
  term(g,'历史位置','Token positions',224,88,36,a*(1-u));
  term(g,'当前词元','Current token',960,98,34,u,'center');
  math(g,'u',960,143,41,P.white,u);
  for(let j=0;j<M;j++){
    const cw=tw/M,px=x+j*cw,component=j%4===0;
    const z=component?1:1-u,lit=j===last?1-won:j===rival?won:chosen(j)?1:0;
    const hh=mix(47,23+((7*j/4+4)%11)*3.6,u);
    const box:[number,number,number,number]=[px+.8,y+(47-hh)/2,
      mix(cw-1.8,component?19:1,u),hh];
    g.glass(box,P.lightCyan,a*z*mix(focus(.38),1,u));
    g.glass(box,P.gold,a*z*lit*(1-u));
  }
  const duel=on(b,'discrete',32)*(1-u);
  const xx=center(x,tw,last),XX=center(x,tw,rival);
  g.line([xx-14,y-cutoff*20-5,XX+14,y-cutoff*20-5],P.gold,1.6,duel,false,true,true);
  [cutoff,contender].forEach((v,j)=>{
    g.data([(j?XX:xx)-8,y-5-v*20,16,v*20],j?P.lightCyan:P.gold,duel);
  });
  for(const [j,i] of selected.entries()){
    const addresses=i===last?[[last,1-won],[rival,won]]:[[i,1]];
    for(const [addr,light] of addresses){
      const X=center(x,tw,addr);
      trace(g,[[X,y+48],[X,254],[cx+(j-2)*w*.14,gy-12]],a,P.gold,1.8,light*a*.82*(1-u));
    }
  }
  g.line([960,y+53,960,gy-16],P.lightCyan,2.4,u,true,true);
  const routing=between(b,'route','experts');
  const slots=[0,1,2,3].map(j=>mix(708+j*168,385+j*383,e));
  for(const [j,X] of slots.entries()){
    const lit=mix(1,j===1?1:0,routing);
    const alpha=a*mix(.20,1,lit);
    const top=mix(637,605,e),bw=mix(163,246,e),hh=mix(81,139,e);
    const neck=cx+(j-1.5)*w*.14;
    trace(g,[[neck,gy+w*.18+15],[neck,506],[X,top-21],[X,top-9]],a,P.gold,2.7,alpha);
    if(e<1)g.glass([X-bw/2,top,bw,hh],P.cyan,alpha*(1-e));
    g.tex(['j_1','j_2','\\dots','j_K'][j],X,top+hh/2,31,'formula',{color:P.white,a:alpha*(1-clamp(e*3))});
    expert(g,X-bw/2,top,bw,hh,j,alpha*e,clamp((e-.48)*2.2));
    if(j===0||j===3){
      // The hard address is discrete. Gradients on the active value path
      // need not pass through the derivative of an integer index.
      const back=between(b,'adapt','hold'),keep=1-between(b,'hold','pivot');
      trace(g,[[X+16,top-12],[X+16,top-31],[neck+16,508],[neck+16,gy+w*.18+18]],back,
        P.green,2.5,a*keep,3.7);
    }
  }
  g.tex('\\frac{\\partial \\mathcal{L}}{\\partial v_j}',1473,566,28,'formula',{color:P.green,a:on(b,'adapt',32)*(1-between(b,'hold','pivot')),align:'left'});
  term(g,'离散选通','Discrete gate',960,795,36,a*(1-ease(e/.42)),'center');
  term(g,'前馈专家','Mixture of Experts',960,805,36,ease((e-.5)/.5),'center');
  return [g.pose,mouth.pose];
}
