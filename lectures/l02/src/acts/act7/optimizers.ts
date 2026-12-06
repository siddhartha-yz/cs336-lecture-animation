import {P, type Painter, type Pt, at, interval, mix, clamp, ease, label, formula, code, line, brace, byteStrip, bezier, trace} from './instruments';

const fork: Pt=[447,422];
const wires=[
  bezier(fork,[516,422],[482,273],[573,273]),
  bezier(fork,[516,422],[482,569],[573,569]),
  [[813,569],[953,569]] as Pt[],
  bezier([835,273],[1158,273],[1255,273],[1361,409]),
  bezier([1193,569],[1265,569],[1275,475],[1361,440]),
];
const nodes=[
  {x:214,y:422,w:208,name:'SGD',c:P.lightCyan,n:0},
  {x:573,y:273,w:262,name:'Momentum',c:P.cyan,n:4},
  {x:573,y:569,w:240,name:'AdaGrad',c:P.green,n:4},
  {x:953,y:569,w:240,name:'RMSProp',c:P.gold,n:4},
  {x:1361,y:422,w:324,name:'AdamW',c:P.purple,n:8},
] as const;

export const lineage: Painter=(g,b)=>{
  const chapter=1-at(b,'chapterOut',24);
  if(chapter>0){
    label(g,'第七幕 · Act VII',312,264,36,P.gold,chapter);
    g.text('优化器状态、混合精度与显存瘦身',310,368,68,'format',{font:'serif',align:'left',a:chapter,rise:b.intro(.45)});
    label(g,'Optimizers, Mixed Precision & Memory Surgery',312,472,42,P.white,chapter);
    // The two four-byte moment registers, still unlabelled at the chapter door.
    byteStrip(g,314,586,4,50,32,P.cyan,chapter*b.intro(.65));
    byteStrip(g,532,586,4,50,32,P.purple,chapter*b.intro(.85));
  }
  const sheet=at(b,'chapterOut',24);
  if(sheet===0)return;
  const tree=at(b,'trace',39), specimen=sheet*(1-tree);
  if(specimen>0){
    label(g,'显存账本 · Memory per parameter',223,145,42,P.white,specimen);
    const state=at(b,'state',29),span=99,xx=352,yy=419;
    let ix=0;
    for(const [name,n,c] of [['W',2,P.cyan],['\\nabla W',2,P.green],['m',4,P.purple],['v',4,P.purple]] as const){
      const gleam=(name==='m'||name==='v')?(.46+.54*state):1;
      byteStrip(g,xx+ix*span,yy,n,span,82,c,gleam*specimen);
      g.tex(name,xx+(ix+n/2)*span,yy-60,54,'formula',{color:P.white,a:specimen,align:'center'});
      ix+=n;
    }
    brace(g,xx+4*span,xx+12*span-2,565,P.purple,state*specimen,19);
    label(g,'优化器状态 · Optimizer state',xx+8*span,641,40,P.purple,state*specimen,'center');
  }
  if(tree===0)return;
  const a=(v:number)=>sheet*tree*v;
  label(g,'优化器家谱 · Optimizer lineage',214,134,44,P.white,a(1));
  label(g,'状态 / 参数 · State per parameter',1685,137,28,P.lightCyan,a(1),'right');
  // A schematic before the names arrive: a fork, two sockets, one merge.
  line(g,422,422,...fork,P.lightCyan,a(.7));
  wires.forEach(w=>g.path(w,P.axis,1.7,a(.68),true));
  const lights=[at(b,'sgd'),at(b,'momentum'),at(b,'adagrad'),at(b,'rms'),at(b,'adam')];
  trace(g,wires[0],at(b,'momentum',38),P.cyan,sheet,3.4,7);
  trace(g,wires[1],at(b,'adagrad',38),P.green,sheet,3.4,7);
  trace(g,wires[2],at(b,'rms',32),P.gold,sheet,3.4,7);
  trace(g,wires[3],at(b,'adam',58),P.cyan,sheet,3.4,7);
  trace(g,wires[4],at(b,'adam',58),P.gold,sheet,3.4,7);
  g.dot(...fork,6,P.lightCyan,a(1),true);
  nodes.forEach(({x,y,w,name,c,n},i)=>{
    const lit=lights[i],bytes=[at(b,'zero'),at(b,'first'),at(b,'square'),at(b,'ema'),at(b,'v')][i];
    g.glass([x,y-44,w,88],c,a(.18+.82*lit));
    label(g,name,x+w/2,y,44,P.white,a(lit),'center');
    const px=x+w/2, pitch=14, sw=n*pitch;
    if(n)byteStrip(g,px-sw/2,y+65,n,pitch,15,c,a(bytes));
    else {line(g,px-16,y+72,px+16,y+72,c,a(bytes),1.5);}
    formula(g,n+' B',px,y+111,37,c,a(bytes),'center');
  });
  g.tex('m = \\operatorname{EMA}(g)',701,193,32,'formula',{color:P.cyan,a:a(at(b,'first')),align:'center'});
  g.tex('\\sum g^2',694,752,38,'formula',{color:P.green,a:a(at(b,'square')),align:'center'});
  label(g,'2011',694,485,25,P.green,a(at(b,'year')),'center');
  g.tex('v = \\operatorname{EMA}(g^2)',1073,752,34,'formula',{color:P.gold,a:a(at(b,'ema')),align:'center'});
  g.tex('m + v',1523,343,42,'formula',{color:P.white,a:a(at(b,'m')),align:'center'});
  const decay=at(b,'decay',12);
  line(g,1523,640,1523,566,P.purple,a(decay),2,true);
  label(g,'解耦衰减 · Weight decay',1523,677,29,P.white,a(decay),'center');
};

