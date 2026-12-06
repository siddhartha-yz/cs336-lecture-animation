import {Clock, Stage, P, cue, field, ink, mix, ramp, tile, trace, tick, type Point} from './ink';
import {texWithGloss} from '../../instruments';

export function bill(g:Stage,b:Clock) {
  const load=cue(b,'hour',120), short=cue(b,'five',62);
  ink(g,'推理账单 · CoT Inference Cost',960,147,36);
  g.line([844,189,844,213],P.gold,2,1,false,true);
  g.line([1076,189,1076,213],P.gold,2,1,false,true);
  g.rect([636,213,648,77],P.axis,2,1,true);
  field(g,[636,213,648,77],'假设订阅    $200 / month Pro Plan',P.gold,28,cue(b,'plan'));
  const pivot:Point=[960,428], angle=.084*load-.018*short;
  const dx=520*Math.cos(angle), dy=520*Math.sin(angle);
  g.path([[828,688],pivot,[1092,688],[828,688]],P.blue,3,1,true);
  g.line([960-dx,428+dy,960+dx,428-dy],P.lightCyan,8,1,false,true);
  g.dot(...pivot,15,P.gold,1,true);
  for(const side of [-1,1]){
    const left=side<0, x=960+side*dx, y=428-side*dy, floor=y+184;
    const color=left?P.coral:P.green, a=left?load:short;
    g.path([[x-181,floor],[x,y+9],[x+181,floor]],P.gloss,2,1,true);
    g.path([[x-195,floor],[x-158,floor+20],[x+158,floor+20],[x+195,floor]],color,5,1,true);
    // Coils accumulate horizontally, then fold back on themselves within the pan.
    const path:Point[]=left?[[x-107,floor-20],[x+107,floor-20],[x+107,floor-35],[x-81,floor-35],[x-81,floor-51],[x+74,floor-51],[x+74,floor-65],[x-46,floor-65]]:
      [[x-73,floor-19],[x-15,floor-19],[x+10,floor-38],[x+48,floor-38]];
    trace(g,path,a,color,8);
    ink(g,left?'1 小时':'5 分钟',x,334,38,color,a);
    tick(g,x+111,331,a);
  }
  ink(g,'订阅算账 · 1 Hour vs. 5 Minutes',462,752,22);
  ink(g,'主动压缩 · Compress Overthinking',1464,752,22,P.green,cue(b,'compress'));
}

export function geometry(g:Stage,b:Clock) {
  const bonus=cue(b,'bonus'), collapse=cue(b,'shrink',115);
  ink(g,'粗暴奖短 · Blanket Short Bonus',960,146,36);
  g.rect([580,199,760,91],P.axis,2,1,true);
  field(g,[580,208,760,74],'任意回答越短，长度奖金越高',P.gold,30,bonus);
  g.glass([238,341,430,314],P.coral);
  ink(g,'薄弱学科 · Weak at Geometry',453,382,22);
  g.path([[346,524],[405,428],[507,524],[346,524]],P.lightCyan,3,1,true);
  g.line([405,428,405,524],P.axis,1.7,1,false,false,true);
  g.rect([315,566,277,19],P.axis,2,1,true);
  g.data([316,567,21,17],P.coral);
  ink(g,'几何正确率',453,616,24,P.gloss);
  g.line([762,402,762,618],P.white,3,1,false,true);
  for(let i=0;i<4;i++){
    const y=423+i*53;
    const shrink=ramp(b,b.row.cues.shrink+i*17,104);
    g.rect([764,y,426-i*56,19],P.axis,1,.8,true,true);
    g.data([764,y,mix(426-i*56,2,shrink),19],P.coral);
  }
  ink(g,'0 tokens',766,663,24,P.coral,collapse);
  ink(g,'归零陷阱 · Collapse to Zero Tokens',977,345,22);
  g.glass([1320,377,347,253],P.gold);
  ink(g,'恢复机会',1494,426,26,P.gloss);
  ink(g,'?',1494,534,82,P.gold,cue(b,'collapse'));
  ink(g,'错解缩到 0 tokens 后，还能学会几何证明吗？',960,746,37,P.gold,cue(b,'recover',34),'question');
}

export function reward(g:Stage,b:Clock) {
  const formula=cue(b,'lambda'), pos=cue(b,'range',98), neg=cue(b,'wrong',98);
  ink(g,'Kimi §2.3.3',457,163,33,P.lightCyan);
  g.tex('\\lambda = 0.5 - \\frac{L - L_{\\min}}{L_{\\max} - L_{\\min}}', 1180, 163, 28, 'formula', {color: P.white, a: formula, write: formula});
  const l=360,r=1584,m=(l+r)/2,y=473,h=162;
  g.line([l,245,l,701],P.gloss,2,1,false,true);
  g.line([l-19,y,r+81,y],P.gloss,2,1,true,true);
  for(const [v,label] of [[1,'+0.5'],[0,'0'],[-1,'−0.5']] as const){
    const yy=y-v*h;
    g.line([l-9,yy,l+9,yy],P.white,2);
    ink(g,label,l-66,yy,27,P.gloss,1,'number');
  }
  for(const [x,label] of [[l,'L_{\\min}'],[m,'\\frac{L_{\\min} + L_{\\max}}{2}'],[r,'L_{\\max}']] as const){
    g.line([x,690,x,701],P.gloss,2);
    g.tex(label, x, 737, 23, 'formula', {color: P.white});
  }
  g.line([m,285,m,616],P.axis,2,1,false,true,true);
  g.line([m,666,m,692],P.axis,2,1,false,true,true);
  texWithGloss(g, '中点归零 · Midpoint', '\\frac{L_{\\min} + L_{\\max}}{2}', m, 241, 24, {glossColor: P.gold, texColor: P.gold, a: cue(b, 'mid'), texSize: 20});
  ink(g,'区间中点，非样本均值',m,641,21,P.gold,cue(b,'mid'));
  // A thicker green underlay preserves both branches on their exactly
  // coincident negative half. Their zero crossing is at the range midpoint.
  trace(g,[[l,y-h],[r,y+h]],pos,P.green,9);
  trace(g,[[l,y],[m,y],[r,y+h]],neg,P.coral,4);
  ink(g,'正确支 · Full λ for Correct',673,293,22,P.green,cue(b,'correct'));
  ink(g,'错误支 · min(0, λ) No Prize',695,528,22,P.coral,neg);
  ink(g,'推理稳定后启用',1492,821,24,P.gloss,cue(b,'stable'));
}
