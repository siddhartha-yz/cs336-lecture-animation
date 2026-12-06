import {Stage, Clock, P, ease, mix, at, during, txt, mono, ref, dot, line, span, tick,
  curve, dim, logX, type Pt, type Ink} from './marks';
import {ffnSweep} from './measurements';

const lo=245, hi=1675, railY=675;
const lin=(v:number)=>mix(lo,hi,(v-1)/5);
const log=(v:number)=>logX(v,1,100,lo,hi-lo);

export function config(g:Stage,b:Clock) {
  const chapter=1-at(b,'chapterOut',30), opening=at(b,'open',30);
  if(chapter>0) {
    txt(g,'第五幕',960,246,36,P.gold,chapter*opening,'center','format',opening);
    txt(g,'超参数盆地与权重衰减之谜',960,390,68,P.white,chapter,'center','format',opening);
    txt(g,'Hyperparameter Basins & the Weight Decay Paradox',960,489,36,P.white,chapter*opening);
    // A shallow basin seeds the horizontal search rails in the following shot.
    curve(g,t=>[638+644*t,583+56*(1-(2*t-1)**4)],opening,P.cyan,3,chapter);
    for(let i=0;i<5;i++) {
      const t=mix(.08+i*.21,.34+i*.08,at(b,'open',190));
      dot(g,638+644*t,583+56*(1-(2*t-1)**4),6,P.gold,chapter);
    }
  }
  const a=at(b,'config',45); if(!a)return;
  const left=230, right=1690, y=181, bottom=748;
  g.glass([left,y,right-left,bottom-y],P.cyan,a*.35/.38);
  g.rect([left,y,right-left,bottom-y],P.cyan,2,a,true);
  mono(g,'TransformerConfig',left+55,245,46,a);
  txt(g,'配置实例化 · Model instantiation',left+56,315,27,P.white,a,'left','anchor',a);
  line(g,958,245,958,695,P.lightCyan,a*.5,1);
  const keys=['d_ff / d_model','n_heads × d_head','d_model / n_layers','vocab_size','weight_decay'];
  const events=['ffn','heads','shape','vocab','decay'];
  const gather=at(b,'cluster',76);
  txt(g,'搜索空间 · Search space',1015,273,30,P.white,a*(1-at(b,'cluster',22)),'left');
  txt(g,'行业收敛带 · Industry consensus',1015,273,30,P.gold,a*at(b,'cluster',31,22),'left','anchor',at(b,'cluster',31,22));
  keys.forEach((key,i)=>{
    const Y=391+65*i, u=at(b,events[i],26);
    const current=i===4?u:u*(1-at(b,events[i+1],24));
    mono(g,key,left+71,Y,32,a*(.42+.58*Math.max(current,gather)));
    line(g,1015,Y,1618,Y,P.white,a*.24,1.4);
    const target=.32+.075*i;
    const band=1015+603*target;
    if(gather>0)g.data([band-8,Y-15,16,30],P.gold,a*gather*.84);
    for(let j=0;j<19;j++) {
      const orig=((j*11+i*5)%19+.5)/19;
      const end=target+.038*Math.sin(j*2.4+i);
      const offset=Math.sin(j*1.71+i)*19;
      const X=1015+603*mix(orig,end,gather), Y1=Y+mix(offset,offset*.28,gather);
      const r=3.5+(j%4)*.45;
      dot(g,X,Y1,r,P.lightCyan,a*(1-gather)*(.2+.66*current));
      dot(g,X,Y1,r,P.gold,a*gather);
    }
    if(current>.02)line(g,left+34,Y-10,left+34,Y+10,P.gold,current,4);
  });
}

function metric(g:Stage,a=1) {
  dim(g,'d','ff',247,181,a); txt(g,'/',319,184,50,P.white,a); dim(g,'d','model',352,181,a);
}
function ratioRail(g:Stage,a=1) { line(g,lo,railY,hi+12,railY,P.axis,a,2,false,true); }
function post(g:Stage,x:number,h:number,w:number,color:Ink,u:number,a=1) {
  if(u>0 && h>0) g.data([x-w/2,railY-h*u,w,h*u],color,a);
}

