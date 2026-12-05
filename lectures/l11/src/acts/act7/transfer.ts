import {Clock, Stage, P, enter, travel, leave, mix, ease, math, inscription, line, point, credit,
  tick, arrow, type XY, type Ink} from './geometry';
import {ablations, baselineLoss, projectionBias, decayLoss, lionLoss, widths, widthInk, rates, minimum} from './comparison';

export function baselineTransfer(g: Stage, b: Clock) {
  const a=enter(b,'open'), x=(j:number)=>352+j*209, y=(loss:number)=>666-(loss-2.4)*232;
  const baseline=enter(b,'baseline'), choice=travel(b,'lowest','column');
  math(g,'Validation loss',214,197,36,a,P.white,'left');
  math(g,'Base learning rate η₀',1196,197,29,a,P.white,'right');
  line(g,288,248,288,681,P.gloss,a,1.8);
  line(g,288,681,1221,681,P.gloss,a,1.8);
  for(const loss of [2.5,3.0,3.5,4.0]) {
    const Y=y(loss);
    math(g,loss.toFixed(1),258,Y,25,a,P.white,'right');
    line(g,281,Y,288,Y,P.white,a,1.5);
    line(g,303,Y,1205,Y,P.blue,a*.27,1.4,true);
  }
  rates.forEach((rate,j)=>{
    line(g,x(j),674,x(j),685,P.white,a,1.6);
    math(g,rate,x(j),719,26,enter(b,'base'));
  });
  // Connect neighboring tested rates only. Dots, readouts and the gold comparator are all at measured knots.
  const preview=.055*enter(b,'open')+.18*travel(b,'test','empirical')+.12*travel(b,'audit','width');
  const draw=preview+.645*travel(b,'lower','upper'), listed=['narrow','medium','wide'];
  for(let i=0;i<3;i++) {
    const row=baselineLoss[i], color=widthInk[i], shown=enter(b,listed[i]);
    const points:XY[]=[[x(0),y(row[0])]];
    for(let j=1;j<row.length;j++){
      const u=Math.max(0,Math.min(1,4*draw-(j-1)));
      points.push([mix(x(j-1),x(j),u),mix(y(row[j-1]),y(row[j]),u)]);
      if(u<1)break;
    }
    g.path(points,color,3.9,a*(.85+.15*shown),true);
    for(const [j,loss] of row.entries()){
      const filled=ease((draw-j/4+.05)/.05);
      point(g,x(j),y(loss),6.8,color,a*filled);
    }
  }
  const probe=enter(b,'test')*leave(b,'baseline');
  line(g,x(4*draw),259,x(4*draw),669,P.lightCyan,probe*.78,1.9,true);
  const col=x(2);
  line(g,col,242,col,mix(242,669,choice),P.gold,choice,2.8+enter(b,'sixth'));
  for(let i=0;i<3;i++) {
    const val=baselineLoss[i][2];
    point(g,col,y(val),10,widthInk[i],choice);
  }
  const rx=1327, end=1699;
  line(g,rx,192,end,192,P.gold,a,2.5);
  line(g,rx,192,rx,708,P.gold,a,2.0);
  math(g,'μ-Transfer',rx+34,249,40,a,P.white,'left');
  math(g,'Independent audit',rx+34,314,30,enter(b,'author')*leave(b,'baseline'),P.white,'left');
  math(g,'argmin L(η₀)',rx+34,448,38,a*leave(b,'width'),P.white,'left');
  math(g,'Baseline μP',rx+34,314,33,baseline,P.white,'left');
  for(let i=0;i<3;i++) {
    const Y=393+i*81, shown=enter(b,listed[i]);
    point(g,rx+31,Y,7,widthInk[i],shown);
    math(g,'Width '+widths[i],rx+59,Y,28,shown,P.white,'left');
    const reveal=[enter(b,'firstLoss'),enter(b,'down'),enter(b,'lastLoss')][i];
    math(g,baselineLoss[i][2].toFixed(3),end,Y,33,reveal,widthInk[i],'right');
  }
  const biases=enter(b,'biases'), best=rates[minimum(projectionBias[0])];
  math(g,'Projection biases',rx+34,621,25,biases,P.white,'left');
  math(g,'argmin η₀  =  '+best,rx+34,671,28,biases,P.white,'left');
  inscription(g,b,[['width','三档宽度独立迁移压测 · Widths 128 / 512 / 2048'],
    ['clean','基线配置同压二的负六 · Clean Column Alignment at 2⁻⁶'],
    ['losses','验的是列对齐非等损失 · Same Column, Lower Loss']],218,787,29);
  credit(g,1700,787,enter(b,'author'));
}

