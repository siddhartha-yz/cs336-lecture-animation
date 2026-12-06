import {P,type Painter,type Stage,type Pt,clamp,ease,mix,on,travel,focus,
  text,term,chip,packet,trace,designAxes,source} from './ink';

const displayed=[1,2,3,4,61,62,63,64];
const rowY=(i:number)=>218+i*61+(i>=4?27:0);

export const counterfactual:Painter=(g,b)=>{
  const train=on(b,'train'),all=on(b,'all',28)*(1-on(b,'instead',28));
  const cost=on(b,'price')*(1-on(b,'instead',22)),single=on(b,'choose',16);
  const unseen=on(b,'blind',24),grad=on(b,'gradient',25);
  text(g,'训练期稀疏',192,108,49,P.white,1,'left','anchor','serif');
  text(g,'Sparse in training',194,174,37,P.white,1,'left','anchor');
  text(g,'N = 64',886,136,44,P.white,focus(on(b,'sixtyfour'),.5));
  const ry=424;
  chip(g,'u',230,ry,98,80,P.cyan,1,46);
  g.line([290,ry,394,ry],P.lightCyan,3,1,true,true);
  chip(g,'Router',502,ry,191,90,P.gold,1,37);
  text(g,'Training token',234,ry+88,28,P.lightCyan,1,'center','anchor');
  // The dashed alternative slots have no observed output; zero describes
  // the *expert weights' task gradient on this token*, not every router logit.
  const edgeStart:Pt=[601,ry],slotX=807,slotW=202;
  displayed.forEach((n,i)=>{
    const yy=rowY(i),chosen=i===2;
    const strength=chosen?focus(Math.max(train,single),.63):mix(.16,1,all);
    const path:Pt[]=[edgeStart,[666,ry],[741,yy],[slotX-10,yy]];
    trace(g,path,1,chosen?P.gold:(all>.01?P.coral:P.gold),strength,chosen?3:1.8,0,!chosen&&all<.01);
    const fill=chosen?P.green:P.blue;
    g.glass([slotX,yy-23,slotW,46],fill,strength);
    text(g,'E'+n,slotX+37,yy,28,P.white,strength,'center','anchor');
    for(let j=0;j<5;j++)g.data([slotX+77+j*21,yy-13,15,26],chosen?P.green:P.cyan,strength);
    if(chosen){
      packet(g,path,travel(b,'instead','choose'),P.gold,1,8);
      const recv:Pt[]=[[slotX-5,yy+18],[749,yy+18],[680,ry+31],[602,ry+31]];
      trace(g,recv,single,P.green,1,3);
      g.line([631,ry+31,604,ry+31],P.green,3,single,true,true);
      packet(g,recv,travel(b,'gradient','route'),P.green,grad,8);
    }
    if(chosen||all>.005){
      g.line([slotX+slotW+8,yy,1204,yy],chosen?P.green:P.coral,3,chosen?1:all,true,true);
      g.tex(`\\operatorname{FFN}_{${chosen?3:n}}(u)`,1240,yy,chosen?34:28,'formula',{color:chosen?P.green:P.coral,a:chosen?1:all,align:'left'});
    }
    if(!chosen){
      const level=mix(.18,.88,unseen)*(1-all);
      g.line([slotX+slotW+7,yy,1204,yy],P.axis,1.7,level,false,true,true);
      g.rect([1223,yy-19,327,38],P.gold,1.5,level,true,true);
      text(g,'?',1387,yy,29,P.gold,level);
    }
  });
  for(let j=0;j<3;j++)g.dot(904,439+j*6,1.65,P.white,.77);
  text(g,'64× FFN FLOPs',413,253,46,P.coral,cost);
  text(g,'K = 1',488,532,54,P.gold,single);
  text(g,'64 − K',1401,135,50,P.gold,on(b,'rest'));
  term(g,'反事实盲区','Missing counterfactuals',1429,719,31,P.gold,unseen,'center');
  g.tex('\\frac{\\partial \\mathcal{L}}{\\partial \\theta_i} = 0',1428,778,32,'formula',{color:P.white,a:unseen});
  term(g,'如何学习路由？','How to route?',661,756,37,P.white,on(b,'who',25),'center',on(b,'who',25));
  // x=960, y=836 stays clear for the shared post-speech clock.
};

