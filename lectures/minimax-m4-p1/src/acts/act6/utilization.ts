import {type Draw, type XY, P, heading, block, ink, line, on, mix, drawPath} from './kit';

export const sharedExpert:Draw=(g,b)=>{
  heading(g,'把等待远端结果的时间用起来','AFD   /   Cross-micro-batch shared-expert fusion',b.intro(.4));
  const fusion=on(b,'fusion'),local=on(b,'local');
  const start=b.intro(.4);
  const routes=['Dispatch','FFN','Combine'],cues=['dispatch','ffn','combine'];
  const xs=[568,961,1354];
  ink(g,'远端路由',287,302,30,on(b,'remote'),P.purple);
  routes.forEach((name,i)=>{
    const x=xs[i],a=on(b,cues[i]);
    block(g,[x-143,254,286,94],P.purple,name,a);
    if(i<2) line(g,x+143,301,x+250,301,P.purple,on(b,cues[i+1]));
  });
  const next=on(b,'next'),fuse=on(b,'fuse',64);
  const upper:XY[]=[[1497,301],[1630,301],[1630,543]];
  drawPath(g,upper,next,P.purple,3);
  ink(g,'下一层',1630,615,32,next);
  g.dot(1630,550,9,P.gold,next,true);
  g.rect([602,435,686,204],P.axis,2,start*(1-local),true);
  ink(g,'注意力卡',945,531,42,start*(1-local));
  g.glass([602,435,686,204],P.green,local);
  ink(g,'Local shared expert',945,500,43,local);
  ink(g,'共享权重  ·  1 GEMM',945,583,32,on(b,'gemm'),P.lightCyan);
  const inputs=on(b,'inputs');
  for(let i=0;i<3;i++){
    const x=mix(259+96*i,413+26*i,fuse),y=mix(473+i*45,539,fuse);
    g.data([x,y,24,23],P.cyan,inputs);
  }
  drawPath(g,[[492,550],[598,550]],fuse,P.lightCyan,3);
  drawPath(g,[[1292,550],[1630,550]],on(b,'gemm'),P.green,3);
  ink(g,'微批输入',382,646,29,fusion,P.gloss);
  ink(g,'摊薄权重读取',947,689,28,on(b,'reads'),P.green);
  line(g,217,740,1702,740,P.axis,fusion);
  ink(g,'Small-batch MSA2',459,807,31,on(b,'small'));
  ink(g,'INT8 Combine',933,807,31,on(b,'int8'));
  ink(g,'0.5×',1125,807,32,on(b,'halve'),P.green);
  ink(g,'池配比',1363,807,28,on(b,'balance'),P.lightCyan);
  ink(g,'微批调优',1580,807,28,on(b,'runtime'),P.lightCyan);
};

export const powerWall:Draw=(g,b)=>{
  heading(g,'持续满载遇到功耗墙','From memory stalls to sustained utilization',b.intro());
  const intro=b.intro(),stalls=on(b,'stalls',64),ssd=on(b,'ssd',80),bubbles=on(b,'bubbles',75);
  const rows=[['显存停顿',stalls],['SSD 等待',ssd],['流水气泡',bubbles]] as const;
  rows.forEach(([label,t],i)=>{
    const y=320+i*137;
    ink(g,label,223,y,30,intro,P.gloss,'left');
    // Close each idle window by advancing the later work into the gap.
    for(let j=0;j<6;j++){
      const x=395+j*52+(j>=3?76*(1-t):0);
      g.data([x,y-17,45,34],P.blue,.85*intro);
    }
    g.rect([550,y-17,72*(1-t),34],P.coral,1.5,intro*(1-t),true,true);
  });
  ink(g,'MSA2',482,372,24,stalls,P.green);
  ink(g,'MFlashKV',482,509,24,ssd,P.green);
  ink(g,'AFD  +  融合核',516,646,24,bubbles,P.green);
  const busy=on(b,'busy',90),sustain=on(b,'sustain',96),limit=on(b,'barrier',122);
  const x=976,y=707;
  line(g,x,257,x,y,P.axis,intro);
  line(g,x,y,1687,y,P.axis,intro);
  const p:XY[]=[[x,y-28],[1120,646],[1245,531],[1393,415],[1501,378],[1630,378]];
  const t=.14*stalls+.14*ssd+.13*bubbles+.26*busy+.12*sustain+.21*limit;
  drawPath(g,p,t,P.lightCyan,5,intro);
  const fill=.18+.14*stalls+.14*ssd+.21*bubbles+.32*busy;
  line(g,394,733,753,733,P.axis,intro,3);
  line(g,394,733,394+359*fill,733,P.green,intro,5);
  const tip=394+359*fill;
  g.path([[tip-7,711],[tip,722],[tip+7,711]],P.green,3,intro);
  ink(g,'利用率',269,735,27,intro,P.gloss);
  ink(g,'≈100%',834,735,32,busy,P.green);
  const roof=on(b,'roof',46),power=on(b,'power',43);
  line(g,x,285,1702,285,P.axis,roof,2,true);
  ink(g,'Compute roofline',1455,239,29,roof,P.gloss);
  line(g,x,378,1702,378,P.coral,power,4);
  ink(g,'Hardware power limit  (TDP)',1350,330,31,power,P.coral);
  g.dot(1501,378,8,P.coral,power,true);
  const act=on(b,'act');
  ink(g,'ACT 7',291,838,32,act,P.gold);
  ink(g,'跨算子功耗',584,838,29,on(b,'external'));
  ink(g,'136-kernel Fast MegaEngine',1030,838,28,on(b,'chain'));
  ink(g,'24K → 1M',1560,838,30,on(b,'train'),P.lightCyan);
};
