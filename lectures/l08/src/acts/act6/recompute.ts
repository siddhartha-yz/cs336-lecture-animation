import {Stage, P, type Painter, type Point, between, clamp, ease, mix, on, packet, term, text} from './ink';

// Reuse the very same bank and schedule across the held question and its answer.
// Red is the saved activation footprint of one microbatch. Blue is the space
// reinvested in additional examples after that footprint has fallen to a quarter.
type Bank = {load?: number; release?: number; reuse?: number; fullLabel: number; capacity?: number; batchLabel?: number};
function hbm(g: Stage, {load=1, release=0, reuse=0, fullLabel, capacity=1, batchLabel=1}: Bank) {
  const x=247, y=245, w=163, h=350, low=y+h-9, inner=h-18;
  const state=.18*inner, saved=.81*inner*load*(1-.75*release);
  const topA=low-state-saved-2;
  text(g,'HBM',x,183,36,P.white,1,'left');
  text(g,'80 GB',x+125,183,32,P.gold,capacity,'left');
  g.rect([x,y,w,h],P.white,2,1,true);
  g.data([x+9,low-state,w-18,state],P.green);
  g.data([x+9,topA,w-18,saved],P.coral);
  text(g,'W',x+w+33,low-state/2,31,P.green,1,'left');
  text(g,'A',x+w+33,topA+saved/2,31,P.coral,1,'left');
  const unit=.81*inner/4;
  for (let i=0;i<3;i++) {
    const a=clamp(3*reuse-i);
    if (a>0) g.data([x+9,topA-(i+a)*unit,w-18,Math.max(0,a*unit-2)],P.cyan,ease(a/.24));
  }
  text(g,'99%',x+w+33,y+11,34,P.coral,fullLabel,'left');
  text(g,'b = 1',x+w/2,662,36,P.white,batchLabel*(1-ease(reuse/.40)));
  text(g,'4× b',x+w/2,662,36,P.cyan,ease((reuse-.45)/.55));
}

function pipeline(g: Stage, count: number, idle: number, ready: number, mfuLabel=1) {
  const left=660, width=527, y=302, pitch=64, h=39, p=4;
  const slot=width/(count+p-1);
  term(g,'流水线','Pipeline',left,184,35);
  for (let r=0;r<p;r++) {
    const Y=y+r*pitch;
    text(g,'P'+r,left-32,Y+h/2,23,P.white,.78,'right');
    g.rect([left,Y,width,h],P.axis,1.5,1,true,true);
    const start=left+r*slot, end=start+count*slot;
    if (r) g.glass([left+1,Y+2,start-left-2,h-4],P.coral,idle*.65);
    if (r<p-1) g.glass([end+1,Y+2,left+width-end-2,h-4],P.coral,idle*.65);
    for (let j=0;j<4;j++) {
      const part=clamp(count-j);
      if (part>0) g.data([start+j*slot+2,Y+3,Math.max(0,slot*part-4),h-6],P.cyan,ease(part/.22));
    }
  }
  // Bubble time relative to useful work contracts fourfold when M quadruples.
  const meter=120;
  g.rect([left,588,meter,15],P.coral,1.5,idle);
  g.data([left,588,meter/count,15],P.coral,idle);
  g.tex('\\frac{P - 1}{M}',left+width/2,595,32,'formula',{color:P.coral,a:idle});
  text(g,'4× M',left+width,595,28,P.cyan,ease(count-3),'right');
  const up=ease((ready-.42)/.58);
  text(g,'MFU = 30%',left+width/2,664,38,P.white,mfuLabel*(1-ease(ready/.40)));
  text(g,'MFU > 50%',left+width/2,664,38,P.green,up);
}

function balance(g: Stage, added: number, a: number, cost: number) {
  const cx=1505, cy=400, half=144, angle=mix(-.095,.135,added);
  const dx=half*Math.cos(angle), dy=half*Math.sin(angle);
  const pans=[{x:cx-dx,y:cy-dy},{x:cx+dx,y:cy+dy}];
  text(g,'Recomputation',cx,184,35,P.white,a);
  text(g,'Forward replay',cx,265,28,P.purple,a*added);
  g.path([[cx-46,605],[cx,cy+10],[cx+46,605],[cx-46,605]],P.gold,2.6,a,true);
  g.line([cx-dx,cy-dy,cx+dx,cy+dy],P.gold,4,a,false,true);
  g.dot(cx,cy,8,P.gold,a);
  for (const [i,p] of pans.entries()) {
    const bottom=p.y+118;
    g.path([[p.x-56,bottom],[p.x,p.y+5],[p.x+56,bottom]],P.axis,1.5,a,true);
    g.line([p.x-65,bottom,p.x+65,bottom],i?P.purple:P.lightCyan,3,a,false,true);
    if (i) {
      // The single replay weight descends onto the right pan.
      const y=bottom-25-42*(1-added);
      g.data([p.x-24,y,48,22],P.purple,a*(.18+.82*added));
    } else {
      for (let j=0;j<3;j++) g.data([p.x-32+j*22,bottom-22,18,19],P.lightCyan,a);
    }
  }
  text(g,'+33% FLOPs',cx,664,37,P.purple,a*cost);
}

