import {P, between, bracket, ease, math, mix, on, term, trace, type Painter, type Stage} from './ink';
import {activationInk, fp16, int3} from './weights';

const inputX = 728, inputY = 440, cell = 54;

// A monochrome re-engraving of X in the original two panels. Bar height encodes
// the printed shading, so the channel ordering survives both palette and background changes.
function activations(g: Stage, x: number, y: number, a: number, focus = 1, pitch = cell) {
  activationInk.forEach((level,j) => {
    for (let i=0;i<3;i++) {
      const bottom = y + 37*i+26;
      g.rect([x+j*pitch,y+37*i,pitch-6,26],P.axis,1,a*.62);
      const h = 4+22*level;
      const bar:[number,number,number,number] = [x+j*pitch,bottom-h,pitch-6,h];
      g.data(bar,P.cyan,a*.88*(j===1?1-focus:1));
      if(j===1) g.data(bar,P.gold,a*.88*focus);
    }
  });
}

function matrixBrackets(g: Stage, x: number, right: number, a: number) {
  g.path([[x+14,244],[x,244],[x,727],[x+14,727]],P.bg,2,a,true);
  g.path([[right-14,244],[right,244],[right,727],[right-14,727]],P.bg,2,a,true);
}

function printed(n: number, high: boolean) {
  return (n<0?'−':'+') + Math.abs(n).toFixed(high?1:0);
}

export const salientChannels: Painter = (g,b) => {
  const leave = on(b,'leave',48), paper = b.intro(.72)*(1-leave);
  const inspect = on(b,'activation',38), peak = on(b,'peak',30);
  const compare = on(b,'compare',52), protect = on(b,'protect',38);
  const frame = on(b,'multiply',64), bits = on(b,'int3',24);
  const roundedInk = paper*mix(.18,1,on(b,'round',39));
  activations(g,inputX,inputY,1-paper);
  g.paper([154,92,1612,708],paper);
  term(g,'激活幅度','Activation magnitude',224,151,
    paper*(1-ease(compare*2)),34,'left',P.bg);
  term(g,'重要通道','Salient channels',224,151,paper*ease(2*compare-1),34,'left',P.bg);
  math(g,'AWQ',1692,151,35,paper,P.bg,'right');
  matrixBrackets(g,221,628,paper);
  matrixBrackets(g,1261,1668,paper);
  math(g,'W   FP16',425,210,33,paper*(1-ease(compare*2)),P.bg);
  math(g,'RTN   INT3',425,210,33,paper*bits,P.bg);
  math(g,'Q(W)',1464,210,33,paper*(1-ease(bits*2)),P.bg);
  math(g,'Q(W)   INT3',1464,210,33,paper*ease(2*bits-1)*(1-ease(protect*2)),P.bg);
  math(g,'INT3 + FP16',1464,210,33,paper*on(b,'precision',25),P.bg);
  for (const [i,row] of fp16.entries()) {
    const y = 276+60*i;
    row.forEach((w,j) => {
      const l = 280+96*j, r = l+1040, k = int3[i][j];
      // Ink lifts before changing precision. The fixed matrix stays legible during the change.
      math(g,printed(w,true),l,y,24,paper*(1-ease(compare*2)),P.bg);
      math(g,printed(k,false),l,y,24,paper*ease(2*compare-1),P.bg);
      if (i===1) {
        math(g,printed(k,false),r,y,24,roundedInk*(1-ease(protect*2)),P.bg);
        math(g,printed(w,true),r,y,24,paper*ease(2*protect-1),P.bg);
      } else {
        math(g,printed(k,false),r,y,24,roundedInk,P.bg);
      }
    });
  }
  activations(g,inputX,inputY,paper*mix(.18,1,on(b,'look',50)),peak);
  math(g,'X',940,591,40,paper,P.bg);
  math(g,'ΔY = Xⱼ ΔWⱼ',940,697,33,paper*on(b,'error')*(1-compare),P.bg);
  const channelX = inputX+cell, mid = channelX+(cell-6)/2;
  const refocus = on(b,'inputs',48);
  const sourceBox:[number,number,number,number] = [channelX-5,inputY-6,cell+4,112];
  g.rect(sourceBox,P.bg,4,paper*peak*mix(1,.45,frame),true);
  g.rect(sourceBox,P.gold,2.5,paper*peak*mix(1,.48,frame),true);
  const seek = between(b,'channels','peak');
  g.rect([inputX-5+cell*seek,inputY-6,cell+4,112],P.gold,2,
    paper*on(b,'channels',20)*(1-peak),true);
  trace(g,[[mid,inputY-9],[mid,336],[1245,336]],frame,P.bg,paper*inspect,2.5,4);
  trace(g,[[mid,inputY-9],[mid,336],[1245,336]],frame,P.gold,paper*inspect,1.5,4);
  trace(g,[[1245,336],[mid,336],[mid,inputY-9]],between(b,'choosing','inputs'),
    P.gold,paper*on(b,'choosing')*(1-refocus),2,6);
  const w = 385*frame;
  for (const [ink,st] of [[P.bg,3],[P.gold,1.5]] as const) {
    g.path([[1272+w,306],[1272,306],[1272,366],[1272+w,366]],ink,st,paper*frame,true);
    g.line([1657,306,1657,366],ink,st,paper*ease((frame-.95)/.05));
  }
  trace(g,[[mid,572],[mid,650],[1098,650]],refocus,P.gold,paper*on(b,'choosing'),2,5);
  math(g,'XW',1155,650,30,paper*refocus,P.bg);
  math(g,'Lin et al., 2023',1706,763,23,paper,P.bg,'right','source');
};