export function ffn(g:Stage,b:Clock) {
  const a=at(b,'open',34), base=at(b,'classic',35), gate=at(b,'gated',38),
    budget=at(b,'convert',40), band=at(b,'band',42), llama=at(b,'llama',28),
    tilt=at(b,'tilt',40), result=at(b,'result',32);
  metric(g,a); ratioRail(g,a); [1,2,3,4,5,6].forEach(v=>tick(g,lin(v),railY,v+'×',a));
  txt(g,'前馈宽度 · FFN width',245,104,33,P.lightCyan,a,'left','anchor',a);
  // At fixed parameter count, two wide rectangles and three narrower ones
  // have exactly the same total area. The third rectangle grows as the three shrink.
  const start=1025, unit=230, gap=32, h=43;
  const strips=[P.cyan,P.cyan,P.green] as const;
  for(let i=0;i<3;i++){
    const w=unit*mix(1,2/3,budget)*(i===2?gate:1);
    const X=start+i*(unit*mix(1,2/3,budget)+gap);
    if(w>0)g.data([X,184,w,h],strips[i],a*(i===2?gate:1));
  }
  g.tex('2 \\times 4d^2',start,121,31,'formula',{color:P.white,a:a*(1-budget),align:'left'});
  g.tex('2 \\times 4d^2 = 3 \\times \\tfrac{8}{3} d^2',start,121,31,'formula',{color:P.white,a:budget,align:'left'});
  post(g,lin(4),242,40,P.cyan,base);
  txt(g,'4.0×',lin(4),373,66,P.cyan,base);
  txt(g,'Vaswani · GPT-3',lin(4),435-20,24,P.white,base);
  // A horizontal band carries the range, not a point estimate disguised as a bar.
  post(g,(lin(2.5)+lin(8/3))/2,131,lin(8/3)-lin(2.5),P.green,band);
  const transit=at(b,'convert',70);
  if(transit>0 && band<1){
    const x=mix(lin(4),lin(8/3),transit);
    line(g,x,500,x,654,P.green,.72,2,true); dot(g,x,500,8,P.green);
  }
  txt(g,'2.5–2.67×',lin(2.58)-18,464,50,P.green,band);
  txt(g,'PaLM · Qwen · OLMo',lin(2.58)-18,511,23,P.white,band);
  txt(g,'× 2/3',829,333,36,P.green,budget*(1-llama));
  post(g,lin(3.5),332,32,P.gold,result);
  if(llama>0) {
    const source=lin(8/3)+4,target=lin(3.5)-19;
    curve(g,t=>[mix(source,target,t),mix(612,584,t)-48*Math.sin(t*Math.PI)],tilt,P.gold,2.8,.86,true);
    txt(g,'× 1.33',lin(3.07),632,28,P.gold,tilt);
  }
  txt(g,'≈ 3.5×',lin(3.5),271,50,P.gold,result);
  txt(g,'LLaMA 2 · 70B',lin(3.5),314,24,P.white,result);
  txt(g,'非门控 · MLP',lo,803,29,P.cyan,base*(1-gate),'left','anchor',base);
  txt(g,'门控折算 · GLU',lo,803,29,P.green,gate*(1-llama),'left','anchor',gate);
  txt(g,'容量倾斜 · Attention → MLP',lo,803,29,P.gold,llama,'left','anchor',llama);
}