// Same six tokens and same affinity ordering on both sides of the edit.
const tokens=['def','f','(','x',')',':'];
const affinities=[[9,8,3,1],[8,7,3,2],[5,9,7,2],[7,8,5,6],[3,9,8,4],[2,4,3,2]];
type Edge=[token:number,expert:number];
const descending=(vals:number[])=>vals.map((_,i)=>i).sort((i,j)=>vals[j]-vals[i]||i-j);
const byToken:Edge[]=affinities.flatMap((v,t)=>descending(v).slice(0,2).map((e):Edge=>[t,e]));
const byExpert:Edge[]=[0,1,2,3].flatMap(e=>descending(affinities.map(v=>v[e])).slice(0,3).map((t):Edge=>[t,e]));
// Solve this tiny capacitated b-matching once: two edges/token, three/expert.
function optimalEdges():Edge[]{
  let best=-Infinity,solution:Edge[]=[];
  const left=[3,3,3,3],chosen:Edge[]=[];
  const assign=(t:number,score:number)=>{
    if(t===tokens.length){if(score>best){best=score;solution=chosen.slice();}return;}
    for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){
      if(!left[i]||!left[j])continue;
      left[i]--;left[j]--;chosen.push([t,i],[t,j]);
      assign(t+1,score+affinities[t][i]+affinities[t][j]);
      chosen.splice(-2);left[i]++;left[j]++;
    }
  };
  assign(0,0);return solution;
}
const matchings=[byToken,byExpert,optimalEdges()];
const cx=[376,953,1517],typeNames=['Token choice','Expert choice','Linear assignment'];
const zhNames=['词元选专家','专家选词元','全局指派'];
const inks=[P.cyan,P.green,P.purple];
const ty=(t:number)=>345+t*62,ey=(e:number)=>360+e*92;

type NetworkStyle={alpha:number;progress:number;color:string;future?:number;guide?:number;footer?:number};
function network(g:Stage,which:number,opts:NetworkStyle){
  const {alpha,progress,color,future=0,guide=0,footer=1}=opts;
  if(alpha<=0)return;
  const center=cx[which],x0=center-142,x1=center+124;
  const edges=matchings[which];
  term(g,zhNames[which],typeNames[which],center,235,35,P.white,alpha,'center');
  const left=x0+44,right=x1-47;
  if(which===2){
    for(let t=0;t<6;t++)for(let e=0;e<4;e++)
      g.line([left,ty(t),right,ey(e)],color,1.3,.20*alpha,false,true);
  }
  edges.forEach(([t,e],i)=>{
    const reverse=which===1;
    const start:Pt=reverse?[right,ey(e)]:[left,ty(t)];
    const end:Pt=reverse?[left,ty(t)]:[right,ey(e)];
    const p=clamp(progress*1.40-i/(edges.length-1)*.40);
    const a=alpha*(t>1?mix(1,.08,future):1);
    const [x,y]=[mix(start[0],end[0],p),mix(start[1],end[1],p)];
    if(p>0)g.line([...start,x,y],color,which===2?2:2.65,a*clamp(p*14),true,true);
    if(p>0&&p<1)g.dot(x,y,4.5,P.white,a);
  });
  for(let t=0;t<6;t++){
    const a=alpha*(t>1?mix(1,.14,future):1);
    chip(g,tokens[t],x0,ty(t),73,43,P.cyan,a,26);
  }
  for(let e=0;e<4;e++){
    const count=edges.filter(([,j])=>j===e).length;
    g.glass([x1-37,ey(e)-23,74,46],color,alpha);
    text(g,'E'+(e+1),x1,ey(e),27,P.white,alpha);
    // Tally marks visualize the actual load, including an empty column.
    for(let k=0;k<count;k++)g.data([x1+47+k*6,ey(e)+8-k*3,4,7+k*3],color,alpha*progress);
  }
  if(future>0){
    const y=(ty(1)+ty(2))/2;
    g.line([x0-55,y,x0+62,y],P.coral,3.5,alpha*future,false,true);
    text(g,'t',x0-56,ty(1),25,P.coral,alpha*future,'right');
    text(g,'t + 1',x0-55,ty(2),24,P.coral,alpha*future,'right');
  }
  if(which===2) g.tex('\\max \\sum a_{ti} s_{ti}',center,722,30,'formula',{color,a:alpha*progress*footer});
  else text(g,which===0?'Top-2 / token':'3 tokens / expert',center,722,32,color,alpha*progress*footer);
  if(guide>0)g.tex('\\text{Hungarian} \\cdot O(T^3)',center,782,27,'formula',{color,a:guide*alpha});
}

