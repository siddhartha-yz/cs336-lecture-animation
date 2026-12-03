import {Stage,Clock,P,after,ink,mix,on,ramp} from './ink';

// Rows always mean ranks; a given column always means the SAME gradient slice.
// First coalesce a column on its owner. Then copy it, unchanged, to the other rows.
export function collectives(g:Stage,b:Clock){
  const colors=[P.cyan,P.purple,P.gold,P.green];
  const notation=['g₀','g₁','g₂','g₃'];
  const rs=on(b,'firstRS'),ag=on(b,'firstAG');
  const sum=on(b,'sum',73),volume=on(b,'double',16),split=on(b,'scatter',70);
  const gather=on(b,'gather',95),equal=on(b,'identity',36);
  const quiet=mix(1,.76,split);
  ink(g,'全归约 · All-Reduce',490,142,43,1);
  ink(g,'归约散播 · Reduce-Scatter',1360,144,36,mix(.30,1,rs));
  ink(g,'全收集 · All-Gather',1360,470,36,mix(.24,1,ag));
  // Four equal-sized elements of the vector on each GPU; the left is the unsplit operation.
  for(let c=0;c<4;c++){
    const x=359+c*107;
    ink(g,notation[c],x+46,244,31,1,P.white,'center','formula');
    for(let r=0;r<4;r++){
      const y=306+95*r;
      if(!c)ink(g,'GPU '+r,323,y+26,25,1,P.white,'right');
      const assembled=ramp(b.frame,22+23*r+21*c,101);
      g.data([x,y,93*assembled,51],colors[c],(1-sum)*quiet*assembled);
      g.data([x,y,93,51],P.green,sum*quiet);
      // Each rank's contribution in the input, then the same four-part reduced value everywhere.
      for(let j=0;j<4;j++){
        const a=mix(j===r?1:.12,.92,sum);
        g.line([x+14+17*j,y+18,x+14+17*j,y+33],P.white,2.3,a*quiet*assembled);
      }
    }
  }
  ink(g,'2Ψ',550,703,57,volume,P.green,'center','number');
  ink(g,'≡',950,443,91,on(b,'compare',38),P.gold,'center','formula');
  const x0=1147,cw=90,gap=9,dy=45,y0=221,y1=548,h=24;
  for(let r=0;r<4;r++)for(let c=0;c<4;c++){
    const x=x0+c*(cw+gap),y=y0+dy*r,lo=y1+dy*r,ownY=y0+dy*c;
    // Vacated slots stay open: nothing is transmitted just to fill empty space.
    g.rect([x,y,cw,h],P.lightCyan,1.4,mix(.31,.20,split),true,true);
    const initials=mix(.34,.83,rs);
    const k=ramp(after(b,'scatter'),4*c,54);
    g.data([x,mix(y,ownY,k),cw,h],colors[c],(1-k)*initials);
    if(r===c)g.data([x,ownY,cw,h],P.gold,k);
    g.rect([x,lo,cw,h],P.green,1.4,mix(.26,.38,ag),true,true);
    const z=ramp(after(b,'gather'),7*c,66),seed=on(b,'fragment',40);
    const seedY=y1+dy*c;
    if(r===c)g.data([x,seedY,cw,h],P.gold,seed*(1-z));
    // Begin in the lower copy of the distributed state, not in the upper panel:
    // no travelling tensor can cross the All-Gather label between the two planes.
    const flyY=mix(seedY,lo,z);
    g.data([x,flyY,cw,h],P.green,z);
    for(let j=0;j<4;j++)g.line([x+14+17*j,flyY+7,x+14+17*j,flyY+17],P.white,1.7,z*.90);
  }
  ink(g,'Ψ',1643,299,47,on(b,'fragment',16),P.gold,'center','number');
  ink(g,'Ψ',1643,625,47,gather,P.green,'center','number');
  ink(g,'All-Reduce (2Ψ)  ≡  Reduce-Scatter (Ψ)  +  All-Gather (Ψ)',960,815,40,equal,P.gold,'center','formula');
}
