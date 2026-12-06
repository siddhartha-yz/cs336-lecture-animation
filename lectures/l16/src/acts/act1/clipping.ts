import {Stage, Clock, P, mix, on, span, ink, anchor, type Point} from './ink';

export function clipping(g: Stage, b: Clock) {
  // Chart ordinates are in advantage units. Both panels use the same ratio axis.
  const ratio=span(b,'ratio','minimum'), band=on(b,'epsilon',78);
  const left=on(b,'positive',88), right=on(b,'negative',90);
  const outside=span(b,'actual','outside');
  g.paper([231,174,1458,532]);
  ink(g,'PPO-Clip',384,224,35,P.bg);
  g.tex('\\min\\!\\left(\\rho A,\\; \\operatorname{clip}(\\rho, 1 - \\varepsilon, 1 + \\varepsilon)\\, A\\right)', 960, 230, 36, 'formula', {color: P.bg});
  ink(g,'(7)',1595,226,29,P.bg);
  g.line([287,280,1633,280],P.axis,1);
  anchor(g,'截断带宽 · Clip Band 0.8–1.2',762,321,26,1,P.bg);
  g.tex('\\varepsilon = 0.2', 1252, 321, 29, 'formula', {color: P.bg});
  for(let i=0;i<2;i++) {
    const positive=i===0, origin=i?1046:365, width=490;
    const x=(r:number)=>origin+(r-.6)/.8*width;
    const y=(r:number)=>positive?551-(r-.6)*168:418+(r-.6)*168;
    const clip=(r:number)=>positive?Math.min(r,1.2):Math.max(r,.8);
    const color=positive?P.green:P.coral, focus=positive?left:right;
    g.glass([x(.8),398,x(1.2)-x(.8),175],P.blue,.42+.58*band);
    g.line([origin,576,origin+width+30,576],P.bg,2,1,true,true);
    g.line([origin,576,origin,385],P.bg,2,1,true);
    for(const [r,s] of [[.8,'0.8'],[1,'1.0'],[1.2,'1.2']] as const) {
      g.line([x(r),405,x(r),582],P.axis,1,.64,false,false,true);
      ink(g,s,x(r),600,23,P.bg);
    }
    g.tex('\\rho', origin + width + 46, 597, 23, 'formula', {color: P.bg});
    g.tex(positive ? 'A > 0' : 'A < 0', origin + width / 2, 370, 26, 'formula', {color: P.bg});
    // Draw the unclipped continuation beneath the flat branch.
    g.line([x(.6),y(.6),x(1.4),y(1.4)],P.axis,2,.72,false,false,true);
    const a:Point=[x(.6),y(clip(.6))], z:Point=[x(1.4),y(clip(1.4))];
    const pivot=positive?1.2:.8;
    g.path([a,[x(pivot),y(pivot)],z],color,5,1,true);
    const r=mix(1,positive?1.2:.8,focus)+outside*(positive?.16:-.16);
    g.dot(x(r),y(clip(r)),9,color,.65+.35*ratio,true);
    g.dot(x(r),y(clip(r)),3,P.bg,.65+.35*ratio);
    anchor(g,positive?'正优势封顶 · Cap Above 1.2':'负优势封底 · Cap Below 0.8',
      origin+width/2,645,22,1,P.bg);
  }
  ink(g,'Schulman et al., 2017',1543,678,20,P.bg,1,'source');
  // Remains on the black mat, separate from the two plot captions.
  g.tex('\\rho = \\frac{\\pi_\\theta}{\\pi_{\\text{old}}}', 960, 782, 28, 'formula', {color: P.lightCyan, a: 1 - on(b, 'actual', 24)});
  ink(g,'比值仍可越界，截断的是激励',960,782,29,P.white,on(b,'outside',18));
}