export function t5(g:Stage,b:Clock) {
  const a=at(b,'open',28), stretch=at(b,'scale',70), old=at(b,'original',42),
    high=at(b,'sixtyFour',48), mat=at(b,'matmul',65), back=at(b,'release',40),
    land=at(b,'home',31);
  metric(g); ratioRail(g);
  const X=(v:number)=>mix(lin(v),log(v),stretch);
  [1,2,3,4,5,6].forEach(v=>tick(g,X(v),railY,v+'×',1-stretch));
  [1,10,100].forEach(v=>tick(g,log(v),railY,v+'×',stretch));
  const x0=X(2.5),x1=X(4);
  g.data([x0,railY-22,x1-x0,22],P.green,.92);
  const recede=1-stretch, names=1-at(b,'scale',18,-18);
  post(g,X(4),242*recede,40,P.cyan,recede);
  post(g,X(3.5),332*recede,32,P.gold,recede);
  txt(g,'4.0×',X(4),373,66,P.cyan,names);
  txt(g,'≈ 3.5×',X(3.5),271,50,P.gold,names);
  txt(g,'2.5–4×',x0,railY-65,42,P.green,a*(1-back),'left');
  txt(g,'行业簇 · Consensus',x0,778,27,P.white,a,'left','anchor',a);
  if(old) {
    const x=log(64), w=133, h=mix(26,351,high);
    post(g,x,h,w,P.orange,old);
    // The highlighted rectangle really has rows and columns; a growing tiled
    // multiplication occupies more of it as the utilization rationale is spoken.
    for(let j=1;j<=7;j++)line(g,x-w/2+j*w/8,railY-h,x-w/2+j*w/8,railY,P.white,mat*.56,1);
    for(let j=1;j<=15;j++)line(g,x-w/2,railY-h*j/16,x+w/2,railY-h*j/16,P.white,mat*.56,1);
    const sweep=during(b,'matmul','release');
    if(sweep>0 && sweep<1) {
      // Sweep a tile front across the one large multiplication.
      for(let i=0;i<8;i++)for(let j=0;j<16;j++){
        const near=Math.max(0,1-Math.abs(sweep*30-i-j-2)/2.4);
        if(near)g.data([x-w/2+i*w/8+1,railY-h+j*h/16+1,w/8-2,h/16-2],P.gold,near*mat*.88);
      }
    }
    txt(g,'64×',x,242,76,P.orange,high);
    txt(g,'Original T5 · 11B',x,308-11,25,P.white,old);
    txt(g,'65,536 / 1,024',x,777,31,P.white,high,'center','formula');
    txt(g,'矩阵乘 · MatMul / MFU',x-158,493,25,P.white,mat*(1-back),'right','anchor',mat);
  }
  const r=during(b,'return','home'), jump=ease(r);
  const arc=(t:number):Pt=>[mix(log(64)-68,log(2.5),t),mix(363,617,t)-208*Math.sin(Math.PI*t)];
  curve(g,arc,jump,P.gold,3.4,back,true);
  if(back && jump>0){const [x,y]=arc(jump);dot(g,x,y,8,P.gold,back);}
  post(g,log(2.5),55,25,P.green,land);
  txt(g,'T5 v1.1 · XXL',x0-26,501,31,P.white,back,'right');
  txt(g,'2.5×',x0-26,571,64,P.green,land,'right');
}