const bankX = 294, gap = 78;
const removed = (i:number) => i===0 || i===6;
function weights(g:Stage, y:number, a:number, extraction:number, repair:number, teacher:boolean) {
  activationInk.forEach((_,i) => {
    const x = bankX+i*gap, cut = teacher || !removed(i) ? 0 : extraction;
    for (let k=0;k<3;k++) {
      // Three coordinates from the surviving row, inherited on both branches.
      const value = Math.abs(fp16[i][k])/4;
      const width = 16+43*value;
      const nudge = !teacher ? repair*(k===1 ? -5 : 4)*value : 0;
      g.data([x,y+k*21-53*cut,width+nudge,15],teacher?P.cyan:P.purple,.87*a*(1-cut));
    }
    g.rect([x-4,y-5,67,68],P.gold,1.5,a*cut,true,true);
  });
}

export const pruning: Painter = (g,b) => {
  const net = on(b,'network',72), select = on(b,'importance',40);
  const cut = on(b,'remove',66), small = on(b,'smaller',60);
  const distill = on(b,'distill',74), repair = .34*between(b,'train','data')+.66*distill;
  const transfer = on(b,'original',50);
  term(g,'剪枝','Pruning',260,127,b.intro()*(1-ease(transfer*2)));
  term(g,'蒸馏','Distillation',260,127,ease(2*transfer-1));
  const x = mix(inputX,bankX,net), y = mix(inputY,208,net);
  activations(g,x,y,1-.82*small,1,mix(cell,gap,net));
  const sourceY = 382, studentY = 623;
  weights(g,sourceY,mix(.42,1,net),0,0,true);
  weights(g,studentY,.18*(1-cut),0,0,false);
  const units = on(b,'units',24), heads = on(b,'heads',27), layers = on(b,'layers',26);
  const grouping = (from:number,to:number,label:string,a:number) => {
    bracket(g,bankX+from*gap-5,bankX+to*gap+62,466,-12,P.gold,a);
    math(g,label,bankX+(from+to)*gap/2+28,503,26,a);
  };
  grouping(0,0,'unit',units*(1-heads));
  grouping(0,3,'head',heads*(1-layers));
  grouping(0,7,'layer',layers*(1-on(b,'calibration',30)));
  for(const i of [0,6]) {
    g.rect([bankX+i*gap-5,sourceY-6,68,69],P.gold,1.75,
      on(b,'calibration')*(1-small),true,true);
  }
  weights(g,mix(sourceY,studentY,cut),cut,cut,repair,false);
  math(g,'W',239,sourceY+23,36,net,P.lightCyan,'right');
  math(g,'W′',239,studentY+23,36,small,P.purple,'right');

  // The teacher and its output are fixed. Only the student coordinates are updated.
  const xOut = 1198;
  const target = [.72,.34,.89,.50], student = [.49,.56,.63,.71];
  const outputs = (level:number[], row:number, a:number, tint:string) => {
    g.line([xOut-27,row,xOut+428,row],P.axis,1.5,a,false,true);
    level.forEach((h,i) => g.data([xOut+i*109,row-154*h,68,154*h],tint,.86*a));
  };
  g.line([935,sourceY+25,1126,sourceY+25],P.cyan,2,.65,true,true);
  g.line([935,studentY+25,1126,studentY+25],P.purple,2,cut,true,true);
  outputs(target,436,1,P.lightCyan);
  outputs(student.map((h,i)=>mix(h,target[i],.91*repair)),677,cut,P.purple);
  math(g,'Teacher',1420,220,37,on(b,'teacher'),P.lightCyan);
  math(g,'Student',1420,751,37,on(b,'student'),P.purple);
  for (let i=0;i<target.length;i++) {
    const xL = xOut+i*109-6, yL = 677-154*target[i];
    g.line([xL,yL,xL+81,yL],P.gold,1.5,on(b,'repair'),false,false,true);
  }
  trace(g,[[1650,385],[1700,385],[1700,538],[1648,538]],distill,P.gold,transfer,2,6);
  bracket(g,bankX-5,bankX+7*gap+64,722,-12,P.purple,on(b,'surviving'));
  math(g,'W′₀ = W[I]',589,772,33,on(b,'surviving')*(1-.6*on(b,'scratch')),P.white);
  g.line([935,sourceY-23,1035,sourceY-23],P.cyan,2,select*(1-cut),true);
};
