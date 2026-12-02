import {P, at, ease, focus, mix, ring, term, text, tween, type Draw, type Stage} from './ink';

// Shazeer (2020), Table 1, first column only. At 65,536 steps every
// architecture has four runs; the 524,288-step column has no error bars.
const logPpl=[
  {name:'ReLU',mean:1.997,sd:.005},{name:'GELU',mean:1.983,sd:.005},
  {name:'Swish',mean:1.994,sd:.003},{name:'GeGLU',mean:1.942,sd:.004},
  {name:'SwiGLU',mean:1.944,sd:.010},
];
function whisker(g:Stage,x:number,lo:number,mid:number,hi:number,ink:string,a:number) {
  for(const color of [P.bg,ink]){
    const w=color===P.bg?4.7:2.7;
    g.line([x,lo,x,hi],color,w,a,false,true);
    g.line([x-10,lo,x+10,lo],color,w,a);
    g.line([x-10,hi,x+10,hi],color,w,a);
  }
  g.dot(x,mid,8,P.bg,a,true);g.dot(x,mid,5.6,ink,a,true);
}

export const replicated:Draw=(g,b)=>{
  const old=at(b,'old',30),narrow=at(b,'narrow',40);
  const dots=at(b,'runs',42),sd=at(b,'sigma',42),win=at(b,'swiglu',36);
  g.paper([170,95,1580,724]);
  text(g,'GLU Variants Improve Transformer',238,171,46,P.bg,1,'left');
  text(g,'T5  /  C4',1641,168,27,P.bg,1,'right');
  g.line([237,226,1684,226],P.bg,1.3,.77);
  term(g,'隐藏宽度','FFN width',240,281,30,1,'left',P.bg);
  text(g,'d = 768',241,340,30,P.bg,1,'left');
  const x=241,w=370,h=30;
  // Equal total ink: two slabs of width 3,072; three of width 2,048.
  text(g,'MLP',x,419,29,P.bg,1,'left');
  text(g,'3072',x+w,419,33,P.bg,old,'right');
  for(let i=0;i<2;i++)g.data([x,451+i*h,w,h],P.blue,mix(.3,.91,old));
  text(g,'GLU',x,555,29,P.bg,1,'left');
  text(g,'2048',x+w*2/3,555,33,P.bg,narrow,'right');
  for(let i=0;i<3;i++)g.data([x,588+i*h,w*2/3,h],P.green,mix(.3,.92,narrow));
  text(g,'2 × 3072 = 3 × 2048',x,733,31,P.bg,narrow,'left');
  g.line([698,263,698,755],P.axis,1,.65);
  term(g,'对数困惑度','Held-out log-perplexity',776,282,32,1,'left',P.bg);
  text(g,'65,536 steps',777,337,25,P.bg,1,'left');
  text(g,'4 runs  ·  mean ± SD',1666,337,26,P.bg,dots,'right');
  const Y=(v:number)=>697-(v-1.93)/.08*313;
  for(const t of [1.93,1.95,1.97,1.99,2.01]){
    const y=Y(t);
    g.line([865,y,1646,y],P.axis,1,.40);
    text(g,t.toFixed(2),844,y,23,P.bg,1,'right','number');
  }
  g.line([865,Y(2.01),865,697],P.bg,1.6);
  logPpl.forEach(({name,mean,sd:spread},i)=>{
    const X=958+i*157,y=Y(mean);
    const fg=i>=3?P.green:P.blue;
    text(g,name,X,728,28,P.bg,1);
    const a=mix(.18,1,dots);
    whisker(g,X,Y(mean-spread*sd),y,Y(mean+spread*sd),fg,a);
    if(i>=3){
      const emphasis=i===4?win:at(b,'geglu',35);
      if(emphasis)ring(g,X,y,13,fg,emphasis,1.8);
    }
    const valueX=i<3?X:X-20,valueY=i<3?Y(mean+spread)-24:y+5;
    text(g,mean.toFixed(3),valueX,valueY,25,P.bg,dots,i<3?'center':'right','number');
  });
  // The top of the worse gated interval is still below the bottom of the
  // best ungated interval. These limits come from the spreads above.
  const band=at(b,'outside',36);
  if(band){
    const lower=Math.max(...logPpl.slice(3).map(v=>v.mean+v.sd));
    const upper=Math.min(...logPpl.slice(0,3).map(v=>v.mean-v.sd));
    const x=1351;
    g.line([x,Y(lower),1586,Y(lower)],P.bg,1.4,band*.6,false,false,true);
    g.line([1115,Y(upper),x,Y(upper)],P.bg,1.4,band*.6,false,false,true);
    g.line([x,Y(lower),x,Y(upper)],P.bg,1.6,band);
    text(g,'Δ = '+(upper-lower).toFixed(3),x+20,(Y(lower)+Y(upper))/2,24,P.bg,band,'left','number');
  }
  text(g,'Shazeer, 2020',1687,790,20,P.bg,1,'right','source','serif');
};

