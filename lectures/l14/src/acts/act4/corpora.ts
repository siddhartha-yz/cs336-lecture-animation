import {P, between, check, label, mix, on, trace, type Point, type Scene} from './ink';

export const acrossCorpora: Scene = (g,b) => {
  const centers=[477,960,1443], inks=[P.cyan,P.purple,P.green];
  label(g,'单库自洁仍藏跨库重页 · Within-silo dedup leaks',960,152,32);
  const top=234, bottom=648;
  const motifs=[[0,1,2],[1,3,4],[5,4,6]];
  for(let i=0;i<3;i++){
    const cx=centers[i], c=inks[i];
    const a=mix(.58,1,on(b,['first','second','third'][i],54));
    g.glass([cx-175,top,350,bottom-top],c,a);
    label(g,['FineWeb','Nemotron-CC','DCLM'][i],cx,289,36,P.white,a);
    g.line([cx-143,336,cx+143,336],c,2,a);
    for(let j=0;j<3;j++){
      const motif=motifs[i][j],cy=393+j*94;
      const alerted = (motif===1 || motif===4) ? on(b,'shared',74) : 0;
      const left=cx-110, right=cx+110;
      // Folded corners and the internal line pattern identify a page across collections.
      const page:Point[]=[[left,cy-30],[right-22,cy-30],[right,cy-8],[right,cy+30],
        [left,cy+30],[left,cy-30]];
      g.path(page,c,2,a,true);
      g.path([[right-22,cy-30],[right-22,cy-8],[right,cy-8]],c,1.6,a);
      g.data([left+16,cy-14,16,28],c,a);
      for(let k=0;k<3;k++){
        const len=42+((motif+1)*(k+3)*13)%69;
        g.line([left+46,cy-11+k*11,left+46+len,cy-11+k*11],P.gloss,3,a);
      }
      g.path(page,P.coral,3,alerted,true);
    }
    check(g,cx+140,612,10,P.green,on(b,'clean'));
  }
  // Route each lead only through the gutters beside the pages it connects.
  const links: Point[][]=[
    [[587,487],[716,487],[763,393],[850,393]],
    [[1070,581],[1191,581],[1242,487],[1333,487]],
  ];
  links.forEach(points=>{
    const t=between(b,'shared','leak');
    trace(g,points,t,P.coral,4);
    const [x,y]=points[0];
    g.dot(x,y,6,P.coral,on(b,'shared'));
    const [ex,ey]=points[points.length-1];
    g.dot(ex,ey,6,P.coral,on(b,'leak'));
  });
  label(g,'跨来源重页溜回训练 · Cross-corpus overlap sneaks in',960,704,26,P.coral,mix(.45,1,on(b,'shared')));
  const boundary: Point[]=[[237,205],[1683,205],[1683,748],[237,748],[237,205]];
  trace(g,boundary,between(b,'boundary','source'),P.gold,4);
  label(g,'全并集去重 · Run MinHash LSH across the entire union',960,814,32,P.gold,on(b,'global'));
};
