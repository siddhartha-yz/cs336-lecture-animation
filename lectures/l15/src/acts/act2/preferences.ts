import {mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchors, axes, label, source, trace, type Painter} from './drawing';

export const tone: Painter = (g,b) => {
  anchors(g,b,[
    ['mount','模型语气并非随机偶发 · Persona Is a Data Decision'],
    ['choice','团队拍板决定助手说话腔 · Teams Engineer Tone & Style'],
    ['spread','长度与格式跨库差异悬殊 · Wide Length Spread Across Sets'],
  ]);
  g.glass([232,203,553,554],P.blue);
  label(g,'SFT   /   Data collection',278,260,33,1,'left');
  const sliders = [
    {name:'Tone', color:P.cyan, p:.25 + .43*b.fade('choice',1.3)},
    {name:'Length', color:P.gold, p:.44 + .35*b.fade('length',1.3)},
    {name:'Formatting', color:P.purple, p:.67 - .38*b.fade('format',1.3)},
  ];
  sliders.forEach(({name,color,p},i)=>{
    const x = 342 + 166*i;
    g.line([x,348,x,620],P.white,2,.78);
    for (let j=0;j<9;j++) {
      const y=348+34*j;
      g.line([x-32,y,x-17,y],P.gloss,1.5,.85);
    }
    const y=mix(620,348,p);
    g.data([x-28,y-8,56,16],color,.9);
    label(g,name,x,684,25);
  });

  // The two envelopes are stylized voices. Their shapes respond to the same controls.
  [P.cyan,P.purple].forEach((color,i)=>{
    const y=311+161*i, key=i===0?'claude':'chat';
    label(g,i===0?'Claude':'ChatGPT',835,y-56,31,b.fade(key),'left');
    g.line([835,y,1668,y],P.axis,1.5,1,false,true);
    const phase=b.fade(key,1.8);
    trace(g,t=>{
      const carrier=Math.sin(2*Math.PI*t*(5+4*sliders[0].p+i*1.4));
      const envelope=Math.sin(Math.PI*t)**2*(.53+.47*Math.cos(2*Math.PI*t*(1+i+sliders[2].p)));
      return [835+t*833,y-carrier*envelope*(23+26*sliders[1].p)*phase];
    },1,color,3.5);
  });
  const spread=b.fade('spread',1.4);
  label(g,'Reply length across datasets',835,584,28,b.fade('collect'),'left');
  [176,378,610,806].forEach((w,i)=>{
    const y=629+35*i;
    g.line([835,y+6,1668,y+6],P.axis,1,.65);
    g.data([835,y,mix(170,w,spread),12],P.lightCyan,.82);
  });
};

export const ballots: Painter = (g,b) => {
  anchors(g,b,[
    ['pair','评审天生偏爱条目与长文 · Raters Favor Bullets & Length'],
    ['skim','快速扫读催生自然视觉偏好 · Natural Side-by-Side Instinct'],
    ['distort','悄然塑造满屏清单聊天腔 · Distorts Tone vs Real Humans'],
  ]);
  const a=b.fade('compare'), detail=b.fade('longer');
  g.glass([238,216,636,468],P.blue);
  g.glass([1046,216,636,468],P.purple);
  label(g,'A',292,273,39,1,'left');
  label(g,'B',1100,273,39,1,'left');
  g.line([291,316,820,316],P.gloss,1,.7);
  g.line([1099,316,1628,316],P.gloss,1,.7);
  label(g,'Read both answers.',292,390,34,a,'left');
  label(g,'Then choose the clearer one.',292,453,31,a,'left');
  ['Read the answers','Compare the details','Choose the clearer reply'].forEach((t,i)=>{
    const y=370+106*i;
    g.dot(1113,y,6,P.white,a);
    label(g,'Point '+(i+1),1145,y,30,a,'left');
    label(g,t,1145,y+44,24,detail,'left');
  });
  // Ballots follow a curved path to the selected answer, then settle in a tally.
  const p=b.fade('vote',2.5), q=b.fade('bullets',2), r=b.fade('longer',2);
  for (let i=0;i<18;i++) {
    const group=i%3, row=(i-group)/3;
    const u=[p,q,r][group];
    const x=mix(588+39*i,1121+29*i,u);
    const y=mix(742+10*Math.sin(i*1.7),728,u)-55*Math.sin(Math.PI*u)*(1+row*.1);
    g.data([x-5,y-8,10,16],P.gold,.87);
  }
  label(g,'Natural rater instinct   →   Itemized, verbose replies',960,816,32,b.fade('habit'));
};

export const ranking: Painter = (g,b) => {
  anchors(g,b,[
    ['base','同底座测 MMLU 与偏好胜率 · Same LLaMA 13B, Two Evals'],
    ['loss','榜单剧烈交叉名次全倒挂 · MMLU 50.6/43.3 vs Win 3.2/58.1%'],
    ['separate','风格控制须与能力控制剥离 · Separate Style From Capability'],
  ]);
  label(g,'LLaMA 13B',960,194,44);
  g.path([[820,194],[590,194],[590,222]],P.gloss,1.6,1,true);
  g.path([[1100,194],[1350,194],[1350,222]],P.gloss,1.6,1,true);
  const baseY=685, scale=5.45;
  [0,1].forEach(i=>{
    const x=306+759*i;
    axes(g,x,baseY,580,360);
    const head=i===0?'MMLU   /   0-shot EM':'AlpacaEval   /   vs Davinci-003';
    label(g,head,x+288,266,32);
    for(let v=0;v<=60;v+=20){
      const y=baseY-scale*v;
      label(g,v+'%',x-24,y,22,1,'right');
      if(v>0)g.line([x+6,y,x+552,y],P.axis,1,.7,false,false,true);
    }
    const vs=i===0?[50.6,43.3]:[3.2,58.1];
    vs.forEach((v,j)=>{
      const t=b.fade(i===0?(j===0?'flan':'oa'):(j===0?'loss':'win'),.85);
      const cx=x+156+255*j, h=v*scale*t, color=j===0?P.cyan:P.green;
      g.data([cx-74,baseY-h,148,h],color,.88*t);
      label(g,v.toFixed(1)+'%',cx,795,32,t);
      label(g,j===0?'FLAN V2':'Open Assistant 1',cx,737,26);
    });
  });
  source(g,'Wang et al., 2023   ·   Table 3',b.fade('base'));
};
