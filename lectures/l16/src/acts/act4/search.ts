import {Clock,Stage,P,on,mix,text,anchor,cell,arrow} from './ink';

export function failedSearch(g:Stage,b:Clock){
  anchor(g,'过程受阻 · PRM Scaling Limits',569,175,22);
  anchor(g,'树搜难扩 · MCTS Token Explosion',1355,175,22);
  g.glass([215,245,706,429],P.purple);
  g.glass([977,245,728,429],P.blue);
  text(g,'PRM',568,303,33,P.purple);
  text(g,'MCTS',1341,303,33,P.lightCyan);
  // Two competing parsings of the same token stream disagree on a step boundary.
  const fuzzy=on(b,'fuzzy',74);
  for(let i=0;i<13;i++)g.data([268+i*47,396,37,27],P.blue);
  for(const i of [3,7,10]){
    const x=262+i*47,shift=i===7?-1:1;
    g.line([x,362,x,389],P.purple,3);
    const alt=x+47*shift*fuzzy;
    g.line([alt,430,alt,455],P.coral,3);
    g.line([x,458,alt,458],P.coral,2);
  }
  cell(g,401,528,290,60,'步骤边界模糊',P.coral,24);
  cell(g,738,528,284,60,'中间对错难判',P.coral,24,mix(.68,1,on(b,'judge')));
  cell(g,568,611,415,58,'额外成本与奖励作弊',P.coral,25,mix(.67,1,on(b,'cost')));
  const spread=mix(.52,1,on(b,'branch',103)), depth=on(b,'tree',95);
  const levels=[1,3,6,12];
  const pos=(d:number,i:number):[number,number]=>[
    1047+d*186,486+(i-(levels[d]-1)/2)*(d===1?98:d===2?45:24)*spread,
  ];
  for(let d=1;d<levels.length;d++)for(let i=0;i<levels[d];i++){
    const parent=d===1?0:Math.floor(i/2);
    const col=d===3?P.coral:P.lightCyan;
    g.line([...pos(d-1,parent),...pos(d,i)],col,d===3?1.6:2.4,mix(.38,.92,depth),false,true);
  }
  levels.forEach((n,d)=>{
    for(let i=0;i<n;i++){
      const [x,y]=pos(d,i),r=d===3?4:7;
      g.data([x-r,y-r,2*r,2*r],d===3?P.coral:P.blue);
    }
  });
  text(g,'开放 token 空间',1341,637,24,P.gloss);
  anchor(g,'坦诚消融 · Candid Failed Attempts',568,756,22);
  arrow(g,[[929,751],[1048,751]],P.gold,on(b,'outcome',55));
  text(g,'R1 §4.2    /    仅归因于 R1 的实验',1376,756,25,P.gloss);
}