function paperTable(g:Stage,b:Clock,a:number) {
  g.paper([214,165,1493,579],a);
  math(g,'Experiment group',253,216,29,a,P.bg,'left');
  math(g,'Width',754,216,26,a,P.bg);
  rates.forEach((rate,j)=>math(g,rate,889+j*187,216,27,a,P.bg));
  line(g,247,252,1673,252,P.axis,a,1.5);
  ablations.forEach((group,i)=>{
    const y0=283+i*142;
    math(g,group.name,253,y0+39,i===2?27:29,a,P.bg,'left');
    group.rows.forEach((row,r)=>{
      const y=y0+r*41;
      math(g,String(widths[r]),754,y,24,a,P.bg);
      const best=minimum(row);
      row.forEach((loss,j)=>{
        const x=889+j*187;
        g.text(loss.toFixed(3),x,y,24,'number',{font:'math',color:P.bg,a,weight:j===best?700:400});
      });
    });
    line(g,247,y0+111,1673,y0+111,P.axis,a*.85,1);
  });
  const read=travel(b,'components','proof');
  const cursorY=283+2*142*read;
  line(g,230,cursorY-16,230,cursorY+90,P.blue,a*enter(b,'lingle'),3.8);
  credit(g,1669,710,a,P.bg);
}

function optimumGrid(g:Stage,x:number,y:number,w:number,group:typeof ablations[number],
    ink:Ink,body:number,selected:readonly number[]) {
  const left=x+160, dx=(w-208)/4;
  rates.forEach((rate,j)=>math(g,rate,left+dx*j,y,23,body));
  group.rows.forEach((row,i)=>{
    const Y=y+69+64*i, jBest=minimum(row);
    math(g,String(widths[i]),x+93,Y,27,body,P.white,'right');
    line(g,left-13,Y,left+4*dx+13,Y,ink,body*.50,1.5);
    for(let j=0;j<5;j++)point(g,left+j*dx,Y,4.3,ink,body*.70);
    point(g,left+jBest*dx,Y,10.5,ink,selected[i]);
  });
}

export function trainableGains(g: Stage, b: Clock) {
  // Read the three experimental groups from the paper first. Clear the paper and all its black ink together.
  const paper=leave(b,'good',34);
  if(paper>0)paperTable(g,b,paper);
  const a=enter(b,'good',26);
  const positive=enter(b,'swiglu'), negative=enter(b,'train');
  line(g,221,190,929,190,P.green,a,2.6);
  const warning=enter(b,'catch'), neutral=a*leave(b,'catch');
  line(g,995,190,1700,190,P.blue,neutral,2.6);
  line(g,995,190,1700,190,P.coral,warning,2.6);
  line(g,221,190,221,701,P.green,a,2);
  line(g,995,190,995,701,P.blue,neutral,2);
  line(g,995,190,995,701,P.coral,warning,2);
  math(g,'SwiGLU',267,255,37,positive,P.white,'left');
  tick(g,469,255,enter(b,'clean'));
  math(g,'Squared ReLU',552,255,34,enter(b,'relu'),P.white,'left');
  tick(g,835,255,enter(b,'clean'));
  math(g,'Trainable RMSNorm Gains',1037,255,36,negative,P.white,'left');
  tick(g,1638,255,enter(b,'broke'),false);
  // SwiGLU and squared ReLU have the very same three minimizing columns.
  optimumGrid(g,230,354,700,ablations[0],P.green,a,Array(3).fill(enter(b,'clean')));
  optimumGrid(g,1006,354,693,ablations[2],P.blue,neutral,[0,0,0]);
  optimumGrid(g,1006,354,693,ablations[2],P.coral,warning,
    [enter(b,'broke'),enter(b,'small'),enter(b,'different')]);
  math(g,'Width',283,354,25,a);
  math(g,'Width',1058,354,25,a);
  math(g,'3 widths  ·  2⁻⁶',584,643,35,enter(b,'three'),P.green);
  math(g,'Vector gain γ',1358,613,29,negative);
  math(g,'Removing Them Barely Hurts Loss',1358,675,28,enter(b,'barely'));
  inscription(g,b,[['swiglu','SwiGLU 与平方 ReLU 稳过 · SwiGLU & ReLU² Transfer'],
    ['broke','可训练 RMSNorm 增益破功 · Trainable RMSNorm Breaks It'],
    ['modern','现代架构细节暗藏裂缝 · Modern Tweaks Fracture Theory']],218,786,29);
  credit(g,1700,786,a);
}

