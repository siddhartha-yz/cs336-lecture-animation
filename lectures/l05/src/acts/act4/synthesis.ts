import {P, LANES, type Painter, between, bracket, clamp, ease, ink, label, line, mix, ramp, strip, term, wire} from './ink';

export const synthesis: Painter = (g,b) => {
  // Keep both rules visible when the camera pulls back. Bank layout is already
  // perfect on the left; the new traffic on the right is a different problem.
  const zoom=ease(between(b,'zoom','kernels')), hbm=ramp(b,'hbm',26),banks=ramp(b,'sram',30);
  const x=mix(327,177,zoom),w=mix(1266,510,zoom),pitch=w/LANES;
  const active=ramp(b,'contiguous',60),spread=ramp(b,'spread',60);
  const dim=1-.4*zoom;
  term(g,b,'片外突发 · HBM',x,167,44,P.lightCyan,dim);
  strip(g,x,257,pitch,58,P.blue,i=>(.18+.82*clamp(active*32-i))*dim);
  bracket(g,x,x+w,354,16,P.blue,hbm*dim);
  label(g,'32 × 4 B = 128 B',x+w/2,406,36,P.white,hbm*dim,'center','formula');
  term(g,b,'片上存储体 · SRAM',x,515,42,P.purple,dim);
  for(let i=0;i<LANES;i++){
    const cx=x+(i+.5)*pitch;
    g.glass([x+i*pitch+1.5,637,pitch-3,74],P.purple,dim);
    g.dot(cx,590,4.5,P.green,spread*dim,true);
    line(g,cx,603,cx,623,P.green,2.2,spread*dim,true);
    ink(g,[x+i*pitch+3,640,pitch-6,14],P.green,spread*dim);
  }
  label(g,'32 banks  /  1 cycle',x+w/2,777,36,P.white,banks*dim,'center','number');

  // Eager y = sin(x)^2 + cos(x)^2: four unary kernels and one binary add.
  // Each column is a launch, not a false five-deep chain. Both operands of
  // the final add have their own read path back from HBM.
  const ops=[
    {fn:'sin',read:'x',write:'s'},
    {fn:'square',read:'s',write:'u'},
    {fn:'cos',read:'x',write:'c'},
    {fn:'square',read:'c',write:'v'},
    {fn:'add',read:'u, v',write:'y'},
  ];
  const a=ramp(b,'kernels',55),flow=ramp(b,'traffic',50), paths=between(b,'kernels','trips')*5;
  term(g,b,'算子 · Eager kernels',814,167,41,P.white,a);
  g.tex('y = \\sin^2(x) + \\cos^2(x)',1274,249,36,'formula',{color:P.white,a,write:a});
  ops.forEach((op,i)=>{
    const cx=901+i*187,w=143, top=356,base=652;
    const on=clamp(paths-i),p=ease(on),strength=a*(.29+.71*on);
    g.glass([cx-w/2,top,w,75],P.purple,strength);
    label(g,op.fn,cx,top+37,30,P.white,a);
    const readX=cx-34,writeX=cx+34;
    line(g,readX,base-19,readX,top+97,P.lightCyan,2.4,strength,true);
    if(i===4)line(g,readX+17,base-19,readX+17,top+97,P.lightCyan,2.4,strength,true);
    line(g,writeX,top+97,writeX,base-19,P.orange,2.4,strength,true);
    if(on>0&&on<1){
      const u=clamp(p*2),v=clamp(p*2-1);
      g.dot(readX,mix(base-24,top+98,u),5,P.white,a,true);
      if(i===4)g.dot(readX+17,mix(base-24,top+98,u),5,P.white,a,true);
      if(v>0)g.dot(writeX,mix(top+98,base-24,v),5,P.gold,a,true);
    }
    label(g,op.read,readX,base+32,26,P.lightCyan,a,'center','formula');
    label(g,op.write,writeX,base+32,26,P.orange,a,'center','formula');
  });
  const xl=811,xr=1742;
  wire(g,[[xl,651],[xl,714],[xr,714],[xr,651]],P.blue,a,2);
  label(g,'HBM',xl,773,31,P.lightCyan,a,'left');
  label(g,'6 reads  +  5 writes',xr,773,31,P.white,flow,'right','number');
  label(g,'算子融合 · Operator fusion',1274,853,35,P.gold,ramp(b,'fuse'));
};
