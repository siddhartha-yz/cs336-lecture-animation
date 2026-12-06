import {Clock, Stage, P, mix, on, between, handoff, ramp, plot, text, term, credit, wire, ring, block, signed} from './ink';

function patch(g:Stage,x:number,y:number,a:number,split:number){
  // A deliberately coarsely sampled landscape. Splitting it exposes the actual image tokens.
  const rows=['bbbbobb','bbboobb','bbccbbb','bcccbcc','ccgcccc','ggggcgg'];
  const cs:Record<string,string>={b:P.blue,c:P.lightCyan,o:P.gold,g:P.green},cell=22;
  rows.forEach((row,i)=>Array.from(row).forEach((c,j)=>{
    const gap=2.8*split;
    g.data([x+j*(cell+gap),y+i*(cell+gap),cell-1,cell-1],cs[c],a);
  }));
}
export function lineage(g:Stage,b:Clock){
  const a=on(b,'enter',32),vis=on(b,'vision'),txt=on(b,'mixed'),mixing=on(b,'mix'),guard=on(b,'cure',63);
  term(g,'跨模态尺度','Modal scales',216,109,44,P.white,a);
  term(g,'图像','Patches',221,191,32,P.white,a);
  patch(g,226,245,a,mixing);
  g.rect([226+4*(22+2.8*mixing)-1,244,23,23],P.orange,3,a*vis,true);
  const vt=a*on(b,'vit',22),ce=a*(.20+.80*txt);
  wire(g,[[405,289],[441,289],[441,233],[470,233]],P.orange,2.3,vt,true);
  text(g,'ViT-22B',492,233,34,P.lightCyan,vt,'left','anchor');
  credit(g,'Dehghani et al., 2023',716,281,vt);
  term(g,'词元','Tokens',222,488,32,P.white,ce);
  block(g,[225,546,85,62],'we',P.cyan,ce,27);
  block(g,[323,546,104,62],'know',P.cyan,ce,27);
  // ViT sees image patches only. Both modalities feed the other two models.
  wire(g,[[405,339],[481,339],[481,429]],P.orange,2.7,a*(.32+.68*txt));
  wire(g,[[434,577],[481,577],[481,429]],P.cyan,2.7,ce);
  wire(g,[[481,429],[757,429]],P.white,2.7,ce,true);
  text(g,'IDEFICS',508,490,32,P.lightCyan,a*on(b,'idefics'),'left','anchor');
  text(g,'Chameleon',508,539,32,P.lightCyan,a*on(b,'chameleon'),'left','anchor');
  const base=551,vals=[.88,.28,.39,.98,.75,.32,.82,.19];
  text(g,'RMS',812,251,38,P.white,a);
  const bar=(x:number,k:number,n:number)=>{
    const dx=33;
    g.line([x-6,base,x+8*dx,base],P.axis,2,k,false,true);
    vals.forEach((v,i)=>{
      const h=mix(232*v,118,n);
      g.data([x+i*dx,base-h,23,h],v>.5?P.orange:P.cyan,k);
    });
  };
  bar(812,a*(.42+.58*vis),0);
  block(g,[1138,391,156,73],'QK-Norm',P.green,a*(.32+.68*guard),28);
  g.line([1084,429,1127,429],P.white,2.3,a,true);
  g.line([1300,429,1347,429],P.green,2.6,a,true);
  bar(1362,a*(.22+.78*mixing),guard);
  text(g,'RMS = 1',1496,306,38,P.green,a*guard,'center');
  g.line([1354,433,1632,433],P.white,1.8,a*guard,false,false,true);
  const port=on(b,'port',45);
  term(g,'语言模型','Language models',224,655,34,P.white,a*port);
  wire(g,[[1216,472],[1216,708]],P.green,2.5,a*port);
  g.line([317,708,1520,708],P.green,2.5,a*port,false,true);
  ['OLMo 2','Gemma 3 / 4','Qwen 3','Marin'].forEach((s,i)=>{
    const k=a*ramp(b,'text',32,18*i),x=317+401*i;
    g.line([x,708,x,755],P.green,2.5,k,true,true);
    text(g,s,x,797,37,P.green,k,'center','anchor');
  });
}

