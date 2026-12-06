import {Stage, Clock, P, on, anchors, mix, math, trace, between, type Point} from './geometry';

export function outerLoop(g: Stage,b: Clock) {
  anchors(g,b,[['open','前沿验证 · Llama 3 Pipeline'],['reject','拒绝采样 · Rejection Sampling'],['repeat','迭代外环 · Iterative Outer Loop']]);
  const stations = [
    ['SFT','指令示范',P.cyan],['DPO','偏好优化',P.green],
    ['拒绝采样','筛选新候选',P.purple],['下一轮更新','回流训练数据',P.gold],
  ];
  const orbit=(angle:number,level=0):Point=>[
    960+(546+level*39)*Math.sin(angle),490-(225+level*29)*Math.cos(angle),
  ];
  const turn=between(b,'sft','dpo')+between(b,'dpo','reject')+
    between(b,'reject','repeat')+on(b,'repeat',84);
  // The outer rail belongs to the next pass. A circulating pulse climbs onto it.
  for(let i=0;i<4;i++){
    const phase=i*Math.PI/2;
    const start=phase+(i%2===0?.38:.4), end=phase+Math.PI/2-.4;
    const point=(u:number)=>orbit(mix(start,end,u));
    trace(g,point,P.gold,1,.65,3);
    const a=point(.58), z=point(.66);
    g.line([...a,...z],P.gold,3,1,true);
    trace(g,u=>orbit(mix(start,end,u),1),P.green,on(b,'repeat',75),.65,2);
  }
  const [cx,cy]=orbit(turn*Math.PI/2,on(b,'repeat',84));
  g.dot(cx,cy,14,P.gold,on(b,'orbit'),true);
  for(let i=0;i<4;i++){
    const [x,y]=orbit(i*Math.PI/2), [title,detail,color]=stations[i];
    const cue=['sft','core','reject','repeat'][i], a=on(b,cue);
    g.glass([x-164,y-65,328,130],color,.53+.47*a);
    g.text(title,x,y-24,36,'anchor');
    g.text(detail,x,y+30,24,'sample');
  }
  const collect=on(b,'generate',54), select=on(b,'reject',44);
  g.text('Llama 3',960,412,43,'formula',{font:'math',a:on(b,'llama')});
  const archived=(1-collect)*on(b,'open');
  const tokens=between(b,'open','scale');
  for(let i=0;i<7;i++){
    const reveal=Math.max(0,Math.min(1,7*tokens-i));
    const x=735+37*i;
    g.data([x,476,27,15],P.green,archived*reveal);
    if(i<5) g.data([x,522,27,15],P.coral,archived*reveal);
  }
  g.path([[1010,481],[1030,481],[1030,532],[1010,532]],P.gloss,2,archived);
  g.line([1030,506,1082,506],P.gold,2,archived,true);
  g.tex('-\\log \\sigma(m)', 1160, 506, 27, 'formula', {color: P.white, a: archived});
  g.text('离线偏好对',865,578,25,'sample',{a:archived});
  for(let i=0;i<5;i++){
    const kept=i===1||i===3, alpha=collect*(kept?1:1-.82*select);
    const x=808+i*65;
    g.data([x,481,36,13],kept?P.green:P.cyan,alpha);
    g.line([x,512,x+36,512],P.white,2,alpha);
  }
  g.text('新候选回流偏好数据集',960,574,27,'sample',{a:on(b,'reject')});
}

