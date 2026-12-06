import {P, Stage, anchor, bulb, ink, mix, mixture, on, rack, simplex, span, type Point, type Scene} from './ink';

// The same three shelves and two gaps are held in register across the question and answer.
function shelves(g: Stage) {
  for(const [x,w] of [[218,421],[795,330],[1280,421]]){
    const y=573;
    g.path([[x,y],[x+w,y],[x+w-12,y+33],[x+w-47,y+56],[x+w-67,y+113],
      [x+w-103,y+80],[x+78,y+80],[x+42,y+103],[x+17,y+42],[x,y]],P.blue,2.4,.95,true);
    g.line([x+7,y+10,x+w-8,y+10],P.lightCyan,2,.8);
    for(let i=0;i<5;i++){
      const px=x+56+(w-110)*i/4;
      g.path([[px,y+25],[px-15,y+41],[px-11,y+58]],P.axis,1.4,.72);
    }
  }
}
function bridge(g: Stage,x:number,w:number,k:number,c:string){
  g.line([x,568,x+w*k,568],c,4,k);
  for(let i=0;i<6;i++){
    const t=i/6, s=Math.min(1,Math.max(0,(k-t)*6));
    const l=x+w*t,half=w/12;
    g.path([[l,572],[l+half*s,572+18*s],[l+2*half*s,572]],c,2,s,true);
  }
}
export const question: Scene = (g,b) => {
  const fit=on(b,'fit',100), vote=on(b,'recommend',60), ask=on(b,'question',54);
  shelves(g);
  anchor(g,'随机配比拟合精准 · Strong Fit on Random Mixes',432,208,22);
  anchor(g,'旗舰押注代理推荐 · Betting on the Surrogate',1490,208,22,on(b,'bet'));
  g.line([282,491,282,294],P.axis,2);
  g.line([282,491,577,491],P.axis,2);
  g.line([297,476,567,306],P.lightCyan,2.6,fit);
  for(let i=0;i<17;i++) {
    const u=(i+.5)/17;
    bulb(g,297+270*u,476-170*u+8*Math.sin(i*2.2),4.7,P.green,mix(.48,1,fit));
  }
  ink(g,'30M proxy',428,534,25,on(b,'size'),P.lightCyan);
  rack(g,1380,277,223,210,on(b,'flagship'));
  ink(g,'Flagship GPU',1490,534,25,1,P.lightCyan);
  ink(g,'?',960,363,116,mix(.35,1,ask),P.gold,'question');
  mixture(g,850,474,220,24,[5,2,3],vote);
  anchor(g,'验证集拟合精准，押注旗舰前还跨过哪 2 道外推断层？ · What 2 Leaps of Faith Remain?',960,742,29,ask,P.gold);
  if(b.frame>=b.row.frames) g.countdown(b.frame,b.row.hold);
};

export const leaps: Scene = (g,b) => {
  const move=span(b,'optimize','edge'), scale=span(b,'scale','flagship'), shift=span(b,'horizon','shift');
  shelves(g);
  bridge(g,639,156,on(b,'boundary',95),P.coral);
  bridge(g,1125,155,on(b,'scale',95),P.gold);
  anchor(g,'跃迁 1：从样本到极值 · Extreme Boundary Shift',494,180,22);
  anchor(g,'跃迁 2：从代理到旗舰 · Small-to-Large Transfer',1430,180,22,on(b,'scale'));
  simplex(g,278,282,303,236,mix(.55,1,on(b,'typical')),.60);
  const tail:Point=[428,430], nose:Point=[mix(428,580,move),mix(430,517,move)];
  g.path([tail,nose],P.coral,3,move,true);
  bulb(g,...nose,8,P.gold);
  g.glass([846,324,229,130],P.blue);
  ink(g,'30M proxy',960,361,26);
  mixture(g,871,403,178,22,[5,2,3],on(b,'winning'));
  g.line([1057,467,1260,467],P.gold,2,scale,true);
  // A qualitative replay of the filtering plot. Its minima move along the quality axis.
  const axes=on(b,'plot');
  g.line([1310,510,1650,510],P.axis,2);
  g.line([1310,510,1310,293],P.axis,2);
  for(const [minimum,c,a] of [[.72,P.lightCyan,1],[.34,P.gold,axes]] as const){
    const points:Point[]=Array.from({length:45},(_,i)=>{
      const u=i/44;
      return [1321+310*u,477-267*(u-minimum)**2];
    });
    g.path(points,c,2.8,a,true);
    bulb(g,1321+310*minimum,477,6,c,a);
  }
  const marker=1321+310*mix(.72,.34,shift);
  g.line([marker,491,marker,511],P.gold,3,axes);
  ink(g,'质量配比',1480,541,22);
  ink(g,'短程',1383,267,23,1,P.lightCyan);
  ink(g,'长程',1578,267,23,axes,P.gold);
  anchor(g,'训练长度会移动最优质量配比 · Horizon Shifts the Optimal Mix',960,742,30,axes,P.gold);
};