export function softcap(g:Stage,b:Clock){
  const a=on(b,'clear',30),cap=on(b,'cap',28),strict=on(b,'ceiling',25);
  const formula=on(b,'tanh',25),bounds=on(b,'bounds',20);
  term(g,'控输入','QK-Norm',225,139,43,P.green,a);
  const cx=420,cy=386;ring(g,cx,cy,87,P.green,a,2.4,true);
  g.line([cx-136,cy,cx+155,cy],P.axis,1.6,a,true,true);g.line([cx,cy+115,cx,cy-115],P.axis,1.6,a,true,true);
  const magn=1+.86*(1-on(b,'input',50));
  for(const [q,col,s] of [[.91,P.lightCyan,'q'],[.22,P.gold,'k']] as const){
    const x=cx+Math.cos(q)*87*magn,y=cy-Math.sin(q)*87*magn;
    g.line([cx,cy,x,y],col,4,a,true,true);text(g,s,x+9,y-11,33,col,a);
  }
  g.tex('\\frac{Q K^\\top}{\\sqrt{d}}',cx,546,38,'formula',{color:P.white,a,align:'center'});
  wire(g,[[611,385],[736,385]],P.white,2.4,a,true);
  const models=[['Gemma 2','Attention cap','g2'],['Gemma 3','QK-Norm','g3'],['Gemma 4 E2B','Output cap','g4']] as const;
  models.forEach(([model,loc,k],i)=>{
    const y=656+i*67,show=a*on(b,k,25);
    text(g,model,228,y,31,P.white,show,'left','anchor');
    text(g,loc,503,y,29,i===1?P.green:P.purple,show,'left','anchor');
  });
  const x0=1245,y0=470,w=412,h=173,xmax=3.35;
  term(g,'控打分','Soft-capping',813,139,43,P.purple,a*(.26+.74*cap));
  g.tex('y = c \\cdot \\tanh(x / c)',1694,222,46,'formula',{color:P.white,a:a*(.20+.80*cap),align:'right',write:on(b,'tanh',36)});
  g.line([x0-w-20,y0,x0+w+34,y0],P.axis,2,a,true,true);
  g.line([x0,y0+h+64,x0,y0-h-34],P.axis,2,a,true,true);
  g.tex('x',x0+w+24,y0+29,31,'formula',{color:P.white,a,align:'center'});
  for(const side of [-1,1]){
    const y=y0-side*h;
    g.line([x0-w,y,x0+w+13,y],P.coral,2.3,a*(.18+.82*strict),false,false,true);
    g.tex(side>0?'+c':'-c',x0-w-13,y,28,'formula',{color:P.coral,a,align:'right'});
  }
  g.path(plot(96,t=>{const z=mix(-xmax,xmax,t);return [x0+w*z/xmax,y0-h*Math.tanh(z)]}),P.purple,4.6,a*(.30+.70*cap),true);
  const z=.12+1.25*between(b,'cap','input')-4.37*between(b,'input','divide')+6*between(b,'divide','bounds');
  const value=Math.tanh(z),px=x0+w*z/xmax,py=y0-h*value;
  g.line([px,y0,px,py],P.gold,2.2,a*cap,false,false,true);
  g.line([x0,py,px,py],P.lightCyan,1.5,a*cap,false,false,true);
  g.dot(px,y0,5,P.white,a*cap,true);g.dot(px,py,9,P.gold,a*cap,true);
  g.tex('x/c = '+signed(z,2).replace('−','-'),949,755,35,'formula',{color:P.gold,a:a*cap,align:'left'});
  g.tex('y/c = '+signed(value,3).replace('−','-'),1363,755,35,'formula',{color:P.lightCyan,a:a*cap,align:'left'});
  g.tex('-c < y < +c',1308,835,35,'formula',{color:P.purple,a:a*bounds*formula,align:'center'});
}

