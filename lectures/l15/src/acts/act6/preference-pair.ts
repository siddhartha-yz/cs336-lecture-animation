import {mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchors, line, math, node, text, type Painter} from './geometry';

export const question: Painter = (g,b) => {
  anchors(g,b,[['open','复杂管线 · Heavy PPO Stack'],['tags','标签捷径 · GOOD/BAD Tags'],
    ['ask','能否替代 · Can SFT Replace RLHF']]);
  const tags=b.fade('tags'),ask=b.fade('ask');
  // The signed question is wider than the subtitle band at caption size.
  // Keep its complete text on one line above the apparatus throughout the hold.
  const fullQuestion=b.row.captions.filter(c=>c[0]>=b.row.cues.ask).map(c=>c[2]).join('');
  g.glass([221,199,1478,85],P.blue,ask);
  g.text(fullQuestion,960,241,31,'question',{a:ask});
  const stack=1-.82*tags;
  const parts=[['reward','奖励模型'],['sampler','在线采样'],['advantage','优势估计'],['clip','截断更新']];
  for(const [i,[cue,name]] of parts.entries()){
    const y=329+122*i, a=(.32+.68*b.fade(cue))*stack;
    g.glass([246,y,431,66],i===0?P.purple:P.blue,a);
    text(g,name,461,y+33,32,a);
    if(i<3)line(g,461,y+85,461,y+103,P.white,2,a,true);
  }
  line(g,814,335,814,755,P.axis,1);
  for(const [i,tag] of ['<GOOD>','<BAD>'].entries()){
    const y=359+i*100, hue=i?P.coral:P.green;
    const a=.18+.82*b.fade(i?'bad':'good');
    node(g,[927,y,233,74],tag,hue,37,a);
    g.tex(i ? 'y_l' : 'y_w', 1268, y + 37, 40, 'formula', {color: P.white, a});
    line(g,1342,y+37,1408,y+37,P.white,2,a);
  }
  line(g,1410,396,1410,496,P.white,2,tags);
  line(g,1410,446,1481,446,P.white,2,tags,true);
  node(g,[1501,404,175,84],'SFT',P.cyan,37,.28+.72*tags);
  const infer=b.fade('infer');
  node(g,[927,640,233,80],'<GOOD>',P.green,37,.18+.82*infer);
  line(g,1181,680,1478,680,P.gold,3,infer,true);
  line(g,1588,511,1588,613,P.cyan,2,infer,true);
  node(g,[1501,640,175,80],'?',P.purple,53,.25+.75*ask);
};

export const pair: Painter = (g,b) => {
  anchors(g,b,[['fail','捷径失效 · Tags Fail'],['remove','去奖励模型 · No RM or Rollouts'],
    ['push','双向驱动 · Push Winner & Pull Loser']]);
  const fail=b.fade('fail'), dpo=b.fade('dpo',1.6), remove=b.fade('remove',1.7);
  const old=1-dpo;
  node(g,[245,264,420,94],'<GOOD> / <BAD>',P.blue,38,old);
  math(g,'SFT',427,441,43,old);
  line(g,258,504,837,504,P.axis,2,old);
  g.data([258,470,250+58*b.fade('filtered',1.5),18],P.green,old*.86);
  line(g,258,555,837,555,P.purple,2,old);
  text(g,'RLHF',897,555,25,old);
  line(g,228,373,mix(228,687,fail),mix(373,241,fail),P.coral,5,fail*old);
  text(g,'行不通',800,308,36,fail*old,P.coral);
  // These removed stages occupy their own outgoing branch.
  const outgoing=.72*(1-remove);
  node(g,[1077,237,262,83],'RM',P.purple,36,outgoing);
  node(g,[1397,237,273,83],'rollouts',P.blue,36,outgoing);
  line(g,1352,278,1385,278,P.axis,2,outgoing,true);
  const a=dpo;
  g.tex('(x,\\; y_w,\\; y_l)', 456, 337, 46, 'formula', {color: P.white, a});
  const ys=[461,651];
  for(const [i,y] of ys.entries()){
    const hue=i?P.coral:P.green;
    g.glass([246,y-41,421,82],hue,a);
    g.tex(i ? '(x,\\; y_l)' : '(x,\\; y_w)', 456.5, y, 36, 'formula', {color: P.white, a});
    line(g,694,y,807,y,P.white,2,a);
    line(g,807,y,807,556,P.white,2,a);
  }
  line(g,807,556,926,556,P.gold,3,a,true);
  g.glass([949,506,174,100],P.cyan,a);
  g.tex('\\pi_\\theta', 1036, 556, 44, 'formula', {color: P.white, a});
  for(const [i,px] of [1316,1562].entries()){
    const hue=i?P.coral:P.green, t=b.fade(i?'pull':'push',1.5);
    const y=559+(i?1:-1)*143*t;
    line(g,px,369,px,732,P.axis,1,a);
    line(g,px-62,559,px+62,559,P.gloss,2,a);
    line(g,px,559,px,y,hue,6,a*t,true);
    g.dot(px,y,11,hue,a,true);
    g.tex(i ? '\\log \\pi_\\theta(y_l \\mid x)' : '\\log \\pi_\\theta(y_w \\mid x)', px, 789, 30, 'formula', {color: P.white, a});
  }
  line(g,241,837,1669,837,P.axis,1,.55);
};
