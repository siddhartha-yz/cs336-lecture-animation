import {Clock, Stage, P, brackets, curve, ease, enter, inscription, mix, pinScale, point,
  span, type, until} from './geometry';
import {matrixSection} from './operators';

export function gain(g:Stage,b:Clock) {
  const a=enter(b,'open'),input=enter(b,'assume',55),output=enter(b,'demand',63);
  const balance=span(b,'match','ratio'),rulerY=520;
  // Two lengths on the same scale. The optical lever between them measures
  // the gain required to carry the input order to the desired output order.
  const values=[165,246],cx=[438,1491];
  for(let i=0;i<2;i++){
    const x=cx[i],height=values[i],lit=i?output:input,col=i?P.green:P.lightCyan;
    type(g,i?'Output layer':'Previous layer',x,187,37,a);
    brackets(g,x-194,231,388,363,col,a);
    pinScale(g,x-115,295,547,P.white,a);
    g.line([x-139,rulerY,x+132,rulerY],P.white,1.5,a,false,true);
    const end=rulerY-height*.86*mix(.26,1,lit);
    g.data([x-34,end,68,rulerY-end],col,.87*a);
    g.line([x+64,rulerY,x+64,end],col,2.4,lit,true);
    g.tex(i?'\\|h_\\ell\\|_2 = \\Theta(\\sqrt{q})':'\\|h_{\\ell-1}\\|_2 = \\Theta(\\sqrt{p})',x,649,35,'formula',{a:enter(b,i?'q':'p'),color:P.white});
  }
  g.line([658,436,741,436],P.lightCyan,3.6,a,true,true);
  g.line([1174,436,1266,436],P.green,3.6,a,true,true);
  const l=767,r=1154,mid=430,half=91,top=mid-half,bottom=mid+half;
  const unwrap=span(b,'induction','lock');
  matrixSection(g,mix(723,l,unwrap),mix(318,top,unwrap),mix(58,48,unwrap),
    mix(44,31,unwrap),1-unwrap,1,1);
  const aperture=a*unwrap;
  const halfOut=half*mix(1,values[1]/values[0],balance);
  const upper=mid-halfOut,lower=mid+halfOut;
  for(const [s,color] of [[0,P.lightCyan],[.5,P.gold],[1,P.green]] as const){
    const start=mix(top,bottom,s),end=mix(upper,lower,s);
    g.line([l,start,r,end],color,s===.5?3:2,aperture,false,true);
  }
  g.path([[l,top-22],[l-13,top-22],[l-13,bottom+22],[l,bottom+22]],P.gold,2.6,aperture,true);
  g.path([[r,upper-22],[r+13,upper-22],[r+13,lower+22],[r,lower+22]],P.gold,2.6,aperture,true);
  type(g,'W',mix(955,960,unwrap),mix(223,234,unwrap),49,a);
  g.tex('\\|W\\|_{\\text{op}}',960,649,34,'formula',{a:enter(b,'operator')*until(b,'ratio'),color:P.gold});
  g.tex('\\|W\\|_{\\text{op}} = \\Theta\\!\\left(\\sqrt{\\frac{q}{p}}\\right)',960,649,30,'formula',{a:enter(b,'ratio'),color:P.gold,write:enter(b,'ratio',42)});
  g.line([223,697,1697,697],P.gold,2,a,false,true);
  const known=until(b,'solve');
  g.tex('\\sigma(\\sqrt{p} + \\sqrt{q})',695,772,38,'formula',{a:enter(b,'sigma')*known,color:P.white});
  g.tex('\\asymp \\sqrt{q/p}',1112,772,38,'formula',{a:enter(b,'target')*known,color:P.white});
  const solved=enter(b,'solve',33),same=enter(b,'same',40);
  // The fraction is one choice of gain. Only order equivalence holds for the minimum form.
  g.tex('\\sigma = \\frac{\\sqrt{q/p}}{\\sqrt{p} + \\sqrt{q}}',620,776,34,'formula',{a:solved,color:P.gold,write:enter(b,'solve',42)});
  g.tex('= \\Theta\\!\\left(p^{-1/2}\\,\\min\\!\\left(1,\\,\\sqrt{q/p}\\right)\\right)',1268,776,34,'formula',{a:same,color:P.gold,write:enter(b,'same',42)});
  inscription(g,b,['open','match','solve'],[
    '输入根号 p 映射输出根号 q · √p In → √q Out',
    '锁定算子范数根号 q 除 p · ‖W‖ₒₚ = Θ(√(q/p))',
    '解出 μP 初始化标准差 · σ = Θ(p⁻¹⁄² min(1, √(q/p)))'],220,98,37);
}

