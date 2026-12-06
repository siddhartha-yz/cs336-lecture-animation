import {anchor, bracket, cue, ease, mix, P, tag, text, trace, type Draw, type Point} from './ink';

export const bernoulli: Draw = (g,b) => {
  const probability = cue(b,'probability',325), reciprocal = cue(b,'divide',330);
  const extremes = cue(b,'extremes',150);
  const left = 492, width = 932, floor = 657, top = 286;
  const variance = (p:number): Point => [left+width*p,floor-1136*p*(1-p)];
  // Separate colored ordinates for variance and reciprocal standard deviation.
  // The latter has no finite value at either endpoint.
  const weight = (p:number): Point => [left+width*p,floor-40/Math.sqrt(p*(1-p))];
  anchor(g,'伯努利方差 · Var = p(1−p)',465,164);
  anchor(g,'两端倒灌 · U-Shaped 1/σ Weight',1438,164);
  g.glass([235,234,1450,512],P.blue);
  g.line([left,floor,left,top],P.green,2.5,1,true,true);
  g.line([left+width,floor,left+width,top],P.coral,2.5,1,true,true);
  g.line([left,floor,left+width,floor],P.axis,2);
  text(g,'Var',left-91,top,26,P.green);
  g.tex('\\frac{1}{\\sigma}', left + width + 92, top, 24, 'formula', {color: P.coral});
  for (const value of [0,.25]) {
    const y = floor-1136*value;
    g.line([left-8,y,left,y],P.green,2);
    text(g,String(value),left-49,y,23,P.green);
  }
  for (const value of [2,8]) {
    const y = floor-40*value;
    g.line([left+width,y,left+width+8,y],P.coral,2);
    text(g,String(value),left+width+40,y,23,P.coral);
  }
  [0,.5,1].forEach(p=>{
    g.line([left+width*p,floor,left+width*p,floor+9],P.axis,2);
    text(g,String(p),left+width*p,floor+38,23,P.gloss);
  });
  text(g,'p',left+width+48,floor+38,25);
  trace(g,variance,.05+.95*probability,P.green);
  g.line([left+width/2,variance(.5)[1]+11,left+width/2,floor],P.gloss,1,probability,false,false,true);
  g.dot(...variance(.5),7,P.green,probability,true);
  // Draw outwards from p = 0.5. Both open ends ascend together.
  for(const sign of [-1,1]) {
    trace(g,t=>weight(.5+sign*.487*t),reciprocal,P.coral,4,reciprocal);
    const [x,y] = weight(.5+sign*.487);
    g.line([x,y,x+sign*4,y-22],P.coral,3,extremes,true,true);
  }
  anchor(g,'居中峰值 · Peak 0.25 at p=0.5',960,301,probability);
};

export const outlier: Draw = (g,b) => {
  const same = cue(b,'same',94), zero = cue(b,'zero',92), lucky = cue(b,'lucky',94);
  const slip = cue(b,'slip',96), amplify = cue(b,'amplify',154);
  const centers = [466,960,1454];
  anchor(g,'全同归零 · All-Same Zero Signal',466,169);
  anchor(g,'罕见孤例 · 1-in-G Outlier',960,169);
  anchor(g,'梯度尖峰 · Massive 1/σ Spike',1454,169);
  centers.forEach((cx,i)=>{
    const mid = i===1;
    g.glass([cx-226,239,452,457],mid?P.purple:P.blue);
    text(g,['8 错','7 错 1 对','8 对'][i],cx,294,31);
    // Binary outcomes sit above their centered-gradient baseline.
    for(let j=0;j<8;j++) {
      const x = cx-151+j*43;
      const success = i===2 || (mid && j===6);
      g.data([x-12,350,24,24],success?P.green:P.coral,mid?mix(.48,1,lucky):mix(.60,1,same));
    }
    g.tex(mid ? 'R_i - \\mu \\ne 0' : 'R_i - \\mu = 0', cx, 424, 32, 'formula', {color: mid ? P.gold : P.white, a: mid ? lucky : zero});
    const y = 626;
    g.line([cx-169,y,cx+169,y],P.axis,2);
    if(mid) {
      const height = 13+133*amplify;
      for(let j=0;j<8;j++) {
        const x = cx-151+43*j;
        if(j===6) g.data([x-7,y-height,14,height],P.gold,lucky);
        else g.data([x-7,y,14,height/7],P.coral,lucky);
      }
    } else {
      for(let j=0;j<8;j++) g.dot(cx-151+43*j,y,3,P.axis,1,true);
      g.tex('\\nabla = 0', cx, 536, 36, 'formula', {color: P.gloss, a: zero});
    }
  });
  // A magnified negative outlier has the same size and opposite sign.
  text(g,'7 对 1 错',697,765,25,P.gloss,slip);
  g.line([794,765,861,765],P.axis,2,slip,true);
  text(g,'孤例反向',980,765,26,P.coral,slip);
  g.line([1091,750,1091,782],P.coral,4,slip,true,true);
  g.path([[1186,749],[1186,723],[1080,723],[1080,680]],P.gold,2,amplify);
};

export const solvability: Draw = (g,b) => {
  const select = cue(b,'select',265), hit = cue(b,'hit',95);
  const weight = cue(b,'weight',145), reports = cue(b,'reports',174);
  anchor(g,'可达题带 · Solvability Band',701,167);
  g.glass([232,237,956,470],P.blue);
  text(g,'难度由难到易',708,298,27);
  const n = 29, start = 306, pitch = 29;
  const center = (i:number)=>start+pitch*i;
  for(let i=0;i<n;i++){
    const reachable = i>=8 && i<=20;
    const opacity = reachable ? 1 : mix(.85,.26,select);
    const envelope = Math.sin(Math.PI*i/(n-1));
    const h = 30+48*envelope;
    g.data([center(i)-10,447-h/2,20,h],reachable?P.green:P.gloss,opacity);
  }
  const l = center(8)-15, r = center(20)+15;
  bracket(g,mix(start,l,select),mix(center(n-1),r,select),524,16,P.gold);
  text(g,'全错',center(3),379,24,P.gloss);
  text(g,'偶尔答对',center(14),350,30,P.green,hit);
  text(g,'全对',center(25),379,24,P.gloss);
  anchor(g,'筛题与加权 · Selection vs. Weighting',710,598);
  text(g,'先选可达题',482,655,24,P.green,select);
  text(g,'1/σ 放大罕见孤例',920,655,24,P.coral,weight);
  g.line([662,632,662,673],P.axis,2);
  anchor(g,'报告启幕 · Open Model Recipes',1483,167);
  const names = ['DeepSeek-R1','Kimi k1.5','Qwen3'];
  const colors = [P.cyan,P.purple,P.gold];
  g.line([1190,471,1260,471],P.axis,2,reports);
  names.forEach((name,i)=>{
    const appear = ease((reports-.16*i)/.68);
    const y = 285+i*145;
    g.path([[1260,471],[1260,y+45],[1302,y+45]],colors[i],2,appear);
    tag(g,[1325+15*(1-appear),y,347,90],name,colors[i],appear,31);
  });
};