const listings=[
  'class AdaGrad(torch.optim.Optimizer):',
  '    def step(self):',
  '        for group in self.param_groups:',
  '            lr = group["lr"]',
  '            for p in group["params"]:',
  '                state = self.state[p]',
  '                grad = p.grad.data',
  '                g2 = state.get("g2", torch.zeros_like(grad))',
  '                g2 += torch.square(grad)',
  '                state["g2"] = g2',
  '                p.data -= lr * grad / torch.sqrt(g2 + 1e-5)',
];
// Line numbers distinguish the excerpted method from its training-loop caller.
const srcLine=[754,758,759,760,761,763,764,767,770,771,774];
export const adagrad: Painter=(g,b)=>{
  const show=ease((b.frame-11)/18)*(1-ease((b.frame-(b.row.frames-31))/19));
  const py=111,px=155,pw=1068,ph=695;
  g.glass([px,py,pw,ph],P.cyan,show);
  code(g,'lecture_02.py',px+45,py+52,32,P.lightCyan,show);
  line(g,px+45,py+90,px+pw-40,py+90,P.axis,show,1);
  const fy=(i:number)=>py+137+i*38;
  const d=[at(b,'class'),at(b,'base'),at(b,'groups'),at(b,'state'),at(b,'squares'),at(b,'divide'),at(b,'zero')];
  const active=[d[0]*(1-d[1]),d[1]*(1-d[2]),d[2]*(1-d[3]),d[3]*(1-d[4]),d[4]*(1-d[5]),d[5]*(1-d[6])];
  const spans=[[0,0],[0,1],[2,4],[5,7],[8,9],[10,10]];
  spans.forEach(([lo,hi],j)=>{
    const a=show*active[j];
    g.rect([px+28,fy(lo)-17,pw-56,38*(hi-lo)+34],P.cyan,2.5,a,true);
  });
  listings.forEach((s,i)=>{
    code(g,String(srcLine[i]),px+84,fy(i),20,P.axis,show,'right');
    // The indentation and line breaks are Python's, not a screenshot.
    code(g,s,px+108,fy(i),25,P.white,show);
  });
  line(g,px+45,py+552,px+pw-40,py+552,P.axis,show,1);
  code(g,'optimizer.zero_grad(set_to_none=True)',px+110,py+593,28,P.gold,show);
  g.rect([px+28,py+566,pw-56,52],P.cyan,2.5,d[6]*show,true);
  g.text('Duchi, Hazan & Singer, 2011',px+pw-43,py+654,20,'source',{font:'serif',align:'right',color:P.axis,a:show});

  const x=1290,w=440,group=at(b,'groups'),sum=at(b,'squares',38),mem=at(b,'state'),div=at(b,'divide'),empty=at(b,'free',26);
  label(g,'状态字典 · State',x,159,36,P.lightCyan,show);
  code(g,'self.state[p]["g2"]',x,240,32,P.white,show*(.18+.82*mem));
  formula(g,'g = [1, 2, 3]',x,303,28,P.lightCyan,group*show);
  const base=464;
  line(g,x,base,x+w-24,base,P.axis,show,2);
  [1,4,9].forEach((v,i)=>{
    const xx=x+24+i*126,h=v*16.2;
    g.rect([xx,base-h,85,h],P.green,1.5,show*(.18+.48*mem),true,true);
    if(sum>0)g.data([xx,base-h*sum,85,h*sum],P.green,.88*sum*show);
    formula(g,String(v),xx+42,base+32,29,P.green,sum*show,'center');
  });
  g.tex('g^2 = [1, 4, 9]',x,541,34,'formula',{color:P.white,a:sum*show,align:'left'});
  g.tex('\\Delta p = -\\frac{\\eta g}{\\sqrt{g^2 + \\varepsilon}}',x,612,32,'formula',{color:P.gold,a:div*show,align:'left'});
  code(g,'p.grad',x,703,27,P.white,group*show);
  [1,2,3].forEach((v,i)=>{
    const xx=x+133+i*68;
    g.glass([xx,678,58,49],P.cyan,show*group*(1-empty));
    formula(g,String(v),xx+29,703,28,P.white,show*group*(1-empty),'center');
  });
  code(g,'None',x+151,703,35,P.lightCyan,show*empty);
};

