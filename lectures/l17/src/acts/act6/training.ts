import {anchor, box, curve, mix, note, P, type Painter} from './drawing';

export const residual: Painter = (g,b) => {
  anchor(g,222,105,'跨层取征 · 3 Intermediate ViT Layers',P.cyan);
  g.text('DeepStack   /   Meng et al., 2024（非 DeepSeek）',1685,105,30,'source',
    {align:'right',a:.32+.68*b.fade('attribution')});
  note(g,411,195,'ViT',42);
  note(g,1473,195,'Qwen3',42);
  const scales=b.fade('scales',1.3), taps=b.fade('taps',1.4);
  // The top-only route enters at the bottom. The three shorter bridges add at depth.
  const old=b.fade('top',1.1)*(1-.9*taps);
  g.path([[621,272],[694,272],[694,237],[1198,237],[1198,687],[1261,687]],
    P.gloss,2.5,old,true,true);
  for(let i=0;i<4;i++){
    const y=617-i*115;
    g.glass([222,y,394,78],P.cyan,.62+.28*scales);
    for(let j=0;j<9-i*2;j++){
      const n=9-i*2, step=332/n;
      g.data([250+j*step,y+21,step-8,36],P.cyan,.65+.22*scales);
    }
  }
  for(let i=0;i<3;i++){
    const y=600-i*136, sy=656-i*115, ty=y+39;
    box(g,1264,y,423,78,'LM '+(i+1)+'   /   residual',P.purple,.9,30);
    const a=taps, merged=b.fade('merge',1.1), injected=b.fade('residual',1.3);
    curve(g,[640,sy],[706,sy],[802,ty],P.cyan,a,Math.max(.001,taps));
    box(g,822,ty-34,234,68,'merger '+(i+1),P.cyan,merged,27);
    g.line([1077,ty,mix(1077,1238,injected),ty],P.green,3,injected,true,true);
    g.dot(1222,ty,11,P.green,injected);
    g.line([1216,ty,1228,ty],P.bg,2,injected);
    g.line([1222,ty-6,1222,ty+6],P.bg,2,injected);
  }
  anchor(g,221,774,'残差直注 · First 3 LM Residual Streams',P.purple,.58+.42*taps);
  anchor(g,995,774,'零增长度 · Zero Extra Sequence Length',P.green,.58+.42*b.fade('fixed'));
  const fixed=b.fade('fixed');
  for(let i=0;i<11;i++)g.data([1031+i*57,820,39,23],P.green,.85*fixed);
};

export const curriculum: Painter = (g,b) => {
  anchor(g,225,108,'4 阶预训 · S0→S3 Curriculum',P.cyan);
  anchor(g,978,108,'重兵中段 · ~1T Each in S1 & S2',P.gold,.55+.45*b.fade('middle'));
  const baseline=645, h=320;
  const centers=[510,839,1168,1497];
  const values=[.067,1,1,.10], labels=['67B','~1T','~1T','100B'];
  const budgets=['budget','first','second','last'], contexts=['8K','8K','32K','256K'];
  const bracket=b.fade('middle',1.2);
  g.path([[centers[1]-93,252],[centers[1]-93,218],[centers[2]+93,218],[centers[2]+93,252]],
    P.gold,3,.2+.8*bracket,true);
  note(g,324,205,'词元预算',26);
  for(let i=0;i<=2;i++){
    const y=baseline-h*i/2;
    g.line([365,y,1669,y],P.axis,1.5,.75,false,true);
    note(g,286,y,['0','500B','1T'][i],25);
  }
  centers.forEach((x,i)=>{
    const on=b.fade(budgets[i],1.4), height=h*values[i]*on;
    g.data([x-87,baseline-height,174,height],i===0?P.cyan:i===3?P.green:P.purple,.88*on);
    note(g,x,baseline-height-37,labels[i],33,on);
    note(g,x,698,'S'+i+'   /   '+contexts[i],32);
    note(g,x,752,i===0?'仅训练合并器':'全参数训练',24,i===0?b.fade('merger'):b.fade('unlock'));
  });
  anchor(g,978,830,'末段拉长 · 256K Window in S3',P.green,.54+.46*b.fade('window'));
};

export const reasoning: Painter = (g,b) => {
  anchor(g,222,105,'3 阶后训 · Long-CoT SFT, Distill & RL',P.purple);
  const labels=['长思维链 SFT','知识蒸馏','强化学习'], cues=['sft','distill','rl'];
  labels.forEach((s,i)=>{
    const x=223+508*i,a=b.fade(cues[i],.75);
    box(g,x,182,430,85,s,P.purple,.42+.58*a,31);
    if(i<2)g.line([x+450,224,x+487,224],P.white,2,.4+.6*a,true);
  });
  anchor(g,222,343,'同行领跑 · HallusionBench 66.7',P.green,.55+.45*b.fade('table'));
  g.text('Table 2   /   reasoning',1684,343,28,'source',{align:'right'});
  const origin=672, span=855, values=[66.7,65.7,63.7,60.4];
  const models=['Qwen3-VL-235B-A22B','GPT-5 High','Gemini 2.5 Pro','Opus 4.1 Thinking'];
  const rows=['qwen','gpt','gemini','opus'];
  for(const tick of [0,35,70]){
    const x=origin+span*tick/70;
    g.line([x,412,x,691],P.axis,1,.7,false,true);
    note(g,x,729,String(tick),23);
  }
  models.forEach((name,i)=>{
    const y=435+i*74, on=b.fade(rows[i],.95);
    const w=span*values[i]*on/70;
    g.text(name,624,y,29,'sample',{align:'right',weight:i===0?700:400});
    g.data([origin,y-17,w,34],i===0?P.green:P.purple,(i===0?.92:.77)*on);
    g.text(values[i].toFixed(1)+(i===2?'*':''),origin+w+25,y,31,'number',
      {align:'left',a:on,weight:i===0?700:400,color:i===0?P.gold:P.white});
  });
  anchor(g,222,819,'旗舰对标 · vs. GPT-5, Gemini, Opus 4.1',P.green);
  note(g,1167,819,'加粗：推理档最高分',24,b.fade('bold'));
  const under=b.fade('underline');
  note(g,1510,819,'下划线：非推理档最佳值',24,under);
  g.line([1380,845,1640,845],P.white,1.5,under);
};