export const recomputeQuestion: Painter = (g,b) => {
  const full=.77*between(b,'paradox','fills')+.23*between(b,'fills','full');
  const extra=.4*between(b,'replay','drop')+.6*between(b,'drop','extra');
  term(g,'激活重算','Activation recomputation',216,98,43);
  hbm(g,{load:mix(.57,1,full),fullLabel:on(b,'full',36),capacity:on(b,'hbm'),batchLabel:on(b,'micro')});
  pipeline(g,1,.24+.76*on(b,'bubbles'),0,on(b,'underfed'));
  balance(g,extra,.55+.45*on(b,'paradox'),on(b,'extra'));
  text(g,'?',960,751,42,P.gold,on(b,'why')*(1-on(b,'extra')));
  term(g,'越算越快？','More FLOPs, less time?',960,751,37,on(b,'wall',42),'center',P.gold);
};

function flashAttention(g: Stage, travel: number, a: number) {
  text(g,'FlashAttention',1510,184,33,P.white,a);
  for (const [i,label] of ['SRAM','HBM'].entries()) {
    const x=1285+i*265;
    g.glass([x,365,148,82],i?P.lightCyan:P.purple,a);
    text(g,label,x+74,407,31,P.white,a);
  }
  for (let i=0;i<3;i++) {
    const Y=376+28*i;
    g.line([1441,Y,1540,Y],P.lightCyan,2,a*(i?1-travel:1),true);
  }
  g.path([[1323,345],[1323,290],[1397,290],[1397,334]],P.purple,2,a*travel,true);
  g.line([1397,317,1397,344],P.purple,2,a*travel,true);
  packet(g,[[1323,345],[1323,290],[1397,290],[1397,344]],travel,P.purple,a,6);
  text(g,'Replay',1360,534,30,P.purple,a);
}

function throughput(g: Stage, gain: number, a: number) {
  const base=588;
  term(g,'有效吞吐','Tokens / second',1507,184,33,a,'center');
  g.line([1320,base,1693,base],P.white,1.8,a,false,true);
  for (const [i,label] of ['Off','On'].entries()) {
    const x=1362+i*176, h=i?mix(130,239,gain):130, ink=i?P.green:P.lightCyan;
    g.data([x,base-h,81,h-2],ink,a*(i?ease(gain/.32):1));
    text(g,label,x+40,641,30,P.white,a);
  }
  g.line([1329,base-130,1681,base-130],P.lightCyan,1.5,a*.82,false,false,true);
}

export const recomputeReveal: Painter = (g,b) => {
  const release=between(b,'free','memory'), reuse=between(b,'batch','tensor');
  const count=1+3*between(b,'accumulate','bubble');
  term(g,'激活重算','Activation recomputation',216,98,43);
  hbm(g,{release,reuse,fullLabel:1-on(b,'free')});
  pipeline(g,count,1,between(b,'tensor','bubble'));
  const flashIn=on(b,'flash',45), replayIn=on(b,'replay',45), resultIn=on(b,'free',50);
  const old=(t:number)=>1-ease(t/.45), next=(t:number)=>ease((t-.52)/.48);
  const flash=next(flashIn)*old(replayIn), pan=old(flashIn)+next(replayIn)*old(resultIn);
  balance(g,1,pan,1-flashIn+on(b,'cost'));
  flashAttention(g,between(b,'onchip','replay'),flash);
  throughput(g,between(b,'speed','tokens'),next(resultIn));
  const route: Point[]=[[329,699],[329,758],[923,758],[923,705]];
  const take=between(b,'saved','flash'), invest=between(b,'reinvest','tensor');
  const transfer=on(b,'saved')*old(flashIn)+on(b,'reinvest')*(1-on(b,'tensor'));
  g.path(route,P.cyan,1.7,.7*transfer,true);
  g.line([923,731,923,705],P.cyan,1.7,.7*transfer,true);
  packet(g,route,take,P.cyan,transfer);
  packet(g,route,invest,P.cyan,transfer);
  const recovered=on(b,'memory')*(1-on(b,'reinvest'));
  text(g,'A / 4',329,742,32,P.coral,recovered);
  text(g,'Recompute on',329,742,31,P.purple,on(b,'replay')*(1-on(b,'free')));
};