export function signsAndDecay(g: Stage, b: Clock) {
  const a=enter(b,'open'), signs=enter(b,'signs'), decay=enter(b,'second'), lion=leave(b,'second');
  const x=(column:number)=>551+column*211, ys=[376,492,608];
  g.glass([213,166,1490,105],P.coral,a*(.78+.22*enter(b,'red')));
  math(g,'μ-Transfer',258,219,39,a*leave(b,'signs'),P.white,'left');
  math(g,'Sign optimizers',258,219,38,signs*lion,P.white,'left');
  math(g,'Lion',776,219,39,enter(b,'lion')*lion,P.white,'left');
  math(g,'Muon  ·  analogy',1658,219,29,enter(b,'muon')*lion,P.white,'right');
  math(g,'LLM pretraining',258,219,38,decay*leave(b,'decay'),P.white,'left');
  math(g,'Decoupled weight decay',258,219,38,enter(b,'decay'),P.white,'left');
  math(g,'λ = 0.1',1658,219,43,enter(b,'lambda'),P.white,'right');
  math(g,'Validation loss',1642,321,25,enter(b,'broke'),P.white,'right');
  const right=x(4);
  const narrow=enter(b,'eighth'), wider=travel(b,'shift','sixth');
  line(g,x(1),309,x(1),660,P.coral,narrow,2.3,true);
  line(g,x(2),309,x(2),660,P.gold,wider,2.3,true);
  for(let i=0;i<3;i++) {
    const Y=ys[i];
    math(g,'Width '+widths[i],466,Y,33,a,P.white,'right');
    line(g,x(0)-20,Y,right+20,Y,P.gloss,a*.77,1.8);
    rates.forEach((_,j)=>point(g,x(j),Y,5,widthInk[i],a*.84));
    const L=minimum(lionLoss[i]), D=minimum(decayLoss[i]);
    const first=enter(b,'broke')*lion, found=enter(b,['small','medium','wide'][i]);
    point(g,x(L),Y,11,P.coral,first);
    math(g,lionLoss[i][L].toFixed(3),1635,Y,34,first,P.white,'right');
    const pick=i===0?enter(b,'eighth'):travel(b,'shift','sixth');
    line(g,493,Y,519,Y,widthInk[i],found,3);
    // Start the comparison probe at the measured small-width optimum. Only the endpoint is a measurement.
    if(i>0){
      const t=travel(b,'shift','sixth');
      arrow(g,[x(1),Y+40],[mix(x(1),x(D),t),Y+40],P.gold,t,2.8);
    }
    point(g,x(D),Y,11,i===0?P.coral:P.gold,pick);
    math(g,decayLoss[i][D].toFixed(3),1635,Y,34,pick,P.white,'right');
  }
  line(g,x(0)-20,678,right+20,678,P.white,a,1.8);
  // One fine tick is one binary exponent. Only the five labelled rates were swept.
  for(let j=0;j<=8;j++)line(g,x(j/2),678,x(j/2),j%2?684:690,P.white,a,1.6);
  rates.forEach((rate,j)=>math(g,rate,x(j),720,28,a));
  math(g,'Base LR',1510,720,27,a,P.white,'left');
  inscription(g,b,[['signs','符号类优化器迁移失灵 · Sign Optimizers Break Transfer'],
    ['alarm','日常预训练高危警报项 · High-Alert Practical Failure'],
    ['shift','大权重衰减导致两列右移 · WD = 0.1 Shifts 2⁻⁸ → 2⁻⁶']],218,787,29);
  credit(g,1700,787,enter(b,'tests'));
}
