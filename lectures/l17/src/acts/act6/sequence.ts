import {texWithGloss} from '../../instruments';
import {anchor, box, film, mix, note, P, type Painter, type Point} from './drawing';

export const reader: Painter = (g, b) => {
  const report = b.fade('report', 1.4), context = b.fade('context', 2.6);
  anchor(g, 224, 129, '超长视窗 · 256K (262,144) Context', P.cyan, .55 + .45*context);
  g.text('Qwen3-VL   /   Shuai Bai et al., 2025',1695,129,27,'source',{align:'right',a:report});
  const left = 226, right = 1694, ruler = 258;
  g.line([left, ruler, right, ruler], P.axis, 3, 1, false, true);
  for (let k = 0; k <= 32; k++) {
    const x = mix(left, right, k / 32);
    g.line([x, ruler, x, ruler - (k % 4 === 0 ? 32 : 12)], P.white, 2, .8);
  }
  g.line([left,ruler,left+(right-left)*context,ruler],P.cyan,7,context);
  note(g, 245, 303, '0', 24);
  note(g, 1555, 300, '262,144 tokens', 30, b.fade('capacity'));
  const vision = b.fade('upgrade'), family = b.fade('family');
  anchor(g, 225, 399, '兼容升级 · Dynamic SigLIP 2', P.cyan, .61 + .39*vision);
  anchor(g, 948, 399, '稀疏旗舰 · Qwen3 235B-A22B', P.purple, .61 + .39*family);
  const dynamic = b.fade('resolution', .85);
  for (let j = 0; j < 2; j++) {
    const w = mix(128, j ? 94 : 166, dynamic);
    const h = mix(98, j ? 141 : 89, dynamic);
    const x = 345 + j*216 - w/2, y = 560 - h/2;
    film(g,x,y,w,h,.2 + .55*j,.72 + .28*report);
    for (let k = 1; k < 4; k++) {
      g.line([x+w*k/4,y,x+w*k/4,y+h],P.cyan,1,.75*vision);
      g.line([x,y+h*k/4,x+w,y+h*k/4],P.cyan,1,.75*vision);
    }
  }
  note(g, 453, 687, 'SigLIP 2', 36, vision);
  g.line([687,560,915,560],P.cyan,3,.42+.58*vision,true,true);
  // The individual units diagram routing only. Parameter counts are given separately.
  for (let j = 0; j < 2; j++) {
    const x = 948 + j*374;
    g.glass([x,472,344,267],P.purple,.6+.4*family);
    note(g,x+172,514,j ? 'MoE' : 'Dense',33);
    for (let i = 0; i < 6; i++) {
      const routed = j === 1 && (i === 2 || i === 4);
      g.data([x+41+i*45,567,33,79],routed ? P.green : P.purple,
        j ? mix(.64, routed ? .92 : .23,b.fade('experts')) : .5+.38*b.fade('dense'));
    }
    note(g,x+172,691,j ? '235B total' : 'Qwen3',28,j ? b.fade('total') : family);
  }
  g.text('22B active / token',1494,794,30,'number',{color:P.gold,a:b.fade('active')});
};

export const rotary: Painter = (g,b) => {
  const colors = [P.gold,P.green,P.cyan], names = ['t','h','w'];
  const xs = (i: number) => 249 + i*79;
  anchor(g,223,113,'旧版偏科 · Contiguous Frequency Blocks',P.purple);
  note(g,315,181,'低频 / slow',26);
  note(g,1590,181,'高频 / fast',26);
  const spin = b.fade('rotations',1.3);
  // Each column has its own angular frequency. Both rails use the same ordering.
  for (let i=0;i<18;i++) {
    const axis = Math.trunc(i/6), x=xs(i), c=colors[axis];
    const angle = b.frame*(.0025+.0016*i);
    const wave: Point[] = [];
    for(let j=0;j<=40;j++){
      const u=j/40;
      wave.push([x+68*u,252-22*Math.sin(2*Math.PI*u*(.55+i*.105)+angle)*spin]);
    }
    g.path(wave,P.white,2.6,.9,true);
    g.data([x,323,66,58],c,.8);
    const active = b.fade(['time','height','width'][axis]);
    g.line([x,401,x+66,401],c,4,active);
  }
  names.forEach((s,i)=>note(g,xs(i*6)+230,442,s,30));
  anchor(g,223,525,'通道交错 · Interleaved (t, h, w)',P.green);
  const interleave = b.fade('interleave',1.9);
  for(let i=0;i<18;i++){
    const a=Math.trunc(i/6), j=i%6, target=3*j+a;
    const x=mix(xs(i),xs(target),interleave);
    const y=620+Math.sin(Math.PI*interleave)*(a-1)*58;
    g.data([x,y,66,58],colors[a],.82);
  }
  anchor(g,223,763,'全谱共享 · Both Low & High Freq',P.cyan,.5+.5*b.fade('shared'));
  const range=b.fade('range',.38);
  g.path([[896,729],[896,753],[1658,753],[1658,729]],P.white,2,.3+.7*range,true);
};