export function basin(g:Stage,b:Clock) {
  const a=at(b,'open',27), chart=at(b,'paper',40), scan=at(b,'scan',64),
    flat=ease(during(b,'flat','ten')), still=at(b,'bottom',45), wall=at(b,'wall',80),
    beyond=at(b,'rise',55);
  const beforeChart=1-at(b,'paper',18,-18);
  if(beforeChart>0) {
    const scale=beforeChart;
    metric(g,scale); ratioRail(g,scale);
    [1,10,100].forEach(v=>tick(g,log(v),railY,v+'×',scale));
    const band=log(4)-log(2.5);
    g.data([log(2.5),railY-18,band,18],P.green,scale);
    const ratios=[2.5,8/3,3.5,4], keys=['ratioA','ratioB','ratioC','ratioD'];
    ratios.forEach((r,i)=>{
      const u=at(b,keys[i],17);
      line(g,log(r),railY-17,log(r),railY-57,P.gold,u*scale);
      dot(g,log(r),railY-58,5.5,P.gold,u*scale);
      txt(g,['2.5','2.67','3.5','4'][i]+'×',335+133*i,481,41,P.green,u*scale);
    });
    span(g,log(2.5),log(4),railY-93,P.green,scale);
    const f=at(b,'extreme',21);
    post(g,log(64),310,96,P.orange,1,scale*(.18+.82*f));
    txt(g,'64×',log(64),301,65,P.orange,scale*(.25+.75*f));
    txt(g,'ΔLoss?',960,306,60,P.white,at(b,'open',27,20)*scale,'center','formula');
  }
  if(!chart)return;
  // Redraw the original 50M panel on glass, including its two
  // separate head controls. The lecture's 64–100× extension belongs outside it.
  {
    g.glass([158,173,699,570],P.cyan,chart);
    txt(g,'Feed-forward ratio',204,228,37,P.white,chart,'left');
    txt(g,'50M parameters',204,283,24,P.white,chart,'left');
    const x=(r:number)=>logX(r,.45,45,277,516), y=(pct:number)=>611-pct*29;
    [0,4,8].forEach(n=>{
      line(g,262,y(n),801,y(n),P.axis,chart,1);
      txt(g,n+'%',245,y(n),21,P.white,chart,'right');
    });
    line(g,262,337,262,611,P.axis,chart,1.5);
    line(g,262,611,801,611,P.axis,chart,1.5);
    [1,4,10,40].forEach(n=>{
      line(g,x(n),611,x(n),619,P.axis,chart,1);txt(g,String(n),x(n),642,22,P.white,chart);
    });
    txt(g,'Loss increase',285,343,22,P.white,chart,'left');
    const colors=[P.lightCyan,P.gold] as const;
    ffnSweep.forEach((s,i)=>{
      const pts=s.map(([r,p]):Pt=>[x(r),y(p)]);
      g.path(pts,colors[i],2.5,chart,true);
      pts.forEach(([cx,cy])=>{
        if(i===0)dot(g,cx,cy,4.5,colors[i],chart);
        else {line(g,cx-5,cy-5,cx+5,cy+5,colors[i],chart);line(g,cx-5,cy+5,cx+5,cy-5,colors[i],chart);}
      });
    });
    txt(g,'d / H = 64',301,395,22,colors[0],chart,'left','formula');
    txt(g,'H = 8',301,434,22,colors[1],chart,'left','formula');
    ref(g,'Kaplan et al., 2020',821,707,chart);
  }
  const basinStart=g.items.length;
  const x=(r:number)=>logX(r,1,100,985,749);
  const Y=649, base=(r:number)=>Y-5-4*(Math.log(r/2.8)**2);
  txt(g,'验证损失 · Validation loss',978,168,34,P.white,a,'left','anchor',a);
  line(g,971,Y+16,1751,Y+16,P.axis,a,2,false,true);
  line(g,971,Y+16,971,248,P.axis,a,2,false,true);
  [1,10,100].forEach(v=>tick(g,x(v),Y+16,v+'×',a));
  const selected=[2.5,8/3,3.5,4];
  selected.forEach((r,i)=>{
    const u=at(b,['ratioA','ratioB','ratioC','ratioD'][i],18);
    line(g,x(r),Y+13,x(r),Y-20,P.green,u*.6,2);
    dot(g,x(r),base(r),6.5,P.gold,u);
  });
  txt(g,'2.5 · 2.67 · 3.5 · 4',1194,780,28,P.gold,a);
  if(flat>0){
    g.data([x(1),Y+2,(x(10)-x(1))*flat,12],P.green,flat);
    curve(g,t=>[x(10**t),base(10**t)],flat,P.green,4);
    txt(g,'ΔLoss ≈ 0',1164,546,49,P.green,still);
  }
  const right=(t:number):Pt=>[x(10**(1+t)),base(10)-90*t-259*t*t];
  curve(g,t=>right(.60206*t),wall,P.coral,4);
  curve(g,t=>right(.60206+.39794*t),beyond,P.coral,4,1,true);
  if(wall>0) {const [cx,cy]=right(.60206*wall); dot(g,cx,cy,6,P.coral,wall);}
  txt(g,'1× – 10×',1164,461,46,P.green,at(b,'ten',27));
  txt(g,'64×',x(64),774,27,P.coral,beyond);
  txt(g,'平坦盆地 · Flat basin',978,214,25,P.lightCyan,scan,'left','anchor',scan);
  for(let i=basinStart;i<g.items.length;i++)g.items[i].a*=chart;
}