export const assignments:Painter=(g,b)=>{
  const first=on(b,'first');
  designAxes(g,[mix(.45,1,first),on(b,'sizing')*(1-first)*.63,on(b,'dynamics')*(1-first)*.63],
    focus(on(b,'axes'),.75));
  const t=on(b,'token'),e=on(b,'expert'),l=on(b,'global');
  const levels=[mix(focus(t,.34),.66,e),mix(focus(e,.28),.70,l),focus(l,.27)];
  const inksByCue=[travel(b,'token','picks'),travel(b,'expert','quota'),travel(b,'global','match')];
  for(let i=0;i<3;i++)network(g,i,{alpha:levels[i],progress:inksByCue[i],color:inks[i]});
  g.tex('a_{ti} \\in \\{0, 1\\}',cx[2],789,28,'formula',{color:P.purple,a:on(b,'optimum')});
};

function bars(g:Stage,cx:number,title:string,values:[number,number],max:number,labels:[string,string],a:number){
  const y=665,h=253;
  text(g,title,cx,345,35,P.white,a,'center','anchor');
  g.line([cx-143,y,cx+143,y],P.axis,2.2,a,false,true);
  for(let i=0;i<2;i++){
    const x=cx+(i===0?-67:67),height=h*values[i]/max*a,c=i===0?P.gold:P.green;
    if(height>0)g.data([x-35,y-height,70,height],c,a);
    text(g,labels[i],x,y-height-33,33,c,a,'center','number');
    text(g,i?'EC':'TC',x,y+34,27,P.white,a,'center','anchor');
  }
}
export const consensus:Painter=(g,b)=>{
  const cost=on(b,'cost',26),causal=on(b,'causal',28),future=on(b,'future',25);
  const cmp=on(b,'compare',38),tok=on(b,'token'), gold=on(b,'loss');
  designAxes(g,[1,0,0],1-.80*cmp);
  network(g,0,{alpha:1,progress:1,color:gold>.5?P.gold:P.cyan});
  network(g,1,{alpha:1-cmp,progress:1,color:P.green,future,footer:1-causal});
  network(g,2,{alpha:mix(1,.17,cost)*(1-cmp),progress:1,color:P.purple,guide:on(b,'solve')});
  term(g,'未来词元','Future tokens',cx[1],722,30,P.coral,future*(1-cmp),'center');
  text(g,'OLMoE',1250,206,59,P.white,cmp,'center','anchor');
  text(g,'200B tokens  /  8 experts',1250,273,30,P.white,cmp,'center','anchor');
  // OLMoE Fig. 7, near 200B tokens. Downstream mean is HellaSwag and MMLU Var.
  // Rounded readouts; zero baseline on both pairs of bars.
  bars(g,1009,'C4 loss ↓',[2.71,2.80],3.1,['≈2.7','≈2.8'],on(b,'loss',23));
  bars(g,1488,'Two-task mean ↑',[44.5,41.8],50,['≈45%','≈42%'],on(b,'scores',23));
  text(g,'HellaSwag / MMLU Var',1488,753,25,P.white,on(b,'scores'));
  text(g,'TC = Token choice      EC = Expert choice',1195,814,25,P.white,cmp);
  source(g,'Muennighoff et al., 2024',1732,853,cmp);
  term(g,'逐词生成','Causal decoding',cx[0],795,30,P.gold,on(b,'top')*tok,'center');
};
