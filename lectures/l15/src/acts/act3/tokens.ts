import {mix, type Clock, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchors, bead, cubic, curve, ink, on, type Painter} from './drawing';

const prompt = ['How','to','stop','Python','?'];
const reply = ['Stop','the','process','.'];
const tokenXs = [321,467,613,759,905,1091,1237,1383,1529];

function sequence(g: Stage, b: Clock, reveal: boolean) {
  const lift = reveal ? on(b,'unmask',80) : 0;
  const known = reveal ? 1 : on(b,'reply',80);
  const masked = reveal ? 1-lift : on(b,'mask',66);
  const answer = reveal ? on(b,'predict',115) : on(b,'loss',70);
  const user = reveal ? on(b,'predict',115) : 0;
  const y = 541;
  g.rect([232,317,1456,437],P.axis,1.5,1,true);
  ink(g,'User prompt',613,369,35);
  ink(g,'Assistant reply',1310,369,35);
  g.line([999,355,999,707],P.axis,2);
  const gateY = mix(435,399,lift);
  g.glass([294,gateY-24,637,48],P.purple,masked);
  for(let i=0;i<12;i++)
    g.line([318+51*i,gateY-11,336+51*i,gateY+11],P.purple,3,masked);
  ink(g,'?',960,gateY,38,masked,P.gold);
  [...prompt,...reply].forEach((word,i) => {
    const x=tokenXs[i];
    const color = i<prompt.length ? P.cyan : P.green;
    g.glass([x-61,y-37,122,74],color,i<prompt.length?1:mix(.43,1,known));
    ink(g,word,x,y,30);
    if(i===0) return;
    const previous=tokenXs[i-1], active=i<prompt.length ? user : answer;
    // The source position predicts its neighbour, including the role boundary.
    const arc=cubic([previous,y+63],[previous,y+156],[x,y+156],[x,y+63]);
    curve(g,arc,1,P.blue,3,active);
    const tipY=y+64;
    g.path([[x-5,tipY+12],[x,tipY],[x+5,tipY+12]],P.blue,2.5,active,true);
    const travel = reveal ? on(b,i<prompt.length?'both':'reply',115) : answer;
    bead(g,arc(travel),5,P.blue,active);
  });
  ink(g,'Next-token loss',1310,705,28,answer);
  ink(g,'Next-token loss',613,705,28,user);
}

export const maskQuestion: Painter = (g,b) => {
  anchors(g,b,[['pair','对话序列混进预训练衰减 · Chat Pairs in Pretrain Decay'],
    ['reply','回答段照常计算预测损失 · Loss Runs on Assistant Reply'],
    ['user','用户提问段会被掩码挡掉吗？ · Are User Prompts Masked Out?']]);
  sequence(g,b,false);
  const ask=on(b,'both',48);
  // The complete alternative is wider than the subtitle band at caption size.
  // It has a single continuous line above the tape throughout the silent hold.
  const fullQuestion=b.row.captions.filter(([from])=>from>=b.row.cues.reply)
    .map(([, , text])=>text).join('');
  g.glass([160,178,1600,111],P.purple,ask);
  g.text(fullQuestion,960,213,21,'question',{a:ask});
  ink(g,'Are user prompt tokens masked out, or predicted just like the reply?',960,256,25,ask);
};

export const predictBoth: Painter = (g,b) => {
  anchors(g,b,[['reveal','中期混合全程不掩码提问 · No Masking in Pretrain Mix'],
    ['both','提问与回复两头一并预测 · Predict Both Prompt & Reply'],
    ['recipes','是否掩码取决于配方 · Masking Is Purely a Choice']]);
  sequence(g,b,true);
  ink(g,'Pure next-token prediction across both sides',960,224,42,on(b,'predict'));
  ink(g,'Some SFT recipes also predict prompt tokens.',960,816,33,on(b,'recipes'));
};
