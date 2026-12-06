import {ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchors, bead, cubic, curve, ink, on, tile, type Painter, type Point} from './drawing';

export const lateQuality: Painter = (g,b) => {
  anchors(g,b,[['finite','优质语料有限，难以铺满全程 · Pristine Tokens Run Out Early'],
    ['deploy','衰减尾段最贴近上线部署 · Decay Sits Closest to Deploy'],
    ['low','最低学习率适合精细着陆 · Low LR Amplifies Clean Data']]);
  const x=328, end=1588, baseline=690, high=324;
  g.line([x,baseline,x,267],P.white,2,1,true,true);
  g.line([x,baseline,end+60,baseline],P.white,2,1,true,true);
  ink(g,'Learning rate',x-28,213,32,on(b,'schedule'),P.white,'left');
  ink(g,'Training tokens',940,741,31);
  const a: Point=[x+24,633], peak: Point=[510,high], shoulder: Point=[1074,high], final: Point=[end,639];
  g.path([a,peak,shoulder,final],P.cyan,5,1,true);
  ink(g,'Warmup',467,548,27);
  ink(g,'Stable',780,377,30);
  ink(g,'Decay',1265,315,30);
  const decay=on(b,'decay',120);
  const slope=(t:number):Point=>[mix(shoulder[0],end,t),mix(high,final[1],t)];
  curve(g,slope,decay,P.gold,5);
  // Finite stock depletes along the stable phase. The empty outlines remain
  // in place, so the length of the exhausted stock is still legible.
  const finite=on(b,'finite',70),drain=on(b,'drain',228);
  ink(g,'Wikipedia + curated textbooks',808,457,26,finite);
  for(let i=0;i<9;i++){
    const bx=610+i*47;
    g.rect([bx,504,29,35],P.green,1.5,finite);
    const remaining=Math.max(0,Math.min(1,9*(1-drain)-i));
    g.data([bx,539-35*remaining,29,35*remaining],P.green,.88*finite*remaining);
  }
  const deploy=on(b,'deploy',108),low=on(b,'low',100),landing=on(b,'land',110);
  g.line([end,379,end,608],P.green,2,deploy,false,true,true);
  ink(g,'Deployment',end,330,29,deploy);
  bead(g,final,10,P.green,deploy);
  const t=mix(.48,.94,landing);
  bead(g,slope(t),9,P.gold,low);
  g.line([1395,651,1500,651],P.gold,2,low,true);
  ink(g,'Low LR',1320,651,26,low);
};

export const branches: Painter = (g,b) => {
  anchors(g,b,[['branch','1 条共享主干，约 10 条衰减尾 · ~10 Decay Tails per 1 Trunk'],
    ['affordable','衰减短尾压低试错成本 · Affordable Mix Ablations'],
    ['test','在真实大模型尺度实测配比 · Empirical Testing at Scale']]);
  const joint:Point=[1120,499];
  ink(g,'Shared stable pretraining',667,323,38);
  ink(g,'Decay mixtures',1420,208,34,on(b,'tail'));
  g.path([[250,672],[393,499],joint],P.cyan,2,.46,true);
  const trunk=on(b,'mix',464);
  g.path([[250,672],[mix(250,393,trunk),mix(672,499,trunk)],
    [mix(250,joint[0],trunk),mix(672,499,trunk)]],P.cyan,6,1,true);
  g.line([393,533,1090,533],P.cyan,1.5,.56);
  const branch=on(b,'branch',108),fan=on(b,'ten',150);
  bead(g,joint,12,P.cyan,1);
  ink(g,'Shared checkpoint',1026,603,30,on(b,'checkpoint'));
  // The fan shows alternatives restarted from the same state, never a
  // mixture ranking. No branch gets a fabricated metric or domain fraction.
  for(let i=0;i<10;i++) {
    const y=286+i*45;
    const path=cubic(joint,[1265,499],[1378,y],[1512,y]);
    curve(g,path,1,P.axis,1.5,.18+.30*on(b,'trial',98),true);
    const t=branch*(i===4?1:fan);
    curve(g,path,t,P.gold,3.2);
    bead(g,path(t),5.5,P.gold,t);
  }
  ink(g,'1 shared trunk',650,714,35,.6+.4*on(b,'cost'));
  ink(g,'~10 short trials',1410,766,36,on(b,'ten'));
  ink(g,'Compare at real model scale',960,834,29,on(b,'scale'));
};

export const feedback: Painter = (g,b) => {
  anchors(g,b,[['returnPath','短尾消融结果反哺主预训 · Decay Ablations Guide Pretrain'],
    ['ablate','逐域剔除，比较实测贡献 · Rank Domain Utility Empirically'],
    ['next','迈入偏好与奖励优化新章 · Next: Enter RLHF World']]);
  const fadeOut=ease((b.frame-(b.row.cues.close+36))/40), data=1-fadeOut;
  const gate=ease((b.frame-(b.row.cues.close+82))/48);
  const guide=on(b,'guide',100);
  ink(g,'Next pretraining mix',496,201,36,data);
  ink(g,'Decay ablations',1405,201,36,data);
  const back=cubic([1425,405],[1425,175],[495,175],[495,405]);
  curve(g,back,1,P.axis,1.6,data,true);
  const t=on(b,'backward',194);
  curve(g,back,t,P.gold,4,data);
  bead(g,back(t),8,P.gold,t*data);
  g.path([[487,391],[495,405],[503,391]],P.gold,3,guide*data);
  tile(g,[270,438,450,161],'Domain mixture',P.cyan,data,37);
  const palette=[P.cyan,P.green,P.purple];
  palette.forEach((color,i)=>g.data([293+i*138,633,118,24],color,.87*data*guide));
  g.line([758,517,1151,517],P.cyan,3,data,true,true);
  ink(g,'Short runs',955,569,28,data);
  const ablate=on(b,'ablate',92),rank=on(b,'rank',105);
  g.rect([1190,429,448,270],P.purple,2,data,true);
  ['Full mix','Omit domain','Compare metric'].forEach((name,i)=>{
    const y=478+79*i;
    ink(g,name,1218,y,25,data,P.white,'left');
    palette.forEach((color,j)=>{
      const x=1452+j*53;
      if(i<2){
        g.rect([x,y-13,31,26],color,1.5,data);
        g.data([x,y-13,31,26],color,.87*data*(i===1&&j===1?1-ablate:1));
      }
    });
    if(i===2)ink(g,'Δ score',1524,y,28,on(b,'metrics')*data,P.gold);
  });
  ink(g,'Rank domains by change in downstream score',1390,740,24,rank*data);
  ink(g,'Unsealed Meta court documents',926,810,29,on(b,'court')*data,P.white,'right');
  ink(g,'Domain ablations on book subsets',982,810,29,on(b,'books')*data,P.white,'left');
  // The ledger clears completely before the split gate enters onto the next act.
  const open=on(b,'enter',68), dx=142*open;
  g.rect([269,242,1382,502],P.purple,2,gate,true);
  g.glass([309,281,651-dx,424],P.purple,gate);
  g.glass([960+dx,281,651-dx,424],P.purple,gate);
  ink(g,'Preferences',600-dx/2,491,44,gate);
  ink(g,'Rewards',1320+dx/2,491,44,gate);
  ink(g,'RLHF',960,491,55,open,P.gold);
};