// Rybakov et al., arXiv:2410.16682, Tables 3 & 4. The LR stress test and
// the perplexity measurements are different experiments, not a single optimum.
const methods=[
  {name:'QK norm',ppl:10.84,lr:'0.040',ink:P.green},
  {name:'Baseline',ppl:11.19,lr:'0.006',ink:P.lightCyan},
  {name:'Soft cap',ppl:11.24,lr:'0.040',ink:P.orange},
] as const;
export function ablation(g:Stage,b:Clock){
  const a=on(b,'enter',29),plate=handoff(b,'paper',34,12),cap=on(b,'comparison',22),qk=on(b,'qknorm',24);
  const swap=handoff(b,'gain',28),ceiling=on(b,'gap',20)*swap.out,lr=on(b,'lr',27);
  const pre=a*plate.out,paper=plate.into;
  term(g,'对照实验','Ablation',225,305,52,P.white,pre);
  text(g,'QK-Norm',229,415,53,P.green,pre);
  g.tex('c \\cdot \\tanh(x/c)',229,511,50,'formula',{color:P.purple,a:pre,align:'left'});
  if(paper>0){
    g.paper([200,175,708,515],paper);
    const px=237,inner=872;
    text(g,'Methods of Improving',px,241,43,P.bg,paper,'left','source');
    text(g,'LLM Training Stability',px,299,43,P.bg,paper,'left','source');
    text(g,'830M   /   0.2T tokens   /   LR = 0.0003',px,364,27,P.bg,paper);
    g.line([px,405,inner,405],P.bg,1.4,paper);
    const cols=[348,566,783];
    const ix=[1,2,0]; // preserve column order of the source table excerpt
    ix.forEach((j,i)=>{
      text(g,['bf16 baseline','soft cap','QK norm'][i],cols[i],449,27,P.bg,paper,'center','source');
      text(g,methods[j].ppl.toFixed(2),cols[i],517,43,P.bg,paper,'center','number');
    });
    g.line([px,478,inner,478],P.bg,1,paper);
    g.line([px,557,inner,557],P.bg,1.5,paper);
    text(g,'PPL    /    95% CI ±0.10',px,603,25,P.bg,paper);
    g.text('Rybakov et al., NVIDIA, 2024',inner,657,18,'source',{color:P.bg,a:paper,align:'right',font:'serif'});
  }
  term(g,'验证困惑度','PPL ↓',978,154,42,P.white,a);
  text(g,'95% CI',1690,168,26,P.white,a,'right');
  const center=438,sc=511,cy=(v:number)=>center-(v-11.19)*sc;
  g.line([990,center,1697,center],P.lightCyan,2.3,a,false,true,true);
  methods.forEach((m,i)=>{
    const xx=1092+243*i,show=a*(i===0?qk:i===2?cap:1);
    const yy=mix(center,cy(m.ppl),i===0?qk:i===2?cap:1);
    if(i!==1&&Math.abs(yy-center)>.05)g.data([xx-36,Math.min(yy,center),72,Math.abs(yy-center)],m.ink,show);
    g.line([xx,yy-sc*.1,xx,yy+sc*.1],P.white,2.6,show,false,true);
    for(const s of [-1,1])g.line([xx-14,yy+s*sc*.1,xx+14,yy+s*sc*.1],P.white,2.6,show);
    g.dot(xx,yy,7,m.ink,show,true);
    text(g,m.ppl.toFixed(2),i===0?xx+52:xx,i===0?yy:yy-sc*.1-33,36,m.ink,show,i===0?'left':'center','number');
    text(g,m.name,xx,726,30,m.ink,a*(.50+.50*(i===0?qk:i===2?cap:1)),'center','anchor');
    text(g,m.lr,xx,809,30,P.white,a*lr,'center','number');
  });
  term(g,'最高收敛学习率','Max tested LR',898,809,28,P.white,a*lr,'right');
  g.tex('|s_i - s_j| < 2c',548,784,42,'formula',{color:P.purple,a:paper*ceiling,align:'center'});
  g.tex('\\gamma_q ,\\; \\gamma_k',550,784,43,'formula',{color:P.green,a:paper*swap.into*(1-lr),align:'center'});
}
