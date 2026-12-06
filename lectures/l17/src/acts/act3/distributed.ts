import {Clock, Stage, mix, ease} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {heading, keys, type Point} from './drawing';

const imageRanges=['I₁…I₄','I₅…I₈','I₉…I₁₂','I₁₃…I₁₆'];
const textRanges=['T₁…T₄','T₅…T₈','T₉…T₁₂','T₁₃…T₁₆'];

export function missing(g: Stage,b: Clock) {
  const local=b.fade('local',.8),remote=b.fade('remote',.95),limit=b.fade('limit');
  // Keep the entire two-clause question on a single top line during the silent hold.
  const question=b.row.captions.slice(-2).map(c=>c[2]).join('');
  g.text('数据并行',225,107,41,'anchor',{align:'left',a:ease(1-2*limit)});
  g.text(question,960,107,27,'question',{a:ease(2*limit-1)});
  g.text('设备',330,203,27,'anchor');
  g.text('驻留图像',575,203,27,'anchor');
  for(let c=0;c<4;c++){
    g.text(textRanges[c],849+231*c,203,31,'formula',{a:.31+.69*b.fade('text')});
  }
  for(let r=0;r<4;r++){
    const y=247+99*r,active=r===0;
    g.glass([226,y,210,76],active?P.cyan:P.blue,active?1:.50);
    g.text('Device '+(r+1),331,y+38,30,'formula');
    g.text(imageRanges[r],575,y+38,31,'formula',{color:P.cyan,a:.31+.69*b.fade('images')});
    for(let c=0;c<4;c++){
      const x=750+231*c;
      if(r===c){
        const done=active?local:.26*b.fade('devices');
        g.glass([x,y,198,76],P.green,.17+.07*b.fade('loss')+.76*done);
        // Each local block contains both the true pairs and local negatives.
        for(let j=0;j<4;j++) for(let i=0;i<4;i++)
          g.dot(x+57+28*i,y+14+16*j,4.4,i===j?P.green:P.coral,(.12+.76*done)*(i===j?.62+.38*b.fade('diagonal'):1));
      } else {
        g.rect([x,y,198,76],active?P.purple:P.axis,2,active?.34+.66*remote:.16+.16*b.fade('owners'),false,true);
        if(active)g.text('?',x+99,y+38,37,'question',{color:P.gold,a:remote*(.48+.52*b.fade('ask'))});
      }
    }
  }
  g.line([751,656,1642,656],P.gold,2,limit,false,true);
  g.text('避免单卡存放完整 N × N',1195,699,29,'formula',{color:P.gold,a:limit});
  keys(g,[['本地先算 · Local Block I₁..I₄ × T₁..T₄',P.green,local],
    ['缺席文本 · Remote Blocks T₅..T₁₆',P.purple,remote],
    ['显存红线 · Never Materialize Full N×N',P.gold,limit]],765);
}