// Compare rounded additions to the same-sized partial sum. BF16's exponent
// easily represents the increment; it is the spacing near x, not underflow,
// that erases it. Isolate x + δ from the separate Adam decay multiplication.
const bits=new DataView(new ArrayBuffer(4));
function bf16(x:number){
  bits.setFloat32(0,x);const n=bits.getUint32(0);
  bits.setUint32(0,(n+0x7fff+((n>>>16)&1))&0xffff0000);return bits.getFloat32(0);
}
function additions(round:(n:number)=>number){
  const delta=1e-3*(1e-4)**2,x0=round(1e-8),v=[x0];
  for(let i=1;i<=12;i++)v.push(round(v[i-1]+delta));
  return v.map(x=>(x-x0)/delta);
}
const bf=additions(bf16),fp=additions(Math.fround);
export const precision: Painter=(g,b)=>{
  const on=(cue:string,n=16)=>at(b,cue,n);
  label(g,'矩累加器 · Moment accumulator',210,111,43);
  const xs=[329,884,1439], captions=['g','g^2','\\delta = (1 - \\beta_2) g^2'];
  const vals=['10^{-4}','10^{-8}','10^{-11}'],cs=[P.lightCyan,P.green,P.gold];
  captions.forEach((s,i)=>{
    const a=[on('gradient'),on('squared'),on('blend')][i];
    g.tex(s,xs[i],198,i===2?34:43,'formula',{color:P.white,a:.28+.72*a,align:'center'});
    g.tex(vals[i],xs[i],268,58,'formula',{color:cs[i],a,align:'center'});
    if(i<2)line(g,xs[i]+140,252,xs[i+1]-144,252,cs[i],.2+.8*a,2,true);
  });
  // Two operations, one narrowing pulse. The moving crest encodes the
  // shrinking update; the values above give its actual magnitude.
  for(const [i,key] of ['square','blend'].entries()){
    const t=clamp((b.frame-b.row.cues[key])/(i?77:110));
    const x=mix(xs[i]+152,xs[i+1]-154,t),h=i?12:30,visible=Math.sin(Math.PI*t);
    g.path([[x-19,252],[x-5,252],[x,252-h],[x+5,252],[x+19,252]],cs[i],3.3,visible,true);
  }
  g.tex('1 - \\beta_2 = 0.001',1439,332,27,'formula',{color:P.gold,a:on('blend'),align:'center'});
  const station=on('add'),quant=on('bf'),fine=on('fp');
  g.tex('x = \\beta_2 v \\approx 10^{-8}',215,371,36,'formula',{color:P.white,a:.22+.78*station,align:'left'});
  label(g,'反复相加 · x + δ',631,370,30,P.white,.18+.82*station);
  label(g,'增量 · Δx',1660,369,29,P.white,.18+.82*station,'right');
  const left=606,right=1675;
  function track(y:number,v:number[],t:number,c:string,name:string,mantissa:string,armed:number){
    label(g,name,217,y-40,52,c,.3+.7*armed);
    label(g,mantissa,219,y+15,29,P.white,.22+.78*armed);
    line(g,left,y+28,right,y+28,P.axis,.8,1.4);
    for(let j=0;j<=12;j++){
      const x=mix(left,right,j/12);
      line(g,x,y+25,x,y+34,P.axis,.8,1.4);
    }
    const pos=t*12,steps=Math.floor(pos),points:Pt[]=[[left,y+24]];
    for(let j=1;j<=steps;j++){
      const x=mix(left,right,j/12);
      points.push([x,y+24-v[j-1]*7.3],[x,y+24-v[j]*7.3]);
    }
    points.push([mix(left,right,t),y+24-v[steps]*7.3]);
    if(armed>0){g.path(points,c,4,armed,true);g.dot(...points[points.length-1],8,c,armed,true);}
  }
  track(495,bf,clamp(interval(b,'tiny','vanish')+.005),P.coral,'BF16','7-bit mantissa',quant);
  track(681,fp,interval(b,'fp','eight'),P.cyan,'FP32','23-bit mantissa',fine);
  g.tex('\\Delta x = 0',1667,473,36,'formula',{color:P.coral,a:on('vanish'),align:'right'});
  const e=on('eight'),four=on('four');
  byteStrip(g,609,787,4,34,26,P.cyan,four);byteStrip(g,765,787,4,34,26,P.purple,four);
  label(g,'m',587,801,31,P.cyan,four,'right');label(g,'v',926,801,31,P.purple,four);
  formula(g,'4 B + 4 B = 8 B / param',1669,797,40,P.gold,e,'right');
};