export const timestamps: Painter = (g,b) => {
  anchor(g,223,112,'显式时间 · Explicit Text Timestamps',P.gold);
  const stamp=b.fade('insert'), match=b.fade('match',.95);
  for(let group=0;group<2;group++){
    const x=231+group*746, on=b.fade(group?'two':'zero');
    box(g,x,226,128,108,group?'"2s"':'"0s"',P.gold,.27+.73*on,37);
    for(let i=0;i<3;i++)film(g,x+mix(183,161,stamp)+i*150,222,128,116,(group*3+i)/5);
    const y=376;
    g.path([[x,y-16],[x,y],[x+588,y],[x+588,y-16]],P.axis,2,.9,true);
  }
  anchor(g,224,453,'问答对表 · Query "After 2 Seconds"',P.green);
  box(g,969,423,659,70,'2 秒后发生了什么？',P.green,.42+.58*b.fade('query'),30);
  g.path([[1041,407],[1041,357]],P.green,3,match,true);
  g.dot(1041,356,6,P.green,match);
  note(g,566,526,'M-RoPE 位置索引',23,b.fade('implicit')*(1-b.fade('tokens')));
  anchor(g,223,603,'根号平衡 · Square-Root Loss Reweight',P.gold);
  const tilt = mix(.075,.012,match), cx=976, cy=730, arm=390;
  g.path([[cx-31,788],[cx,cy+7],[cx+31,788],[cx-31,788]],P.gold,3,1,true);
  g.line([cx-arm,cy-arm*tilt,cx+arm,cy+arm*tilt],P.white,4,1,false,true);
  note(g,cx-arm,cy-arm*tilt-45,'单图',27);
  texWithGloss(g,'视频损失之和','/\\sqrt{n}',cx+arm,cy+arm*tilt-48,28,{glossColor:P.white,texColor:P.white});
  note(g,1481,804,'讲者直觉解读',23);
};

export const loss: Painter = (g,b) => {
  anchor(g,225,113,'平衡贡献 · Fair Gradient Share',P.green);
  film(g,229,184,130,95,.28);
  film(g,388,184,130,95,.70);
  note(g,738,231,'10,000 tokens',37,.52+.48*b.fade('video'));
  film(g,1122,184,130,95,.35);
  note(g,1477,231,'100 tokens',37,.52+.48*b.fade('image'));
  const root=b.fade('root',1.25);
  for(let side=0;side<2;side++){
    const x=226+side*760;
    anchor(g,x,376,side?'根号柔化 · Sqrt Scaling 10:1':'等权失衡 · Naive 100:1 Dominance',side?P.gold:P.coral);
    const a=side ? .32+.68*root : .55+.45*b.fade('naive');
    // Both bars in a pair have the same unit and zero; their ratios are literal lengths.
    const height=244, top=727-height, h=height*mix(.01,.10,side?root:0);
    g.line([x,727,x+685,727],P.axis,2,1,false,true);
    g.data([x+72,top,156,height],P.cyan,.89*a);
    g.data([x+300,727-h,156,h],P.purple,.89*a);
    note(g,x+150,775,'视频',27);
    note(g,x+378,775,'单图',27);
    g.text(side?'10 : 1':'100 : 1',x+560,602,42,'number',{color:P.gold,a:side?root:b.fade('dominate')});
  }
  texWithGloss(g,'讲者直觉解读','\\frac{\\sum L(i)}{\\sqrt{n}}',962,844,26,{a:b.fade('interpretation'),glossColor:P.white,texColor:P.white,gap:24});
};
