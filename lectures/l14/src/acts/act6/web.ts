import {P, anchor, bulb, ink, mix, mixture, on, packet, span, type Scene} from './ink';

export const webDomains: Scene = (g,b) => {
  const split=span(b,'partition','grid'), topics=on(b,'topics'), tiers=on(b,'tiers');
  const pick=on(b,'cell'), join=on(b,'join',48);
  anchor(g,'网页库内部也能配权 · Mix Within Common Crawl',680,156,32);
  g.glass([216,224,932,490],P.cyan);
  ink(g,'Common Crawl',682,279,39,1,P.lightCyan);
  ink(g,'Nemotron   /   OLMo   /   AI2 Web Organizer',681,666,24,on(b,'systems'));
  const left=377, top=389, w=165, h=73;
  for(let c=0;c<4;c++){
    const x=left+c*w;
    ink(g,['科技','金融','医学','文学'][c],x+w/2,348,24,topics);
    for(let r=0;r<3;r++){
      const y=top+r*h, gap=mix(.8,13,split), chosen=r===1&&c===3;
      g.data([x+gap/2,y+gap/2,w-gap,h-gap],P.blue,1-split);
      g.data([x+gap/2,y+gap/2,w-gap,h-gap],r===0?P.lightCyan:r===1?P.cyan:P.blue,split);
      if(chosen) g.rect([x+3,y+3,w-6,h-6],P.gold,4,pick,true);
      // Horizontal strokes turn an unpartitioned web archive into separately handled documents.
      for(let l=0;l<3;l++){
        const len=[.61,.45,.55][(l+c+r)%3];
        g.line([x+23,y+24+10*l,x+23+w*len,y+24+10*l],P.white,1.4,.73);
      }
    }
  }
  ['高','中','低'].forEach((s,r)=>ink(g,s,319,top+(r+.5)*h,25,tiers));
  anchor(g,'主题 × 质量档位 · 2D Domain × Quality Grid',682,764,29,split);
  const mid=top+1.5*h;
  g.line([1044,mid,1350,mid],P.gold,2.8,pick,true);
  packet(g,[1050,mid],[1344,mid],(b.frame/89)%1,P.gold,pick);
  for(const [y,name,c] of [[294,'外部代码',P.green],[636,'外部论文',P.purple]] as const){
    g.glass([1244,y-32,182,64],c);
    ink(g,name,1335,y,24);
    const port=y<mid?mid-38:mid+38;
    g.path([[1427,y],[1515,y],[1515,port]],c,2,.7,true);
    packet(g,[1515,y],[1515,port],(b.frame/96)%1,c,join);
  }
  g.glass([1372,mid-37,287,74],P.gold);
  mixture(g,1392,mid-12,247,24,[2,3,1,2],mix(.32,1,join));
  bulb(g,1349,mid,5,P.gold,pick);
  anchor(g,'网格与外部来源共同配权 · Mix Cells With Externals',1474,744,22,pick);
};