export function variants(g: Stage,b: Clock) {
  anchors(g,b,[['open','长度归一 · Length-Norm DPO'],['remove','去除参考 · Reference-Free SimPO'],['memory','显存减负 · Target Margin γ']]);
  const length=on(b,'length'), sim=on(b,'simpo'), remove=on(b,'remove',85);
  const rows=[
    ['DPO','冻结参考策略',P.purple,1],
    ['Length-Norm DPO','冻结参考策略',P.cyan,.33+.67*length],
    ['SimPO','Meng et al., 2024',P.green,.33+.67*sim],
  ] as const;
  g.text('训练边际',899,175,27,'anchor');
  g.text('冻结参考',1470,175,26,'anchor');
  g.tex('\\pi_{\\text{ref}}', 1609, 175, 35, 'formula', {color: P.white});
  rows.forEach(([name,detail,color,a],i)=>{
    const y=228+i*207, mid=y+81;
    g.glass([187,y,1546,162],color,a*.85);
    g.text(name,402,mid-22,32,'anchor',{a});
    g.text(detail,402,mid+34,23,'source',{a});
    g.line([603,y+24,603,y+138],color,2,a);
    g.tex('\\beta\\,(', 670, mid, 36, 'formula', {color: P.white, a});
    g.tex('-', 965, mid, 38, 'formula', {color: P.white, a});
    g.tex(')', 1259, mid, 36, 'formula', {color: P.white, a});
    [799,1130].forEach((x,j)=>{
      const s=j?'l':'w';
      if(i===0) g.tex(`h(y_${s})`, x, mid, 36, 'formula', {color: P.white, a});
      else {
        const ruler=on(b,i===1?'ruler':'simpo',52);
        const numerator=i===1?`h(y_${s})`:`\\log \\pi_\\theta(y_${s} \\mid x)`;
        g.tex(numerator, x, mid - 36 * ruler, 27, 'formula', {color: P.white, a});
        g.line([x-89*ruler,mid,x+89*ruler,mid],color,2,a*ruler);
        for(let tick=0;tick<7;tick++){
          const px=x+(tick-3)*26*ruler;
          g.line([px,mid,px,mid+5],color,1,a*ruler);
        }
        g.tex(`|y_${s}|`, x, mid + 39, 27, 'formula', {color: P.white, a: a * ruler});
      }
    });
    if(i===2) g.tex('-\\,\\gamma', 1332, mid, 34, 'formula', {color: P.white, a: on(b, 'target', 18)});
    const refAlpha=i===2?a*(1-remove):a;
    for(let j=0;j<3;j++) {
      g.data([1478+46*j,mid-28,31,56],P.purple,refAlpha);
    }
    if(i===2) {
      g.rect([1460,mid-45,166,90],P.gloss,1.5,remove,false,true);
      g.text('已释放',1543,mid,28,'anchor',{a:remove});
    }
  });
}

type Score = [label: string, value: number, cue: string, color: string];
function scores(g: Stage,b: Clock,x:number,title:string,base:number,range:number,entries:Score[]) {
  g.glass([x,226,674,519],P.blue,.55);
  g.text(title,x+337,286,36,'anchor');
  const y0=637, top=383;
  for(let i=0;i<=3;i++){
    const y=mix(y0,top,i/3);
    g.line([x+99,y,x+642,y],P.gloss,i===0?2:1,i===0?.86:.35,false,false,i!==0);
    math(g,String(base+i*range/3),x+54,y,24);
  }
  entries.forEach(([label,v,cue,c],i)=>{
    const mid=x+100+(i+.5)*536/entries.length, t=on(b,cue,43);
    const height=(y0-top)*(v-base)/range, y=y0-height;
    g.data([mid-46,y,92,height],c,.35);
    g.data([mid-46,y0-height*t,92,height*t],c,t);
    g.text(v.toFixed(1),mid,y-31,32,'number',{font:'math'});
    g.text(label,mid,694,23,'anchor');
  });
}
export function ranking(g: Stage,b: Clock) {
  anchors(g,b,[['open','表 1 趋势 · Ivison: PPO Leads'],['tulu','表 2 反转 · Tülu 3: DPO-Norm Leads'],['tuned','配方依赖 · Recipe-Dependent']]);
  scores(g,b,192,'Ivison et al., 2024',60,3,[
    ['DPO',61,'dpo',P.cyan],['PPO',62.2,'ppo',P.blue],['PPO (Large RM)',62.8,'large',P.green],
  ]);
  scores(g,b,1054,'Tülu 3',55,3,[
    ['PPO',55.5,'ppoRight',P.blue],['DPO-norm',57.3,'norm',P.cyan],
  ]);
  const a=.45+.55*on(b,'split');
  g.line([953,206,953,765],P.white,2,a,false,true);
  g.line([967,206,967,765],P.white,2,a,false,true);
  g.text('组内比较',960,825,30,'anchor',{a:on(b,'recipe')});
}