// Narang et al. (2021), Table 1: final pretraining loss, SuperGLUE,
// WMT14 En→De BLEU and XSum ROUGE-2, in this on-screen order.
// Colour compares each metric to Vanilla in its OWN direction and units.
const vanilla=[1.838,71.66,26.62,17.78];
const variants:[string,number[]][]=[
  ['ReZero',[1.939,61.69,26.37,15.64]],
  ['ReZero + LayerNorm',[1.858,70.42,26.29,17.58]],
  ['Block sharing',[2.164,64.50,25.48,14.53]],
  ['Factorized embedding',[1.855,70.41,26.50,15.92]],
  ['Transparent attention',[1.854,54.31,26.80,10.40]],
  ['Dynamic convolution',[2.047,58.30,17.03,12.67]],
  ['Universal Transformer',[2.053,70.13,23.91,14.09]],
  ['Fixup',[2.067,58.56,26.31,14.42]],
  ['Sigmoid',[1.867,74.31,26.30,17.51]],
  ['RMSNorm',[1.821,75.45,27.14,17.94]],
  ['SwiGLU',[1.789,76.00,27.02,18.20]],
  ['GeGLU',[1.792,75.96,26.87,18.27]],
];
export const transfer:Draw=(g,b)=>{
  const sweep=at(b,'variants',88),cross=at(b,'cross',38),fail=at(b,'fade',56);
  const seen=['rms','swi','ge'].map(k=>at(b,k,28));
  const metrics=['loss','qa','bleu','rouge'].map(k=>at(b,k,40)*(1-tween(b,k,45,52)));
  term(g,'跨任务复核','Cross-task transfer',193,104,40);
  text(g,'T5   /   Narang et al., 2021',1698,106,25,P.white,1,'right','source');
  const cols=[786,1075,1363,1618];
  ['C4 loss ↓','SuperGLUE ↑','WMT14 BLEU ↑','XSum R-2 ↑'].forEach((v,j)=>{
    text(g,v,cols[j],181,28,P.lightCyan);
  });
  text(g,'Vanilla Transformer',198,239,28,P.white,1,'left');
  vanilla.forEach((v,j)=>text(g,v.toFixed(j===0?3:2),cols[j],239,27,P.white));
  g.line([195,270,1735,270],P.axis,1.6,1,false,true);
  variants.forEach(([name,values],i)=>{
    const featured=i>=9;
    const y=301+i*40+(featured?25:0);
    const arrive=focus(ease((sweep*1.43-i*.034)/.82));
    // Translation is the lone improvement in the transparent-attention
    // row. Keep its measured exception legible while the other rows recede.
    const exception=i===4?fail*(1-seen[0]):0;
    const a=featured?arrive:arrive*(1-.82*fail+.82*exception);
    text(g,name,198,y,26,featured?P.green:P.white,featured?focus(seen[i-9]):a,'left');
    values.forEach((v,j)=>{
      const diff=(v-vanilla[j])*(j===0?-1:1);
      const colOn=focus(ease((b.frame-b.row.cues.narang-j*49)/50));
      const alpha=featured?focus(seen[i-9])*colOn:a*colOn;
      g.data([cols[j]-67,y-8,16,16],diff>0?P.green:diff<0?P.coral:P.gloss,alpha*.91);
      text(g,v.toFixed(j===0?3:2),cols[j]+5,y,25,P.white,alpha);
      if(featured&&metrics[j])g.line([cols[j]-77,y+14,cols[j]+65,y+14],P.green,1.8,metrics[j]);
    });
  });
  g.line([195,654,1735,654],P.axis,1.5,focus(cross),false,true);
  // Highlight the three rows as they are actually named. The comparison
  // cells above retain their real mixed signs (e.g. transparent attention).
  seen.forEach((s,i)=>{if(s)g.line([177,673+i*40,177,698+i*40],P.green,3.5,s,false,true);});
};