export function verify(g:Stage,b:Clock) {
  const a=enter(b,'open'),plug=span(b,'sigma','bound');
  const grow=.30*span(b,'automatic','width')+.70*span(b,'width','grow');
  const scale=2**(4*grow),x0=280,x1=1064,sy=246;
  type(g,'Width',218,184,35,a,P.white,'left');
  g.tex('\\sigma = \\frac{\\sqrt{q/p}}{\\sqrt{p} + \\sqrt{q}}',1092,179,28,'formula',{a:plug,align:'right',color:P.gold});
  g.line([x0,sy,x1,sy],P.white,2,a,false,true);
  const ticks=['1×','2×','4×','8×','16×'];
  ticks.forEach((label,i)=>{
    const x=mix(x0,x1,i/4);
    g.line([x,sy-8,x,sy+10],P.white,1.8,a);
    type(g,label,x,291,24,a);
  });
  point(g,mix(x0,x1,grow),sy,10,P.gold,a);
  type(g,'RMS scale / base',1101,351,26,enter(b,'perEntry'),P.white,'right');
  const widths=[8,12,6,12];
  // These are normalized order estimates from the Gaussian bound, not sample
  // RMS measurements. The width factors cancel independently at every layer.
  let length=Math.sqrt(widths[0]*scale);
  for(let i=0;i<3;i++){
    const p=widths[i]*scale,q=widths[i+1]*scale;
    const target=Math.sqrt(q/p),sum=Math.sqrt(p)+Math.sqrt(q),sigma=target/sum;
    length*=sigma*sum;
    const rms=length/Math.sqrt(q);
    const y=402+130*i,left=385,w=382,ink=i===1?P.lightCyan:P.blue;
    type(g,['h₁','h₂','h₃'][i],281,y+38,39,enter(b,'layer',24+i*5));
    g.glass([left-13,y,w+26,76],ink,a);
    // Four actual bisections give q₀, 2q₀, 4q₀, 8q₀ and 16q₀ channels.
    const channels=widths[i+1];
    g.data([left,y+20,w,36],ink,.87*a);
    for(let j=1;j<channels;j++){
      const xx=left+w*j/channels;
      g.line([xx,y+20,xx,y+56],P.white,1.3,a);
    }
    for(let level=0;level<4;level++){
      const open=ease(4*grow-level),count=channels*2**level;
      if(open===0)break;
      for(let j=0;j<count;j++){
        const xx=left+w*(j+.5)/count;
        g.line([xx,y+38-18*open,xx,y+38+18*open],P.white,1,a*open);
      }
    }
    if(i<2)g.line([left+w/2,y+77,left+w/2,y+117],P.white,2,a,true,true);
    g.line([804,y+38,852,y+38],P.green,2.3,a,true,true);
    const read=enter(b,'order',22+i*3);
    g.glass([874,y,226,76],P.green,a);
    type(g,rms.toFixed(2),987,y+38,40,read);
  }
  type(g,'A1 solved cleanly',743,805,36,enter(b,'clean'),P.green);
  const l=1218,r=1692,top=203,bot=741,travel=span(b,'next','step');
  const mid=(l+r)/2,ww=(r-l)/2;
  const calibration=a*until(b,'next'),next=enter(b,'next',34);
  g.rect([l,top,r-l,bot-top],P.green,2,calibration,true);
  type(g,'Coordinate RMS',mid,270,36,calibration*until(b,'gaussian'));
  type(g,'Gaussian concentration',mid,270,30,calibration*enter(b,'gaussian'));
  const xl=l+59,xr=r-47,base=619,ref=478;
  g.line([xl,base,xr,base],P.white,1.7,calibration,true,true);
  g.line([xl,base,xl,339],P.white,1.7,calibration,true,true);
  type(g,'1',xl-30,ref,25,calibration);
  type(g,'Width',xr,677,29,calibration,P.white,'right');
  g.line([xl,ref,xr,ref],P.white,1.3,calibration,false,true,true);
  // At fixed per-entry scale, the relative dispersion of a Gaussian sample RMS
  // contracts like 1/√q. Each unit of horizontal log width doubles q.
  const band=span(b,'gaussian','concentration');
  for(const sign of [-1,1])
    curve(g,t=>[mix(xl+12,xr-8,t),ref+sign*81/Math.sqrt(16**t)],P.green,
      band*calibration,2,band,true);
  const read=enter(b,'order'),cursor=mix(xl+12,xr-8,grow);
  g.line([xl,ref,cursor,ref],P.green,3.9,read*calibration);
  point(g,cursor,ref,8,P.green,read*calibration);
  g.rect([l,top,r-l,bot-top],P.gold,2,next,true);
  // Two narrow leaves retract to uncover the update condition in the same aperture.
  const leaf=ww*(1-.92*travel)-5;
  for(const x of [l+3,r-3-leaf]){
    g.glass([x,top+4,leaf,bot-top-8],P.gold,.90*next);
  }
  const open=ease((travel-.66)/.34);
  type(g,'Act 7',mid,150,33,next,P.gold);
  type(g,'A2',mid,387,64,open);
  type(g,'Δhᵢ = Θ(1)',mid,475,38,open);
  type(g,'Layerwise Learning Rates',mid,614,28,ease((travel-.90)/.10));
  g.line([mid-137,651,mid+137,651],P.gold,2.2,enter(b,'rate',18));
  inscription(g,b,['open','order','next'],[
    '代入标准差各层稳态校验 · Plug σ Back Across Layers',
    '任意宽度均保一阶激活 · Stable Θ(1) at Any Width',
    '下幕攻坚更新不变量 A2 · Next: A2 & Layerwise LRs'],220,92,36);
}