const orbit=(angle: number):Point=>[960+370*Math.cos(angle),433+126*Math.sin(angle)];
export function ring(g: Stage,b: Clock) {
  const route=b.fade('ring'),pin=b.fade('pinned'),a=b.fade('passA',1.2),
    c=b.fade('passB',1.1),d=b.fade('passC',1.25);
  g.paper([200,139,1520,600]);
  g.text('Fig. 1',238,189,37,'source',{align:'left',color:P.bg});
  g.text('文本分块轮传',238,239,26,'anchor',{align:'left',color:P.bg});
  const slots:Point[]=[[960,207],[422,431],[960,648],[1498,431]];
  slots.forEach(([x,y],i)=>{
    g.text('Device '+(i+1),x,y-19,28,'formula',{color:P.bg,weight:700});
    g.text(imageRanges[i],x,y+25,28,'formula',{color:P.bg,a:.54+.46*pin});
    g.line([x-67,y+54,x+67,y+54],P.blue,3,.5+.5*pin);
  });
  const rail=Array.from({length:97},(_,i)=>orbit(2*Math.PI*i/96));
  g.path(rail,P.bg,2,.47,true);
  for(let j=0;j<4;j++){
    const angle=(j+.53)*Math.PI/2;
    const p=orbit(angle-.11),q=orbit(angle);
    g.line([...p,...q],P.green,4,route,true);
  }
  // Number devices counterclockwise. Clockwise travel brings groups 2, 3, 4 to device 1.
  for(let i=0;i<4;i++){
    const angle=(-1-i+a+c+d)*Math.PI/2;
    const [x,y]=orbit(angle);
    const ink=.32+.68*b.fade('rotate');
    g.data([x-71,y-24,142,48],P.purple,.88*ink);
    g.text(textRanges[i],x,y,25,'formula',{color:P.bg,weight:700});
  }
  g.tex('\\text{Device 1} \\cdot \\sum L',251,645,28,'formula',{align:'left',color:P.bg});
  const receipts=[b.fade('local'),b.fade('lossA'),c,b.fade('covered')];
  receipts.forEach((receipt,i)=>{
    const x=252+48*i;
    g.rect([x,679,33,17],P.bg,1.5);
    g.data([x,679,33,17],P.green,.9*receipt);
  });
  g.text('Zhai et al., 2023',1685,703,22,'source',{align:'right',color:P.bg});
  keys(g,[['环形轮传 · Ring-Pass Text Chunks',P.purple,route],
    ['图像驻留 · Pin Local Images',P.cyan,pin],['分块累加 · Accumulate Without N×N',P.green,b.fade('memory')]]);
}

export function batches(g: Stage,b: Clock) {
  const small=b.fade('small'),lead=b.fade('lead'),reach=b.fade('scale',1.9),sat=b.fade('saturated');
  heading(g,'SigLIP  /  CLIP','Fig. 2  ·  批量缩放趋势');
  const x0=355,x1=1631,y0=664;
  // Abscissa is linear in log2(batch). Heights encode the reported trend only.
  const x=(power:number)=>x0+(x1-x0)*(power-11)/9;
  g.text('零样本准确率',246,190,26,'anchor',{align:'left'});
  g.line([x0,y0,x0,237],P.white,2,1,true,true);
  g.line([x0,y0,x1+38,y0],P.white,2,1,true,true);
  const line=(u:number,sig:boolean)=>sig?
    302+74*Math.exp(-6*u):309+286*Math.exp(-6.6*u);
  for(const [sig,color,t] of [[false,P.coral,b.fade('clip')],[true,P.cyan,b.fade('pair')]] as const){
    const points:Point[]=Array.from({length:97},(_,i)=>{
      const u=i/96*mix(4/9,1,reach);
      return [mix(x0+4,x1,u),line(u,sig)];
    });
    g.path(points,color,5,.35+.65*t,true);
  }
  const knee=x(15);
  for(const [power,label] of [[14,'16K'],[15,'32K'],[20,'~1M']] as const){
    g.line([x(power),y0,x(power),y0+12],P.white,2);
    g.text(label,x(power),711,27,'number',{color:power===15?P.gold:P.white});
  }
  g.line([knee,237,knee,652],P.gold,2,.16+.84*sat,false,false,true);
  g.text('批量大小  ·  log₂',1200,710,26,'anchor');
  g.text('< 16K',470,616,31,'number',{color:P.white,a:small});
  const u=.09,px=mix(x0+4,x1,u);
  g.line([px,line(u,true)+10,px,line(u,false)-10],P.gold,3,lead);
  g.text('SigLIP',620,270,31,'anchor',{color:P.cyan});
  g.text('CLIP',518,509,31,'anchor',{color:P.coral});
  g.text('softmax 分母随批量变化',1228,529,26,'formula',{a:b.fade('denominator')});
  g.text('收益饱和',knee+35,221,27,'anchor',{align:'left',color:P.gold,a:sat});
  g.dot(x1,line(1,true),8,P.cyan,b.fade('million')*reach);
  keys(g,[['小批稳胜 · Wins Below 16K Batch',P.cyan,lead],
    ['临界饱和 · 32K Critical Batch Size',P.gold,sat],['100 万验证 · Tested Up to ~1M',P.green,reach]]);
}

